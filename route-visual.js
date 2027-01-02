// Evidence locations are camera stations, not surveyed object corners.
// Only explicitly matched barriers and drivable lot surfaces feed TerrainContact.
import {at,axis,quadRoad,boardTexture,roadSign} from './mesh.js';
import {width,mix,smooth,rng} from './route.js';
import {birch,bush} from './verge.js';
import {bendBoards} from './tract-verge.js';
import {mappedDetails} from './local-mapped.js';
import {guardRails} from './guardrail.js';
import {lakeRoadSupport,nikolaEntrySupport,podlemoreEntrySupport} from './lake-ground.js';

const windowAt=(s,a,z,fade)=>smooth(s,a-fade,a)*(1-smooth(s,z,z+fade));
const courtY=(r,s)=>r.at(16050).y-1.82+.009*(s-16050);
export function visualGrade(r,p,h){
 const {s,d,y}=p;
 // Scenery.ground grades 12A. Raise the dirt lip at the west entrance
 // slightly, keeping it below the asphalt on both sides of the aisle.
 if(s>13836&&s<13892&&d>18&&d<52)return h+.062*windowAt(s,13855,13875,15)*windowAt(d,25,45,7);
 if(s>15933&&s<16169&&d>5){
  const k=windowAt(s,15965,16137,32)*windowAt(d,15,51,10);
  return mix(h,courtY(r,s)-.40,k)
 }
 if(s>48390&&s<48510){
  const k=d>0?windowAt(d,7,44,5)*windowAt(s,48415,48485,15):
   windowAt(-d,6,14,5)*windowAt(s,48448,48489,12);
  return mix(h,y-.39,k)
 }
 return h
}
const rails=[[14702,14818,1],[15960,16138,1],[16492,16606,1],[21142,21268,1],
 [30191,30386,0]].map(([a,z,k])=>[a,z,k,-1.12,-.008,6,2]);
