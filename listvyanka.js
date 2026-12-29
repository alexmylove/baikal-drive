import {mix} from './route.js';
import {portShore} from './port-shore.js';
import {axis,at,quadRoad} from './mesh.js';
import {shoreGround} from './coast-level.js';
import {lakeSteps} from './lake-steps.js';
import {lakeFurniture} from './lake-street.js';

import {overlook,portApproaches} from './port-overlook.js';
import {centre,halfWidth,portLevel,villageRoad,along,GRAVEL} from './port-road.js';
function terminal(world,b,g){
 const r=world.route,winter=world.winter,snow=0xdadfe5;
 const grey=winter?0xfefefe:0xd0d1d8,tile=winter?snow:0xbdb6a9;
 const point=s=>{
  const d=centre(s),p=r.at(s,d),w=halfWidth(s);
  p.y=portLevel(s,p.y);p.w=w;
  return p
 };
 for(let s=71696,t;s<72050.1;s=t){
  t=Math.min(72050.1,s+2);
  const a=point(s),q=point(t),u=a.w,v=q.w;
  quadRoad(b.road,a,q,-u,u,-v,v,0,0,grey,[-u/6.4,s/6.4,u/6.4,t/6.4]);
  if(s<71980&&(s%10)<4)quadRoad(b.paint,a,q,-.06,.06,-.06,.06,.016,.016,winter?0xaaa79b:0xc9c7b9);
  for(const side of [-1,1]){
   const x=side*(u-.31),y=side*(v-.31);
   const access=side<0&&(Math.abs(s+1-71744)<5.1||Math.abs(s+1-71827)<4.1||Math.abs(s+1-71857)<5.1);
   if(!access&&(s<71980||side>0&&s<72033))quadRoad(b.paint,a,q,x-.06,x+.06,y-.06,y+.06,.017,.017,0xcccabb);
   if(s>=71812){
    // Edge of the downhill ramp meets the lower waterfront promenade.
    const ds=a.d+u,de=q.d+v;
    const h=shoreGround(r.at(s,ds))+.13,k=shoreGround(r.at(t,de))+.13;
    if(side>0&&h<a.y)b.solid.quad(at(a,u,h-a.y-.12),at(q,v,k-q.y-.12),at(q,v,.012),at(a,u,.012),0x8d8982);
    continue
   }
   if(access)continue;
   const lo=side*u,hi=side*v,span=side<0?-4.85:2.134;
   quadRoad(b.sidewalk,a,q,Math.min(lo,lo+span),Math.max(lo,lo+span),Math.min(hi,hi+span),Math.max(hi,hi+span),.12,.12,tile,[0,s/3.15,Math.abs(span)/3.15,t/3.15]);
   const tint=side<0?0xabaaa4:(s%4?0xc2c3bd:0x434847);
   b.solid.quad(at(a,lo,-.17),at(q,hi,-.17),at(q,hi,.123),at(a,lo,.123),tint);
   quadRoad(b.solid,a,q,lo-.11,lo+.11,hi-.11,hi+.11,.124,.124,tint)
  }
  if(s<71812){
   const f=u+2.01,k=v+2.01;
   if(s>=71782&&s<71790)continue;
   b.metal.contact?.edge(at(a,f,.06),at(q,k,.06),.039,1.02,"quay-rail");
   for(let h of [.49,1.02])b.metal.rod(at(a,f,h),at(q,k,h),h>.7?.032:.019,0x41494e,5);
   b.metal.rod(at(a,f,.06),at(a,f,1.06),.035,0x44484a,6)
  }
 }
 // The through route bends behind the hotels (way 59933172), while the
 // spur continues to the wheel. Subdivide by arc length for the climb.
 portApproaches(world,b,g);
 overlook(world,b);
 const path=villageRoad;
 let prev=null,arc=0;
 for(let j=1;j<path.length;j++){
  const [s,d]=path[j-1],[u,v]=path[j],len=Math.hypot(u-s,v-d);
  for(let i=0,n=Math.ceil(len/2);i<=(j===path.length-1?n:n-1);i++){
   const a=mix(s,u,i/n),c=mix(d,v,i/n),p=r.at(a,c);
   const metres=along([j-1,i/n]);
   const loose=metres>GRAVEL+.001;
   const ripples=loose?(.019*Math.sin(a*1.5+c*2.9)+.013*Math.sin(a*3.1-c))*Math.min(1,(metres-GRAVEL)/16):0;
   let h=Math.atan2(v-d,u-s);
   if(!i&&j>1)h=.5*(h+Math.atan2(d-path[j-2][1],s-path[j-2][0]));
   const q=axis(p.x,shoreGround(p)+.155+ripples,p.z,p.h+h);
   if(prev){
    const l=arc+Math.hypot(q.x-prev.x,q.z-prev.z);
    const roadway=(point,right,raise)=>{
     const [x,,z]=at(point,right),project=r.past(x,z);
     const level=shoreGround(project)+.155+(point.y-shoreGround(r.past(point.x,point.z))-.155);
     return [x,level+raise,z]
    };
    // One continuous driveable ribbon. Tyre runs are in the gravel
    // material itself, with small variations of width along the climb.
    // Retain the full recovery width while distinguishing one compacted
    // lane and its sloping, loose shoulders. No change of saved indices.
    const cuts=m=>{
     if(!loose)return [-3.612,-1.806,0,1.806,3.612];
     const centre=.168*Math.sin(m*.095)+.093*Math.cos(m*.228);
     const span=2.24+.154*Math.sin(m*.047)+Math.max(0,Math.min(1,(m-568)/37))*.81;
     return [-3.612,-span+.13*Math.sin(.23*m),centre-1.031,centre-.619,centre+.619,centre+1.031,span+.129*Math.cos(.217*m),3.612]
    };
    const left=cuts(arc),right=cuts(l);
    for(let k=0;k<left.length-1;k++){
     const x=left[k],y=left[k+1],edge=k===0||k===6,track=k===2||k===4;
     const color=!loose?grey:winter?(edge?0xdde2e7:track?0xbcc2c8:0xe2e8ea):
      edge?0x89806a:track?0xa09784:k===3?0xb8ab93:0xb2a690;
     const depth=i=>loose&&(i===0||i===7)?-.116:0;
     const tile=loose?3.89:6.4;
     (loose?b.gravel:b.road).quad(roadway(prev,x,depth(k)),roadway(prev,y,depth(k+1)),roadway(q,right[k+1],depth(k+1)),roadway(q,right[k],depth(k)),color,[x/tile,arc/tile,y/tile,l/tile],[0,1,0])
    }
    arc=l
   }
   prev=q
  }
 }
}
export function lakeRoad(world,b,g,i){
 if(i===286){terminal(world,b,g);lakeSteps(world,b);portShore(world,b)}
 lakeFurniture(world,b,g,i);
}
