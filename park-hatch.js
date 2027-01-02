import * as T from 'three';
import {mintParking} from './traffic-ru.js';
import shell from './park-hatch-preview.js';
import {finishCode,coatPanel} from './park-hatch-paint.js';
import {desktopTier} from './desktop-quality.js';

// Permanent hashed placement, independent of the order a street streams.
// Only a subset of the unassigned compact bays changes; the earlier four styles remain.
export function hatchSlot(x,z){
 const h=Math.imul(Math.round(x*11),73856093)^Math.imul(Math.round(z*11),19349663);
 return ((h^(h>>>16))>>>0)%7<3
}
let cached=null;
function preview(){
 if(cached)return cached;
 const decode=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0)),src=decode(shell[0]),ib=decode(shell[1]),pb=decode(shell[2]),n=src.length/8;
 const p=new Float32Array(3*n),no=new Float32Array(3*n),uv=new Float32Array(2*n),ix=new Uint16Array(ib.length/2),v=new T.Vector3();
 for(let i=0,k=0;i<n;i++,k+=8){p.set([src[k]/255*2-1,src[k+1]/255*1.57-.02,src[k+2]/255*3.84-1.92],3*i);
 v.set(src[k+3]/127.5-1,src[k+4]/127.5-1,src[k+5]/127.5-1).normalize().toArray(no,3*i);uv.set([src[k+6]/255,src[k+7]/255],i*2)}
 for(let i=0;i<ix.length;i++)ix[i]=ib[2*i]+256*ib[2*i+1];
 const w=pb[0]+256*pb[1],h=pb[2]+256*pb[3],rgba=new Uint8Array(w*h*4);
 let at=388,o=0;const put=id=>{rgba[o++]=pb[4+3*id];rgba[o++]=pb[5+3*id];rgba[o++]=pb[6+3*id];rgba[o++]=255};
 while(at<pb.length){const tag=pb[at++];if(tag>127){const id=pb[at++];for(let j=0;j<tag-127;j++)put(id)}else for(let j=0;j<=tag;j++)put(pb[at++])}
 const map=new T.DataTexture(rgba,w,h);map.colorSpace=T.SRGBColorSpace;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(no,3));
 g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingSphere();
 return cached=[g,new T.MeshStandardMaterial({map,metalness:.18,roughness:.5})]
}

export {preview as hatchPreview};
export function parkHatch(parent,items,load,borrow,mobile,retryShared=()=>false){
 const centre=new T.Vector3(),point=new T.Vector3(),m=new T.Matrix4();for(const r of items)centre.add(point.setFromMatrixPosition(r.matrix));centre.divideScalar(items.length);
 const radius=items.reduce((v,r)=>Math.max(v,point.setFromMatrixPosition(r.matrix).distanceTo(centre)),0);
 const lod=new T.LOD();lod.name='Parked compact hatch';lod.position.copy(centre);parent.add(lod);
 const plates=mintParking(lod,items,centre);
 const groups=[],leases=new Set(),pending=new Map(),failed=new Map();
 const finish=items.map(v=>finishCode(v.matrix.elements[12],v.matrix.elements[14]));
 const toned=finish.some(c=>c.r!==0),paints=new Set();let gone=false;
 function inst(geo,mat,local,name,paint=false){
  const material=toned&&paint?coatPanel(mat,local):mat;
  const out=new T.InstancedMesh(geo,material,items.length);out.name=name;out.userData.keep=true;
  if(material!==mat){paints.add(material);finish.forEach((v,i)=>out.setColorAt(i,v))}
  items.forEach((v,i)=>{m.copy(v.matrix);m.elements[12]-=centre.x;m.elements[13]-=centre.y;m.elements[14]-=centre.z;if(local)m.multiply(local);out.setMatrixAt(i,m)});
  out.receiveShadow=true;out.computeBoundingSphere();return out
 }
 function addLevel(k){const g=new T.Group();g.name='Parked hatch LOD'+k;g.visible=k===2;groups[k]=g;lod.addLevel(g,k===0?0:k===1?202+radius:340+radius,.08);return g}
 const f=addLevel(2),[geo,mat]=preview(),bridge=inst(geo,mat,null,'Parked hatch/cold shell',true);f.add(bridge);
 function request(k){if(gone||groups[k]?.userData.ready||pending.has(k)||(failed.get(k)??0)>performance.now()||retryShared(k))return;
  const g=groups[k]??addLevel(k),lease=mobile?borrow('park4',k):null;if(lease)leases.add(lease);
  const rejected=()=>{if(gone)return;if(lease&&leases.delete(lease))lease.release();failed.set(k,performance.now()+8000)};
  const p=(lease?.promise??load('park4',k)).then(template=>{
   if(gone)return;if(!template){rejected();return}
   // Assemble off the live group; never replace the on-screen model with a half-built one.
   const stash=[];template.traverse(o=>{if(o.isMesh){let node=o;while(node&&node.name!=='Body')node=node.parent;const b=inst(o.geometry,o.material,o.matrixWorld,'Parking hatch/LOD'+k+'/'+o.name,!!node);b.castShadow=k===0;stash.push(b)}});
   if(!stash.length){rejected();return}
   g.add(...stash);g.userData.ready=true;
   if(k===2)bridge.visible=false;
  }).catch(rejected).finally(()=>pending.delete(k));pending.set(k,p)
 }
 const eye=new T.Vector3(),world=new T.Vector3();let previous=2;
 lod.update=function(camera){
  this.getWorldPosition(world);camera.getWorldPosition(eye);const d=eye.distanceTo(world),q=mobile?2:desktopTier;
  const a=202+radius,b=340+radius,mid=102+radius,lead=camera.userData.parkLead||0;
  const target=q>=2?2:q===1?(d<mid*(previous===1?1.09:1)?1:2):d<a*(previous===0?1.08:1)?0:d<b*(previous===1?1.08:1)?1:2;
  if(q<2&&d<b+72+(q===0?lead:0))request(1);if(q===0&&d<a+65+lead)request(0);if(target!==2)request(target);if(d<(q>=2?125:430)+radius+(q===0?lead:0))request(2);
  // Keep a complete finer mesh if the outgoing range is still cold.
  const selected=groups[target]?.userData.ready?target:
   q===0&&groups[1]?.userData.ready?1:q===0&&groups[0]?.userData.ready?0:2;previous=target;
  groups.forEach((g,k)=>g.visible=k===selected);
  const shellOnly=!groups[2].userData.ready||d>(q>=2?135:430)+radius;plates(d>130+radius?-1:selected===2&&shellOnly?3:selected);for(const m of groups[2].children)m.visible=m===bridge?shellOnly:!shellOnly
 };
 const dispose=()=>{if(gone)return;gone=true;lod.getObjectByName("RU Type 1").dispose();for(const g of groups)if(g)for(const m of g.children)m.dispose();for(const l of leases)l.release();leases.clear();for(const m of paints)m.dispose();paints.clear();parent.removeEventListener('removed',dispose)};
 parent.addEventListener('sector-dispose',dispose);parent.addEventListener('removed',dispose);
 return lod
}