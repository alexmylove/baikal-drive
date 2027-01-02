import {lakeInformation} from './lake-information.js';
import {desktopTier} from './desktop-quality.js';
import {at,axis,boardTexture,roadSign,quadRoad} from './mesh.js';
import {guardRails} from './guardrail.js';
import {PIER as FINISH,centre,portLevel,END_SPUR} from './port-road.js';
import {width,rng} from './route.js';
import {exitNear} from './crossings.js';
import {parkingRows} from './vehicle-park.js';
import {lakeRails,parallelBays,lakeBreaks} from './lake-profile.js';

const winterPaint=0x9ca3a4,dryPaint=0xc9c9bf;
function parkingMark(r,b,s,d,e,color){
 const a=r.at(s-.048),q=r.at(s+.048);
 quadRoad(b.paint,a,q,d,e,d,e,.021,.021,color)
}
function bays(world,b,g,index){
 const lo=index*250,hi=lo+250,r=world.route,winter=world.winter;
 if(hi<68257||lo>71777)return;
 const within=s=>s>=lo&&s<hi;
 const cars=[],rand=rng(1134+index),color=winter?winterPaint:dryPaint;
 const pavement={paving(x,z){return r.past(x,z,lo+125).y+.009}};
 for(const s of parallelBays){
  if(!within(s))continue;
  const w=width(s);
  if(w.park<2.36)continue;
  parkingMark(r,b,s-2.92,3.737,5.86,color);
  parkingMark(r,b,s+2.92,3.737,5.86,color);
  const fraction=s>69324&&s<69584?.79:s>69930&&s<70376?.4:s<68675?.42:s>70822?.36:.155;
  if(rand()<fraction&&!lakeBreaks.some(pos=>Math.abs(pos-s)<8))
   cars.push([s,4.817,1,false,Math.floor(s*11),false,1.161,false])
 }
 // Gorkogo, the 2026 forward/reverse views near s70601 show transverse
 // bay separators in this gap between the two existing parallel rows.
 // Reuse the surrounding marking width and palette, spacing illustrative.
 // Paint only: do not extend parallelBays or consume its parked-car RNG.
 for(let j=1;j<5;j++){
  const s=70589.44+(70621-70589.44)*j/5;
  if(within(s)&&width(s).park>=2.36)parkingMark(r,b,s,3.737,5.86,color)
 }
 for(const [s,d,n,a] of [[71410,6.17,6,true],[71428,6.17,5,true],[71516,4.951,5,false]]){
  if(within(s))cars.push([s,d,n,a,s,false,a?2.54:1.291]);
 }
 // One grid shared by painted bays and parked cars. The central 8.25 m
 // pull-through space fits the car parallel with the kerb on autopilot.
 if(within(FINISH)){
  const pitch=2.75;
  for(let i=-26.5;i<=6.5;i++){
   if(Math.abs(i)<1.5)continue;
   const edge=10.16+.26*Math.cos(i*6.92);
   parkingMark(r,b,FINISH+i*pitch,4.71+.28*Math.sin(i*2),edge,winter?0xa3a5a3:Math.abs(i)%4<1?0x858784:0x999a94)
  }
  // Keep the 14 m exit clear. The car is still diagonal to its lane
  // when pulling away from the finish to the harbour road.
  cars.push([FINISH-22.5*pitch,7.49,8,true,71656,false,2.95,false])
 }
 if(within(69774)){
  cars.push([69767.86,-9.491,2,true,879815093,false,2.52,false]);
  cars.push([69781.42,-9.341,1,true,12124071401,false,2.52,false])
 }
 parkingRows(g,r,cars,winter,b,pavement)
}
function banner(ctx,w,h){
 ctx.fillStyle='#e3ded6';ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#345362';ctx.beginPath();ctx.arc(w/2,135,86,0,Math.PI*2);ctx.fill();
 ctx.save();ctx.clip();ctx.fillStyle='#d3e2e4';
 ctx.beginPath();ctx.moveTo(20,146);ctx.lineTo(99,67);ctx.lineTo(139,122);ctx.lineTo(164,96);ctx.lineTo(238,151);ctx.fill();
 ctx.strokeStyle='#c3d6e0';ctx.lineWidth=5;
 for(let j=0;j<4;j++){ctx.beginPath();ctx.moveTo(25,159+j*15);ctx.bezierCurveTo(89,131+j*15,133,187+j*15,227,144+j*15);ctx.stroke()}
 ctx.restore();
 ctx.fillStyle='#2d505e';ctx.textAlign='center';ctx.font='bold 53px Arial';ctx.fillText('БАЙКАЛ',128,h-34,226)
}
function lights(world,b,g,index){
 // The last streamed tile is 286; its actual street extends to the wheel.
 // Do not discard the existing terminal pole list because of nominal 250m bounds.
 const r=world.route,lo=index*250,hi=index===286?END_SPUR:lo+250,winter=world.winter;
 const pole=(s,d,flyer=false,twin=false)=>{
  if(s<lo||s>=hi||exitNear(s,Math.sign(d),1,.7)||lakeBreaks.some(k=>Math.abs(k-s)<3))return;
  const p=r.at(s),side=Math.sign(d),terminal=s>=71750;
  if(terminal){
   // The road extrapolation carries the end-of-survey height; the actual
   // raised walk or verge is elsewhere. Anchor the foot to its own surface.
   const q=r.at(s,d);
   p.y=s<71812?portLevel(s,p.y)+.122:world.contactGround(q.x,q.z,q);
   b.metal.contact?.circle(...at(p,d,-.14),.17,8.62,'port-light-pole');
  }
  const metal=0x969da0,steel=0x777e81;
  b.metal.rod(at(p,d,-.38),at(p,d,8.48),.116,metal,8,.061);
  b.metal.rod(at(p,d,-.14),at(p,d,.35),.17,steel,8,.138);
  b.solid.box(p,d-.07*side,.511,0,.071,.604,.129,0x939390);
  for(const sign of twin?[-1,1]:[1]){
   const u=side*sign;
   b.metal.rod(at(p,d,8.27),at(p,d-.167*u,8.657),.057,metal,6);
   b.metal.rod(at(p,d-.167*u,8.657),at(p,d-.468*u,8.757),.055,metal,6,.041);
   b.metal.rod(at(p,d-.468*u,8.757),at(p,d-2.256*u,9.041),.045,metal,6,.042);
   b.solid.box(p,d-2.414*u,9,0,.813,.097,.285,winter?0xc0c7ca:0x687476);
   const bulb=at(p,d-2.462*u,8.969);
   // Explicit mount height for the last, extended road; both the halo and
   // the existing batched street field retain their normal night behaviour.
   b.bulbs?.push(terminal?[...bulb,false,8.969]:bulb);
   b.lit.box(p,d-2.462*u,8.971,0,.574,.039,.266,0xeaf0f0);
  }
  if(flyer){
   const z=d-.515*side;
   for(const h of [3.632,5.622])b.metal.box(p,z,h,0,1.014,.031,.047,steel);
   roadSign(g,p,z,4.636,0,.926,1.986,boardTexture(256,531,banner),.037)
  }
 };
 // The 2025 section comprises 125 luminaires from the mooring to
 // the wheel. The 2026 views put the main supports inland.
 for(let s=64643;s<68400;s+=33.84){
  if(s>67427&&s<67730)pole(s,5.969,s<67510);
  else if(s>66970&&s<67152)pole(s,4.484,true);
  // The oblique exit of way 82212646 crosses the standard lamp pitch.
  // Keep the entire fixture and its light together on the inland verge.
  else if(Math.abs(s-67384.04)<.01)pole(s-2,width(s-2).l-1.98,true);
  else pole(s,width(s).l-1.98,s<66690||s>67183)
 }
 for(let i=0;i<125;i++){
  // This spacing is interpolated. Leave room in front of the mapped
  // seat (5063311554) while keeping the same set of supports and lights.
  const s=68400+(71959-68400)*i/124+(i===58?1.69:0);
  if(s>=71812)break;
  // The extrapolated support 71758.089 falls inside OSM building 287000339.
  // It was never visible in the previous sector-clamped build; do not activate it.
  if(s>71750&&s<71765)continue;
  const d=width(s).l-(s<71045?1.33:2);
  pole(s,d,i%3===0,s>=71557)
 }
 // The 2025 lighting project reaches the Ferris wheel. These five
 // interpolated supports avoid entrances and mapped street openings.
 // The old 71879 candidate is inside mapped building 287000346. A
 // six-metre shift places its same interpolated pole on the open verge.
 for(const s of [71836,71885,71904,71934,71966])pole(s,centre(s)-5.72,false,true);
}
// House side of the Cheremshanka crossing. Fig. 5, Khomut et al.
// (2021) shows two pink beams and alternating pale/dark curb blocks.
// Leave 0.15 m beyond the opposite station for the window trim.
// The post at 71781.42 was 0.49 m inside Gorkogo 103.
function cheremshankaWalk(b,point,offset,end){
 const start=71782.15,panels=5,paint=0xc48b95,cap=0xd6a6af;
 const node=t=>{
  const p=point(t),d=offset(p);
  return {p,d,at:(x,h)=>at(p,d+x,h)}
 };
 const S=b.solid;
 function beam(B,l,r,y,h,color,first,last){
  const w=.055,top=y+h;
  const a=l.at(-w,y),c=l.at(w,y),e=r.at(w,y),f=r.at(-w,y);
  const A=l.at(-w,top),C=l.at(w,top),E=r.at(w,top),F=r.at(-w,top);
  B.quad(c,e,E,C,color);
  B.quad(f,a,A,F,color);
  B.quad(A,C,E,F,color);
  B.quad(f,e,c,a,color);
  if(first)B.quad(a,c,C,A,color);
  if(last)B.quad(e,f,F,E,color)
 }
 const step=(end-start)/panels;
 let l=node(start);
 for(let i=0;i<panels;i++){
  const r=node(start+step*(i+1)),first=i===0,last=i===panels-1;
  b.metal.contact?.edge(l.at(0,.035),r.at(0,.035),.055,1.05,'bridge-rail');
  S.box(l.p,l.d,.04,0,.113,1.117,.117,paint);
  beam(S,l,r,-.72,1.068,i%2?0x43454a:0xd6d4c9,first,last);
  beam(b.metal,l,r,.348,.105,paint,first,last);
  beam(b.metal,l,r,1.038,.074,cap,first,last);
  l=r
 }
 S.box(l.p,l.d,.04,0,.113,1.117,.117,paint)
}
function bridgeRails(b,r,s,side,length,d,paint){
 const terminal=s===71786;
 // Cheremshanka stream ways 384003045/384003046 run under this deck.
 // The right edge joins the existing quay railing's exact 8m opening;
 // left post line stays on the outer walk, never in the driving lane.
 if(terminal&&side>0)length=8;
 const point=t=>{
  const p=r.at(t);
  if(terminal)p.y=portLevel(t,p.y)+.122;
  return p
 };
 const offset=p=>terminal?(side>0?width(p.s).r+2.01:width(p.s).l-4.58):d;
 if(terminal&&side<0)return cheremshankaWalk(b,point,offset,s+length*.5);
 const n=Math.ceil(length/1.94);
 const h=.951;
 for(let i=0;i<n;i++){
  const p=point(s+length*(i/n-.5)),q=point(s+length*((i+1)/n-.5));
  const e=offset(p),f=offset(q);
  b.metal.contact?.edge(at(p,e,.035),at(q,f,.035),.055,1.05,'bridge-rail');
  b.solid.box(p,e,.04,0,.113,h+.166,.117,paint);
  for(const v of [.276,.637,1.07])b.metal.rod(at(p,e,v),at(q,f,v),.039,paint,5);
  for(const v of [.217,.506,.784]){
   const a=point(p.s+v*(q.s-p.s));
   b.metal.rod(at(a,offset(a),.254),at(a,offset(a),1.081),.021,paint,4)
  }
  b.solid.quad(at(p,e-.129*side,-.72),at(q,f-.129*side,-.72),at(q,f-.129*side,.164),at(p,e-.129*side,.164),0x777775);
  b.solid.quad(at(p,e-.162*side,.163),at(p,e+.108*side,.163),at(q,f+.108*side,.163),at(q,f-.162*side,.163),0x90908a)
 }
 const q=point(s+length*.5);
 b.solid.box(q,offset(q),.04,0,.113,h+.166,.117,paint)
}
function memoryStone(world,b){
 const x=22283.83,z=33773.19,S=b.solid;
 const p=axis(x,world.ground(x,z),z,world.route.at(71572.2).h-Math.PI/2);
 const ring=[[-.56,-.23],[-.26,-.417],[.42,-.384],[.604,-.119],[.48,.38],[-.348,.377],[-.631,.16]];
 const low=ring.map(([x,z])=>at(p,x,-.182,z));
 const high=ring.map(([x,z],i)=>at(p,.03+x*.79,[1.19,1.329,1.24,1.108,.98,1.16,1.073][i],z*.75));
 const crown=at(p,.021,1.394,.036);
 for(let i=0;i<ring.length;i++){
  const j=(i+1)%ring.length;
  S.quad(low[i],low[j],high[j],high[i],i%2?0x777875:0x696863);
  S.tri(high[i],high[j],crown,world.winter?0xdbe1e3:i%2?0x8b8b84:0x777872)
 }
 S.box(p,.073,.578,-.361,.507,.427,.077,0x303436);
 for(let j=0;j<3;j++)S.box(p,.073,.69+j*.086,-.405,j===1?.394:.28,.021,.013,0xbda783);
 S.contact?.box(x,p.y-.161,z,p.h,1.078,.761,1.541,'memorial-13042475738')
}
// One actual six-wire suspension span from the 2026 views at the west
// entrance of Gorkogo. The two support coordinates are a multi-view
// estimate, not electrical or survey data. No unverified adjacent spans.
function shorelineUtility2026(world,b,index){
 if(index!==274)return;
 const r=world.route,B=b.solid,M=b.metal,snow=world.winter,
   detail=!world.mobile&&desktopTier===0;
 const points=[[68610.95,-9.147],[68697.03,-6.597]].map(([s,d])=>{
  const q=r.at(s,d);q.y=world.contactGround(q.x,q.z,r.past(q.x,q.z,s));return q
 });
 const arms=[10.40,11.16,11.92],top=13.08,wireColor=0x474541;
 for(let k=0;k<points.length;k++){
  const p=points[k],stone=0x8c8981,metal=0x515254,insulator=0x849396;
  // Actual separate concrete mast landward of the lighting supports.
  B.contact?.circle(p.x,p.y-.16,p.z,.177,top+.33,'shore-utility-2026');
  B.rod(at(p,0,-.16),at(p,0,.37),.177,0x78766f,detail?8:4,.161);
  B.rod(at(p,0,.37),at(p,0,top),.161,stone,detail?8:4,.10);
  const a=at(p,0,top),N=detail?8:4;
  for(let j=0;j<N;j++){
   const x=j*2*Math.PI/N,y=(j+1)*2*Math.PI/N;
   B.tri(a,at(p,.10*Math.cos(x),top,.10*Math.sin(x)),at(p,.10*Math.cos(y),top,.10*Math.sin(y)),snow?0xb7bdba:stone,undefined,[0,1,0])
  }
  for(const yy of arms){
   // Three narrow steel transverse supports, two small ceramic stubs each.
   M.rod(at(p,-.88,yy),at(p,.88,yy),.022,metal,4);
   for(const side of [-1,1]){
    const x=side*.79;
    M.rod(at(p,x,yy),at(p,x,yy+.20),.042,insulator,detail?6:4,.035);
    if(detail){
     for(const z of [.058,.126,.184])M.rod(at(p,x,yy+z),at(p,x,yy+z+.029),.073,0x788287,6,.055);
     M.rod(at(p,side*.12,yy-.125),at(p,side*.73,yy-.04),.014,metal,3)
    }
   }
  }
  // Schematic mounting band and cable coil only on the closer mast.
  if(detail&&k===1){
   for(const h of [3.4,6.45,8.14])M.rod(at(p,0,h),at(p,0,h+.062),.171,metal,8);
   for(let j=0;j<10;j++){const point=a=>at(p,.175,5.24+.24*Math.cos(a),.18*Math.sin(a));M.rod(point(j*Math.PI/5),point((j+1)*Math.PI/5),.016,wireColor,4)}
  }
 }
 const [a,c]=points,steps=detail?9:5;
 for(const y of arms)for(const side of [-1,1]){
  const A=at(a,side*.79,y+.20),C=at(c,side*.79,y+.20);
  const fn=t=>[A[0]+(C[0]-A[0])*t,A[1]+(C[1]-A[1])*t-1.10*4*t*(1-t),A[2]+(C[2]-A[2])*t];
  // Thin static dark geometry only, well above the pedestrian/vehicle
  // corridor. Radius <.024 means the native rod writer has no contact.
  // Detail on both presets shares this same exact sag profile.
  let A0=fn(0);
  for(let j=1;j<=steps;j++){const V=fn(j/steps);M.rod(A0,V,detail?.0145:.0175,wireColor,detail?4:3);A0=V}
 }
}
// Gorkogo 2A: actual 2026 roadside volume, not in the local OSM house list.
// The map outline and street angles support only an approximate exterior.
// Keep the intact road/shore terrain; a continuous foundation reaches the
// existing sloped ground, never invent a walkable terrace or open interior.
function shore2A(world,b){
 const r=world.route,c=r.at(71257.43,14.17),h=c.h+Math.PI/2,W=32.8,D=10.7;
 const p=axis(c.x,r.at(71257.43).y-.18,c.z,h),left=-W/2,right=W/2,front=-D/2,back=D/2,join=4.0;
 const Q=(u,y,v)=>at(p,u,y,v),detail=!world.mobile&&desktopTier===0;
 let bottom=0;
 for(let a=0;a<=12;a++)for(let n=0;n<=6;n++){
  const [x,,z]=Q(left+W*a/12,0,front+D*n/6),q=r.past(x,z,71257.43);
  bottom=Math.min(bottom,world.contactGround(x,z,q)-p.y)
 }
 bottom-=.78;
 const B=Object.create(b.solid),M=Object.create(b.metal);B.contact=M.contact=null;
 const G=(u,y,v,w,dy,l,col)=>B.box(p,u,y,v,w,dy,l,col);
 const panel=(a,z,y,H,v,col)=>B.quad(Q(a,y,v),Q(z,y,v),Q(z,H,v),Q(a,H,v),col);
 const wall=0x9e9d90,shade=0x85857c,recess=0x535550,cream=0xb9b8ad,glass=0x596568,plinth=0x585a56,iron=0x674338,snow=world.winter;
 // One low exterior barrier matches the closed plan; upper decorative
 // panels/stairs have no separate blockers or claimed playable surfaces.
 b.solid.contact?.box(p.x,p.y+bottom,p.z,h,W,D,3.38-bottom,'gorkogo-2a');
 G(0,bottom,0,W,.11-bottom,D,plinth);
 // Main high volume southeast; the lower garage terrace is at the
 // northwest end. Source shows a single-slope high streetward roof.
 const main=(left+join)/2,L=join-left,Hf=9.58,Hr=6.96;
 G(main,.02,0,L,2.68,D,plinth);
 const tile=(a,z,y,H,v=front)=>{
  if(z-a<.02||H-y<.02)return;
  // Tile joints are small physical gaps over a darker backing, not
  // coplanar painted outlines. Detail levels share the actual openings.
  panel(a,z,y,H,v+.032,shade);
  const nx=Math.max(1,Math.ceil((z-a)/(detail?1.16:2.26))),ny=Math.max(1,Math.ceil((H-y)/(detail?.77:1.55)));
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
   const x=a+(z-a)*i/nx,u=a+(z-a)*(i+1)/nx,lo=y+(H-y)*j/ny,hi=y+(H-y)*(j+1)/ny;
   const gap=.013,skin=[wall,0xa3a194,0x999b90][(i+j)%3];
   panel(x+gap*.5,u-gap*.5,lo+gap*.5,hi-gap*.5,v,skin)
  }
 };
 function opening(a,z,y,H,recessed=.23){
  // The actual facade has recessed white/grey casements and dark glazed
  // openings. Close every recess behind its jamb; no visible void.
  const v=front+recessed;
  panel(a,z,y,H,v,cream);
  panel(a+.09,z-.09,y+.09,H-.09,v-.022,glass);
  panel((a+z)*.5-.026,(a+z)*.5+.026,y+.09,H-.09,v-.037,cream);
  B.quad(Q(a,y,front),Q(a,y,v),Q(a,H,v),Q(a,H,front),shade);
  B.quad(Q(z,y,v),Q(z,y,front),Q(z,H,front),Q(z,H,v),shade);
  B.quad(Q(a,H,v),Q(z,H,v),Q(z,H,front),Q(a,H,front),recess);
  B.quad(Q(a,y,front),Q(z,y,front),Q(z,y,v),Q(a,y,v),cream)
 }
 function row(y0,y1,lo,hi){
  const n=5,pitch=(L-2.95)/n,stop=join-2.95;
  for(let j=0;j<n;j++){
   const a=left+j*pitch,z=a+pitch,u=(a+z)*.5,w=1.48;
   tile(a,z,y0,lo);tile(a,z,hi,y1);tile(a,u-w*.5,lo,hi);tile(u+w*.5,z,lo,hi);
   opening(u-w*.5,u+w*.5,lo,hi)
  }
  // Narrow upper access-looking shadowed bay at the northwest corner,
  // visible in the source; it is not an implemented doorway.
  const a=stop+.58,z=join-.46,lo2=y0+.28,hi2=Math.min(y1-.28,y0+2.36);
  tile(stop,join,y0,lo2);tile(stop,join,hi2,y1);tile(stop,a,lo2,hi2);tile(z,join,lo2,hi2);
  opening(a,z,lo2,hi2,.42);
  M.rod(Q(a,lo2+.61,front+.075),Q(z,lo2+.61,front+.075),.035,iron,4);
  M.rod(Q(a,lo2+1.01,front+.075),Q(z,lo2+1.01,front+.075),.035,iron,4);
 }
 // Two visible upper window ranks. The dark lower level is part of the
 // existing slope-facing body; the openings are sealed exterior panels.
 for(let j=0;j<5;j++){
  const u=left+L*(j+.5)/5;
  panel(u-.67,u+.67,.27,2.17,front-.023,recess);
  panel(u-.57,u+.57,.40,2.05,front-.040,0x454b48);
  panel(u-.022,u+.022,.40,2.05,front-.053,0x99998d)
 }
 row(2.70,5.75,3.74,4.78);
 row(5.75,Hf,6.83,7.88);
 // Plain lakeward wall and two tapered end faces. The hidden return is
 // deliberately unadorned. One asymmetric roof corresponds to the
 // source's distant triangular end and high roadside parapet line.
 B.quad(Q(join,2.70,back),Q(left,2.70,back),Q(left,Hr,back),Q(join,Hr,back),shade);
 B.quad(Q(join,2.70,front),Q(join,2.70,back),Q(join,Hr,back),Q(join,Hf,front),wall);
 B.quad(Q(left,2.70,back),Q(left,2.70,front),Q(left,Hf,front),Q(left,Hr,back),wall);
 const roof=snow?0xc1c9cc:0x768084;
 B.quad(Q(left,Hf,front),Q(join,Hf,front),Q(join,Hr,back),Q(left,Hr,back),roof);
 G(main,Hf-.09,front+.09,L+.08,.14,.21,0x737976);
 // Low garage terrace, approximate four closed gray shutter bays.
 const gc=(join+right)/2,GW=right-join,gy=3.12;
 G(gc,.02,0,GW,gy-.02,D,wall);
 G(gc,gy-.15,0,GW+.02,.17,D,snow?0xc1c9cc:0x6d716c);
 for(let j=0;j<4;j++){
  const a=join+GW*j/4,z=join+GW*(j+1)/4,x=(a+z)/2;
  panel(a+.19,z-.19,.06,2.51,front-.025,0x555751);
  panel(a+.25,z-.25,.12,2.43,front-.044,0x9d9e97);
  const n=detail?10:4;
  for(let k=1;k<n;k++){let y=.12+2.31*k/n;panel(a+.26,z-.26,y-.009,y+.009,front-.058,0x777a74)}
  G(x,2.43,front+.05,z-a-.38,.11,.14,cream);
  if(j===0||j===2)panel(x-.035,x+.035,.12,2.43,front-.063,0x676a65)
 }
 // Rust-red terrace guardrail and visible original side stair. These
 // are decorative silhouettes within the closed lower volume, not
 // invented walkable routes. No street-fence endpoints are inferred.
 const rail=(a,z,y,v)=>{
  const n=Math.max(1,Math.ceil((z-a)/2.05));
  for(let j=0;j<=n;j++){const u=a+(z-a)*j/n;M.box(p,u,y,v,.095,1.08,.095,iron)}
  for(const yy of [.08,.40,.73,1.08])M.rod(Q(a,y+yy,v),Q(z,y+yy,v),yy===1.08?.044:.022,iron,4)
 };
 rail(join+.12,right-.1,gy,front+.09);
 M.rod(Q(right-.1,gy+1.08,front+.09),Q(right-.1,gy+1.08,back-.12),.043,iron,4);
 for(const v of [front+.09,back-.12])M.box(p,right-.1,gy,v,.1,1.08,.1,iron);
 const upper=6.08,a=join+.48,z=join+4.84,sv=front+1.04,sw=1.27,n=detail?14:10;
 G(a-.02,upper-.18,sv,.95,.18,sw,iron);
 // The photographed dark upper side opening meets the exterior landing.
 // A sealed panel against the closed end wall, not playable access.
 const endPane=(v0,v1,y0,y1,u,col)=>B.quad(Q(u,y0,v0),Q(u,y0,v1),Q(u,y1,v1),Q(u,y1,v0),col);
 endPane(sv-sw*.5-.035,sv+sw*.5+.035,upper-.06,upper+1.91,join+.014,shade);
 endPane(sv-sw*.5+.063,sv+sw*.5-.063,upper+.02,upper+1.83,join+.034,recess);
 for(let j=0;j<n;j++){
  const u=a+(z-a)*(j+.5)/n,y=upper-(upper-gy)*(j+.5)/n;
  G(u,y-.10,sv,(z-a)/n+.026,.10,sw,0x705048)
 }
 for(const v of [sv-sw*.5,sv+sw*.5]){
  M.rod(Q(a,upper-.14,v),Q(z,gy-.14,v),.078,iron,4);
  M.rod(Q(a,upper+1.04,v),Q(z,gy+1.04,v),.047,iron,4);
  M.rod(Q(a,upper+.58,v),Q(z,gy+.58,v),.022,iron,4);
  for(let j=0;j<=4;j++){
   const t=j/4,u=a+(z-a)*t,y=upper-(upper-gy)*t;
   M.rod(Q(u,y,v),Q(u,y+1.04,v),.039,iron,4)
  }
 }
}
export function lakeFurniture(world,b,g,index){
 const lo=index*250,hi=lo+250,r=world.route;
 if(hi<64610)return;
 guardRails(r,b,lo,hi,lakeRails,world.winter);
 if(index===284){
  // Surveyed fence 1419344946 and the approach to 1419344948.
  // Leave the opening to the landing clear and tie into the brick posts.
  for(const [a,d,c,e] of [[71150.76,15.96,71150.04,8.44],[71150.04,8.44,71159.5,8.35],[71159.5,8.35,71163.73,5.59],[71163.73,5.59,71190.896,6.387]]){
   const n=Math.ceil(Math.hypot(a-c,d-e)/2.34),pos=(i,h)=>at(r.at(a+(c-a)*i/n),d+(e-d)*i/n,h);
   for(let j=0;j<n;j++){
    const wall=a===71163.73;
    const A=pos(j,-.12),C=pos(j+1,-.12);
    b.metal.contact?.edge(A,C,.067,1.51,'lake-fence');
    b.metal.rod(A,pos(j,1.43),.055,0x474f55,5);
    if(wall){
     b.concrete.quad(A,C,pos(j+1,1.36),pos(j,1.36),0x9b9187);
     b.metal.rod(pos(j,1.38),pos(j+1,1.38),.085,0x66696c,4)
    }else{
     for(let h of [.3,1.3])b.metal.rod(pos(j,h),pos(j+1,h),.025,0x404c50,4);
     for(let k=1;k<11;k++)b.metal.rod(pos(j+k/11,.24),pos(j+k/11,1.35),.014,0x384343,4)
    }
   }
  }
  // The forestry boundary registers its own real masonry and iron fixtures
  // in stationPlots(). Do not keep an obsolete thin route-space chain here.
  // The garage contact is emitted by stationPlots with its exact foundation.
 }
 if(index===285){
  shore2A(world,b);
  // OSM 4506571024, on the station apron, between the two kiosks.
  const q=r.at(71437.382);
  lakeInformation(b,22166.92,q.y+.014,33695.4,q.h,world.winter,4506571024);
  // The other information node 13042475761 belongs to visitor-info.
  // Bench 5063311538 is already placed by local-mapped.js.
  const p=r.at(71440.4);
  lakeInformation(b,22171.07,p.y+.014,33695.91,p.h,world.winter,13042475762)
 }
 if(index===286){
  // Memorial stone, OSM 13042475738. Keep the plaque schematic.
  memoryStone(world,b);
  // Viewing binoculars, OSM 13042475767. Aim along the bank normal.
  const x=22342.08,z=33876.55,a=r.at(71688.81);
  const p=axis(x,world.ground(x,z),z,a.h+Math.PI/2),M=b.metal,jet=0x283039;
  M.rod(at(p,0,-.214),at(p,0,.132),.286,0x686d6e,8,.219);
  M.rod(at(p,0,.126),at(p,0,1.269),.105,0x3b5257,8,.083);
  M.rod(at(p,0,1.132),at(p,0,1.307),.153,0x919697,8);
  M.box(p,0,1.294,0,.308,.27,.235,0x637478);
  M.box(p,0,1.347,-.126,.114,.025,.022,jet);
  for(const k of [-1,1]){
   const lens=(u,d=0)=>at(p,k*(.079+.159*u+d),1.528-.123*u,u);
   M.rod(lens(-.192),lens(.248),.064,0xb1b6b4,8,.115);
   M.rod(lens(-.266),lens(-.182),.055,jet,7);
   M.rod(lens(.218),lens(.289),.121,jet,8);
   // Batch rods are open. Close both the objective and the eyepiece.
   for(const [u,radius,sense] of [[.29,.114,1],[-.267,.054,-1]]){
    const a=lens(u),rim=j=>at(p,k*(.079+.159*u)+radius*Math.cos(j*Math.PI/4),1.528-.123*u+sense*radius*Math.sin(j*Math.PI/4),u);
    for(let j=0;j<8;j++)M.tri(a,rim(j+1),rim(j),u>0?0x446d80:0x1a2024,undefined,[p.fx*sense,0,p.fz*sense])
   }
   M.rod(at(p,k*.124,1.401),at(p,k*.245,1.405,-.095),.031,jet,5);
   M.rod(at(p,k*.245,1.405,-.095),at(p,k*.245,1.28,-.156),.034,jet,5)
  }
 }
 lights(world,b,g,index);bays(world,b,g,index);
 if(index===282)ostrovskogoCorner(world,b);
 shorelineUtility2026(world,b,index);
 if(index===270)cutting(world,b);
 for(const [s,length,d,right] of [[67833,7,-4.98,5.012],[69303,10.6,-4.47,6.964],[70207,10.2,-4.969,8.44],[71096,9.8,-5.7,8.46],[71786,9.16,-5.5,4.52]]){
  if(s<lo||s>=hi&&!(index===286&&s===71786))continue;
  for(const side of [-1,1])bridgeRails(b,r,s,side,length,side>0?right:d,s===69303?0x953630:0x5e6a71);
  if(s===69303){
   // The pavers are on the walks. Keep a continuous carriageway between
   // the red railings, with two narrow transverse deck expansion joints.
   for(const u of [s-4.91,s+4.91]){
    const a=r.at(u-.086),c=r.at(u+.086);
    quadRoad(b.solid,a,c,-3.58,3.58,-3.58,3.58,.011,.011,world.winter?0x8d9394:0x31343a);
    for(const k of [-.07,.07])quadRoad(b.metal,r.at(u+k-.014),r.at(u+k+.014),-3.57,3.57,-3.57,3.57,.013,.013,0x9b9e9a)
   }
  }
 }
}

