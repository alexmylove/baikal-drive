// Shape replacement only. Physics, spawning and path following belong to the game.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/addons/meshopt_decoder.module.js';
import files from './fleet-index.js';
import {prepare,damage} from './traffic-damage.js';
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), cache=new Map();
const url=(id,k)=>new URL('assets/traffic-r4/'+files[id][k],import.meta.url).href;
function load(id,k){
 const name=url(id,k);if(!cache.has(name))cache.set(name,loader.loadAsync(name).then(g=>{g.scene.updateMatrixWorld(true);return g.scene}).catch(e=>{cache.delete(name);throw e}));return cache.get(name)
}
const lamps=/^(?:Headlights|TailLights|IndicatorL|IndicatorR)$/;
function instantiate(template){
 const body=template.clone(true),wheels=[],doors=[],lights=[],skins=[],privateMats=new Map(),collectors=[];
 body.updateMatrixWorld(true);body.traverse(n=>{
  if(/^Wheel_/.test(n.name))wheels.push(n);
  if(/^Door_/.test(n.name))doors.push(n);
  if(/^Collector_/.test(n.name))collectors.push(n);
  if(!n.isMesh)return;
  n.castShadow=!n.material.transparent;n.receiveShadow=true;n.userData.keep=true;
  if(n.material.name==='Paint')skins.push([n,n.geometry,n.matrixWorld.clone()]);
  if(lamps.test(n.material.name)){
   if(!privateMats.has(n.material)){const m=n.material.clone();m.emissive.set(m.name==='Headlights'?0xfff1d0:m.name==='TailLights'?0xec2212:0xff9300);privateMats.set(n.material,m);lights.push(m)}
   n.material=privateMats.get(n.material)
  }
 });
 return {body,wheels,doors,lights,skins,collectors,dents:null}
}
function setHits(v,marks,length,width){
 if(v.dents===marks)return;v.dents=marks;
 const hits=(marks||[]).slice(-4).filter(m=>m.impact>=1.7).map(m=>prepare(m,width,length));
 for(const [mesh,src,mat] of v.skins){
  if(mesh.geometry!==src){mesh.geometry.dispose();mesh.geometry=src}
  if(!hits.length)continue;
  const g=src.clone(),a=g.getAttribute('position'),p=new Float32Array(3*a.count),vx=new T.Vector3();
  for(let i=0;i<a.count;i++){vx.fromBufferAttribute(a,i).applyMatrix4(mat).toArray(p,i*3)}
  g.setAttribute('position',new T.BufferAttribute(p,3));const result=damage(g,hits);g.dispose();
  if(result){result.applyMatrix4(mat.clone().invert());mesh.geometry=result}
 }
}
export function attachFleet(root,id,{wire=false}={}){
 id=String(id);if(!files[id])return root;
 const original=root.children.slice(),versions=[],pending=new Map(),data=root.userData;
 const wireNames=['Штанга','Трос штангоуловителя','Sliding shoe'];
 const hooks={...data};let wanted=-1,live=null,meters=0,open=0,lighting=[false,true,0],marks=null;
 function keepState(){
  for(const w of live.wheels)w.rotation.x=-meters/(w.userData.rollingRadiusM||w.position.y||.32);
  for(const d of live.doors)d.rotation.y=(d.name.endsWith('_A')?-1:1)*open*1.22;
  for(const m of live.lights){const [br,on,t]=lighting;m.emissiveIntensity=m.name==='TailLights'?(br?2.45:on?.27:.06):m.name==='Headlights'?(on?1.62:.145):(m.name==='IndicatorL'?t<0:t>0)?2.75:.04}
  setHits(live,marks,data.length||12,data.width||2.5);
 }
 function show(k){
  if(k!==wanted||!versions[k]||live===versions[k])return;
  if(live)live.body.visible=false;
  for(const n of original)if(n.name!=='Contact'&&!(wire&&wireNames.includes(n.name)))n.visible=false;
  live=versions[k];live.body.visible=true;data.fleetLOD=k;data.fleetId=id;keepState()
 }
 function distance(d){
  const k=wanted===0&&d<26?0:wanted===1&&d>21&&d<79?1:wanted===2&&d>69?2:d<24?0:d<75?1:2;
  wanted=k;if(versions[k]){show(k);return}if(pending.has(k))return;
  pending.set(k,load(id,k).then(template=>{
   const v=instantiate(template);if(wire)for(const o of v.collectors)o.visible=false;
   versions[k]=v;v.body.name='fleet-r4/'+id+'/LOD'+k;v.body.visible=false;root.add(v.body);show(k)
  }).catch(e=>console.warn('Traffic model unavailable',id,k,e.message)));
 }
 data.setDistance=d=>{if(!live)hooks.setDistance?.(d);distance(d)};
 data.setTravel=m=>{meters=m;if(live)for(const w of live.wheels)w.rotation.x=-m/(w.userData.rollingRadiusM||w.position.y||.32);else hooks.setTravel?.(m)};
 data.setDoor=o=>{open=o;if(live)for(const d of live.doors)d.rotation.y=(d.name.endsWith('_A')?-1:1)*o*1.22;else hooks.setDoor?.(o)};
 data.setLights=(b,on,t)=>{lighting=[b,on,t];if(live){for(const m of live.lights)m.emissiveIntensity=m.name==='TailLights'?(b?2.45:on?.27:.06):m.name==='Headlights'?(on?1.62:.145):(m.name==='IndicatorL'?t<0:t>0)?2.75:.04}else hooks.setLights?.(b,on,t)};
 data.setDents=next=>{marks=next??null;if(live)setHits(live,marks,data.length||12,data.width||2.5);else hooks.setDents?.(next)};
 return root
}
// Parked rows keep instancing. Shared GLB meshes are baked once per tier;
// instance matrices and colours vary per bay. Preserve the native plate batch.
export function parkFleet(parent,placements){
 const temp=new T.Matrix4();let gone=false;const own=[];
 function dispose(){gone=true;for(const m of own)m.dispose();parent.removeEventListener('removed',dispose)}
 parent.addEventListener('removed',dispose);
 for(let id=0;id<4;id++){
  const items=placements.filter(v=>v.style===id);if(!items.length)continue;
  const lod=new T.LOD(),centre=lod.position;let radius=0;
  for(const v of items)centre.add(new T.Vector3().setFromMatrixPosition(v.matrix));centre.divideScalar(items.length);
  for(const v of items)radius=Math.max(radius,new T.Vector3().setFromMatrixPosition(v.matrix).distanceTo(centre));
  parent.add(lod);
  for(const k of [2,1,0]){
   const group=new T.Group();lod.addLevel(group,k===0?0:k===1?18+radius*.3:43+radius,.1);
   load('park'+id,k).then(model=>{if(gone)return;model.traverse(mesh=>{
    if(!mesh.isMesh||mesh.material.name.includes('Dynamic_Parking_Plate'))return;
    const batch=new T.InstancedMesh(mesh.geometry,mesh.material,items.length);batch.name='fleet-r4/park'+id+'/LOD'+k;
    batch.userData.keep=true;batch.castShadow=k===0&&!mesh.material.transparent;batch.receiveShadow=true;
    items.forEach((v,i)=>{temp.copy(v.matrix);temp.elements[12]-=centre.x;temp.elements[13]-=centre.y;temp.elements[14]-=centre.z;
     batch.setMatrixAt(i,temp.multiply(mesh.matrixWorld));if(mesh.material.name==='Paint')batch.setColorAt(i,new T.Color(v.tint))});
    batch.computeBoundingSphere();group.add(batch);own.push(batch)
   })}).catch(e=>console.warn('Parking model unavailable',id,k,e.message))
  }
 }
}