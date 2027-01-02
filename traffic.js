import {clamp,width,isTown,baikalRail,limit,rng,angle,smooth,LENGTH,FUEL,fuelDepth,fuelSigns,fuelPylon} from './route.js';
import {exchangeImpulse} from './physics.js';
import {fuelStops,serviceObstacles} from './fuel-stops.js';
import {SideTraffic} from './side-traffic.js';
import {onReturn as ringReturn,returnLane,returnPose as ringPose} from './landmarks-ring-return.js';
import {onKirov,kirovPose} from './kirov-lanes.js';
const onReturn=s=>onKirov(s)||ringReturn(s);
const returnPose=(r,s,i)=>onKirov(s)?kirovPose(r,s,i):ringPose(r,s,i);
import {localSpec} from './local-spec.js';
import {COROLLA_ID,COROLLA_DONOR,COROLLA_COLORS} from './corolla-spec.js';
import {MAZDA_ID,MAZDA_DONOR,MAZDA_COLORS} from './mazda-spec.js';
import {TrolleyLine,trolleyOffset} from './trolley-line.js';

const signalPhase=(s,t)=>(t+Math.floor(s/80)*11.3)%46;
export const precipitation=r=>clamp((r.winter?r.snowfall:r.wetness)||0,0,1);
export const weatherPace=r=>1-precipitation(r)*(r.winter?.054:.085);
export const signalState=(s,t)=>{
 const phase=signalPhase(s,t);
 return phase<25?'green':phase<28?'amber':phase<44?'red':'ready'
};
// Body dimensions, nominal running mass (including occupants) and wheelbase.
const dims={
 sedan:[4.52,1.76,1390,2.62],suv:[4.76,1.848,1850,2.79],van:[5.37,1.994,2490,3.456],
 bus:[9.84,2.428,11800,5.344],paz:[7,2.5,6500,3.6],pazVector:[7.64,2.445,7390,3.8],
 trolley:[11.9,2.5,13900,6.025]
};
// Slots govern service, lanes and collisions; model IDs describe the exterior AND its
// dimensions. A permutation keeps the existing 32 ordinary road/side actors, fleet
// assets and render/LOD slots. New civilian bodies aren't confined to side streets.
const civilSwap={0:19,19:0,4:21,21:9,12:27,27:12,14:34,30:14};
const civilSUV=new Set([1,13,21,24,27,30]);
const passenger=v=>v.type==='bus'||v.type==='paz'||v.type==='pazVector'||v.type==='trolley';
const eligible=(v,s)=>v.type==='paz'?s<10789:v.type==='pazVector'?s>5185:true;
const fleet=[
 ['sedan',0x444e5b],['suv',0xe8e5de],['sedan',0xc6c7c9],['van',0xe6e1d8],
 ['sedan',0x912a26],['paz',0xf4f3e8],['paz',0xf7f7f7],['sedan',0xe9e8e1],
 ['pazVector',0xf6f6f2],['sedan',0x2d3e61],['van',0xd1d2d3],['pazVector',0xf6f6f2],
 ['sedan',0xc9c9b9],['suv',0x505568],['sedan',0x863e2f],['bus',0xeff1f2],
 ['suv',0x53817b],['sedan',0xadb2b4],['van',0x627f94],['suv',0xf3eddd]
];
// END of the divided tract through to Nikola. The through road in
// Bolshaya Rechka remains 1+1 even where the speed limit drops to 60.
import {twoLaneTract} from './road-edge.js';
export {twoLaneTract};
export const RURAL_DENSITY=.70;
// Measured free-stream headway of the previous generator, in metres per
// vehicle per direction. Charge each group for every car, not just its
// leader, so changing the size or internal spacing never changes density.
const PITCH=128;
// Extra horizon, not extra vehicles. Live presets choose the old display
// distance as their base, and keep a camera-independent window in BOTH
// directions. The original pool, headways and density remain authoritative.
export function trafficRange(legacy=385,multiplier=2){
 const draw=legacy*multiplier;
 // The old rear physical cutoff was 198 m even on High. Extend THAT
 // boundary, not the much larger front draw budget; otherwise the fixed
 // roster accumulates behind a fast driver and the road ahead goes empty.
 const rearDraw=Math.min(draw,198*multiplier),rear=Math.max(174*multiplier,rearDraw+50);
 const remoteCut=Math.max(300,Math.min(562,legacy+120));
 return {legacy,multiplier,draw,rearDraw,remoteCut,admit:Math.min(300,Math.max(180,draw*.47)),
  front:510*multiplier,rear,
  retireFront:Math.max(562*multiplier,draw+82),
  retireRear:Math.max(198*multiplier,rear+54)}
}
function streamWindow(range,s,travelSign=1){
 const city=isTown(s),forward=(city?334:492)*range.multiplier;
 const rear=Math.max((city?135:174)*range.multiplier,range.rearDraw+50);
 return travelSign<0?{far:rear,near:-forward}:{far:forward,near:-rear}
}
const spatialGap=(v,player)=>Math.hypot(v.x-player.x,v.z-player.z);
const spatialNear=(v,player,r)=>{const dx=v.x-player.x,dz=v.z-player.z;return dx*dx+dz*dz<r*r};
function stream(s,dir,density,rand,initial){
 const pitch=PITCH/(RURAL_DENSITY*Math.max(density,1e-10));
 const groups=[];
 let period=0;
 // Independent timetables keep the two directions out of phase. Each
 // marker travels even while the preceding platoon is out of sight.
 for(let i=0;i<11;i++){
  const count=5+Math.floor(rand()*3);
  const pace=.835+rand()*.049;
  const members=[];
  let span=0;
  for(let n=0;n<count;n++){
   members.push({n,offset:span,pace:n?.975+rand()*.025:pace,inside:false});
   if(n+1<count)span+=39+rand()*15
  }
  groups.push({members,count,span,pace,start:period});
  period+=pitch*count
 }
 const start=density<.54?rand()*period:(dir>0?groups[0].span:0)+(initial?158+rand()*132:514+rand()*24);
 return {dir,groups,period,origin:s+start}
}
const laneCount=(w,dir)=>dir>0?w.n:w.nb ?? Math.max(1,Math.round(w.back/3.55));
// Hold the existing lane through its physical taper. Rounding the painted
// width to a lane count halfway through would move a car sideways by 1.8 m.
const tractLane=(v,w)=>v.index??clamp(v.dir>0?+!!v.inner:+!v.inner,0,laneCount(w,v.dir)-1);
const occupies=(v,index)=>v.index===index||v.pass?.to===index;
const easeLane=t=>t*t*t*(10+t*(6*t-15));
const routeCaches=new WeakMap();
function routeQuery(route){
 if(!route.atLane)return null;
 const known=routeCaches.get(route);
 if(known)return known;
 // Only retain the local kilometre per lane. The original surveyed axis
 // remains authoritative and interpolation smooths the 120 Hz position.
 const cache=Array.from({length:8},()=>new Array(1024));
 const sample=(s,dir,index)=>{
  const row=cache[index+(dir<0?4:0)],i=s&1023,a=row[i];
  if(a&&a.s===s)return a;
  return row[i]=route.atLane(s,dir,index)
 };
 const query=(s,dir,index)=>{
  const start=Math.floor(s),f=s-start;
  const a=sample(start,dir,index);
  if(f===0)return a;
  const b=sample(start+1,dir,index);
  const h=a.h+angle(b.h-a.h)*f,fx=Math.sin(h),fz=-Math.cos(h);
  return {s,x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,y:a.y+(b.y-a.y)*f,h,fx,fz,rx:-fz,rz:fx,
   d:a.d+(b.d-a.d)*f,slope:a.slope+(b.slope-a.slope)*f,scale:a.scale+(b.scale-a.scale)*f}
 };
 routeCaches.set(route,query);
 return query
}

