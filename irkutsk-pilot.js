import {angle,clamp,FINISH,width} from './route.js';
import {PORT,approach,progress} from './port-road.js';
import {twoLaneTract} from './road-edge.js';

const MAX=200/3.6;
const laneD=(w,i)=>w.drive-Math.min(i*3.48,Math.max(0,w.fw-3.63));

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
  this.route=route;
  const w=width(p.s);
  this.lane=clamp(Math.round((w.drive-p.d)/3.48),0,w.n-1);
  this.borrow=null;this.blocked=this.honk=this.flash=false;this.beat=this.cooldown=0;
  this.gaps=[0,0,0,0];
  this.scan=this.hold=this.lock=this.pulse=this.bend=0;
  this.stalled=this.lost=this.stale=0;
  this.best=progress(p)
 }
 // Sample neighbouring traffic with the same 8 Hz timer as the corner preview.
 // Reserve both lanes for a changing NPC and the rear quarter for a faster one.
 chooseLane(p,w,v,cars,gap,front){
  this.lane=Math.min(this.lane,w.n-1);
  const i=this.lane,near=14+v*.76;
  const blocked=gap<near+Math.max(0,v-front)*2&&front<Math.min(this.curve,MAX)-.6;
  if(this.borrow){
   const a=this.borrow,ds=a.s-p.s;
   // The NPC may accelerate or the stream may change after commitment.
   // Fall back while still behind, never steer through the lead vehicle.
   const abort=ds>8+a.len*.5&&(a.dynamic||v<a.speed-1||
    cars.some(b=>b.active&&b.dir<0&&b.s>p.s-8&&b.s-p.s<15+4*(b.speed+v)));
   if(!a.active||ds< -7-a.len*.5||!twoLaneTract(p.s)||abort){
    this.borrow=null;this.hold=1.45
   }
   return false
  }
  if(this.hold>0)return false;
  if(Math.abs(p.d-laneD(w,i))>.92)return blocked&&v<.5&&gap<3.1;
  if(this.curve<18||gap<7.8&&v<1)return blocked;
  if(w.n===1){
   if(blocked&&twoLaneTract(p.s)&&!this.route.winter&&v>=front-.5)
    this.borrow=this.clearPass(p,v,cars,gap);
   return blocked&&!this.borrow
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
  // A shared taper, tram or junction gate is not a passable lead car.
  if(blocked&&gaps[i]>=near)return true;
  const ahead=width(p.s+Math.max(22,v*2));
  const clear=n=>n>=0&&n<w.n&&n<ahead.n&&gaps[n]>near&&
   Math.abs(laneD(w,n)-laneD(w,i))>2.65;
  let next=i;
  if(blocked){
   if(clear(i+1))next=i+1;
   if(clear(i-1)&&(next===i||gaps[i-1]>gaps[next]))next=i-1
  }else if(clear(i-1)&&gaps[i-1]>near+12)next=i-1;
  if(i===next)return blocked;
  this.lane=next;this.hold=1.35;
  return false
 }
 // Only borrow the other half of an undivided two-lane stretch. The game's
 // traffic stream adds new cars at +462 m, so keep the full manoeuvre inside
 // that visible window, including the approaching stream and our return.
 clearPass(p,v,cars,gap){
  if(gap<7.8||this.curve<v+2)return null;
  let lead=null,room=Infinity;
  for(const a of cars){
   if(!a.active||a.s<=p.s||a.dir<0||a.street)continue;
   const d=a.s-p.s-2.31-a.len*.5;
   if(d<room){lead=a;room=d}
  }
  if(!lead||lead.dynamic||Math.abs(room-gap)>.1)return null;
  const gain=Math.max(0,v-lead.speed),span=room+lead.len+10;
  // Allow for an accelerating start after an oncoming car clears the queue.
  const seconds=1.9+2*span/(gain+Math.sqrt(gain*gain+2.6*span));
  const end=p.s+(v+seconds)*seconds;
  if(end+34*seconds>p.s+448||!twoLaneTract(end))return null;
  for(let s=p.s+16;s<end+16;s+=16)
   if(Math.abs(angle(this.route.at(s).h-p.h))>.13)return null;
  for(const a of cars){
   if(!a.active||a===lead||a.s<p.s-8)continue;
   if(a.dir<0?a.s<end+Math.max(34,a.speed)*seconds+14:a.s<end+22)return null
  }
  return lead
 }
 // One bounded horn envelope per cycle. The second flash is silent.
 signal(blocked,dt){
  this.cooldown-=dt;
  if(!blocked){this.honk=this.flash=false;this.beat=1;return}
  if(this.cooldown<=0){this.honk=true;this.beat=0;this.cooldown=1.35}
  this.flash=this.beat<.22||this.beat>.36&&this.beat<.58;
  this.beat+=dt
 }
 // Read the guide's cached lane samples. A station is two map metres;
 // the driven arc can be much shorter on the inside of a tight corner.
 preview(m,v){
  const {x,z,distance}=this.path;
  const i=clamp(Math.floor(m*.5),0,x.length-2);
  const wet=this.route.wetness||0;
  const grip=this.route.winter?.47:1-.22*wet;
  const horizon=clamp(30+v*v/(7*grip),65,380);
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
   const cap2=Math.max(10,4.8*radius)+8*Math.max(0,ahead-reserve);
   if(cap2<limit2)limit2=cap2
  }
  this.curve=Math.sqrt(grip*limit2)
 }
 drive(car,p,dt,cars,gap=Infinity,lead=0){
  const v=Math.max(0,car.speed),port=p.s>=PORT,m=port?progress(p):p.s;
  if(m>=FINISH-16)return null;
  if(m>=this.best+2){this.best=m;this.stale=0}
  this.stale+=dt;
  this.stalled=v<.7?this.stalled+dt:0;
  // A queue or crossing tram can outlast the wheelspin watchdog.
  // Traffic.lead follows the nominal forward lane even across the centre.
  // Release only this matched bumper after clearing it sideways, never a gate.
  const a=this.borrow;
  if(a?.active&&a.s>=p.s&&Math.abs(a.d-p.d)>2.55&&
     Math.abs(Math.max(0,a.s-p.s-2.31-a.len*.5)-gap)<.1&&lead===a.speed)gap=Infinity;
  if(gap<10&&v<1.5){
   this.wait+=dt;this.stale=this.stalled=0;
   if(this.wait>75)return null
  }else this.wait=0;
  if(this.stalled>3.5||this.stale>6)return null;
  // Use the actual lead query (including occupied junctions and trams).
  // A shrinking gap must be able to pull us below the speed of the leader.
  const front=Math.max(0,lead);
  // Leave space to steer around a stopped queue as soon as a lane opens.
  const room=gap-(this.blocked&&front<1?8.3:2.5)-.42*v;
  const approachSpeed=Math.sqrt(front*front+(this.route.winter?3.6:8)*Math.max(0,room));
  const traffic=Math.max(0,Math.min(front+room/1.1,approachSpeed));
  this.hold-=dt;this.lock-=dt;this.pulse-=dt;this.scan-=dt;
  if(this.scan<=0){
   this.scan+=.125;
   const here=port?approach(this.route,m):p,w=port?null:width(m);
   const outside=port?Math.hypot(car.x-here.x,car.z-here.z)>8:p.d<w.l-2||p.d>w.edge+2;
   this.lost=outside||Math.cos(car.heading-here.h)<-.1?this.lost+1:0;
   if(this.lost>=5)return null;
   this.preview(m,v);
   this.blocked=!port&&this.chooseLane(p,w,v,cars,gap,front);
   const s=m+clamp(5+v*.54,6,32);
   const ahead=s>=PORT?approach(this.route,s):this.route.at(s,0);
   const turn=angle(ahead.h-here.h);
   if(Math.abs(turn)<.036)this.bend=0;
   // One short flick per bend, with a fresh entry on the other half of an S.
   const clear=gap>v*.65+1.5&&traffic>=v;
   // On a compressed inside arc the normal entry window closes before
   // turn-in. Give the rear tyres a shorter tug without dropping foot brake.
   const tight=this.curve<6&&v>5.3&&v<9&&Math.abs(turn)>.36;
   if(clear&&!car._flight&&(tight||v>7&&v<Math.min(this.curve+.6,14))&&
      Math.abs(turn)>.225&&this.lock<=0&&Math.sign(turn)!==this.bend){
    this.bend=Math.sign(turn);
    // Let the virtual steering column load up before releasing the rear tyres.
    // Shorten the pulse at speed and on snow. Never inject yaw or velocity.
    this.trim=tight;
    const duration=tight?.15:Math.min(.363,.292+Math.abs(turn)*.30);
    this.duration=this.pulse=duration*Math.min((14/v)**1.42,1.05)*(this.route.winter?.68:1);
    this.lock=1.02
   }
  }
  this.signal(this.blocked&&gap<14+v*.76+Math.max(0,v-front)*2,dt);
  // Aim along the lane in arc length, including the compressed inside arc.
  const dist=this.path.distance;
  const i=clamp(Math.floor(m*.5),0,dist.length-2);
  const look=dist[i]+(dist[i+1]-dist[i])*(m*.5-i)+1.4+v*.62;
  let j=i;
  while(j<dist.length-2&&dist[j+1]<look)j++;
  const s=2*(j+clamp((look-dist[j])/Math.max(.01,dist[j+1]-dist[j]),0,1));
  const w=s>=PORT?null:width(s);
  const q=w?this.route.at(s,this.borrow?w.opposite:laneD(w,Math.min(this.lane,w.n-1))):approach(this.route,s);
  const sn=Math.sin(car.heading),cs=Math.cos(car.heading);
  const dx=q.x-car.x+1.3255*sn,dz=q.z-car.z-1.3255*cs;
  const slip=Math.atan2(car.lateralSpeed,Math.max(4,v));
  const travel=car.heading+slip*.4;
  const k=2*(dx*Math.cos(travel)+dz*Math.sin(travel))/Math.max(1,dx*dx+dz*dz);
  const aim=Math.atan((2.651+.0032*v*v)*k)/Math.max(.01,car.steerLimit);
  // Ease both ends of the pull. End it early once the car is sliding;
  // steering returns to the existing slip correction and route target.
  const ramp=.055;
  if(traffic<v||car._flight||v<5||Math.abs(slip)>.26||Math.abs(car.yawRate)>1.55)this.pulse=0;
  else if(!this.bend||Math.abs(slip)>.19||Math.abs(car.yawRate)>1.3)this.pulse=Math.min(this.pulse,ramp);
  const handbrake=this.pulse>0?Math.min(1,(this.duration-this.pulse+dt)/ramp,this.pulse/ramp):0;
  const flick=this.bend*.4*handbrake;
  const catchSlide=clamp(slip*1.8-car.yawRate*.2,-.52,.52);
  const target=Math.min(MAX,this.curve,traffic);
  const hold=front<.2&&(gap<2.7||this.blocked&&gap<8.7&&v<.45);
  // The parked hold is a minimum, never a reduction of an existing stop.
  const brake=Math.max(hold?.65:0,handbrake>0&&!this.trim?0:clamp((v-target)*.29,0,1));
  const throttle=brake||!target?0:clamp((target-v)*.75+.12,0,1);
  return {steer:clamp(aim+flick+catchSlide,-1,1),throttle,brake,handbrake,reverse:false}
 }
}
