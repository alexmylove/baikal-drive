// Dedicated module worker; import maps in the game document do not apply here.
import * as T from './vendor/three.module.min.js';
import {TYPES} from './ticket-worker-data.js?v=r33-rc2';
const MAX_BYTES=72*1024*1024,MAX_TEXTURE_BYTES=18*1024*1024;
const geometry=new Map(),textures=new Map(),cancelled=new Set();
let bytes=0,texBytes=0,renderer=null,canvas=null,rendering=false,renderId=null,softRender=null,cachedActive=null;
const rasterRoot=new URL('./assets/',import.meta.url);
const send=(kind,detail={},transfer=[])=>self.postMessage({kind,...detail},transfer);
const sleep=n=>new Promise(ok=>setTimeout(ok,n));
function free(id){
 if(cachedActive?.id===id){cachedActive.cancelled=true;cachedActive.abort.abort()}
 const g=geometry.get(id);if(g){bytes-=g.bytes;g.mesh?.dispose();geometry.delete(id)}
 const t=textures.get(id);if(t){texBytes-=t.bytes;t.texture.dispose();t.bitmap.close?.();textures.delete(id)}
}
function define(id,spec,source){
 if(geometry.has(id))free(id);
 const n=spec.parts.reduce((sum,p)=>sum+p.count*(TYPES[p.type]?.BYTES_PER_ELEMENT??Infinity),0);
 if(!Number.isFinite(n)||n<=0||n>18*1024*1024||bytes+n>MAX_BYTES)throw Error('photo geometry budget');
 // The client proves attribute identity for static siblings in one job.
 // Each view keeps its own draw range and the full logical budget charge.
 if(source){
  const record=geometry.get(source),base=record?.mesh;
  const {start,count}=spec.drawRange;
  if(!base?.index||!base.attributes.normal||record.bytes!==n||spec.groups.length||
     !Number.isInteger(start)||!Number.isInteger(count)||start<0||count<0||start+count>base.index.count||
     base.groups.length||Object.keys(base.morphAttributes).length)throw Error('invalid photo partition');
  const g=new T.BufferGeometry();
  for(const key of Object.keys(base.attributes))g.setAttribute(key,base.attributes[key]);
  g.setIndex(base.index);g.setDrawRange(start,count);
  g.morphTargetsRelative=spec.relative;
  geometry.set(id,{spec,bytes:n,mesh:g});bytes+=n;return
 }
 const p=new Map();
 for(const x of spec.parts)p.set(x.key,{...x,data:new TYPES[x.type](x.count),written:0});
 geometry.set(id,{spec,p,bytes:n,mesh:null});bytes+=n
}
function chunk(id,key,offset,data){
 const p=geometry.get(id)?.p.get(key);
 if(!p||offset!==p.written||data.length>p.count-offset||data.constructor!==p.data.constructor)throw Error('photo geometry protocol');
 p.data.set(data,offset);p.written+=data.length
}
function conclude(id){
 const q=geometry.get(id);if(!q)throw Error('missing photo geometry');
 if(q.mesh)return;
 const g=new T.BufferGeometry();
 for(const [key,p] of q.p){
  if(p.written!==p.count)throw Error('incomplete photo geometry');
  const a=new T.BufferAttribute(p.data,p.itemSize,p.normalized);
  if(key==='index')g.setIndex(a);
  else if(key.startsWith('morph:')){const [,name,i]=key.split(':');(g.morphAttributes[name]??=[])[Number(i)]=a}
  else g.setAttribute(key,a)
 }
 for(const v of q.spec.groups)g.addGroup(v.start,v.count,v.materialIndex);
 g.setDrawRange(q.spec.drawRange.start,q.spec.drawRange.count);g.morphTargetsRelative=q.spec.relative;
 if(!g.getAttribute('normal'))g.computeVertexNormals();
 q.mesh=g;q.p.clear()
}
function texture(id,bitmap,meta){
 if(textures.has(id))free(id);
 const n=bitmap.width*bitmap.height*4;if(n>MAX_TEXTURE_BYTES||texBytes+n>MAX_TEXTURE_BYTES){bitmap.close?.();throw Error('photo texture budget')}
 const t=new T.Texture(bitmap);t.flipY=false;t.colorSpace=meta.colorSpace||T.SRGBColorSpace;t.wrapS=meta.wrapS;t.wrapT=meta.wrapT;
 t.repeat.fromArray(meta.repeat);t.offset.fromArray(meta.offset);t.center.fromArray(meta.center);t.rotation=meta.rotation;t.anisotropy=1;t.needsUpdate=true;
 textures.set(id,{texture:t,bitmap,bytes:n});texBytes+=n
}
// Cache read/decode and the original resize stay in this existing worker.
// One in-flight decode even after cancellation; retain only the resized
// bitmap in the existing texture budget, and never retry over the network.
async function cachedTexture(m){
 if(cachedActive){send('error',{id:m.id,reason:'photo cache texture busy'});return}
 const token={id:m.id,cancelled:false,abort:new AbortController()};cachedActive=token;let bitmap;
 try{
  const u=new URL(m.url),o=m.resize;
  if(!/^https?:$/.test(u.protocol)||u.origin!==rasterRoot.origin||!u.href.startsWith(rasterRoot.href)||u.search||u.hash||!/\.(?:webp|png|jpe?g)$/i.test(u.pathname)||!o||!Number.isInteger(o.resizeWidth)||!Number.isInteger(o.resizeHeight)||o.resizeWidth<1||o.resizeWidth>512||o.resizeHeight<1||o.resizeHeight>512||o.resizeQuality!=='medium'||!['none','flipY'].includes(o.imageOrientation))throw Error('photo cache texture source');
  const res=await fetch(u,{mode:'same-origin',credentials:'same-origin',redirect:'error',cache:'only-if-cached',signal:token.abort.signal});
  if(!res.ok||res.url!==u.href)throw Error('photo cache texture unavailable');
  const blob=await res.blob();if(token.cancelled)return;
  if(!blob.size||blob.size>8*1024*1024)throw Error('photo cache texture byte budget');
  bitmap=await createImageBitmap(blob,o);if(token.cancelled)return;
  if(bitmap.width!==o.resizeWidth||bitmap.height!==o.resizeHeight)throw Error('photo cache texture dimensions');
  texture(m.id,bitmap,m.meta);bitmap=null;send('ack',{id:m.id})
 }catch(e){if(!token.cancelled)send('error',{id:m.id,reason:String(e?.message||e)})}
 finally{bitmap?.close();if(cachedActive===token)cachedActive=null}
}
const specs=[[7.8,1.05,2.25,28,.76],[13.3,-4.4,4.6,35,.58],[-8.3,4.6,2.7,34,.72]];
function cameras(j){
 const car=new T.Vector3().fromArray(j.car),nose=new T.Vector3().fromArray(j.nose),side=new T.Vector3(-nose.z,0,nose.x);
 return j.sizes.map(([w,h],i)=>{
  const [f,s,high,fov,look]=specs[i],cam=new T.PerspectiveCamera(fov,w/h,.18,j.range);
  cam.position.copy(car).addScaledVector(nose,f).addScaledVector(side,s);cam.position.y=car.y+high;cam.lookAt(car.x,car.y+look,car.z);cam.updateMatrixWorld(true);return cam
 })
}
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
function plateCrop(plate,cam,w,h){
 if(!plate)return null;const m=new T.Matrix4().fromArray(plate);
 const pts=[[-.259,-.056],[-.259,.056],[.259,-.056],[.259,.056]].map(([x,y])=>new T.Vector3(x,y,0).applyMatrix4(m).project(cam));
 const xs=pts.map(p=>(p.x*.5+.5)*w),ys=pts.map(p=>(.5-p.y*.5)*h),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const cw=(x1-x0)*1.48,ch=(y1-y0)*1.75;
 return cw>=5&&ch>=3&&x0>=0&&x1<w&&y0>=0&&y1<h?{x:clamp((x0+x1-cw)/2,0,w-cw),y:clamp((y0+y1-ch)/2,0,h-ch),w:cw,h:ch}:null
}
function monochrome(bitmap,w,h){
 const gray=new OffscreenCanvas(w,h),ctx=gray.getContext('2d',{willReadFrequently:true});
 if(!ctx){bitmap.close?.();throw Error('photo 2d unavailable')}
 ctx.drawImage(bitmap,0,0,w,h);bitmap.close?.();const image=ctx.getImageData(0,0,w,h),a=image.data;
 let light=0,lo=255,hi=0;
 for(let i=0;i<a.length;i+=4){const k=(54*a[i]+183*a[i+1]+19*a[i+2]+128)>>8;a[i]=a[i+1]=a[i+2]=k;a[i+3]=255;if(k>4)light++;lo=Math.min(lo,k);hi=Math.max(hi,k)}
 if(light<100||hi-lo<12)throw Error('empty evidence render');ctx.putImageData(image,0,0);return gray.transferToImageBitmap()
}
function photoScene(j){
 const scene=new T.Scene();scene.background=new T.Color(0xc3d6e5);scene.fog=new T.FogExp2(0xc5d5de,2.1/j.range);
 const sun=new T.DirectionalLight(0xfff0dc,1.55),hemi=new T.HemisphereLight(0xf1f6ff,0x928e87,1.12);sun.position.set(-17,25,12);scene.add(sun,hemi);
 const mats=new Map();
 function mat(m){
  const k=JSON.stringify(m);if(!mats.has(k)){const map=textures.get(m.map)?.texture??null;
   mats.set(k,new T.MeshLambertMaterial({color:new T.Color().fromArray(m.color),map,vertexColors:m.vertexColors,side:T.DoubleSide,transparent:m.transparent,opacity:m.opacity,alphaTest:m.alphaTest,depthWrite:!m.transparent,forceSinglePass:true,toneMapped:false}))}
  return mats.get(k)
 }
 for(const d of j.meshes){
  const g=geometry.get(d.geometry)?.mesh;if(!g)throw Error('stale photo geometry');
  const materials=d.materials.map(mat),m=materials.length===1?materials[0]:materials,p=d.instances?new T.InstancedMesh(g,m,d.instances.count):new T.Mesh(g,m);
  if(d.instances){p.instanceMatrix.array.set(d.instances.matrix);p.instanceMatrix.needsUpdate=true;
   if(d.instances.color)p.instanceColor=new T.InstancedBufferAttribute(new Float32Array(d.instances.color),3)}
  p.name=d.name;p.matrixAutoUpdate=false;p.matrix.fromArray(d.matrix);
  if(d.weights&&p.morphTargetInfluences)p.morphTargetInfluences=d.weights.slice();
  scene.add(p)
 }
 return {scene,mats}
}
async function render(j){
 if(rendering){send('done',{id:j.id,reason:'worker busy'});return}rendering=true;renderId=j.id;
 const started=performance.now(),ms=[];let build=null,why=null,frames=0;
 try{
  if(cancelled.has(j.id))return;
  if(j.sizes?.length!==3||!j.sizes.every(([w,h])=>Number.isInteger(w)&&Number.isInteger(h)&&w>0&&w<=640&&h>0&&h<=432))throw Error('photo size budget');
  build=photoScene(j);const cams=cameras(j);
  for(const i of (j.indices??[0,1,2]).filter(i=>Number.isInteger(i)&&i>=0&&i<3)){
   // Yield between GPU submissions; no concurrent shots for multiple fines.
   await sleep(i?220:0);if(cancelled.has(j.id))break;
   const [w,h]=j.sizes[i],start=performance.now();
   let bitmap;
   if(renderer){
    renderer.setSize(w,h,false);renderer.render(build.scene,cams[i]);bitmap=monochrome(canvas.transferToImageBitmap(),w,h)
   }else{
    // Only on worker-WebGL refusal/failed render. Never pulls pixels from
    // the active driving context; assets/poses are the original evidence.
    softRender??=(await import('./ticket-worker-raster.js')).renderEvidence;
    bitmap=await softRender(build.scene,cams[i],w,h,()=>cancelled.has(j.id)||performance.now()-started>12000)
   }
   if(cancelled.has(j.id)){bitmap.close?.();break}
   const crop=i===0?plateCrop(j.plate,cams[i],w,h):i===2&&!j.plate?plateCrop(j.rearPlate,cams[i],w,h):null;
   const elapsed=performance.now()-start;ms.push(elapsed);frames++;
   send('frame',{id:j.id,index:i,bitmap,crop,elapsed},[bitmap])
  }
 }catch(e){why=String(e?.message||e)}
 finally{
  if(build){build.scene.clear();for(const m of build.mats.values())m.dispose();renderer?.renderLists.dispose()}
  rendering=false;renderId=null;const stopped=cancelled.delete(j.id);
  send('done',{id:j.id,frames,backend:renderer?'worker-webgl':'worker-cpu',reason:stopped?'cancelled':why,workerMs:performance.now()-started,shotMs:ms})
 }
}
self.onmessage=e=>{
 const m=e.data;
 try{
  if(m.kind==='geometry')define(m.id,m.spec,m.source);
  else if(m.kind==='chunk')chunk(m.id,m.key,m.offset,m.data);
  else if(m.kind==='geometry-done'){conclude(m.id);send('ack',{id:m.id})}
  else if(m.kind==='texture'){texture(m.id,m.bitmap,m.meta);send('ack',{id:m.id})}
  else if(m.kind==='cached-texture')cachedTexture(m);
  else if(m.kind==='free')for(const id of m.ids)free(id);
  else if(m.kind==='cancel'){if(m.id===renderId)cancelled.add(m.id)}
  else if(m.kind==='render')render(m.job);
 }catch(e){if(m.kind!=='free')send('error',{id:m.id,reason:String(e?.message||e)})}
};
try{
 canvas=new OffscreenCanvas(2,2);
 const gl=new URL(self.location.href).searchParams.has('cpu')?null:canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true,powerPreference:'low-power',preserveDrawingBuffer:false});
 if(!gl||new URL(self.location.href).searchParams.has('cpu'))throw Error('worker software rendering');
 renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false,antialias:false,powerPreference:'low-power'});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NoToneMapping;renderer.shadowMap.enabled=false;renderer.setPixelRatio(1);
 canvas.addEventListener?.('webglcontextlost',()=>send('unavailable',{reason:'photo worker context lost'}));send('ready')
}catch(e){
 renderer=null;
 try{const c=new OffscreenCanvas(2,2);if(!c.getContext('2d',{willReadFrequently:true})||typeof c.transferToImageBitmap!=='function')throw e;send('ready',{backend:'worker-cpu'})}
 catch(err){send('unavailable',{reason:String(err?.message||err)})}
}