// Each carriageway has its own horizontal and vertical alignment. A
// station follows the outbound road, so a metre of station need not be a
// metre of travel on a remote parallel bend. Heading is already oriented.
function carriageway(v,s,w=width(s)){
 const i=tractLane(v,w),a=v.laneAt(s,i),m=v.pass;
 if(i===1&&!m&&laneCount(w,v.dir)===1){
  const span=v.dir>0?w.fw:w.back;
  const f=1-smooth(span,w.pw,w.pw*1.48);
  if(f>0){
   const b=v.laneAt(s,0),h=a.h+angle(b.h-a.h)*f,fx=Math.sin(h),fz=-Math.cos(h);
   return {s,x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,y:a.y+(b.y-a.y)*f,h,fx,fz,rx:-fz,rz:fx,
    d:a.d+(b.d-a.d)*f,slope:a.slope+(b.slope-a.slope)*f,scale:a.scale+(b.scale-a.scale)*f}
  }
 }
 if(!m)return a;
 const t=clamp((v.distance-m.start)/m.span,0,1);
 if(!t)return a;
 const b=v.laneAt(s,m.to),f=easeLane(t);
 const x=b.x-a.x,z=b.z-a.z;
 const slope=30*t*t*(1-t)*(1-t)/m.span;
 const h=a.h+angle(b.h-a.h)*f+Math.atan((x*a.rx+z*a.rz)*slope);
 const fx=Math.sin(h),fz=-Math.cos(h);
 const scale=(1-f)*a.scale+f*b.scale;
 return {s,x:a.x+x*f,z:a.z+z*f,y:a.y+(b.y-a.y)*f,h,fx,fz,rx:-fz,rz:fx,
  d:a.d+(b.d-a.d)*f,slope:a.slope+f*(b.slope-a.slope),
  scale:scale*Math.sqrt(1+slope*slope*(x*x+z*z))}
}
function lane(v,s,w=width(s)){
 if(v.type==='trolley')return trolleyOffset(s,v.dir,w);
 if(v.dir<0&&ringReturn(s))return returnLane(s,v.inner);
 if(w.tract&&v.laneAt)return carriageway(v,s,w).d;
 const tram=smooth(s,1650,1734)*(1-smooth(s,2455,2525));
 const pull=v.stop?1-smooth(Math.abs(s-v.stop.s),3,29):0;
 if(v.dir<0){
  // The 15 m tram's rear overhang swings out beyond the rail at Lenina.
  const railTurn=smooth(s,1694,1737)*(1-smooth(s,1766,1793));
  // Taltsy's photographed outer apron extends the pavement, not the
  // selected opposing traffic path. Existing bus and lane offsets stay put.
  const outer=(w.leftTravelEdge??w.l)+Math.min(w.back*.5,1.81-.15*railTurn);
  let normal=v.inner?(w.sovietOuter??outer):w.opposite;
  if(s>10591&&s<10650&&!v.inner){
   normal+=(Math.min(3.7243,w.back-3.62)+outer-normal)*smooth(s,10591,10650)
  }
  if(s>=22504&&s<22557)normal+=(outer-normal)*(1-smooth(s,22504,22557));
  return normal+(outer-normal)*tram-.29*pull
 }
 // Keep stopping buses alongside the Taltsy platform through the merge.
 if(pull&&s>48404&&s<48482&&Math.abs(v.stop.s-48446)<3)
  return w.drive+(w.edge-1.6-w.drive)*pull;
 const offset=w.pocketBlend?3.56-.86*w.pocketBlend:s>=10591&&s<10650?3.56+.1643*smooth(s,10591,10650):3.56;
 return w.drive-(v.inner?(w.sovietShift??clamp(w.fw-3.63,0,offset)*(1-tram)):0)+.29*pull;
}
// A damaged car keeps the coordinates of the carriageway it was using.
// On the last bend of the dual road, projecting onto the outbound axis
// instead would jump 90 metres in station and rotate its lane reference.
function dynamicPose(r,v){
 if(v.dir<0&&onReturn(v.s)){
  const a=returnPose(r,v.s,v.inner),fx=-Math.sin(a.h),fz=Math.cos(a.h);
  const s=v.s+((v.x-a.x)*fx+(v.z-a.z)*fz)/a.scale;
  if(!onReturn(s)){v.scale=1;return r.past(v.x,v.z,s)}
  const p=returnPose(r,s,v.inner),rx=-Math.cos(p.h),rz=-Math.sin(p.h);
  v.scale=p.scale;
  return {s,d:p.d+(v.x-p.x)*rx+(v.z-p.z)*rz,y:p.y,h:p.h+Math.PI,slope:-v.slope,rx,rz,fx:rz,fz:-rx}
 }
 if(v.dir>0||!v.tract||!width(v.s).tract)return r.past(v.x,v.z,v.s);
 const a=carriageway(v,v.s);
 const s=v.s+v.dir*((v.x-a.x)*a.fx+(v.z-a.z)*a.fz)/Math.max(.15,a.scale);
 if(!width(s).tract){
  v.tract=false;v.inner=v.index===0;v.index=null;v.scale=1;
  return r.past(v.x,v.z,s)
 }
 const p=carriageway(v,s),d=p.d+v.dir*((v.x-p.x)*p.rx+(v.z-p.z)*p.rz);
 v.scale=Math.max(.15,p.scale);
 return {s,d,y:p.y,h:p.h+Math.PI,slope:-p.slope,rx:-p.rx,rz:-p.rz,fx:-p.fx,fz:-p.fz}
}
// Treat converging lanes as a common queue before their centre lines meet.
// Check both directions, including the end of the oncoming carriageway.
const mergeSamples=[0,9,21,35,52,73];
const tightTurns=s=>s>=3772&&s<=3863;
// Predict the swept lanes through a narrowing in the forward carriageway.
// The driver farther ahead enters first, even before the markings converge.
export function sharedTaper(s,left,inner){
 if(left<=1.1)return false;
 if(s>=3694&&s<3744)return true;
 if(s>=3735&&s<=3863||s>=1650&&s<=2510)return true;
 for(const d of [12,26,43,62,83,106]){
  const space=Math.max(0,width(s+d).fw-3.63);
  if(Math.abs(Math.min(left,space)-(inner?Math.min(space,3.56):0))<2.52)return true
 }
 return false
}
function mergeAhead(s,dir){
 // Keep both streams in queue order while their paths converge.
 if(dir>0?s>=3694&&s<3744:s>=3122&&s<3846)return true;
 for(const d of mergeSamples){
  const next=s+dir*d;
  if(next>1664&&next<2510)return true;
  // Stagger traffic through the right turn off Sovetskaya. Long buses
  // need room to swing their front overhang through the next lane.
  if(tightTurns(next))return true;
  if(dir<0&&onReturn(next))continue;
  const w=width(next);
  if((dir<0?w.back:w.fw)<6.45)return true
 }
 return false
}
// Reserve time for slowing in a turn or behind traffic. Looking ahead at
// the last seconds of green lets the driver lift off before braking, without
// changing the signal cycle or clamping the car's speed at the stop line.
// Front bumper position relative to the mast, by approach. Long offsets
// keep the measured diagonal crossings (e.g. Gorkogo, Karla Marksa and
// Kozhova) free even while the opposing queue is stopped on the bend.
const stopLines={
 26:[5.7,21.5],1462:[5.7,31],1742:[33,16],2000:[28,5.7],2480:[13,13],3140:[21.5,5.7],
 3796:[5.7,15.2],4170:[5.7,18.3],4566:[5.7,25.7],4638:[7.2,10.3],8364:[8.0,6.6]
};
export const stopOffset=(s,dir=1)=>stopLines[s]?.[dir<0?1:0]??5.7;
function redAhead(route,s,dir,length,speed,time){
 if(s>9789)return Infinity;
 let nearest=Infinity;
 for(const station of route.signals){
  const gap=(station-s)*dir-stopOffset(station,dir)-length*.5;
  if(gap<-.01||gap>147||gap>nearest)continue;
  const phase=signalPhase(station,time);
  if(phase<22.6)continue;
  if(phase<28&&gap<speed*(28-phase)*.67)continue;
  nearest=Math.max(0,gap)
 }
 return nearest
}
// Slice each oriented rectangle along the tangent through the middle of
// the overlap. Its shared interval centres a bumper hit but keeps the real
// moment arm for an edge strike, even at grazing incidence.
function clip(segment,at,delta,half){
 if(Math.abs(delta)<1e-8)return;
 const center=-at/delta,r=half/Math.abs(delta);
 segment[0]=Math.max(segment[0],center-r);
 segment[1]=Math.min(segment[1],center+r)
}
function impactState(v,speed){
 if(!v||v.fixed||v.rail||v.collide)return;
 v.dynamic=true;v.newborn=false;
 if(v.pass){
  if(v.distance>v.pass.start+v.pass.span*.5)v.index=v.pass.to;
  v.pass=null
 }
 v.stopping=false;v.dwell=0;v.stop=null;v.turn=0;
 if(speed>.32){
  v.reaction=Math.max(v.reaction,.21+Math.min(.27,speed*.012));
  v.shock=Math.max(v.shock,Math.min(3.2,.25+speed*.112));
  v.backing=0;
 }
 v.speed=Math.max(0,Math.sin(v.h)*v.vx-Math.cos(v.h)*v.vz);
}
function contact(a,b){
 const dx=a.x-b.x,dz=a.z-b.z;
 const aw=(a.wid??1.782)*.5,al=(a.len??4.596)*.5,bw=b.wid*.5,bl=b.len*.5;
 if(dx*dx+dz*dz>(al+bl+aw+bw)**2)return 0;
 const ah=a.heading??a.h,as=Math.sin(ah),ac=Math.cos(ah),bs=Math.sin(b.h),bc=Math.cos(b.h);
 let depth=Infinity,nx=0,nz=0,ra=0;
 for(let axis=0;axis<4;axis++){
  const u=axis===0?ac:axis===1?as:axis===2?bc:bs;
  const v=axis===0?as:axis===1?-ac:axis===2?bs:-bc;
  const t=u*dx+v*dz;
  const h=aw*Math.abs(u*ac+v*as)+al*Math.abs(u*as-v*ac);
  const overlap=h+bw*Math.abs(u*bc+v*bs)+bl*Math.abs(u*bs-v*bc)-Math.abs(t);
  if(overlap<=0)return 0;
  if(overlap<depth){depth=overlap;nx=u*Math.sign(t||1);nz=v*Math.sign(t||1);ra=h}
 }
 const ax=nx*(depth*.5-ra),az=nz*(depth*.5-ra);
 const bx=ax+dx,bz=az+dz,segment=[-Infinity,Infinity];
 clip(segment,ax*ac+az*as,-nz*ac+nx*as,aw);
 clip(segment,ax*as-az*ac,-nz*as-nx*ac,al);
 clip(segment,bx*bc+bz*bs,-nz*bc+nx*bs,bw);
 clip(segment,bx*bs-bz*bc,-nz*bs-nx*bc,bl);
 const tangent=(segment[0]+segment[1])*.5;
 const x=a.x+ax-nz*tangent,z=a.z+az+nx*tangent;
 const other=b.fixed?null:b;
 const e=b.fixed ? .067 : .12;
 const speed=a.collide?a.collide(nx,nz,depth+.0004,0,0,e,x,z,other):
   exchangeImpulse(a,other,nx,nz,depth+.0004,x,z,e);
 impactState(a,speed);impactState(b,speed);
 if(b.rail&&speed>0){
  const tram=b.source,after=b.vx*bs-b.vz*bc,deltaV=after-tram.speed;
  tram.speed=after;
  if(speed>.2)tram.onImpact?.({speed,x,z,nx:-nx,nz:-nz,deltaV})
 }
 return speed
}

