import * as T from 'three';
import {angle,mix,clamp,smooth} from './route.js';
import {TOP,GATE,BOTTOM,STEP,N,WALL,OUT,tread} from './lake-steps.js';
import {nearCastle,onCastleStairs,stairPosition,stairLength,stairPoint,rimStep} from './port-access.js';
import {bench,stand,canRest} from './shore-rest.js';
import {ShoreFlight,seatRoute} from './shore-flight.js';
import {footPoint,footClear,ground,pathTo,via} from './foot-path.js';
import {createWalker} from './vehicle-person.js';
import {footLakeSample,footLakeStep,swimMotion,ICE_TOP} from './foot-water.js';

const $=id=>document.getElementById(id);
const PI=Math.PI,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const V=T.Vector3, damp=(x,y,n,t)=>x+angle(y-x)*(1-Math.exp(-n*t));
// Scoped guided-bench steering. Keep shortest-arc yaw and continuous
// angular velocity when following a new waypoint; the manual code is separate.
function guideTurn(v,target,nav,key,dt,maxRate,maxAccel){
 const err=angle(target-v);
 const wanted=Math.sign(err)*Math.min(maxRate,Math.abs(err)*4.1,Math.sqrt(1.7*maxAccel*Math.abs(err)));
 const a=key+'Accel',goal=clamp((wanted-nav[key])*4.3,-maxAccel,maxAccel);
 nav[a]=mix(nav[a]||0,goal,1-Math.exp(-dt*20));
 nav[key]+=nav[a]*dt;
 return v+nav[key]*dt
}
// Small quadratic fillets on walkable level corners only. The original
// waypoints (especially both stair ends and the last seat contact) stay exact
// wherever the real foot solver cannot validate the curve.
function levelCorner(p){
 if(rimStep(p)||onCastleStairs(p)||p.s>TOP-.9&&p.s<BOTTOM+.9&&p.d>WALL-.35&&p.d<OUT+.35)return false;
 const a=stairPosition(p);
 return !(Math.abs(a.side)<1.9&&a.along> -1&&a.along<stairLength+1)
}
function benchCorners(sim,start,path){
 // The grid search may put a point just 20 cm before a precise stair
 // anchor. Drop that needless zigzag only after checking the whole chord;
 // keep all exact authored stair endpoints and the final foot contact.
 path=path.slice();
 for(let i=0;i<path.length-1;i++){
  const a=path[i-1]||start,q=path[i],c=path[i+1];
  if(!Number.isFinite(q.d)||dist(q,c)>.34||!levelCorner(q)||!levelCorner(c))continue;
  const n=Math.max(1,Math.ceil(dist(a,c)/.067));
  let p=footPoint(sim,a.x,a.z,a.s,a.h??a.y);
  for(let j=1;j<=n&&p;j++)p=footPoint(sim,mix(a.x,c.x,j/n),mix(a.z,c.z,j/n),p.s,p.h);
  if(p){path.splice(i,1);i--}
 }
 const out=[];
 for(let i=0;i<path.length-1;i++){
  const a=path[i-1]||start,q=path[i],c=path[i+1],la=dist(a,q),lb=dist(q,c);
  if(la<.46||lb<.46||![a,q,c].every(levelCorner)){out.push(q);continue}
  const ax=(q.x-a.x)/la,az=(q.z-a.z)/la,bx=(c.x-q.x)/lb,bz=(c.z-q.z)/lb;
  const bend=Math.acos(clamp(ax*bx+az*bz,-1,1));
  if(bend<.22||bend>2.5){out.push(q);continue}
  const radius=Math.min(.57,la*.28,lb*.28),u={x:q.x-ax*radius,z:q.z-az*radius},v={x:q.x+bx*radius,z:q.z+bz*radius};
  const h=q.h??q.y;
  if(!Number.isFinite(h)){out.push(q);continue}
  let p=footPoint(sim,u.x,u.z,q.s??a.s,h),curve=p&&[p];
  const n=Math.max(4,Math.ceil(radius*2/.095));
  for(let j=1;j<=n&&p;j++){
   const t=j/n,r=1-t,x=r*r*u.x+2*r*t*q.x+t*t*v.x,z=r*r*u.z+2*r*t*q.z+t*t*v.z;
   p=footPoint(sim,x,z,p.s,p.h);
   if(p&&Math.abs(p.h-h)<.12)curve.push(p);else p=null
  }
  if(p&&curve.length===n+1&&curve.every(levelCorner))out.push(...curve);else out.push(q)
 }
 out.push(path.at(-1));return out
}
// Look slightly ahead on the actual polyline, not straight through the rail,
// and slow before a sharp corner rather than braking after it is reached.
function guideAhead(p,path,theta){
 let from=p,left=.65;
 for(const q of path){
  const n=dist(q,from);
  if(n>=left){const t=left/n,x=mix(from.x,q.x,t),z=mix(from.z,q.z,t);
   return theta+clamp(angle(Math.atan2(x-p.x,p.z-z)-theta),-.6,.6)}
  left-=n;from=q
 }
 return theta
}
// First-person eye stabilisation; the feet, head input, route and all world
// contacts remain authoritative. Do not lock the camera bob to a short
// spatial sine (at 3.95 m/s that was more than five cycles every second).
// Only bridge the existing external camera mode/shore switches. Keep
// aim and boom offsets in the current yaw frame, so mouse/steering input
// still changes the view directly. Outside a switch the old camera is exact.
function externalSwimBoom(w,cam,p,mode,aim,dt){
 const si=Math.sin(w.yaw),co=Math.cos(w.yaw),clock=w.clock;
 const goal=[(p.x-cam.position.x)*si+(cam.position.z-p.z)*co,cam.position.y-p.h,
  (aim.x-p.x)*si-(aim.z-p.z)*co,aim.y-p.h,cam.fov,cam.near];
 const prior=w.externalSwimBoom;
 if(!prior||clock<prior.clock){w.externalSwimBoom={mode,values:goal,blend:null,clock};return}
 let blend=prior.blend,values=goal;
 if(prior.mode!==mode)blend={delta:prior.values.map((v,i)=>v-goal[i]),age:0};
 if(blend){
  // The critically damped correction starts with zero velocity and
  // vanishes while the unfiltered current input continues to set the goal.
  blend.age+=clamp(Number(dt)||0,0,.1);
  const t=8*blend.age,weight=(1+t)*Math.exp(-t);
  if(weight<.0005)blend=null;
  else{
   values=goal.map((v,i)=>v+blend.delta[i]*weight);
   const arm=Math.max(0,values[0]),x=p.x-arm*si,z=p.z+arm*co;
   const water=footLakeSample(w.sim,p,x,z),r=w.sim.route;
   const bed=water?.bottom??ground(w.sim,x,z,r.past(x,z,p.s),false,p.h);
   // An intermediate boom position must remain above the same native
   // lake bed or dry support used by the two original cameras.
   const clear=water?.depth>.035?.23:.418;
   cam.position.set(x,Math.max(p.h+values[1],Number.isFinite(bed)?bed+clear:-Infinity),z);
   values[0]=arm;values[1]=cam.position.y-p.h;
   cam.lookAt(p.x+si*values[2],p.h+values[3],p.z-co*values[2]);
   cam.fov=values[4];cam.near=values[5];
  }
 }
 w.externalSwimBoom={mode,values,blend,clock}
}
function eyeMotion(w,p,stairs,seat,dt){
 const m=w.headMotion??={phase:0,speed:0,stairs:+stairs,y:w.y,vy:0,last:w.distance};
 const t=clamp(Number.isFinite(dt)?dt:0,0,.1);
 if(t>0){
  const pace=clamp((w.distance-m.last)/t,0,4.2);
  m.last=w.distance;
  m.speed=mix(m.speed,pace,1-Math.exp(-7*t));
  m.stairs=mix(m.stairs,+stairs,1-Math.exp(-8*t));
  const cadence=mix(1.55,2.65,smooth(m.speed,.4,3.8));
  m.phase=(m.phase+2*PI*mix(cadence,1.9,m.stairs)*t)%(4*PI);
  let target=p.h;
  if(stairs&&seat<.01){
   const spur=rimStep(p);
   if(spur){
    const u=clamp(spur.u,0,spur.n);
    const linear=spur.top-spur.rise*(u+.5*smooth(u,0,.75)*(1-smooth(u,spur.n-.75,spur.n)));
    if(Math.abs(linear-p.h)<.24)target=linear
   }else if(onCastleStairs(p)){
    // Follow the continuous rise of each physical flight and landing, not
    // the instantaneous vertical offsets of individual concrete treads.
    // Datum is read from the same existing terrain/contact solver.
    const {along}=stairPosition(p),span=stairLength/6,going=.36,rise=.174,landing=(span-going*15)*.5;
    const flight=Math.min(5,Math.floor(along/span)),u=clamp((along-flight*span-landing)/going,0,15);
    m.stairTop??=stairPoint(w.sim.route,0).h;
    // Centre the visual slope between successive tread levels, with a
    // smooth zero correction on the first and last landing.
    const centre=.5*rise*smooth(u,0,.75)*(1-smooth(u,14.25,15));
    const linear=m.stairTop-(15*flight+u)*rise-centre;
    if(Number.isFinite(linear)&&Math.abs(linear-p.h)<.24)target=linear
   }else{
    const linear=ground(w.sim,p.x,p.z,p,true,p.h);
    if(Number.isFinite(linear)&&Math.abs(linear-p.h)<.32)target=linear
   }
  }
  // Exact critically damped response for a constant frame target. The
  // second-order eye follows ramp/ground with continuous velocity through
  // changing frame times, landings, and the final slowdown.
  if(w.air)target=w.air.y;
  const omega=mix(15,14.4,m.stairs),j=m.y-target,k=m.vy+omega*j,e=Math.exp(-omega*t);
  m.y=target+(j+k*t)*e;m.vy=(m.vy-omega*k*t)*e;
 }
 const moving=smooth(m.speed,.045,.95),run=smooth(m.speed,1.1,3.8),fade=(1-seat)*(1-seat);
 const amplitude=mix(.0058,.0102,run)*mix(1,.25,m.stairs)*moving*fade;
 const bob=amplitude*Math.sin(m.phase);
 const roll=mix(.0011,.00165,run)*mix(1,.25,m.stairs)*moving*fade*Math.sin(m.phase*.5);
 return {y:mix(m.y,w.y,seat),bob,roll}
}

