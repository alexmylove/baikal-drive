import {portJunction} from './port-junction.js';
import {mix} from './route.js';
import {portShore} from './port-shore.js';
import {axis,at,quadRoad,Batch} from './mesh.js';
import {shoreGround} from './coast-level.js';
import {lakeSteps} from './lake-steps.js';
import {lakeFurniture} from './lake-street.js';

import {overlook,portApproaches} from './port-overlook.js';
import {centre,halfWidth,portLevel,villageRoad,villagePoint,along,hillAt,GRAVEL,TURN,RIGHT_BEND} from './port-road.js';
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
 const tieGate=portApproaches(world,b,g);
 overlook(world,b,g);
 portJunction(world,b,g);
 // Gorkogo, 2026. Preserve the broken-surface tyre response and every
 // vertex of the contact strip. The centre has surviving asphalt, the
 // shoulders use the original earth material. No overlapping road skin.
 const worn=new Batch(),path=villageRoad;
 const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
 // Blend the mouth into the sealed main road with no 12cm asphalt step.
 // Farther uphill, keep the same existing terrain-following surface.
 const joinMix=m=>ease((m-TURN)/14);
 const branchY=(p,m)=>mix(portLevel(p.s,p.y),shoreGround(p)+.155,joinMix(m));
 const roadPaintY=(m,d)=>{
  const p=villagePoint(r,...hillAt(m)),q=axis(p.x,0,p.z,p.h),a=at(q,d),v=r.past(a[0],a[2]);return branchY(v,m)+.034
 };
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
   const q=axis(p.x,branchY(p,metres)+ripples,p.z,p.h+h);
   q.chain=metres;
   // The final apron owns the entire driving surface beyond its
   // flared throat. Retire the gravel under it, including tyre contact.
   if(prev&&prev.x<23044.5){
    const l=arc+Math.hypot(q.x-prev.x,q.z-prev.z);
    const roadway=(point,right,raise)=>{
     const [x,,z]=at(point,right),project=r.past(x,z);
     const station=point.chain;const level=branchY(project,station)+(point.y-branchY(r.past(point.x,point.z),station));
     return [x,level+raise-.104*ease((x-23037)/6),z]
    };
    // Retain the full recovery width while distinguishing one compacted
    // lane and its sloping, loose shoulders. No change of saved indices.
    const cuts=m=>{
     if(!loose){
      // A one-lane residential street. Keep the 7.224 m recovery width,
      // but put asphalt only in its actual narrower visual carriageway.
      const span=m<12?mix(3.43,2.77,ease(m/12)):2.77;
      return [-3.612,-span,-span*.42,-.34,.34,span*.42,span,3.612]
     }
     const centre=.168*Math.sin(m*.095)+.093*Math.cos(m*.228);
     const span=2.24+.154*Math.sin(m*.047)+Math.max(0,Math.min(1,(m-568)/37))*.81;
     return [-3.612,-span+.13*Math.sin(.23*m),centre-1.031,centre-.619,centre+.619,centre+1.031,span+.129*Math.cos(.217*m),3.612]
    };
    const left=cuts(arc),right=cuts(l);
    for(let k=0;k<left.length-1;k++){
     const x=left[k],y=left[k+1],edge=k===0||k===6,track=k===2||k===4;
     const color=!loose?(edge?(winter?0xcbd6da:0xa5abb4):winter?grey:0xfff0da):winter?(edge?0xdde2e7:track?0xbcc2c8:0xe2e8ea):
      edge?0x989fab:track?0x9aa9bc:k===3?0xb5c6cf:0xaebed3;
     const depth=i=>loose&&(i===0||i===7)?-.116:0;
     const tile=loose&&edge?2.77:3.85;
     const outerA=roadway(prev,y,depth(k+1)),outerB=roadway(q,right[k+1],depth(k+1));
     const first=roadway(prev,x,depth(k)),last=roadway(q,right[k],depth(k));
     const apron=prev.x>23007.6;
     const broken=loose&&(!edge||apron);
     const shade=winter?(track?0xcad3dc:0xe1e7ed):track?0xf5f2ee:k===3?0xfff9f1:0xeee9e2;
     (broken?worn:edge?b.gravel:b.road).quad(first,outerA,outerB,last,broken?shade:color,[x/tile,arc/tile,y/tile,l/tile],[0,1,0],
       broken?(winter?.99:1.28)+.11*Math.sin(arc*.616+k*.51):
       loose?.96+.14*Math.sin(.631*arc+k*.87)*Math.cos(.113*arc):winter||edge?1:1.55);
     if(broken&&!winter&&(k===1||k===3||k===5)){
      // Barycentric points in the existing two tyre triangles.
      const hash=Math.sin(l*2.347+k*1.14+Math.cos(l*.31+k*1.507)),chip=hash<-.93;
      if(chip||hash>.59){
       const pt=(t,u,h=.009)=>first.map((v,j)=>v+(outerA[j]-v)*Math.max(0,t-u)+
        (outerB[j]-v)*Math.min(t,u)+(last[j]-v)*Math.max(0,u-t)+(j===1?h:0));
       if(chip){
        const damp=k!==3&&metres<72216&&hash<-.94;
        const x=damp?(k===1?.26:.74):.5,r=damp?.224:.368;
        const corner=j=>{
         const a=j*Math.PI/4,f=.78+.21*Math.sin((j%8)*5+l);
         return pt(x+Math.cos(a)*r*f,.5+Math.sin(a)*.47*f)
        };
        for(let i=0;i<8;i++){
         const a=pt(x,.5),c=corner(i),d=corner(i+1);
         if(damp)b.metal.tri(a,c,d,0x69787d);
         else b.paint.tri(a,c,d,hash<-.95?0x4d4b49:0x575654)
        }
       }else{
        const crack=(j,side)=>pt(.08+j*.131,.52+.146*Math.sin(l+j*4.4)+.109*Math.cos(j+l)+side);
        for(let j=0;j<6;j++)b.paint.quad(crack(j,0),crack(j+1,0),crack(j+1,.014),crack(j,.014),0x363434,undefined,[0,1,0])
       }
      }
     }
     if(apron&&edge&&(k===6?outerA:first)[0]<23039.8){
      // Fan out to both edges of the unmarked forecourt. The through
      // lane still uses exactly its former coordinates and response.
      const lake=k===6;
      const curb=p=>{
       const x=Math.min(p[0],23039.8);
       const z=lake?(x<23014.8?34346.84:x<23028?34346.84-.74*(x-23014.8)/13.2:34346.1-1.26*(x-23028)/11.8):34333.76;
       const t=ease((x-23007.55)/6),Z=p[2]+t*(z-p[2]);
       return [x,p[1]+t*(world.contactGround(23070,34325,r.past(23070,34325))+.186+.0023*(34334-Z)-.00031*(x-23060)-p[1]),Z]
      };
      const a=lake?outerA:first,end=lake?outerB:last;
      const c=end[0]>23039.8?a.map((p,j)=>mix(p,end[j],(23039.8-a[0])/(end[0]-a[0]))):end;
      const A=curb(a),C=curb(c);
      b.road.quad(...(lake?[a,A,C,c]:[A,a,c,C]),winter?0xe1e7eb:0xf9f4ed,[0,arc/4.5,.87,l/4.5],[0,1,0],winter?1:1.28);
      if(lake)b.solid.quad(A,C,[C[0],C[1]-.87,C[2]],[A[0],A[1]-.87,A[2]],0x625448)
     }
     if(loose&&edge&&!apron&&metres<72590){
      // Small groups of fractured stone on the recessed shoulder.
      // Barycentric placement on the very triangle used by the tyres.
      const spot=(t,u)=>first.map((v,j)=>v+(outerA[j]-v)*t+(outerB[j]-v)*u+(j===1?.008:0));
      for(let j=0;j<2;j++){
       const t=.28+.13*Math.cos(l*4.2+j),u=.19+.26*j+.074*Math.sin(arc*11+k);
       b.solid.tri(spot(t-.063,u),spot(t+.047,u-.016),spot(t,u+.048),
        winter?0xc1cbd2:j?0x827969:0xb8ab96)
      }
     }
     // Only the lake-side edge by OSM gate 8184398480.
     if(k===6&&q.chain>72323&&prev.chain<72335)tieGate(outerA,outerB)
    }
    arc=l
   }
   prev=q;
  }
 }
 // Contact type 1 is the existing GRAVEL class in terrain-contact.js.
 b.solid.contact?.triangles(worn,1);
 worn.emit(g,world.mats.road).name='Gorkogo asphalt';
 // Farther uphill, keep the separate right-bend guidance.
 const chevron=m=>{
  const p=villagePoint(r,...hillAt(m)),q=axis(p.x,0,p.z,p.h);
  const shape=[[-.88,-1.09],[0,.66],[.88,-1.09],[.51,-1.09],[0,.09],[-.51,-1.09]];
  const v=shape.map(([d,s])=>{const [x,,z]=at(q,d,0,s);return [x,roadPaintY(m+s,d),z]});
  const color=0xbbf400,normal=[0,1,0];
  for(const [a,c,k] of [[0,1,5],[1,4,5],[1,2,4],[2,3,4]])b.paint.tri(v[a],v[k],v[c],color,undefined,normal)
 };
 for(const m of [RIGHT_BEND-9,RIGHT_BEND+3,GRAVEL+12])chevron(m)
}
export function lakeRoad(world,b,g,i){
 if(i===286){terminal(world,b,g);lakeSteps(world,b);portShore(world,b)}
 lakeFurniture(world,b,g,i);
}
