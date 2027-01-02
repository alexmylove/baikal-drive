import {createFlightTraffic} from './flight-traffic.js';
import {createGull} from './gull-model.js';
import {clamp,mix,smooth,LENGTH} from './route.js';
import {createFlightCourse} from './flight-course.js';
import {makeLongFlightScenery} from './flight-scenery.js';
import {bench,stand,canRest} from './shore-rest.js';
import {makeFlightRelief} from './flight-relief.js';
import {footPoint} from './foot-path.js';

const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const point=(x,z)=>({x:bench.x+x*bench.rx+z*bench.fx,z:bench.z+x*bench.rz+z*bench.fz});
const ease=(t,a,b)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*u*(10+u*(6*u-15))};
export const duration=39,loopPeriod=46;
const join=14,omega=2*Math.PI/loopPeriod,Rx=50,Rz=72,Cz=78;

// Follow a rate-limited target with an exponential response. Integrate the
// ramp and any remaining time at rest exactly, even on a short final step.
function neckAxis(degrees,speed){
 const limit=degrees*Math.PI/180,tau=.085;
 let goal=0,ramp=0,value=0;
 return {
  move(d){goal=clamp(goal+d,-limit,limit)},
  forecast(dt){
   const v=Math.sign(goal-ramp)*speed,run=Math.min(dt,Math.abs(goal-ramp)/speed);
   const now=ramp+v*(run-tau)+(value-ramp+v*tau)*Math.exp(-run/tau);
   const next=run<dt?goal:ramp+v*run;
   return clamp(next+(now-next)*Math.exp((run-dt)/tau),-limit,limit)
  },
  step(dt){
   const v=Math.sign(goal-ramp)*speed,run=Math.min(dt,Math.abs(goal-ramp)/speed);
   value=ramp+v*(run-tau)+(value-ramp+v*tau)*Math.exp(-run/tau);
   ramp=run<dt?goal:ramp+v*run;
   value=ramp+(value-ramp)*Math.exp((run-dt)/tau);
   return clamp(value,-limit,limit)
  }
 }
}

// The A* mesh has a 46 cm pitch. A diagonal across its last two nodes can
// graze the corner of the seat. Approach the open strip between bench and fire
// from either flank, validating the *whole* chord with live foot contacts.
export function seatRoute(sim,from,front){
 const x=from.x-bench.x,z=from.z-bench.z;
 const side=Math.sign(x*bench.rx+z*bench.rz)||1;
 const along=x*bench.fx+z*bench.fz;
 const candidates=[[front]];
 for(const sign of [side,-side]){
  const corner=point(1.58*sign,1.08);
  candidates.push([corner,front],[point(1.58*sign,along<0?-.95:3.54),corner,front])
 }
 for(const nodes of candidates){
  let p=from;
  for(const node of nodes){
   const start=p,n=Math.max(1,Math.ceil(gap(p,node)/.05));
   for(let i=1;i<=n&&p;i++)p=footPoint(sim,mix(start.x,node.x,i/n),mix(start.z,node.z,i/n),p.s,p.h);
   if(!p)break
  }
  if(p)return nodes
 }
 return null
}

// Stay inside the normal streamed footprint. The 3×3 centre tiles contain
// the entire arc and the near shore. The existing queue remains the only
// producer, with its normal one-job and asynchronous sector budgets.
export function shoreReady(world,prioritize=false){
 const cx=Math.floor(bench.x/160),cz=Math.floor(bench.z/160);
 const near=(x,z)=>Math.abs(x-cx)<=1&&Math.abs(z-cz)<=1;
 if(prioritize&&world.pending?.length){
  const rank=j=>j.sector?1:near(Math.floor(j.x/160),Math.floor(j.z/160))?0:2;
  world.pending.sort((a,b)=>rank(a)-rank(b))
 }
 if(!world.segments.has(286))return false;
 for(let x=cx-1;x<=cx+1;x++)for(let z=cz-1;z<=cz+1;z++)if(!world.cells.has(x+':'+z))return false;
 return true
}