// Manual feet can stand on the small solids that footPoint treats as
// clearance. Keep the existing route, traffic, pier and ladder queries.
function footprintContains(o,x,z){
 const dx=x-o.x,dz=z-o.z;
 if(o.kind==='box'){
  const c=Math.cos(o.h),s=Math.sin(o.h);
  return Math.abs(dx*c+dz*s)<o.wid*.5+.255&&Math.abs(dx*s-dz*c)<o.len*.5+.255
 }
 const r=o.r+.23;
 if(o.kind==='circle')return dx*dx+dz*dz<r*r;
 const a=o.x2-o.x,b=o.z2-o.z,u=clamp((dx*a+dz*b)/(a*a+b*b||1),0,1);
 return (dx-a*u)**2+(dz-b*u)**2<r*r
}
const STEP_DOWN=.22001;
const dryFoot=p=>!p.waterMode||p.waterMode==='land';
function dropClear(sim,x,z,floor,body){
 // Test both ends and the static vertical sweep, including real rails
 // and walls. A tall fall also checks intermediate vehicle heights.
 if(!footClear(sim,x,z,body,true)||!footClear(sim,x,z,floor,true,1.79+Math.max(0,body-floor)))return false;
 for(let y=floor+2;y<body-1;y+=2)if(!footClear(sim,x,z,y,true))return false;
 return true
}
function dropPoint(w,x,z,old=null){
 const {sim,p,air}=w,r=sim.route;
 if(!dryFoot(p)||air&&!air.ledge)return null;
 const body=air?.y??p.h,b=r.past(x,z,p.s),{s,d,bank}=b;
 // Respect the original walk and shore boundaries. A dry ledge is not
 // permission to walk across any water, closed bank or the map boundary.
 if(s<590&&d>bank-1.6||s>64450&&d>bank-.31||r.mapMargin({x,z})<48)return null;
 const lake=footLakeSample(sim,p,x,z);
 if(lake&&(lake.depth>=.035||lake.frozen))return null;
 const floor=old?.h??ground(sim,x,z,b,false,body);
 if(!Number.isFinite(floor)||floor>=p.h-STEP_DOWN||floor>=body||!footClear(sim,x,z,body,true))return null;
 const q=old||footPoint(sim,x,z,s,floor);
 if(q&&Math.abs(q.h-floor)<.02&&dropClear(sim,x,z,q.h,body))return q;
 // While a player's feet are still over the old cap, keep that existing
 // same-level support until the body clears its edge. Never stand on a
 // rail above the current foot or tunnel through the side of a wall.
 if(air)return null;
 let toe=-Infinity;
 r.obstacles?.(x,z,.39,o=>{
  if(o.maxY>=body-.075&&o.maxY<=body+.075&&o.minY<body-.12&&footprintContains(o,x,z))toe=Math.max(toe,o.maxY)
 });
 if(!Number.isFinite(toe)||!dropClear(sim,x,z,toe,Math.max(toe,body)))return null;
 return {x,z,h:toe,s,d,bank,yaw:b.h,support:true}
}
function supportedStep(w,x,z){
 const {sim,p,air}=w,r=sim.route;
 const wet=footLakeStep(sim,p,x,z);
 const canDrop=dryFoot(p)&&(!air||air.ledge);
 if(wet!==undefined){
  if(canDrop&&(!wet||dryFoot(wet)&&wet.h<p.h-STEP_DOWN))return dropPoint(w,x,z,wet);
  return wet
 }
 let q=footPoint(sim,x,z,p.s,p.h);
 if(canDrop&&(!q||q.h<p.h-STEP_DOWN)){
  const lower=dropPoint(w,x,z,q);
  if(lower)return lower;
  if(q)return null
 }
 let top=-Infinity;
 r.obstacles?.(x,z,.39,o=>{
  if(o.maxY>top&&o.maxY>p.h-.32&&o.maxY<=p.h+.66&&o.minY<=p.h+.36&&footprintContains(o,x,z))top=o.maxY
 });
 if(!q){
  // Only retry a rejection for a measured low solid. Never bypass
  // a shore / pier boundary or the vehicle hull.
  if(!Number.isFinite(top)||top>p.h+.35)return null;
  const b=r.past(x,z,p.s),{s,d,bank}=b;
  if(s<590&&d>bank-1.6||s>64450&&d>bank-.31)return null;
  const h=ground(sim,x,z,b,false,p.h);
  if(!Number.isFinite(h)||top<=h||Math.abs(h-p.h)>.317)return null;
  q={x,z,h,s,d,bank,yaw:b.h}
 }
 const floor=q.h;
 if(top>floor+.305)return null;
 if(top>floor+.008){q.h=top;q.support=true}
 // A hop can clear a slightly higher lip only after the feet reach it.
 // Never chain a stack of props into a staircase over a wall.
 if(q.h>p.h+.22001&&(!air||q.h>air.y+.001))return null;
 if(air&&q.h>p.h+.015&&q.h>air.y+.015)return null;
 if((q.support||air)&&!footClear(sim,x,z,q.h,true,1.79+Math.max(0,(air?.y??q.h)-q.h)))return null;
 return q
}

