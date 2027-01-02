// Footprints and orientations projected from the local OSM extract.
// A landing and its gangway are independent; only the vessel heaves.
import {axis,at,raise,boardTexture,roadSign} from './mesh.js';
import {clamp,smooth,mix,rng} from './route.js';
import {createShip} from './landmarks-ships.js';
import {lakeBench} from './lake-information.js';
import {streams,shoreGround} from './coast-level.js';
import {estuarySpan,estuaryLevel} from './water-zones.js';

const steel=0x5c6363, paint=0xa7bacc, timber=0x97856e, dark=0x262b30;
export const berths=[
 // id, first and last station/offset, width, deck, construction.
 [867248539,67185.2,73.2,67185.4,75.74,1.63,.69,'wood'],
 [263775273,67612.1,58.06,67609.46,72.06,8.29,1.94,'stone'],
 [681625637,67766.1,33.23,67765.96,50.48,2.67,.82,'wood'],
 [361826642,68420,12.76,68420.03,24.39,5.08,2.47,'truss'],
 [867218625,68687.46,19.89,68686.55,28.51,2.29,.87,'wood'],
 [867218624,68695.78,19.91,68695.67,22.86,1.85,.61,'wood'],
 [867222162,69444.93,16.18,69445.28,20.23,3.01,.71,'wood'],
 [867217157,70689.88,8.67,70691.56,24.39,1.38,.54,'blue'],
 [867217158,70946.15,8.68,70946.39,19.91,1.99,.64,'blue'],
 [263772996,71160.4,16.67,71170.59,55.25,5.56,1.59,'stone'],
 [263772996,71169,55.67,71187.58,50.62,4.14,1.59,'branch'],
 [263772997,71310.05,27.56,71308,53,2.5,1.48,'wood'],
 [263772997,71308,52.64,71352.55,58.74,4.18,1.48,'branch'],
 // Keep the neck inside way 263772997 at d=61.8 and overlap both caps.
 [263772997,71308.38,52.64,71308.18,61.88,2.84,1.48,'branch'],
 [263772997,71307.45,61.68,71304.45,91.54,5.25,1.48,'stone'],
 [864525027,71352.6,29.89,71351.65,35.86,3.25,.84,'wood'],
 [864524493,71386.49,31.33,71386.14,44.05,3.35,.96,'wood'],
 [864524492,71438.58,41.9,71438.4,44.71,.86,.51,'blue'],
 // OSM 263776753: direct shore panorama 2026 looks across this mapped
 // footprint at open water; satellite date unknown. Neither a raised deck
 // nor the red/green beacons are evidenced. Keep the alignment in the
 // data, but do not infer a deck or submerged solid at an unknown depth.
 [263776753,71452.9,102.91,71530.17,99.63,3.96,null,'mapped-only']
];
function alignment(r,s,d,t,e){
 const a=r.at(s,d),c=r.at(t,e),len=Math.hypot(c.x-a.x,c.z-a.z);
 return [axis(a.x,0,a.z,Math.atan2(c.x-a.x,a.z-c.z)),len]
}
function tyre(b,p,x,h,z,r){
 const v=(ang,r)=>at(p,x,h+Math.cos(ang)*r,z+Math.sin(ang)*r);
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,k=a+Math.PI/6;
  b.solid.quad(v(a,r*.59),v(a,r),v(k,r),v(k,r*.59),0x21242a);
  const a1=v(a,r),a2=v(k,r);
  b.solid.quad(a1,a2,at(p,x-.14*Math.sign(x),a2[1],z+r*Math.sin(k)),at(p,x-.14*Math.sign(x),a1[1],z+r*Math.sin(a)),0x292a2b)
 }
}
// The working Rogatka ferry accepts cars; the 06.05.26 published photo
// shows a paved approach and a low concrete loading pier. OSM 263775273
// gives the perimeter and 775026998 the centreline. Deck height and the
// small fixtures remain estimates, not a 2026 engineering survey.
const ferryPier=[[19219.45,31367.74],[19229.79,31358.01],[19235.43,31364.01],[19225.09,31373.72]];
const ferryTop=.94;
function ferryLanding(b,winter){
 const B=b.solid,C=b.concrete,R=b.road;
 const top=ferryPier.map(([x,z])=>[x,ferryTop,z]);
 const bottom=ferryPier.map(([x,z])=>[x,-1.7,z]);
 const up=[0,1,0];
 // The driving surface is the real top, not an invisible wall or the
 // underlying bathymetry. Use the same road batch indexed by contacts.
 const tex=(...p)=>p.flatMap(a=>[(a[0]-19219)/6.4,(a[2]-31358)/6.4]);
 const [a,c,d,e]=top;
 R.tri(a,d,c,winter?0xe2e4e6:0xb8b8b2,tex(a,d,c),up);
 R.tri(a,e,d,winter?0xe2e4e6:0xb8b8b2,tex(a,e,d),up);
 for(let k=0;k<4;k++){
  const i=(k+1)%4,[x,,z]=top[k],[u,,v]=top[i];
  const len=Math.hypot(u-x,v-z),h=Math.atan2(u-x,z-v),p=axis(x,0,z,h);
  // Retain the physical solid perimeter below the deck, but no barrier
  // across the mapped landward entry or onto the absent ferry's ramp.
  B.contact?.edge(bottom[k],bottom[i],.065,ferryTop+1.7-.28,'pier-263775273-side');
  const pieces=Math.ceil(len/2.5);
  for(let n=0;n<pieces;n++){
   const x0=n*len/pieces,x1=(n+1)*len/pieces;
   const tone=[0x99978c,0xa5a39a,0x93928d][(k+n)%3];
   C.quad(at(p,0,-1.35,x1),at(p,0,-1.35,x0),at(p,0,.71,x0),at(p,0,.71,x1),tone,[0,0,(x1-x0)/2.5,1.3],null,.82);
   C.quad(at(p,0,.71,x1),at(p,0,.71,x0),at(p,0,ferryTop,x0),at(p,0,ferryTop,x1),0xa19b90,[0,0,(x1-x0)/2.5,.1]);
   if((k===0||k===2)&&n%2===0){
    const outward=-.19;tyre(b,p,outward,.185,(x0+x1)/2,.36)
   }
  }
  if(k===3){
   // Rogatka, Irkutsk region photo published 2 June 2026. The end
   // runs right to left as seen from the water. A smaller tyre hangs
   // high on the left, with five tightly grouped near the waterline.
   const fender=(u,y,r)=>{
    const s=len*(1-u);
    tyre(b,p,-.155,y,s,r);
    for(const side of [-1,1]){
     const hook=at(p,-.006,ferryTop-.034,s+side*r*.69);
     B.rod(hook,at(p,-.164,y+r*.78,s+side*r*.32),.017,0x463e34,4);
    }
   };
   fender(.13,.557,.263);
   for(const u of [.345,.45,.556,.66,.766])fender(u,.185,.402);
  }
  // Keep the seaward end open like a loading berth. At the side edges
  // the low mooring posts are visible and collide with the player.
  if(k===0||k===2){
   for(const t of [.18,.62,.87]){
    const z0=len*t,x0=.29;
    B.rod(at(p,x0,ferryTop,z0),at(p,x0,ferryTop+.29,z0),.075,0x4a4741,7);
    B.rod(at(p,x0,ferryTop+.25,z0),at(p,x0,ferryTop+.34,z0),.123,0x605e56,7);
    B.contact?.circle(...at(p,x0,ferryTop,z0),.114,.34,'pier-263775273-bollard')
   }
  }
 }
}
function landing(r,b,row,winter){
 if(row[0]===263775273)return ferryLanding(b,winter);
 const [id,s,d,t,e,width,h,mode]=row,[p,len]=alignment(r,s,d,t,e);
 // Stone and mole have closed sides. The other decks stand on piles
 // or floats, so their undersides must stay clear for a submerged swimmer.
 const closed=mode==='stone'||mode==='mole';
 const [cx,,cz]=at(p,0,0,len*.5);
 if(closed)b.solid.contact?.box(cx,-1.34,cz,p.h,width,len,h+1.35,'pier-'+id);
 if(id===263772997&&mode==='branch'&&len>24){
  // Retain the four existing benches. Place them lengthwise at the land
  // rail facing the lake. The middle of the spur remains walkable.
  for(const z of [6,17,28,38]){
   const q=axis(...at(p,-1.397,h,z),p.h+Math.PI/2);
   lakeBench(b,q,winter,'bench-263772997')
  }
  for(const k of [-1,1])rails(b,p,k*1.98,2,len-.41,h,h)
 }
 const wood=mode==='wood',floating=mode==='blue',solid=closed,ice=winter?0xc8d1d7:0;
 const j=Math.ceil(len/(floating?1.75:solid?4.6:2.86)),n=len/j;
 const deck=ice||(floating?0x558192:wood?timber:solid?0x918c84:steel);
 const lip=solid?.36:.15,half=width*.5;
 b.solid.box(p,0,h-lip,len*.5,width,lip,len,deck);
 // The old pier's foot query uses the existing 1 cm cap on its branches.
 if(!closed)b.solid.contact?.box(cx,h-lip,cz,p.h,width,len,lip+(mode==='branch'&&id===263772997 ? .01 : 0),'pier-'+id,0);
 // Index only the two visible top triangles with the standard height gate.
 b.solid.contact?.stepTop(b.solid);
 if(solid){
  for(const side of [-1,1]){
   const x=side*half;
   for(let i=0;i<j;i++){
    const z=i*n;
    b.concrete.quad(at(p,x,-.69,z),at(p,x,-.69,z+n),at(p,x,h-.18,z+n),at(p,x,h-.18,z),
     0x9ca094,[0,0,n/3,h/3],null,.35);
   }
  }
  for(const z of [0,len])b.solid.box(p,0,-.8,z,width,h+.59,.21,steel)
 }else if(wood){
  for(let i=.08;i<len;i+=.237){
   b.solid.box(p,0,h-.006,i,width+.044,.026,.214,winter?0xe6e6e3:i%1.3<.5?0x92816d:0x887662);
   // Actual plank surfaces, with the stock TREAD reference-height gate;
   // no terrain or underwater support is changed.
   b.solid.contact?.stepTop(b.solid)
  }
 }
 for(let side of [-1,1]){
  const x=side*(half-.105);
  for(let i=0;i<=j;i++){
   const z=i*n;
   // Three spans overlap at the old pier. Keep their support piles
   // under the deck and leave the crossing free of duplicate heads.
   const junction=id===263772997&&((mode==='branch'&&i===0)||(wood&&i===j&&side<0));
   if(floating){
    if(i===j)continue;
    const c=i%4===0?0xc5cacf:0x214c8d;
    b.solid.rod(at(p,x-.088*side,h-.4,z+.047),at(p,x-.088*side,h-.4,z+n-.047),.257,c,8);
    // The .257 m cylinders exceed the auto-contact radius. Use one
    // oriented box per visible pontoon segment, including the end inset.
    const [u,,v]=at(p,x-.088*side,0,z+n*.5);
    b.solid.contact?.box(u,h-.657,v,p.h,.514,n-.094,.514,'float-'+id,0);
    b.solid.box(p,0,h+.016,z+.041,width,.036,.044,0x243650)
   }else if(!solid){
    b.metal.rod(at(p,x,-1.34,z),at(p,x,junction?h-.035:h+.126,z),.116,0x645c54,7);
    if(i<j)b.metal.rod(at(p,x,h-.511,z),at(p,x,h-.24,z+n),.079,steel,4)
   }
   if(!floating&&!junction&&(i%2===0||i===j)){
    b.metal.rod(at(p,x,h,z),at(p,x,h+.271,z),.081,dark,7);
    b.metal.rod(at(p,x,h+.241,z),at(p,x,h+.291,z),.133,steel,7);
    // These 29 cm mooring heads sit below the generic rod-height threshold.
    // Index their visible cap only; keep the narrow deck and walking line free.
    b.metal.contact?.circle(...at(p,x,h,z),.133,.291,'mooring-'+id)
    if(h>1.17&&i>0)tyre(b,p,side*(half+.169),h-.589,z-.26,.417)
   }
  }
 }
 if(mode==='truss'){
  b.metal.box(p,0,1.13,3.8,1.85,1.29,1.67,0x6a7074);
  b.metal.contact?.box(...at(p,0,1.13,3.8),p.h,1.85,1.67,1.29,'truss-case',0);
  for(let side of [-1,1])rails(b,p,side*(half-.1),0,len,h,h,0x33404a);
 }
 if(mode==='mole'){
  for(let [s,c] of [[0,0xb03c32],[len,0x487847]]){
   b.solid.rod(at(p,0,h,s),at(p,0,h+2.55,s),.433,0xbbbdbb,10,.253);
   b.metal.rod(at(p,0,h+1.5,s),at(p,0,h+2.04,s),.351,c,10,.301);
   b.lit.box(p,0,h+2.56,s,.313,.425,.313,c)
  }
 }
}
function rails(b,p,x,start,end,ha,hh,col=paint,contactSource=null,endPost=true){
 const n=Math.max(1,Math.ceil((end-start)/2.58));
 const pos=(t,k)=>at(p,x,mix(ha,hh,t)+k,mix(start,end,t));
 for(let k=0;k<=n;k++){
  const t=k/n;
  if(k<n||endPost)b.metal.rod(pos(t,-.12),pos(t,1.087),.038,col,5);
  if(k===n)continue;
  for(const h of [.46,1.047])b.metal.rod(pos(t,h),pos((k+1)/n,h),.034,col,5);
  // Steep gangways exceed the generic rod slope threshold.
  // Their visible bars must still stop a pedestrian or car. Subdivide only
  // the existing lower-to-upper rail interval: no collision below the rail
  // or across the stair centre, and no new rendered geometry.
  if(contactSource&&b.metal.contact){
   const u=(k+1)/n,count=Math.max(1,Math.ceil(Math.abs(end-start)/n/.48));
   for(let j=0;j<count;j++)b.metal.contact.edge(pos(mix(t,u,j/count),.46),
    pos(mix(t,u,(j+1)/count),.46),.034,1.047-.46,contactSource)
  }
 }
}
function walkdown(r,b,s,d,t,e,y0,y1,w,winter,dual=true){
 // At 69316 the return wall and raised coping share the stair axis.
 // Step over their existing .278 m rise without cutting either contact.
 const coping=s===69316;
 if(coping)y0+=.278;
 const [p,len]=alignment(r,s,d,t,e),n=Math.max(1,Math.round((y0-y1)/.179));
 // These four stair runs originally descended inside the quay. Start
 // their descent beyond the lip, preserving both alignment endpoints.
 const landing=s===68687 ? .99 : coping ? 1 : (s===70689.85||s===70946.12) ? .84 : 0;
 const step=(len-landing)/n,thick=clamp((y0-y1)/n+.07,.11,.38);
 if(coping){
  b.solid.box(p,0,y0-.278,-.374,w,.148,.39,winter?0xc4c9c6:0x8c877d);
  b.solid.contact?.stepTop(b.solid)
 }
 if(landing){
  const inset=coping ? .18 : 0;
  b.solid.box(p,0,y0-.164,(landing-inset)*.5,w,.176,landing+inset,winter?0xc4c9c6:0x8c877d);
  b.solid.contact?.stepTop(b.solid)
 }
 for(let i=0;i<n;i++){
  const z=landing+(i+.5)*step,h=mix(y0,y1,(i+1)/n);
  b.solid.box(p,0,h-thick,z,w,thick,step+.011,winter?0xc4c9c6:i%6?0x8c877d:0xa8a297)
  b.solid.contact?.stepTop(b.solid);
 }
 // Steep stair rails exceed the automatic slope threshold.
 const contactSource=coping?'pier-stair-69316':s===70689.85?'pier-stair-867217157':s===70946.12?'pier-stair-867217158':null;
 for(const sign of [-1,1]){
  if(dual||sign>0){
   const x=sign*(w*.5-.087);
   if(landing){
    b.metal.rod(at(p,x,y0-.12),at(p,x,y0+1.087),.038,0x484745,5);
    for(const h of [.46,1.047])b.metal.rod(at(p,x,y0+h),at(p,x,y0+h,landing),.034,0x484745,5);
    // These short bars fall below the automatic rail length threshold.
    b.metal.contact?.edge(at(p,x,y0+.46),at(p,x,y0+.46,landing),.034,.587,contactSource||'pier-stair-68687')
   }
   rails(b,p,x,landing,len,y0,y1,0x484745,contactSource)
  }
  const u=sign*(w*.5-.09);
  b.metal.rod(at(p,u,y0-.309,landing),at(p,u,y1-.309,len),.138,steel,5)
 }
}