// Smooth entry into a bounded, periodic coastal loop. Match position,
// velocity and acceleration at the join; the world streaming anchor stays
// at the bench. No end stop or look-at-player zoom: the lens follows the gull.
export function arc(t,eye){
 const phi=omega*((Math.max(0,t-join))%loopPeriod);
 let x,z,dx,dz;
 if(t<join){
  const u=clamp(t/join,0,1),v=Rz*omega*join,X=.5*Rx*omega*omega*join*join;
  const a=10*Cz-4*v,b=-15*Cz+7*v,c=6*Cz-3*v;
  x=X*u**3*(1-u)**2;z=u**3*(a+u*(b+u*c));
  dx=X*u*u*(3-8*u+5*u*u);dz=u*u*(3*a+u*(4*b+u*5*c))
 }else{
  x=Rx*(1-Math.cos(phi));z=Cz+Rz*Math.sin(phi);
  dx=Rx*Math.sin(phi);dz=Rz*Math.cos(phi)
 }
 const p=point(x,z),climb=ease(t,0,22);
 const y=t<22?mix(eye,101,climb):78+23*Math.cos(omega*((t-22)%loopPeriod));
 const turn=Math.atan2(dx,dz)*ease(t,0,5),bank=ease(t,8,join+4);
 return {...p,y,yaw:bench.h+turn,
  pitch:.205-.29*ease(t,0,11)-.18*ease(t,9,23)+.045*Math.sin(phi)*bank,
  roll:-.11*bank+.017*Math.sin(t*.57)*bank,
  lens:ease(t,0,9),haze:smooth(t,0,12)}
}

