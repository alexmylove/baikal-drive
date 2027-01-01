// R107 camera scenery ONLY. The existing camera registry and Gate continue
// to own the exact gameplay enforcement sites, directions and amounts.
import * as T from 'three';
import {width,isTown} from './route.js';
import {sites} from './speed-camera-data.js';
import {visualOnly} from './road-camera-markers.js';
import {cameraHardware,warningHardware,cameraMast,warningDimensions} from './camera-prop-geometry.js?v=r107-props';

const bySector=new Map(),warningsBySector=new Map();
for(const site of [...sites,...visualOnly]){
 const k=Math.floor(site.s/250),items=bySector.get(k)||[];
 items.push(site);bySector.set(k,items)
}
// 6.22: outside settlements 150–300m before the zone; the existing fictional
// game gate starts 15m before its pole. 175m before pole = 160m before that
// game's zone. Inside settlements individual 50m placards are GAME cues,
// not purported official signs. Visual-only registry rows have no cue.
export const warningPlans=sites.flatMap(site=>site.dirs.map(dir=>{
 const mode=isTown(site.s)?'advisory':'official',offset=mode==='official'?175:50;
 return {id:site.id,dir,mode,s:site.s-dir*offset,cameraS:site.s,offset}
}));
for(const plan of warningPlans){
 const k=Math.floor(plan.s/250),items=warningsBySector.get(k)||[];
 items.push(plan);warningsBySector.set(k,items)
}
// Preserve the previously accepted in-game pole pose and existing narrow mast.
export function cameraPolePose(route,site){
 const w=width(site.s),outer=w.tract?w.center-w.back/2:w.l;
 const lateral=site.d<(outer+w.r)/2?Math.min(site.d,outer-.85):Math.max(site.d,w.r+.85);
 const a=route.at(site.s,lateral),base=route.surface(a.x,a.z,undefined,site.s).height;
 return {x:a.x,y:Number.isFinite(base)?base:a.y,z:a.z,h:a.h,d:lateral}
}
const contactHold=new Set(['gai38-193']);
function blocked(route,x,z,y){
 let busy=false;
 if(route.obstacles)route.obstacles(x,z,.34,o=>{
  if(o.maxY<y-.03||o.minY>y+3.1)return;
  // Broad xz bounds supplied by the actual terrain contact index.
  if(o.x0===undefined||o.x1===undefined||o.z0===undefined||o.z1===undefined||
    x+.28>=o.x0&&x-.28<=o.x1&&z+.28>=o.z0&&z-.28<=o.z1)busy=true
 });
 return busy
}
export function cameraWarningPose(route,plan){
 const {s,dir}=plan,w=width(s),edge=dir>0?Math.max(w.r,w.edge??w.r):w.tract?w.center-w.back/2:w.l;
 // Never place a speculative board on asphalt, branch carriageway, water,
 // or an existing collider. Keep the requested game station fixed and search
 // the roadside only; if no safe verge exists, omit this optional cue.
 for(const gap of [1.35,1.9,2.5,3.2,3.9]){
  const d=edge+dir*gap,a=route.at(s,d),surface=route.surface(a.x,a.z,undefined,s);
  if(!Number.isFinite(surface.height)||surface.waterDepth>.03)continue;
  const y=surface.height;
  if(blocked(route,a.x,a.z,y))continue;
  let safe=true;
  for(const u of [-.35,0,.35])for(const v of [-.31,0,.31]){
   const q=route.surface(a.x+a.rx*u+a.fx*v,a.z+a.rz*u+a.fz*v,undefined,s);
   // TerrainContact gives paved asphalt .061, concrete .143, loose .48.
   // Road fallback gives .04/.15 and shoulder roughness .57; require explicit
   // safe verge for either winter or summer. No water, no steep/floating pole.
   if(!Number.isFinite(q.height)||q.waterDepth>.03||Math.abs(q.height-y)>.28||
      q.roughness<=.105||q.offroad===false&&q.roughness<.125||
      q.offroad===undefined&&q.roughness<.5)safe=false
  }
  if(safe)return {x:a.x,y,z:a.z,h:a.h+(dir<0?Math.PI:0),d,s,dir,mode:plan.mode,gap}
 }
 return null
}
export function mountCameraPoles(route,index,contact){
 const mounts=[];
 for(const site of bySector.get(index)||[]){
  const a=cameraPolePose(route,site),sign=site.d<0?1:-1,m=cameraHardware(site,sign);
  m.name='BD059 · '+site.id;m.position.set(a.x,a.y,a.z);m.rotation.y=-a.h;
  m.userData.cameraStation=site.s;m.userData.actualMountSurveyed=false;m.visible=false;
  if(!contactHold.has(site.id))contact.box(a.x,a.y,a.z,a.h,cameraMast.width,cameraMast.width,cameraMast.height,'camera-pole:'+site.id,0);
  mounts.push(m)
 }
 for(const plan of warningsBySector.get(index)||[]){
  const a=cameraWarningPose(route,plan);if(!a)continue;
  const dim=warningDimensions[plan.mode],m=warningHardware(plan.mode);
  // +Z is toward the approaching player, -Z is the back of the sign;
  // reverse direction has +PI yaw, so both faces orient against traffic.
  m.name='BD107 · camera-warning:'+plan.id+':'+plan.dir;m.position.set(a.x,a.y,a.z);m.rotation.y=-a.h;
  m.userData.cameraStation=plan.s;m.userData.warningPlan=plan;m.userData.placement=a;m.userData.actualMountSurveyed=false;m.visible=false;
  const id='camera-warning:'+plan.id+':'+plan.dir;
  contact.box(a.x,a.y,a.z,a.h,dim.mastWidth,dim.mastWidth,dim.y+.10,id+':shaft',0);
  const x=a.x-Math.sin(a.h)*dim.boardZ,z=a.z+Math.cos(a.h)*dim.boardZ;
  contact.box(x,a.y+dim.y-dim.h*.5,z,a.h,dim.w,dim.depth,dim.h,id+':board',0);
  mounts.push(m)
 }
 return mounts
}
export function updateCameraPoles(poles,p){
 // Same hysteresis/range, independent from sector LOD. One mesh per item.
 for(const pole of poles)
  pole.visible=Math.abs(p.s-pole.userData.cameraStation)<=(pole.visible?245:210)||
   Math.hypot(p.x-pole.position.x,p.z-pole.position.z)<=30;
}
