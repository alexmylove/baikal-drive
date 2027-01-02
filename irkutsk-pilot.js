import {angle,clamp,FINISH,LENGTH,width} from './route.js';
import {PORT,approach,progress} from './port-road.js';
import {twoLaneTract,roadEdge} from './road-edge.js';
import {staticClear} from './traffic.js';

const MAX=200/3.6;
const laneD=(w,i)=>w.sovietShift!==undefined?w.drive-i*w.sovietShift:w.drive-Math.min(i*Math.min(3.48,w.throughPitch??Infinity,Math.max(0,w.fw-3.63)/Math.max(1,w.n-1)),Math.max(0,w.fw-3.63));

// Use the fictional map's actual lane profiles, not a particular street name.
// The painted centre stripe (solid/dashed) is deliberately not a gameplay gate.
import {onKirov} from './kirov-lanes.js';
import {onReturn as ringReturn} from './landmarks-ring-return.js';
const sharedAsphalt=(s,w)=>(w.sovietShift===undefined)&&s<PORT&&!w.tract&&!onKirov(s)&&!ringReturn(s)&&w.nb>=1&&w.back>=3.45&&w.split<.02&&w.c-w.l>=3.45;
function borrowRun(s,span){
 for(let d=0;d<span+6;d+=6){const at=s+Math.min(d,span);if(!sharedAsphalt(at,width(at)))return false}
 return true
}
const urbanLine=w=>w.c-Math.min(1.82,w.back*.5);
const shoulderLine=w=>w.edge+.79;

