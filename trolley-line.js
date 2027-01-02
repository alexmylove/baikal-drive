import {clamp,mix,smooth,width,angle} from './route.js';
import {depart,arrive,dam,power} from './geo/trolley.js';

// Route №7. The station coordinate follows the road through the city.
// Outside the common carriageway it continues along the actual OSM
// terminal loop or the dam approaches. Increasing s always points from
// Kirov Square towards the hydroelectric station, including on the return.
const line={
 1:{a:1501,b:7544,from:depart,to:dam,lo:1159,hi:7779},
 '-1':{a:1328,b:7411,from:arrive,to:power,lo:1066,hi:8184}
};
const cache=new WeakMap();
export const wireLimits=dir=>[line[dir].lo,line[dir].hi];
export const sharedLimits=dir=>[line[dir].a,line[dir].b];
export const trolleyStops={
 1:[1592.84,2374.73,3077.74,3912.90,4202.04,4949.09,5413.95,5803.37,6535.41,7163.74],
 '-1':[7490.2,7171.4,6398.0,5766.8,5429.6,4872.6,4119.18,3749.70,2772.24,2363.8,1534.7]
};
export function trolleyOffset(s,dir,w=width(s)){
 if(dir<0){
  const rail=smooth(s,1694,1737)*(1-smooth(s,1766,1793));
  return w.sovietOuter??w.l+Math.min(w.back*.5,1.81-.15*rail)
 }
 // Swing out to clear the inside kerb at the 90° turn off Sovetskaya.
 const swing=smooth(s,3773,3798)*(1-smooth(s,3830,3855));
 return mix(w.drive,3,swing)
}
function main(r,s,dir){
 const d=trolleyOffset(s,dir),p=r.at(s,d);
 if(dir===1&&s>=3798&&s<=3830){
  // The wheelbase is 6.025 m. Simply offsetting the surveyed centre
  // line gives a 4.6 m radius here. A tangent cubic gives 11.6 m.
  const a=r.at(3798,3),b=r.at(3830,3),arm=.41*dist(a,b);
  const t=(s-3798)/32,u=1-t;
  for(const k of ['x','z']){
   const f='f'+k;
   p[k]=u**3*a[k]+3*t*u*u*(a[k]+arm*a[f])+3*u*t*t*(b[k]-arm*b[f])+t**3*b[k]
  }
  p.d=r.past(p.x,p.z,s).d;
  return p
 }
 if(s<1686||s>1741&&s<2422||s>2510&&(dir===1||s<3790)||s>3842)return p;
 // The body and the heads of the poles use one rounded tangent through
 // the joins of the measured segments. No sideways slide on steering.
 const span=s>3790?5.4:3.72;
 const a=r.at(s-span,trolleyOffset(s-span,dir)),b=r.at(s+span,trolleyOffset(s+span,dir));
 const center=s>3790?3816:s<1741?1713:2466;
 const fade=(1-smooth(Math.abs(s-center),18,25))*.25;
 p.x+=(a.x+b.x-2*p.x)*fade;
 p.z+=(a.z+b.z-2*p.z)*fade;
 return p
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=(a,b,t)=>({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t)});
const pace=(a,b,d)=>point(a,b,d/(dist(a,b)||1));
function extension(r,dir,before){
 const q=line[dir],s=before?q.a:q.b;
 const raw=before?q.from:q.to;
 const start=before?q.lo:q.b,end=before?q.a:q.hi;
 const next=main(r,s+(before?1:-1),dir);
 const road=main(r,s,dir);
 const points=[];
 for(let i=0;i<raw.length;i+=2)points.push({x:raw[i],z:raw[i+1]});
 const a=before?points.at(-1):road,d=before?road:points[0];
 const arm=dist(a,d)*(before&&dir===1?.423:.335);
 const b=pace(a,before?points.at(-2):next,-arm);
 const c=pace(d,before?next:points[1],-arm);
 const path=before?points:[a];
 for(let i=1;i<=27;i++){
  const t=i/28;
  path.push(point(point(point(a,b,t),point(b,c,t),t),point(point(b,c,t),point(c,d,t),t),t))
 }
 if(before)path.push(road);
 else path.push(...points);
 let n=0;
 for(let i=0;i<path.length;i++){
  if(i)n+=dist(path[i-1],path[i]);
  path[i].length=n
 }
 const samples=[];
 let k=0;
 for(let i=start;i<=end;i++){
  const s=(i-start)/(end-start)*n;
  while(k<path.length-2&&path[k+1].length<s)k++;
  const a=path[k],b=path[k+1];
  samples.push(point(a,b,(s-a.length)/(b.length-a.length||1)))
 }
 // Round the OSM road nodes, preserving tangent endpoints and wire speed.
 for(let pass=0;pass<13;pass++){
  const old=samples.slice();
  for(let i=1;i<samples.length-1;i++){
   const d=Math.min(before&&i<145?5:3,i,samples.length-i-1);
   samples[i]=point(old[i],point(old[i-d],old[i+d],.5),.44)
  }
 }
 return {start,end,samples}
}
function ends(r){
 if(!cache.has(r)){
  const obj={};
  for(const d of [1,-1])obj[d]=[extension(r,d,true),extension(r,d,false)];
  cache.set(r,obj)
 }
 return cache.get(r)
}
export function wirePoint(r,s,dir=1){
 const q=line[dir];
 if(s>=q.a&&s<=q.b)return main(r,s,dir);
 const path=ends(r)[dir][s<q.a?0:1];
 const t=clamp(s-path.start,0,path.samples.length-1);
 const j=Math.min(Math.floor(t),path.samples.length-2);
 const p=point(path.samples[j],path.samples[j+1],t-j),base=r.past(p.x,p.z);
 const road=width(base.s);
 p.y=base.y;
 if((base.d<road.l||base.d>road.r)&&r.contacts?.world){
  const surface=r.surface(p.x,p.z,undefined,base.s);
  p.y=surface.offroad?r.contacts.world.paving(p.x,p.z):surface.height
 }
 p.s=base.s;p.d=base.d;
 return p
}
export function trolleyFrame(r,s,dir){
 const a=wirePoint(r,s-2.7,dir),b=wirePoint(r,s+2.7,dir),p=wirePoint(r,s,dir);
 const dx=dir*(b.x-a.x),dz=dir*(b.z-a.z),length=Math.max(.08,Math.hypot(dx,dz));
 p.h=Math.atan2(dx,-dz);p.fx=dx/length;p.fz=dz/length;
 p.rx=-p.fz;p.rz=p.fx;p.slope=Math.atan2((b.y-a.y)*dir,length);
 p.scale=Math.max(.4,length/5.4);
 return p
}

