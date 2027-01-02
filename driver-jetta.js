import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/addons/meshopt_decoder.module.js';
import {vehicleModels} from './config.js';
import {clamp,smooth} from './route.js';
import {group} from './vehicle-mesh.js';
import {groundContact} from './road-light.js';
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
// The common root is the physics chassis, not the ground plane.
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
  // Sub-centimetre console components are enclosed and remain fully lit
  // receivers. Only omit them from the sun depth pass.
  o.castShadow=!mat.transparent&&!mat.isMeshBasicMaterial&&!/^(VDO_|Frame_(Clima|Gauge|Dial|Button|DashSkin))/.test(o.name);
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
  // The authored clip starts with a dwell and opens non-linearly. Convert
  // a damaged latch angle back to clip time, so the check and harness still
  // travel with their original door and do not fight the manual control.
  const angles=Array.from(times,(_,i)=>2*Math.asin(Math.abs(k[4*i+1])));
  function phase(angle){
   if(!angle)return 0;
   let j=1;while(j<end&&angles[j]<angle)j++;
   const t=clamp((angle-angles[j-1])/(angles[j]-angles[j-1]),0,1);
   return (times[j-1]+t*(times[j]-times[j-1]))/times[end]
  }
  return {phase,pose(f){for(let fn of frames)fn(f*times[end])}}
 });
 const wipers=gltf.animations.find(v=>v.name==='Wipers');
 const sweeps=wipers.tracks.map(t=>animate(t,get));
 let wipePhase=-1;
 function wipe(phase){
  if(phase===wipePhase)return;wipePhase=phase;
  for(let evaluate of sweeps)evaluate(phase*wipers.duration)
 }
 function poseControls(c,state){
  const steer=c.steer||0;
  wheel.quaternion.setFromAxisAngle(rotAxis,-14.8*steer);
  for(let i=0;i<4;i++){
   const a=axles[i],dy=c.wheelTravel[i]||0;
   a.strut.position.y=a.y+dy;
   a.steer.rotation.y=-c.wheelSteer[i];
   // Local Z of the original rig points left, so forward rotation is positive.
   a.spin.rotation.z=c.wheelSpins[i];
   const flex=clamp(dy/.098,-1,1);
   a.arms[0]=Math.max(0,flex);a.arms[1]=Math.max(0,-flex);
   glass[i].morphTargetInfluences[0]=smooth(state.windows[i],0,1)
  }
 }
 function update(c,sim,dt,state){
  for(let i=0;i<2;i++)doors[i].pose(state.doors[i]);
  panel(c,sim,dt);
  optics.tick(c,sim)
 }
 return {get,model,doors,axles,suspension,headrest,optics,setInside,poseControls,update,wipe,allGlass,animations:gltf.animations}
}