// The same shapes serve both the impulse solver and the clearance probe
// used before a recovery. Round posts need an exact corner contact, or
// the closest face can change discontinuously during a grazing strike.
function post(a,o){
 const h=a.heading??a.h,s=Math.sin(h),c=Math.cos(h);
 const x=o.x-a.x,z=o.z-a.z,w=(a.wid??1.782)*.5,l=(a.len??4.596)*.5;
 const u=x*c+z*s,v=x*s-z*c;
 const dx=clamp(u,-w,w)-u,dz=clamp(v,-l,l)-v;
 const dist=Math.hypot(dx,dz),r=o.r;
 if(dist>=r)return 0;
 let left,forward,depth;
 if(dist>1e-8){
  left=dx/dist;forward=dz/dist;depth=r-dist
 }else if(w-Math.abs(u)<l-Math.abs(v)){
  left=-Math.sign(u||1);forward=0;depth=r+w-Math.abs(u)
 }else{
  left=0;forward=-Math.sign(v||1);depth=r+l-Math.abs(v)
 }
 const nx=c*left+s*forward,nz=s*left-c*forward;
 const px=o.x+nx*r,pz=o.z+nz*r;
 return a.collide?a.collide(nx,nz,depth+.0004,0,0,.085,px,pz):
  exchangeImpulse(a,null,nx,nz,depth+.0004,px,pz,.085)
}
// A flying or rolling Jetta has a live world-space chassis interval from
// FreeChassis. Do not send a horizontal impulse into a lower/upper car
// when these intervals cannot overlap. Conservative allowance for pitch
// and roof details; unmeasured coaches retain the existing vertical gate.
function airborneOverlap(a,b){
 if(!Number.isFinite(a.contactBase)||!Number.isFinite(a.contactTop)||!Number.isFinite(b.collisionRoof))return true;
 const pad=.12+.5*b.len*Math.abs(Math.sin(b.slope||0));
 return a.contactBase<=b.y+b.collisionRoof+pad&&a.contactTop>=b.y-pad
}
function scenery(route,a){
 if(!route.obstacles)return 0;
 const y=a.contactBase??a.bodyHeight??a.height??a.y??0,top=a.contactTop??(y+(a.type&&passenger(a)?3.22:a.type==='van'?2.43:1.55));
 let hit=0;
 const radius=.5*Math.hypot(a.len??4.596,a.wid??1.782)+.2;
 route.obstacles(a.x,a.z,radius,o=>{
  if(o.minY>top||o.maxY<y+.095)return;
  if(o.kind==='circle'){hit=Math.max(hit,post(a,o));return}
  let box;
  if(o.kind==='wall'){
   const dx=o.x2-o.x,dz=o.z2-o.z,len=Math.hypot(dx,dz);
   // Listvyanka only. The outer face sits *under* the pavement.
   // An outbound car can straddle several segments while falling. A
   // two-sided box would eject it sideways several metres in one tick.
   // The edge order follows the station, so (-dz, dx) faces the lake.
   // Keep the face on return, all static probes and the raised parapet.
   if(o.source==='quay-face'&&a.bodyHeight!==undefined&&
      ((a.z-o.z)*dx<=(a.x-o.x)*dz||a.vz*dx>a.vx*dz))return;
   const depth=Math.max(.012,o.r||0);
   if(len<.002)return;
   box={fixed:true,x:o.x+dx*.5,z:o.z+dz*.5,h:Math.atan2(dx,-dz),wid:depth*2,len:len+depth*2}
  }else if(o.kind==='box'){
   box={fixed:true,x:o.x,z:o.z,h:o.h,wid:o.wid,len:o.len}
  }else return;
  hit=Math.max(hit,contact(a,box))
 });
 return hit
}
export function staticClear(route,x,z,h,y,margin=.2,shape=null){
 return !scenery(route,{x,z,h,y,wid:(shape?.wid??1.782)+2*margin,
  len:(shape?.len??4.596)+2*margin,type:shape?.type,collide:()=>1})
}
export class Traffic{
 constructor(route){
  this.route=route;
  this.density=1;
  this.range=trafficRange();
  const query=routeQuery(route);
  const create=(type,color,id)=>{
   const variantId=civilSwap[id]??id;
   if(variantId!==id)type=civilSUV.has(variantId)?'suv':'sedan';
   const spec=localSpec(variantId),[len,wid,mass,base,roof]=spec?.dimensions??dims[type];
   // Taxi signs and the carpet on the roof extend above the nominal shell.
   const collisionRoof=roof===undefined?undefined:roof+(spec.extra==='carpet'?.47:(spec.extra==='500'||spec.extra==='700')?.23:0);
   const car={id,variantId,type,color:spec?.color??color,len,wid,mass,base,collisionRoof,inertia:mass*(len*len+wid*wid)*.082,dir:id%2?1:-1,active:false};
   car.laneAt=query?(s,index)=>query(s,car.dir,index):null;
   return car
  };
  this.cars=fleet.map(([type,color],id)=>create(type,color,id));
  this.side=new SideTraffic(this,create,signalState);
  this.trolley=new TrolleyLine(this,create);
  this.side.actors=this.side.cars.concat(this.trolley.cars);
  this.renderCars=this.cars.concat(this.side.actors);
  this.setTrams([]);
  this.stops=(route.meta?.stops||[]).map(([s,x,z])=>{
   const q=route.past(x,z,s);
   return {s:q.s,dir:q.d<width(q.s).c?-1:1}
  }).sort((a,b)=>a.s-b.s);
  this.station=[];
  this.fuelLots=fuelStops.slice(1).map(stop=>({stop,boxes:serviceObstacles(route,stop)}));
  const gas=route.at(FUEL);
  const fixed=(d,s,wid,len)=>this.station.push({fixed:true,x:gas.x+gas.rx*d+gas.fx*s,
   z:gas.z+gas.rz*d+gas.fz*s,h:gas.h,wid,len});
  // Include bollards at both ends of each pump and in front of the shop.
  for(const a of [-9,9])for(const d of [58,68])fixed(d,a,1.5,3.99);
  fixed(83,0,10,28);fixed(77,0,2.1,5.4);
  for(const side of [-1,1])for(let i=1;i<=4;i++)fixed(76.91,side*(2.624+i*2.655),.27,.27);
  for(const [s,d] of [fuelPylon,...fuelSigns]){
   const a=route.at(FUEL+s,d),pylon=s===fuelPylon[0];
   this.station.push({fixed:true,x:a.x,z:a.z,h:a.h+(pylon?.138:0),wid:pylon?3.74:.32,len:pylon?1.13:.32})
  }
 }
 setTrams(list){this.trams=list||[]}
 configureRange(legacy,multiplier=2){
  if(this.range.legacy!==legacy||this.range.multiplier!==multiplier)this.range=trafficRange(legacy,multiplier)
 }
 // Only while the loading screen owns the trip: establish the roster
 // for the selected preset and populate real feeder roads before play.
 prepareStream(p){this.reset(p.s)}
 prepareFeeders(p,t){this.side.refresh(p,t);this.trolley.refresh(p,t)}
 // Runtime entries always respect a geometric exclusion, including a
 // route that bends back past the camera at a distant station.
 spawnEntry(v,s,inner,player){
  this.spawn(v,s,inner);
  if(v.active&&spatialGap(v,player)<this.range.admit)v.active=false;
  return !!v.active
 }
 // The surveyed Listvyanka entrance sign is at 66,869.2 m, after Nikola.
 // Affect new vehicles only. Crossing the sign never deletes visible cars.
 densityAt(station){return this.density*(station>=66869.2?.5:1)}
 setDensity(value,s){
  const density=clamp(Number.isFinite(value)?value:1,0,1.2);
  if(this.density===density)return;
  const wasOff=!this.density;
  if(!wasOff&&density)this.side.densityChanged(this.density,density);
  this.density=density;
  // Keep the cars a driver can already see. Changes to a non-zero
  // density affect the next entries at the boundaries of the stream.
  if(wasOff||!density){
   this.reset(s);
   if(wasOff){
    const player=this.route.at(s,width(s).drive);
    // Live slider toggle is not a loading screen: feeder actors also wait
    // for a remote origin rather than seed the intersection beside us.
    this.side.first=false;
    for(const v of this.cars)if(v.active&&(Math.abs(v.s-s)<this.range.draw+32||spatialGap(v,player)<this.range.admit))v.active=false
   }
  }else{
   this.streams=null;this.delay=[0,0];this.nextSpawn=0
  }
 }
 nextStop(v){
  if(v.type==='trolley')return this.trolley.nextStop(v);
  v.stop=null;
  if(!passenger(v))return;
  let best=Infinity;
  for(const stop of this.stops){
   const gap=(stop.s-v.s)*v.dir;
   if(stop.dir!==v.dir||gap<6||gap>=best)continue;
   // City services finish in the built-up area. The long-distance coach
   // makes only a few calls between the main stops. The Vector serves
   // the highway, including on-demand stops that vary between runs.
   if(v.type==='paz'&&stop.s>10789)continue;
   if(v.type==='bus'&&stop.s<10500)continue;
   if(v.type==='bus'&&!isTown(stop.s)&&stop.s<64000)continue;
   if(v.type==='pazVector'&&stop.s<5185)continue;
   if(v.type==='pazVector'&&!isTown(stop.s)&&
      Math.floor(stop.s*.319+v.service)%5>1)continue;
   best=gap;v.stop=stop
  }
 }
 spawn(v,s,inner,street=null){
  const w=width(s);
  // One existing civilian slot alternates only on inactive admission. The
  // old donor remains the exact original car while the optional model is cold.
  // Never touch the route RNG, active actors, slot identity, or service roster.
  const mazdaSlot=v.id===MAZDA_DONOR&&!v.active;
  const mazdaWarm=mazdaSlot&&!!this.mazdaReady?.();
  if(mazdaSlot&&(mazdaWarm||v.variantId===MAZDA_ID)){
   const id=mazdaWarm&&!v.mazdaLast?MAZDA_ID:MAZDA_DONOR;
   const spec=localSpec(id),[len,wid,mass,base,roof]=spec.dimensions;
   const color=id===MAZDA_ID?MAZDA_COLORS[(v.mazdaColorCursor||0)%MAZDA_COLORS.length]:spec.color;
   Object.assign(v,{variantId:id,type:'sedan',color,len,wid,mass,base,collisionRoof:roof,inertia:mass*(len*len+wid*wid)*.082});
  }
  // Reuse one existing civilian slot only at inactive admission. Never swap a live actor.
  const corollaSlot=v.id===COROLLA_DONOR&&!v.active;
  const corollaWarm=corollaSlot&&!!this.corollaReady?.();
  if(corollaSlot&&(corollaWarm||v.variantId===COROLLA_ID)){
   const id=corollaWarm&&!v.corollaLast?COROLLA_ID:COROLLA_DONOR;
   const spec=localSpec(id),[len,wid,mass,base,roof]=spec.dimensions;
   const color=id===COROLLA_ID?COROLLA_COLORS[(v.corollaColorCursor||0)%COROLLA_COLORS.length]:spec.color;
   Object.assign(v,{variantId:id,type:'sedan',color,len,wid,mass,base,collisionRoof:roof,inertia:mass*(len*len+wid*wid)*.082});
  }
  v.active=false;v.street=street;
  if(!this.density||this.canSpawnFleet&&!this.canSpawnFleet(v.variantId??v.id)||!street&&(s< -72||s>LENGTH+98||v.dir<0&&w.back<3.12&&!ringReturn(s)||!eligible(v,s)||
     !this.side.canSpawn(s,v.dir)))return;
  v.member=null;
  v.s=s;v.inner=passenger(v)?v.dir<0:!!inner;v.service=Math.floor(s/277)+v.id;
  v.pass=null;v.index=null;v.scale=1;v.tract=false;v.returnAt=0;v.checkLane=0;
  if(!street&&w.tract&&v.laneAt){
   const index=passenger(v)?0:typeof inner==='number'?inner:+!!inner;
   // Do not create a new car on an already disappearing lane.
   let count=laneCount(w,v.dir);
   for(const ahead of [48,92,139]){
    const q=width(s+v.dir*ahead);
    count=Math.min(count,q.tract?laneCount(q,v.dir):1);
   }
   v.index=clamp(index,0,count-1);
   v.inner=v.dir>0?v.index>0:v.index===0;
   v.tract=true
  }
  this.nextStop(v);
  const random=street||v.type==='trolley'?this.side.random:this.rnd;
  v.d=street?0:lane(v,s,w);v.factor=(.84+random()*.174)*(passenger(v)?.86:1);
  v.a=0;v.speed=street?0:this.desired(v)*(.81+.18*random());v.active=true;v.newborn=true;
  v.distance=0;v.dynamic=false;v.lastImpact=null;v.dents=null;v.yawRate=0;v.reaction=0;v.shock=0;
  v.wall=v.backing=v.retry=0;
  v.roll=v.pitch=v.steer=v.turn=v.door=v.dwell=v.stopTime=0;
  v.stopping=v.served=v.braking=v.yielding=false;
  this.position(v);
  if(mazdaWarm&&v.active){
   v.mazdaLast=v.variantId===MAZDA_ID;
   if(v.mazdaLast)v.mazdaColorCursor=(v.mazdaColorCursor||0)+1;
  }
  if(corollaWarm&&v.active){
   v.corollaLast=v.variantId===COROLLA_ID;
   if(v.corollaLast)v.corollaColorCursor=(v.corollaColorCursor||0)+1;
  }
 }
 reset(s){
  this.rnd=rng(731+Math.floor(s/3));this.rosterCursor=[0,0];this.next=0;this.nextSpawn=0;
  this.courtesy=null;
  this.streams=null;this.spawnS=s;this.elapsed=0;this.delay=[0,0];this.travelSign=1;this.decisionSerial=0;
  this.pass=0;this.passPan=0;
  this.side.reset(s);
  this.trolley.reset();
  for(const v of this.cars)v.active=false;
  if(!this.density)return;
  if(twoLaneTract(s)){this.platoons(s,true);return}
  const town=isTown(s);
  const dual=!!width(s).tract;
  const placements=dual?[86,125,225,-78,392,352,-123,215,320,398,155,300,285,-136,33,66,474,482,-86,43]:
                      town?[43,63,105,-38,174,157,236,231,324,298,-67,392,389,-120,479,485,572,581,638,677]:
                      [86,138,248,-96,423,352,-123,561,640,755,-423,-323,832,890,972,1024,1111,1098,1240,1310];
  // Thin confirmed spawn candidates, separately for both directions.
  // Keep the outside generator and its RNG stream untouched. The viewport
  // is being initialized: no already visible vehicle can disappear here.
  const listed=[Math.floor(s/97)&1,1-(Math.floor(s/97)&1)];
  this.cars.forEach((v,i)=>{
   let offset=placements[i]/this.density;
   // Preserve the familiar near layout. Seed only previously excluded slots
   // on both sides during loading, rather than create a rear queue in view.
   if(offset>(town?351:495)&&(i===16||i===19))offset=-offset*.86;
   const window=streamWindow(this.range,s);
   if(offset<window.near||offset>window.far)return;
   const at=s+offset+(i<2?0:this.rnd()*16);
   if(dual&&!width(at).tract&&i>=10)return;
   const index=dual&&width(at).tract?
    ([2,13,16,19].includes(i)?2:[1,4,7,10,17].includes(i)?1:0):i===1||i%4===0&&i!==0;
   this.spawn(v,at,index);
   if(v.active&&this.densityAt(at)<this.density&&(listed[Number(v.dir>0)]++&1))v.active=false;
  })
 }
 position(v){
  if(v.dynamic)return;
  if(v.street)return this.side.position(v);
  if(v.type==='trolley')return this.trolley.position(v);
  const w=width(v.s);
  // Divide existing rural followers between the two approach lanes.
  // Both offsets coincide again at the end of the painted merge.
  if(v.dir>0&&v.member&&v.s>=48164&&v.s<48484)
   v.inner=v.s<48482&&v.member.n%2===1&&!passenger(v);
  // Same rural platoons and spacing. Keep alternate followers on the
  // original through path, with buses on the outer path for stops.
  // Release the assignment at the single-lane end of the taper.
  if(v.dir>0&&v.member&&v.s>=26782&&v.s<27840)
   v.inner=v.s<27824&&v.member.n%2===1&&!passenger(v);
  if(v.dir<0&&onReturn(v.s)){
   const q=returnPose(this.route,v.s,v.inner);
   v.poseS=v.s;v.d=q.d;v.x=q.x;v.z=q.z;v.y=q.y;v.h=q.h;v.scale=q.scale;
   v.slope=Math.atan((returnPose(this.route,Math.max(onKirov(v.s)?1120.01:7410,v.s-2),v.inner).y-q.y)*.5/q.scale);
   v.vx=Math.sin(q.h)*v.speed;v.vz=-Math.cos(q.h)*v.speed;return
  }
  if(v.dir<0&&w.back<2.78){v.active=false;return}
  if(w.tract&&v.laneAt){
   v.tract=true;v.index=tractLane(v,w);
   if(!v.pass&&v.index>0&&laneCount(w,v.dir)<=v.index&&
      (v.dir>0?(w.activeFw??w.fw):w.back)<=v.index*w.pw+.06)v.index=laneCount(w,v.dir)-1;
   const a=carriageway(v,v.s,w);
   v.poseS=v.s;v.d=a.d;v.x=a.x;v.z=a.z;v.y=a.y;v.slope=a.slope;
   v.h=a.h;v.scale=Math.max(.15,a.scale);
   v.vx=a.fx*v.speed;v.vz=a.fz*v.speed;
   return
  }
  if(v.tract){
   v.inner=v.dir>0?v.index>0:v.index===0;
   v.index=null;v.pass=null;v.turn=0;v.scale=1;v.tract=false
  }
  v.d=lane(v,v.s,w);v.scale=1;
  const p=this.route.at(v.s,v.d);
  v.poseS=v.s;v.x=p.x;v.z=p.z;v.y=p.y;v.slope=p.slope*v.dir;
  if(v.s>=5000&&v.s<=5182){
   // A changing offset on the bend has its own metre-per-station ratio.
   const a=this.route.at(v.s-1,lane(v,v.s-1)),q=this.route.at(v.s+1,lane(v,v.s+1));
   const dx=q.x-a.x,dz=q.z-a.z,L=Math.hypot(dx,dz);
   v.h=Math.atan2(dx,-dz)+(v.dir<0?Math.PI:0);
   v.scale=Math.max(.44,.5*L);v.slope=v.dir*Math.atan2(q.y-a.y,L)
  }else v.h=p.h+Math.atan((lane(v,v.s+1)-lane(v,v.s-1))*.5)+(v.dir<0?Math.PI:0);
  v.vx=Math.sin(v.h)*v.speed;v.vz=-Math.cos(v.h)*v.speed;
 }
 desired(v){
  const r=this.route,s=v.s,d=v.dir;
  // On the open tract, allow through traffic to settle closer to the
  // posted speed. Keep each driver's relative pace, curve limits and gaps.
  const tract=smooth(s,10989,11689)*(1-smooth(s,63589,64489));
  const bus=passenger(v);
  const style=(v.factor/(bus?.86:1)-.84)/.174;
  const pace=v.member&&twoLaneTract(s)?v.member.pace:
   bus?.86+.07*style:v.tract?.85+.145*style:.912+.083*style;
  const factor=v.factor+(pace-v.factor)*tract;
  const paceScale=weatherPace(r);
  const max=limit(s)*factor*(r.winter?.83+.015*tract:1)*paceScale/3.6;
  let speed=max;
  // Reduce speed before the right-hand sweep off Lenina. These are the
  // same vehicles after the stop line, with the usual headway and lights.
  if(d<0&&s>=1120&&s<1408){
   const run=Math.max(0,s-1285),cap=s<1226?8.6:r.winter?5.2:6.65;
   speed=Math.min(max,Math.sqrt(cap*cap+run*(r.winter?2.1:2.95)))
  }
  const aMax=(r.winter?1.38:2.17)*paceScale*paceScale;
  for(let dist=0;dist<Math.min(126,max*4.85);dist+=dist<32?6:15){
   const u=s+d*dist/v.scale;
   const dual=v.laneAt&&u>10655&&u<22504;
   const a=dual?v.laneAt(u-5,v.index??0):r.at(u-5),b=dual?v.laneAt(u+5,v.index??0):r.at(u+5);
   const curvature=Math.abs(angle(b.h-a.h))*(dual?1/Math.max(1,Math.hypot(a.x-b.x,a.z-b.z)):.1);
   let safe=Math.min(limit(u)*factor*paceScale/3.6,Math.sqrt(aMax/(curvature+.00001)));
   if(curvature>.058)safe*=.81;
   speed=Math.min(speed,Math.sqrt(safe*safe+Math.max(0,dist-max*.42)*(r.winter?2.36:3.37)))
  }
  return speed
 }
 // Use both lane reservations while a car crosses the line. Compare
 // projected bumper gaps, including the driver's rear blind spot.
 clearLane(v,to,car,p,forced){
  if(to===0&&this.side.gate(v.s,v.dir,v.len)<Math.max(33,v.speed*5))return false;
  const snow=this.route.winter;
  const horizon=snow?5.8:4.7;
  const safe=(s,len,speed)=>{
   const gap=(s-v.s)*v.dir*v.scale;
   const free=Math.abs(gap)-(len+v.len)*.5;
   const follower=gap>0?v.speed:speed;
   const relative=gap>0?v.speed-speed:speed-v.speed;
   return free>4.6+follower*(forced?.79:snow?1.52:1.12)+horizon*Math.max(0,relative)
  };
  for(const o of this.renderCars){
   if(o===v||!o.active||o.street||o.dir!==v.dir||Math.abs(o.s-v.s)>190)continue;
   if(!occupies(o,to)&&!o.dynamic)continue;
   if(!safe(o.s,o.len,o.speed))return false
  }
  if(Math.abs(p.s-v.s)<190){
   const target=v.laneAt(p.s,to);
   const lateral=(car.x-target.x)*target.rx+(car.z-target.z)*target.rz;
   const drift=car.vx*target.rx+car.vz*target.rz;
   if(Math.abs(lateral)<2.78||Math.abs(lateral)<6.4&&lateral*drift<-.25){
    const speed=car.vx*target.fx+car.vz*target.fz;
    if(!safe(p.s,4.62,speed))return false
   }
  }
  return true
 }
 passing(v,car,p,t,target){
  if(v.pass||v.dynamic||passenger(v)||v.speed<3.7||t<v.checkLane)return;
  v.checkLane=t+.42+v.id*.012;
  const dir=v.dir,from=v.index,s=v.s;
  const w=width(s);
  if(!w.tract||from===null)return;
  const count=laneCount(w,dir);
  const span=clamp(v.speed*(this.route.winter?4.65:3.85),39,119);
  const signal=Math.max(2.4,v.speed*.62);
  let room=count;
  // Return early before losing a lane. A convoy must still have enough
  // road to change one lane at a time when the dual carriageway ends.
  for(const d of [29,65,112,162,225,293,366]){
   const next=width(s+dir*d/v.scale);
   room=Math.min(room,next.tract?laneCount(next,dir):1);
  }
  let blocking=false,rightSlower=false;
  for(const other of this.renderCars){
   if(!other.active||other.street||other===v||other.dir!==dir)continue;
   const front=(other.s-s)*dir*v.scale;
   if(front<=0||front>120)continue;
   if(occupies(other,from)&&other.speed+1.08<target&&front<29+v.speed*2.15)blocking=true;
   if(occupies(other,from-1)&&other.speed+.42<target&&front<33+v.speed*2.7)rightSlower=true;
  }
  if(dir>0&&p.s>s&&p.s-s<31+v.speed*2.3){
   const delta=width(p.s).drive-p.d;
   const playerLane=clamp(Math.round(delta/3.5),0,count-1);
   if(delta> -2.4&&car.speed+1.08<target){
    if(playerLane===from)blocking=true;
    if(playerLane===from-1)rightSlower=true
   }
  }
  const forced=from>=room;
  const left=blocking&&from+1<room;
  const right=from>0&&(forced||v.distance>v.returnAt&&!rightSlower);
  if(!left&&!right)return;
  const to=left?from+1:from-1;
  if(!this.clearLane(v,to,car,p,forced))return;
  v.pass={from,to,start:v.distance+signal,span};
  v.turn=left?-1:1;
 }
 changeLane(v){
  const m=v.pass;
  if(!m||v.distance<m.start+m.span)return;
  v.index=m.to;v.inner=v.dir>0?v.index>0:v.index===0;
  v.pass=null;v.turn=0;
  v.returnAt=v.distance+(m.to>m.from?49:25)
 }
 // Acceleration updates run at 10 Hz. Positions are integrated on the fixed
 // physics clock. A shared leader constraint handles player, signals and queues.
 decide(v,car,p,t){
  const dir=v.dir,wet=precipitation(this.route),brake=(this.route.winter?1.65:2.56)*(1-.11*wet);
  let forward=redAhead(this.route,v.s,dir,v.len,v.speed,t),leader=0;
  // Dense village traffic rarely leaves a simultaneous gap in both
  // directions. After a wait, a driver with enough braking distance can
  // let the next car out. Everyone already committed keeps going.
  const courtesy=this.courtesy;
  if(courtesy&&t-courtesy.from>3.5){
   const room=dir*(courtesy.s-v.s)-v.len*.5-(dir>0?6.6:8.1);
   if(room<152&&room>0&&(v.yielding||room>v.speed*(v.speed/(2*brake)+.45)+3.6)){
    v.yielding=true;
    forward=Math.min(forward,room)
   }
  }else v.yielding=false;
  if(v.stop){
   const ds=dir*(v.stop.s-v.s);
   if(ds< -32){this.nextStop(v);v.served=false;v.turn=0}
   else if(!v.served&&ds<157){
    v.stopping=true;
    if(ds<42)v.turn=1;
    forward=Math.min(forward,Math.max(0,ds)+2.32);
    if(ds<.32&&v.speed<.018&&v.dwell<=0){
     v.stopTime=v.dwell=5.8+(v.id*13+Math.floor(v.stop.s))%47*.09;
     v.speed=0
    }
   }else if(v.served&&ds< -19)v.turn=0
  }
  forward=Math.min(forward,this.tramGap(v.s,v.d,dir,v.len),this.side.gate(v.s,dir,v.len,v));
  const target=this.desired(v),taper=mergeAhead(v.s,dir);
  if(v.tract)this.passing(v,car,p,t,target);
  const merging=v.tract&&v.index>0&&laneCount(width(v.s+dir*105/v.scale),dir)<=v.index;
  for(const o of this.renderCars){
   if(!o.active||o.street||o===v||o.dir!==dir)continue;
   const ds=dir*(o.s-v.s);
   if(ds>155||ds<0||ds===0&&v.id<o.id)continue;
   const reserve=v.tract&&o.tract&&(occupies(o,v.index)||v.pass&&occupies(o,v.pass.to)||
     merging&&occupies(o,v.index-1)||o.index>v.index&&laneCount(width(o.s+dir*105/o.scale),dir)<=o.index);
   if(!taper&&!reserve&&Math.abs(lane(v,o.s)-o.d)>2.26+(o.dynamic?Math.abs(Math.sin(o.h-v.h))*o.len*.5:0))continue;
   // Station coordinates overstate the actual room on the inside of a
   // bend, especially where the centre line shifts at Rzhanova.
   let room=v.tract?ds*(v.scale+o.scale)*.5:ds;
   if(ds<32){
    if(v.poseS!==v.s)this.position(v);
    if(o.poseS!==o.s)this.position(o);
    room=Math.min(room,Math.hypot(v.x-o.x,v.z-o.z))
   }
   const gap=room-(v.len+o.len)*.5-(o.type==='trolley'?1.54:0);
   if(gap<forward){forward=gap;leader=o.speed}
  }
  const front=(p.s-v.s)*dir;
  const merge=dir>0&&v.inner&&Math.abs(p.d-width(p.s).drive)<1.76&&mergeAhead(p.s,1);
  const changing=v.pass&&Math.abs(front)<170&&Math.abs(v.laneAt(p.s,v.pass.to).d-p.d)<2.4;
  if((front>0||front> -2.35&&merge)&&front<170&&(Math.abs(lane(v,p.s)-p.d)<2.48||merge||changing||
    dir>0&&p.d>width(p.s).c&&sharedTaper(p.s,width(p.s).drive-p.d,v.inner))){
   const room=tightTurns(v.s)&&front<22?Math.min(front,Math.hypot(v.x-car.x,v.z-car.z)):front;
   const gap=room-v.len*.5-2.32;
   if(gap<forward){
    forward=gap;
    leader=Math.max(0,dir*(p.fx*car.vx+p.fz*car.vz))
   }
  }
  // Spawn into the live signal phase and queue, including after a saved
  // trip resumes. Initial velocities must leave enough room for braking.
  if(v.newborn){
   v.newborn=false;
   v.speed=Math.min(v.speed,Math.sqrt(leader*leader+2*brake*Math.max(0,forward-2.32)))
  }
  const trolley=v.type==='trolley';
  const free=1.65*(1-(v.speed/Math.max(.5,target))**4);
  const following=v.member?.n&&twoLaneTract(v.s);
  const reaction=(this.route.winter?1.83:1.43)+wet*.28-(following?.21:0)+(trolley?.42:0);
  const headway=2.32+Math.max(0,v.speed*reaction+v.speed*(v.speed-leader)/(2*Math.sqrt(1.65*brake)));
  v.a=clamp(free-1.65*(headway/Math.max(.2,forward))**2,-(this.route.winter?4.4:7.3),1.85);
  if(trolley)v.a=Math.min(v.a,1.14);
  // On the two-lane road lift off gently once a faster car is fully
  // alongside on the left. Do not accelerate into the overtaker.
  if(dir>0&&twoLaneTract(v.s)&&front>-16&&front<5.4&&p.d<-.97&&p.d> -width(p.s).back&&
    car.speed>v.speed+.94&&v.speed>10&&p.fx*car.vx+p.fz*car.vz>v.speed){
   v.a=Math.min(v.a,-.34)
  }
  // Open a gap for a car passing in the adjacent left lane. This only
  // reduces acceleration, so a signal or a braking leader keeps priority.
  if(dir>0&&car.speed>1.5&&front>v.len*.5+3&&front<65){
   const side=lane(v,p.s)-p.d;
   if(side>2.48&&side<4.2){
    const need=v.len*.5+5.4+v.speed*(this.route.winter?2.08:1.62);
    if(front<need)v.a=Math.min(v.a,Math.max(-1.35,car.speed-v.speed-Math.min(2.6,(need-front)*.55)))
   }
  }
  if(forward<2.47&&leader<.08&&v.speed<.24){
   v.a=-Math.min(1.38,v.speed*9.95);
   if(!v.dynamic&&v.speed<.012){v.speed=0;v.a=0}
  }
  v.braking=v.a<-.81||v.speed<.46;
 }
 platoons(s,initial=false,player=this.route.at(s,width(s).drive)){
  if(!this.streams)this.streams=[-1,1].map(dir=>stream(s,dir,this.density,this.rnd,initial));
  const speed=limit(s)*.86*(this.route.winter?.845:1)*weatherPace(this.route)/3.6;
  for(const line of this.streams){
   const {dir,groups,period}=line;
   line.origin+=dir*this.elapsed*speed;
   for(const g of groups){
    let front=line.origin-s+dir*g.start;
    front-=Math.round(front/period)*period;
    // A group can span two sides of the player's window. Only bring in
    // members crossing its edges. A delayed or damaged car keeps its
    // pose, and cannot be duplicated by its former timetable marker.
    for(const member of g.members){
     const gap=front-dir*member.offset;
     const {front:horizon,rear,rearDraw,draw}=this.range;
     const forwardGap=gap*this.travelSign;
     if(forwardGap< -rear||forwardGap>horizon){member.inside=false;continue}
     if(member.inside)continue;
     if(!initial&&forwardGap<0&&dir!==this.travelSign){member.inside=true;continue}
     // A full pool postpones an edge entry, never backfills a missed
     // marker inside the camera's envelope. Preserve its timetable.
     if(!initial&&forwardGap> -rear+Math.min(75,rear-rearDraw-22)&&forwardGap<horizon-Math.min(95,Math.max(20,horizon-draw-22))||Math.abs(gap)<(dir<0?14:67)){
      member.inside=true;continue
     }
     const at=s+gap;
     if(this.renderCars.some(v=>v.active&&!v.street&&v.dir===dir&&
       (v.member===member||Math.abs(at-v.s)<25))){member.inside=true;continue}
     // Buses lead a queue rather than interrupting a group at each stop.
     const slots=this.cars.filter(v=>!v.active&&v.dir===dir&&eligible(v,at)&&
       (!member.n||!passenger(v)));
     const v=slots[Math.floor(this.rnd()*slots.length)];
     if(!v)continue;
     if(initial)this.spawn(v,at,false);else this.spawnEntry(v,at,false,player);
     if(!v.active)continue;
     member.inside=true;v.member=member;
     v.speed=Math.min(this.desired(v),speed*g.pace/.86);
     this.position(v)
    }
   }
  }
 }
 refresh(s,player=this.route.at(s,width(s).drive)){
  if(twoLaneTract(s)){this.platoons(s,false,player);return}
  this.streams=null;
  for(const dir of [-1,1]){
   const vehicles=this.renderCars.filter(v=>v.active&&!v.street&&v.dir===dir);
   const city=isTown(s);
   const dual=!!width(s).tract;
   const {far,near}=streamWindow(this.range,s,this.travelSign);
   const pitch=(city?52:dual?72:123)+this.rnd()*(city?45:dual?46:86);
   const ahead=this.densityAt(s+far),behind=this.densityAt(s+near);
   // The occupied window includes a previously spawned car at each end.
   // Widen high-density entry gaps by this end correction, not the global slider.
   const spacing=d=>(pitch/Math.max(.25*(d/this.density),d))*(d<this.density?1+.24*Math.min(1,this.density):1);
   const demand=dir<0?ahead:behind;
   const k=dir>0?1:0;
   // At very low settings the intended gap exceeds the entire visible
   // road. Carry the remaining metres across updates instead of treating
   // an empty view as a request to spawn another car immediately.
   if(demand<.25){
    this.delay[k]-=Math.abs(s-this.spawnS-dir*this.elapsed*limit(s)*.24);
    if(this.delay[k]>0)continue
   }
   const max=Math.max(near,...vehicles.map(v=>v.s-s));
   const min=Math.min(far,...vehicles.map(v=>v.s-s));
   // The finished traffic corridor ends before the uphill terminal branch.
   // A rejected far spawn used to mask the existing valid outbound entry
   // from behind while returning to Listvyanka. Respect the same cap and
   // density spacing; never seed cars on the branch without NPC navigation.
   // A direction change can expose the rear boundary immediately. Give
   // the direction of travel priority, but both directions can enter.
   // If the road ends at the forward edge the legal rear edge still works.
   const primary=this.travelSign<0?near:far,inbound=dir>0?near:far;
   const entries=primary===inbound?[primary]:[primary,inbound];
   for(const gap of entries){
    const station=s+gap,forward=gap>0;
    if(station< -72||station>LENGTH+98||
       (forward?max>=far-spacing(ahead)*.74:min<=near+spacing(behind)*.91))continue;
    const legal=v=>v.dir===dir&&!v.active&&eligible(v,station);
    // Preserve passenger service priority and the civilian rotation.
    let slot=this.cars.find(legal);
    if(slot&&!passenger(slot)){
     for(let n=0;n<this.cars.length;n++){
      const v=this.cars[(this.rosterCursor[k]+n)%this.cars.length];
      if(!passenger(v)&&legal(v)){slot=v;break}
     }
    }
    if(!slot)continue;
    if(!this.spawnEntry(slot,station,dual&&width(station).tract?slot.id%3:
       forward?slot.id%3===0:slot.id%4===1,player))continue;
    if(!passenger(slot))this.rosterCursor[k]=(slot.id+1)%this.cars.length;
    if(demand<.25)this.delay[k]=pitch*.76/demand;
    break
   }
  }
 }
 tramGap(s,d,dir,len){
  if(!this.trams.length)return Infinity;
  let gap=Infinity;
  for(const tram of this.trams){
   if(!tram.active||Math.abs(tram.s-s)>142)continue;
   const q=this.route.at(tram.s),a=tram.h-q.h;
   const sin=Math.abs(Math.sin(a)),cos=Math.abs(Math.cos(a));
   const l=(tram.len??tram.length??15)*.5,w=(tram.wid??tram.width??2.55)*.5;
   if(Math.abs(d-tram.d)>w*cos+l*sin+1.23)continue;
   const room=dir*(tram.s-s)-l*cos-w*sin-len*.5;
   if(room> -2.3)gap=Math.min(gap,Math.max(0,room))
  }
  return gap
 }
 // Check behind before reversing off a kerb, including the player and
 // trams. Use the other body's projected size even if it is spun around.
 canBack(v,car,sn,cs){
  const clear=o=>{
   const dx=v.x-o.x,dz=v.z-o.z;
   if(dx*dx+dz*dz>300)return true;
   const da=(o.heading??o.h??v.h)-v.h,s=Math.abs(Math.sin(da)),c=Math.abs(Math.cos(da));
   const l=(o.len??4.596)*.5,w=(o.wid??1.782)*.5;
   const behind=dx*sn-dz*cs;
   return behind<0||behind>v.len*.5+l*c+w*s+2.35||
          Math.abs(dx*cs+dz*sn)>v.wid*.5+w*c+l*s+.4
  };
  if(!clear(car))return false;
  for(const o of this.renderCars)if(o!==v&&o.active&&!clear(o))return false;
  for(const o of this.trams)if(o.active&&!clear(o))return false;
  return true
 }
 // Once struck, the vehicle stays a rigid body for its entire lifetime.
 // The centre line provides a steering target only, never a new pose.
 freeMotion(v,dt,car){
  const r=this.route,sn=Math.sin(v.h),cs=Math.cos(v.h);
  const speed=v.vx*sn-v.vz*cs,side=v.vx*cs+v.vz*sn;
  const look=v.s+v.dir*(v.base+1.5+Math.abs(speed)*.72);
  const target=v.street?this.side.preview(v,Math.abs(look-v.s)):
   v.dir<0&&onReturn(look)?returnPose(r,look,v.inner):
   v.tract&&width(look).tract?carriageway(v,look):r.at(look,lane(v,look));
  const dx=target.x-v.x,dz=target.z-v.z;
  const error=Math.atan2(dx*cs+dz*sn,dx*sn-dz*cs);
  const steer=Math.atan2(2*v.base*Math.sin(clamp(error,-1.47,1.47)),Math.max(1.7,Math.hypot(dx,dz)));
  const react=v.reaction>0;
  v.reaction=Math.max(0,v.reaction-dt);
  v.shock=Math.max(0,v.shock-dt);
  v.retry=Math.max(0,v.retry-dt);
  v.backing=Math.max(0,v.backing-dt);
  v.wall=Math.max(0,v.wall-dt);
  if(v.wall&&!v.shock&&!v.retry&&v.a>.2&&Math.abs(speed)<.42&&Math.abs(error)>.39&&
     this.canBack(v,car,sn,cs)){
   v.backing=2.25+v.base*.32;
   v.retry=v.backing+1.6
  }
  if(v.backing&&(Math.abs(error)<.35||!this.canBack(v,car,sn,cs)))v.backing=0;
  const desired=react?0:v.backing?-clamp(error*1.35,-.56,.56):clamp(steer-.095*v.yawRate,-.56,.56);
  v.steer+=clamp(desired-v.steer,-1.5*dt,1.5*dt);
  const sw=Math.sin(v.steer),cw=Math.cos(v.steer);
  const braking=!react&&!v.backing&&(v.shock>.25||speed<-.12||speed<0&&v.a<=0);
  const limitSpeed=Math.max(2.15,15/(1+Math.abs(error)*10));
  let motor=react?-.11*Math.sign(speed):braking?-Math.sign(speed)*5.5:
   v.backing?clamp((-1.58-speed)*2,-2.4,2.7):v.a;
  if(!react&&Math.abs(error)>.15&&speed>limitSpeed)motor=Math.min(motor,1.5*(limitSpeed-speed));
  // Brake torque cannot start a reverse motion. Propulsion has to be able
  // to cross zero even when a small residual sideslip projects backwards.
  if(!v.backing&&(braking||react||motor<0)&&Math.abs(motor*dt)>Math.abs(speed))motor=-speed/dt;
  const g=(r.winter?.37-.026*precipitation(r):.89-.213*precipitation(r))*9.80665;
  const drive=clamp(motor,-g*.9,g*.9);
  const lateral=Math.sqrt(g*g-drive*drive);
  const k=85/Math.hypot(speed,3.8);
  const front=v.base*.46,rear=v.base*.54;
  const ff=clamp((speed*sw-(side+front*v.yawRate)*cw)*k,-lateral,lateral)*.54;
  const fr=clamp((rear*v.yawRate-side)*k,-lateral,lateral)*.46;
  const ax=drive-ff*sw,ay=ff*cw+fr;
  const yaw=(front*ff*cw-rear*fr)*v.mass/v.inertia-v.yawRate*.33;
  const x0=v.vx,z0=v.vz;
  v.vx+=(ax*sn+ay*cs)*dt;v.vz+=(-ax*cs+ay*sn)*dt;
  v.x+=(v.vx+x0)*dt*.5;v.z+=(v.vz+z0)*dt*.5;
  v.h+=(v.yawRate+yaw*dt*.5)*dt;v.yawRate+=yaw*dt;
  v.distance+=speed*dt;
  const q=dynamicPose(r,v),w=width(q.s),diff=v.h-q.h;
  v.s=q.s;v.d=q.d;v.y=q.y;v.slope=q.slope*Math.cos(diff);
  const west=w.tract&&v.dir<0;
  if(r.freeDrive){
   if(!west||Math.abs(q.d-w.center)>w.back*.5)
    v.y=r.surface(v.x,v.z,v.y,west||v.dir<0&&onReturn(q.s)?null:q.s).height;
   if(scenery(r,v)>0)v.wall=.24
  }
  const reach=v.street?Infinity:(r.freeDrive||0);
  const edgeR=Math.max(reach,w.edge+Math.max(.4,fuelDepth(q.s)));
  const edgeL=Math.min(-reach,west?w.center-.5*w.back-4:w.l-.4);
  let lo=edgeL,hi=edgeR;
  if(w.split>.5&&!w.tract&&!r.contacts){
   if(v.d>w.c-.55)lo=w.c-.5;else hi=w.c-w.split+.5
  }
  const si=Math.sin(diff),co=Math.cos(diff);
  const span=Math.abs(si)*v.len*.5+Math.abs(co)*v.wid*.5;
  const hit=v.d+span>hi?-1:v.d-span<lo?1:0;
  if(hit){
   v.wall=.24;
   const depth=hit>0?lo+span-v.d:v.d+span-hi;
   const l=-hit*clamp(si*15,-1,1)*v.len*.5,d=-hit*clamp(co*15,-1,1)*v.wid*.5;
   exchangeImpulse(v,null,hit*q.rx,hit*q.rz,Math.min(depth,.08),v.x+l*sn+d*cs,v.z-l*cs+d*sn,.09)
  }
  v.speed=Math.max(0,v.dir*(q.fx*v.vx+q.fz*v.vz));
  v.braking=braking||motor<-.5||v.speed<.5;
  v.roll+=(clamp(ay*.008,-.11,.11)-v.roll)*Math.min(1,dt*6.5);
  v.pitch+=(clamp(ax*.006,-.08,.08)-v.pitch)*Math.min(1,dt*7.5)
 }
 advance(dt,car,p,t){
  if(!this.density)return;
  this.elapsed+=dt;
  this.next-=dt;this.nextSpawn-=dt;
  const decide=this.next<=0;
  if(decide&&(p.d< -4||this.courtesy)){
   const exit=fuelStops.find(v=>v.side<0&&Math.abs(v.exit-p.s)<9);
   if(this.courtesy&&(p.d>1.5||p.d< -13||!exit||t-this.courtesy.from>42))this.courtesy=null;
   if(!this.courtesy&&exit&&p.d> -12&&p.d< -6&&Math.abs(car.speed)<.5&&Math.sin(car.heading-p.h)>.72)
    this.courtesy={s:exit.exit,from:t}
  }
  if(decide){this.next+=.1;this.decisionSerial++}
  if(this.nextSpawn<=0){
   if(Math.abs(p.s-this.spawnS)>1)this.travelSign=Math.sign(p.s-this.spawnS);
   this.nextSpawn=.38;this.refresh(p.s,car);this.trolley.refresh(p,t);this.side.refresh(p,t);this.spawnS=p.s;this.elapsed=0
  }
  const {retireFront,retireRear,admit,remoteCut}=this.range;
  const min=this.travelSign<0?-retireFront:-retireRear,max=this.travelSign<0?retireRear:retireFront;
  this.pass=0;
  for(const v of this.renderCars){
   if(!v.active)continue;
   if(v.street){
    const away=v.street.path.station-p.s;
    if((away<min||away>max)&&!spatialNear(v,car,admit)){v.active=false;continue}
    // Only distant, uncommitted side-street approach segments use the
    // staggered clock. Keep signals, conflict edges, buses and the live
    // player neighbourhood at the original 10 Hz.
    const m=v.street,link=m.path;
    const remoteSide=!passenger(v)&&!v.dynamic&&!m.go&&Math.abs(away)>remoteCut&&!spatialNear(v,car,300)&&
      link.hold-m.u>65&&!(link.conflicts||[]).some(e=>Math.abs(e.here-m.u)<65);
    if(v.newborn||decide&&(!remoteSide||(this.decisionSerial+v.id)%3===0))this.side.decide(v,car,p,t);
    if(v.dynamic){this.freeMotion(v,dt,car);this.side.relocate(v)}
    else this.side.move(v,dt);
    continue
   }
   if(v.s< -78||v.s>LENGTH+103||
      (v.s<p.s+min||v.s>p.s+max)&&!spatialNear(v,car,admit)){v.active=false;continue}
   // Far vehicles keep their exact station integration and normal limits,
   // but stagger their expensive route/queue decisions at 3.3 Hz. Restore
   // 10 Hz well before the playable/legacy envelope or any spatial fold.
   const remote=!passenger(v)&&!v.dynamic&&Math.abs(v.s-p.s)>remoteCut&&!spatialNear(v,car,300);
   const decideVehicle=decide&&(!remote||(this.decisionSerial+v.id)%3===0);
   if(decideVehicle||v.newborn)this.decide(v,car,p,t);
   if(v.dynamic){
    this.freeMotion(v,dt,car);
    if(v.type==='trolley')v.wireS=v.s
   }
   else{
    if(v.dwell>0){
     v.dwell=Math.max(0,v.dwell-dt);v.speed=0;v.braking=true;
     v.door=smooth(v.stopTime-v.dwell,.24,1.05)*smooth(v.dwell,.61,1.42);
     v.turn=v.dwell<1.6?-1:0;
     if(!v.dwell){v.served=true;v.stopping=false;v.door=0}
    }else v.speed=Math.max(0,v.speed+v.a*dt);
    v.s+=v.speed*dt*v.dir/v.scale;v.distance+=v.speed*dt;
    if(v.type==='trolley')this.trolley.depart(v);
    if(v.pass)this.changeLane(v);
    if(Math.abs(v.s-p.s)<35||decideVehicle||v.dir<0&&onKirov(v.s)||
       v.tract&&v.dir<0&&Math.abs(v.x-car.x)+Math.abs(v.z-car.z)<48)this.position(v);
    else if(!v.tract&&!remote)v.d=lane(v,v.s)
   }
   if(v.dynamic&&v.door>0)v.door=Math.max(0,v.door-dt*1.6);
   if(Math.abs(v.s-p.s)<16||v.tract&&v.dir<0){
    const distance=Math.hypot(car.x-v.x,car.z-v.z);
    const vol=(1-smooth(distance,1.8,16))*clamp(Math.abs(car.speed-v.speed*v.dir)/33,0,1);
    if(vol>this.pass){this.pass=vol;this.passPan=clamp((v.d-p.d)*.28,-1,1)}
   }
  }
 }
 lead(car,p,time,obeySignals=true){
  const signalGap=obeySignals?redAhead(this.route,p.s,1,4.61,car.speed,time):Infinity;
  const light=Math.min(signalGap,this.side.gate(p.s,1,4.61));
  // At manual handover the driver can be in a different forward lane.
  // Watch the actual swept lane until the normal guidance path is reached.
  const lateral=width(p.s).drive-p.d;
  let gap=Math.min(light,this.tramGap(p.s,p.d,1,4.61)),speed=0;
  for(const v of this.renderCars){
   if(!v.active||v.street||v.dir!==1&&!v.dynamic||v.s<=p.s||v.s>p.s+161)continue;
   const ahead=v.s-p.s;
   const w=width(v.s);
   if(v.dynamic){
    if(Math.abs(v.d-p.d)>2.35+Math.abs(Math.sin(v.h-car.heading))*v.len*.5)continue
   }else if(v.pass){
    const i=clamp(Math.round(lateral/3.5),0,w.n-1);
    if(!occupies(v,i)&&Math.abs(v.d-p.d)>2.3)continue;
   }else if(lateral>1.1){
    const target=w.drive-Math.min(lateral,Math.max(0,w.fw-3.63));
    if(Math.abs(v.d-target)>2.32&&!sharedTaper(p.s,lateral,v.inner))continue
   }else if(Math.abs(v.d-w.drive)>2.26&&(!v.inner||ahead<2.35||!mergeAhead(v.s,1)))continue;
   const room=tightTurns(p.s)&&ahead<22?Math.min(ahead,Math.hypot(car.x-v.x,car.z-v.z)):ahead;
   const ds=room-2.31-v.len*.5-(v.type==='trolley'?1.5:0);
   if(ds<gap){gap=Math.max(0,ds);speed=v.dir>0?v.speed:0}
  }
  // A lead car can already be committed to the junction while we still
  // need to stop. Do not mask the red with its current bumper position.
  if(light<gap+speed*(this.route.winter?2.4:2)&&gap>Math.max(3,car.speed*.85)&&speed>car.speed*.55)
   return {gap:light,speed:0};
  return {gap,speed}
 }
 collide(car,p){
  let hit=0;
  for(const v of this.renderCars){
   if(!v.active)continue;
   if(Math.abs(v.x-car.x)<13&&Math.abs(v.z-car.z)<13&&
      (car._sampled===false||!Number.isFinite(car.height)||Math.abs(v.y-(car.contactBase??car.bodyHeight??car.height))<2.64)&&airborneOverlap(car,v))hit=Math.max(hit,contact(car,v));
   if(!v.dynamic&&!v.street)continue;
   for(const o of this.renderCars){
    if(o===v||!o.active||Math.abs(o.x-v.x)>12||Math.abs(o.z-v.z)>12||
     (o.dynamic||o.street)&&o.id<v.id||Math.abs(v.y-o.y)>2.64)continue;
    if(!o.dynamic)this.position(o);
    contact(v,o)
   }
  }
  for(const tram of this.trams){
   if(!tram.active||Math.abs(tram.s-p.s)>145)continue;
   const w={rail:true,source:tram,x:tram.x,z:tram.z,h:tram.h,
    len:tram.len??tram.length??15,wid:tram.wid??tram.width??2.55,mass:tram.mass||22000,
    vx:Math.sin(tram.h)*tram.speed,vz:-Math.cos(tram.h)*tram.speed,yawRate:0};
   if(Math.abs(tram.s-p.s)<22)hit=Math.max(hit,contact(car,w));
   for(const v of this.renderCars)if(v.active&&Math.abs(v.s-tram.s)<24){
    if(!v.dynamic)this.position(v);
    contact(v,w)
   }
  }
  if(Math.abs(p.s-FUEL)<75&&p.d>4)for(const o of this.station)hit=Math.max(hit,contact(car,o));
  if(!this.route.contacts&&p.d< -3)for(const {stop,boxes} of this.fuelLots)
   if(Math.abs(p.s-stop.s)<78)for(const o of boxes)hit=Math.max(hit,contact(car,o));
  return hit
 }
}

// No artificial corridor around the road. A headless drive has no scenery
// meshes, so retain only the real median divider in this case.
export function boundaries(route,car,p){
 let hit=scenery(route,car);
 if(route.contacts||!baikalRail(p.s))return hit;
 const sn=Math.sin(car.heading),cs=Math.cos(car.heading);
 for(const l of [1.435,-1.435,0]){
  const x=car.x+l*sn,z=car.z-l*cs;
  const q=route.past(x,z,p.s),w=width(q.s);
  if(!baikalRail(q.s)||w.split<=.5)continue;
  const side=p.d>=w.c-.55?1:-1;
  const depth=side>0?w.c+.895-q.d:q.d-w.c+w.split+.895;
  if(depth<=0)continue;
  const nx=q.rx*side,nz=q.rz*side;
  hit=Math.max(hit,car.collide(nx,nz,depth,0,0,.045,x-.88*nx,z-.88*nz))
 }
 return hit
}
