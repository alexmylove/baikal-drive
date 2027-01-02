import {angle,clamp,mix,rng,width} from './route.js';
import {sideRoads} from './geo/side-roads.js';

// A branch is a measured, directed centreline offset to the actual right
// lane by tools/side-roads.py. Through traffic stays on the cross street.
// Turning traffic follows a tangent arc to the carriageway, then joins
// the same car-following solver as the through traffic on that road.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=(a,b,t)=>({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t)});
const cache=new WeakMap();
const bay=s=>s>=22504&&s<64639;
const indexOf=(path,u)=>clamp(Math.floor(u/path.pitch),0,path.points.length-2);
function sample(points,step){
 let length=0;
 for(let j=0;j<points.length;j++){
  const p=points[j];
  if(j)length+=dist(points[j-1],p);
  p.u=length
 }
 const n=Math.max(2,Math.ceil(length/step)),pitch=length/n;
 const result=[];
 let k=0;
 for(let i=0;i<=n;i++){
  const u=i*pitch;
  while(k<points.length-2&&points[k+1].u<u)k++;
  const a=points[k],b=points[k+1];
  result.push({...point(a,b,clamp((u-a.u)/(b.u-a.u||1),0,1)),u})
 }
 return result
}
function branch(r,row,id){
 const [station,merge,kmh,name,ways,path]=row;
 const raw=[];
 for(let i=0;i<path.length;i+=2)raw.push({x:path[i],z:path[i+1]});
 let line=sample(raw,1.3);
 let handover=Infinity;
 if(merge){
  let j=line.length-1,p,w;
  while(j>3){
   p=r.past(line[j].x,line[j].z);
   w=width(p.s);
   if((merge===1?p.d-w.r:w.l-p.d)>6.95)break;
   j--
  }
  const a=line[j],v=line[j-3],len=dist(v,a)||1;
  const fx=(a.x-v.x)/len,fz=(a.z-v.z)/len;
  const dot=clamp(fx*p.fx+fz*p.fz,-.8,.8);
  const side=merge===1?p.d-w.drive:w.l+1.81-p.d;
  handover=p.s+dot*side/Math.sqrt(1-dot*dot)+merge*10.47;
  w=width(handover);
  const end=r.at(handover,merge>0?w.drive:w.sovietOuter??w.l+Math.min(w.back*.5,1.81));
  // Pass the lamp post on Лебедева-Кумача before turning towards
  // Советская. Allow for the outside corners of a 4.96 m SUV.
  const arm=clamp(dist(a,end)*.407,4.1,7.6)+(station===3598?.6:0);
  const b={x:a.x+fx*arm,z:a.z+fz*arm};
  const c={x:end.x-end.fx*merge*arm,z:end.z-end.fz*merge*arm};
  line.length=j+1;
  for(let i=1;i<=21;i++){
   const t=i/21,s=1-t;
   line.push({x:s*s*s*a.x+3*t*s*s*b.x+3*t*t*s*c.x+t*t*t*end.x,
              z:s*s*s*a.z+3*t*s*s*b.z+3*t*t*s*c.z+t*t*t*end.z})
  }
 }
 for(let pass=0;pass<4;pass++)line=line.map((v,i)=>!i||i===line.length-1?v:
  point(v,point(line[i-1],line[i+1],.5),.5));
 const points=sample(line,1.55),pitch=points[1].u,length=points.at(-1).u;
 let enter=Infinity,exit=-Infinity,lo=Infinity,hi=-Infinity;
 for(let i=0;i<points.length;i++){
  const v=points[i],a=points[Math.max(0,i-1)],c=points[Math.min(points.length-1,i+1)];
  const p=r.past(v.x,v.z),w=width(p.s);
  v.h=Math.atan2(c.x-a.x,a.z-c.z);v.s=p.s;v.d=p.d;v.y=p.y;
  if((!merge&&p.d>=w.l-1.6&&p.d<=w.r+1.6)||(merge&&(merge>0?p.d-w.r:w.l-p.d)<1.9)){
   enter=Math.min(enter,v.u);exit=v.u;
   lo=Math.min(lo,p.s);hi=Math.max(hi,p.s)
  }
 }
 if(!Number.isFinite(enter)||enter<15)throw Error('Missing intersection '+station);
 if(merge){points.at(-1).s=handover;points.at(-1).h=r.at(handover).h+(merge<0?Math.PI:0)}
 const tunnel=station===4602||station===4618;
 if(tunnel)for(const p of points)p.tunnel=true;
 const signal=tunnel?undefined:r.signals.filter(q=>Math.abs(q-station)<22).sort((a,b)=>Math.abs(a-station)-Math.abs(b-station))[0];
 for(let i=points.length-1;i>=0;i--){
  const v=points[i],a=points[Math.max(0,i-2)],b=points[Math.min(points.length-1,i+2)];
  const curve=Math.abs(angle(b.h-a.h))/Math.max(.5,b.u-a.u);
  v.pace=Math.min(kmh/3.6,Math.sqrt(1.94/(curve+.0001)),
   i===points.length-1?Infinity:Math.sqrt(points[i+1].pace**2+4.4*pitch))
 }
 return {id,name,ways,station,signal,tunnel,merge,handover,points,pitch,length,hold:enter-3.63,
         clear:tunnel?-1:exit+3.1,lo:lo-2.85,hi:hi+2.85}
}
// A cross street can intersect another branch well before it joins the
// route (Sedova and Kozhova). Find crossing points once on the sampled
// lane polylines. Distances below are local to the two independent paths.
function remoteJunctions(paths){
 const det=(x,z,u,v)=>x*v-z*u;
 for(const path of paths)path.conflicts=[];
 for(const a of paths)for(const b of paths){
  if(b.id<=a.id||Math.abs(a.station-b.station)>610)continue;
  for(let i=1;i<a.points.length;i++){
   const p=a.points[i-1],q=a.points[i],x=q.x-p.x,z=q.z-p.z;
   if(Math.abs(p.d)<16)continue;
   for(let j=1;j<b.points.length;j++){
    const u=b.points[j-1],v=b.points[j],dx=u.x-p.x,dz=u.z-p.z;
    if(Math.abs(dx)>4||Math.abs(dz)>4||Math.abs(u.y-p.y)>4.8)continue;
    const fx=v.x-u.x,fz=v.z-u.z,den=det(x,z,fx,fz);
    if(Math.abs(den)<.23)continue;
    const s=det(dx,dz,fx,fz)/den,t=det(dx,dz,x,z)/den;
    if(s<0||s>=1||t<0||t>=1)continue;
    const here=p.u+s*a.pitch,other=u.u+t*b.pitch;
    a.conflicts.push({path:b,here,other,yieldRight:den<0});
    b.conflicts.push({path:a,here:other,other:here,yieldRight:den>0})
   }
  }
 }
 return paths
}
export function sideNetwork(route){
 if(!cache.has(route))cache.set(route,remoteJunctions(sideRoads.map((row,id)=>branch(route,row,id))));
 return cache.get(route)
}
// Reserve planted verges outside the *real* side road. Some exits turn
// almost parallel to the main road, too far from a station-only cutout.
const verges=new WeakMap();
export function branchNear(route,x,z){
 let lookup=verges.get(route);
 if(!lookup){
  lookup=new Map();
  for(const path of sideNetwork(route))if(path.station>10650)for(const p of path.points){
   for(let a=Math.floor((p.x-3.85)/12);a<=Math.floor((p.x+3.85)/12);a++)
    for(let b=Math.floor((p.z-3.85)/12);b<=Math.floor((p.z+3.85)/12);b++){
     const key=a*100000+b;
     if(!lookup.has(key))lookup.set(key,[]);
     lookup.get(key).push(p)
    }
  }
  verges.set(route,lookup)
 }
 const points=lookup.get(Math.floor(x/12)*100000+Math.floor(z/12));
 if(points)for(const p of points)if((x-p.x)**2+(z-p.z)**2<3.85**2)return true;
 return false
}
function surface(r,v){
 if(!r.contacts?.world)return v.y;
 if(v.paving===undefined){
  const w=width(v.s);
  if(!v.tunnel&&v.d>=w.l&&v.d<=w.r)return v.y;
  const ground=r.surface(v.x,v.z,v.tunnel?v.y-7:undefined,v.s);
  if(ground.offroad)return r.contacts.world.paving(v.x,v.z);
  v.paving=ground.height
 }
 return v.paving
}
function location(path,u,route){
 const i=indexOf(path,u),a=path.points[i],b=path.points[i+1];
 const t=clamp((u-a.u)/path.pitch,0,1);
 const y0=surface(route,a),y1=surface(route,b);
 return {x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),h:a.h+t*angle(b.h-a.h),
         s:mix(a.s,b.s,t),d:mix(a.d,b.d,t),y:mix(y0,y1,t),
         slope:Math.atan2(y1-y0,path.pitch),pace:mix(a.pace,b.pace,t)}
}
const palette=[0xe8e8e4,0x434e57,0x242c38,0xc0c1c3,0xe5e5e0,0x446481,
 0x7b3537,0x3e424c,0xeee9e1,0x272b30,0x919ca5,0xaab3bd];
