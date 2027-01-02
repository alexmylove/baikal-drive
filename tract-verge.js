import {width,mix,smooth} from './route.js';
import {landTone} from './land-tone.js';
import {guardRails} from './guardrail.js';
import {beams,bridges,concreteRuns,turnBoards,roadEdge,deckAt,beamAt,twoLaneTract} from './road-edge.js';
import {at,quadRoad,boardTexture,roadSign} from './mesh.js';
import {tractDisplay} from './tract-retail.js';
import {drawTractSpans} from './tract-spans.js';
import {exitNear} from './crossings.js';

const sky=[0,1,0];
const drain=s=>s>=47986&&s<=48258;
// The edge, tyre contact and spray all use the same local section.
export function shoulder(b,p,q,edge,next,k,winter,opening){
 // At Taltsy the existing spur and concrete strip start at the new
 // pavement edge. Do not spread the snow berm across the parking rows.
 if(k>0&&p.s>=48414&&p.s<48480){
  if(p.s===48420)quadRoad(b.road,p,q,edge,9,next,9,-.005,-.005,winter?0xfafafa:0xc2c3c0);
  return
 }
 const a=roadEdge(p.s,k),c=roadEdge(q.s,k);
 const u=a.hard,v=c.hard,f=u+a.loose,g=v+c.loose;
 function ribbon(batch,l,r,x,z,y,h,tone,scale=3){
  const A=at(p,edge+k*l,y),B=at(p,edge+k*r,h),D=at(q,next+k*x,y),C=at(q,next+k*z,h);
  const a=(edge+k*l)/scale,b=(edge+k*r)/scale;
  if(k>0)batch.quad(A,B,C,D,tone,[a,p.s/scale,b,q.s/scale],sky);
  else batch.quad(B,A,D,C,tone,[b,p.s/scale,a,q.s/scale],sky)
 }
 // Sealed edge strip, wheel-worn mineral shoulder, and graded verge.
 ribbon(b.road,0,u,0,v,0,-.013,winter?0xfafafa:0xc2c3c0,6.4);
 const deck=deckAt((p.s+q.s)*.5);
 if(deck){
  ribbon(b.road,u,1.14,v,1.14,-.013,-.024,winter?0xe7eaed:0xbabab8,6.4);
  return
 }
 if(opening){
  ribbon(b.gravel,u,f,v,g,-.022,-.072,winter?0xe6e5e3:0xcad3dc);
  return
 }
 ribbon(b.gravel,u,u+.19,v,v+.19,-.013,-.024,winter?0xc0c3c9:0xb5c6cf);
 ribbon(b.gravel,u+.19,f,v+.19,g,-.024,-.089,winter?0xceced4:0xd9e4ed);
 if(k===-1&&drain(p.s)){
  ribbon(b.concrete,f,f+.41,g,g+.41,-.09,-.193,0x928e85);
  ribbon(b.concrete,f+.41,f+.88,g+.41,g+.88,-.193,.034,0xb4b0a7);
  ribbon(winter?b.snow:b.turf,f+.88,5.4,g+.88,5.4,.034,-.24,winter?0xedeeeb:0x9ca578,5);
  return
 }
 // Drainage swale between the mineral shoulder and the forest track.
 if(p.s>=55176&&p.s<55256&&(k<0||p.s>=55220)){
  // Preserve the original contact triangles at the gravel lip.
  const x=f+.22+.137*Math.sin(p.s*.72),y=g+.22+.137*Math.sin(q.s*.72);
  if(!winter)ribbon(b.gravel,f,x,g,y,-.089,-.115,0xafbabd);
  const turf=winter?b.snow:b.turf;
  const h=winter?.12:.08;
  ribbon(turf,f,f+.75,g,g+.75,-.088,-.192,winter?0xd5dce1:0x809267);
  ribbon(turf,f+.75,f+1.54,g+.75,g+1.54,-.192,h,winter?0xe2e6e9:0xb0c598);
  ribbon(turf,f+1.54,4.52,g+1.54,4.52,h,-.22,winter?0xdbe0e6:0xbbc69d);
  return
 }
 const x=f+.22+.137*Math.sin(p.s*.72),y=g+.22+.137*Math.sin(q.s*.72);
 if(winter){
  ribbon(b.snow,f-.09,x+.3,g-.09,y+.3,-.085,.137,0xd4d8dc);
  ribbon(b.snow,x+.3,4.7,y+.3,4.7,.137,-.211,0xe5e9f1,5)
 }else{
  ribbon(b.gravel,f,x,g,y,-.089,-.115,0xafbabd);
  const verge=b.turf,idx=verge.pos.length/3;
  const put=(p,d,h,soil)=>{
   const pt=at(p,d,h),[x,,z]=pt,t=landTone(x,z);
   // Muted straw at the gravel lip, cooler greens towards the understorey.
   t.r*=1+soil*.21;t.g*=1-soil*.125;t.b*=1-soil*.16;
   verge.vertex(pt,sky,t,x/9,z/9)
  };
  put(p,edge+k*x,-.115,1);put(p,edge+k*5.51,-.226,0);
  put(q,next+k*5.51,-.226,0);put(q,next+k*y,-.115,1);
  if(k>0)verge.idx.push(idx,idx+1,idx+2,idx,idx+2,idx+3);
  else verge.idx.push(idx,idx+2,idx+1,idx,idx+3,idx+2)
 }
}

