// 25К-011. The return carriageway has its own horizontal and vertical
// alignment. It is not a second strip of the eastbound road mesh.
import {returning as north} from './geo/tract.js';
export const START=10650,END=22504;
const pitch=3.63;
const mix=(a,b,t)=>a+(b-a)*t;
const limit=(v,a,b)=>Math.max(a,Math.min(v,b));
const smooth=(s,a,b)=>{let u=limit((s-a)/(b-a),0,1);return u*u*(3-2*u)};
// Through lanes plus signed turning and climbing lanes. Width eases along
// merge tapers, keeping the simulation paths smooth at each OSM node.
const east=[[10732,3],[11469,4],[11606,3],[11938,2],[12234,3],[13002,2],
 [13115,3],[13345,4],[13608,3],[14039,2],[14275,3],[14939,2],[16336,3],
 [17855,2],[18088,3,22],[18139,2,22],[18421,3],[19585,2],[21378,3],[22373,2],[22467,1,37]];
const west=[[11470,4],[11612,3],[11962,2],[12326,3],[12747,2],[14073,3],
 [14523,2],[16118,3],[17482,2],[17581,3],[17975,2],[18110,3],[18398,2],
 [18553,3],[19322,4],[19586,2],[21038,4],[21259,3],[22389,1,43]];
function count(s,changes){
 let n=2;
 for(let j=0;j<changes.length;j++){
  const row=changes[j],u=row[0],r=row[2]||44;
  if(s<=u-r)return n;
  if(s<u+r)return mix(n,row[1],smooth(s,u-r,u+r));
  n=row[1]
 }
 return n
}
export function reverseSample(s){
 const u=limit((s-START)/6,0,north.length/3-1),k=Math.min(Math.floor(u),north.length/3-2),t=k===north.length/3-2?limit((s-22500)/4,0,1):u-k;
 const i=k*3;
 return {offset:mix(north[i],north[i+3],t)*.01,y:mix(north[i+1],north[i+4],t)*.01,along:mix(north[i+2],north[i+5],t)*.01}
}
export function tractProfile(s){
 const t=smooth(s,START,10729),v=smooth(s,22410,END);
 const nf=count(s,east),nr=count(s,west);
 const pw=mix(mix(3.7243,pitch,t),4.35,v);
 const fw=nf*pw,back=nr*pw;
 const c=mix(mix(-4.166825,-fw*.5,t),0,smooth(s,22420,END));
 const r=c+fw,a=reverseSample(s);
 // The last sample is quantized to centimetres. Weld it to the common
 // axis so the two asphalt and shoulder strips meet without a daylight slit.
 const center=s>=END?c-back*.5:Math.min(a.offset,c-back*.5-.94*(1-smooth(s,22471,END)));
 const split=Math.max(0,c-center-back*.5);
 // #681–685: guide active lanes inside the painted edge. The physical
 // deck, shoulder and return alignment use the original c/r/fw throughout.
 const apron=s>16718&&s<17070?pitch*smooth(s,16718,16806)*(1-smooth(s,16990,17070)):0;
 const n=Math.round(nf-apron/pitch),nb=Math.round(nr);
 const drive=r-Math.min(1.81,fw*.5)-apron;
 return {l:c,c,r,fw,activeFw:fw-apron,back,n,nb,split,drive,edge:r,park:0,opposite:center-back*.5+Math.min(1.81,back*.5),
  center,reverseY:a.y,along:a.along,pw,tract:true}
}
// Width belongs to the local normal of each road. At the final link the
// two axes are almost perpendicular. Offsetting in the outbound frame
// there would reduce the returning lane to the width of a motorcycle.
const reversed=new WeakMap();
function axisNodes(r){
 const cached=reversed.get(r);
 if(cached)return cached;
 const a=[];
 for(let i=0;i<north.length/3;i++){
  const s=Math.min(END,START+6*i),w=tractProfile(s),p=r.at(s,w.center);
  a.push({s,x:p.x+p.fx*w.along,z:p.z+p.fz*w.along,dx:p.fx,dz:p.fz})
 }
 for(let i=1;i<a.length-1;i++){
  const p=a[i],u=a[i-1],v=a[i+1];
  const l=1/(v.s-u.s);
  p.dx=(v.x-u.x)*l;p.dz=(v.z-u.z)*l
 }
 const last=a[a.length-1];
 last.dx*=1.22;last.dz*=1.22;
 reversed.set(r,a);return a
}
export function westPoint(route,s,profile=tractProfile(s)){
 const a=axisNodes(route),i=limit(Math.floor((s-START)/6),0,a.length-2);
 const p=a[i],q=a[i+1],m=q.s-p.s,t=limit((s-p.s)/m,0,1);
 const t2=t*t,k=t2*(3-2*t),u=m*t*(1-t)*(1-t),v=m*t2*(t-1);
 const x=mix(p.x,q.x,k)+u*p.dx+v*q.dx,z=mix(p.z,q.z,k)+u*p.dz+v*q.dz;
 const dk=6*t*(1-t)/m,du=(1-t)*(1-3*t),dv=t*(3*t-2);
 const dx=(q.x-p.x)*dk+du*p.dx+dv*q.dx,dz=(q.z-p.z)*dk+du*p.dz+dv*q.dz;
 const scale=Math.hypot(dx,dz)||1,fx=dx/scale,fz=dz/scale;
 // The old returning heights predate the graded road.bin. Share its
 // longitudinal datum on the close parallel run. The two axes, lane
 // normals and widths remain independent. Keep the elevated ramp and
 // the widely separated roads including the oblique final junction.
 const join=s<10952?1-smooth(s,10890,10952):
   s>11365&&s<16990?smooth(s,11365,11600)*(1-smooth(s,16650,16990)):0;
 let y=profile.reverseY;
 if(join>0)y=mix(y,route.raw(s+profile.along,2),join);
 if(s>END-100)y+=(route.at(END).y-tractProfile(END).reverseY)*smooth(s,END-100,END);
 return {s,x,z,y,d:profile.center,fx,fz,rx:-fz,rz:fx,h:Math.atan2(fx,-fz)}
}
function lanePos(route,s,dir,index,measure){
 const w=measure(s);
 const pitch=w.pw||(s>10591&&s<START?3.56+.1643*smooth(s,10591,START):3.62);
 const span=dir>0?(w.activeFw??w.fw):w.back;
 const off=Math.min(span*.5,1.81),delta=Math.min(Math.max(0,span-off*2),pitch*index);
 // A photographed paved apron does not move the existing travel axis.
 const d=dir>0?w.drive-delta:(w.tract?w.opposite:(w.leftTravelEdge??w.l)+off)+delta;
 if(dir<0&&w.tract){
  const a=westPoint(route,s,w),offset=d-w.center;
  a.x+=a.rx*offset;a.z+=a.rz*offset;a.d=d;
  return a
 }
 return route.at(s,d)
}
export function onLane(r,s,dir,index,measure){
 const a=lanePos(r,s,dir,index,measure);
 const u=lanePos(r,s-2,dir,index,measure),v=lanePos(r,s+2,dir,index,measure);
 const x=v.x-u.x,z=v.z-u.z,l=Math.max(.02,Math.hypot(x,z));
 a.scale=l*.25;a.fx=dir*x/l;a.fz=dir*z/l;a.rx=-a.fz;a.rz=a.fx;
 a.h=Math.atan2(a.fx,-a.fz);a.slope=Math.atan2(dir*(v.y-u.y),l);
 return a
}