// Gorkogo/Ostrovskogo corner, selected mapped footprint (no numbered address).
// Three 2026 direct views show this distinct dark-brown/white two-storey
// building. Approximate plan/roof/facade proportions, original geometry;
// preserve gravel court, public branch, existing terrain and all vegetation.
function ostrovskogoCorner(world,b){
 const X=21573.26976798664,Z=32985.657690000065,H=Math.atan2(12,15),W=13.4,D=8.5,top=6.18,ridge=6.82;
 const route=world.route,base=world.contactGround(X,Z,route.past(X,Z,70511))-.055,p=axis(X,base,Z,H),B=Object.create(b.solid);B.contact=null;
 const Q=(u,y,v)=>at(p,u,y,v),G=(u,y,v,w,h,l,c)=>B.box(p,u,y,v,w,h,l,c),F=-D*.5,L=-W*.5,R=W*.5;
 const brown=0x5d4940,wood=0x4e3e38,brownLine=0x514139,white=0xe0dfd5,whiteLine=0xc7c8c0,baseTone=0x62615b,trim=0x3d3936,glass=0x677374,metal=0xa0a4a3;
 const front=(a,c,y,h,v,col)=>B.quad(Q(a,y,v),Q(c,y,v),Q(c,h,v),Q(a,h,v),col);
 const side=(sign,a,c,y,h,u,col)=>{const A=Q(u,y,a),C=Q(u,y,c),D0=Q(u,h,c),E=Q(u,h,a);if(sign<0)B.quad(C,A,E,D0,col);else B.quad(A,C,D0,E,col)};
 // Exact selected footprint, one simple lower-building collider. No door
 // functions or private accessible interior are invented.
 b.solid.contact?.box(X,base-.16,Z,H,W,D,6.18,'ostrovskogo-corner-house');
 G(0,-.16,0,W,.33,D,baseTone);
 const split=2.15;
 G((L+split)*.5,.16,0,split-L,top-.16,D,brown);
 G((split+R)*.5,.16,0,R-split,top-.16,D,white);
 // The photographed road-facing white wing and broad dark brown siding.
 for(let y=.32;y<top-.09;y+=.275){front(L+.025,split-.015,y,y+.018,F-.018,brownLine);front(split+.02,R-.025,y,y+.018,F-.018,whiteLine);side(-1,-D*.5+.02,D*.5-.02,y,y+.018,L-.018,brownLine)}
 const pane=(u,w,y,h,v,frame=trim)=>{front(u-w*.5-.07,u+w*.5+.07,y-.07,y+h+.07,v,frame);front(u-w*.5+.035,u+w*.5-.035,y+.035,y+h-.035,v-.015,glass);front(u-.035,u+.035,y,y+h,v-.026,frame)};
 const sidePane=(v,w,y,h)=>{side(-1,v-w*.5-.065,v+w*.5+.065,y-.065,y+h+.065,L-.026,trim);side(-1,v-w*.5+.035,v+w*.5-.035,y+.035,y+h-.035,L-.041,glass);side(-1,v-.027,v+.027,y,y+h,L-.055,trim)};
 // Upstream brown side: two narrow upper lights and one low ribbon light.
 sidePane(-2.39,.62,3.98,1.58);sidePane(1.75,.65,3.98,1.57);sidePane(-1.78,1.38,1.78,.44);
 // Road side: dark lower entrance under the metal-railed balcony; the
 // contrasting white wing has a two-by-two dark vertical window rhythm.
 pane(-4.60,1.00,3.76,1.66,F-.032);pane(-4.58,1.05,.72,1.60,F-.032);
 pane(-2.32,1.09,3.75,1.69,F-.032);pane(-2.24,1.05,.65,1.65,F-.032);
 front(-.95,1.53,.32,2.77,F-.025,wood);front(-.82,.31,.49,2.63,F-.043,trim);front(-.66,.15,.65,2.42,F-.057,glass);
 front(-.95,1.53,3.29,5.90,F-.025,wood);pane(.20,1.70,3.60,1.98,F-.047);
 for(let u of [3.33,5.16]){pane(u,1.01,3.74,1.53,F-.034);pane(u,1.03,.82,1.44,F-.034)}
 // Broad low-profile balcony and brushed metal bars, placed only in the
 // facade recess. The low entrance landing does not change public ground.
 G(.12,3.05,F-.22,2.78,.18,.76,wood);G(.12,.22,F-.12,2.72,.15,.30,baseTone);
 for(let y of [3.38,3.67,3.95])G(.12,y,F-.61,2.66,.045,.045,metal);
 for(let u of [-1.17,-.53,.12,.77,1.41])G(u,3.22,F-.61,.063,.76,.063,metal);
 for(let u of [-1.17,1.41])for(let y of [3.38,3.67,3.95])G(u,y,F-.30,.045,.045,.63,metal);
 for(let u of [-1.30,1.52])G(u,.17,F-.032,.14,top-.17,.17,trim);
 // Very low roof pitch, light under-eave depth, dark neutral galvanized
 // silhouette as observed; winter season uses existing-type snow tint.
 const over=.34,e=D*.5+over,r=W*.5+over,roof=world.winter?0xc1c9ca:0x55595a,fascia=0x3f403f;
 const A=Q(-r,top,e),C=Q(r,top,e),D0=Q(r,ridge,0),E=Q(-r,ridge,0),B0=Q(-r,top,-e),K=Q(r,top,-e);
 B.quad(C,A,E,D0,roof);B.quad(D0,E,B0,K,roof);
 B.quad(Q(r,top-.12,e),Q(-r,top-.12,e),A,C,fascia);B.quad(Q(-r,top-.12,-e),Q(r,top-.12,-e),K,B0,fascia);
 for(const sign of [-1,1]){const u=sign*r,a=Q(u,top,e),c=Q(u,ridge,0),d=Q(u,top,-e);if(sign<0)B.tri(d,c,a,fascia,undefined,[-Math.cos(H),0,-Math.sin(H)]);else B.tri(a,c,d,fascia,undefined,[Math.cos(H),0,Math.sin(H)]);
 const x=Q(u,top-.12,e),z=Q(u,top-.12,-e);if(sign<0)B.quad(x,z,d,a,fascia);else B.quad(z,x,a,d,fascia)}
 B.quad(Q(-r,top-.12,-e),Q(-r,top-.12,e),Q(r,top-.12,e),Q(r,top-.12,-e),fascia);
}