function barge(r,b,g,winter){
 const [p,len]=alignment(r,68417.55,33.45,68482,33.53);
 p.y=0;
 const [x,,z]=at(p,0,0,len*.5);
 b.solid.contact?.box(x,-.58,z,p.h,14.18,len,2.88,'barge');
 const charcoal=0x32383c;
 b.metal.box(p,0,-.58,len*.5,14.18,2.669,len,0x353943);
 b.metal.box(p,0,1.98,len*.5,14.48,.204,len+.12,charcoal);
 b.solid.box(p,0,2.18,len*.5,14.04,.126,len-.073,winter?0xc7d2d3:0x78797a);
 b.solid.contact?.stepTop(b.solid);
 for(const side of [-1,1]){
  const x=side*7.07;
  for(let i=0;i<13;i++){
   const k=i*4.88+.886;
   b.metal.box(p,x,.053,k,.258,1.962,.226,charcoal);
   tyre(b,p,side*7.386,1.41,k,.508)
  }
  if(side<0){
   // The gangway ends on this deck. Trim only the crossing portions
   // of the two shore-side rail spans. Keep the remaining post pitch.
   const end=r.at(68420,27.12),centre=(end.x-p.x)*p.fx+(end.z-p.z)*p.fz;
   const half=3.33*.5-.087,next=2*len/Math.ceil(len/2.58);
   rails(b,p,-6.858,0,centre-half,2.31,2.31,0x8e988d,'pier-rail-barge');
   rails(b,p,-6.858,centre+half,next,2.31,2.31,0x8e988d,null,false);
   rails(b,p,-6.858,next,len,2.31,2.31,0x8e988d)
  }else rails(b,p,side*6.858,0,len,2.31,2.31,0x8e988d)
 }
 const grey=winter?0xe4e9e9:0xbdb9ad;
 b.metal.box(p,-2.047,2.269,18.79,4.987,2.27,8.29,grey);
 b.metal.contact?.box(...at(p,-2.047,2.269,18.79),p.h,4.987,8.29,2.27,'barge-cabin',0);
 b.solid.box(p,-2.047,4.498,18.79,5.534,.176,8.814,steel);
 for(let i=0;i<5;i++)b.glass.box(p,-4.58,3.203,15.752+i*1.52,.118,.911,1.22,0x264252);
 for(const u of [4,35,57]){
  b.metal.rod(at(p,-1.7,2.23,u),at(p,-1.7,8.28,u),.086,steel,7,.051);
  for(const s of [-1,1]){
   b.metal.rod(at(p,-1.7,7.88,u),at(p,-1.7+s*.98,8.7,u),.058,steel,5);
   b.lit.box(p,-1.7+s*1.07,8.664,u,.34,.123,.211,0xe6e1d5)
  }
 }
 const u=axis(...at(p,-7.252,.023,13.43),p.h-Math.PI/2);
 roadSign(g,u,0,1.206,0,5.211,.729,boardTexture(768,106,(ctx,w,h)=>{
  ctx.fillStyle='#242931';ctx.fillRect(0,0,w,h);ctx.fillStyle='#e3dac7';ctx.font='bold 62px Arial';
  ctx.textAlign='center';ctx.fillText('ВСРП   № 2501',w*.5,h*.754)
 }));
 const top=r.at(68420).y+.118;
 // Start over the existing flush cap. The second tread must clear
 // the outer quay face plus the pedestrian radius.
 walkdown(r,b,68420,8.86,68420,12.95,top,2.47,2.72,winter);
 walkdown(r,b,68420,24.25,68420,27.12,2.47,2.31,3.33,winter)
}
function moor(r,g,boats,type,s,d,angle){
 const p=r.at(s,d),boat=createShip(type);
 boat.position.set(p.x,0,p.z);
 const h=-p.h-angle;
 boat.rotation.y=h;g.add(boat);boats.push({boat,h,s})
}
function estuary(r,b,s,w,winter){
 const p=r.at(s),{start:k,count:n}=estuarySpan(p,s);
 const lintel=Math.min(p.y-.406,2.456);
 // Face of the concrete culvert under the inland street. Splay the
 // wing-walls to join the gravel bank and leave a continuous stream.
 const atD=(u,y,z)=>at(p,u,y-p.y,z);
 const m=0x908676;
 const top=p.y+.119;
 b.concrete.quad(atD(k,-.38,-w),atD(k,-.38,w),atD(k,top,w),atD(k,top,-w),m,[0,0,1.9,1.3]);
 b.solid.quad(atD(k+.018,-.22,-w*.722),atD(k+.018,-.22,w*.722),atD(k+.018,lintel,w*.722),atD(k+.018,lintel,-w*.722),0x1e2526);
 for(const side of [-1,1]){
  const a=side*w*.764,c=side*(w+1.946);
  b.concrete.quad(atD(k,-.7,a),atD(k+3.204,-.7,c),atD(k+3.204,.556,c),atD(k,top,a),0xb3b4ac,[0,0,1.7,1]);
  b.solid.rod(atD(k,top,a),atD(k+3.204,.556,c),.113,0x8a8680,5)
  // At this high culvert, a confirmed hole in collision spans the upper
  // half of each flared wing. Keep the contact below its lowest drawn cap.
  // One edge, not stacked short colliders: a single car cannot receive
  // repeated overlap corrections along this sloping wall.
  if(s===67833&&b.concrete.contact){
   const u=.55,low=mix(top,.556,u);
   b.concrete.contact.edge(atD(k,-.7,a),atD(k+3.204*u,-.7,mix(a,c,u)),.025,low+.7-.075,'culvert-wing')
  }else if(b.concrete.contact&&(s===69303||s===70207||s===71096)){
   // Clip to the exposed concrete on each bank. One capsule per wing.
   // The road above and the stream between the two wings stay open.
   const start=s===69303 ? .53 : 0,end=s===69303?(side<0?.805:.66):s===70207?.34:.69;
   const foot=t=>atD(k+3.204*t,-.615,mix(a,c,t));
   b.concrete.contact.edge(foot(start),foot(end),.085,mix(top,.556,end)+.615,'culvert-wing')
  }
 }
 for(let step=0;step<n;step++){
  const u=k+step,v=u+1;
  const h=estuaryLevel(step,n),l=estuaryLevel(step+1,n);
  const c=w*.722;
  b.glass.quad(atD(u,h,-c),atD(v,l,-c),atD(v,l,c),atD(u,h,c),winter?0xa9bbc0:0x355868,undefined,[0,1,0]);
  for(let side of [-1,1])b.gravel.quad(atD(u,h-.258,side*(c-.166)),atD(v,l-.258,side*(c-.166)),
   atD(v,l+.657,side*(w+.9)),atD(u,h+.634,side*(w+.9)),0xb7bcc7,[0,u/2,1,v/2],null,.55)
 }
}
// Summer beach staging east of the wheel. The 2021/2023 beach views
// show a low open deck and white circular fenders. Approximate offset
// from the blue fence, separate from the mapped finger at s=72187.
function beachStage(r,b){
 const s=72151,bank=r.at(s).bank;
 const [p,len]=alignment(r,s,bank-1.08,s-1.32,bank+11.64);
 const B=b.solid,H=.425,W=1.38,lip=.132;
 B.box(p,0,H-lip,len*.5,W,lip,len,0x514b44);
 B.contact?.stepTop(B);
 B.contact?.box(...at(p,0,H-lip,len*.5),p.h,W,len,lip,'wheel-beach-deck',0);
 // Plank tops in the existing batch. Only the thin deck carries feet.
 const pitch=len/52;
 const tones=[0x726860,0x847970,0x726b65,0x7d746a,0x645e58];
 for(let j=0;j<52;j++){
  const a=j*pitch,z=a+pitch-.012;
  B.quad(at(p,-W/2,H+.004,a),at(p,W/2,H+.004,a),at(p,W/2,H+.004,z),
   at(p,-W/2,H+.004,z),tones[j%5])
 }
 // Individual legs leave the underside open. The outer rubber rings
 // stand proud of the sides and have a matching narrow contact.
 for(const side of [-1,1]){
  const x=side*.57;
  for(const z of [1.32,3.98,6.82,9.58,len-.25]){
   b.metal.rod(at(p,x,-3.65,z),at(p,x,H-lip,z),.061,0x414244,6)
  }
  for(const z of [len-.36,len-2.91,len-5.31]){
   const X=side*(W/2+.102),y=.245;
   const point=(k,r,d)=>at(p,X+side*d,y+r*Math.cos(k),z+r*Math.sin(k));
   for(let j=0;j<10;j++){
    const a=side*j*Math.PI/5,c=side*(j+1)*Math.PI/5;
    B.quad(point(a,.291,-.113),point(a,.291,.099),point(c,.291,.099),point(c,.291,-.113),0xc7c8bf);
    B.quad(point(a,.291,.099),point(a,.168,.099),point(c,.168,.099),point(c,.291,.099),0xf0f0e4);
    B.quad(point(a,.168,.099),point(a,.168,-.113),point(c,.168,-.113),point(c,.168,.099),0x52565a)
   }
   B.contact?.box(...at(p,X,y-.291,z),p.h,.212,.582,.582,'wheel-beach-fender',0)
  }
 }
}

