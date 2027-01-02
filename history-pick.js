import * as T from 'three';
import {hKey} from './history-tags.js';
// Candidate geometry is genuinely rendered geometry, not approximate spheres.
// Spheres are only the broad phase. Exact triangles decide final hit position.
const ray=new T.Raycaster(),ndc=new T.Vector2(),sphere=new T.Sphere(),v=new T.Vector3(),hits=[];
const surface=new T.MeshBasicMaterial({side:T.DoubleSide}),depthMat=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,blending:T.NoBlending,side:T.DoubleSide});
function crop(owner,start,count,faces=null){
 const g=owner.geometry,ids=faces||g.index.array.subarray(start,start+count),pos=g.attributes.position;
 // Both CPU builders issue vertices in face order. Compact copies keep GPU
 // residency, bounds and triangle raycasts proportional to this landmark.
 let min=Infinity,max=-Infinity;for(let i=0;i<ids.length;i++){min=Math.min(min,ids[i]);max=Math.max(max,ids[i])}
 const arr=new Float32Array((max-min+1)*3),ind=new (max-min>65535?Uint32Array:Uint16Array)(ids.length);
 for(let i=min;i<=max;i++){const j=(i-min)*3;arr[j]=pos.getX(i);arr[j+1]=pos.getY(i);arr[j+2]=pos.getZ(i)}
 for(let i=0;i<ids.length;i++)ind[i]=ids[i]-min;
 const child=new T.BufferGeometry();child.setAttribute('position',new T.BufferAttribute(arr,3));child.setIndex(new T.BufferAttribute(ind,1));child.computeBoundingSphere();child.computeBoundingBox();return child
}
function structure(node,items){
 const guide=items.get('quarter130')?.bind;
 const rows=[],owned=[];let gone=false,indices=0;
 function add(obj,id,span,panel=false,faces=null){
  if(!id||!obj.geometry?.attributes.position)return;
  rows.push({owner:obj,id,span,panel,faces,proxy:null});if(span)indices+=span[1];else if(faces)indices+=faces.length
 }
 function visit(obj,inherited){
  const k=obj.userData.historyId||inherited;
  if(obj.isMesh&&!obj.isInstancedMesh){
   if(k)add(obj,k,null);else{
    for(const [id,a,n] of obj.geometry?.userData.hRanges||[])add(obj,id,[a,n]);
    // Exact faces use the shared position buffer, independent of draw ranges.
    if(obj.geometry?.userData.chapelFaces&&items.get('japanese-memorial')?.bind)
     for(const faces of obj.geometry.userData.chapelFaces)add(obj,'japanese-memorial',null,false,faces);
    if(items.get('planetarium')?.bind)for(const faces of obj.geometry?.userData.planetariumFaces||[])add(obj,'planetarium',null,false,faces);
    if(items.get('diagnostic-centre')?.bind)for(const faces of obj.geometry?.userData.clinicFaces||[])add(obj,'diagnostic-centre',null,false,faces);
    if(items.get('sibir-hotel')?.bind)for(const faces of obj.geometry?.userData.sibirHotelFaces||[])add(obj,'sibir-hotel',null,false,faces);
    if(items.get('inyaz')?.bind)for(const faces of obj.geometry?.userData.inyazFaces||[])add(obj,'inyaz',null,false,faces);
    if(items.get('treasury')?.bind)for(const faces of obj.geometry?.userData.treasuryFaces||[])add(obj,'treasury',null,false,faces);
    if(items.get('state-bank-ussr')?.bind)for(const faces of obj.geometry?.userData.bankUSSRFaces||[])add(obj,'state-bank-ussr',null,false,faces);
    // quarterGuide shares one atlas and mesh between a veranda sign and the
    // district map. Only the two front triangles at the map post belong here.
    if(guide?.mesh&&guide.anchor?.length===2&&obj.name===guide.mesh){
     const g=obj.geometry,p=g.attributes.position,ix=g.index?.array;
     if(ix?.length===12&&p.count===8&&obj.material?.side===T.FrontSide&&
        Math.hypot(obj.position.x-guide.anchor[0],obj.position.z-guide.anchor[1])<.01&&
        [4,6,5,6,7,5].every((v,i)=>ix[6+i]===v&&Math.hypot(p.getX(v),p.getZ(v))<.5))
      add(obj,'quarter130',[6,6],true)
    }
   }
  }
  for(const c of obj.children)visit(c,k)
 }
 visit(node,null);
 function dispose(){
  if(gone)return;gone=true;
  for(const geo of owned)geo.dispose();for(const e of rows)e.proxy=null;
  rows.length=0;owned.length=0;node.removeEventListener('sector-dispose',dispose);
  node.removeEventListener('removed',dispose)
 }
 node.addEventListener('sector-dispose',dispose);node.addEventListener('removed',dispose);
 return {rows,owned,indices}
}
function isVisible(o){for(;o;o=o.parent)if(!o.visible)return false;return true}
// A crop is potentially a large copy. Reject only a ray that cannot meet
// the real indexed span; never create a coarse selectable hitbox.
const probeBounds=new T.Box3();
function boxMiss(local,matrix){
 if(local.isEmpty())return false;
 probeBounds.copy(local).applyMatrix4(matrix).expandByScalar(.02);
 // Bounds are only a conservative broad phase. Ambiguous / invalid
 // numbers fall back to the original exact-mesh path.
 if(!Number.isFinite(probeBounds.min.x+probeBounds.min.y+probeBounds.min.z+
                     probeBounds.max.x+probeBounds.max.y+probeBounds.max.z))return false;
 return !ray.ray.intersectsBox(probeBounds)
}
function cropMiss(e){
 const o=e.owner,g=o.geometry,p=g.attributes.position,ix=g.index,m=o.matrixWorld;
 if(o.isSkinnedMesh||g.morphAttributes.position||!ix||!p||
    p.itemSize!==3||p.normalized||p.isInterleavedBufferAttribute||
    !(p.array instanceof Float32Array)||p.version||ix.version||
    p.usage!==T.StaticDrawUsage||ix.usage!==T.StaticDrawUsage)return false;
 const previous=e.bounds;
 if(previous){
  if(previous.p!==p||previous.ix!==ix||previous.pv!==p.version||previous.iv!==ix.version)return false;
  return boxMiss(previous.box,m)
 }
 // The source mesh has normally been frustum-tested by the renderer.
 // Reuse any existing whole-mesh bound before scanning its tagged span.
 if(g.boundingBox){if(boxMiss(g.boundingBox,m))return true}
 else if(g.boundingSphere&&Number.isFinite(g.boundingSphere.radius)&&g.boundingSphere.radius>=0){
  const {center,radius}=g.boundingSphere;
  probeBounds.min.copy(center).addScalar(-radius);probeBounds.max.copy(center).addScalar(radius);
  if(boxMiss(probeBounds,m))return true
 }
 let bounds;
 {
  const [start,count]=e.span,ids=ix.array,xyz=p.array;
  if(start<0||count<=0||start+count>ids.length)return false;
  const box=new T.Box3(),end=start+count;
  for(let i=start;i<end;i++){
   const n=ids[i]*3;
   v.set(xyz[n],xyz[n+1],xyz[n+2]);
   if(!Number.isFinite(v.x+v.y+v.z))return false;
   box.expandByPoint(v)
  }
  bounds=e.bounds={box,p,ix,pv:p.version,iv:ix.version};
 }
 if(bounds.p!==p||bounds.ix!==ix||bounds.pv!==p.version||bounds.iv!==ix.version)return false;
 return boxMiss(bounds.box,m)
}
const vertex='varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}';
const probeVert='uniform vec3 pos;uniform vec2 pixel;void main(){gl_Position=vec4(pos.xy+position.xy*pixel,pos.z,1.);}';
const probeFrag='uniform bool film;uniform sampler2D mainDepth;uniform vec2 resolution;uniform float selectedZ;void main(){if(film && selectedZ>texture2D(mainDepth,gl_FragCoord.xy/resolution).r+.00000025)discard;gl_FragColor=vec4(0.);}';
const borderFrag=`
#include <packing>
varying vec2 coord;uniform sampler2D mask,mainDepth;uniform vec2 stepPx;uniform bool film;
float z(vec2 uv){return unpackRGBAToDepth(texture2D(mask,uv));}
void main(){
 float center=z(coord),l=z(coord-vec2(stepPx.x,0.)),r=z(coord+vec2(stepPx.x,0.)),b=z(coord-vec2(0.,stepPx.y)),t=z(coord+vec2(0.,stepPx.y));
 float nearest=min(min(l,r),min(t,b)),furthest=max(max(l,r),max(t,b));bool inside=center<.99999;
 if((inside&&furthest<.99999)||(!inside&&nearest>=.99999))discard;
 float surfaceZ=inside?center:nearest;
 if(film&&surfaceZ>texture2D(mainDepth,coord).r+.0000013)discard;
 // A dark outer and pale lime inner stroke stay readable over snow and night.
 gl_FragDepth=clamp(surfaceZ-.000001,0.,1.);gl_FragColor=inside?vec4(.85,.98,.44,.96):vec4(.04,.12,.08,.82);
}`;
function fullscreen(mat){
 const s=new T.Scene(),m=new T.Mesh(new T.PlaneGeometry(2,2),mat);m.frustumCulled=false;s.add(m);return s
}
const filter=T.NearestFilter;
// Native sectors follow the walking player while the car can stay far behind.
const selectionStation=stage=>{const walk=stage.walk;return walk?.active&&walk.mode==='walk'&&Number.isFinite(walk.p?.s)?walk.p.s:stage.sim.p.s};
export class HistoryPicker{
 constructor(stage,items){
  this.stage=stage;this.items=items;this.cache=new WeakMap();this.mode='';this.pass=0;this.picks=0;this.queries=0;this.lastPickMs=0;this.peakPickMs=0;
  this.screenCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
  this.proxyScene=new T.Scene();this.proxyScene.overrideMaterial=depthMat;
  const u=this.probeU={pos:{value:new T.Vector3()},pixel:{value:new T.Vector2()},resolution:{value:new T.Vector2()},film:{value:false},mainDepth:{value:null},selectedZ:{value:0}};
  this.probeMat=new T.ShaderMaterial({vertexShader:probeVert,fragmentShader:probeFrag,uniforms:u,depthTest:true,depthWrite:false,colorWrite:false});
  this.probeQuad=fullscreen(this.probeMat);this.query=null;
  const ou=this.edgeU={mask:{value:null},mainDepth:{value:null},stepPx:{value:new T.Vector2()},film:{value:false}};
  this.edgeMat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:borderFrag,uniforms:ou,depthWrite:false,transparent:true});
  this.edge=fullscreen(this.edgeMat);this.rt=null
 }
 structure(node){let s=this.cache.get(node);if(!s)this.cache.set(node,s=structure(node,this.items));return s}
 sync(pos=selectionStation(this.stage)){
  const s=this.stage,w=s.world,groups=[];if(!w)return groups;
  for(const [id,p] of w.poi)if(p.g.isObject3D&&p.g.visible&&this.items.has(hKey(id)))groups.push(this.structure(p.g));
  for(const [i,p] of w.segments)if(p.g.visible&&Math.abs(i*250+125-pos)<880)groups.push(this.structure(p.g));
  return groups
 }
 parts(id,groups=this.sync(),pickOnly=false){
  const out=[];for(const group of groups)for(const e of group.rows){
   if(id!==e.id||!isVisible(e.owner)||e.owner.material?.visible===false)continue;
   if(!e.proxy){
    if(pickOnly&&e.span&&cropMiss(e))continue;
    const g=e.faces?crop(e.owner,0,0,e.faces):e.span?crop(e.owner,...e.span):e.owner.geometry;
    e.bounds=null;
    if(e.span||e.faces)group.owned.push(g);
    if(!g.boundingSphere)g.computeBoundingSphere();
    e.proxy=new T.Mesh(g,e.panel?e.owner.material:surface);e.proxy.matrixAutoUpdate=false;e.proxy.matrixWorldAutoUpdate=false;
   }
   e.proxy.matrixWorld.copy(e.owner.matrixWorld);out.push(e.proxy)
  }return out
 }
 hit(camera,x,y){
  const t=performance.now(),stage=this.stage,canvas=stage.renderer.domElement,rect=canvas.getBoundingClientRect();
  // GPU visibility is tested against one raster sample, not the boundary
  // between two samples. Cast through the centre of the actual display
  // pixel so the CPU and the depth test look at the same sloping face.
  const w=canvas.width,h=canvas.height,u=(x-rect.left)/rect.width,vv=(y-rect.top)/rect.height;
  if(!w||!h||!(u>=0&&u<1&&vv>=0&&vv<1))return null;
  ndc.set((Math.floor(u*w)+.5)/w*2-1,1-(Math.floor(vv*h)+.5)/h*2);
  ray.setFromCamera(ndc,camera);ray.near=camera.near;ray.far=Math.min(camera.far,850);
  const pos=selectionStation(stage),groups=this.sync(pos);let best=null,snap=null,indices=0;
  for(const group of groups)indices+=group.indices;
  // Small scenes are already cheap to crop; keep their original path.
  const broadPick=indices>=30000;
  for(const entry of this.items.values()){
   if(!entry.bind||Math.abs(entry.routeM-pos)>850)continue;
   // Offshore rocks are physically tiny (1.5 m, >550 m from the road).
   // Save an on-screen aim only; a real, visible triangle still has to be hit.
   const aim=entry.bind.distantAim;
   if(aim && !snap && camera.position.distanceTo(v.fromArray(aim))>180){
    v.project(camera);
    if(v.z>=-1 && v.z<=1 && Math.abs(v.x)<=1 && Math.abs(v.y)<=1 &&
       Math.hypot((v.x-(u*2-1))*rect.width/2,(v.y-(1-vv*2))*rect.height/2)<=8)
     snap={id:entry.id,uv:new T.Vector2(v.x,v.y)};
   }
   for(const obj of this.parts(entry.id,groups,broadPick)){
    sphere.copy(obj.geometry.boundingSphere).applyMatrix4(obj.matrixWorld);
    if(!ray.ray.intersectsSphere(sphere)||ray.ray.origin.distanceTo(sphere.center)-sphere.radius>ray.far)continue;
    hits.length=0;obj.raycast(ray,hits);for(const h of hits)if(h.distance<ray.far){
     ray.far=h.distance;const p=h.point.clone().project(camera);best={id:entry.id,ndc:p,world:h.point.clone(),distance:h.distance,x,y}
    }
   }
  }
  if(!best&&snap){
   ray.setFromCamera(snap.uv,camera);
   for(const obj of this.parts(snap.id,groups,broadPick)){
    hits.length=0;obj.raycast(ray,hits);
    for(const h of hits)if(h.distance<ray.far){
     ray.far=h.distance;const world=h.point.clone();
     best={id:snap.id,ndc:world.clone().project(camera),world,distance:h.distance,x,y}
    }
   }
  }
  this.picks++;this.lastPickMs=performance.now()-t;this.peakPickMs=Math.max(this.lastPickMs,this.peakPickMs);return best
 }
 poll(r){
  const gl=r.getContext(),q=this.query;if(!q||!gl.getQueryParameter(q.handle,gl.QUERY_RESULT_AVAILABLE))return;
  this.query=null;const visible=gl.getQueryParameter(q.handle,gl.QUERY_RESULT);gl.deleteQuery(q.handle);if(!q.stale)q.callback(visible)
 }
 forget(r){if(this.query){const gl=r.getContext();gl.deleteQuery(this.query.handle);this.query=null}}
 probe(r,cam,tex,hit,callback){
  if(this.query)return false;
  const gl=r.getContext(),handle=gl.createQuery();if(!handle)return false;
  const w=r.domElement.width,h=r.domElement.height,u=this.probeU;
  u.pos.value.copy(hit.ndc);u.pos.value.z-=.0000005;u.pixel.value.set(1.05/w,1.05/h);
  u.resolution.value.set(w,h);u.film.value=!!tex;u.mainDepth.value=tex;u.selectedZ.value=hit.ndc.z*.5+.5;
  this.probeMat.depthTest=!tex;let clear=r.autoClear,sort=r.sortObjects;
  try{r.autoClear=false;r.sortObjects=false;gl.beginQuery(gl.ANY_SAMPLES_PASSED,handle);
    try{r.render(this.probeQuad,this.screenCam)}finally{gl.endQuery(gl.ANY_SAMPLES_PASSED)}
  }finally{r.autoClear=clear;r.sortObjects=sort}
  this.queries++;this.query={handle,callback};return true
 }
 outline(r,cam,tex,id){
  const parts=this.parts(id);if(!parts.length)return;
  const w=r.domElement.width,h=r.domElement.height,k=Math.min(1,768/Math.max(w,h)),a=Math.max(2,Math.round(w*k)),b=Math.max(2,Math.round(h*k));
  if(!this.rt)this.rt=new T.WebGLRenderTarget(a,b,{minFilter:filter,magFilter:filter,depthBuffer:true});
  this.rt.setSize(a,b);this.edgeU.mask.value=this.rt.texture;
  this.edgeU.mainDepth.value=tex;this.edgeU.film.value=!!tex;this.edgeMat.depthTest=!tex;
  const px=Math.max(1.05,.00175*Math.max(a,b));this.edgeU.stepPx.value.set(px/a,px/b);
  const oldClear=r.autoClear,c=r.getClearColor(new T.Color()),alpha=r.getClearAlpha(),target=r.getRenderTarget();
  try{r.autoClear=false;this.proxyScene.add(...parts);r.setRenderTarget(this.rt);r.setClearColor(0xffffff,1);r.clear();
   r.render(this.proxyScene,cam);r.setRenderTarget(target);r.render(this.edge,this.screenCam);this.pass++;
  }finally{this.proxyScene.remove(...parts);r.setRenderTarget(target);r.autoClear=oldClear;r.setClearColor(c,alpha)}
 }
}
