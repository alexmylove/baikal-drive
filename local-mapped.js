// Plan geometry © OpenStreetMap contributors (ODbL), Irkutsk extract
// 2026-12-25. Heights, glazing, finish and open gate positions are estimates.
// Batch and contact records share the same transform and streaming owner.
import {at,axis,roadSign,boardTexture} from './mesh.js';

const graphite=0x30414a,silver=0xabb9bd,cream=0xe6dfcb,ice=0xeef2f4;
function footprint(b,p,w,l,h,id){
 b.physical?.box(p.x,p.y,p.z,p.h,w,l,h,'local-'+id)
}
function office(world,b,g){
 // OSM 656135883, tourism=information node 14085534643, checked
 // 2026-08-10. The neighbouring old booth no longer carries this POI.
 const x=-18335.4175,z=-15243.805,p=axis(x,world.paving(x,z)+.103,z,-.3638);
 const w=5.235,l=4.537,W=w*.5,L=l*.5;
 const box=(d,h,s,a,t,c,col)=>b.solid.box(p,d,h,s,a,t,c,col);
 footprint(b,p,w,l,3.217,'info-656135883');
 box(0,-.31,0,w,.54,l,0x646968);
 box(0,.23,0,w-.068,2.574,l-.068,0xcac9b6);
 box(0,2.793,0,w+.12,.37,l+.12,0x144e58);
 box(0,3.158,0,w+.24,.081,l+.24,graphite);
 if(world.winter)box(0,3.237,0,w+.22,.099,l+.22,ice);
 for(const side of [-1,1]){
  const face=side*L;
  for(let j=0;j<4;j++){
   const d=(j-1.5)*1.239,door=j===1&&side===1,lo=door?.205:.714;
   box(d,lo-.049,face-side*.016,1.211,2.594-lo,.071,graphite);
   box(d,lo,face+side*.022,1.107,2.492-lo,.018,door?0x284552:0x416372);
   box(d,2.176,face+side*.036,1.13,.043,.027,silver);
   box(d,2.222,face+side*.036,1.105,.247,.012,0x839dac);
   if(door){
    box(d+.438,.896,face+side*.075,.029,.527,.034,silver);
    box(d,.179,face+side*.046,1.121,.056,.112,silver)
   }else{
    box(d,.664,face+side*.037,1.201,.049,.107,cream);
    for(let k=0;k<3;k++)box(d,.283+.123*k,face,1.188,.109,.045,k%2?0x9b6946:0xb98460)
   }
  }
  for(const d of [-W+.077,W-.077])box(d,.141,face,.146,2.703,.084,graphite);
  for(let j=-1;j<=1;j++){
   const s=j*1.374;
   box(side*W,.66,s,.061,1.9,1.315,graphite);
   box(side*(W+.035),.726,s,.019,1.753,1.191,0x476879);
   box(side*(W+.051),2.153,s,.021,.047,1.25,cream)
  }
  box(side*(W+.043),2.658,0,.026,.057,l,cream)
 }
 // Original graphic, no third-party imagery. One sign for the entrance.
 const sign=boardTexture(768,64,(ctx,w,h)=>{
  ctx.fillStyle='#10515b';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#fcf5e1';ctx.beginPath();ctx.arc(57,32,25,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#10515b';ctx.font='italic bold 48px Georgia';ctx.textAlign='center';ctx.fillText('i',57,47);
  ctx.fillStyle='#fff8e4';ctx.font='bold 33px Arial';ctx.fillText('ТУРИСТИЧЕСКАЯ  ИНФОРМАЦИЯ',417,44)
 });
 roadSign(g,p,0,2.975,L+.067,4.24,.35,sign,Math.PI)
}
function booth(world,b){
 // 533375837 retains building=yes; was:tourism is not a second office.
 const x=-18332.10,z=-15253.21,p=axis(x,world.paving(x,z)+.103,z,1.262);
 const w=4.056,l=2.946;
 footprint(b,p,w,l,2.88,'booth-533375837');
 const box=(d,h,s,a,t,c,col)=>b.solid.box(p,d,h,s,a,t,c,col);
 box(0,-.294,0,w,.481,l,0x636260);
 box(0,.18,0,w-.074,2.465,l-.073,0xcdbb96);
 for(const side of [-1,1]){
  for(const sign of [-1,1])box(sign*1.967,.12,side*1.411,.133,2.59,.131,graphite);
  box(0,.782,side*1.463,3.488,1.527,.055,graphite);
  for(let j=0;j<10;j++)box(0,.846+j*.141,side*1.5,3.363,.133,.029,j%2?0x96a1a0:0xa5adac);
  box(0,.723,side*1.493,3.613,.084,.144,0x555d5d);
  box(side*2.013,.217,0,.054,2.19,1.372,graphite);
  box(side*2.048,.271,0,.032,2.077,1.266,0x677979);
  box(side*2.067,1.251,0,.024,.978,1.106,0x3e5960)
 }
 box(0,2.633,0,w+.166,.204,l+.16,0x3b514f);
 box(0,2.838,0,w+.258,.067,l+.255,world.winter?ice:graphite)
}
function gate(world,b,x,z,h,side,id){
 // Node gives the centre of the transverse boom. The cabinet is on
 // the edge of the service lane. Keep the public through path open.
 const c=axis(x,0,z,h),[X,,Z]=at(c,2.06*side);
 const p=axis(X,world.paving(X,Z)+.015,Z,h);
 const box=(d,a,s,w,y,l,col)=>b.metal.box(p,d,a,s,w,y,l,col);
 box(0,-.21,0,.408,.344,.428,0x747c7c);
 box(0,.128,0,.288,.946,.315,0xd86034);
 box(0,1.072,0,.313,.107,.342,graphite);
 box(0,.784,0,.309,.163,.327,cream);
 box(0,1.18,0,.116,.065,.114,0xf5ae42);
 footprint(b,p,.39,.42,1.247,'gate-'+id);
 const d=-side*.179;
 for(let j=0;j<12;j++)box(d,1.007+j*.303,0,.092,.304,.107,j%2?0xd33f36:0xf5f2e7);
 const [u,,v]=at(p,d);
 b.physical?.box(u,p.y+1.007,v,h,.092,.107,3.64,'local-arm-'+id)
}
// OSM point locations; direction is inferred from the neighbouring walk.
// The feet enter the soil so a small terrain slope leaves no floating leg.
function bench(world,b,x,z,h,id,back=true){
 const p=axis(x,world.ground(x,z),z,h);
 const wood=0x9d5732,frame=0x303b3c;
 const steel=(d,y,s,w,t,l)=>b.metal.box(p,d,y,s,w,t,l,frame);
 for(const side of [-1,1]){
  const d=side*.779;
  steel(d,.37,0,.079,.081,.56);
  for(const z of [-.194,.194]){
   steel(d,-.14,z,.066,.552,.067);
   steel(d,-.036,z,.141,.064,.125)
  }
  if(back){
   steel(d,.385,-.219,.066,.55,.064);
   steel(d,.391,.181,.052,.23,.054);
   steel(d,.602,-.017,.084,.042,.446)
  }
 }
 for(let j=0;j<4;j++)b.solid.box(p,0,.437,(j-1.5)*.128,1.886,.051,.113,j%2?wood:0xb26e40);
 if(back)for(let j=0;j<3;j++)b.solid.box(p,0,.569+j*.127,-.168,1.86,.11,.056,j%2?wood:0xa86339);
 if(world.winter)b.solid.box(p,0,.488,.018,1.877,.042,.436,ice);
 footprint(b,p,1.886,.552,back?.934:.49,'seat-'+id)
}
function cycleStand(world,b,x,z,h,id){
 const p=axis(x,0,z,h);
 for(let i=-1;i<=1;i++){
  const [X,,Z]=at(p,i*.812),q=axis(X,world.ground(X,Z),Z,h);
  const c=0x516166;
  for(const s of [-1,1]){
   const [u,,v]=at(q,0,0,s*.369);
   const y=world.ground(u,v);
   b.metal.rod([u,y-.16,v],at(q,0,.733,s*.369),.033,c,7);
   b.metal.rod([u,y-.075,v],[u,y+.05,v],.085,graphite,8);
   b.metal.rod(at(q,0,.733,s*.369),at(q,0,.817,s*.286),.033,c,7);
   b.physical?.circle(u,y,v,.034,q.y+.787-y,'local-rack-'+id)
  }
  b.metal.rod(at(q,0,.817,-.286),at(q,0,.817,.286),.033,c,7);
  b.physical?.box(q.x,q.y+.79,q.z,q.h,.066,.619,.061,'local-rackbar-'+id)
 }
}
// Single-storey shop on Sovetskaya, 58B. No operator inferred from
// neighbouring shops. OSM way 670641977 v4 (2026-01-25).
function retail(world,b,g){
 const x=-16740.9125,z=-14011.765,p=axis(x,world.paving(x,z)+.103,z,1.24723+Math.PI);
 const W=2.61,L=1.276,oak=0xb88b63,iron=0x32383d;
 const box=(d,h,s,w,t,l,c)=>b.solid.box(p,d,h,s,w,t,l,c);
 footprint(b,p,W*2,L*2,3.126,'retail-670641977');
 box(0,-.335,0,2*W,.526,2*L,0x535658);
 box(0,.189,0,2*W-.052,2.526,2*L-.074,0x916a4e);
 for(const side of [-1,1]){
  const x=side*W;
  for(let j=0;j<12;j++)box(x,.194,-1.121+j*.202,.033,2.517,.167,j%2?oak:0xa87a57);
  box(x,.49,0,.098,1.914,1.673,iron);
  box(x+side*.059,.572,0,.034,1.757,1.527,0x426071);
  box(x+side*.082,2.04,0,.022,.035,1.611,silver);
  box(x+side*.082,.536,.091,.022,1.823,.046,iron);
  for(const s of [-1,1])box(x-side*.05,.175,L*s-.036*s,.11,2.566,.089,iron)
 }
 box(0,.169,L,5.08,2.563,.065,iron);
 for(let j=0;j<4;j++){
  const d=(j-1.5)*1.246,a=j===3?.227:.612;
  box(d,a,L+.04,1.151,2.507-a,.022,j===3?0x22343c:0x374e5a);
  box(d,2.164,L+.056,1.157,.293,.01,0x70858d);
  box(d,2.119,L+.061,1.199,.035,.02,graphite);
  if(j===3)box(d-.479,.861,L+.119,.027,.598,.049,silver);
  else{
   box(d,.181,L+.044,1.223,.341,.041,oak);
   box(d,.541,L+.077,1.218,.044,.127,cream);
   for(let k=0;k<2;k++)box(d,1.022+.366*k,L+.059,1.14,.017,.024,0x63767b)
  }
 }
 box(0,2.687,0,5.333,.359,2.646,iron);
 box(0,3.033,0,5.431,.115,2.734,world.winter?ice:0x5e6667);
 box(0,2.644,L+.086,5.331,.051,.23,cream);
 const plaque=boardTexture(224,104,(ctx,w,h)=>{
  ctx.fillStyle='#174166';ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#ffffff';ctx.lineWidth=4;ctx.strokeRect(4,4,w-8,h-8);
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 72px Arial';ctx.fillText('58Б',110,80)
 });
 roadSign(g,p,1.889,2.86,L+.066,.595,.276,plaque,Math.PI)
}
// A concrete block marks the first node. The line records the extent,
// not a count. Space the posts at about 2 m and leave the gaps physical.
function carPark(world,b){
 const x=-16721.07,z=-13768.87,h=1.233025,p=axis(x,world.paving(x,z),z,h);
 b.solid.box(p,0,-.116,0,1.52,.624,.47,0x93938d);
 b.solid.box(p,0,.506,0,1.47,.046,.428,world.winter?ice:0xb8b8b2);
 for(const d of [-.566,.566])b.solid.box(p,d,-.05,0,.181,.613,.479,0xe5e3d8);
 footprint(b,p,1.52,.479,.555,'block-14076595610');
 for(let j=1;j<=13;j++){
  const X=x+8.70*j/13,Z=z+24.77*j/13;
  // The end posts stand beyond the two edges of the asphalt polygon.
  const y=j===1||j===13?world.ground(X,Z):world.paving(X,Z);
  const a=[X,y-.143,Z],t=[X,y+.549,Z];
  b.solid.rod(a,t,.154,0xa7a6a1,10);
  b.solid.rod(t,[X,y+.584,Z],.154,world.winter?ice:0xcac8c2,10,.126);
  b.solid.rod([X,y+.382,Z],[X,y+.442,Z],.156,0xe8e5ce,10);
  b.physical?.circle(X,y,Z,.156,.584,'local-bollard-1551935615')
 }
}
// Individual waterfront amenities. Use only a verified clear pad. Some
// older bin nodes coincide with active parking or traffic and are omitted.
function litter(world,b,x,z,id,raise=.122){
 const q=world.route.past(x,z),p=axis(x,q.y+raise,z,q.h),h=p.y;
 const rod=(a,u,r,c,n=10)=>b.metal.rod([x,h+a,z],[x,h+u,z],r,c,n);
 rod(-.091,.066,.204,0x41494b);rod(.063,.732,.18,0x243b3a);
 for(let j=0;j<12;j++){
  const t=j*Math.PI/6,s=axis(x+Math.cos(t)*.18,h,z+Math.sin(t)*.18,t);
  b.solid.box(s,0,.112,0,.036,.565,.075,j%3?0x9e6036:0xb37749)
 }
 rod(.093,.131,.207,graphite);rod(.647,.687,.207,graphite);
 rod(.729,.746,.182,0x172221);
 for(const d of [-.176,.176])b.metal.box(p,d,.646,0,.03,.254,.056,graphite);
 b.metal.box(p,0,.899,0,.463,.041,.417,world.winter?ice:graphite);
 b.physical?.circle(x,h,z,.209,.94,'local-bin-'+id)
}
// OSM node 14091109743 (2026-08-13) supplies the amenity and point
// only. Single prefabricated unit and orientation are an approximation.
function wc(world,b,g){
 const x=21317.26,z=32729.53,q=world.route.past(x,z);
 const p=axis(x,world.ground(x,z),z,q.h+Math.PI/2);
 const box=(d,h,s,w,t,l,c)=>b.solid.box(p,d,h,s,w,t,l,c);
 const fir=0x385754;
 box(0,-.214,0,1.56,.369,1.54,0x656762);
 box(0,.154,0,1.44,2.21,1.408,fir);
 for(let k of [-1,1]){
  for(let t of [-1,1])box(k*.703,.14,.686*t,.074,2.226,.074,graphite);
  for(let j=0;j<8;j++)box(k*.725,.234,-.553+j*.158,.024,1.932,.131,0x537572);
  for(let j=0;j<3;j++)box(k*.739,1.94+j*.081,0,.022,.041,.529,graphite);
 }
 box(0,.158,.732,1.074,2.091,.079,cream);
 box(0,.197,.778,.987,1.986,.04,fir);
 box(.411,1.012,.817,.036,.228,.045,silver);
 box(0,2.365,0,1.615,.127,1.606,world.winter?ice:cream);
 const plaque=boardTexture(144,82,(ctx,w,h)=>{
  ctx.fillStyle='#153756';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#fff';ctx.font='bold 59px Arial';ctx.textAlign='center';ctx.fillText('WC',w*.5,63)
 });
 roadSign(g,p,0,1.663,.808,.417,.235,plaque,Math.PI);
 footprint(b,p,1.512,1.533,2.492,'wc-14091109743')
}
// OSM towers and double-circuit line bearings. Approximate steel profile.
// One footing and one low upright contact per leg, no invisible centre box.
function lineTower(world,b,x,z,h,id){
 const p=axis(x,world.ground(x,z),z,h),M=b.metal;
 const steel=0x747e83,light=0xa9ada9,foot=world.winter?0xcbd1d3:0x96948b;
 const rod=(a,c,r=.055,col=steel)=>M.rod(a,c,r,col,4);
 const levels=[[.46,.98],[3.3,.98],[8,.83],[13,.71],[17,.58],[21,.46],[25,.34]];
 for(let i=0;i<4;i++){
  const u=[1,1,-1,-1][i],v=[1,-1,-1,1][i];
  const corner=(k,j=0)=>at(p,(i%2&&j?-u:u)*levels[k][1],levels[k][0],(i%2||!j?v:-v)*levels[k][1]);
  const [a,y,c]=corner(0),base=Math.min(world.ground(a,c)-.32,y-.3);
  const leg=axis(a,base,c,h),key='tower-'+id+'-'+i;
  b.solid.box(leg,0,0,0,.465,y-base,.465,foot);
  footprint(b,leg,.465,.465,y-base,key);
  b.physical?.circle(a,y,c,.124,levels[1][0]-levels[0][0],'local-'+key+'-post');
  for(let k=1;k<levels.length;k++){
   rod(corner(k-1),corner(k),k<3?.124:.084);
   rod(corner(k),corner(k,1),.061);
   if(k===1)continue;
   rod(corner(k-1),corner(k,1));
   if(!world.mobile)rod(corner(k-1,1),corner(k),.042,light)
  }
 }
 for(const side of [-1,1])for(const j of [0,1,2]){
  const y=16+j*4,w=side*(j===1?4.7:3.72),tip=at(p,w,y);
  for(const z of [-.35,.35])rod(at(p,0,y,z),tip,.087);
  rod(at(p,0,y+1.41),tip,.065,light);
  rod(tip,at(p,w,y-1.26),.125,0x535f5b)
 }
}
export function mappedDetails(world,b,g,i){
 if(i===15)lineTower(world,b,-16690.810,-13830.872,1.222,6373470223);
 if(i===27)lineTower(world,b,-14857.878,-11817.586,.581,10951376398);
 if(i===284)litter(world,b,21930.27,33383.51,5063311601,.118);
 if(i===284)litter(world,b,21993.26,33456.25,5063311599,.118);
 if(i===283)litter(world,b,21841.11,33281.2,5063311603,.118);
 if(i===282)litter(world,b,21653.28,33094.64,5063311607,.118);
 if(i===281)litter(world,b,21514.04,32965.23,5063311608,.118);
 if(i===276)litter(world,b,20667.66,32088.65,5063311620,.118);
 if(i===275)litter(world,b,20467.69,31947.51,5063311622,.118);
 if(i===273)litter(world,b,19939.86,31651.12,5063311697,.118);
 if(i===22){
  gate(world,b,-15911.71,-12485.15,-1.0215,-1,13698935982);
  gate(world,b,-15819.28,-12443.01,2.0863,-1,13698427502);
 }
 if(i===21){
  gate(world,b,-16058.26,-12600.09,-1.3997,-1,13698935986);
  gate(world,b,-16016.76,-12574.57,-1.0028,-1,13698935985);
 }
 if(i===8){
  gate(world,b,-18124.55,-14428.46,2.3837,-1,13895499687);
  gate(world,b,-18075.57,-14290.13,2.6478,-1,13895499720);
  // Node 13895499709 is on a T joint at a building corner.
  // Infer the boom 3.9 m into the east service spur, way 1524541391.
  gate(world,b,-18044.55,-14271.65,0.9843,-1,13895499709);
 }
 if(i===285)bench(world,b,22239.16,33714.91,4.01028,5063311538);
 if(i===280){
  bench(world,b,21256.05,32672.01,3.89768,5063311554);
  litter(world,b,21280.39,32716.78,5063311611,.118);
  wc(world,b,g)
 }
 if(i===16){
  gate(world,b,-16705.8,-13777.95,-.383,-1,14076618374);
  carPark(world,b)
 }
 if(i===15)retail(world,b,g);
 if(i===10){
  cycleStand(world,b,-17915.77,-13978.37,.918,2917402761);
  bench(world,b,-17865.98,-13935.44,.835,10763420605)
 }
 if(i===9){
  bench(world,b,-18052.38,-14088.80,.993,9660735561);
  bench(world,b,-18047.20,-14080.85,.993,9660735560);
  bench(world,b,-18027.38,-14053.46,.919,9660735559);
  bench(world,b,-18022.29,-14046.79,.919,9660735558)
 }
 if(i===4){
  office(world,b,g);booth(world,b);
  gate(world,b,-18424.48,-15351.62,-1.725,-1,12980017830);
  gate(world,b,-18419.95,-15312.2,1.405,-1,12980017831);
  gate(world,b,-18424.52,-15273.89,2.894,1,12980017834)
 }
}