const grey=0x9ca1a1,white=0xe6e5de,iron=0x43494b;
const v=(r,s,d,h)=>at(r.at(s),d,h);
function block(b,p,d,h,s,w,t,l,colour,name,walk=false){
 const index=b.solid.idx.length;
 b.solid.box(p,d,h,s,w,t,l,colour);
 b.physical?.box(...at(p,d,h,s),p.h,w,l,t,name);
 if(walk===3)b.physical?.triangles(b.solid,3,index,index+6);
 else if(walk)b.physical?.walkQuad(b.solid,index)
}
function ribbon(r,m,a,z,l,u,h,c,step=2){
 for(let s=a;s<z;s+=step){
  const t=Math.min(z,s+step);
  quadRoad(m,r.at(s),r.at(t),l,u,l,u,h,h,c,[l/5,s/5,u/5,t/5])
 }
}
function fence(r,b,a,z,offset,c,base=.12,stone=false){
 const n=Math.ceil((z-a)/2.42);
 for(let i=0;i<=n;i++){
  const p=r.at(mix(a,z,i/n)),d=offset(p.s),pt=h=>at(p,d,h+base);
  if(stone&&i%3===0){
   block(b,p,d,base-.17,0,.33,1.63,.33,0xe2ded0,'soviet-fence-pillar');
   b.solid.box(p,d,base+1.46,0,.421,.095,.421,white)
  }else b.metal.rod(pt(-.16),pt(1.02),.042,c,5);
  if(i===n)break;
  const q=r.at(mix(a,z,(i+1)/n)),end=h=>at(q,offset(q.s),base+h);
  for(const h of [.16,.94])b.metal.rod(pt(h),end(h),.029,c,5);
  // Match a visible full section, not the space between separate fences.
  b.physical?.edge(pt(.12),end(.12),.048,.86,'visual-fence');
  if(stone){
   for(let j=1;j<=12;j++){
    const u=r.at(mix(p.s,q.s,j/13));
    b.metal.rod(at(u,offset(u.s),base+.135),at(u,offset(u.s),base+1.23),.019,c,4)
   }
  }else for(const h of [.19,.91])b.metal.rod(pt(h),end(1.1-h),.018,c,4)
 }
}
function wires(r,b,from,to,step,offset,height,poles){
 for(let s=from;s<=to;s+=step){
  const p=r.at(s),d=offset(s);
  if(poles){
   b.metal.rod(at(p,d,-.54),at(p,d,height+.46),.107,grey,8,.062);
   b.metal.rod(at(p,d,height+.27),at(p,d-2.31,height+.94),.045,grey);
   b.metal.box(p,d-2.46,height+.89,0,.66,.107,.24,iron);
   b.lit.box(p,d-2.46,height+.858,0,.55,.032,.209,0xd3d2c8);
   b.bulbs?.push(at(p,d-2.46,height+.872));
   b.physical?.circle(...at(p,d,-.54),.107,height+1,'wire-pole')
  }
  if(s+step>to)break;
  const q=r.at(s+step);
  for(const h of [height,height-.34]){
   const start=at(p,d,h),end=at(q,offset(q.s),h);
   let last=start;
   for(let j=1;j<=8;j++){
    const t=j/8,next=start.map((x,k)=>mix(x,end[k],t));
    next[1]-=1.61*t*(1-t);
    b.solid.rod(last,next,.016,0x353639,3);last=next
   }
  }
 }
}
function service(r,b,winter){
 const ground=s=>courtY(r,s)-r.at(s).y;
 const blue=0x205892,roof=winter?0xe4e9ec:0x58718a;
 for(let s=15970;s<16132;s+=2){
  const p=r.at(s),q=r.at(s+2);
  const lip=u=>at(u,width(u.s).edge+3.3,-.13);
  const foot=u=>at(u,17,ground(u.s));
  b.turf.quad(lip(p),foot(p),foot(q),lip(q),winter?white:0xb8c693,[0,s/6,1.67,(s+2)/6],[0,1,0]);
  quadRoad(b.road,p,q,17,45,17,45,ground(s),ground(s+2),0xd6d5d0,[0,s/6.4,4.375,(s+2)/6.4])
 }
 const local=(s,d)=>{const p=r.at(s,d);return axis(p.x,courtY(r,s),p.z,p.h)};
 function hall(s,d,length,gates){
  const p=local(s,d),h=gates?4.7:3.47, yard=s===16046;
  // 2026 roadside field notes: pale service wall with a brown roof, distinct from the blue pump canopy.
  const ochre=0x6d483b, clay=0x806253,wall=yard?0xd4cabc:gates?0xc2bdb2:0xb7b9b6;
  b.solid.box(p,0,-1.1,0,9,h+1.1,length,wall);
  // A simplified hall is visible and has a rectangular footprint; only
  // that footprint is solid. An open canopy is NOT a solid box.
  b.physical?.box(p.x,p.y-1.1,p.z,p.h,9,length,h+1.1,'visual-service-wall');
  b.solid.box(p,0,h,0,9.76,.29,length+.74,yard?(winter?0xdae2e8:ochre):roof);
  // The underside of an overhead slab is exact, unlike a sunk foundation.
   b.physical?.box(...at(p,0,h,0),p.h,9.76,length+.74,.29,'hall-eaves',0);
  b.physical?.box(...at(p,-4.87,h-.22,0),p.h,.1,length+.73,.43,'hall-fascia',0);
  b.metal.box(p,-4.87,h-.22,0,.1,.43,length+.73,gates?iron:yard?ochre:blue);
  if(yard){
   // Solid road-facing wall, recessed service windows and a single personnel door.
   // Details stay within the existing wall/eaves envelope; plain back. No texture download.
   const face=(z,y,w,v,c,layer=0)=>{const d=-4.504-layer*.007;
    b.solid.quad(at(p,d,y,z+w/2),at(p,d,y,z-w/2),at(p,d,y+v,z-w/2),at(p,d,y+v,z+w/2),c)
   };
   face(0,.01,length,.26,0x948b7d);
   for(const z of [-5.55,-3.65,2.60,4.50]){
    face(z,1.21,1.45,.99,0x9c9487,1);face(z,1.28,1.31,.86,0x516369,2);
    face(z,1.27,.048,.88,0xb6b7b0,3);face(z,1.17,1.55,.055,0x918a7f,3)
   }
   face(.08,.15,1.16,2.16,0x756d62,1);face(.08,.20,1.04,2.04,0xa99f8c,2);
   face(-.31,1.13,.14,.05,0x525651,3);
   for(const z of [-8.45,8.45])face(z,.20,.10,3.04,0x8e8477,3);
   const e=length/2+.37;
   for(let z=-e+.38;z<e;z+=.83){
    const y=h+.293; b.solid.quad(at(p,-4.88,y,z),at(p,4.88,y,z),at(p,4.88,y,z+.035),at(p,-4.88,y,z+.035),winter?0xc9d2d8:clay)
   }
   return
  }
  const n=Math.floor(length/(gates?5.4:3.22)),step=length/n;
  for(let i=0;i<n;i++){
   const z=step*(i+.5-n/2);
   b.solid.box(p,-4.51,.045,z,.086,gates?3.9:2.6,step-.41,iron);
   if(gates){
    for(let k=0;k<8;k++)b.metal.box(p,-4.585,.1+k*.466,z,.094,.434,step-.7,k===5?0x798486:0x929896);
    // Inspection glazing occurs within an opaque panel, not one glass band across the whole shutter.
    for(const delta of [-.26,0,.26]){const a=z+delta*(step-.7),w=(step-.7)*.10,d=-4.634;
     b.solid.quad(at(p,d,2.59,a+w),at(p,d,2.59,a-w),at(p,d,2.79,a-w),at(p,d,2.79,a+w),0x394951);
    }
   }else{
    b.glass.box(p,-4.592,.32,z,.059,2.2,step-.56,0x455b67);
    b.metal.box(p,-4.64,.31,z,.052,2.31,.064,grey)
   }
  }
 }
 hall(15993,37,29,false);hall(16046,42,18,false);hall(16101,35,34,true);
 const p=local(16043,25);
 b.solid.box(p,0,4.92,0,13.3,.57,23,blue);
 b.solid.box(p,0,4.84,0,13.38,.13,23.08,white);
 b.physical?.box(...at(p,0,4.84,0),p.h,13.38,23.08,.736,'service-canopy');
 b.metal.box(p,0,5.49,0,13.39,.086,23.09,roof);
 for(const z of [-7,0,7]){
  block(b,p,0,-.25,z,1.6,.47,5.91,grey,'service-plinth',3);
  block(b,p,0,.21,z,.55,4.66,.61,white,'service-support');
  for(const k of [-1,1]){
   block(b,p,0,.203,z+k*1.52,.88,1.72,.91,blue,'service-pump');
   b.solid.box(p,-.45,1.13,z+k*1.52,.045,.58,.72,iron);
   b.lit.box(p,0,4.81,z+k*2.35,.67,.04,1.1,white)
  }
 }
}
function pocket(r,b,a,z,k,depth,winter){
 const edge=3.61,land=s=>edge+.47+depth*windowAt(s,a,z,10);
 for(let s=a-10;s<z+10;s++){
  const p=r.at(s),q=r.at(s+1),d=k*land(s),e=k*land(s+1);
  quadRoad(b.road,p,q,Math.min(k*edge,d),Math.max(k*edge,d),Math.min(k*edge,e),Math.max(k*edge,e),-.004,-.004,winter?white:0xc2c3c4,[0,s/6,.56,(s+1)/6]);
  const c=s%2?0x393e42:white;
  b.solid.quad(at(p,d,-.12),at(q,e,-.12),at(q,e,.119),at(p,d,.119),c);
  quadRoad(b.solid,p,q,d-.11,d+.11,e-.11,e+.11,.12,.12,c);
  if(s>=a&&s<z&&(k<0?s<48471:s<55198)){
   const f=k*(edge+.68);
   const u=s%2?f:d-.31*k,v=s%2?e-.31*k:f;
   quadRoad(b.paint,p,q,u-.105,u+.105,v-.105,v+.105,.015,.015,winter?0xb7aa86:0xd9ac43)
  }
 }
}
// Taltsy: the 2026 roadside field note from station 48450 records a large
// rectangular roadside board on one support on the left. Exact size, content
// and anchorage were not surveyed. Render a neutral, unbranded metal board,
// not the museum gate and not an additional highway direction sign.
function taltsyBoard(world,b,winter){
 const r=world.route,q=r.at(48454,-15.15),p=axis(q.x,world.contactGround(q.x,q.z,r.past(q.x,q.z,q.s)),q.z,q.h-.15);
 const steel=0x6a7072,edge=0x818584,face=0xc4c7bf;
 if(!Number.isFinite(p.y))return;
 block(b,p,0,-.08,0,.64,.27,.68,0x95948c,'taltsy-board-foot');
 b.metal.rod(at(p,0,-.12),at(p,0,4.03),.123,steel,8,.112);
 b.physical?.circle(...at(p,0,-.12),.123,4.15,'taltsy-board-post');
 // Column and head each get matching local contact; there is no solid wall
 // between the column and the ends of the high signboard.
 b.solid.box(p,0,2.38,0,.148,2.54,5.48,edge);
 b.physical?.box(...at(p,0,2.38),p.h,.148,5.48,2.54,'taltsy-board-head',0);
 for(const sign of [-1,1]){
  const d=sign*.078;
  b.solid.box(p,d,2.48,0,.008,2.34,5.28,sign>0?face:0x9ca3a0);
  for(const z of [-1.76,0,1.76])b.metal.box(p,d+sign*.006,2.49,z,.012,2.32,.014,sign>0?0xb7bbb4:0x737a78);
  for(const z of [-2.7,2.7])b.metal.box(p,d,2.38,z,.027,2.54,.065,steel)
 }
 if(winter)b.snow.box(p,0,4.92,0,.155,.05,5.48,0xeaf0f3)
}
function taltsy(r,b,winter){
 // The old isolated west bus pocket is inside the verified continuous
 // outer asphalt ribbon. Keep the landward platform, not the obsolete
 // inner raised pavement/kerb that would now cut across the apron.
 ribbon(r,b.road,48450,48482,-10.22,-7.59,.102,winter?white:0xb0b1ad);
 ribbon(r,b.road,48471,48478,-7.59,-7.39,.117,winter?white:0xbdbfbd);
 for(let s=48471;s<48478;s++)b.solid.box(r.at(s),-7.47,-.07,.5,.136,.194,1,s%2?white:iron);
 fence(r,b,48451,48468,()=>-9.78,white);
 fence(r,b,48478,48481,()=>-9.78,white);
 fence(r,b,48487,48499,s=>width(s).l-.80,white);
 ribbon(r,b.road,48417,48482,9,42,.014,winter?white:0xcdcece);
 // The old verge used to run under this planted island. Contact
 // now follows the visible grass up to the parking apron.
 const grass=b.turf.idx.length;
 ribbon(r,b.turf,48422,48480,7.77,9,.046,winter?white:0xb0ce8b);
 for(let k=grass;k<b.turf.idx.length;k+=6)b.physical?.soilTop(b.turf,k)
 ribbon(r,b.concrete,48422,48480,6.99,7.77,.061,winter?white:0xbab9b2);
 for(const d of [10.2,21.94,27.18,38.94]){
  for(let i=0;i<22;i++){
   const s=48424+2.6*i,l=d===38.94?d-5.14:d;
   ribbon(r,b.paint,s,s+.106,l,l+5.14,.033,winter?grey:white)
  }
  ribbon(r,b.paint,48424,48478.7,d,d+.1,.032,winter?grey:white)
 }
 // Entry tied to the pair of mapped spurs at 48413вЂ“16.
 // Meet the revised edge without carrying the raised apron across
 // the outer lane. Allow one centimetre of overlap at the join.
 ribbon(r,b.road,48413,48421,width(48416).edge-.01,15,.011,winter?white:0xcdcece);
}
function rechka(r,b,winter){
 pocket(r,b,55185,55209,1,3.12,winter);
 // The boarding island includes the existing bus-stop pole.
 for(let s=55198;s<55204;s++){
  const p=r.at(s),q=r.at(s+1);
  quadRoad(b.road,p,q,4.39,7.28,4.39,7.28,.115,.115,winter?white:0xbdbfbd,[0,s/6,.48,(s+1)/6]);
  b.solid.box(p,4.39,-.07,.5,.136,.194,1,s%2?white:iron)
 }
 ribbon(r,b.road,55185,55209,7.31,9.31,.107,winter?white:0xa6a7a5);
 const rand=rng(55202);
 for(const k of [-1,1]){
  for(let i=0;i<42;i++){
   const s=55178+i*1.73+rand(),p=r.at(s);
   const d=k*((k<0?9:13)+rand()*8);
   birch(b,at(p,d,-.64),9+rand()*9,[1,4,3,1,4][i%5],rand,i%2===0,winter);
   if(!winter)bush(b,at(p,d-k*1.4,-.23),1+rand()*1.75,i%5,rand,true)
  }
 }
 for(const d of [-8.41,-7.17])ribbon(r,b.gravel,55179,55255,d,d+.43,-.071,winter?white:0xb7b7ab);
}