export function createJetta(){
 const root=group(null,'Jetta VI');
 const body=group(root,'Sprung mass');
 const eye=new T.Vector3(-.356,1.157,-.0525);
 const mirrors=createMirrors(),wheels=[];
 const driver=createDriverHands(body);
 const shade=contactShadow(root,4.644,1.778,.025,true),projectContact=groundContact(root,shade);
 const state={windows:[0,0,0,0],doors:[0,0],windowTargets:[0,0,0,0],doorTargets:[0,0]};
 let inside=false,active=null,revision=0;
 const cache=new Map(),crumple=createCrumple(),fracture=glassDamage();
 const openings=crumple.openings;
 function setCockpit(value){
  inside=!!value;active?.setInside(inside);
  for(const mirror of mirrors)mirror.visible=inside&&!mirror.userData.missing
 }
 // Keep the four spotlights in the auxiliary camera's light list. Removing
 // the whole car caused Three to compile a second family of lit materials
 // synchronously the first time each traffic paint appeared in a puddle.
 function maskGeometry(hidden){
  for(const node of root.children)if(node!==body&&node.visible){node.visible=false;hidden.push(node)}
  for(const node of body.children)if(!node.isLight&&node.visible){node.visible=false;hidden.push(node)}
 }
 // Side optics expose the real exterior paint and trim, but never render
 // the reflective inserts or cabin/driver into their own texture. Other
 // auxiliary views (puddles and centre mirror) retain maskGeometry.
 function maskSideGeometry(hidden){
  const hide=o=>{if(o.visible){o.visible=false;hidden.push(o)}};
  for(const node of root.children)if(node!==body&&node!==active?.suspension)hide(node);
  for(const node of body.children)if(node!==active?.model&&!node.isLight)hide(node);
  active?.model.traverseVisible(node=>{
   if(node.isMesh&&!/^(?:Frame_(?:CandyWhite|Seal|BlackTrim|BrightChrome|Retroreflective|Ruby|Garnet|Amber|Reflector|Bezel|Steel)|Door_[LR]_(?:CandyWhite|BlackTrim|BrightChrome|Steel))$/.test(node.name))hide(node)
  })
 }
 function resetOpenings(){
  for(let a of Object.values(state))a.fill(0);
  poseDoors()
 }
 function poseDoors(){
  if(!active)return;
  for(let i=0;i<2;i++){
   const door=active.doors[i];
   state.doors[i]=Math.max(state.doors[i],door.phase(openings.angles[i]));
   door.pose(state.doors[i])
  }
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
 async function load(kind='web',prepareDamage=false){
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
  active=next;car.kind=kind;setCockpit(inside);const priming=crumple.attach(next,prepareDamage);fracture.attach(next);poseDoors();
  if(priming){
   try{await priming}catch(e){console.warn('CPU damage cache',e)}
   if(rev!==revision||active!==next)return false
  }
  return true
 }
 function update(c,sim,dt){
  // Both mesh and independent steering/spin rigs now inherit the same
  // sprung-body transform in Stage.tick; no double pitch/heave on the mesh.
  projectContact(c);
  // Loose wheels sample their strut, knuckle and spin when spawned.
  // Pose those from this tick, before advancing detached parts and latches.
  for(let i=0;i<4;i++)state.windows[i]=ramp(state.windows[i],state.windowTargets[i],dt*(i<2?.57:.76));
  active.poseControls(c,state);
  crumple.update(dt,sim,root);
  if(Math.abs(c.speed)>.37||c.throttle>.01||sim.automatic)state.doorTargets.fill(0);
  for(let i=0;i<2;i++)state.doors[i]=Math.max(active.doors[i].phase(openings.angles[i]),
    ramp(state.doors[i],state.doorTargets[i],dt*1.35));
  active.update(c,sim,dt,state);
  driver.update(c,dt,inside);
  car.air=Math.max(...state.doors,...state.windows.map((v,i)=>v*[1,.68,.5,.38][i]))
 }
 function resetDamage(repair=false){
  crumple.resetDamage();fracture.reset();
  state.doors.fill(0);state.doorTargets.fill(0);poseDoors();
  setCockpit(inside);car.onDamage?.(crumple.state,repair?'repair':null)
 }
 function snapshotDamage(){
  const hits=crumple.snapshot();
  return hits.length?{v:1,hits,wear:crumple.state,glass:fracture.snapshot(),latches:openings.latches.slice(),strain:openings.strain.slice()}:null
 }
 function restoreDamage(snapshot){
  resetDamage();
  if(snapshot?.v!==1||!crumple.restore(snapshot.hits,snapshot.latches,snapshot.wear))return false;
  for(let i=0;i<3;i++){
   const k=snapshot.strain?.[i];openings.strain[i]=Number.isFinite(k)?Math.max(0,Math.min(90,k)):0
  }
  fracture.restore(snapshot.glass);poseDoors();car.onDamage?.(crumple.state,null);
  return true
 }
 const car={root,body,maskGeometry,maskSideGeometry,eye,wheels,mirrors,shade,driver,kind:null,load,update,setCockpit,resetOpenings,toggleWindow,toggleDoor,state,
  get damageState(){return crumple.state},
  fracture,damage(hit){
   const effect=crumple.damage(hit);
   if(!effect)return false;
   if(effect!=='wheel-only'&&!hit.roof)fracture.impact(hit);
   car.onDamage?.(crumple.state,'impact');return true
  },
  openings,snapshotDamage,restoreDamage,resetDamage,get rig(){return active},setHands:driver.setHands,air:0,wipe:phase=>active?.wipe(phase)};
 return car
}
