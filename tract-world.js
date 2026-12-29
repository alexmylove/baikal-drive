import {at,axis,quadRoad,roadSign,boardTexture} from './mesh.js';
import {START,END,tractProfile,westPoint} from './tract.js';
import {clamp,smooth,mix,width} from './route.js';
import {exitNear} from './crossings.js';
import {shoulder} from './tract-verge.js';
const K=42;
const nearest=new WeakMap();
// Spatial hash used for the ground cut, runoff and tree clearance. The final
// bend is almost normal to the outbound route, so station alone won't work.
function index(r){
 if(nearest.has(r))return nearest.get(r);
 const cells=new Map();
 let a;
 for(let s=START;s<END+6;s+=6){
  const u=Math.min(s,END),w=tractProfile(u),p=westPoint(r,u,w);
  p.radius=w.back*.5;
  if(a){
   const dx=p.x-a.x,dz=p.z-a.z,l=dx*dx+dz*dz;
   const cell={a,p,dx,dz,l};
   for(let x=Math.floor((Math.min(a.x,p.x)-29)/K);x<=Math.floor((Math.max(a.x,p.x)+29)/K);x++)
    for(let z=Math.floor((Math.min(a.z,p.z)-29)/K);z<=Math.floor((Math.max(a.z,p.z)+29)/K);z++){
     const key=x*1e5+z;
     if(!cells.has(key))cells.set(key,[]);
     cells.get(key).push(cell)
    }
  }
  a=p
 }
 nearest.set(r,cells);
 return cells
}
export function otherRoad(r,x,z){
 const cells=index(r).get(Math.floor(x/K)*1e5+Math.floor(z/K));
 if(!cells)return null;
 let best=29*29,n,u;
 for(const q of cells){
  const a=x-q.a.x,c=z-q.a.z;
  const t=clamp((a*q.dx+c*q.dz)/q.l,0,1);
  const d=(a-t*q.dx)**2+(c-t*q.dz)**2;
  if(d<best){best=d;n=q;u=t}
 }
 if(!n)return null;
 const h=mix(n.a.y,n.p.y,u),s=mix(n.a.s,n.p.s,u);
 return {off:Math.sqrt(best)-mix(n.a.radius,n.p.radius,u),y:h,s}
}
export function reverseCut(r,x,z,p,h){
 if(p.s<START-40||p.s>END+100||p.d>5)return h;
 const q=otherRoad(r,x,z);
 if(!q||q.off>=21)return h;
 const bridge=smooth(q.s,10872,11066)*(1-smooth(q.s,11148,11365));
 const k=smooth(q.off,2.4,21);
 const keep=p.s>22370?1-smooth(Math.abs(p.d),3.7,10):0;
 return mix(h,q.y-.24-bridge*5.82,(1-k)*(1-keep))
}
// Crossing positions on the westbound axis, OSM (ODbL). These stations
// are independent of road events recorded on the outbound carriageway.
export const returnCrossings=[
 19399.19, // 13832735224, way 1472908971, marked 2026-05-16
 21214.65, // 13832735205, way 495574590, marked 2026-05-16
];
function carriage(b,p,q,W,U,y,side,city,winter,crossings){
 const s=p.s,t=q.s,east=side===1,mid=east?0:1;
 const l=east?W.c:-W.back/2,r=east?W.r:W.back/2;
 const a=east?U.c:-U.back/2,c=east?U.r:U.back/2;
 const roadColor=winter?0xfefefe:0xd0d1d8,white=winter?0xa9a59b:0xebe8dd;
 const band=(d,e,w=.149,col=white)=>quadRoad(b.paint,p,q,d-w/2,d+w/2,e-w/2,e+w/2,.017,.017,col);
 quadRoad(b.road,p,q,l,r,a,c,0,0,roadColor,[l/6.4,s/6.4,r/6.4,t/6.4]);
 const rightExit=east&&exitNear(.5*(s+t),1,0,2.6);
 const verge=east?s>=10790:s>=11176;
 const inset=k=>verge?.214-.136*smooth(k,22360,END):.214;
 const leftExit=(s>11424&&s<11498||s>17461&&s<17591||s>18390&&s<18439||s>20999&&s<21052||s>22354);
 if(east?!leftExit:true)band(l+(east?.214:inset(s)),a+(east?.214:inset(t)),!east&&verge?.106:.149);
 if(east?!rightExit:!leftExit)band(r-(east?inset(s):.214),c-(east?inset(t):.214),east&&verge?.106:.149);
 // Always measure dashed lane boundaries from the outside shoulder.
 if((s%12)<4&&!crossings.some(u=>u>=s-1.82&&u<=t+1.82)){
  const u=Math.min(r-l,c-a);
  for(let k=1;k<4;k++){
   if(u-k*W.pw<1.38)break;
   band(east?r-k*W.pw:l+k*W.pw,east?c-k*U.pw:a+k*U.pw,.142)
  }
 }
 for(let sign of [-1,1]){
  const outer=side===sign;
  // Match the driven road's sealed shoulder and gravel, including the
  // final lane merge. Keep the elevated west deck separate up to 11176.
  if(outer&&verge){
   shoulder(b,p,q,sign>0?r:l,sign>0?c:a,sign,winter,rightExit);
   continue
  }
  if(outer&&rightExit)continue;
  const t0=outer?1.681:Math.min(.432,Math.max(0,W.split*.43));
  const t1=outer?1.681:Math.min(.432,Math.max(0,U.split*.43));
  const x=sign===1?r:l,f=sign===1?c:a;
  const road=winter?b.snow:outer?b.gravel:b.road;
  const col=winter?0xf1f1f3:outer?0xc2b7a3:0xa7a6a4;
  const d=x+t0*sign,e=f+t1*sign;
  const first=road.idx.length;
  quadRoad(road,p,q,Math.min(x,d),Math.max(x,d),Math.min(f,e),Math.max(f,e),-.021,-.021,col,[0,s/6,.274,t/6]);
  if(winter&&(t0>.001||t1>.001)){
   // This is the same driven strip as summer, but rendered with snow.
   // Preserve the actual visible triangles for tyre contact and road-bed
   // edge support. Do not register decorative snowbanks or emit a new mesh.
   let snowRoad=b.snowRoad;
   if(!snowRoad){snowRoad={pos:road.pos,idx:[]};Object.defineProperty(b,'snowRoad',{value:snowRoad})}
   for(let j=first;j<road.idx.length;j++)snowRoad.idx.push(road.idx[j]);
   b.solid.contact?.triangles(road,outer?1:3,first,road.idx.length)
  }
  if(!outer||s<10820||!east&&s>22410)continue;
  const h=sign===1?.26:.18;
  // A gravel verge and a shallow earth batter conceal the edge from below.
  const h0=x+sign*3.9,h1=f+sign*3.9;
  const left=at(p,d,-.047),right=at(q,e,-.047);
  (winter?b.snow:b.forest).quad(left,right,at(q,h1,-h),at(p,h0,-h),winter?0xdae2e8:0xb4b28f,[0,s/5,.46,t/5],[0,1,0]);
  if(winter){
   b.snow.quad(at(p,x+.092*sign,.02),at(q,f+.092*sign,.02),at(q,d,.26),at(p,d,.26),0xebeef4,undefined,[0,1,0]);
   b.snow.quad(at(p,d,.26),at(q,e,.26),at(q,h1,-.169),at(p,h0,-.169),0xd6dee3,undefined,[0,1,0])
  }
 }
}
function bridgeSupport(b,a,q,A,B){
 const S=b.solid,d=A.back/2+.92,e=B.back/2+.92;
 for(let k of [-1,1]){
  S.quad(at(a,k*d,-1.47),at(q,k*e,-1.47),at(q,k*e,-.034),at(a,k*d,-.034),0xa2a19e,undefined,null,.5);
  S.quad(at(a,k*(d-1),-.052),at(q,k*(e-1),-.052),at(q,k*e,-.044),at(a,k*d,-.044),0xc6c0b9)
 }
 S.quad(at(a,-d,-1.47),at(q,-e,-1.47),at(q,e,-1.47),at(a,d,-1.47),0x858585);
 if(a.s%28===0){
  S.box(a,0,-1.89,0,d*1.78,.454,1.05,0xb6b5b0);
  for(let k of [-1,1])b.concrete.rod(at(a,k*d*.61,-8.6),at(a,k*d*.61,-1.87),.519,0xcac9be,10)
 }
}
export function dualRoad(b,r,p,q,winter,rail){
 const s=p.s,t=q.s,A=tractProfile(s),B=tractProfile(t);
 const back=westPoint(r,s,A),next=westPoint(r,t,B);
 carriage(b,p,q,A,B,0,1,false,winter,r.crossings);
 carriage(b,back,next,A,B,0,-1,false,winter,returnCrossings);
 if(s>=10952&&s<11176)bridgeSupport(b,back,next,A,B);
 if(s<22466&&!(s>11415&&s<11502||s>17444&&s<17597||s>18382&&s<18439||s>20998&&s<21060||s>22348&&s<22408)){
  rail(b,p,q,A,B,winter);
  if(A.split>2.65)rail(b,back,next,{c:A.back*.5+1.04},{c:B.back*.5+1.04},winter)
 }
 if(s>=10650&&s<10880||s>11600&&s<16650){
  if(A.split<2.8)quadRoad(b.solid,p,q,A.c-A.split,A.c,B.c-B.split,B.c,.029,.029,winter?0xe3e6ee:0x958f83)
 }
 if(s>10954&&s<11176||s>=17976&&s<18110)rail(b,back,next,{c:-A.back*.5},{c:-B.back*.5},winter);
 if(s>18004&&s<18216)rail(b,p,q,{c:A.r+1.03},{c:B.r+1.03},winter)
}