// Attach the four measured approaches to the side-road solver. The exit
// from Sverdlova crosses both flows, while a departure from the main
// road only needs to reserve the lane occupied by its rear overhang.
function leg(r,dir,inbound){
 const q=line[dir];
 const start=dir===1?(inbound?q.lo:q.b):(inbound?q.hi:q.a);
 const end=dir===1?(inbound?q.a:q.hi):(inbound?q.b:q.lo);
 const length=Math.abs(end-start);
 const station=dir===1?(inbound?1476:7557):(inbound?7445:1311);
 const crossing=dir===1&&inbound;
 const points=[];
 for(let u=0;u<=length;u++){
  const wire=start+dir*u,p=trolleyFrame(r,wire,dir);
  points.push({...p,u})
 }
 for(let i=length;i>=0;i--){
  const a=points[Math.max(0,i-2)],b=points[Math.min(length,i+2)];
  const curve=Math.abs(angle(b.h-a.h))/Math.max(.5,dist(a,b));
  points[i].pace=Math.min(crossing?8.7:9.55,Math.sqrt(1.43/(curve+.0001)),
    i===length?Infinity:Math.sqrt(points[i+1].pace**2+3.1))
 }
 const hold=crossing?length-36.5:length-79.5;
 const [lo,hi]=dir===1?(inbound?[1469,1491]:[7543,7568]):(inbound?[7407,7488]:[1302,1329]);
 return {station,signal:crossing?1462:undefined,merge:inbound?dir:0,handover:end,
   across:crossing,departure:inbound?0:dir,start,points,pitch:1,length,hold,
   platform:inbound&&dir===-1?start-7501.15:null,
   clear:inbound?length+4:31,lo,hi}
}
const inbound=(path,u)=>({path,u,go:false,clear:false,style:.94});
export class TrolleyLine{
 constructor(host,create){
  this.host=host;
  this.cars=[create('trolley',0xf3f3ed,32),create('trolley',0xe8edeb,33)];
  this.routes=new Map();
  for(let i=0;i<2;i++){
   const v=this.cars[i];
   v.dir=i===0?1:-1;
   this.routes.set(v,{in:leg(host.route,v.dir,true),out:leg(host.route,v.dir,false)})
  }
  this.reset()
 }
 reset(){
  this.next=[0,0];this.seen=[-Infinity,-Infinity];this.start=null;
  for(const v of this.cars){v.active=false;v.street=null;v.wireS=null}
 }
 nextStop(v){
  v.stop=null;
  for(const s of trolleyStops[v.dir]){
   if(v.dir*(s-v.s)<7)continue;
   if(v.dir<0&&s>7411)continue;
   v.stop={s,dir:v.dir};return
  }
 }
 refresh(p,t){
  const host=this.host;
  if(this.start===null)this.start=t;
  for(let i=0;i<2;i++){
   const v=this.cars[i];
   if(v.active||t<this.next[i]||!host.density)continue;
   // At most one service in each direction near a driver. A new pair
   // remains out of view until the previous one is well behind.
   if(Number.isFinite(this.seen[i])&&Math.abs(this.seen[i]-p.s)<1730&&t<this.next[i]+402)continue;
   const d=v.dir,side=this.routes.get(v).in;
   if(p.s<(d===1?1010:1208)||p.s>(d===1?7300:7480))continue;
   const wait=Math.max(0,(1/host.density-1)*(i===0?84:151));
   if(t-this.start<wait)continue;
   let street=null;
   // The service stays on its actual wired corridor; place normal entries
   // farther ahead and retain the independent terminus approaches below.
   let s=p.s+(d===1?196:344)*host.range.multiplier;
   if(d===1)s=Math.min(s,line[d].b-8);
   if(d===1&&p.s<1325){
    const u=clamp(109+(p.s-1010)*.475,55,side.hold-30);
    street=inbound(side,u);
    s=side.points[Math.floor(u)].s
   }else if(d===-1&&s>7360){
    // Approach from the dam on the north side of the circle. The
    // circulating portion shares the asphalt with the player's route,
    // so entry is on the independent exit to Baikalskaya.
    street=inbound(side,side.length-147);
    s=side.points[Math.floor(street.u)].s
   }
   if(!street&&(s<line[d].a+6||s>line[d].b-8))continue;
   if(!street&&Math.abs(p.s-s)<142)continue;
   const pose=street?side.points[Math.floor(street.u)]:trolleyFrame(host.route,s,d);
   if(Math.hypot(pose.x-p.x-p.rx*p.d,pose.z-p.z-p.rz*p.d)<Math.min(220,host.range.admit))continue;
   if(host.renderCars.some(o=>o.active&&(Math.hypot(o.x-pose.x,o.z-pose.z)<23||
     !street&&!o.street&&o.dir===d&&Math.abs(o.s-s)<42)))continue;
   host.spawn(v,s,d<0,street);
   if(!v.active)continue;
   v.factor=d===1?.732:.747;
   if(street){v.speed=Math.min(6.6,pose.pace*.91);host.side.position(v)}
   else v.speed=Math.min(v.speed,9.3);
   this.next[i]=t+(d===1?245:217)/host.density;
   this.seen[i]=p.s
  }
 }
 position(v){
  const p=trolleyFrame(this.host.route,v.s,v.dir);
  v.poseS=v.wireS=v.s;v.d=p.d;v.x=p.x;v.z=p.z;v.y=p.y;v.slope=p.slope;
  v.h=p.h;v.scale=p.scale;v.vx=p.fx*v.speed;v.vz=p.fz*v.speed
 }
 depart(v){
  if(v.dynamic||v.street)return;
  const path=this.routes.get(v).out;
  const u=(v.s-path.start)*v.dir;
  if(u<0)return;
  v.street={path,u,go:true,clear:false,style:.88};
  v.stop=null;v.turn=1;v.a=0;
  this.host.side.position(v)
 }
}