// Rogatka. The cut is visible on the inland side of the footway at 67602.
// Block lengths, patched faces and breaks in the coping are approximate.
function cutting(world,b){
 const r=world.route,k=b.solid,m=b.metal,snow=world.winter,rand=rng(67562);
 const sample=(s,z,h)=>at(r.at(s),-5.548-z,h);
 const crest=s=>.42+(Math.min(1,Math.max(0,(s-67563)/26),Math.max(0,(67698-s)/18)))*(1.648+.31*Math.cos(s*.076));
 for(let j=0;j<45;j++){
  const s=67563+j*3,t=s+3,y=crest(s),z=crest(t),c=snow?0xe0e6ea:0xa19c93;
  const a=sample(s,0,-.224),d=sample(t,0,-.224),A=sample(s,.183,y),D=sample(t,.183,z);
  const surface=rand()>.42?0xb5b0a7:0xb8b3a7;
  b.concrete.quad(a,d,D,A,surface,[s/4,0,t/4,.657],null,.62);
  k.contact?.edge(sample(s,0,-.06),sample(t,0,-.06),.124,Math.max(y,z)+.13,'retaining');
  k.quad(sample(s,.031,y),sample(t,.031,z),D,A,0x6a695e);
  k.quad(sample(s,.031,y),sample(s,.031,y+.125),sample(t,.031,z+.125),sample(t,.031,z),0x9c9b8f);
  k.quad(sample(s,.031,y+.125),sample(s,.667,y+.125),sample(t,.667,z+.125),sample(t,.031,z+.125),c);
  // Fill the rear of the wall into the hill, following the GLO-30 ledge.
  const behind=u=>{
   const a=sample(u,4.1,0);a[1]=world.ground(a[0],a[2])+.047;return a
  };
  const top=(u,n)=>sample(u,.638,n+.084);
  const tail=snow?b.snow:b.turf;
  tail.quad(behind(s),top(s,y),top(t,z),behind(t),snow?0xd4dce6:0xb5b592,[-2,s/4,-1,t/4],[0,1,0]);
  k.rod(a,A,.028,0x64625b,4);
  for(let f of [.281,.76]){
   const u=s+3*f,level=Math.min(crest(u)*.53,.43);
   const p=r.at(u);
   m.rod(at(p,-5.641,level),at(p,-5.49,level),.063,0x4c4a49,7);
   m.rod(at(p,-5.479,level),at(p,-5.461,level),.046,0x232627,7)
  }
  if(j===0||j===44){
   const u=j?t:s,h=j?z:y;
   k.quad(sample(u,0,-.22),sample(u,3.8,-.52),sample(u,3.8,h+.02),sample(u,.14,h+.045),0x8e8b81)
  }
 }
}