function local(c,dx,dz){
 const s=Math.sin(c.heading),u=Math.cos(c.heading);
 return {x:c.x+dx*u+dz*s,z:c.z+dx*s-dz*u}
}
function smokeTrail(scene){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const g=canvas.getContext('2d'),cloud=g.createRadialGradient(32,32,1,32,32,32);
 cloud.addColorStop(0,'#e5e9f4b0');cloud.addColorStop(.46,'#ccd5de6a');cloud.addColorStop(1,'#a4aabc00');
 g.fillStyle=cloud;g.fillRect(0,0,64,64);
 const map=new T.CanvasTexture(canvas),ps=Array.from({length:42},(_,i)=>{
  const o=new T.Sprite(new T.SpriteMaterial({map,transparent:true,opacity:0,depthWrite:false,rotation:i*2.39}));
  scene.add(o);o.visible=false;return o
 });
 let acc=0,id=0;
 return (rig,dt,lit,puff)=>{
  if(!rig){for(const p of ps)p.visible=false;return}
  acc+=dt;
  if(lit&&acc>.06){
   acc=0;const p=ps[id++%ps.length];p.visible=true;p.age=0;p.thick=puff;
   p.position.copy(puff?rig.mouth:rig.tip);rig.root.localToWorld(p.position);
   p.dir=new V(.034,.12,puff?-.46:-.07).applyQuaternion(rig.root.quaternion)
  }
  for(const [i,p] of ps.entries())if(p.visible){
   p.age+=dt;const t=p.age;
   if(t>2.42){p.visible=false;continue}
   p.position.addScaledVector(p.dir,dt*Math.exp(-t*.8));
   p.position.x+=dt*(.19+.13*Math.sin(t*5+i));p.position.y+=dt*(.12+t*.08);
   p.scale.setScalar((p.thick?.14:.053)+t*(p.thick?.34:.105));
   p.material.opacity=(p.thick?.28:.147)*(1-t/2.42)
  }
 }
}
export class Walk {
 constructor(stage){
  this.finale=new ShoreFlight(this);
  this.stage=stage;this.sim=stage.sim;this.active=false;this.drag=false;this.input={};
  this.ready=false;this.auto=[];this.mode='off';this.clock=0;
  this.side=1;this.external=false;this.closeView=false;this.msgUntil=0
 }
 get canJump(){
  return this.active&&this.mode==='walk'&&!this.finale.active&&!this.seated&&!this.pose&&!this.sitPath&&
   !this.air&&(this.waterMode==='land'||this.onIce)
 }
 jump(){
  if(!this.canJump||document.body.dataset.state!=='walk'||document.hidden)return;
  const p=this.p;
  if(!footClear(this.sim,p.x,p.z,p.h,true,2.15))return;
  this.path=this.benchNav=null;this.seatLook=this.shoot=false;this.finale.cancel();
  this.air={y:p.h,v:2.6}
 }
 fall(dt){
  const a=this.air,p=this.p;
  if(!a)return;
  if(this.wetFoot&&!this.onIce){this.air=null;return}
  const y=a.y+(a.v-4.905*dt)*dt;
  a.v-=9.81*dt;
  if(y<=p.h&&a.v<=0){this.air=null;return}
  if(y>a.y&&!footClear(this.sim,p.x,p.z,p.h,true,1.79+y-p.h))a.v=0;
  else a.y=Math.max(p.h,y)
 }
 get waterMode(){return this.p?.waterMode||'land'}
 get onIce(){return this.active&&this.mode==='walk'&&this.waterMode==='ice'}
 get swimming(){return this.active&&this.mode==='walk'&&this.waterMode==='swim'}
 get wetFoot(){return this.waterMode!=='land'}
 get underwater(){return this.swimming&&this.swimEye<(this.p.waterLevel??0)-.035}
 get atWater(){
  return this.p&&(this.wetFoot||this.p.s>71623&&this.p.s<71671&&this.p.h<.65&&this.p.d>=15.85||
   this.p.s>=71812&&this.p.d>this.p.bank-3.78||this.p.s>64400&&this.p.d>this.p.bank-1.94)
 }
 get atIceDoor(){return this.onIce&&!this.air&&this.door?.waterMode==='ice'&&this.nearCar&&dist(this.p,this.door)<.67}
 get nearCar(){return this.p&&dist(this.p,this.sim.car)<3.72}
 get onSteps(){const {s,d}=this.p;return s>TOP-.46&&s<BOTTOM+.5&&d>WALL&&d<OUT||onCastleStairs(this.p)||!!rimStep(this.p)}
 get first(){return this.finale.active||this.mode!=='film'&&(!this.external||this.mode==='exit'||this.mode==='enter')}
 message(text,seconds=2.3){this.msg=text;this.msgUntil=this.clock+seconds}
 begin(){
  this.finale.stop();
  const {jet,scene,view}=this.stage,{car:c,p}=this.sim;
  let door,side;
  for(const sign of [-1,1]){
   for(const d of [1.73,1.52,1.94,1.29]){
    const v=local(c,d*sign,-.05);
    door=footPoint(this.sim,v.x,v.z,p.s,c.height);
    if(door&&(!Number.isFinite(door.h)||this.sim.route.mapMargin(door)<=48))door=null;
    if(door){side=sign;break}
   }
   if(door)break
  }
  // Keep the ordinary shore/deck door (including the passenger side) first.
  // Only a car already resting on the same solid lake ice may use a frozen door.
  if(!door&&this.sim.route.winter&&this.sim.canExit){
   const from={x:c.x,z:c.z,s:p.s,h:c.height},ice=footLakeSample(this.sim,from);
   if(ice?.frozen&&ice.depth>=.035&&Math.abs(c.height-ice.level)<.15){
    for(const sign of [-1,1]){
     for(const d of [1.73,1.52,1.94,1.29]){
      const v=local(c,d*sign,-.05),q=footLakeStep(this.sim,from,v.x,v.z);
      if(q?.waterMode==='ice'&&this.sim.route.mapMargin(q)>48){door=q;side=sign;break}
     }
     if(door)break
    }
   }
  }
  if(!door)return false;
  this.seated=false;this.sitPath=false;this.pose=0;this.seatWait=0;this.swimEye=null;this.swimVisualEye=null;this.swimVelocity={x:0,y:0,z:0};this.lastDry=door.waterMode==='ice'?null:door;
  this.air=null;
  let jump=$('footJump');
  if(!jump){
   jump=document.createElement('button');jump.id='footJump';jump.type='button';
   jump.textContent='Прыжок';jump.style.cssText='font-size:13px;width:68px';
   $('footMove').append(jump)
  }
  jump.onclick=()=>{jump.blur();this.jump()};
  let restAction=$('footRest');
  if(!restAction){
   restAction=document.createElement('button');
   restAction.id='footRest';restAction.type='button';restAction.className='pill';$('footBar').prepend(restAction)
  }
  restAction.hidden=true;restAction.onclick=()=>{restAction.blur();this.key('KeyH')};
  this.returned=false;this.active=true;this.mode='exit';this.clock=0;this.side=side;this.age=0;this.msgUntil=0;
  this.slot=side>0?1:0;this.door=this.p=door;this.trailHome=[door];this.backIn=false;this.path=null;this.benchNav=null;
  this.yaw=this.body=c.heading+side*1.17;this.pitch=-.15;
  this.turnToLook=false;this.seatLook=false;this.y=door.h;this.distance=0;this.speed=0;this.external=false;this.headMotion=null;
  this.here=false;this.shoot=false;this.stepId=0;this.stepTravel=0;this.puffDue=false;this.benchPoint=null;
  this.mesh??=createWalker();this.trail??=smokeTrail(scene);
  scene.add(this.mesh.root);this.mesh.root.visible=false;
  jet.state.doorTargets[this.slot]=1;
  view.set(true);jet.driver.setSeated(false);
  return true
 }
 leave(){
  this.finale.stop();
  if(!this.active)return;
  const {jet,view}=this.stage;
  if(this.stage.smoke.wetTime!=null)this.stage.smoke.extinguishWater();
  this.air=null;this.active=false;this.mesh.root.visible=false;this.trail(null);
  if($('footRest'))$('footRest').hidden=true;
  this.seated=false;this.sitPath=false;this.pose=0;
  this.mode='off';this.path=null;this.benchNav=null;this.trailHome=null;this.drag=false;this.swimEye=this.swimVisualEye=null;this.swimVelocity={x:0,y:0,z:0};if($('footSmoke'))$('footSmoke').disabled=false;jet.driver.setSeated(true);
  jet.state.doorTargets[this.slot]=0;
  view.set(false);$('walkUi').classList.remove('filming')
 }
 move(dx,dy){
  if(this.mode!=='walk'||this.finale.active)return;
  this.seatLook=false;
  if(!this.external&&Math.abs(dx)>.01)this.turnToLook=true;
  this.yaw+=dx*.0052;this.pitch=clamp(this.pitch-dy*.0043,-1.23,.99);
  this.sitPath=false;this.path=null;this.benchNav=null
 }
 rest(){
  if(this.finale.active||this.wetFoot)return;
  this.finale.cancel();
  if(this.seated){this.seated=false;this.msgUntil=0;return}
  if(this.sitPath){this.sitPath=false;this.path=null;this.benchNav=null;this.speed=0;return}
  if(!canRest(this.p))return;
  const r=this.sim.route,p=r.past(stand.x,stand.z,this.p.s);
  const h=r.surface(stand.x,stand.z,undefined,p.s).height;
  const front=footPoint(this.sim,stand.x,stand.z,p.s,h);
  const approach=front&&seatRoute(this.sim,this.p,front);
  const path=approach||front&&via(this.sim,this.p,front);
  if(!path)return this.message('Подойди к лавочке со стороны воды');
  this.path=approach||[...path,front];this.sitPath=true;this.backIn=false;this.blocked=0;
  this.benchNav=this.finale.eligible?{head:0,body:0}:null;
  if(this.benchNav)this.path=benchCorners(this.sim,this.p,this.path);
  this.finale.arm(this.path);
  this.puffDue=false;this.shoot=false;this.msgUntil=0
 }
 follow(home=false){
  if(this.mode!=='walk'||this.wetFoot)return;
  if(this.sitPath){this.sitPath=false;this.path=null}
  this.seated=false;
  if(home&&dist(this.p,this.door)<.67)return this.enter();
  if(this.path&&this.backIn===home){this.path=null;this.benchNav=null;this.speed=0;return}
  let path=pathTo(this.sim,this.p,this.door,home,this.finale.guided);
  // Local navigation stops at 79 m by design. For longer excursions, follow
  // the actual outbound walk backwards rather than cutting across the terrain.
  const trail=this.trailHome;
  if(home&&!path?.length&&trail?.length&&dist(this.p,trail.at(-1))<1.6){
   path=trail.slice().reverse()
  }
  this.path=path?.length?path:null;this.backIn=home;this.blocked=0;
  this.benchNav=this.path&&!home&&this.finale.guided?{head:0,body:0}:null;
  if(this.benchNav)this.path=benchCorners(this.sim,this.p,this.path);
  if(!this.path)this.message(home?'Подойди ближе к машине':'Пройди к воде вдоль берега')
 }
 enter(){
  this.mode='enter';this.age=0;this.speed=0;this.path=null;this.benchNav=null;this.external=false;this.shoot=false;
  this.stage.jet.state.doorTargets[this.slot]=1;this.startYaw=this.yaw;this.stage.view.set(true);
  this.startPos={...this.p}
 }
 shot(){
  this.mode='film';this.age=0;this.path=null;this.benchNav=null;this.shoot=false;this.speed=0;
  this.filmYaw=this.p.yaw+PI*.5;
  this.filmStart=this.stage.camera.position.clone();
  this.filmRotation=this.stage.camera.quaternion.clone();
  this.filmFov=this.stage.camera.fov;
  $('walkUi').classList.add('filming');this.onLake?.()
 }
 endShot(){
  this.mode='walk';this.shoot=false;this.age=0;this.yaw=this.body=this.filmYaw;this.pitch=-.087;
  $('walkUi').classList.remove('filming')
 }
 key(code){
  if(this.finale.active)return;
  const pack=this.stage.smoke;
  if(this.mode==='film'){
   if(code==='KeyG')pack.action();
   if(['KeyE','Enter','Escape','KeyC','KeyP'].includes(code))this.endShot();
   return
  }
  if(this.mode!=='walk')return;
  if(code==='Space')return this.jump();
  if(this.air&&['KeyH','KeyP','KeyE','Digit5'].includes(code))return;
  if((code==='KeyE'||code==='Digit5')&&this.onIce&&this.door?.waterMode==='ice'){
   if(this.atIceDoor)this.enter();
   return
  }
  if(this.wetFoot&&['KeyH','KeyP','KeyE','Digit5'].includes(code))return
  if(this.swimming&&code==='KeyG'){
   if(this.underwater&&pack.wetAttempt())this.external=false;
   return
  }
  if(code==='KeyH')return this.rest();
  if(this.seated&&(code==='Escape'||code==='KeyP')){this.seated=false;return}
  if(code==='KeyC')return;
  if(code==='KeyE'||code==='Digit5')this.follow(true);
  if(code==='KeyP'&&this.path&&!this.backIn)return this.sitPath?this.rest():this.follow(false);
  if(code==='KeyP')this.atWater?this.shot():this.follow(false);
  if(code==='KeyX'){this.shoot=false;this.puffDue=false;pack.putOut()}
  if(code==='KeyG'){
   const newOne=pack.phase==='idle';
   if(newOne&&!pack.count)return this.message('Пачка пуста');
   const used=pack.action();
   if(used&&newOne){this.puffDue=true;this.external=false;this.message('В пачке осталось '+pack.count)}
   if(this.atWater&&used&&!this.wetFoot&&!this.seated&&!this.sitPath)this.shoot=true
  }
 }
 beginSwim(){
  this.air=null;this.path=null;this.benchNav=null;this.sitPath=false;this.seated=false;this.pose=0;this.shoot=false;this.puffDue=false;
  this.swimEye=(this.p.waterLevel??0)+.17;this.swimVisualEye=this.stage.camera?.position?.y??this.swimEye;
  this.swimBodyTilt=this.swimBodyLift=null;this.swimVelocity={x:0,y:0,z:0};this.stage.smoke.extinguishWater();this.trail(null);
  this.speed=0;this.msgUntil=0;this.headMotion=null;
 }
 swimStep(dt){
  const p=this.p,next=swimMotion(this.sim,p,this.swimEye??p.waterLevel+.17,this.swimVelocity??{x:0,y:0,z:0},dt,this.input,this.yaw,this.pitch);
  this.p=next.p;this.swimEye=next.eye;this.swimVelocity=next.v;this.speed=next.speed;this.distance+=dist(p,this.p);
  const v=next.v;if(Math.hypot(v.x,v.z)>.08)this.body=damp(this.body,Math.atan2(v.x,-v.z),5.2,dt);
  if(!this.swimming){if(!this.wetFoot)this.lastDry=this.p;this.y=(this.swimVisualEye??next.eye)-1.656;
   // The first standing frame otherwise seeds the eye spring after the
   // separate body-height smoothing, producing a visible upward jump.
   // Keep the existing spring continuous from the last safe swim eye.
   this.headMotion=!this.external&&this.waterMode==='wade'&&this.y+1.656>=this.p.h+.23?
    {phase:0,speed:0,stairs:+this.onSteps,y:this.y,vy:0,last:this.distance}:null;
   this.swimEye=this.swimVisualEye=null;this.swimVelocity={x:0,y:0,z:0};this.speed=0;this.msgUntil=0;}
 }
 step(dt){
  if(this.swimming){this.swimStep(dt);return}
  const {steer=0,brake=0,throttle=0,handbrake,run}=this.input;
  // Shift, gamepad and the existing mobile hold action still run.
  const running=run||handbrake;
  let fore=throttle-brake,side=steer,mag=Math.hypot(fore,side);
  if(mag>.08||!this.path&&!this.seatLook&&!this.seated)this.benchNav=null;
  const nav=this.benchNav;
  if(this.seatLook){
   if(mag>.04||this.path||this.seated)this.seatLook=false;
   else{
    const target=Math.atan2(bench.x-this.p.x,this.p.z-bench.z);
    this.yaw=nav?guideTurn(this.yaw,target,nav,"head",dt,1.65,5.2):damp(this.yaw,target,2.4,dt);
    this.pitch=mix(this.pitch,-.22,1-Math.exp(-dt*2.4));
    if(Math.abs(angle(this.yaw-target))<.01&&(!nav||Math.abs(nav.head)<.05))this.seatLook=false
   }
  }
  if(mag>.08){this.path=null;this.sitPath=false;this.seated=false}
  if(this.seated||this.pose>0){
   this.speed=0;
   // Ease the guided gaze into its resting angle during the planted turn.
   // Manual look cancels benchNav and takes over from the current pitch.
   if(this.seated&&nav&&nav.nod<1){
    const t=nav.nod=Math.min(1,nav.nod+dt/.95);
    this.pitch=t===1?-.326:mix(nav.startPitch,-.326,t*t*t*(10+t*(6*t-15)))
   }
   // Turn and recover the last planted foot before lowering the body.
   // The camera is free again once the descent starts.
   if(this.seated&&!this.pose){
    if(nav){
     this.body=guideTurn(this.body,bench.h,nav,'body',dt,2.1,6.8);
     this.yaw=guideTurn(this.yaw,bench.h,nav,'head',dt,1.65,5.2)
    }else{
     this.body+=clamp(angle(bench.h-this.body),-dt*3.1,dt*3.1);
     this.yaw=damp(this.yaw,bench.h,5.2,dt)
    }
    if(Math.abs(angle(bench.h-this.body))>.035||nav&&Math.abs(nav.body)>.12){this.seatWait=0;return}
    this.seatWait=(this.seatWait||0)+dt;
    if(this.seatWait<.63)return;
   }
   this.pose=clamp(this.pose+(this.seated?1:-1)*dt*1.36,0,1);
   this.body=nav?this.body+angle(bench.h-this.body)*(1-Math.exp(-dt*5)):bench.h;
   if(nav)this.yaw=guideTurn(this.yaw,bench.h,nav,'head',dt,1.65,5.2);
   return
  }
  // Use the ordinary sprint/stair speeds for the long guided trip.
  // Distance remaining along the *validated* path, not distance in a
  // straight line through the hill. Stop accumulating beyond 5 metres.
  const p=this.p,s=this.onSteps,guideRun=!!(nav&&this.path&&!this.backIn&&!this.sitPath);
  let sprint=+(!!running);
  if(guideRun){
   const path=this.path;
   let remaining=dist(p,path[0]);
   for(let i=1;i<path.length&&remaining<5.2;i++)remaining+=dist(path[i-1],path[i]);
   remaining+=dist(path.at(-1),bench);
   sprint=Math.max(sprint,smooth(remaining,.85,5))
  }
  const paceWalk=s?.86:this.path?1.87:1.55;
  let speed=mix(paceWalk,s?1.95:3.95,sprint);
  if(this.waterMode==='ice')speed=mix(.98,2.38,sprint);
  else if(this.waterMode==='wade')speed=mix(.72,1.08,sprint);
  if(guideRun&&!s){
   // The long precise stair chord deliberately starts and ends just
   // outside the stairs. Check its actual projected entrance as well
   // as the ordinary waypoints, and slow before touching the first step.
   const here=stairPosition(p),next=stairPosition(this.path[0]);
   if(here.along<0&&here.along> -3.1&&Math.abs(here.side)<2.15&&next.along>here.along)
    speed=Math.min(speed,mix(1.95,speed,smooth(-here.along,.0,2.8)));
   let from=p,near=0;
   for(const node of this.path){
    near+=dist(from,node);from=node;if(near>2.8)break;
    if(rimStep(node)||onCastleStairs(node)||node.s>TOP-.46&&node.s<BOTTOM+.5&&node.d>WALL&&node.d<OUT){
     speed=Math.min(speed,mix(1.95,speed,smooth(near,.25,2.4)));break
    }
   }
  }
  let theta=this.yaw+Math.atan2(side,fore),gap=Infinity;
  if(this.path){
   let q=this.path[0];gap=dist(q,p);
   // No artificial one-frame pause or yaw derivative spike between the
   // tiny validated samples of a rounded corner.
   if(nav)while(gap<.021&&this.path.length>1){
    this.path.shift();q=this.path[0];gap=dist(q,p)
   }
   if(gap<.021){
    this.path.shift();
    if(!this.path.length){
     if(this.sitPath)this.finale.seated(this.path);
     this.path=null;this.speed=0;
     if(this.sitPath){
      this.sitPath=false;this.seated=true;this.seatWait=0;
      if(nav){nav.startPitch=this.pitch;nav.nod=0}
      else this.pitch=-.326;
      this.seatY=this.sim.route.surface(bench.x,bench.z,undefined,p.s).height
     }else if(this.backIn)this.enter();
     else if(this.finale.eligible&&canRest(p)){
      this.seatLook=true;this.msgUntil=0
     }else{this.yaw=p.yaw+PI*.5;this.pitch=-.112;this.message('G  Закурить  ·  P  Панорама Байкала',3.3)}
    }
    return
   }
   theta=Math.atan2(q.x-p.x,p.z-q.z);
   this.yaw=nav?guideTurn(this.yaw,guideAhead(p,this.path,theta),nav,'head',dt,1.65,5.2):damp(this.yaw,theta,7.8,dt);
   // Ease the guided stair pitch target through both landings.
   let aim=s?-.47:-.14;
   if(guideRun)aim=nav.pitchAim=mix(nav.pitchAim??aim,aim,1-Math.exp(-dt*9));
   this.pitch=mix(this.pitch,aim,1-Math.exp(-dt*(nav?3.2:5)));
   mag=1
  }
  // The head still follows the mouse immediately; the planted body brakes
  // and steps round a corner instead of translating sideways for one frame.
  const path=!!this.path;
  if(mag>.04)this.turnToLook=false;
  const target=mag>.04?theta:!this.external&&this.turnToLook&&this.speed<.18?this.yaw:this.body;
  const error=angle(target-this.body),rate=path?3.15:mag>.04?3.55:2.9;
  if(nav&&path)this.body=guideTurn(this.body,target,nav,'body',dt,2.1,6.8);
  else this.body+=clamp(error*(1-Math.exp(-dt*(path?13:15))),-rate*dt,rate*dt);
  const alignment=Math.cos(angle(theta-this.body));
  const corner=mag<=.04?1:path?smooth(alignment,.91,.998):.11+.89*Math.max(0,alignment)**2;
  let pace=speed;
  if(nav&&path){
   const q=this.path[0],next=this.path[1];
   const bend=next?Math.abs(angle(Math.atan2(next.x-q.x,q.z-next.z)-theta)):PI;
   const exit=next?speed*(1-.66*smooth(bend,.25,1.42)):.065;
   pace=Math.min(speed,Math.sqrt(exit*exit+3.8*gap))
  }
  const want=pace*clamp(mag,0,1)*corner;
  const accel=nav&&path?(want>this.speed?5.8:guideRun?7.2:9.5):want>this.speed?(running?8.8:11):19;
  this.speed=mix(this.speed,want,1-Math.exp(-dt*accel));
  // Automatic navigation keeps exact waypoints for stairs, car and bench.
  const heading=path?theta:this.body,delta=Math.min(gap,this.speed*dt*(path?corner:1));
  if(delta<.00012)return;
  const dx=delta*Math.sin(heading),dz=-delta*Math.cos(heading);
  const test=(x,z)=>{
   if(!path)return supportedStep(this,p.x+x,p.z+z);
   return footPoint(this.sim,p.x+x,p.z+z,p.s,p.h,true,true)
  };
  const q=test(dx,dz)||Math.abs(dx)>.0001&&test(dx,0)||Math.abs(dz)>.0001&&test(0,dz);
  if(!q||dist(q,p)<delta*.21){
   if(this.path&&(this.blocked+=dt)>.54){this.path=null;this.sitPath=false;this.message('Обойди препятствие и продолжи путь')}
   this.speed*=.49;return
  }
  this.blocked=0;this.distance+=dist(q,p);
  if(!path&&!this.air&&dryFoot(p)&&dryFoot(q)&&q.h<p.h-STEP_DOWN)
   this.air={y:p.h,v:0,ledge:true};
  this.p=q;
  if(this.swimming){this.beginSwim();return}
  if(!this.wetFoot)this.lastDry=q;
  if(p.waterMode!==q.waterMode&&(this.waterMode==='ice'||this.waterMode==='wade')){this.shoot=false;this.puffDue=false;this.msgUntil=0;}
  const trail=this.trailHome;
  if(trail){
   const n=trail.length,last=trail[n-1];
   // Pop a retraced segment (also when the player manually changes their
   // mind during an automatic return). Retain the door and bound memory.
   if(n>1&&dist(q,trail[n-2])<.52)trail.pop();
   else if(dist(q,last)>=.80&&dist(q,last)<1.6&&n<8192)trail.push(q)
  }
  if(this.air){this.stepId=Math.floor(this.distance/(s?.34:.741));return}
  if(this.onIce||this.waterMode==='wade'){
   if(p.waterMode!==this.waterMode)this.stepTravel=0;
   this.stepTravel=(this.stepTravel||0)+dist(q,p);
   if(this.stepTravel>=(this.onIce?.60:.52)){this.stepTravel=0;this.stepId++;this.sound?.(this.onIce?'ice':'gravel')}
  }else{
   const step=Math.floor(this.distance/(s?.34:.741));
   if(step!==this.stepId){this.stepId=step;this.sound?.(s?'stone':this.atWater?'gravel':'pave')}
  }
 }
 transition(cam){
  const entering=this.mode==='enter',c=this.sim.car,jet=this.stage.jet,a=this.age;
  const u=entering?2.36-a:a;
  const reach=smooth(u,.595,1.718),stand=smooth(u,1.26,2);
  const seat=jet.body.localToWorld(jet.eye.clone());
  const step=this.door,k=entering?smooth(a,0,.68):1;
  const dip=Math.sin(reach*PI);
  const target=entering?this.startPos:step;
  cam.position.set(mix(seat.x,mix(target.x,step.x,k),reach)+.112*dip*Math.sin(c.heading),
   mix(seat.y,step.h+1.655,stand)-.181*dip,
   mix(seat.z,mix(target.z,step.z,k),reach)-.112*dip*Math.cos(c.heading));
  const yaw=c.heading+this.side*(1.145*smooth(u,.06,.858)+.42*dip);
  cam.rotation.set(-.159-.284*dip,-(entering?damp(this.startYaw,yaw,5.55,a):yaw),-this.side*.079*dip,'YXZ');
  cam.fov=71-5*stand;cam.near=.016;
  // While the eye is still at the seat, carry the cabin's actual
  // body pitch/roll and neutral driver lens into the existing turn.
  // Decay only that correction before the eye begins to leave the cabin.
  const seatMatch=1-smooth(u,0,.595);
  if(seatMatch>0){
   const standingNeutral=new T.Quaternion().setFromEuler(new T.Euler(-.159,-c.heading,0,'YXZ'));
   const cabin=jet.body.getWorldQuaternion(new T.Quaternion());
   cabin.multiply(new T.Quaternion().setFromAxisAngle(new V(1,0,0),-.152));
   if(cam.aspect<.9)cabin.multiply(new T.Quaternion().setFromAxisAngle(new V(0,1,0),-.138));
   const correction=cabin.multiply(standingNeutral.invert());
   cam.quaternion.premultiply(new T.Quaternion().slerp(correction,seatMatch));
   const cabinFov=cam.aspect<.9?82:cam.aspect>1.55?68.5:72.5;
   cam.fov+=(cabinFov-71)*seatMatch;
  }
  if(entering){
   if(a>1.17)jet.setCockpit(true);
   if(a>1.57)jet.state.doorTargets[this.slot]=0;
   if(a>2.42)this.returned=true
  }else{
   if(a>1.37)jet.setCockpit(false);
   if(a>1.7)jet.state.doorTargets[this.slot]=0;
   if(a>2.38){this.mode='walk';this.age=0;if(!this.wetFoot)this.message(this.atWater||nearCastle(this.door,this.p)||this.p.s>71606&&this.p.s<71693||this.p.s>=71812&&this.p.s<72115?'Мышью можно оглядеться · P  К воде':'Мышью можно оглядеться · E  К машине',2.9)}
  }
 }
 swimCamera(dt,cam){
  const p=this.p,rig=this.mesh,eye=this.swimEye,level=p.waterLevel??0;
  let vis=this.swimVisualEye??eye;vis=mix(vis,eye,1-Math.exp(-dt*12));this.swimVisualEye=vis;
  const bob=.017*Math.sin(this.clock*4.4)*smooth(this.speed,.04,.74),si=Math.sin(this.yaw),co=Math.cos(this.yaw);
  const was=rig.root.visible;rig.root.visible=this.external;
  if(this.external){
   // Follow the pitch used by swimMotion. Keep the swimmer framed and
   // shorten the vertical travel near the surface to avoid crossing it
   // every time the player looks up from a surface stroke.
   const tilt=Math.sin(this.pitch),deep=smooth(level-vis,0,.98);
   const lift=mix(.54,.17,smooth(level-vis,0,.38))-tilt*mix(.34,1.52,deep);
   const arm=2.3;cam.position.set(p.x-arm*si,vis+lift,p.z+arm*co);
   const water=footLakeSample(this.sim,p,cam.position.x,cam.position.z);
   if(water?.depth>.3)cam.position.y=Math.max(cam.position.y,water.bottom+.23);else cam.position.set(p.x-.24*si,vis+.15,p.z+.24*co);
   // When the bed limits the boom, the forward target can still rise.
   const aim=new V(p.x+si*.72,vis-.16+tilt*.46,p.z-co*.72);
   cam.lookAt(aim);cam.fov=61;cam.near=.04;
   externalSwimBoom(this,cam,p,water?.depth>.3?'swim-far':'swim-near',aim,dt);
   const yaw=this.body;rig.root.position.set(p.x-1.30*Math.sin(yaw),eye-.22,p.z+1.30*Math.cos(yaw));
   rig.root.rotation.set(-1.36,-yaw,0,'YXZ');
   rig.update(dt,0,0,{swim:true,swimSpeed:this.speed,ground:()=>0,rebase:!was});
   // The swimmer's animated legs trail behind the physical eye. On the
   // sloping lake bed they can otherwise pass through the actual shingle.
   // Pivot the visual rig about its forward anchor *after* IK; the physical
   // swimmer, camera, gait state and surface/shore transitions stay intact.
   const base=1.36,anchor=1.33,sinBase=Math.sin(base),cosBase=Math.cos(base);
   const fy=eye-.22+anchor*cosBase,sy=Math.sin(yaw),cy=Math.cos(yaw),route=this.sim.route;
   let goal=cosBase,armLift=0;
   if(route.contacts?.earth){
    const bed=(x,z)=>{
     const tile=this.stage.world?.cells?.get(Math.floor(x/160)+':'+Math.floor(z/160));
     return tile?route.contacts.earth(x,z,p):footLakeSample(this.sim,p,x,z)?.bottom
    };
    // Native 4 m terrain triangles; only this external pose needs the
    // small clearance envelope, not each of the animated mesh vertices.
    for(const [along,side,margin] of [[.06,.24,.27],[.42,.30,.28],[.78,.34,.30],[1.08,.38,.32]]){
     const forward=along*sinBase-1.30;
     for(const lateral of [-side,0,side]){
      const x=p.x+forward*sy+lateral*cy,z=p.z-forward*cy+lateral*sy;
      const floor=bed(x,z);
      if(Number.isFinite(floor))goal=Math.min(goal,(fy-floor-margin)/(anchor-along))
     }
    }
    // The near-eye swimming stroke has a wider envelope than the legs.
    // Keep an extra small visual-only rise when the side of the bed is
    // within arm reach; the camera and physical eye do not move.
    for(const forward of [.12,.36])for(const lateral of [-.52,.52]){
     const floor=bed(p.x+forward*sy+lateral*cy,p.z-forward*cy+lateral*sy);
     if(Number.isFinite(floor))armLift=Math.max(armLift,floor+.45-eye)
    }
   }
   const target=Math.acos(clamp(goal,Math.cos(1.94),cosBase));
   const prior=was&&Number.isFinite(this.swimBodyTilt)?this.swimBodyTilt:target;
   const poseTilt=this.swimBodyTilt=Math.max(target,mix(prior,target,1-Math.exp(-dt*8)));
   if(poseTilt>base+1e-6){
    // Preserve the same local forward anchor exactly, so the head does not
    // detach from the swimmer when the trailing feet rise over the bed.
    const dx=anchor*(sinBase-Math.sin(poseTilt));
    rig.root.position.x+=dx*sy;rig.root.position.z-=dx*cy;
    rig.root.position.y+=anchor*(cosBase-Math.cos(poseTilt));rig.root.rotation.x=-poseTilt
   }
   // As the existing wade threshold approaches, remove only the small
   // arm correction continuously; the next standing pose adds no offset.
   const shoreFade=smooth(Number.isFinite(p.bottom)?level-p.bottom:1,.64,.98),liftCap=.09*shoreFade;
   const liftTarget=clamp(armLift,0,.09)*shoreFade,priorLift=was&&Number.isFinite(this.swimBodyLift)?this.swimBodyLift:liftTarget;
   const bodyLift=this.swimBodyLift=Math.min(liftCap,Math.max(liftTarget,mix(priorLift,liftTarget,1-Math.exp(-dt*8))));
   rig.root.position.y+=bodyLift
  }else{
   this.externalSwimBoom=null;
   cam.position.set(p.x,vis+bob,p.z);cam.rotation.set(this.pitch,-this.yaw,.006*Math.sin(this.clock*3.1)*smooth(this.speed,.05,1),'YXZ');cam.fov=cam.aspect<1?78:66;cam.near=.016;
  }
  this.trail(null);
 }
 camera(dt,cam,showSeat=false){
  if(this.swimming){this.swimCamera(dt,cam);return}
  const seat=smooth(this.pose||0,0,1),from=this.p,s=this.onSteps;
  const p=seat?{...from,x:mix(from.x,bench.x,seat),z:mix(from.z,bench.z,seat),h:mix(from.h,this.seatY,seat)}:from;
  this.y=mix(this.y,this.air?.y??p.h,1-Math.exp(-dt*(s?10:17)));
  const motion=this.mode==='walk'?eyeMotion(this,p,s,seat,dt):{y:this.y,bob:0,roll:0};
  const head=new V(p.x,motion.y+1.656-.406*seat+motion.bob+.004*Math.sin(this.clock*2.7),p.z);
  const film=this.mode==='film',rig=this.mesh;
  if(film){
   this.externalSwimBoom=null;
   const u=smooth(this.age,0,1.4),t=smooth(this.age,.38,10.8);
   const roll=t*1.07,az=this.filmYaw-.09-roll;
   const arm=.033+u*1.73+t*18.57;
   // Rise above the sea wall before tracking back over the Jetta.
   const rise=.64*u+12.84*(1-(1-t)**3);
   cam.position.copy(head).add(new V(-Math.sin(az)*arm,rise,Math.cos(az)*arm));
   const target=head.clone().add(new V(Math.sin(az)*t*7.9,-.36+1.6*t, -Math.cos(az)*t*7.9));
   cam.lookAt(target);
   const blend=smooth(this.age,0,1.17);
   cam.position.lerp(this.filmStart,1-blend);
   cam.quaternion.slerp(this.filmRotation,1-blend);
   cam.fov=mix(this.filmFov,53.8,u)+t*3.1;cam.near=.019+u*.16+t*.92;
   this.body=damp(this.body,this.filmYaw,2.77,dt)
  }else if(this.external){
   const angle=this.yaw,arm=3.12;
   const aim=new V(p.x,this.y+1.235-.34*seat,p.z);
   cam.position.set(p.x-arm*Math.sin(angle)*Math.cos(this.pitch),this.y+1.827-.19*seat-arm*Math.sin(this.pitch),p.z+arm*Math.cos(angle)*Math.cos(this.pitch));
   const q=this.sim.route.past(cam.position.x,cam.position.z,p.s);
   cam.position.y=Math.max(cam.position.y,ground(this.sim,cam.position.x,cam.position.z,q,false,p.h)+.418);
   cam.lookAt(aim);cam.fov=54;cam.near=.077;
   if(this.mode==='walk'&&seat<.01)externalSwimBoom(this,cam,p,'foot',aim,dt);else this.externalSwimBoom=null
  }else{
   this.externalSwimBoom=null;
   cam.position.copy(head);
   cam.rotation.set(this.pitch,-this.yaw,motion.roll,'YXZ');
   cam.fov=cam.aspect<1?78:66;cam.near=.016
  }
  const wasVisible=rig.root.visible;
  rig.root.visible=film?this.age>.523:showSeat||this.external;
  if(rig.root.visible){
   const r=this.sim.route,pack=this.stage.smoke;
   const lit=['puff','smoke','exhale'].includes(pack.phase),drag=pack.phase==='puff'||film&&this.age<1.6;
   const hop=this.air?clamp((this.air.y-p.h)/.34,0,1):0;
   rig.root.position.set(p.x,this.air?.y??p.h,p.z);rig.root.rotation.set(0,-this.body,0,'YXZ');
   // Both stairs use the actual tread frame rather than the road yaw.
   // The castle has six flights of fifteen treads separated by landings.
   let stairs=null;
   const spur=s&&rimStep(p);
   if(spur){
    const align=Math.cos(spur.h-this.body),dir=Math.sign(align);
    if(Math.abs(align)>.94)stairs={u:dir>0?spur.u:spur.n-spur.u,tread:spur.step,rise:dir*spur.rise,count:spur.n}
   }else if(s&&onCastleStairs(p)){
    const align=Math.cos(bench.h-this.body),dir=Math.sign(align),along=stairPosition(p).along;
    if(Math.abs(align)>.94){
     const span=stairLength/6,going=.36,rise=.174,landing=(span-going*15)*.5;
     const flight=clamp(Math.floor(along/span),0,5),u=(along-flight*span-landing)/going;
     stairs={u:dir>0?u:15-u,tread:going,rise:dir*rise,count:15}
    }
   }else if(s&&p.s<BOTTOM+.5){
    const align=Math.cos(p.yaw-this.body),dir=Math.sign(align);
    if(Math.abs(align)>.94)stairs={u:dir>0?(p.s-TOP)/STEP:(BOTTOM-p.s)/STEP,tread:STEP,rise:dir*tread(r),count:N}
   }
   const earth=(x,z)=>{
    const v=local({x:p.x,z:p.z,heading:this.body},x,-z),q=r.past(v.x,v.z,p.s);
    const ice=this.onIce&&footLakeSample(this.sim,p,v.x,v.z);
    const h=ice?.frozen&&ice.depth>.035?ice.level+ICE_TOP:ground(this.sim,v.x,v.z,q,false,p.h);
    return clamp(h-p.h,-.34,.34)
   };
   const dx=bench.x-from.x,dz=bench.z-from.z,co=Math.cos(this.body),si=Math.sin(this.body);
   // Destination-lateral displacement relative to the standing feet.
   const seatSpan=seat?{x:co*dx+si*dz,z:-si*dx+co*dz}:null;
   rig.update(dt,this.speed,lit?drag?1:.265:0,{hop,stairs:hop?null:stairs,steppedGround:s&&!hop,ground:hop||p.support?null:earth,remaining:pack.remaining,seat,seatSpan,rebase:!wasVisible});
   this.trail(rig,dt,lit,pack.phase==='exhale'&&pack.elapsed<1.83||film&&this.age>1.57&&this.age<2.77)
  }else this.trail(null)
 }
 update(dt,cam){
  if(this.finale.active){this.finale.frame(dt,cam);return}
  this.age+=dt;this.clock+=dt;
  const pack=this.stage.smoke;
  // Season changes are applied in the pause menu. Reconcile only the
  // pedestrian's medium, never the car or the trip/bench state.
  if(this.mode==='walk'&&this.wetFoot){
   const q=footLakeSample(this.sim,this.p);
   if(this.sim.route.winter&&(!q||!q.frozen)){
    const dry=this.lastDry||this.door;
    const icyHome=dry.waterMode==='ice'&&footLakeSample(this.sim,dry)?.frozen;
    this.p={...dry,waterMode:icyHome?'ice':'land'};this.y=dry.h;this.headMotion=null;this.speed=0;
    this.swimEye=this.swimVisualEye=null;if(icyHome)this.msgUntil=0;else this.message('Открытая вода зимой · вернулись на берег');
   }else if(this.sim.route.winter&&this.waterMode!=='ice'&&q?.frozen){
    this.p={...this.p,h:q.level+ICE_TOP,waterMode:'ice',waterLevel:q.level};this.y=this.p.h;this.headMotion=null;this.speed=0;
    this.swimEye=this.swimVisualEye=null;
   }else if(!this.sim.route.winter&&this.waterMode==='ice'&&q&&q.depth>=.76){
    this.p={...this.p,h:Math.max(q.bottom+.08,q.level-1.26),waterMode:'swim',waterLevel:q.level};this.beginSwim();
   }else if(!this.sim.route.winter&&this.waterMode==='ice'&&q){
    this.p={...this.p,h:q.bottom,waterMode:q.depth<.035?'land':'wade'};this.headMotion=null;this.y=q.bottom;
   }
  }
  if(this.mode==='film'&&this.age>2.42&&this.age<4.2&&pack.canPuff)pack.action();
  if(this.mode==='walk'){
   const n=Math.max(1,Math.ceil(dt*60));for(let i=0;i<n&&this.mode==='walk';i++){this.step(dt/n);if(this.air)this.fall(dt/n)}
   if(!this.underwater&&pack.wetTime!=null)pack.extinguishWater();
   if(this.swimming){if(pack.phase!=='idle')pack.extinguishWater();this.shoot=this.puffDue=false}
   else if(this.puffDue&&pack.canPuff){pack.action();this.puffDue=false}
   if(this.shoot&&!this.atWater)this.shoot=false;
   if(!this.air&&this.shoot&&pack.phase==='puff'&&pack.elapsed>.299)this.shot()
  }
  if(this.mode==='enter'||this.mode==='exit')this.transition(cam);
  else this.camera(dt,cam);
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
  this.ui(pack)
  this.finale.settle(cam)
 }
 ui(pack){
  const film=this.mode==='film',free=this.mode==='walk',phone=document.documentElement.hasAttribute('data-mobile'),touch=document.body.classList.contains('touch')||phone;
  const set=(id,txt)=>{
   if(phone){
    txt=txt.replace(/^[GPEH] · /,'');
    if(/^WASD · Перейти/.test(txt))txt='Левый стик · Ручное управление';
    else if(/^(WASD|Мышью)/.test(txt))txt='Левый стик — ходьба · Правый — обзор'
   }else if(document.body.classList.contains('touch'))txt=txt.replace(/^[GPEH] · /,'').replace(/^(WASD|Мышью).*/,'Веди пальцем для обзора');
   if($(id).textContent!==txt)$(id).textContent=txt};
  const destination=!this.wetFoot&&this.finale.guided&&!(this.path&&this.backIn);
  $('walkUi').dataset.footWater=this.waterMode;
  const benchReady=free&&destination&&!this.seated&&!this.sitPath&&canRest(this.p),marker=$('benchMarker');
  $('walkUi').dataset.benchReady=String(!!benchReady);
  // Project one real world-space bench marker, no additional renderer or world geometry.
  let markVisible=false;
  if(free&&destination&&!this.seated){
   this.benchPoint??=new V(bench.x,this.sim.route.surface(bench.x,bench.z,undefined,this.p.s).height+1.54,bench.z);
   this.benchProjection??=new V();
   const q=this.benchProjection.copy(this.benchPoint).project(this.stage.camera);
   markVisible=Number.isFinite(q.x+q.y+q.z)&&q.z>=-1&&q.z<=1&&Math.abs(q.x)<.94&&Math.abs(q.y)<.9;
   if(markVisible){marker.style.left=((q.x+1)*50).toFixed(2)+'%';marker.style.top=((1-q.y)*50).toFixed(2)+'%'}
  }
  marker.hidden=!markVisible;
  // The driving HUD is hidden on foot. Keep actionable messages and the
  // exact requested Baikal litter observation; no routine water instructions.
  const litter=this.swimming&&this.stage.dive?.nearTyre;
  if(!litter)this.sawLitter=false;
  if(litter&&!this.sawLitter&&!(this.msgUntil>this.clock)){
   this.sawLitter=true;
   if(this.litterClock===undefined||this.clock<this.litterClock||this.clock-this.litterClock>25){
    this.litterClock=this.clock;
    this.message('Увы, мы засрали Байкал',3.5)
   }
  }
  const text=film?'Байкал':this.mode==='enter'?'Возвращаемся в салон':!free?'Выходим из машины':
   this.seated?'У костра  ·  Байкал':this.sitPath?'К лавочке':this.msgUntil>this.clock&&(!destination||!this.msg.startsWith('Мышью'))?this.msg:
   destination?(canRest(this.p)?'Лавочка у костра':'Спуститесь к лавочке'):this.path?'WASD · Перейти на ручное управление':
   this.atWater?'Листвянка  ·  На берегу Байкала':this.onSteps?'Спуск к воде':'WASD  Ходьба  ·  Shift  Бег';
  const rawTitle=this.wetFoot?(this.msgUntil>this.clock?this.msg:''):text;
  // Mobile sticks already speak for themselves. Keep the guided manual
  // takeover notice and every contextual message; suppress only the
  // generic hint that would otherwise normalize to the stick description.
  const title=phone&&/^(WASD|Мышью)/.test(rawTitle)&&!/^WASD · Перейти/.test(rawTitle)?'':rawTitle;
  set('footTitle',title);$('footTitle').hidden=!title;
  $('footRest').hidden=!free||this.wetFoot||!(this.seated||this.sitPath||canRest(this.p));
  set('footRest',this.seated?'H · Встать':this.sitPath?'H · Остановиться':benchReady?'H · Сесть на лавку':'H · Сесть у костра');
  $('footBar').hidden=!free&&!film;
  set('footBack',film?'К прогулке':this.path&&this.backIn?'Остановиться':dist(this.p,this.door)<.67?'E · Сесть в машину':'E · К машине');
  set('footGo',this.path&&!this.backIn?'Остановиться':this.atWater?'P · Панорама':destination&&!canRest(this.p)?'P · К лавочке':'P · К воде');
  set('footSmoke',pack.phase==='idle'?(pack.reservedOnly?'G · Последняя сигарета':'G · Закурить ('+pack.count+')'):'G · Затяжка');
  $('footSmoke').disabled=this.swimming&&(!this.underwater||pack.count<=0||pack.reservedOnly);
  $('footSmoke').hidden=this.swimming&&!touch;
  $('footOut').hidden=this.swimming||pack.phase==='idle';
  $('footGo').hidden=film||this.seated||!(destination||this.atWater||nearCastle(this.door,this.p)||this.p.s>71606&&this.p.s<71693||this.p.s>=71812&&this.p.s<72115);
  $('footBack').hidden=this.wetFoot&&!this.atIceDoor;
  if(this.wetFoot)$('footGo').hidden=true;
  $('footDrive').hidden=!free;
  $('footMove').hidden=!free||this.seated;
  const jump=$('footJump');
  if(jump){jump.hidden=!free||this.wetFoot&&!this.onIce||this.sitPath;jump.disabled=!this.canJump}
 }
}
