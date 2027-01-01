// Scoped pedestrian-only support. Existing vehicle water physics and all
// automatic land paths remain untouched. Reuse the native lake surface,
// actual terrain triangles and mapped shore; never create a second lake.
import {waterAt} from './water-zones.js';
import {beachLevel} from './lake-steps.js';
import {pierHeight} from './lake-fixtures.js';
import {portSetback} from './port-cliff.js';
import {footPoint,footClear,ground} from './foot-path.js';
import {clamp} from './route.js';
export const ICE_TOP=.035,SWIM_DEPTH=.76,MAX_OFFSHORE=100,MAX_DIVE=17;
const wetMode=q=>q.frozen?'ice':q.depth>=SWIM_DEPTH?'swim':'wade';
const point=(q,h,mode)=>({x:q.x,z:q.z,h,s:q.s,d:q.d,bank:q.bank,yaw:q.yaw,waterMode:mode,waterLevel:q.level,bottom:q.bottom});
// The existing near-plane is at zero; waterAt owns the shared seasonal
// ice / Shaman-stone winter polynya mask.
// Terminate motion beyond the authored near-shore bed, at cliff/deck
// collisions, or near the DEM boundary (all are real-world XZ checks).
export function footLakeSample(sim,from,x=from.x,z=from.z){
 // Keep the 60 Hz ordinary city footpath free of extra route projections.
 if(from.s<64400||from.s>72740)return null;
 const r=sim.route,p=r.past(x,z,from.s),{s,d,bank}=p;
 if(s<64420||s>72710||!r.contacts?.earth||r.mapMargin({x,z})<48)return null;
 const offshore=s>=72300?-portSetback(s,d,bank):d-bank;
 if(offshore< -18||offshore>MAX_OFFSHORE)return null;
 const zone=waterAt(r,p,x,z,27);
 if(!zone?.lake)return null;
 const py=Number.isFinite(from.h)?from.h:zone.level;
 const surface=r.surface(x,z,py,s);
 // Keep real piers, quays, stairs, etc. Dry ground above the water MUST
 // win even when the broad vehicle water-zone test says 'lake'.
 const deck=pierHeight(r,x,z,p,py);
 if(deck!==null&&deck>zone.level+.12)return null;
 let bottom=r.contacts.earth(x,z,p);
 const beach=beachLevel(r,s,d,false);
 // The shingle strip is authored only at the shore; its convenience
 // query stays flat offshore. Past the strip keep the actual lake bed.
 if(offshore<2.6&&beach!==null&&Number.isFinite(beach)&&beach>bottom)bottom=beach;
 if(surface.height>zone.level+.08&&Number.isFinite(surface.height)&&surface.height>bottom)bottom=surface.height;
 if(!Number.isFinite(bottom))return null;
 return {x,z,s,d,bank,yaw:p.h,offshore,level:zone.level,bottom,depth:Math.max(0,zone.level-bottom),frozen:zone.frozen}
}
export function footLakeStep(sim,from,x,z){
 const q=footLakeSample(sim,from,x,z);
 if(!q)return from.waterMode==='ice'||from.waterMode==='wade'?footPoint(sim,x,z,from.s,from.h):undefined;
 if(q.depth<.035){
  const dry=footPoint(sim,x,z,from.s,from.h);
  if(dry)return {...dry,waterMode:'land'};
  if(Math.abs(q.bottom-from.h)>.317||!footClear(sim,x,z,q.bottom))return null;
  return point(q,q.bottom,'land')
 }
 // Winter open water at the Angara headwater is not a pedestrian path.
 if(sim.route.winter&&!q.frozen)return null;
 const mode=wetMode(q),h=mode==='ice'?q.level+ICE_TOP:mode==='swim'?Math.max(q.bottom+.08,q.level-1.26):q.bottom;
 if(mode==='swim'){
  if(from.h-q.level>.72||!footClear(sim,x,z,q.level-.78,true,1.16))return null;
 }else if(Math.abs(h-from.h)>.317||!footClear(sim,x,z,h))return null;
 return point(q,h,mode);
}
// Swimmer velocity and buoyancy live separately from the pedestrian step
// solver. Eyes move in gaze direction, rise slowly at rest, and cannot
// cross the physical bed or the bounded native water footprint.
export function swimMotion(sim,from,eye,v,dt,input,yaw,pitch){
 dt=clamp(Number(dt)||0,0,.1);
 const fore=clamp((input.throttle||0)-(input.brake||0),-1,1),side=clamp(input.steer||0,-1,1),mag=Math.max(1,Math.hypot(fore,side));
 const q0=footLakeSample(sim,from);if(!q0||q0.frozen||sim.route.winter)return {p:from,eye,v:{x:0,y:0,z:0},speed:0};
 const level=q0.level,deep=eye<level-.07,pace=deep?1.38:1.75,co=Math.cos(yaw),si=Math.sin(yaw),cp=Math.cos(pitch);
 const ax=pace*(fore*si*cp+side*co)/mag,az=pace*(-fore*co*cp+side*si)/mag;
 const vy=input.handbrake?1.32:Math.abs(fore)>.03?pace*fore*Math.sin(pitch)/mag+.12:.29;
 const a=1-Math.exp(-dt*5.2),vel={x:v.x+(ax-v.x)*a,y:v.y+(vy-v.y)*a,z:v.z+(az-v.z)*a};
 const x=from.x+vel.x*dt,z=from.z+vel.z*dt;
 let q=footLakeSample(sim,from,x,z),candidate=from,outEye=eye;
 const valid=(r,h)=>footClear(sim,r.x,r.z,h-.78,true,1.12);
 if(!q){
  // If a dock or an abrupt dry cliff interrupts the native water,
  // permit only an actual step onto a reachable physical floor.
  const dry=footPoint(sim,x,z,from.s,level-.37);
  if(dry&&eye>level-.35&&Math.abs(dry.h-level)<.38)return {p:{...dry,waterMode:'land'},eye:dry.h+1.656,v:{x:0,y:0,z:0},speed:0};
  q=q0;vel.x=vel.z=0;
 }else if(q.frozen){
  q=q0;vel.x=vel.z=0;
 }else if(q.depth<SWIM_DEPTH-.12){
  const h=q.bottom;
  if(eye>level-.4&&Math.abs(q.bottom-q0.bottom)<.47&&footClear(sim,x,z,h)){
   const mode=q.depth<.035?'land':'wade';
   return {p:point(q,h,mode),eye:h+1.656,v:{x:0,y:0,z:0},speed:Math.hypot(vel.x,vel.z)}
  }
  q=q0;vel.x=vel.z=0;
 }
 // Follow the same triangle on approach and when sliding off an obstacle.
 // The former 8 m stop left several metres of inaccessible water.
 const floorEye=Math.min(Math.max(q.bottom+.48,level-MAX_DIVE),level+.25);
 outEye=clamp(eye+vel.y*dt,floorEye,level+.25);
 if(!valid(q,outEye)){
  q=q0;vel.x=vel.z=0;outEye=clamp(eye+vel.y*dt,Math.min(Math.max(q0.bottom+.48,level-MAX_DIVE),level+.25),level+.25);
  if(!valid(q,outEye))outEye=eye
 }
 if(Math.abs(outEye-(eye+vel.y*dt))>1e-6)vel.y=0;
 candidate=point(q,Math.max(q.bottom+.08,outEye-1.42),'swim');
 return {p:candidate,eye:outEye,v:vel,speed:Math.hypot(vel.x,vel.z)}
}
