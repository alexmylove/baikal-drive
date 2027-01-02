import * as T from 'three';
import payload from './park-micra-shell.js';
import {desktopTier} from './desktop-quality.js';

// One verified, already-existing compact parking bay only. Source geometry and
// original public CC BY 4.0 attribution are in the asset notice. No actor is
// created, moved, or assigned to the moving traffic pool.
let packed;
// The only mapped Micra bay is rebuilt when its sector streams again.
// Mobile tier requests name the same park5 URL across those lifetimes.
// Record actual network/decoder rejection once per shared lease promise;
// cancellation (null) and malformed mount remain local to the sector.
const mobileMicraRetry=new Map(),mobileMicraJobs=new WeakMap();
function micraMobileRequest(lease,k){
 let result=mobileMicraJobs.get(lease.promise);
 if(!result){result=lease.promise.then(model=>{if(model)mobileMicraRetry.delete(k);return model},error=>{mobileMicraRetry.set(k,performance.now()+8000);throw error});mobileMicraJobs.set(lease.promise,result)}
 return result
}
function shell(){
 if(packed)return packed;
 const [mn,mx,packedVerts,packedIdx,colors,surface]=payload,decode=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0)),src=decode(packedVerts),ib=decode(packedIdx),count=src.length/10;
 const p=new Float32Array(count*3),n=new Float32Array(count*3),uv=new Float32Array(count*2),idx=new Uint16Array(ib.length/2),normal=new T.Vector3();
 for(let i=0,k=0;i<count;i++,k+=10){
  for(let j=0;j<3;j++)p[i*3+j]=mn[j]+(src[k+2*j]+256*src[k+2*j+1])/65535*(mx[j]-mn[j]);
  const sn=v=>(v>127?v-256:v)/127;normal.set(sn(src[k+6]),sn(src[k+7]),sn(src[k+8])).normalize().toArray(n,i*3);
  uv.set([(src[k+9]+.5)/16,.5],2*i)
 }
 for(let i=0;i<idx.length;i++)idx[i]=ib[2*i]+256*ib[2*i+1];
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingSphere();
 const tex=(pixels,srgb)=>{const t=new T.DataTexture(new Uint8Array(pixels),16,1);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.magFilter=t.minFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return t};
 const map=tex(colors,true),pt=tex(surface,false),material=new T.MeshStandardMaterial({map,metalness:1,roughness:1,metalnessMap:pt,roughnessMap:pt,side:T.DoubleSide});material.name='MicraStaticAtlas';return packed=[g,material]
}
export function parkMicra(parent,items,load,borrow,mobile){
 const center=new T.Vector3(),point=new T.Vector3(),m=new T.Matrix4();for(const r of items)center.add(point.setFromMatrixPosition(r.matrix));center.divideScalar(items.length);const radius=items.reduce((v,r)=>Math.max(v,point.setFromMatrixPosition(r.matrix).distanceTo(center)),0);
 const lod=new T.LOD();lod.name='Parked Micra';lod.position.copy(center);parent.add(lod);const groups=[],pending=new Map(),failed=new Map(),leases=new Set();let gone=false,previous=2;
 function level(k){const g=new T.Group();g.name='Parked Micra LOD'+k;g.visible=k===2;groups[k]=g;lod.addLevel(g,k===0?0:k===1?202+radius:430+radius,.08);return g}
 function instance(geometry,material,local,name){const o=new T.InstancedMesh(geometry,material,items.length);o.name=name;o.userData.keep=true;o.receiveShadow=true;items.forEach((v,i)=>{m.copy(v.matrix);m.elements[12]-=center.x;m.elements[13]-=center.y;m.elements[14]-=center.z;if(local)m.multiply(local);o.setMatrixAt(i,m)});o.computeBoundingSphere();return o}
 const [geometry,material]=shell(),cold=level(2);cold.add(instance(geometry,material,null,'Parked Micra/cold shell'));cold.userData.ready=true;
 function request(k){
  if(gone||groups[k]?.userData.ready||pending.has(k)||(failed.get(k)??0)>performance.now()||mobile&&(mobileMicraRetry.get(k)??0)>performance.now())return;
  const g=groups[k]??level(k),lease=mobile?borrow('park5',k):null;if(lease)leases.add(lease);
  const reject=()=>{if(gone)return;if(lease&&leases.delete(lease))lease.release();failed.set(k,performance.now()+8000)};
  const p=(lease?micraMobileRequest(lease,k):load('park5',k)).then(template=>{
   if(gone)return;if(!template){reject();return}const meshes=[];template.traverse(o=>{if(o.isMesh){const b=instance(o.geometry,o.material,o.matrixWorld,'Parking Micra/LOD'+k+'/'+o.name);b.castShadow=k===0;meshes.push(b)}});
   // Each genuine static tier has one atlas mesh. Refuse an empty or malformed
   // template, keep a visible far shell, and use the bounded retry cadence.
   if(meshes.length!==1){for(const b of meshes)b.dispose();reject();return}g.add(meshes[0]);g.userData.ready=true;
  }).catch(reject).finally(()=>pending.delete(k));pending.set(k,p)
 }
 const eye=new T.Vector3(),world=new T.Vector3();lod.update=function(camera){
  this.getWorldPosition(world);camera.getWorldPosition(eye);const d=eye.distanceTo(world),q=mobile?2:desktopTier;
  const hi=202+radius,lo=q===0?430+radius:135+radius;
  const target=q===0&&d<hi*(previous===0?1.08:1)?0:d<lo*(previous===1?1.07:1)?1:2;
  if(q===0&&d<hi+65)request(0);if(d<lo+24)request(1);
  const selected=groups[target]?.userData.ready?target:target===0&&groups[1]?.userData.ready?1:2;previous=target;groups.forEach((g,k)=>g.visible=k===selected)
 };
 const dispose=()=>{if(gone)return;gone=true;for(const g of groups)if(g)for(const o of g.children)o.dispose();for(const l of leases)l.release();leases.clear();parent.removeEventListener('removed',dispose)};
 parent.addEventListener('sector-dispose',dispose);parent.addEventListener('removed',dispose);return lod
}