function bridge(b,r,lo,hi,[a,z],winter){
 const start=Math.max(lo,a),end=Math.min(hi,z);
 if(start>=end)return;
 const red=winter?0x9d4544:0x9b2b24;
 for(const k of [-1,1]){
  let s=start;
  while(s<end-1e-5){
   const t=Math.min(end,s+1.89),p=r.at(s),q=r.at(t),d=k*(width(s).fw+1.03),e=k*(width(t).fw+1.03);
   const v=(x,h)=>at(p,d+k*x,h),w=(x,h)=>at(q,e+k*x,h);
   const strip=(x,y,j,h,col)=>b.solid.quad(v(x,j),v(y,h),w(y,h),w(x,j),col);
   strip(.171,.171,-.051,.16,0x757576);strip(.171,1.42,.16,.16,winter?0xeaf0f3:0xaba7a0);
   strip(1.42,1.42,.16,-1.05,0x878683);
   for(const h of [.319,1.085,1.268]){
    const radius=h>1.2?.038:.026;
    b.metal.rod(v(1.31,h),w(1.31,h),radius,winter&&h>1.2?0xe3e8ec:red,5)
   }
   b.metal.rod(v(1.31,.127),v(1.31,1.271),.052,red,4);
   for(let j=1;j<=7;j++){
    const u=r.at(mix(s,t,j/8)),x=k*(width(u.s).fw+2.34);
    b.metal.rod(at(u,x,.316),at(u,x,1.091),.017,red,4)
   }
   s=t
  }
 }
}
function blocks(b,r,lo,hi,a,z,winter){
 for(let s=Math.max(lo,a);s<Math.min(hi,z)-.0001;){
  const n=Math.floor((s-a)/3.2+.00001),t=Math.min(hi,z,a+(n+1)*3.2);
  const cross=u=>{
   const p=r.at(u),d=width(u).edge+.829,h=smooth(Math.min(u-a,z-u),0,4.8);
   return [[0,-.112],[0,.113],[.175,.396],[.232,.814],[.417,.814],[.56,-.1]]
    .map(([x,y])=>at(p,d+x,y*h-.03))
  };
  const x=cross(s),y=cross(t);
  for(let j=0;j<5;j++)b.solid.quad(x[j],x[j+1],y[j+1],y[j],j===3&&winter?0xe6ecef:n%2?0x46474a:0xc7c8c0,undefined,null,.8);
  const physical=b.solid.contact;
  if(physical){
   // The wall solver expands a line by its radius at both ends. Concrete
   // blocks have abrupt footprint ends, not capsules, and the exposed tips
   // taper down to the road. Use short boxes over the actual drawn faces.
   const taper=Math.min(s-a,z-t)<4.8,count=taper?Math.ceil((t-s)/.37):1;
   const section=u=>x.map((v,k)=>v.map((m,j)=>mix(m,y[k][j],u)));
   const centre=c=>[(c[0][0]+c[5][0])*.5,(c[0][2]+c[5][2])*.5];
   const span=c=>Math.hypot(c[0][0]-c[5][0],c[0][2]-c[5][2]);
   for(let j=0;j<count;j++){
    const P=section(j/count),Q=section((j+1)/count),A=centre(P),B=centre(Q);
    const dx=B[0]-A[0],dz=B[1]-A[1],L=Math.hypot(dx,dz);
    const bottom=Math.min(P[0][1],P[5][1],Q[0][1],Q[5][1]);
    const top=Math.max(P[3][1],P[4][1],Q[3][1],Q[4][1]);
    if(top<=bottom||L<.002)continue;
    physical.box((A[0]+B[0])*.5,bottom,(A[1]+B[1])*.5,
     Math.atan2(dx,-dz),Math.max(span(P),span(Q)),L+.006,top-bottom,'barrier')
   }
  }
  if(n%3===0&&t-s>1)b.lit.box(r.at(s+.62),width(s).r+.992,.614,0,.066,.094,.076,0xbc401e);
  s=t
 }
}

