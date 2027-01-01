// Hot-dip galvanized W-beam. Distances in a run are measured to the
// front of the corrugation, not to the centre of its buried C-post.
// Both render and collision use the same end taper and lateral offset.
import {at} from './mesh.js';
import {width,smooth} from './route.js';

const rib=[[.084,.427],[.079,.454],[.006,.489],[0,.512],[.006,.541],[.075,.587],[.075,.609],[.006,.652],[0,.682],[.007,.706],[.078,.744],[.084,.769]];
const tones=[0x8c9395,0x787e81,0xa8aba9,0xc1c5c6,0xc9cbc8,0x7d8485,0x72787c,0x9ca1a0,0xbec4c4,0xcfd1cd,0x9ba0a2];
const zinc=0x8a8b86;
function section(r,s,run,side){
 const [a,c,,distance,base=0,taper=5.8]=run;
 const p=r.at(s),w=width(s);
 const f=taper?smooth(Math.min(s-a,c-s),0,Math.min(taper,(c-a)*.35)):1;
 const d=distance>=0?side*distance:(side>0?w.edge:w.l)-side*distance;
 return {p,d:d+(1-f)*.39*side,h:base-(1-f)*.744,f};
}
function bracket(b,t,side,id){
 const {p,d,h,f}=t,x=d+side*.231;
 if(f<.13)return;
 // Folded flanges and web of the stanchion, soil-darkened lower ends.
 const steel=0x767a7a;
 const u=x-side*.069,v=x+side*.069,y=h+.701;
 b.metal.quad(at(p,u,-.176),at(p,v,-.176),at(p,v,y),at(p,u,y),steel,undefined,null,.54);
 for(const l of [u,v])b.metal.quad(at(p,l,-.19,-.061),at(p,l,-.19,.061),at(p,l,y,.061),at(p,l,y,-.061),zinc,undefined,null,.5);
 b.metal.box(p,d+side*.121,h+.494,0,.112,.206,.179,0x878a8a);
 for(const z of [-.045,.045]){
  b.solid.rod(at(p,d+side*.08,h+.595,z),at(p,d+side*.05,h+.595,z),.018,0x5b6265,6);
  b.solid.rod(at(p,d+side*.05,h+.595,z),at(p,d+side*.043,h+.595,z),.013,0xcacac3,6)
 }
 if(id%4||f<.99)return;
 // Short side reflectors, red on the right, pale on the left.
 const y0=h+.612;
 b.metal.box(p,d-side*.014,y0,0,.084,.173,.044,0x45484b);
 const front=side>0?0xab2419:0xe9e5d6;
 b.lit.box(p,d-side*.021,y0+.017,-.024,.059,.127,.008,front);
 b.lit.box(p,d-side*.021,y0+.017,.024,.059,.127,.008,side<0?0xab2419:0xe9e5d6)
}
function span(b,a,c,side,winter,seed){
 const A=a.p,C=c.p;
 const point=(v,i)=>at(v.p,v.d+side*rib[i][0],v.h+rib[i][1]);
 const weather=.929+.066*Math.sin(seed*17.743)+.039*Math.cos(seed*.617);
 for(let i=1;i<rib.length;i++){
  const m=winter&&i>8?0xd4d7d9:tones[i-1];
  const l=point(a,i-1),u=point(c,i-1),v=point(c,i),w=point(a,i);
  if(side>0)b.metal.quad(l,w,v,u,m,undefined,null,weather);
  else b.metal.quad(l,u,v,w,m,undefined,null,weather)
 }
 if(Math.max(a.f,c.f)>.22)b.metal.contact?.edge(at(A,a.d+side*.097,a.h+.411),at(C,c.d+side*.097,c.h+.411),.11,.361,'barrier');
}
// [s0,s1,side (0=both),absolute d (negative=offset from road edge),base,taper,post pitch,first post number]
export function guardRails(r,b,lo,hi,runs,winter){
 for(const run of runs){
  const [start,end,which,,,,pitch=2,first=0]=run;
  if(end<=lo||start>=hi)continue;
  for(const side of which?[which]:[-1,1]){
   const finish=Math.min(end,hi);
   let a=section(r,Math.max(start,lo),run,side),id=Math.floor((a.p.s-start)/pitch);
   while(a.p.s<finish-1e-4){
    const t=Math.min(finish,start+(id+1)*pitch);
    if(Math.abs(a.p.s-start-id*pitch)<.0001)bracket(b,a,side,id+first);
    const c=section(r,t,run,side);
    span(b,a,c,side,winter,(id+first)>>1);a=c;id++
   }
  }
 }
}
