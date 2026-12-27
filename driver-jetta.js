import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/addons/meshopt_decoder.module.js';
import {vehicleModels} from './config.js';
import {clamp,smooth} from './route.js';
import {group} from './vehicle-mesh.js';
import {contactShadow} from './vehicle-traffic.js';
import {createDriverHands} from './vehicle-driver.js';
import {sideTint} from './driver-glass.js';
import {splitHeadrest} from './driver-clearance.js';
import {attachOptics} from './jetta-optics.js';
import {installPlates} from './owner-plates.js';
import {glassDamage} from './glass-fracture.js';
import {createCrumple} from './vehicle-crumple.js';
import {instruments,createMirrors,attachMirrors} from './driver-instruments.js';

const loading=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const axisNames=['FL','FR','RL','RR'];
const glassNames=['Glass_FL','Glass_FR','Glass_RL','Glass_RR'];
const fixed=['Crystal_Fixed_Windshield','Crystal_Fixed_ThermalGlass','Crystal_Fixed_PrivacyGlass'];
const hingeNames=['Door_L','Door_R'];
const pivot=new T.Vector3(0,.3305,0);
const ramp=(a,b,u)=>a+clamp(b-a,-u,u);
function animate(track,object){
 const i=track.name.lastIndexOf('.'),target=object(track.name.slice(0,i)),prop=track.name.slice(i+1);
 if(!target)throw Error('Missing Jetta animation target '+track.name);
 const l=track.createInterpolant();
 if(prop==='quaternion')return t=>target.quaternion.fromArray(l.evaluate(t)).normalize();
 if(prop==='morphTargetInfluences')return t=>{
  const v=l.evaluate(t);for(let i=0;i<v.length;i++)target.morphTargetInfluences[i]=v[i]
 };
 throw Error('Unsupported Jetta track '+track.name)
}
function rig(gltf){
 const model=gltf.scene,byName={};
 model.traverse(o=>{
  byName[o.name]=o;
  if(!o.isMesh)return;
  const mat=o.material;
  o.receiveShadow=!mat.transparent;
  o.castShadow=!mat.transparent&&!mat.isMeshBasicMaterial;
  if(mat.transparent){mat.depthWrite=false;mat.forceSinglePass=true}
  if(mat.isMeshBasicMaterial)mat.toneMapped=false;
  if(mat.map)mat.map.anisotropy=4
 });
 const get=k=>byName[k];
 // The source is in metres, nose -X. The game uses the axle midpoint and nose -Z.
 model.position.z=.1075;model.rotation.y=-Math.PI*.5;
 const suspension=new T.Group();
 suspension.name='Unsprung axles';suspension.position.copy(model.position);suspension.rotation.copy(model.rotation);
 const axles=axisNames.map(label=>{
  const strut=get('Suspension_'+label);
  suspension.add(strut);
  return {strut,steer:get('Knuckle_'+label),spin:get('Spin_'+label),y:strut.position.y,
   arms:get('Links_'+label).morphTargetInfluences}
 });
 const wheel=get('Steering'),rotAxis=new T.Vector3(...wheel.userData.axis).normalize();
 installPlates(get('BodySpace'));
 const panel=instruments(get);
 const glass=glassNames.map(get),tint=sideTint(glass.slice(0,2));
 const allGlass=[...fixed.map(get),...glass];
 const headrest=splitHeadrest(get);
 const opacity=allGlass.map(o=>o.material.opacity);
 function setInside(inside){
  for(let i=0;i<allGlass.length;i++){
   if(i===3||i===4)continue;
   const m=allGlass[i].material;
   m.opacity=inside?(i===0?.047:i===1?.26:i===2||i>4?.31:.11):opacity[i];
  }
  tint(inside);
  // Frame_CarbonCloth is the upholstery of every seat, including the rear bench.
  for(const part of headrest)part.visible=!inside
 }
 const optics=attachOptics(get);
 const doorClip=gltf.animations.find(v=>v.name==='Doors and windows');
 const doors=hingeNames.map((name,i)=>{
  const which=name.slice(-1),tracks=doorClip.tracks.filter(t=>t.name.split('.')[0].endsWith('_'+which));
  const times=tracks[0].times,k=tracks[0].values;
  let end=0;
  for(let j=1;j<times.length;j++)if(Math.abs(k[j*4+1])>Math.abs(k[end*4+1]))end=j;
  const frames=tracks.map(t=>animate(t,get));
  return f=>{for(let fn of frames)fn(f*times[end])}
 });
 const wipers=gltf.animations.find(v=>v.name==='Wipers');
 const sweeps=wipers.tracks.map(t=>animate(t,get));
 let wipePhase=-1;
 function wipe(phase){
  if(phase===wipePhase)return;wipePhase=phase;
  for(let evaluate of sweeps)evaluate(phase*wipers.duration)
 }
 function update(c,sim,dt,state){
  const steer=c.steer||0;
  wheel.quaternion.setFromAxisAngle(rotAxis,-14.8*steer);
  for(let i=0;i<4;i++){
   const a=axles[i],dy=c.wheels[i]||0;
   a.strut.position.y=a.y+dy;
   a.steer.rotation.y=-c.wheelSteer[i];
   // Local Z of the original rig points left, so forward rotation is positive.
   a.spin.rotation.z=c.wheelSpins[i];
   const flex=clamp((dy-c.heave+c.pitch*a.strut.position.x-c.roll*(i%2?.772:-.772))/.098,-1,1);
   a.arms[0]=Math.max(0,flex);a.arms[1]=Math.max(0,-flex);
   glass[i].morphTargetInfluences[0]=smooth(state.windows[i],0,1)
  }
  for(let i=0;i<2;i++)doors[i](state.doors[i]);
  panel(c,sim,dt);
  optics.tick(c,sim)
 }
 return {get,model,axles,suspension,headrest,optics,setInside,update,wipe,allGlass,animations:gltf.animations}
}