export function bendBoards(b,r,g,lo,hi,runs=turnBoards){
 // The existing centreline bends left from 143° at 30200 to 118.5° at 30350.
 for(const [a,z,k] of runs){
  if(z<lo||a>=hi)continue;
  for(let s=a;s<=z;s+=26){
   if(s<lo||s>=hi||exitNear(s,k,2,4)||a!==30209&&!beamAt(s,k))continue;
   const p=r.at(s),d=k*(width(s).fw+1.74),dir=-k;
   b.metal.rod(at(p,d,-.19),at(p,d,2.4),.042,0x93999a);
   b.physical?.circle(...at(p,d,-.19),.042,2.59,'bend-marker');
   const tex=boardTexture(192,192,c=>{
    c.fillStyle='#ddf03a';c.fillRect(0,0,192,192);
    c.fillStyle='#bd241b';c.fillRect(15,15,162,162);
    c.save();c.translate(96,96);c.scale(dir,1);
    c.beginPath();c.moveTo(-68,-81);c.lineTo(-8,-81);c.lineTo(66,0);
    c.lineTo(-8,81);c.lineTo(-68,81);c.lineTo(5,0);c.closePath();c.fillStyle='#fffef6';c.fill();c.restore()
   });
   const size=a===30209?1.18:.941;
   roadSign(g,p,d,2.19,-.077,size,size,tex,-k*.32)
  }
 }
}
const zinc=0x9ca1a1;
function lamp(b,p,d,winter){
 const pt=(x,h,s)=>at(p,d+x,h,s);
 b.concrete.rod(pt(0,-.55),pt(0,.255),.203,0xa9a7a4,8,.198);
 b.metal.rod(pt(0,.246),pt(0,8.231),.119,zinc,9,.059);
 b.solid.rod(pt(0,.256),pt(0,.313),.157,0x55585a,8);
 // Retroreflective diagonal band on the forward and reverse faces.
 b.solid.rod(pt(0,.52),pt(0,1.96),.121,0xeee9dc,10,.115);
 for(let l=0;l<4;l++){
  const h=.595+l*.326;
  for(let k=0;k<10;k++){
   const ref=(i,y)=>{const a=i*Math.PI/5;return pt(.122*Math.cos(a),y-.113*Math.cos(a),.122*Math.sin(a))};
   b.solid.quad(ref(k,h),ref(k+1,h),ref(k+1,h+.146),ref(k,h+.146),0x242729)
  }
 }
 for(const h of [7.6,8.115])b.metal.rod(pt(0,h),pt(0,h+.062),.084,0x3f4548,7);
 b.metal.rod(pt(-.027,7.597),pt(-.85,8.571),.032,zinc);
 b.metal.rod(pt(0,8.065),pt(-.377,8.525),.048,zinc);
 b.metal.rod(pt(-.377,8.525),pt(-2.251,8.928),.044,zinc);
 b.solid.box(p,d-2.37,8.911,0,.774,.102,.313,0x434748);
 b.metal.box(p,d-2.377,9.015,0,.611,.036,.257,winter?0xe5e8eb:0x878d91);
 b.lit.box(p,d-2.476,8.889,0,.506,.031,.27,0xd3d2c8);
 b.bulbs?.push(at(p,d-2.476,8.924))
}
function lightRow(r,b,lo,hi,winter){
 const step=41.5;
 const pole=i=>{
  const seed=22521+i*step;
  for(const shift of [0,4,-4,9,-9,14,-14]){
   const s=seed+shift;
   if(!twoLaneTract(s)||deckAt(s)||exitNear(s,1,2.43,3.8)||
      r.crossings.some(k=>Math.abs(k-s)<3))continue;
   // Existing planted strip between the road and the museum lot.
   if(s>=48422&&s<=48480)return [r.at(s),8.43];
   return [r.at(s),width(s).r+2.221+.162*Math.sin(s*.023)]
  }
 };
 for(let i=Math.max(0,Math.floor((lo-22521)/step)-1);22521+i*step<hi+14;i++){
  const cur=pole(i);
  if(!cur)continue;
  const [p,d]=cur;
  if(p.s<lo||p.s>=hi)continue;
  lamp(b,p,d,winter);
  const ahead=pole(i+1)||pole(i+2)||pole(i+3);
  if(!ahead)continue;
  const [q,e]=ahead;
  for(const h of [7.287,7.665]){
   const start=at(p,d+.101,h),end=at(q,e+.101,h);
   let a=start;
   for(let j=1;j<=6;j++){
    const u=j/6,pt=start.map((x,k)=>mix(x,end[k],u));
    pt[1]-=4*u*(1-u)*Math.min(.896,(q.s-p.s)*.012);
    b.solid.rod(a,pt,h<7.5?.012:.016,0x252629,3);a=pt
   }
  }
 }
}
export function tractDetails(r,b,g,lo,hi,winter){
 if((hi>12111&&lo<12112)||(hi>15347&&lo<15348))drawTractSpans(b.solid.contact?.world,b,lo,hi,winter);
  if(lo<=14096&&hi>14096)tractDisplay(r,b,g);
 if(hi<=22504||lo>=64639)return;
 guardRails(r,b,lo,hi,beams,winter);
 for(const span of bridges)bridge(b,r,lo,hi,span,winter);
 for(const [a,z] of concreteRuns)if(z>lo&&a<hi)blocks(b,r,lo,hi,a,z,winter);
 bendBoards(b,r,g,lo,hi);
 lightRow(r,b,lo,hi,winter)
}