const packKeys=['count','phase','elapsed','age','remaining','shed','fall','hitAge','hitSide','jolt','cinematicHold','cinematicHidden','cinematicSlow','lucky','luckyInHand','drawSlot','blockedLuckyAt'];
// Nominal slow breath from VehicleSmoke. Re-anchor on each real puff.
const inhale=3,exhale=4.2,rest=.65,launch=.07,finalInhale=inhale*2;
// Softer launch, same surveyed course and exact C2 return before the long
// flight. The film and credit clocks remain wall/game seconds, not warped.
const openingClock=t=>t-.88*(1-Math.exp(-t/1.7))*(1-ease(t,4,18));
const cycle=inhale+exhale+rest;
const phaseLeft={pack:2.81+1.9,light:1.9,puff:inhale+exhale,exhale,smoke:0};
const turn=(a,b)=>Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)));
export class ShoreFlight {
 constructor(walk){this.walk=walk;this.active=false;this.paused=false;this.haze=0}
 get eligible(){
  const {sim,active,mode}=this.walk;
  return active&&mode==='walk'&&sim.completed&&sim.arrived&&sim.parking
 }
 get guided(){return this.eligible&&gap(this.walk.p,bench)<85}
 // This token belongs to one successful H / touch route only. Neither sit
 // pose nor a loaded completed save can mint a token on its own.
 arm(path){
  this.ticket=this.eligible?path:null;
  if(!this.ticket)return;
  const w=this.walk,pack=w.stage.smoke;
  let seat=.63+1/1.36,p=w.p,heading=w.body;
  for(const q of path){
   const distance=gap(p,q);
   if(distance>.021){
    const next=Math.atan2(q.x-p.x,p.z-q.z);
    seat+=distance/1.87+turn(heading,next)/2.1+.36;
    heading=next
   }
   p=q
  }
  // Only for the initial muted seek. Walk speed, turn and seat duration
  // can vary. The actual settle and smoke events take over below.
  const face=turn(heading,bench.h);
  seat+=face/2.1+Math.min(1.15,face*3);
  const lit=pack.phase in phaseLeft&&pack.remaining>seat/124;
  const lead=lit?2.6:1.25+phaseLeft.pack+rest;
  this.estimate=w.clock+seat+(lit||pack.count?lead+2*cycle:1.25+1.3)+(lit||pack.count?finalInhale:inhale)+launch+this.entryHint()
 }
 seated(path){this.pending=!!path&&path===this.ticket;this.ticket=null}
 cancel(){this.pending=false;this.ticket=null}
 entryHint(){
  const v=this.frameWindow?.();
  // Before the bench is committed, only a muted initial cue may use this
  // rough estimate. The real open viewport and camera take over at settle.
  return clamp(5.1+15*((v?.matte/(v?.height||1)||.116)-.116),3.7,7.4)
 }
 frameBounds(age,viewport){
  const v=viewport??this.frameWindow?.()??{width:1280,height:720,matte:83.52};
  const t=clamp(age/15,0,1);return {...v,matte:v.matte*t*t*(3-2*t)}
 }
 predictEntry(cam,releaseAge,dt,viewport=this.frameWindow?.()){
  if(!this.bird||!Number.isFinite(releaseAge))return;
  const lastInhale=this.noSmoke?inhale:finalInhale;
  const liftAge=this.lift??releaseAge+launch+dt*.5,third=this.third??releaseAge-lastInhale;
  const lens=cam.clone(),start=Math.max(0,this.age-liftAge),pitch0=this.course.frame(0,this.eye).pitch;
  // The lens preview is only a prediction for the soft audio slew. Keep
  // the exact existing live camera, gull transforms and scene timing.
  const visible=t=>{
   const age=liftAge+t,blend=ease(age,0,1.7),out=Math.max(0,age-releaseAge),head=ease(age-third,0,this.noSmoke?4.6:9.2),a=this.course.frame(openingClock(t),this.eye);
   if(t<2.7)a.pitch=mix(pitch0,a.pitch,ease(t,0,2.7));
   if(t<16.5)a.roll*=mix(.18,1,ease(t,13.4,16.5));
   const breath=.004*Math.sin(age*2.7)*(1-head),manual=1-ease(out,0,3.7);
   lens.rotation.set(mix(-.326+breath,a.pitch,head),-a.yaw,a.roll,'YXZ');
   lens.quaternion.slerp(this.start.rotation,1-blend);
   if(manual){const ahead=Math.max(0,age-this.age+dt);lens.rotation.y-=this.neck.yaw.forecast(ahead)*manual;lens.rotation.x+=this.neck.pitch.forecast(ahead)*manual}
   const fov=lens.aspect<1?78:66;
   lens.fov=mix(this.start.fov,mix(fov,lens.aspect<1?67:55,a.lens),blend);
   lens.near=mix(this.start.near,.016,blend)+.31*smooth(t,.35,3.3);
   lens.updateProjectionMatrix();lens.updateMatrixWorld();
   this.bird.update(t,lens,0,a);
   return this.bird.firstPixel(lens,this.frameBounds(age,viewport))
  };
  let lo=start,hi=start;
  try{
   if(!visible(start)){
    // Search only the opening lens-space glide, not the long aerial path.
    for(hi=start+1/12;hi<=Math.max(10,start+1);hi+=1/12){if(visible(hi))break;lo=hi}
    for(let i=0;i<6&&hi>lo;i++){const m=(lo+hi)*.5;if(visible(m))hi=m;else lo=m}
   }
   this.entryDelay=hi;
   this.entryPredictedAt=this.age;
   this.entryViewport=viewport&&`${viewport.width}:${viewport.height}:${viewport.matte}`;
   this.entryDirty=false;
  }finally{this.bird.group.visible=false}
 }
 get windLevel(){return this.active&&!this.paused&&this.gullEntry!==null?smooth(this.age-this.gullEntry,0,1.55):0}
 beatLeft(dt=0){
  const w=this.walk;
  if(!this.active){
   if(!this.pending&&!this.ticket)return null;
   if(!this.eligible||!(this.pending?w.seated:w.sitPath&&w.path===this.ticket))return null;
   return Math.max(.001,this.estimate-w.clock)
  }
  if(this.gullEntry!==null)return 0;
  const entry=this.entryDelay??this.entryHint();
  if(this.lift!==null)return Math.max(.001,this.lift+entry+dt*.5-this.age);
  // Use the real third exhale and the viewport-specific visible entry.
  // The lift still owns the original smoke, camera and flight clocks.
  if(this.third!==null)return Math.max(.001,(this.release??this.third+(this.noSmoke?inhale:finalInhale))+launch+entry+dt*.5-this.age);
  const pack=w.stage.smoke;
  let wait=Math.max(0,1.25-this.age);
  if(!this.rolling){
   if(!pack.count)return wait+1.3+inhale+launch+entry;
   wait+=phaseLeft.pack+rest
  }else{
   wait=Math.max(0,2.6-this.age,phaseLeft[pack.phase]+rest-pack.elapsed)
  }
  return wait+(2-this.puffs)*cycle+finalInhale+launch+entry
 }
 settle(cam){
  const w=this.walk;
  if(!this.pending)return;
  if(!w.seated||!this.eligible||!canRest(w.p)||gap(w.p,stand)>.05){this.cancel();return}
  if(w.pose<1)return;
  this.cancel();
  const {stage}=w,pack=stage.smoke;
  this.start={position:cam.position.clone(),rotation:cam.quaternion.clone(),near:cam.near,fov:cam.fov,visible:w.mesh.root.visible};
  this.eye=w.y+1.25;
  // The resting gaze is 18.7° down. Leave room to look above the horizon.
  this.neck={yaw:neckAxis(48,2.4),pitch:neckAxis(25,1.8)};
  this.release=null;this.plume=null;this.musicGullLag=0;this.musicGullUnseen=null;
  this.before=Object.fromEntries(packKeys.map(k=>[k,pack[k]]));
  // Already lighting or smoking? Continue that very cigarette instead of
  // replacing it. For a very short stub hold only its remaining paper at
  // its existing visible length during the three temporary puffs.
  const existing=['pack','light','smoke','puff','exhale'].includes(pack.phase)&&pack.remaining>0;
  if(existing){
   pack.cinematicHold=pack.remaining<.55;
   // Keep the same lit cigarette and phase without an animation jump.
   if(!pack.cinematicSlow&&pack.phase==='puff')pack.elapsed*=3/1.08;
   if(!pack.cinematicSlow&&pack.phase==='exhale')pack.elapsed*=4.2/2.27;
  }
  pack.cinematicHidden=false;pack.cinematicSlow=true;
  this.active=true;this.paused=false;this.credits=false;this.age=0;this.puffs=existing&&pack.phase==='puff'?1:0;
  this.third=null;this.lift=null;this.gullEntry=null;this.entryDelay=this.entryHint();this.entryViewport=null;this.entryPredictedAt=-Infinity;this.entryDirty=false;this.haze=0;this.bird=null;this.rolling=existing;this.newCigarette=false;this.spent=null;this.noSmoke=false;this.viewPoint=null;this.nativeTarget=null;
  this.course=createFlightCourse(stage.world.route);
  this.scenery=makeLongFlightScenery(stage.world);stage.scene.add(this.scenery.group);
  this.prepared=shoreReady(stage.world,true);
  this.bird=createGull(stage.scene);
  this.cars=createFlightTraffic(stage);stage.scene.add(this.cars.group);
  pack.sound.finalBreath=false;
  this.relief=makeFlightRelief(stage.world);this.relief.group.visible=false;stage.scene.add(this.relief.group);
  this.onChange?.('begin');
  // The modal has opened; measure its actual matte rather than its old
  // estimated height before the seat. No audible track seek here.
  const releaseAge=this.beatLeft(0)-launch-this.entryDelay;
  this.predictEntry(cam,releaseAge,0)
 }
 look(dx,dy){
  if(!this.active||this.paused||this.release!==null||!Number.isFinite(dx)||!Number.isFinite(dy))return;
  if(this.third!==null&&this.walk.stage.smoke.phase==='exhale')return;
  this.neck.yaw.move(dx*.0038);this.neck.pitch.move(-dy*.0042);this.entryDirty=true
 }
 pause(value){
  if(!this.active||value===this.paused)return;
  this.paused=value;
  if(value)this.walk.stage.smoke.sound.stop();
  this.onChange?.(value?'pause':'resume')
 }
 markSpent(pack){
  if(!this.newCigarette||this.spent)return;
  if(pack.phase==='light'&&pack.elapsed>=.722||['smoke','puff','exhale'].includes(pack.phase)){
   this.spent={count:pack.count,phase:'idle',remaining:0,lucky:pack.lucky};
   this.onCigaretteSpent?.(this.spent)
  }
 }
 frame(dt,cam){
  if(this.paused)return;
  const w=this.walk,{stage}=w,pack=stage.smoke;
  this.age+=dt;
  this.relief.step();
  const age=this.age,blend=ease(age,0,1.7);
  this.prepared||=shoreReady(stage.world);
  this.markSpent(pack);
  if(!this.rolling&&!this.noSmoke&&age>=1.25&&pack.phase==='idle'){
   // An actually empty migrated/replayed pack stays empty. The greeting
   // still works as a quiet breath and flight, without a fictitious refill.
   if(!pack.count){this.noSmoke=true;this.third=age+1.3;this.entryDirty=true}
   else{
    // At the eligible final bench, use the actual reserved item if present.
    // The central action gate rejects this path anywhere else.
    if(!pack.action(true))return this.stop();
    this.rolling=true;this.newCigarette=true
   }
  }
  if(this.rolling&&pack.canPuff&&this.puffs<3&&(this.puffs<2||this.prepared)&&age>=2.6&&pack.elapsed>rest){
   if(!pack.action())return this.stop();
   if(++this.puffs===3){this.third=age;this.entryDirty=true;pack.sound.finalBreath=true}
  }
  if(this.third!==null&&this.lift===null&&this.prepared&&(this.noSmoke?age>=this.third+inhale+launch:pack.phase==='exhale'&&pack.elapsed>=launch)){
   // The actual final exhale is the cue. No extra wait after blowing out.
   this.lift=age
  }
  if(age>46&&this.lift===null)return this.stop();
  // Start leaving the sitter on the last out-breath. The later lift is
  // remains the music and flight anchor, independent of the lens.
  if(this.release===null&&this.third!==null){
   if(this.noSmoke){
    if(age>=this.third+3){this.release=this.third+3;this.entryDirty=true}
   }else if(pack.phase==='exhale'){
    this.release=age-pack.elapsed;this.entryDirty=true;
    this.plume=pack.cinematicPlume={
     origin:cam.position.clone(),night:stage.light?.night||0,
     forward:cam.position.clone().set(bench.fx,.17,bench.fz)
    }
   }
  }
  if(this.gullEntry===null&&this.third!==null){
   const v=this.frameWindow?.(),key=v&&`${v.width}:${v.height}:${v.matte}`;
   // Re-anchor on the real breath and a real viewport change; mouse
   // motion before the breath is batched, not predicted at pointer rate.
   if(key!==this.entryViewport||this.entryDirty&&(this.release!==null||age-this.entryPredictedAt>=.18))
    this.predictEntry(cam,this.release??this.third+(this.noSmoke?inhale:finalInhale),dt,v)
  }
  const out=this.release===null?0:age-this.release;
  const t=this.lift===null?0:age-this.lift;
  const head=this.third===null?0:ease(age-this.third,0,this.noSmoke?4.6:9.2);
  const a=this.course.frame(openingClock(t),this.eye);
  // The climb bearing changes quickly as speed rises from rest. Carry
  // the seated gaze through the exhale before picking up that pitch.
  if(t===0)this.departurePitch=a.pitch;
  else if(t<2.7)a.pitch=mix(this.departurePitch,a.pitch,ease(t,0,2.7));
  // Keep the horizon steady on the opening bend. Rejoin the unmodified
  // bank as the turn levels out, leaving course, yaw and clocks untouched.
  if(t<16.5)a.roll*=mix(.18,1,ease(t,13.4,16.5));
  // Stream the existing driven world from the future road position, not
  // from the seated avatar. New sectors enter ahead of the visible shore.
  const forward=this.course.frame(openingClock(t+(stage.world.mobile?34:39)),this.eye);
  if(this.prepared){
   const q=stage.world.route.at(clamp(forward.s??0,0,LENGTH));
   this.nativeTarget={...q,eyeX:a.x,eyeZ:a.z,aerialStation:a.s,leadStation:q.s};
  }
  if(this.lift!==null){
   this.cars.show(t,a);
   // Driving and its NPCs remain paused at the parked player. Only the
   // airborne pass replaces their rendered actors; roadside parked props,
   // the Jetta and the saved fleet are untouched. Stage restores next tick.
   for(const trafficCar of stage.others??[])trafficCar.visible=false
  }
  this.scenery.step(a,this.lift!==null,forward);
  const remote=this.scenery.usesScenery();
  this.viewPoint=remote?stage.world.route.at(clamp(a.s??0,0,LENGTH)):null;
  if(t>3.8)pack.cinematicHidden=true;
  if(t<4){
   if(w.mesh.root.visible&&blend>=.82){w.mesh.root.visible=false;w.trail(null)}
  }else if(!w.mesh.root.visible){
   // Pose the existing avatar once, behind the departing lens, so the
   // return shot sees the sitter. The flight transform below owns the lens.
   w.camera(dt,cam,true)
  }
  this.haze=a.haze;
  // Render-only coast backdrop follows the same stationary stream anchor.
  this.relief.group.visible=t>.5&&!remote;
  if(t>.5&&cam.far<2200){this.oldFar??=cam.far;cam.far=2200}
  const breath=.004*Math.sin(age*2.7)*(1-head);
  cam.position.set(a.x,a.y+breath,a.z).lerp(this.start.position,1-blend);
  // The lens moves up and out through the smoke. The lips stay at the
  // bench. Blend the small displacement back into the accelerating course.
  if(out>0&&t<6.5){
   // Move with the breath while the cigarette stays anchored to the lips.
   // The moving lens carries it outside its frustum before it is retired.
   // Let the first wisps get ahead before the camera passes the ember.
   // These offsets vanish before the bird has crossed the frame.
   const follow=.24+.76*ease(t,0,4.3);
   cam.position.x=mix(bench.x,cam.position.x,follow);
   cam.position.z=mix(bench.z,cam.position.z,follow);
   cam.position.y=mix(this.eye+breath,cam.position.y,follow);
   const glide=ease(out,.45,3.85)*(1-ease(t,0,6.5));
   cam.position.x+=bench.fx*.42*glide;cam.position.z+=bench.fz*.42*glide;
   cam.position.y+=.13*glide
  }
  cam.rotation.set(mix(-.326+breath,a.pitch,head),-a.yaw,a.roll,'YXZ');
  cam.quaternion.slerp(this.start.rotation,1-blend);
  const manual=1-ease(out,0,3.7);
  if(manual){
   cam.rotation.y-=this.neck.yaw.step(dt)*manual;
   cam.rotation.x+=this.neck.pitch.step(dt)*manual
  }
  const fov=cam.aspect<1?78:66;
  cam.fov=mix(this.start.fov,mix(fov,cam.aspect<1?67:55,a.lens),blend);
  cam.near=mix(this.start.near,.016,blend)+.31*smooth(t,.35,3.3);
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
  if(this.plume&&t<=3.8)this.plume.origin.set(bench.x,this.eye+breath,bench.z);
  // The actual audible, decoded cue may adjust only the invisible opening
  // glide, never the camera, the seated breath or the film/credit clocks.
  // Leave the nominal beatLeft forecast alone so music never chases its
  // own held visual. The optional clock disappears on music-only rollback.
  if(this.lift===null)this.bird?.update(-1,cam,stage.light?.night,a);
  else if(this.gullEntry!==null){
   // Preserve the original C2 recovery, with the same maximum local
   // glide slew if an exceptional healthy decoder needed longer to land.
   const recovery=Math.max(9,Math.abs(this.musicGullLag)*5);
   const lag=this.musicGullLag*(1-ease(age-this.gullEntry,0,recovery));
   this.bird?.update(Math.max(0,t-lag),cam,stage.light?.night,a)
  }else if(this.bird){
   const clock=this.entryMusicClock?.(),linked=Number.isFinite(clock);
   // Extended correction is only available to a recently advancing
   // audible media clock. Always keep a finite bound on unseen glide.
   const maxLag=4.5;
   const nominal=this.entryDelay??this.entryHint(),remaining=nominal-t;
   const lead=clamp(dt*.45,.012,.040);
   // Gentle local glide phase correction; no new visible movement until
   // the bird really crosses the lower-right matte in the current lens.
   if(linked&&remaining<3.2&&remaining>-maxLag){
    const target=clamp(clock-remaining,-.65,maxLag);
    this.musicGullLag+=clamp(target-this.musicGullLag,-dt*.72,dt*.72)
   }else if(!linked&&this.musicGullLag)this.musicGullLag+=clamp(-this.musicGullLag,-dt*.72,dt*.72);
   let local=Math.max(0,t-this.musicGullLag);
   const bounds=this.frameBounds(age),sample=q=>{
    this.bird.update(q,cam,stage.light?.night,a);
    return this.bird.firstPixel(cam,bounds)
   };
   let shown=sample(local);
   if(linked&&shown&&clock>lead&&remaining>-maxLag){
    // Retain the last still-invisible pose under the matte. Test the
    // current projected geometry, not a hardcoded screen coordinate.
    const lowest=Math.max(0,t-maxLag);
    let safe=Math.max(lowest,Math.min(local,this.musicGullUnseen??local-.06));
    for(let i=0;i<7;i++){
     if(!sample(safe)){local=safe;shown=false;break}
     safe=Math.max(lowest,safe-.038*2**i)
    }
    if(shown)sample(local)
   }else if(linked&&!shown&&clock<=lead&&remaining<.85&&remaining>-maxLag){
    // The audible kick is due. Find the first real visible pose in this
    // lens; any advancement is from wholly offscreen, not a visible jump.
    // The bounded correction rejoins the ordinary glide with zero slope.
    let lo=local,hi=local,found=false;
    const max=Math.min(t+.65,local+maxLag+.65);
    for(hi=local+.065;hi<=max+.00001;hi+=.065){
     if(sample(hi)){found=true;break}lo=hi
    }
    if(found){
     for(let i=0;i<7;i++){const m=(lo+hi)*.5;if(sample(m))hi=m;else lo=m}
     local=hi;shown=sample(local)
    }else sample(local)
   }
   this.musicGullLag=t-local;
   if(shown)this.gullEntry=age;
   else this.musicGullUnseen=local
  }
  // The plume stays on the stationary mouth. The gull flies in from below.
  const mist=this.plume?(.16-.11*this.plume.night)*smooth(out,.44,2.8)*(1-smooth(t,1.84,5.4)):0;
  const end=this.course.creditsAt;
  this.onFrame?.(mist,.55*smooth(t,Math.max(0,end-1.6),end+3.2));
  if(t>=end&&!this.credits){this.credits=true;this.onChange?.('credits')}
 }
 stop(){
  this.cancel();
  if(!this.active)return;
  const w=this.walk,{camera:cam,smoke:pack}=w.stage;
  this.markSpent(pack);
  this.active=false;this.paused=false;this.credits=false;this.haze=0;
  this.neck=this.release=this.plume=null;
  pack.sound.finalBreath=false;
  this.cars?.dispose();this.cars=null;
  this.bird?.dispose();this.bird=null;this.relief?.dispose();this.relief=null;
  this.scenery?.dispose();this.scenery=null;this.course=null;this.viewPoint=null;this.nativeTarget=null;
  if(this.oldFar!=null){cam.far=this.oldFar;this.oldFar=null}
  pack.reset();Object.assign(pack,this.before);
  if(this.spent){
   Object.assign(pack,this.spent,{elapsed:0,age:0,shed:0,luckyInHand:false,drawSlot:0,cinematicHold:false,cinematicHidden:false,cinematicSlow:false});
  }
  cam.position.copy(this.start.position);cam.quaternion.copy(this.start.rotation);
  cam.fov=this.start.fov;cam.near=this.start.near;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  w.mesh.root.visible=this.start.visible;w.input={};w.puffDue=false;w.shoot=false;
  w.ui(pack);this.onChange?.('end')
 }
}