// Only the arcade mode owns this state. All timers use simulation seconds.
export class IrkutskPilot{
 static canStart(route,car,p){
  if(car._flight||car.speed<-.6)return false;
  if(p.s>=PORT){
   const m=progress(p),q=approach(route,m);
   return m<FINISH-16&&Math.hypot(car.x-q.x,car.z-q.z)<4.3&&Math.cos(car.heading-q.h)>.27
  }
  const w=width(p.s);
  return p.d>=w.c&&p.d<=w.edge+.12&&Math.cos(car.heading-p.h)>.45
 }
 constructor(route,p,path){
  this.path=path;this.wait=0;
  // Cue randomness is private to this pilot; it never consumes traffic/physics RNG.
  this.cueSeed=(Math.imul(Math.round(p.s*8),2654435761)^0x18446e2d)>>>0;
  this.cuePlan=null;this.cueIndex=0;this.cueLeft=0;this.hornSeconds=0;
  this.drift=this.grip=this.arc=this.entry=this.tracking=0;
  this.route=route;
  const w=width(p.s);
  this.lane=clamp(Math.round((w.drive-p.d)/(w.throughPitch??3.48)),0,w.n-1);
  this.urban='';this.urbanHead=-Infinity;this.urbanQueue=[];
  this.borrow=null;this.blocked=this.honk=this.flash=this.passSpace=false;this.cooldown=0;
  this.gaps=[0,0,0,0];this.cityGoal=null;this.cityRoom=0;this.cityStaged=false;
  this.scan=this.hold=this.lock=this.bend=0;
  this.stalled=this.lost=this.stale=0;
  this.alongside=false;this.wide=this.sweep=0;this.slot=null;this.shoulderEnd=0;this.best=progress(p)
 }
 // Project the actual occupied lane onto the NPC's station. The normal
 // pilot deliberately queues across several lanes in a shared taper.
 // Here only reserve a merge where these two paths really meet.
 corridor(car,p,w,cars,limit,speed){
  let gap=limit,front=speed,nearby=false,leader=null;
  this.alongside=false;
  const lateral=w.drive-p.d;
  const hereD=aw=>this.urban?aw.c+(p.d-w.c):aw.drive-clamp(lateral,0,Math.max(0,aw.fw-3.63));
  for(const tram of this.trams){
   if(!tram.active)continue;
   const ds=tram.s-p.s;
   if(ds< -12||ds>142)continue;
   const aw=width(tram.s),q=this.route.at(tram.s),rot=tram.h-q.h;
   const len=(tram.len??tram.length??15)*.5,half=(tram.wid??tram.width??2.55)*.5;
   const side=Math.abs(tram.d-hereD(aw));
   const reach=half*Math.abs(Math.cos(rot))+len*Math.abs(Math.sin(rot));
   if(ds<17&&side<reach+3.15)nearby=true;
   // A long tram swings across the inside of a bend. Test its rear
   // overhang in its own frame even if the rail centre is a lane away.
   if(ds>0&&ds<19&&Math.cos(rot)>0&&Math.abs(Math.sin(tram.h-p.h))>.105){
    const x=tram.x-car.x,z=tram.z-car.z,s=Math.sin(tram.h),c=Math.cos(tram.h);
    const end=x*s-z*c-len;
    if(end>1&&Math.abs(x*c+z*s)<half+1.63&&end-2.31<gap){
     gap=Math.max(0,end-2.31);front=tram.speed;nearby=true
    }
   }
   if(ds<=0||side>reach+1.08)continue;
   const space=Math.max(0,ds-len-2.31);
   if(space<gap){gap=space;front=Math.cos(rot)>0?tram.speed:0}
  }
  for(const a of cars){
   if(!a.active||a.street)continue;
   const ds=a.s-p.s;
   if(a.dir>0&&Math.abs(ds)<Math.max(20,car.speed*1.25)&&Math.abs(a.d-p.d)<5.4)this.alongside=true;
   if(ds< -7||ds>190||a.dir<0&&!a.dynamic&&!this.borrow&&!this.urban)continue;
   const aw=width(a.s);
   const offset=hereD(aw);
   const delta=Math.abs(a.d-offset);
   const clearance=1.25+a.wid*.5+(a.dynamic?Math.abs(Math.sin(a.h-car.heading))*a.len*.5:0);
   if(ds<6.5&&delta<4.35)nearby=true;
   if(ds<=0)continue;
   // Forward NPCs vacate the rail lane on the approach to tram tracks.
   // Their current stripe can be clear while the two paths already converge.
   const converge=a.dir>0&&a.inner&&!a.tract&&a.s<1734&&a.s+Math.max(14,a.speed*2)>1650&&
     Math.abs(aw.drive-offset)<2.3;
   const changing=converge||a.pass&&Math.abs(laneD(aw,a.pass.to)-offset)<2.25;
   if(delta>clearance&&!changing)continue;
   // While creeping out of a queue, finish crossing the stripe once
   // both bodies clear. Otherwise a nearly parallel NPC can re-latch
   // the brake while we are already steering away into an empty lane.
   const destination=this.urban==='pass'?urbanLine(aw):this.urban==='shoulder-pass'?shoulderLine(aw):laneD(aw,Math.min(this.lane,aw.n-1));
   if(!changing&&!a.dynamic&&car.speed<8&&ds>7&&delta>1.03+a.wid*.5&&
      Math.abs(a.d-destination)>clearance+.32&&(destination-offset)*(a.d-offset)<0)continue;
   // Release the old leader only when the simulated car will be fully
   // across before the gap closes. Keep every other car, gate and tram.
   if(!changing&&!a.dynamic&&a.dir>0&&a.type!=='trolley'&&!this.route.winter&&Math.abs(destination-offset)<4.3&&Math.abs(this.arc)<.12&&
      Math.abs(a.d-destination)>clearance+.47&&(destination-offset)*(a.d-offset)<=0&&
      car.speed>5&&Math.abs(destination-offset)>1){
    // A hard cutoff here used to alternate brake and throttle at
    // 34 m/s. Require more clear distance as steering authority drops.
    const time=clamp(1.38-.26*delta,.66,1.38)+Math.max(0,car.speed-32)*.055;
    if(ds-2.31-a.len*.5>3+Math.max(0,car.speed-a.speed)*time+1.6*time*time)continue
   }
   const room=ds<18?Math.min(ds,Math.hypot(car.x-a.x,car.z-a.z)):ds;
   // Once committed to a verified return, the far end of the
   // opposing stripe no longer constrains forward speed. Recheck
   // every tick until the chassis actually clears that stripe.
   if(this.urban==='return'&&a.dir<0&&!a.dynamic&&!a.pass&&car.speed>9&&
     Math.abs(a.d-destination)>clearance+.5&&Math.abs(this.arc)<.15){
    const sweep=clamp(1.34-.38*delta,.42,1.34);
    if(room-a.len*.5-2.31>6+(car.speed+a.speed)*sweep+2*sweep*sweep)continue
   }
   const available=room-2.31-a.len*.5-(a.type==='trolley'?1.5:0);
   if(available<gap){gap=Math.max(0,available);front=a.dir>0?Math.max(0,a.speed):0;leader=a}
  }
  this.gap=gap;this.front=front;this.nearby=nearby;this.leadActor=leader
 }
 // For the simulated downtown queue, sample individual vehicle envelopes in
 // the candidate stripe, rather than treating an entire carriageway as busy.
 urbanWindow(p,w,v,cars){
  // Estimate the time to clear the last overlapping body. As the pass
  // progresses the horizon shrinks, rather than restarting at every scan.
  let eta=0;
  for(const a of this.urbanQueue){
   if(!a.active)continue;
   const left=a.s-p.s+a.len*.5+5;
   if(left<=0)continue;
   const gain=v-a.speed,accel=v<20?2:1.55;
   eta=Math.max(eta,(Math.sqrt(gain*gain+2*accel*left)-gain)/accel)
  }
  eta+=1.38;
  const travel=v*eta+.96*eta*eta;
  for(const a of cars){
   if(!a.active)continue;
   const ds=a.s-p.s, aw=width(a.s);
   if(ds< -12||ds>515)continue;
   // A receding oncoming NPC no longer occupies the planned stripe.
   if(a.dir<0&&!a.dynamic&&!a.pass&&ds<-(a.len*.5+4.8))continue;
   // An oncoming lane across a taper reaches the borrowed stripe as
   // the median ends. Compare lane offsets in the same cross-section.
   const offset=a.dir<0&&!a.dynamic?aw.split:0;
   if(Math.abs(a.d-urbanLine(aw))>1.3+a.wid*.5&&Math.abs(a.d+offset-urbanLine(aw))>1.3+a.wid*.5)continue;
   const range=ds-(a.len*.5+3.4);
   if(a.dir<0?range<travel+Math.max(9,a.speed)*eta+12:range<15+v*.5)return false
  }
  for(const t of this.trams){
   if(!t.active||t.s<p.s-10||t.s>p.s+140)continue;
   if(Math.abs(t.d-urbanLine(width(t.s)))<3.12)return false
  }
  return true
 }
 urbanReturn(p,v,cars){
  for(const a of cars){
   if(!a.active||Math.abs(a.s-p.s)>95)continue;
   const aw=width(a.s),d=laneD(aw,aw.n-1);
   if(Math.abs(a.d-d)>1.25+a.wid*.5&&!a.pass)continue;
   const ds=a.s-p.s,half=a.len*.5+2.6;
   if(ds<half+5+Math.max(0,v-a.dir*a.speed)*1.2&&ds>-(half+4+Math.max(0,a.dir*a.speed-v)*1.3))return false
  }
  return true
 }
 // A pair of crawling rows can hide an empty third stripe. Only start
 // after following the queue, on a stable divided stretch with room to
 // steer across the tails of both rows. Recheck rear space while reversing.
 queuedSweep(p,w,v,cars,gap,front){
  const i=this.lane;
  // On wet asphalt reserve the same swept space only at a crawl, with
  // extra bend preview. Both rows and the rear are checked again below.
  const wet=this.route.wetness||this.route.winter;
  // A fourth stripe need not block the same 0 to 2 sweep. Only use it
  // with a stable full-width approach and the same three swept lanes.
  const four=this.route.winter&&w.n===4&&i===0;
  if(!w.tract||w.n<3||w.split<.35||
     this.route.winter&&(this.curve<42||w.n!==3&&!four)||
     wet&&(v>2.5||front>2.1||this.curve<32)||
     v>3.1||front>3.2||gap>23||this.grip>.05||this.hold>0||this.arc||
     Math.abs(p.d-laneD(w,i))>.5||this.curve<14)return false;
  const dir=i<2?1:-1,middle=i+dir,far=i+2*dir;
  if(far<0||far>=w.n)return false;
  for(let ds=-12;ds<=132;ds+=8){
   const q=width(p.s+ds);
   if(four&&(q.n!==4||q.fw<14||Math.abs(q.drive-w.drive)>.2))return false;
   if(!q.tract||q.n<=Math.max(i,far)||q.split<.35||
      Math.abs(laneD(q,middle)-laneD(q,far))<3.0||
      Math.abs(laneD(q,middle)-laneD(q,i))<3.0)return false
  }
  let room=gap,row=Infinity,rear=Infinity;
  for(const a of cars){
   if(!a.active)continue;
   const ds=a.s-p.s;
   if(ds< -255||ds>115)continue;
   const aw=width(a.s),half=a.len*.5+2.35;
   const match=n=>Math.abs(a.d-laneD(aw,n))<1.6+a.wid*.5||a.pass&&(a.index===n||a.pass.to===n);
   const bridge=match(middle),target=match(far);
   if(!bridge&&!target&&!match(i))continue;
   if(a.street||a.dynamic||a.pass||a.dir<0)return false;
   if(ds<=0){
    rear=Math.min(rear,-ds-half-a.speed*(target?8:bridge?6.5:5));
   }else if(target){
    if(ds-half<75)return false
   }else if(bridge){
    if(ds-half<24)row=Math.min(row,a.speed);
    room=Math.min(room,ds-half)
   }
  }
  if(row>(wet?2.1:4)||(room<.8&&front>row+1.6)||rear<Math.max(8,18-room)||this.trams.some(t=>t.active&&Math.abs(t.s-p.s)<125))return false;
  if(room<11){
   // With two moving lines, let them pull ahead. In a crawl use the
   // existing reverse command only when the rear sweep is also clear.
   if(Math.min(front,row)>2.05)this.cityRoom=Math.min(gap+.32*front,gap-room+11.8);
   else this.backOut=true
  }else{
   if(four)this.fourSweepEnd=p.s+132;
   this.lane=far;this.hold=1.65;this.cityGoal=null
  }
  return true
 }
 // Divided fictional tract: use the space that will actually be available
 // during the lateral sweep, not a lane-wide 2-second occupancy penalty.
 // Positive-width lanes only; the virtual divider is never a candidate.
 dividedSlot(p,w,v,cars,gap,front,n,until=0){
  const reach=clamp(1.55+.027*v,1.85,2.75);
  const enter=clamp(.65+.01*v,.72,.92)*(1-clamp((v-25)/5,0,1))+clamp(.36+.008*(20-v),.3,.52)*clamp((v-25)/5,0,1);
  const sourceAhead=gap>(v<8&&front>=1.5?2.45:3.9)+Math.max(0,v-front)*.55;
  if(!sourceAhead)return -Infinity;
  let opportunity=Infinity;
  // Simulated player acceleration/deceleration envelope over this single
  // adjacent lane transition. The existing longitudinal physics still decides.
  const slow=Math.max(0,Math.min(v,front+Math.max(0,gap-4)/(reach+1)));
  const fall=clamp((v-slow)/reach,0,3.8);
  const rise=Math.min(1.65,Math.max(0,MAX-v)/reach);
  for(const a of cars){
   if(!a.active)continue;
   const original=a.s-p.s;if(original< -110||original>210)continue;
   const pace=a.dir*a.speed;
   // A prospective slot after a short advance is a forecast only. The
   // real player and NPCs keep their own positions and collision tests.
   const ds=original+(pace-v)*until+.4*until*until;
   const aw=width(a.s),line=laneD(aw,Math.min(n,aw.n-1));
   const widthReach=a.dynamic?Math.abs(Math.sin(a.h-p.h))*a.len*.5:0;
   const occupied=Math.abs(a.d-line)<a.wid*.5+1.08+widthReach||
     a.pass&&a.dir>0&&(a.index===n||a.pass.to===n);
   if(!occupied)continue;
   const half=2.35+a.len*.5,rel=pace-v;
   const aheadAt=t=>ds+rel*t-.5*rise*t*t;
   const behindAt=t=>ds+rel*t+.5*fall*t*t;
   // Check the whole interval over which the swept vehicle can overlap
   // the adjacent body's lateral envelope, including its rear quarter.
   const young=a.dynamic||a.street||a.pass;
   const frontMargin=half+(young?2.7:1.75)+Math.max(0,v-pace)*.29;
   const rearMargin=half+(young?3.1:v>25?1.9:1.45)+Math.max(0,pace-v)*.55;
   let frontGap=Infinity,rearGap=-Infinity;
   for(const t of [enter,(enter+reach)*.5,reach]){
    frontGap=Math.min(frontGap,aheadAt(t));rearGap=Math.max(rearGap,behindAt(t))
   }
   if(frontGap<frontMargin&&rearGap> -rearMargin)return -Infinity;
   if(v>25&&frontGap<frontMargin&&ds>0)return -Infinity;
   if(frontGap>=frontMargin){
    opportunity=Math.min(opportunity,aheadAt(reach)-half+Math.max(0,pace)*2)
   }
  }
  for(const t of this.trams)if(t.active&&Math.abs(t.s-p.s)<125)return -Infinity;
  return opportunity
 }
 dividedWeave(p,w,v,cars,gap,front,blocked){
  if(!w.tract||w.n<2||w.split<.35||this.route.winter||Math.abs(this.arc)>.13||this.grip>.22)return null;
  const i=this.lane,reach=Math.max(100,v*5.4);
  // Let the established taper/merge code take over before any lane or
  // divider disappears, instead of squeezing through non-existent asphalt.
  for(const f of [.25,.5,.75,1]){
   const q=width(p.s+reach*f);
   if(!q.tract||q.n!==w.n||q.split<.35||q.fw<3.5*w.n)return null
  }
  const actor=this.leadActor;
  if(Math.abs(p.d-laneD(w,i))>.8||this.hold>0)return false;
  // Do not immediately drift back into a slower lane just because a piece
  // of asphalt is clear behind it. Stay on the faster stripe until overtaking
  // is genuinely possible, then allow an adjacent switch in either direction.
  if(!blocked)return false;
  if(!actor?.active||actor.dir<0||actor.dynamic||actor.street)return null;
  const horizon=clamp(1.55+.027*v,1.85,2.75);
  const own=gap+(front-v)*horizon+front*2;
  let best=own+4.5,target=i;
  for(const n of [i+1,i-1]){
   if(n<0||n>=w.n||Math.abs(laneD(w,n)-laneD(w,i))<2.8)continue;
   const score=this.dividedSlot(p,w,v,cars,gap,front,n);
   if(score>best){best=score;target=n}
  }
  if(target!==i){this.lane=target;this.hold=.88;return false}
  // A slower, nearly alongside NPC can seal an otherwise wide window
  // if we ease off too early. If staying in our own stripe a little longer
  // opens the swept gap, retain momentum until the normal planner rechecks.
  const closing=Math.max(0,v-front);
  if(v>8&&gap>Math.max(16,7+1.5*closing)){
   for(const n of [i+1,i-1]){
    if(n<0||n>=w.n)continue;
    const side=cars.some(a=>a.active&&a.dir>0&&!a.dynamic&&!a.street&&!a.pass&&a.s-p.s<22&&a.s-p.s> -9&&v>a.speed+2&&Math.abs(a.d-laneD(width(a.s),n))<a.wid*.5+1.08);
    if(!side)continue;
    for(const seconds of [.6,1.15,1.65]){
     const remaining=gap-closing*seconds-1.3*seconds*seconds;
     if(remaining<Math.max(9,7+.66*(closing+seconds*2.6)))continue;
     const futureV=v+.8*seconds;
     const score=this.dividedSlot(p,w,futureV,cars,remaining,front,n,seconds);
     const ownFuture=remaining+(front-futureV)*horizon+front*2;
     if(score>ownFuture+5){this.weavePush=true;return false}
    }
   }
  }
  return true
 }
 // Sample neighbouring traffic with the same 10 Hz timer as the corner preview.
 // Reserve both lanes for a changing NPC and the rear quarter for a faster one.
 // Last-resort arcade pass on the existing mineral verge. Only a loaded
 // highway shoulder, with real surface support and no rail/deck/kerb,
 // can act as a temporary stripe. Never treat footpaths or grass as lanes.
 shoulderRun(p,span,cars){
  const r=this.route;
  if(!r.contacts||r.winter||r.wetness>.05||!twoLaneTract(p.s))return false;
  const end=p.s+span;
  for(let s=p.s-2.5;s<=end+3;s+=2.5){
   const w=width(s),edge=roadEdge(s,1);
   if(!twoLaneTract(s)||w.n!==1||w.split>.02||edge.rail||edge.deck||edge.hard+edge.loose<1.88||
      !r.contacts.sectors.has(Math.floor(s/250)))return false;
   const d=shoulderLine(w),q=r.at(s,d),y=r.surface(q.x,q.z,q.y,s);
   if(!staticClear(r,q.x,q.z,q.h,y.height,.1))return false;
   for(const at of [d-.94,d,d+.94]){
    const a=r.at(s,at),f=r.surface(a.x,a.z,a.y,s);
    if((f.waterDepth||0)>.015||f.nearCurb||f.grip<.57||f.roughness>.52||Math.abs(f.height-y.height)>.14)return false
   }
  }
  for(const a of cars){
   if(!a.active||a.s<p.s-10||a.s>end+14)continue;
   if(a.street||a.dynamic||Math.abs(a.d-shoulderLine(width(a.s)))<1.12+a.wid*.5)return false
  }
  return !this.trams.some(a=>a.active&&a.s>=p.s-10&&a.s<=end+14)
 }
 shoulderPass(p,w,v,cars,gap,front,lead){
  if(v>5.5||front>2.9||this.route.winter||this.arc||this.grip>.05||gap<8||
     Math.abs(p.d-w.drive)>.6||!lead?.active||lead.len>7||lead.dynamic||lead.street)return false;
  const span=lead.s-p.s+lead.len*.5+27;
  if(span>64||!this.shoulderRun(p,span,cars))return false;
  if(cars.some(a=>a!==lead&&a.active&&a.dir>0&&!a.street&&a.s>lead.s&&
      a.s-lead.s<(lead.len+a.len)*.5+25))return false;
  this.urban='shoulder-pass';this.urbanQueue=[lead];this.slot=null;this.shoulderEnd=p.s+span;this.shoulderHazard=false;
  this.hold=0;this.passSpace=false;return true
 }
 chooseLane(p,w,v,cars,gap,front){
  this.backOut=false;this.weavePush=false;
  this.lane=Math.min(this.lane,w.n-1);
  const i=this.lane,near=21+v*.99,city=p.s<10659&&w.n>=3;
  this.cityRoom=0;
  if(this.urban){
   if(this.urban==='shoulder-pass'||this.urban==='shoulder-return'){
    const done=this.urbanQueue.every(a=>!a.active||a.s+a.len*.5+6<p.s);
    if(this.urban==='shoulder-pass'){
     this.shoulderHazard=!this.shoulderRun(p,Math.min(12,Math.max(3,this.shoulderEnd-p.s-4)),cars);
     if((done||this.shoulderHazard||p.s>this.shoulderEnd-13)&&this.urbanReturn(p,v,cars)){this.urban='shoulder-return';this.shoulderHazard=false}
    }
    if(this.urban==='shoulder-return'&&Math.abs(p.d-laneD(w,0))<.45){this.urban='';this.urbanQueue.length=0;this.shoulderEnd=0;this.hold=.5}
    return false
   }
   if(this.urban==='return'){
    if(Math.abs(p.d-laneD(w,i))<.45){this.urban='';this.urbanQueue.length=0;this.slot=null;this.hold=.5;}
    return false
   }
   const done=this.urbanQueue.every(a=>!a.active||a.s+a.len*.5+5<p.s);
   const abort=this.urbanQueue.some(a=>a.active&&a.dynamic&&a.s>p.s);
   // If the next moving group has closed up, re-evaluate the whole
   // opening before weaving back into its tail. A reserved return wins.
   if(done&&!abort&&w.n===1&&!this.slot&&!this.route.winter&&p.d<w.c-.7&&this.curve>v+2){
    let next=null;
    for(const a of cars){
     if(!a.active||a.street||a.dir<0||a.s<=p.s)continue;
     if(!next||a.s<next.s)next=a
    }
    if(next&&!next.dynamic&&next.speed<v-1&&next.s-p.s<Math.min(70,10+v*1.65)){
     const saved=this.urbanQueue;
     this.urbanQueue=[];
     if(this.convoy(p,w,v,cars,next,false)){
      if(this.borrow)this.borrow=next;
      return false
     }
     this.slot=null;this.urbanQueue=saved
    }
   }
   if((done||abort||!borrowRun(p.s,Math.max(14,v*1.6))||!this.urbanWindow(p,w,v,cars))&&this.urbanReturn(p,v,cars)){
    this.urban='return';this.borrow=null;this.lane=w.n-1;
   }
   return false
  }
  if(this.cityStaged&&i===0&&Math.abs(p.d-laneD(w,0))<.9)this.cityStaged=false;
  if(!city||this.cityGoal>=w.n||this.cityGoal===i)this.cityGoal=null;
  const blocked=gap<near+Math.max(0,v-front)*2&&front<Math.min(this.curve,MAX)-.6;
  // Stay in the route queue through the merge and the right turn.
  if(w.sovietShift!==undefined&&p.s>=3694){
   this.passSpace=false;
   // One moving leader on the straight, with room to return before the side street.
   const a=this.leadActor;
   if(blocked&&this.hold<=0&&!this.route.winter&&!this.route.wetness&&!this.arc&&
      v>10&&v<16&&front>10&&gap>6&&gap<12&&Math.abs(v-front)<2&&Math.abs(p.d-w.drive)<.45&&
      a?.active&&a.dir>0&&!a.dynamic&&!a.street&&a.len<=8&&a.a>-.45&&borrowRun(p.s,150)&&
      !cars.some(b=>b.active&&b!==a&&b.s>p.s-12&&b.s-p.s<(b.dir<0?215:100))&&
      this.convoy(p,w,v,cars,a,false)){
    this.urban='pass';return false
   }
   return blocked
  }
  const actor=this.leadActor;
  const tract=twoLaneTract(p.s);
  const eligible=w.n===1&&blocked&&sharedAsphalt(p.s,w)&&!(tract&&this.route.winter)&&
    !!actor?.active&&actor.dir>0&&!actor.dynamic&&!actor.street;
  this.passSpace=eligible&&front<2;
  // A single queued vehicle is not a full row. Before the standard lane policy
  // (which cannot turn if already against a bumper), reserve an adjacent
  // forward stripe and actual room for the player's swept turn.
  if(blocked&&actor?.active&&!actor.dynamic&&!actor.street&&actor.dir>0&&front<2&&v<4&&
    w.n>1&&this.grip<.2&&Math.abs(p.d-laneD(w,i))<.8){
   const ahead=width(p.s+24),origin=laneD(w,i);
   for(const n of [i+1,i-1]){
    if(n<0||n>=w.n||n>=ahead.n||Math.abs(laneD(w,n)-origin)<2.65)continue;
    let free=true,rear=Infinity;
    for(const a of cars){
     if(!a.active)continue;
     const ds=a.s-p.s;if(ds< -65||ds>65)continue;
     const aw=width(a.s),half=a.len*.5+2.31;
     const occupied=(k)=>Math.abs(a.d-laneD(aw,Math.min(k,aw.n-1)))<1.28+a.wid*.5||
      a.pass&&a.dir>0&&(a.index===k||a.pass.to===k);
     if(ds<=0&&occupied(i))rear=Math.min(rear,-ds-half-Math.max(0,a.speed)*1.25);
     if(occupied(n)&&ds<half+15+Math.max(0,v-a.dir*a.speed)*1.2&&
        ds>-(half+5+Math.max(0,a.dir*a.speed-v)*1.45)){free=false;break}
    }
    for(const t of this.trams){
     if(!t.active||Math.abs(t.s-p.s)>42)continue;
     const aw=width(t.s),side=(t.wid??t.width??2.55)*.5+1.4,half=(t.len??t.length??15)*.5+2.4;
     if(t.s<p.s&&Math.abs(t.d-laneD(aw,i))<side)rear=Math.min(rear,p.s-t.s-half-Math.max(0,t.speed)*1.25);
     if(Math.abs(t.d-laneD(aw,Math.min(n,aw.n-1)))<side&&Math.abs(t.s-p.s)<half+16){free=false;break}
    }
    if(!free)continue;
    const required=8.5;
    if(gap<required&&rear>required-gap+2){
     this.backOut=true;return false
    }
    if(gap>=required-.1){this.lane=n;this.hold=1.2;this.cityGoal=null;return false}
   }
  }
  // A stopped red-light queue may occupy *every* forward stripe. Stopping
  // halfway through an ordinary lane change leaves no wheelbase to finish
  // the turn. Reserve the entire diagonal behind the queued bumpers first.
  this.backOut=false;
  if(blocked&&actor?.active&&!actor.dynamic&&!actor.street&&actor.dir>0&&front<2&&v<4&&
    sharedAsphalt(p.s,w)&&!(tract&&this.route.winter)&&this.grip<.2){
   const queue=this.urbanQueue;queue.length=0;this.urbanHead=0;
   let all=true,sideFree=true,rear=Infinity,frontRoom=Infinity;
   for(let j=i;j<w.n;j++){
    let lead=Infinity;
    for(const a of cars){
     if(!a.active)continue;
     const ds=a.s-p.s;if(ds< -32||ds>65)continue;const aw=width(a.s);
     if(Math.abs(a.d-laneD(aw,Math.min(j,aw.n-1)))>1.28+a.wid*.5)continue;
     const margin=Math.abs(ds)-a.len*.5-2.31;
     if(ds<=0){if(j===i)rear=Math.min(rear,margin-Math.max(0,a.speed)*1.25);if(j>i&&margin<3+a.speed*.85)sideFree=false;continue}
     lead=Math.min(lead,margin);frontRoom=Math.min(frontRoom,margin);
     if(a.dir>0&&a.speed<8&&!a.dynamic&&!a.street&&ds<48){if(!queue.includes(a))queue.push(a);this.urbanHead=Math.max(this.urbanHead,ds+a.len*.5)}
    }
    if(lead>27)all=false
   }
   for(const t of this.trams){
    if(!t.active||Math.abs(t.s-p.s)>40)continue;
    const aw=width(t.s),half=(t.len??t.length??15)*.5+3,side=(t.wid??t.width??2.55)*.5+1.35;
    if(t.d<urbanLine(aw)-side||t.d>laneD(aw,i)+side)continue;
    const ds=t.s-p.s;if(ds<0&&Math.abs(t.d-laneD(aw,i))<side)rear=Math.min(rear,-ds-half-Math.max(0,t.speed)*1.25);
    if(ds<half+14&&ds> -half-6)sideFree=false;
   }
   if(all&&sideFree&&queue.length&&borrowRun(p.s,Math.max(34,this.urbanHead+26))&&this.urbanWindow(p,w,v,cars)){
    const needed=7+2.6*(w.n-1-i);
    if(frontRoom<needed&&rear>needed-frontRoom+2&&Math.abs(p.d-laneD(w,i))<.7){
      this.backOut=true;return false
    }
    if(frontRoom>=needed-.1){
     this.lane=w.n-1;this.urban='pass';if(tract)this.borrow=actor;this.passSpace=false;this.hold=0;this.cityGoal=null;return false
    }
   }
  }
  if(blocked&&actor?.active&&actor.dir>0&&!actor.dynamic&&!actor.street&&
     this.queuedSweep(p,w,v,cars,gap,front))return false;
  const divided=this.dividedWeave(p,w,v,cars,gap,front,blocked);
  if(divided!==null)return divided;
  if(this.hold>0)return false;
  if(Math.abs(p.d-laneD(w,i))>1.02)return blocked&&v<.5&&gap<3.1;
  const tight=gap<5.9&&v<1;
  const shared=blocked&&actor?.active&&!actor.dynamic&&!actor.street&&actor.dir>0&&sharedAsphalt(p.s,w);
  if(this.grip>.25||tight&&!city&&!shared)return blocked;
  if(w.n===1){
   // Winter arcade pass: one moving leader, mild course and a clear return corridor.
   const snowPass=tract&&this.route.winter&&blocked&&actor?.active&&actor.dir>0&&
     !actor.dynamic&&!actor.street&&!actor.pass&&front>=10&&front<=18&&v>=17&&v<=21&&
     v-front>=2&&v-front<=5&&gap>=20&&gap<=30&&this.grip<.1&&
     !this.arc&&!this.route.snowfall&&this.curve>60&&borrowRun(p.s,330)&&
     !cars.some(a=>a.active&&a!==actor&&a.s>=p.s-15&&a.s<=p.s+515);
   if((eligible||snowPass)&&gap>2.7&&gap>Math.max(0,v-front)*.7+1.5&&
     (front>=2||gap>=6.9)&&this.curve>Math.max(10,v-.5)&&this.convoy(p,w,v,cars,actor)){
    this.urban='pass';if(tract)this.borrow=actor;this.passSpace=false;return false
   }
   if(eligible&&this.shoulderPass(p,w,v,cars,gap,front,actor))return false;
   return blocked
  }
  if(!blocked&&!i)return false;
  const gaps=this.gaps;
  gaps.fill(Infinity);
  for(const other of cars){
   if(!other.active)continue;
   const ds=other.s-p.s;
   if(ds< -90||ds>206)continue;
   const local=width(other.s),relative=v-other.dir*other.speed;
   const room=Math.abs(ds)-2.35-other.len*.5-Math.max(0,ds>=0?relative:-relative)*2;
   for(let n=0;n<w.n;n++){
    if(Math.abs(other.d-laneD(local,n))>2.36&&
       !(other.pass&&other.dir>0&&(other.index===n||other.pass.to===n)))continue;
    if(ds>=0)gaps[n]=Math.min(gaps[n],room);
    else if(room<4)gaps[n]=-Infinity
   }
  }
  for(const tram of this.trams){
   if(!tram.active)continue;
   const ds=tram.s-p.s;
   if(ds< -23||ds>134)continue;
   const local=width(tram.s),rot=tram.h-this.route.at(tram.s).h;
   const len=(tram.len??tram.length??15)*.5,half=(tram.wid??tram.width??2.55)*.5;
   const reach=half*Math.abs(Math.cos(rot))+len*Math.abs(Math.sin(rot));
   for(let n=0;n<w.n;n++)if(Math.abs(tram.d-laneD(local,n))<reach+1.36)
    gaps[n]=Math.min(gaps[n],ds-len-2.45-Math.max(0,v-Math.cos(rot)*tram.speed)*2)
  }
  // A junction gate is not a passable lead car.
  if(blocked&&gaps[i]>=near)return true;
  const ahead=width(p.s+Math.max(22,v*2));
  const taper=w.tract?width(p.s+Math.max(90,v*5)):null;
  const clear=n=>(!taper||n<Math.min(w.n,taper.n))&&n>=0&&n<w.n&&n<ahead.n&&gaps[n]>Math.max(front<2?13:9,9+v*.5)&&
   (gaps[n]>near||gaps[n]>gaps[i]+6)&&
   Math.abs(laneD(w,n)-laneD(w,i))>2.65;
  let next=i;
  // The urban game stream may occupy the two right-hand lanes while a
  // further forward lane remains empty. Keep the normal adjacent choice;
  // if that is impossible, plan one stripe at a time via an intermediate
  // lane with a real gap. Never jump across an occupied stripe.
  // Three forward stripes: an occupied bridge lane need not be followed.
  // Read the two edges of the actual gap while our simulated body transits
  // the middle stripe. Keep the vehicle physics/steering active throughout.
  if(city&&blocked&&actor?.active&&!actor.dynamic&&!actor.street&&front>2&&v>6&&
     w.split>.02&&Math.abs(this.arc)<.12&&gap>8){
   for(const direction of [1,-1]){
    const middle=i+direction,far=i+2*direction;
    if(far<0||far>=w.n||far>=ahead.n||!clear(far)||Math.abs(laneD(w,far)-laneD(w,middle))<2.8)continue;
    const occupied=(a,n)=>Math.abs(a.d-laneD(width(a.s),n))<1.28+a.wid*.5||a.pass&&(a.index===n||a.pass.to===n);
    const accelerating=Math.min(2.4,Math.max(0,(Math.sqrt(front*front+12*Math.max(0,gap-5))-v)*.9));
    let through=true,advance=false,bridgeBlockers=0;
    for(const a of cars){
     if(!a.active||Math.abs(a.s-p.s)>95||!occupied(a,middle))continue;
     const ds=a.s-p.s,speed=a.dir*a.speed;
     const room=t=>ds+(speed-v)*t-.5*accelerating*t*t;
     const half=a.len*.5+2.35,lo=room(.50),hi=room(1.85);
     const peak=accelerating>0?room(clamp((speed-v)/accelerating,.50,1.85)):Math.max(lo,hi);
     if(Math.min(lo,hi)>half+1.25||peak<-half-1.6)continue;
     through=false;bridgeBlockers++;
     // A slower, alongside actor will fall behind if we keep progressing
     // in our own free lane; do not brake just to follow it in the middle.
     if(!a.dynamic&&!a.street&&a.dir>0&&ds<7&&speed<v-4){
      const dv=v-speed,need=Math.max(0,ds+half+4.4);
      const time=2*need/(Math.sqrt(dv*dv+2*accelerating*need)+dv||.001);
      if(time>=0&&time<3.1&&gap+(front-v)*time-.5*accelerating*time*time>7)advance=true
     }
    }
    for(const t of this.trams)if(t.active&&Math.abs(t.s-p.s)<60){through=false;advance=false}
    if(through){this.lane=far;this.hold=1.6;this.cityGoal=null;this.cityStaged=true;return false}
    if(advance&&bridgeBlockers===1&&gap>Math.max(12,5+1.32*Math.max(0,v-front))){this.weavePush=true;this.cityGoal=null;return false}
   }
  }
  if(city&&this.cityGoal!==null){
   if(!tight&&clear(this.cityGoal)&&Math.abs(this.cityGoal-i)===1)next=this.cityGoal;
   this.cityGoal=null;
  }
  if(next===i&&!tight){
   if(blocked){
    if(clear(i+1))next=i+1;
    if(clear(i-1)&&(next===i||gaps[i-1]>gaps[next]))next=i-1
   }else if(clear(i-1)&&gaps[i-1]>near+7){
    // Avoid an immediate return into the next slow group if the
    // current city stripe continues and has a substantially longer run.
    const steady=city&&w.split>.35&&!ringReturn(p.s+Math.max(250,v*10))&&
      width(p.s+Math.max(90,4*v)).n===w.n;
    if(!steady||gaps[i-1]>near+2.7*v||gaps[i-1]>=gaps[i]-12)next=i-1
   }
  }
  if(next===i&&blocked&&city){
   // Retain the existing NPC/tram/rear-quarter occupancy checks for both
   // stages. The first stripe need not itself be a faster lane: it is
   // only a passage to the checked empty lane. If its game gap is small,
   // let that gap grow rather than cycling horn/flash in a locked queue.
   const later=width(p.s+Math.max(34,v*2.6));
   const goal=[i+2,i-2].find(n=>clear(n)&&n<later.n);
   if(goal!==undefined){
    const bridge=i+Math.sign(goal-i),room=gaps[bridge];
    if(Math.abs(laneD(w,bridge)-laneD(w,i))>2.65&&bridge<ahead.n){
     if(!tight&&room>9+v*.5){next=bridge;this.cityGoal=goal;this.cityRoom=0;this.cityStaged=true}
     else if(Number.isFinite(room)&&actor?.active&&actor.dir>0&&!actor.dynamic&&!actor.street)
      this.cityRoom=clamp(10.4+.22*v+Math.max(0,gap-room),10.4,20)
    }
   }
  }
  if((i===next||i===w.n-1&&gaps[next]<52)&&blocked&&shared&&this.leadActor?.active&&this.leadActor.dir>0&&!this.leadActor.dynamic&&gap<near){
   // Transition one stripe at a time. If both forward lanes queue, make
   // room behind them before moving sideways; never drive through a pair.
   const last=w.n-1,actors=this.urbanQueue;
   actors.length=0;this.urbanHead=0;
   for(const a of cars){
    if(!a.active||a.street||a.dir<0||a.dynamic)continue;
    const ds=a.s-p.s,aw=width(a.s);
    if(ds>0&&ds<52&&a.d>aw.c&&a.speed<27){actors.push(a);this.urbanHead=Math.max(this.urbanHead,ds+a.len*.5)}
   }
   if(actors.length&&borrowRun(p.s,Math.max(30,this.urbanHead+26,v*3))&&this.urbanWindow(p,w,v,cars)){
    if(i===last&&gap>2.8){this.urban='pass';return false}
    if(i<last&&gaps[i+1]>4.2+v*.5&&gap>4.5){next=i+1;this.cityStaged=true}
    else if(i<last)this.cityRoom=clamp(13+Math.max(0,gap-gaps[i+1]),13,22)
   }
  }
  if(i===next)return blocked;
  this.lane=next;this.hold=.95;
  return false
 }
 // Undivided road. Plan past a group if a return between the next two
 // bumpers would overlap either one. Never require an empty forward lane.
 convoy(p,w,v,cars,lead,allowSlot=true){
  const group=this.urbanQueue;
  group.length=0;group.push(lead);
  let head=lead.s+lead.len*.5,truncated=false;
  for(;;){
   let next=null,nearest=Infinity;
   for(const a of cars){
    if(!a.active||a.street||a.dir<0||a.s<=p.s||group.includes(a))continue;
    const tail=a.s-a.len*.5;
    if(tail<nearest){nearest=tail;next=a}
   }
   if(!next||nearest-head>19+1.55*Math.max(0,v+5-next.speed))break;
   if(next.dynamic)return false;
   // A long game platoon may still leave a real earlier return slot.
   // Retain the next body as the slot boundary; do not approve a full
   // truncated pass, and preserve the existing live return checks.
   if(head-p.s>195){group.push(next);truncated=true;break}
   group.push(next);head=Math.max(head,next.s+next.len*.5)
  }
  this.slot=null;
  this.urbanHead=head-p.s;
  const span=this.urbanHead+Math.max(36,v*2.7);
  if(!truncated&&borrowRun(p.s,span)&&this.urbanWindow(p,w,v,cars))return true;
  // A shorter pass can still end in a real opening between groups.
  // Reserve the next bumper now, allowing for the two NPCs' relative pace.
  while(allowSlot&&group.length>1){
   const next=group.pop(),last=group[group.length-1];
   const room=next.s-last.s-(next.len+last.len)*.5+Math.min(0,next.speed-last.speed)*5;
   // The slow fictional queue can safely contain several short physical
   // return slots; don't demand the same reserve as a fast pass. The
   // live return envelope, predicted opposing traffic and slot speed
   // ceiling still have to agree.
   const reserve=v<9&&next.speed<7&&last.speed<7?17.5:26;
   if(room<reserve+Math.max(0,v-next.speed)*.45||next.speed<last.speed-1)continue;
   if(!borrowRun(p.s,last.s-p.s+Math.max(45,v*3)))continue;
   if(this.urbanWindow(p,w,v,cars)){this.slot=next;return true}
  }
  return false
 }
 // Build once per phrase, never per frame. Positive entries are beam pulses,
 // negative entries are horn lengths; zero denotes a quiet interval.
 cuePhrase(){
  const rand=()=>{this.cueSeed=(Math.imul(this.cueSeed,1664525)+1013904223)>>>0;return this.cueSeed/4294967296};
  const range=(a,b)=>a+(b-a)*rand(),phrase=[],flashes=4+Math.floor(rand()*4);
  for(let i=0;i<flashes;i++){
   phrase.push([1,range(.115,.145)],[0,i===flashes-1?range(.30,.48):range(.225,.285)])
  }
  const notes=2+Math.floor(rand()*2),accent=Math.floor(rand()*notes);
  for(let i=0;i<notes;i++){
   phrase.push([-1,i===accent?range(.48,.88):range(.15,.31)],[0,i===notes-1?range(.95,1.75):range(.17,.39)])
  }
  return phrase
 }
 signal(blocked,dt){
  this.honk=false;
  this.cooldown=Math.max(0,this.cooldown-dt);
  if(!blocked){
   if(this.cuePlan)this.cooldown=.42;
   this.cuePlan=null;this.cueLeft=0;this.cueIndex=0;this.hornSeconds=0;this.flash=false;
   return
  }
  if(!this.cuePlan&&this.cooldown>0)return;
  if(this.cueLeft<=0){
   if(!this.cuePlan||this.cueIndex===this.cuePlan.length){this.cuePlan=this.cuePhrase();this.cueIndex=0}
   const [kind,seconds]=this.cuePlan[this.cueIndex++];
   this.flash=kind===1;this.honk=kind===-1;this.hornSeconds=this.honk?seconds:0;
   this.cueLeft+=seconds
  }
  this.cueLeft-=dt
 }
 // Read the guide's cached lane samples. A station is two map metres;
 // the driven arc can be much shorter on the inside of a tight corner.
 preview(m,v){
  const {x,z,distance}=this.path;
  const i=clamp(Math.floor(m*.5),0,x.length-2);
  const wet=this.route.wetness||0;
  const grip=this.route.winter?.47:1-.22*wet;
  const horizon=clamp(38+v*v/(10*grip),70,400);
  const reserve=1.8+v*.43;
  let limit2=Infinity;
  for(let j=i;j<x.length-1;j+=2){
   const ahead=distance[j]-distance[i];
   if(ahead>horizon)break;
   const a=Math.max(0,j-3),b=Math.min(x.length-1,j+3);
   const ax=x[j]-x[a],az=z[j]-z[a],bx=x[b]-x[j],bz=z[b]-z[j];
   const area=2*Math.abs(ax*bz-az*bx);
   if(area<.0001)continue;
   const chord2=(ax+bx)**2+(az+bz)**2;
   const radius=Math.sqrt((ax*ax+az*az)*(bx*bx+bz*bz)*chord2)/area;
   const cap2=Math.max(m<PORT?164:10,(m<PORT?9.5:4.8)*radius)+11*Math.max(0,ahead-reserve);
   if(cap2<limit2)limit2=cap2
  }
  this.curve=Math.sqrt(grip*limit2)
 }
 // Use a signed route arc, not one handbrake tick at the apex. Keep
 // the slide alive across the curve, then unwind into the following arc.
 readArc(p,v){
  const s=p.s,h=p.h;
  const reach=clamp(10+.76*v,15,31);
  const ahead=this.route.at(s+reach).h,near=this.route.at(s+reach*.46).h;
  const behind=this.route.at(Math.max(0,s-8)).h;
  const lead=angle(ahead-h),now=angle(near-behind);
  const turn=Math.abs(now)>Math.abs(lead)?now:lead;
  this.arc=Math.abs(turn)>(this.arc?.085:.133)?turn:0
 }
 drive(car,p,dt,cars,gap=Infinity,lead=0,trams=[]){
  this.trams=trams;
  const v=Math.hypot(car.speed,car.lateralSpeed),port=p.s>=PORT,m=port?progress(p):p.s;
  if(m>=FINISH-16)return null;
  const w=port?null:width(m);
  // NPCs still occupy the quay after the steering path changes to
  // approach(). Track their actual positions until the fleet despawns.
  if(!port||m<=LENGTH+103){
   this.corridor(car,p,w||width(p.s),cars,gap,lead);
   gap=this.gap;lead=this.front
  }
  if(m>=this.best+2){this.best=m;this.stale=0}
  this.stale+=dt;
  this.stalled=v<.7?this.stalled+dt:0;
  if(gap<10&&v<1.5){
   this.wait+=dt;this.stale=this.stalled=0;
   if(this.wait>75)return null
  }else this.wait=0;
  if(this.stalled>3.5||this.stale>6)return null;
  this.hold-=dt;this.scan-=dt;this.entry-=dt;this.lock-=dt;
  if(this.scan<=0){
   this.scan+=.1;
   const here=port?approach(this.route,m):p;
   const outside=port?Math.hypot(car.x-here.x,car.z-here.z)>8:p.d<w.l-2||p.d>w.edge+2;
   this.lost=outside||Math.cos(car.heading-here.h)<-.1?this.lost+1:0;
   if(this.lost>=5)return null;
   this.preview(m,v);
   if(!port)this.readArc(p,v);else this.arc=0;
   // Swing out before the apex and use the inside of a free carriageway.
   // This is a steering target only. Never reserve another occupied lane.
   const empty=w&&w.fw>=4.8&&!this.urban&&!this.borrow&&!this.lane&&!this.route.winter&&
     gap>Math.max(46,v*3)&&!cars.some(a=>a.active&&(a.dir>0||a.dynamic||a.street)&&a.s>p.s-11&&a.s<p.s+Math.max(55,v*3.1)&&a.d>w.c-2)&&
     !trams.some(a=>a.active&&Math.abs(a.s-p.s)<85);
   const coming=empty?angle(this.route.at(m+clamp(v*2.65,32,63)).h-p.h):0;
   this.sweep=empty&&(this.arc||Math.abs(coming)>.24)?1:0;
   const priorLane=this.lane;
   this.blocked=!port&&this.chooseLane(p,w,v,cars,gap,lead);
   // Winter queue exit: anticipate the residual sideways motion only on
   // the last lane change after overtaking a pair of crawling game cars.
   if(priorLane&&!this.lane&&this.route.winter&&w?.tract&&(w.n===3||w.n===4&&p.s<this.fourSweepEnd)&&w.split>.35){
    let slow=0;
    for(const a of cars)if(a.active&&a.dir>0&&!a.street&&a.speed<3&&a.s<p.s&&a.s>p.s-100&&++slow===2){
     this.winterReturn=2.8;break
    }
   }
  }
  if(this.backOut){
   this.stale=this.stalled=0;this.signal(false,dt);
   return {steer:0,throttle:car.speed> -2.35?.65:0,brake:car.speed>.25?.75:0,handbrake:0,reverse:true}
  }
  const room=gap-Math.max(this.blocked&&lead<1?8.3:this.passSpace?7.9:2.5,this.cityRoom)-.35*v;
  // Distinguish cruising behind a moving group from an actual stop.
  const a=this.leadActor;
  const cruise=w&&w.n===1&&w.nb===1&&!this.urban&&!this.arc&&this.curve>v+3&&
    lead>7&&a?.active&&!a.dynamic&&!a.street&&a.dir>0&&a.a>-.45&&
    !this.route.winter&&!this.route.wetness;
  const slowQueue=cruise?clamp((12.5-lead)/1.5,0,1):0;
  const closing=Math.sqrt(lead*lead+(this.route.winter?5:12+4*slowQueue)*Math.max(0,room));
  const traffic=Math.max(0,Math.min(lead+room/.93,closing));
  // Keep the normal acceleration ceiling while separating from one moving leader.
  const leaving=w?.sovietShift!==undefined&&this.urban==='pass'&&a?.active&&a===this.urbanQueue[0]&&
    lead>10&&a.a>-.45&&gap>6+Math.max(0,v-lead)*1.25;
  const advance=leaving?v+1:this.weavePush&&this.leadActor?.active&&lead>2&&gap>Math.max(11,5+1.25*Math.max(0,v-lead))?v+3:0;
  // Keep enough space for the return while overtaking the first group.
  let ceiling=this.urban.startsWith('shoulder')?this.shoulderHazard?0:Math.min(8.5,Math.sqrt(Math.max(0,this.shoulderEnd-p.s-3)*3.1)):MAX;
  if(this.slot?.active&&this.urban&&this.slot.s>p.s){
   const slot=this.slot,room=slot.s-p.s-2.31-slot.len*.5;
   ceiling=slot.speed+clamp((room-7)/2.1,0,MAX)
  }
  const target=Math.min(ceiling,MAX,this.curve,Math.max(traffic,advance));
  this.signal(this.blocked&&gap<21+v*.99+Math.max(0,v-lead)*2,dt);
  const open=!port&&!this.urban&&v>7&&!car._flight&&gap>(lead>v-4?2.5+.18*v:4+.54*v)&&!this.borrow;
  if(!this.arc)this.bend=0;
  if(open&&this.arc&&this.lock<=0&&Math.sign(this.arc)!==this.bend){
   this.bend=Math.sign(this.arc);this.entry=.36;this.lock=.86
  }
  const want=open&&this.arc?Math.sign(this.arc)*clamp(.32+.44*Math.abs(this.arc),.37,.59):0;
  const alongside=this.alongside;
  const atEdge=w&&open&&this.arc&&p.d>w.r-2.02&&!this.lane;
  const yaw=want*(this.lane>=2&&this.nearby?.32:alongside&&this.arc>0?.51:atEdge?.48:this.nearby?.77:1)*(this.route.winter?.73:1);
  this.drift+=clamp(yaw-this.drift,-1.42*dt,1.42*dt);
  this.grip+=clamp((open&&this.arc?1:0)-this.grip,-2.15*dt,5*dt);
  // Arcade momentum assistance already follows the game path during a
  // visible drift. On a gentle high-speed bend the steering column can
  // reach its limit before that drift activates. Blend the same bounded
  // correction in only for an empty-lane tracking error; do not initiate
  // a handbrake flick, snap the car to the path, or affect normal pilot.
  const error=w&&!this.borrow&&!this.urban?Math.abs(p.d-laneD(w,Math.min(this.lane,w.n-1))):0;
  const merging=this.cityStaged&&w&&this.lane>0&&width(m+Math.max(32,v*2.2)).c>w.c+.25;
  const trackingWeight=Math.max(clamp((v-35)/9,0,1),merging?clamp((v-8)/6,0,1):0);
  const tracking=open&&!this.arc&&!this.nearby&&w?trackingWeight*clamp((error-.35)/.95,0,1):0;
  if(!open||this.nearby||!w||this.borrow)this.tracking=0;
  else this.tracking+=clamp(tracking-this.tracking,-4.2*dt,4.2*dt);
  this.wide+=clamp(this.sweep-this.wide,-3.2*dt,1.55*dt);
  const slide=this.grip;
  const handbrake=open&&this.entry>0?clamp(Math.min(.36-this.entry+dt,this.entry)/.09,0,1):0;
  const dist=this.path.distance;
  const i=clamp(Math.floor(m*.5),0,dist.length-2);
  // Unwind earlier while steering from rest into an open passing lane.
  const extra=w&&this.urban==='pass'&&w.n===1?clamp((8-v)*.4,0,1.9):0;
  const look=extra+dist[i]+(dist[i+1]-dist[i])*(m*.5-i)+1.4+v*(.62-.19*slide);
  let j=i;
  while(j<dist.length-2&&dist[j+1]<look)j++;
  const s=2*(j+clamp((look-dist[j])/Math.max(.01,dist[j+1]-dist[j]),0,1));
  const dest=s>=PORT?null:width(s);
  let q;
  if(!dest)q=approach(this.route,s);
  else{
   let d=this.urban==='pass'?urbanLine(dest):this.urban==='shoulder-pass'?shoulderLine(dest):laneD(dest,Math.min(this.lane,dest.n-1));
   if(slide&&!this.nearby&&!alongside&&!this.borrow&&!this.urban){
    d+=slide*(clamp(d+Math.sign(this.arc)*.84,dest.c+1.63,dest.r-1.63)-d)
   }
   if(alongside&&slide&&this.arc>.55&&this.lane&&!this.urban&&dest.split<.02){
    // Leave room for the nose on tight right turns beside another car.
    d-=slide*Math.min(.68,Math.abs(this.arc)*.9,Math.max(0,d-dest.c-1.09))
   }
   if(slide&&dest.split>.02&&!this.urban&&dest.fw>4.8){
    d+=slide*(clamp(d,dest.c+2.18,dest.r-2.18)-d)
   }
   // During a slide the front corner reaches well beyond the tyre.
   // Keep the outside of the chassis on the surface, even where an
   // adjacent vehicle restricts the wider turn-in. No speed penalty.
   if(!this.urban&&this.arc&&(open||v>4&&gap>26&&!this.lane&&!this.nearby)){
    const nose=this.arc>0?Math.abs(this.arc):0;
    const inset=dest.fw<4.2?Math.min(dest.fw*.5+.27,2.1):
      (alongside&&!this.lane&&dest.split>.02&&dest.n>1?1.95:2.48)+clamp((nose-.45)*.7,0,.72);
    const left=dest.nb===0?dest.l+(this.lane>=2&&this.nearby?1.87:2.28):dest.n===1?dest.l+2.03:dest.c+(dest.split>.02?2.23:1.12);
    d=clamp(d,Math.min(left,dest.r-inset),dest.r-inset)
   }
   if(this.winterReturn>0){
    this.winterReturn-=dt;
    if(!w?.tract||this.lane||this.arc||this.urban||!(w.n===3||w.n===4&&p.s<this.fourSweepEnd)||!this.route.winter)this.winterReturn=0;
    else if(p.d>w.drive-1.9){
     const lateral=car.vx*p.rx+car.vz*p.rz;
     d-=clamp(.42*(p.d-w.drive)+.55*lateral,0,1.3)
    }
   }
   if(w&&!this.route.winter&&!this.lane&&!this.urban&&!this.arc&&p.d>w.drive-.25&&w.n>1){
    const lateral=car.vx*p.rx+car.vz*p.rz;
    if(lateral>1.25||p.d>w.drive+.1)d-=clamp(.34*(p.d-w.drive)+.26*lateral,0,.92)
   }
   if(this.wide&&!this.urban&&!this.lane&&!this.nearby){
    const across=dest.drive-dest.c-(dest.n>1?2.55:2.33);
    const depth=this.arc<0?2.85:this.arc>0?1.83:2.55;
    d+=this.wide*(dest.drive-clamp(depth,0,Math.max(0,across))-d)
   }
   // A two-stripe sweep carries lateral momentum past the nominal
   // centre. Wind off the steering a little early next to a real median.
   if(w&&this.cityStaged&&this.lane>=2&&dest.split>.02&&dest.n===this.lane+1){
    const toward=clamp((laneD(w,0)-p.d-2)/2.5,0,1);
    d+=.72*toward*clamp((p.d-laneD(w,this.lane)+1)/2,0,1)
   }
   q=this.route.at(s,d)
  }
  const sn=Math.sin(car.heading),cs=Math.cos(car.heading);
  const dx=q.x-car.x+(1-slide)*1.3255*sn,dz=q.z-car.z-(1-slide)*1.3255*cs;
  const slip=Math.atan2(car.lateralSpeed,Math.max(.5,car.speed));
  const travel=car.heading+slip;
  const steerAxis=travel-slip*.6*(1-slide);
  const k=2*(dx*Math.cos(steerAxis)+dz*Math.sin(steerAxis))/Math.max(1,dx*dx+dz*dz);
  const aim=Math.atan((2.651+.0032*v*v)*k)/Math.max(.01,car.steerLimit);
  const counter=clamp(slip*1.8-car.yawRate*.2,-.72,.72);
  const steer=clamp(aim*(1-.67*slide)+counter+this.bend*.5*handbrake,-1,1);
  const hold=lead<.2&&(gap<2.7||this.blocked&&gap<8.7&&v<.45);
  const brake=Math.max(hold?.65:0,clamp((v-target)*.29,0,1));
  // Ease off ahead of a moving queue if the pass is blocked.
  // Keep the full pedal for a clear slot or an ongoing overtake.
  let coast=cruise&&this.blocked&&v>lead+3?clamp((target-v)/6,0,1):1;
  if(this.urban==='return'&&w?.n===1&&v>12&&this.urbanQueue.every(a=>!a.active||a.s<p.s)){
   for(const a of cars){
    if(!a.active||a.street||a.dir<0||a.s<=p.s||a.s>p.s+120)continue;
    if(v>a.speed+2&&a.s-p.s<14+v*.45+(v*v-a.speed*a.speed)/10){coast=0;break}
   }
  }
  const throttle=brake||!target?0:coast*clamp((target-v)*.75+.12+.56*slide,0,1);
  this.speed=v;
  this.vector=travel;
  this.rate=clamp(k*v,-2.25,2.25);
  this.go=throttle;
  return {steer,throttle,brake,handbrake,reverse:false}
 }
 // Fictional arcade handling. Steer the momentum and body yaw separately
 // during a slide. Bounded changes only; the physics integrator still owns
 // position and heading, and all contacts run *after* this step.
 slideStep(car,dt){
  const mix=Math.max(this.grip,this.tracking);
  if(!mix||car._flight||car.overturned||car.wheelMask||car.speed<4)return;
  const speed=Math.hypot(car.vx,car.vz),travel=Math.atan2(car.vx,-car.vz);
  const turn=angle(this.vector+this.rate*dt-travel);
  const direction=travel+clamp(turn*mix,-32*dt/speed,32*dt/speed);
  const velocity=speed+clamp(this.speed+this.go*1.9*dt-speed,0,7.4*dt)*this.go*this.grip;
  const goal=this.rate+clamp(angle(direction+this.drift-car.heading)*9,-1.95,1.95);
  car.yawRate+=clamp((goal-car.yawRate)*mix,-12*dt,12*dt);
  car.vx=velocity*Math.sin(direction);car.vz=-velocity*Math.cos(direction);
  car.speed=velocity*Math.cos(direction-car.heading);
  car.lateralSpeed=velocity*Math.sin(direction-car.heading)
 }
}