export function createJetta(){
 const root=group(null,'Jetta VI');
 const body=group(root,'Sprung mass');
 const eye=new T.Vector3(-.356,1.157,-.0525);
 const mirrors=createMirrors(),wheels=[];
 const driver=createDriverHands(body);
 const shade=contactShadow(root,4.644,1.778,.025,true);
 const state={windows:[0,0,0,0],doors:[0,0],windowTargets:[0,0,0,0],doorTargets:[0,0]};
 let inside=false,active=null,revision=0;
 const cache=new Map(),crumple=createCrumple(),fracture=glassDamage();
 function setCockpit(value){
  inside=!!value;active?.setInside(inside);
  for(const mirror of mirrors)mirror.visible=inside&&!mirror.userData.missing
 }
 function resetOpenings(){
  for(let a of Object.values(state))a.fill(0)
 }
 function toggleWindow(index=0){
  const v=state.windowTargets[index<0?0:index]?0:1;
  if(index<0)state.windowTargets.fill(v);else state.windowTargets[index]=v;
  return !!v
 }
 function toggleDoor(index=0){
  const v=state.doorTargets[index]?0:1;
  state.doorTargets[index]=v;return !!v
 }
 async function load(kind='web'){
  if(!Object.hasOwn(vehicleModels,kind))kind='web';
  const rev=++revision;
  if(active&&car.kind===kind)return true;
  if(!cache.has(kind)){
   const pending=loading.loadAsync(new URL(vehicleModels[kind],import.meta.url).href).then(rig);
   cache.set(kind,pending);pending.catch(()=>cache.delete(kind))
  }
  const next=await cache.get(kind);
  if(rev!==revision)return false;
  active?.model.removeFromParent();active?.suspension.removeFromParent();
  body.add(next.model);root.add(next.suspension);
  wheels.splice(0,wheels.length,...next.axles);
  attachMirrors(next,mirrors);
  active=next;car.kind=kind;setCockpit(inside);crumple.attach(next);fracture.attach(next);
  return true
 }
 function update(c,sim,dt){
  body.rotation.set(c.pitch||0,0,c.roll||0,'ZXY');
  body.position.copy(pivot).applyQuaternion(body.quaternion).negate().add(pivot);
  body.position.y+=c.heave||0;
  if(Math.abs(c.speed)>.37||c.throttle>.01||sim.automatic)state.doorTargets.fill(0);
  for(let i=0;i<2;i++)state.doors[i]=ramp(state.doors[i],state.doorTargets[i],dt*1.35);
  for(let i=0;i<4;i++)state.windows[i]=ramp(state.windows[i],state.windowTargets[i],dt*(i<2?.57:.76));
  active.update(c,sim,dt,state);
  driver.update(c,dt,inside);
  crumple.update?.(dt,sim,root);
  car.air=Math.max(...state.doors,...state.windows.map((v,i)=>v*[1,.68,.5,.38][i]))
 }
 const car={root,body,eye,wheels,mirrors,shade,driver,kind:null,load,update,setCockpit,resetOpenings,toggleWindow,toggleDoor,state,
  fracture,damage(hit){const changed=crumple.damage(hit);if(changed)fracture.impact(hit);return changed},
  resetDamage(){crumple.resetDamage();fracture.reset()},get rig(){return active},setHands:driver.setHands,air:0,wipe:phase=>active?.wipe(phase)};
 return car
}