// Short spans share the local road normal and existing pole positions.
function city(r,b,g,i,winter){
 const dark=0x343e3e,pale=winter?0xc0c7ca:0xcdccc1;
 if(i===1){
  const rand=rng(379);
  for(const s of [267,284,305,322,340,399,420]){
   for(const [a,d,h] of [[-2,24,4.2],[1,26,5.7],[3.6,22.7,3.9]]){
    const p=r.at(s+a);
    birch(b,at(p,d,.16),h,4,rand,true,winter)
   }
  }
  for(const s of [258,279,294,311,327,344,351,403,417]){
   const p=r.at(s);
   for(const k of [-1,0,1]){
    const radius=.68+rand()*.28,d=28.05+rand()*.46;
    const c=winter?0x77836c:[0x58723c,0x6a8248,0x597241][k+1];
    const pt=(a,h)=>at(p,d+a,h,k*1.93);
    b.trunk.rod(pt(0,.15),pt(0,.9),.064,iron);
    b.physical?.circle(...pt(0,.15),.064,.75,'quay-shrub');
    if(!winter)bush(b,pt(0,.35),radius*2.35,3,rand,true);
    const profile=[[-.84,.48],[-.42,.91],[.09,1],[.61,.81],[.91,.48],[1,0]];
    for(let j=1;j<profile.length;j++){
     const [lo,l]=profile[j-1],[hi,u]=profile[j];
     b.solid.rod(pt(0,1.17+radius*lo),pt(0,1.17+radius*hi),l*radius,winter&&j>=4?white:c,9,u*radius)
    }
   }
  }
 }
 if(i===0){
  // The actual entrance already has five steps, a canopy and handrails.
  for(const [a,z,l,u,h] of [[-31,20,13.43,25.61,.198],[-17,17,-13.21,-7.47,.146]]){
   ribbon(r,b.road,a,z,l,u,h,winter?white:0xb8b8b7);
   for(let s=a+1;s<z;s+=2.72){
    if(l<0&&Math.abs(s)<3.3)continue;
    ribbon(r,b.paint,s,s+.094,l+.16,l+5.14,h+.015,pale);
    if(l>0)b.solid.box(r.at(s+1.31),l+.56,h+.01,0,.16,.098,1.58,grey)
   }
  }
  for(const d of [4,16])for(let j=0;j<4;j++){
   const k=r.at(d+j*1.41);
   if(!winter)bush(b,at(k,27,.18),1.29,3+j%3,rng(50+j),true)
  }
 }
 if(i===10||i===9){
  const [a,z]=i===9?[2486,2500]:[2500,2537];
  fence(r,b,a,z,s=>width(s).edge+.56,dark);
  // 1412634845 approaches the sculpture from the road. Keep its sightline
  // clear from either arrival direction and avoid a trunk on the walk.
  if(!winter)for(let s=a+3;s<z;s+=7)if(s<2500||s>2527)birch(b,v(r,s,width(s).edge+3.46,.06),6.12,1,rng(s),true,false)
 }
 if(i===11){
  for(const [a,z] of [[2778,2793],[2802,2807],[2814,2836]])fence(r,b,a,z,s=>width(s).edge+.55,dark);
  const p=r.at(2810);
  roadSign(g,p,width(2810).r+.54,2.38,-.15,1.05,.46,boardTexture(320,144,c=>{
   c.fillStyle='#eeeae0';c.fillRect(0,0,320,144);c.strokeStyle='#282c31';c.lineWidth=7;c.strokeRect(5,5,310,134);
   c.font='bold 110px Arial';c.fillStyle='#24282a';c.fillText('СТОП',14,111,294)
  }))
 }
 if(i===13){
  fence(r,b,3427,3471,s=>width(s).l-3.98,0x356149,.116,true);
  const p=r.at(3445);
  for(let j=0;j<2;j++){
   block(b,p,12.7,.02,-1.34+j*2.7,.139,2.26,2.67,0x61463a,'soviet-fence-panel');
   for(let k=0;k<11;k++)b.metal.box(p,12.61,.02,-2.61+j*2.7+k*.248,.046,2.23,.032,0x483a35)
  }
 }
 if(i===18){
  fence(r,b,4646,4665,s=>width(s).edge+5.93,dark);
  ribbon(r,b.concrete,4647,4665,14.4,16,.104,pale);
  const p=r.at(4655,16.9);
  for(const s of [-.78,.78]){
   b.metal.box(p,0,-.49,s,.53,1.00,.07,dark);
   b.physical?.box(...at(p,0,-.49,s),p.h,.53,.07,1,'bay-bench-leg')
  }
  b.physical?.box(...at(p,0,.51,0),p.h,.561,2.16,.06,'bay-bench-seat');
  b.physical?.box(...at(p,.28,.65,0),p.h,.125,2.16,.397,'bay-bench-back');
  for(let n=0;n<5;n++)b.solid.box(p,n*.115-.23,.51,0,.101,.06,2.16,0x886045);
  for(let n=0;n<3;n++)b.solid.box(p,.25+n*.03,.65+n*.14,0,.065,.117,2.16,0x896144);
  if(!winter)for(let j=0;j<18;j++)bush(b,v(r,4647+j,19+Math.sin(j),-.18),1.34,j%5,rng(j),true)
 }
 if(i===23&&!winter){
  // Existing low roofs on the far side of the underpass stay visible
  // over the hedges. Keep the two pavement approaches unobstructed.
  const rand=rng(5781);
  for(const [a,end,d] of [[5776,5793,16.9],[5800,5810,17.1],[5814,5822,17.7]])
   for(let s=a;s<end;s+=.82)bush(b,v(r,s,d+rand()*.36,.015),1.04+rand()*.32,3+Math.floor(rand()*2),rand,true);
 }
 if(i===25||i===37){
  const a=i===25?6311:9413,z=i===25?6373:9486;
  for(let s=a;s<z;s++){
   const p=r.at(s),q=r.at(s+1),d=width(s).edge,e=width(s+1).edge;
   quadRoad(b.turf,p,q,d+.19,d+1.76,e+.19,e+1.76,.152,.152,winter?white:0xbbce91,[0,s/6,.27,(s+1)/6]);
   quadRoad(b.road,p,q,d+1.8,d+4.4,e+1.8,e+4.4,.15,.15,winter?white:0xd9d7d1,[0,s/5,.52,(s+1)/5]);
   if(i===37&&s%8===0)birch(b,at(p,d+5.4,-.17),8.6+Math.sin(s),1,rng(s),true,winter)
  }
  fence(r,b,a,i===25?6345:z,s=>width(s).edge+.54,i===25?0x924e43:white);
 }
 if(i===29){
  // Taper on the service side, clear of the main carriageway.
  for(let s=7342;s<7363;s++){
   // The station island has its own .117 m top and a 24 cm bevel.
   // Keep the entire stripe on the flat cap, clear of the service lane.
   const d=width(s).edge+1.17,e=width(s+1).edge+1.17;
   const h=u=>.36+.15*(7363-u);
   quadRoad(b.road,r.at(s),r.at(s+1),d,d+h(s)+3.26,e,e+h(s+1)+3.26,.121,.121,winter?white:0xbab9b6,[0,s/6,1,(s+1)/6]);
   quadRoad(b.paint,r.at(s),r.at(s+1),d+h(s),d+h(s)+.129,e+h(s+1),e+h(s+1)+.129,.138,.138,pale);
   if(s%2===0)quadRoad(b.paint,r.at(s),r.at(s+1),d,d+.24,e+h(s+1)-.22,e+h(s+1),.139,.139,pale)
  }
 }
}
function shore(r,b,i,winter){
 if(i===270){
  const rand=rng(67500);
  for(let n=0;n<34;n++){
   const s=67481+rand()*55,p=r.at(s);
   if(!winter)bush(b,at(p,-6.8-rand()*1.8,-.25),1.18+rand()*1.9,n%5,rand,true)
  }
  const first=64643+112*33.84;
  wires(r,b,first,first+4.01*33.84,33.84,()=>5.969,7.86,false);
  // A soft edge from the guardrail towards the fenced memorial.
  for(let s=67495;s<67536;s++){
   const d=u=>5.9+.156*Math.sin(u*.87);
   quadRoad(b.gravel,r.at(s),r.at(s+1),4.99,d(s),4.99,d(s+1),.012,.012,winter?white:0xbab8a9,[0,s/4,.24,(s+1)/4])
  }
 }
 if(i===277){
  // The 10.6 m red railing ends inside the recess of the existing wall.
  // Close the returns from its two end posts to the concrete caps.
  for(const [s,t] of [[69297.7,69291],[69308.3,69316]]){
   const path=[[s,6.964],[mix(s,t,.34),7.51],[t,8.898]];
   for(let j=0;j<2;j++){
    const [a,d]=path[j],[z,e]=path[j+1];
    const p=r.at(a),q=r.at(z),h=.397;
    b.physical?.edge(at(p,d,-.24),at(q,e,-.24),.208,h+.24,'visual-parapet');
    for(const k of [-.208,.208])b.solid.quad(at(p,d+k,-.24),at(q,e+k,-.24),at(q,e+k,h),at(p,d+k,h),0x918e87);
    quadRoad(b.solid,p,q,d-.207,d+.207,e-.207,e+.207,h,h,winter?white:0xc2bdb2)
   }
  }
  const rand=rng(69303);
  for(let n=0;n<43;n++){
   const a=69297.7+n*10.6/43,p=r.at(a),q=r.at(69297.7+(n+1)*10.6/43);
   for(let j=0;j<32;j++){
    const d=-3.55+j*7.47/32,e=d+7.47/32;
    const c=winter?0xd4d8da:[0x929290,0x959591,0x8c8d8a,0x90918e][Math.floor(rand()*4)];
    quadRoad(b.solid,p,q,d,e,d,e,.007,.007,c,[d/2.5,a/2.5,e/2.5,q.s/2.5]);
    if(j%4===0)quadRoad(b.solid,p,q,d,d+.015,d,d+.015,.009,.009,winter?0xbdbfbe:0x7d7e7b)
   }
   for(const [l,u] of [[-4.34,-3.69],[4.075,6.8]]){
    quadRoad(b.solid,p,q,l,u,l,u,.131,.131,winter?white:n%3?0xa2a39f:0x9b9b97,[l/2,a/2,u/2,q.s/2]);
    b.physical?.walkQuad(b.solid)
   }
  }
  for(let s=69283;s<69319;s+=2){
   const p=r.at(s),q=r.at(s+2);
   b.physical?.edge(at(p,-6.37,-.41),at(q,-6.37,-.41),.047,2.31,'bridge-sheet');
   b.solid.quad(at(p,-6.37,-.41),at(q,-6.37,-.41),at(q,-6.37,1.89),at(p,-6.37,1.89),0x3a5946);
   b.metal.rod(at(p,-6.37,-.37),at(p,-6.37,1.98),.047,iron);
   for(let j=1;j<=9;j++)b.metal.box(p,-6.337,-.19,j*.2,.04,2.061,.049,0x53735f)
  }
 }
 if(i===286){
  fence(r,b,71622,71667,()=>-7.12,0x3b644d,.01,true);
  for(let s=71624;s<71666;s+=4){
   const p=r.at(s);
   block(b,p,-6.22,.115,0,.69,.41,1.36,grey,'port-planter');
   if(!winter)bush(b,at(p,-6.22,.49),.69,3,rng(s),true)
  }
  const p=r.at(71684);
  block(b,p,-8.28,-1.55,0,2.73,2.61,26.67,0x99978f,'port-landing',true);
  for(let n=0;n<4;n++)for(let m=0;m<18;m++){
   const z=-12.77+m*1.46+(n%2)*.48;
   b.solid.box(p,-6.885,n*.27-.04,z,.064,.253,1.435,(m+n)%4?0xada99f:0x989893)
  }
  for(let j=0;j<7;j++)block(b,p,-6.91+j*.326,-.17,0,.338,1.237-j*.148,4.5,winter?white:0xbfbab1,'port-tread',true);
  for(const k of [-1,1]){
   for(const x of [-6.91,-4.95]){
    const h=1.98-(x+6.91)*.451;
    b.metal.rod(at(p,x,.107,k*2.21),at(p,x,h,k*2.21),.041,iron);
    b.physical?.circle(...at(p,x,.107,k*2.21),.041,h-.107,'port-rail-post')
   }
   for(let j=0;j<4;j++){
    const u=j*.49;
    b.physical?.edge(at(p,-6.91+u,1.98-u*.451,k*2.21),at(p,-6.42+u,1.98-(u+.49)*.451,k*2.21),.043,0,'port-rail')
   }
   b.metal.rod(at(p,-6.91,1.98,k*2.21),at(p,-4.95,1.096,k*2.21),.043,iron)
  }
 }
}
export function localDetails(world,b,g,i,physical){
 const r=world.route,winter=world.winter,lo=i*250;
 // Inherit the renderer's vertex arrays without inheriting collision callbacks.
 const draw={...b,physical,bulbs:b.bulbs};
 for(const k of ['solid','metal','concrete'])draw[k]=Object.assign(Object.create(b[k]),{contact:null});
 // Reuse the renderer's exact W-beam geometry callback, without making
 // cosmetic reflectors and sign housings separate physics objects.
 const railsDraw={...draw,metal:Object.create(draw.metal)};
 railsDraw.metal.contact=physical?{edge:(a,c,r,h)=>physical.edge(a,c,r,h,'visual-guardrail'),rod(){},column(){}}:null;
 guardRails(r,railsDraw,lo,lo+250,rails,winter);
 if(i===120||i===121)bendBoards(draw,r,g,lo,lo+250,[[30209,30376,1]]);
 // Register only the horizontal strips created by this pass. The base
 // road, crossings and quay already own their previously emitted faces.
 const roadBegin=b.road.idx.length,concreteBegin=b.concrete.idx.length,gravelBegin=b.gravel.idx.length;
 if(i<=37)city(r,draw,g,i,winter);
 mappedDetails(world,draw,g,i);
 if(i===64)service(r,draw,winter);
 // Elovy #772. One open span, set between the camera and the next
 // lamp. Placement within the observed interval and dimensions estimated.
 if(i===78){
  const s=19525,p=r.at(s),w=width(s),left=w.c-1.85,right=w.r+3.1;
  const steel=winter?0xc0c6c8:0xa6aeb2,dark=0x747e83;
  const span=right-left,mid=(left+right)*.5;
  for(const d of [left,right]){
   const [x,,z]=at(p,d),base=world.contactGround(x,z,r.past(x,z))-p.y-.27;
   draw.solid.box(p,d,base,0,.68,.67,.78,0x939693);
   draw.metal.box(p,d,base+.67,0,.34,7.36-base-.67,.46,steel);
   draw.metal.box(p,d,base+.67,0,.53,.085,.62,dark);
   physical?.box(x,p.y+base,z,p.h,.68,.78,.755,'elovy-gantry-foot');
   physical?.box(x,p.y+base+.755,z,p.h,.34,.46,7.36-base-.755,'elovy-gantry-post',0)
  }
  // An unmarked grey frame. No overhead colliders at vehicle height.
  draw.metal.box(p,mid,6.14,0,span-.34,.22,.46,dark);
  draw.metal.box(p,mid,7.12,0,span-.34,.24,.46,steel);
  for(let j=1;j<9;j++)draw.metal.box(p,left+span*j/9,6.36,0,.108,.76,.29,steel)
 }
 if(i===193){taltsy(r,draw,winter);taltsyBoard(world,draw,winter)}
 if(i===220)rechka(r,draw,winter);
 if(i>=269)shore(r,draw,i,winter);
 physical?.triangles(b.road,3,roadBegin);
 physical?.triangles(b.concrete,2,concreteBegin);
 physical?.triangles(b.gravel,1,gravelBegin);
 if(i===286)lakeRoadSupport(world,b,physical,i);
 if(i===262)nikolaEntrySupport(world,b,physical,i);
 if(i===280)podlemoreEntrySupport(world,b,physical,i);
 for(const a of [11405,14697,15966,16503,21149]){
  if(Math.floor(a/250)===i)wires(r,draw,a,a+(a===15966?180:144),36,s=>width(s).edge+2.68,8.21,true)
 }
}
