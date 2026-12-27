// Shape replacement only. Physics, spawning and path following belong to the game.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/addons/meshopt_decoder.module.js';
import files from './fleet-index.js';
import {prepare,damage} from './traffic-damage.js';
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), cache=new Map();
const url=(id,k)=>new URL('assets/traffic-r4/'+files[id][k]+'?v=r6',import.meta.url).href;
function load(id,k){
 const name=url(id,k);if(!cache.has(name))cache.set(name,loader.loadAsync(name).then(g=>{g.scene.updateMatrixWorld(true);return g.scene}).catch(e=>{cache.delete(name);throw e}));return cache.get(name)
}
const lamps=/^(?:Headlights|TailLights|IndicatorL|IndicatorR)$/;
// Some R6 lamps combine their two lenses in one mesh without indicator
// materials. Reserve the outside of each actual lens. No new geometry,
// draw calls or spot lights. Quantized positions are in mesh-local units.
function signalSection(mesh,turn){
 const g=mesh.geometry,m=mesh.material;
 if(!g.boundingBox)g.computeBoundingBox();
 const {min,max}=g.boundingBox;
 const center=(min.x+max.x)*.5,radius=(max.x-min.x)*.5;
 if(!(radius>0))return;
 const direction=mesh.matrixWorld.elements[0]<0?-1:1;
 const lens=new T.Vector2(center,direction/radius);
 m.onBeforeCompile=shader=>{
  shader.uniforms.lensSpan={value:lens};
  shader.uniforms.flashSide=turn;
  shader.vertexShader='uniform vec2 lensSpan; varying float lensX;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\nlensX=(position.x-lensSpan.x)*lensSpan.y;');
  shader.fragmentShader='uniform float flashSide; varying float lensX;\n'+shader.fragmentShader.replace(
   '#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    float amber=smoothstep(.845,.862,lensX*flashSide);
    totalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(2.75,.80,.015),amber);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.21,.012),amber);`);
 };
 m.customProgramCacheKey=()=>'integrated-lens-r6'
}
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
 let flash=null;
 if(lights.length===2&&lights.some(m=>m.name==='Headlights')&&lights.some(m=>m.name==='TailLights')){
  flash={value:0};
  body.traverse(n=>{if(n.isMesh&&lights.includes(n.material))signalSection(n,flash)})
 }
 return {body,wheels,doors,lights,skins,collectors,flash,dents:null}
}
function setHits(v,marks,length,width){
 if(v.dents===marks)return;v.dents=marks;
 const hits=(marks||[]).slice(-4).filter(m=>m.impact>=1.7).map(m=>prepare(m,width,length));
 for(const [mesh,src,mat] of v.skins){
  if(mesh.geometry!==src){mesh.geometry.dispose();mesh.geometry=src}
  if(!hits.length)continue;
  const result=damage(src,hits,mat);if(result)mesh.geometry=result
 }
}
export function attachFleet(root,id,{wire=false}={}){
 id=String(id);if(!files[id])return root;
 const original=root.children.slice(),versions=[],pending=new Map(),data=root.userData;
 const wireNames=['Штанга','Трос штангоуловителя','Sliding shoe'];
 data.fleetLoading=true;
 const hooks={...data};let wanted=-1,live=null,meters=0,open=0,lighting=[false,true,0,false],marks=null;
 // One emitter update on state changes or LOD swaps. Brakes and turn signals
 // remain independent of reduced daytime intensity. No per-vehicle lights.
 function applyLamps(){
  const [brake,low,turn,running]=lighting;
  if(live.flash)live.flash.value=Math.sign(turn||0);
  for(const m of live.lights){
   if(m.name==='TailLights')m.emissiveIntensity=brake?2.45:low?.27:running?.22:.06;
   else if(m.name==='Headlights')m.emissiveIntensity=low?1.62:running?.92:.145;
   else m.emissiveIntensity=(m.name==='IndicatorL'?turn<0:turn>0)?2.75:.04
  }
 }
 function keepState(){
  for(const w of live.wheels)w.rotation.x=-meters/(w.userData.rollingRadiusM||w.position.y||.32);
  for(const d of live.doors)d.rotation.y=(d.name.endsWith('_A')?-1:1)*open*1.22;
  applyLamps()
  setHits(live,marks,data.length||12,data.width||2.5);
 }
 function show(k){
  if(k!==wanted||!versions[k]||live===versions[k])return;
  if(live){live.body.visible=false;live.body.matrixWorldAutoUpdate=false;}
  for(const n of original)if(n.name!=='Contact'&&!(wire&&wireNames.includes(n.name)))n.visible=false;
  live=versions[k];data.fleetLoading=false;live.body.matrixWorldAutoUpdate=true;live.body.visible=true;data.fleetLOD=k;data.fleetId=id;keepState()
 }
 function distance(d){
  const k=wanted===0&&d<26?0:wanted===1&&d>21&&d<79?1:wanted===2&&d>69?2:d<24?0:d<75?1:2;
  // Begin the next mesh download before crossing an LOD boundary.
  // Keep the outgoing car and its marks until the correctly posed mesh exists.
  if(k===2&&d<94&&!versions[1]&&!pending.has(1))load(id,1).catch(()=>{});
  if(k===1&&d<34&&!versions[0]&&!pending.has(0))load(id,0).catch(()=>{});
  wanted=k;if(versions[k]){show(k);return}if(pending.has(k))return;
  pending.set(k,load(id,k).then(template=>{
   const v=instantiate(template);if(wire)for(const o of v.collectors)o.visible=false;
   versions[k]=v;v.body.name='fleet-r4/'+id+'/LOD'+k;v.body.visible=false;root.add(v.body);show(k)
  }).catch(e=>{if(wanted===k)data.fleetLoading=false;console.warn('Traffic model unavailable',id,k,e.message)}));
 }
 data.setDistance=d=>{if(!live)hooks.setDistance?.(d);distance(d)};
 data.firstFleet=()=>live?null:pending.get(wanted);
 data.setTravel=m=>{meters=m;if(live)for(const w of live.wheels)w.rotation.x=-m/(w.userData.rollingRadiusM||w.position.y||.32);else hooks.setTravel?.(m)};
 data.setDoor=o=>{open=o;if(live)for(const d of live.doors)d.rotation.y=(d.name.endsWith('_A')?-1:1)*o*1.22;else hooks.setDoor?.(o)};
 data.setLights=(b,on,t,run=false)=>{
  if(live&&lighting[0]===b&&lighting[1]===on&&lighting[2]===t&&lighting[3]===run)return;
  lighting[0]=b;lighting[1]=on;lighting[2]=t;lighting[3]=run;
  if(live)applyLamps();else hooks.setLights?.(b,on,t,run)
 };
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
