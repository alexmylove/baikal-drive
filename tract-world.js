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
// Novolisikha: local boarding and merge strip outside the two through lanes.
// Approximate tapers. Do not shift the through-lane axis or the west deck.
function bayWidth(s){
 return 3.2*smooth(s,15444,15510)*(1-smooth(s,15704,15796))
}
function bayWalk(b,p,q,d,winter){
 const s=p.s,e=d+1.16;
 const lift=k=>.118*smooth(k,15522,15530)*(1-smooth(k,15602,15610));
 const h=lift(s),j=lift(q.s);
 quadRoad(b.sidewalk,p,q,d,e,d,e,h,j,winter?0xe4e7e9:0xb8b7b0,[0,s/3,.39,q.s/3]);
 for(const x of [d,e]){
  const a=at(p,x,h),c=at(q,x,j),u=at(p,x,-.32),v=at(q,x,-.32);
  if(x===d)b.solid.quad(u,v,c,a,0x939698);
  else b.solid.quad(v,u,a,c,0x939698)
 }
 // Leave both boarding and the connection to the existing shelter open.
 if(s<15530||s>=15602||s>=15556&&s<15566)return;
 const x=e-.09,col=0x858f97;
 const post=a=>b.metal.rod(at(a,x,.109),at(a,x,1.12),.039,col,5);
 post(p);
 if(q.s===15556||q.s===15602)post(q);
 for(const y of [.61,1.1])b.metal.rod(at(p,x,y),at(q,x,y),.033,col,5)
}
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
 const bay=east&&s>=15444&&s<15796;
 const outerA=bay?r+bayWidth(s):r,outerB=bay?c+bayWidth(t):c;
 if(bay){
  // The pointed ends need just one triangle each.
  if(s===15444)b.road.tri(at(p,r),at(q,outerB),at(q,c),roadColor,[r/6.4,s/6.4,outerB/6.4,t/6.4,c/6.4,t/6.4]);
  else if(t===15796)b.road.tri(at(p,r),at(p,outerA),at(q,c),roadColor,[r/6.4,s/6.4,outerA/6.4,s/6.4,c/6.4,t/6.4]);
  else quadRoad(b.road,p,q,r,outerA,c,outerB,0,0,roadColor,[r/6.4,s/6.4,outerA/6.4,t/6.4]);
  if(s>=15518&&s<15606){
   band(r-.135,c-.135,.115);band(r+.135,c+.135,.115)
  }else if(s>=15466&&s<15774&&s%12<4)band(r,c,.115)
 }
 // #663–664. Close the soil gap only after the nose. Keep the existing
 // feeder surface (+15 mm) above this infill and retain the native lane count.
 const join=east&&s>=16276&&s<16342;
 let edge=outerA,end=outerB;
 if(join){
  const limit=(k,x)=>mix(7.18,x,smooth(k,16310,16342));
  edge=limit(s,r);end=limit(t,c);
  if(t===16342)b.road.tri(at(p,r),at(p,edge),at(q,c),roadColor,[r/6.4,s/6.4,edge/6.4,s/6.4,c/6.4,t/6.4]);
  else quadRoad(b.road,p,q,r,edge,c,end,0,0,roadColor,[r/6.4,s/6.4,edge/6.4,t/6.4]);
  // Paint above both surfaces. The paired lines converge without a kerb.
  const stripe=(x,z)=>quadRoad(b.paint,p,q,x-.06,x+.06,z-.06,z+.06,.036,.036,white);
  if(s<16298){
   stripe(r-.214,c-.214);
   const inner=k=>mix(6.91,3.416,(k-16276)/22);
   stripe(inner(s),inner(t))
  }
  if(s>=16302)stripe(edge-.214,end-.214)
 }else if(east&&(s>=16770&&s<16990||s>=17260&&s<17462||s>=17692&&s<17776)){
  // Local paint only at #681–696. The sealed width and the two left
  // lanes are continuous through the off-ramp. No physical gore.
  if(s<16990){
   const lip=k=>mix(5.231,1.815,smooth(k,16770,16806));
   band(lip(s),lip(t),.13);
   if(s>=16930){
    const gap=k=>mix(3.416,.26,smooth(k,16930,16990));
    band(1.815+gap(s),1.815+gap(t),.13);
    if(s>=16942)band(r-.214,c-.214,.106);
    if(s%8===0&&gap(t)>.84){
     const x=1.815+gap(t)/2;
     band(2.02,x,.19);band(1.61+gap(s),x,.19)
    }
   }
  }else{
   // Local right merge alongside the existing left pocket. Fade back
   // into the same deck. No change to the median or U-turn opening.
   const [start,full,fade,stop]=s<17500?[17260,17300,17428,17462]:[17692,17724,17744,17776];
   const extra=k=>3.2*smooth(k,start,full)*(1-smooth(k,fade,stop));
   edge=r+extra(s);end=c+extra(t);
   if(s===start)b.road.tri(at(p,r),at(q,end),at(q,c),roadColor,[r/6.4,s/6.4,end/6.4,t/6.4,c/6.4,t/6.4]);
   else if(t===stop)b.road.tri(at(p,r),at(p,edge),at(q,c),roadColor,[r/6.4,s/6.4,edge/6.4,s/6.4,c/6.4,t/6.4]);
   else quadRoad(b.road,p,q,r,edge,c,end,0,0,roadColor,[r/6.4,s/6.4,edge/6.4,t/6.4]);
   band(edge-.214,end-.214,.106);
   if(s%12<4&&Math.min(extra(s),extra(t))>1.3)band(r-.214,c-.214,.142);
   if(s===17406){
    const x=r+1.5;
    band(x,x-.55,.18)
   }
   if(s===17408){
    const x=r+.95;
    b.paint.tri(at(p,x-.49,.018),at(p,x+.53,.018),at(q,x-.58,.018),white)
   }
  }
 }else if(east?!rightExit:!leftExit)band(outerA-(east?inset(s):.214),outerB-(east?inset(t):.214),east&&verge?.106:.149);
 // Always measure dashed lane boundaries from the outside shoulder.
 if((s%12)<4&&!crossings.some(u=>u>=s-1.82&&u<=t+1.82)){
  const u=Math.min(r-l,c-a);
  for(let k=1;k<4;k++){
   if(u-k*W.pw<1.38)break;
   if(east&&k===1&&s>=16770&&s<16990)continue;
   band(east?r-k*W.pw:l+k*W.pw,east?c-k*U.pw:a+k*U.pw,.142)
  }
 }
 for(let sign of [-1,1]){
  const outer=side===sign;
  // Match the driven road's sealed shoulder and gravel, including the
  // final lane merge. Keep the elevated west deck separate up to 11176.
  if(outer&&verge){
   if(bay&&s>=15522&&s<15610)bayWalk(b,p,q,outerA,winter);
   else shoulder(b,p,q,sign>0?edge:l,sign>0?end:a,sign,winter,rightExit);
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
// Elovy outbound beam only. Keep the existing chord and trim both
// its W profile and contact capsule with the same two endpoints.
function elovyRail(b,p,q,A,B,winter,rail,lo,hi){
 if(p.s>=lo&&q.s<=hi)return;
 const cut=p.s<lo?lo:hi,f=(cut-p.s)/(q.s-p.s);
 const m={s:cut,x:mix(p.x,q.x,f),y:mix(p.y,q.y,f),z:mix(p.z,q.z,f),
  rx:mix(p.rx,q.rx,f),rz:mix(p.rz,q.rz,f),fx:mix(p.fx,q.fx,f),fz:mix(p.fz,q.fz,f)};
 const edge={c:mix(A.c,B.c,f)};
 if(p.s<lo)rail(b,p,m,A,edge,winter);
 else rail(b,m,q,edge,B,winter)
}
// OSM 374086904 joins 1259042238. Follow the measured inner lip of
// the existing feeder mesh, not the separate westbound carriageway.
// Delineator placement is approximate. These are flexible markers.
function mergeNose(b,r,winter){
 const lip=[[11340,-13.48,-.038],[11343.071,-13.078,-.045],[11350.351,-12.123,-.007],
  [11357.633,-11.168,.0115],[11364.889,-10.209,.015],[11372.172,-9.254,.015],
  [11379.454,-8.299,.015],[11380.136,-8.006,.015],[11380.603,-7.475,.015],
  [11380.717,-6.785,.015],[11381,-6.785,.015]];
 let prev;
 for(const [s,d,h] of lip){
  const p=r.at(s),l=at(p,d-.016,h-.001),u=at(p,-5.857,-.021+.035*smooth(s,11378,11381));
  const shade=winter?0xededee:0xbdbec2;
  if(s===11340){
   // Fit the unsealed end to the native ground cross section. Only
   // the inside edges meet the existing paved lips at road height.
   const bank=[l,at(p,-13.452,-.307),at(p,-12.26,-.294),at(p,-9.75,-.246),
    at(p,-6.49,-.223),at(p,-5.857,-.021)];
   prev={s,l,u,bank};continue
  }
  if(prev.bank){
   const f=[0,.012,.16,.49,.92,1];
   const edge=t=>l.map((x,j)=>mix(x,u[j],t));
   for(let j=1;j<f.length;j++)b.road.quad(prev.bank[j-1],prev.bank[j],edge(f[j]),edge(f[j-1]),shade,
    [f[j-1],prev.s/6,f[j],s/6],[0,1,0])
  }else b.road.quad(prev.l,prev.u,u,l,shade,[0,prev.s/6,1,s/6],[0,1,0]);
  prev={s,l,u}
 }
 const yellow=0xf2bc30,red=0xd23e28,white=0xfaf5e9;
 // Use the non-colliding paint batch for flexible posts.
 const marker=(p,d,h)=>{
  const post=(lo,hi,col)=>b.paint.rod(at(p,d,h+lo),at(p,d,h+hi),.048,col,6);
  post(0,.29,red);post(.29,.48,white);post(.48,.68,red);
  b.paint.rod(at(p,d,h+.68),at(p,d,h+.69),.048,white,6,0)
 };
 for(const outer of [true,false]){
  let last;
  for(let s=11344;s<=11425;s++){
   const p=r.at(s),t=smooth(s,11384,11425);
   const d=outer?Math.min(-6.48,-13.08+.131*(s-11340))+1.36*t:-6.04+1.23*t;
   let h=.015*(1-smooth(d,-5.49,-5.43));
   if(s<11381){
    const j=lip.findIndex(v=>v[0]>=s),[a,x,y]=lip[Math.max(0,j-1)],[c,z,w]=lip[j];
    const f=(s-a)/(c-a||1);
    h=mix(mix(y,w,f),-.021+.035*smooth(s,11378,11381),clamp((d-mix(x,z,f))/(-5.857-mix(x,z,f)),0,1))
   }
   const l=at(p,d-.086,h+.049),u=at(p,d+.086,h+.049);
   const a=at(p,d-.098,h-.045),c=at(p,d+.098,h-.045);
   if(last){
    if(s<=11422){
     b.solid.quad(last.l,last.u,u,l,yellow,undefined,[0,1,0]);
     b.solid.quad(last.a,last.l,l,a,0xb98524);
     b.solid.quad(last.u,last.c,c,u,0xd59e2a);
     if(s===11345)b.solid.quad(last.a,last.c,last.u,last.l,yellow);
     if(s===11422)b.solid.quad(l,u,c,a,yellow)
    }else quadRoad(b.paint,last.p,p,last.d-.071,last.d+.071,d-.071,d+.071,.032,.032,white)
   }
   if(s>=11348&&(s-11348)%6===0&&s<=11420)marker(p,d,h+.048);
   last={p,l,u,a,c,d}
  }
 }
}
export function dualRoad(b,r,p,q,winter,rail){
 const s=p.s,t=q.s,A=tractProfile(s),B=tractProfile(t);
 // The left branch crosses the beam at 19590.45–19605.00.
 let lo=19590,hi=19605.35;
 // Outbound zebra at 19158. Half-width 1.62 plus 0.31 beam and
 // 0.23 pedestrian radii. The opposite road is over 100 m away.
 if(t>19155.82&&s<19160.18){lo=19155.82;hi=19160.18}
 const back=westPoint(r,s,A),next=westPoint(r,t,B);
 carriage(b,p,q,A,B,0,1,false,winter,r.crossings);
 carriage(b,back,next,A,B,0,-1,false,winter,returnCrossings);
 // Retain the soil nose, and the full independent west rail.
 if(t>lo&&s<hi){
  elovyRail(b,p,q,A,B,winter,rail,lo,hi);
  rail(b,back,next,{c:A.back*.5+1.04},{c:B.back*.5+1.04},winter);
  return
 }
 if(s>=10952&&s<11176)bridgeSupport(b,back,next,A,B);
 if(s<22466&&!(s>11415&&s<11502||s>17444&&s<17597||s>18382&&s<18439||s>20998&&s<21060||s>22348&&s<22408)){
  if(s>=13616&&s<13624){
   // OSM 530895047. Clip each W-beam independently at the mapped
   // asphalt, including the 0.31 m contact cap on each rail end.
   const clip=(u,v,left,right,lo,hi)=>{
    if(s>=lo&&t<=hi)return;
    const cut=s<lo?lo:hi,f=(cut-s)/(t-s);
    const m={s:cut,x:mix(u.x,v.x,f),y:mix(u.y,v.y,f),z:mix(u.z,v.z,f),
     rx:mix(u.rx,v.rx,f),rz:mix(u.rz,v.rz,f),fx:mix(u.fx,v.fx,f),fz:mix(u.fz,v.fz,f)};
    const mid={c:mix(left.c,right.c,f)};
    if(s<lo)rail(b,u,m,left,mid,winter);
    else rail(b,m,v,mid,right,winter)
   };
   clip(p,q,A,B,13617.35,13623.86);
   clip(back,next,{c:A.back*.5+1.04},{c:B.back*.5+1.04},13616.74,13622.67);
   return
  }
  // Volchiy–Zharki, views 745–759. The outbound left rail is absent
  // through #758; restart near #759 in the observed transition bracket.
  if(s<18656||s>=19100){
   if(s<11340||s>=11416)rail(b,p,q,A,B,winter);
   else if(s===11340)mergeNose(b,r,winter);
  }
  else if(s<18666)rail(b,p,q,{c:A.c-.54*smooth(s,18656,18666)},
   {c:B.c-.54*smooth(t,18656,18666)},winter);
  if(A.split>2.65)rail(b,back,next,{c:A.back*.5+1.04},{c:B.back*.5+1.04},winter)
 }
 if(s>=10650&&s<10880||s>11600&&s<16650){
  if(A.split<2.8)quadRoad(b.solid,p,q,A.c-A.split,A.c,B.c-B.split,B.c,.029,.029,winter?0xe3e6ee:0x958f83)
 }
 if(s>10954&&s<11176||s>=17976&&s<18110)rail(b,back,next,{c:-A.back*.5},{c:-B.back*.5},winter);
 // Continuous outside W-beam, including opposite the median opening.
 // crashRail shares the exact endpoints with the collision capsule.
 if(s>18004&&s<18666)rail(b,p,q,{c:A.r+1.03+.54*smooth(s,18656,18666)},
  {c:B.r+1.03+.54*smooth(t,18656,18666)},winter)
}