export class SideTraffic{
 constructor(host,create,signalState){
  this.host=host;this.r=host.route;this.signal=signalState;
  this.paths=sideNetwork(this.r);
  this.cars=palette.map((color,i)=>create([1,4,7,10].includes(i)?'suv':'sedan',color,20+i));
  this.actors=this.cars;
  this.reset(0)
 }
 reset(s){
  for(const v of this.cars){v.active=false;v.street=null}
  this.random=rng(391189+Math.floor(s/5));
  this.next=new Float64Array(this.paths.length);
  this.first=true;this.time=0;this.nextActor=0
 }
 densityChanged(before,after){
  for(let i=0;i<this.next.length;i++)if(this.next[i]>this.time)
   this.next[i]=this.time+(this.next[i]-this.time)*before/after
 }
 refresh(p,time){
  if(!this.host.density)return;
  this.time=time;
  const range=this.host.range,forward=Math.max(323*range.multiplier,Math.min(650,range.draw)+50),back=range.rear;
  const front=this.host.travelSign<0?back:forward,rear=this.host.travelSign<0?forward:back;
  const candidates=this.paths.filter(route=>route.station-p.s>=-rear&&route.station-p.s<=front&&time>=this.next[route.id]);
  // The same fixed feeder pool services the nearest real junctions first.
  candidates.sort((a,b)=>Math.abs(a.station-p.s)-Math.abs(b.station-p.s));
  let remote=this.cars.filter(v=>v.active&&v.street&&(v.street.path.station-p.s< -135||v.street.path.station-p.s>323)).length;
  for(const route of candidates){
   const {station:s,id}=route;
   const density=this.host.densityAt(s);
   const distance=s-p.s,extended=distance< -135||distance>323;
   if(extended&&remote>=(range.legacy<450?1:2))continue;
   const count=this.cars.filter(v=>v.active&&v.street?.path===route);
   const rural=bay(s),divided=s>=10650&&s<22504;
   const interval=(rural?35:divided?32:s>64639?26:route.merge?18:12)/density;
   if(!this.next[id]&&this.random()>Math.min(1,density*(rural?.39:divided?.47:s>64639?.55:.98))){
    this.next[id]=time+interval*(.28+this.random());continue
   }
   if(count.length>=2||count.some(v=>v.street.u<45))continue;
   let slot;
   for(let j=0;j<this.cars.length;j++){
    const v=this.cars[(this.nextActor+j)%this.cars.length];
    if(!v.active){slot=v;break}
   }
   if(!slot)break;
   const start=this.first&&Math.abs(distance)<305?
     Math.max(0,route.hold-22-this.random()*Math.min(104,route.hold*.6)):0;
   const pose=location(route,start,this.r);
   const exclusion=this.first?15:Math.min(220,Math.max(90,range.draw*.55));
   if(Math.hypot(pose.x-p.x-p.rx*p.d,pose.z-p.z-p.rz*p.d)<exclusion)continue;
   if(this.host.renderCars.some(v=>v.active&&Math.hypot(v.x-pose.x,v.z-pose.z)<12))continue;
   slot.dir=route.merge||1;
   const street={path:route,u:start,go:false,clear:false,style:.83+this.random()*.17};
   this.host.spawn(slot,pose.s,slot.dir<0,street);
   if(!slot.active)continue;
   this.nextActor=(this.cars.indexOf(slot)+1)%this.cars.length;
   slot.speed=Math.min(pose.pace*street.style*(this.r.winter?.79:.94),
    Math.sqrt(3.9*Math.max(0,route.hold-start)));
   this.position(slot);
   this.next[id]=time+interval*(.78+this.random()*.66);
   if(extended)remote++
  }
  this.first=false
 }
 position(v){
  const o=location(v.street.path,v.street.u,this.r);
  v.x=o.x;v.z=o.z;v.h=o.h;v.d=o.d;v.y=o.y;v.s=o.s;v.slope=o.slope;
  v.vx=Math.sin(o.h)*v.speed;v.vz=-Math.cos(o.h)*v.speed;
  v.poseS=o.s;v.pace=o.pace
  if(v.type==='trolley')v.wireS=v.street.path.start+v.dir*v.street.u
 }
 preview(v,distance){
  const {path,u}=v.street;
  const preview=d=>location(path,u+d,this.r);
  if(!distance||!v.dynamic||!path.merge||v.type==='trolley')return preview(distance);
  // A struck car follows with its own steering and inertia. Looking a
  // full car length through a right-angle entry cuts across the kerb.
  // Shorten the sightline and compensate rear-wheel offtracking in
  // proportion to wheelbase and the bend in the road ahead.
  const approach=clamp((u-path.hold+27)/16,0,1);
  const target=preview(distance*(1-.46*approach));
  const shift=-.25*v.base*approach*Math.sin(preview(8).h-preview(1).h);
  target.x+=Math.cos(target.h)*shift;
  target.z+=Math.sin(target.h)*shift;
  return target
 }
 canSpawn(s,dir){
  // The moving rear edge of the stream can pass over a junction
  // while a vehicle is already committed to crossing or turning.
  for(const v of this.actors){
   if(!v.active||!v.street?.go||v.street.clear)continue;
   const r=v.street.path;
   if(r.merge&&dir!==r.merge&&!r.across||r.departure&&dir!==r.departure)continue;
   if(s>r.lo-19&&s<r.hi+19)return false
  }
  return true
 }
 gate(s,dir,len,car){
  let gap=Infinity;
  for(const v of this.actors){
   if(!v.active||!v.street?.go||v.street.clear)continue;
   const r=v.street.path;
   if(r.merge&&dir!==r.merge&&!r.across||r.departure&&dir!==r.departure)continue;
   if(r.merge&&car?.tract&&car.index>0&&car.pass?.to!==0&&!car.dynamic)continue;
   const room=(dir>0?r.lo-s:s-r.hi)-len*.5;
   if(room>-.1)gap=Math.min(gap,Math.max(0,room))
  }
  return gap
 }
 canGo(v,car,p,time){
  const link=v.street.path,winter=this.r.winter;
  if(link.tunnel)return true;
  const length=link.clear-v.street.u;
  const a=v.type==='trolley'?1.08:winter?1.58:2.08;
  const pass=(Math.sqrt(v.speed*v.speed+2*a*length)-v.speed)/a+.87;
  const {signal,lo,hi,merge}=link;
  if(signal!==undefined&&(this.signal(signal,time)!=='red'||this.signal(signal,time+pass)!=='red'))return false;
  // The left-turning No. 7 needs the opening part of the protected
  // Sverdlova phase to cross both carriageways. Cars on the shorter
  // opposing turn can still use the remaining red if the bus must wait.
  if(signal===1462&&!link.across&&this.signal(signal,time+9.4)==='red'){
   const bus=this.host.trolley.cars[0],m=bus.street;
   if(bus.active&&m?.path.across&&!m.go&&m.u>m.path.hold-15)return false
  }
  const clear=(q,dir,len,speed,player)=>{
   if(merge&&dir!==merge&&!player&&!link.across)return true;
   if(merge&&dir!==merge&&player&&!link.across&&width(q.s).split>.65)return true;
   const rear=dir>0?q.s-hi:lo-q.s;
   if(rear>0)return rear>len*.5+(link.across&&dir===merge?19:merge?11.5:1.55);
   const room=(dir>0?lo-q.s:q.s-hi)-len*.5;
   if(room<1.6)return false;
   if(speed<.4&&signal!==undefined)return true;
   // Once a crossing has the protected phase, a decelerating car
   // joining an existing queue isn't going to run through it. Keep
   // reserving the intersection against a driver already committed.
   if(!player&&!q.dynamic&&signal!==undefined&&q.braking&&
      room>speed*.32+speed*speed/(winter?6.6:10.4)+1.55)return true;
   const margin=player?Math.max(7,Math.min(29,pass*pass*.97)):5.3;
   return room>speed*pass+margin
  };
  if(Math.abs(p.s-link.station)<220){
   const speed=p.fx*car.vx+p.fz*car.vz,w=width(p.s);
   if(p.d>w.l-2&&p.d<w.r+2&&!clear(p,speed<-.1?-1:1,4.596,Math.abs(speed),true))return false
  }
  for(const o of this.host.renderCars){
   if(!o.active||o===v||Math.abs(o.s-link.station)>215)continue;
   if(o.street){
    if(o.street.go&&!o.street.clear&&o.street.path.hi+4>lo&&o.street.path.lo-4<hi)return false;
    continue
   }
   if(merge&&o.tract&&o.index>0&&o.pass?.to!==0&&!o.dynamic)continue;
   if(!clear(o,o.dir,o.len,o.speed,false))return false
  }
  for(const tr of this.host.trams){
   if(!tr.active||Math.abs(tr.s-link.station)>135)continue;
   if(!clear(tr,tr.dir,tr.len??tr.length??15,Math.max(tr.speed,1),false))return false
  }
  return true
 }
 decide(v,car,p,time){
  const m=v.street,link=m.path,winter=this.r.winter;
  const wet=(winter?this.r.snowfall:this.r.wetness)||0;
  const soft=(winter?2.45:3.26)*(1-.14*wet);
  const pace=m.style*(winter?.81:1)*(1-.105*wet);
  const free=v.pace*pace;
  let gap=Infinity,lead=0;
  // Look along the side road, not the main route's station coordinate.
  // Its projection may stand still or even reverse around a city block.
  for(const q of this.actors){
   if(q===v||!q.active||q.street?.path!==link||q.street.u<=m.u)continue;
   const d=q.street.u-m.u-(q.len+v.len)*.5-2.36;
   if(d<gap){gap=d;lead=q.speed}
  }
  const dx=car.x-v.x,dz=car.z-v.z;
  if(dx*dx+dz*dz<64*64){
   const sn=Math.sin(v.h),cs=Math.cos(v.h),h=car.heading-v.h;
   const along=dx*sn-dz*cs,across=dx*cs+dz*sn;
   const w=Math.abs(Math.sin(h))*2.31+Math.abs(Math.cos(h))*.92;
   if(along>0&&Math.abs(across)<v.wid*.5+w+.56){
    const l=Math.abs(Math.cos(h))*2.31+Math.abs(Math.sin(h))*.92;
    const d=along-v.len*.5-l-2.12;
    if(d<gap){gap=d;lead=Math.max(0,car.vx*sn-car.vz*cs)}
   }
  }
  for(const c of link.conflicts||[]){
   const left=c.here-m.u,room=left-v.len*.5-2.38;
   if(room<-.14||left>55)continue;
   const eta=left/Math.max(1.3,v.speed);
   for(const q of this.actors){
    if(!q.active||q.street?.path!==c.path)continue;
    const other=c.other-q.street.u;
    if(other< -q.len*.5-1.77||other>60)continue;
    const entering=other<q.len*.5+1.79;
    const priority=c.yieldRight&&other/Math.max(1,q.speed)<eta+1.71;
    if((priority||entering)&&room<gap){gap=room;lead=0}
   }
  }
  const toLine=link.hold-m.u;
  // The inbound Relay Plant platform is on the independent exit from
  // the circle, before its lane joins the game route's station axis.
  if(link.platform!==null&&link.platform!==undefined&&!v.served){
   const d=link.platform-m.u;
   if(d<gap){gap=d;lead=0}
   if(d<.19&&v.speed<.022&&!v.dwell){
    v.stopTime=v.dwell=8.3;v.speed=0
   }
  }
  if(!m.go&&toLine<Math.max(3,Math.min(11,v.speed*1.12))&&gap>3&&this.canGo(v,car,p,time)){
   m.go=true;m.entered=time
  }
  if(!m.go&&toLine<gap){gap=toLine;lead=0}
  const stop=Math.max(0,gap);
  const lag=.49*soft;
  const target=Math.min(free,Math.sqrt((lead+lag)**2+2*soft*stop)-lag,lead+1.23*stop);
  const acceleration=v.type==='trolley'?1.14:winter?1.64:2.12;
  v.a=clamp((target-v.speed)*2.65,-(winter?4.55:7.45),acceleration);
  if(gap<.15&&lead<.03&&v.speed<.016&&!v.dynamic){v.a=0;v.speed=0}
  v.braking=v.a<-.81||v.speed<.46;
  v.turn=link.across&&toLine<31?-1:link.merge&&toLine<31||link.departure&&m.u<25?1:0;
  v.newborn=false
 }
 move(v,dt){
  const m=v.street;
  if(v.dwell>0){
   v.dwell=Math.max(0,v.dwell-dt);v.speed=0;v.a=0;v.braking=true;
   v.door=clamp(Math.min(v.stopTime-v.dwell-.24,v.dwell-.64)/.86,0,1);
   v.turn=v.dwell<1.6?-1:0;
   if(!v.dwell){v.served=true;v.door=0}
   return
  }
  let speed=Math.max(0,v.speed+v.a*dt);
  if(!m.go){
   // Integrate the final metre at the braking rate needed to reach
   // the line, so a 10 Hz decision tick cannot snap the bus to zero.
   const room=Math.max(0,m.path.hold-m.u);
   if(room<1.7&&v.speed>0){
    const required=v.speed*v.speed/(2*Math.max(.003,room-.025));
    speed=Math.min(speed,Math.max(0,v.speed-required*dt))
   }
   speed=Math.min(speed,room/dt)
  }
  const du=speed*dt;
  m.u+=du;v.distance+=du;v.speed=speed;
  const h=v.h;
  this.position(v);
  v.steer+=clamp(Math.atan2(angle(v.h-h)*v.base,Math.max(du,.005))-v.steer,-1.7*dt,1.7*dt);
  v.roll+=(clamp(v.speed*angle(v.h-h)/dt*.009,-.071,.071)-v.roll)*dt*5.7;
  v.pitch+=(clamp(v.a*.006,-.047,.047)-v.pitch)*dt*6.7;
  this.finish(v)
 }
 relocate(v){
  const m=v.street,link=m.path;
  const i=indexOf(link,m.u);
  let u=m.u,best=Infinity;
  for(let j=Math.max(0,i-9);j<=Math.min(link.points.length-2,i+9);j++){
   const a=link.points[j],b=link.points[j+1];
   const x=b.x-a.x,z=b.z-a.z;
   const t=clamp(((v.x-a.x)*x+(v.z-a.z)*z)/(x*x+z*z||1),0,1);
   const d=(v.x-a.x-t*x)**2+(v.z-a.z-t*z)**2;
   if(d<best){best=d;u=a.u+t*link.pitch}
  }
  m.u=u;
  if(v.type==='trolley')v.wireS=link.start+v.dir*u;
  const ref=location(link,u,this.r);
  v.pace=ref.pace;
  v.speed=Math.max(0,Math.sin(ref.h)*v.vx-Math.cos(ref.h)*v.vz);
  // A struck vehicle can have been pushed into (or off) the junction.
  // Use its real position and allow it to rejoin by steering.
  if(u>link.hold+.6)m.go=true;
  this.finish(v)
 }
 finish(v){
  const m=v.street,link=m.path;
  m.clear=m.u>=link.clear;
  if(m.u<link.length-.001)return;
  if(!link.merge){v.active=false;v.street=null;return}
  v.street=null;
  if(v.type==='trolley'){v.served=false;this.host.trolley.nextStop(v)}
  v.inner=v.dir<0;v.tract=false;v.index=null;v.turn=0;
  if(!v.dynamic){
   v.s=link.handover;
   v.newborn=true;v.steer=0;v.roll=0;v.pitch=0;
   this.host.position(v)
  }
 }
}