export function piers(world,b,g,index,boats){
 const lo=index*250,r=world.route,here=s=>s>=lo&&s<lo+250;
 for(const row of berths)if(here(row[1])&&row[7]!=='mapped-only')landing(r,b,row,world.winter);
 // Two short mapped spans beyond the wheel. Only S286 is built here.
 // Keep the offshore gap at 864525030. No invented approach or broad hull.
 if(index===286){
  if(!world.winter)beachStage(r,b);
  landing(r,b,[864525030,72235.613,63.789,72235.552,66.88,1.31,.57,'blue'],world.winter);
  landing(r,b,[864525029,72305.088,67.543,72307.619,69.893,1.28,.68,'wood'],world.winter)
 }
 if(here(68420))barge(r,b,g,world.winter);
 for(const [s,w] of streams)if(here(s))estuary(r,b,s,w,world.winter);
 for(const [s,d,t,e,h,width] of [[67766,28.6,67765.9,34,.82,1.62],
  [68687,8.527,68687.4,20,.87,1.88],[69316,8.56,69316.2,15,.58,1.67],[70689.85,8.55,70690.56,13.31,.54,1.37],
  [70946.12,8.618,70946.21,13.421,.64,1.971],[71160.8,11.56,71160.233,17,1.59,2.43],[71310.45,23.5,71309.681,28.62,1.48,2.26]]){
  if(!here(s))continue;
  const a=r.at(s,d),p=shoreGround(a);
  const y=d<9?a.y+.118:Math.max(h+.092,(p??a.y)+.177);
  walkdown(r,b,s,d,t,e,y,h,width,world.winter)
 }
 if(!world.winter){
  const PI=Math.PI;
  for(const [s,d,h,type] of [
   [67144,84,PI*.89,'tug'],[67602,73,PI*.51,'fishing'],[67760,46,PI*1.52,'fishing'],
   [68454,45.68,-.031,'passenger'],[68681,26,PI*.47,'fishing'],[69359,37,PI*1.07,'passenger'],
   [69454,25,PI*.94,'fishing'],[70696,19.5,PI*.48,'fishing'],[70938.2,24,PI*.93,'fishing'],
   [71159,43,PI*.431,'tug'],[71187.4,64,PI*1.921,'passenger'],[71337,68,PI*.043,'passenger'],
   [71313.4,81,PI*1.47,'fishing'],[71380.3,40.5,-PI*.49,'fishing'],[71477,91,-.037,'tug'],
   [71514,81,PI*.09,'fishing'],[71721,48,PI*1.083,'passenger']]){
   if(here(s)){
    moor(r,g,boats,type,s,d,h);
    const {boat}=boats.at(-1),q=boat.position;
    b.solid.contact?.box(q.x,-.82,q.z,-boat.rotation.y,boat.userData.width*.78,boat.userData.length*.88,2.44,'boat')
    if((s===71159||s===71477)&&b.solid.contact){
     // The existing moored tug has a deeper, tapered native hull.
     // Its common surface box stops at -1.0m, letting the swimming
     // eye cross the visible keel. Fit only this submerged hull;
     // retain the earlier surface contact and open water below it.
     // Measured from the tug's authored mesh, including a small
     // allowance for the existing heave/roll. Fore/aft taper avoids
     // filling the entire boat's rectangular footprint underwater.
     const yaw=boat.rotation.y,ss=Math.sin(yaw),cc=Math.cos(yaw);
     const bands=[
      [-1.70,-1.47,[[-7.65,-7.1,.55],[-7.1,-5.75,1.02],[-5.75,6.8,1.16],[6.8,8.15,1.05],[8.15,8.60,.83]]],
      [-1.47,-1.20,[[-7.79,-7.1,.83],[-7.1,-5.75,1.43],[-5.75,6.8,1.65],[6.8,8.15,1.48],[8.15,8.70,1.15]]],
      [-1.20,-.98,[[-8.03,-7.1,1.09],[-7.1,-5.75,1.85],[-5.75,6.8,2.02],[6.8,8.15,1.88],[8.15,8.81,1.48]]]
     ];
     for(const [lo,hi,sections] of bands)for(const [a,c,half] of sections){
      const z=(a+c)*.5;
      b.solid.contact.box(q.x+ss*z,lo,q.z+cc*z,-yaw,2*half,c-a,hi-lo,`boat-${s}-lower-hull`,0)
     }
    }
   }
  }
 }
}
