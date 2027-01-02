import {axis,at,quadRoad} from './mesh.js';
import {band,tint,pin,frame,ball,steps,sign,ribbon,half} from './city-parts.js';
import {rng,width,smooth} from './route.js';
import {exitNear} from './crossings.js';
import {birch} from './verge.js';
import {gorkyBust} from './gorky-bust.js';
const dark=0x323331,white=0xe7ddd0,green=0x305846,stone=0xb3a99b;
const xy=(p,a,b)=>axis((a[0]+b[0])/2,p.y,(a[2]+b[2])/2,Math.atan2(b[2]-a[2],b[0]-a[0]));
function basket(b,p,d,h,z){
 const rnd=rng(Math.round(p.s)+713);
 b.metal.rod(at(p,d,h-.22,z),at(p,d,h+.06,z),.181,0x443836,9,.363);
 b.solid.rod(at(p,d,h-.116,z),at(p,d,h+.213,z),.36,0x38502b,8,.254);
 for(let j=0;j<20;j++){
  const a=j*2.4,r=j<9?.36:.248,u=d+Math.cos(a)*r,v=z+Math.sin(a)*r,y=h+(j<9?-.13:.038)+rnd()*.191;
  const c=[0xc43e67,0x9c2047,0xf68191,0xf0ced6,0xb73264][j%5];
  b.solid.rod(at(p,u,y-.072,v),at(p,u,y+.117,v),.102,c,4,.055);
  if(j<9)b.solid.rod(at(p,u,y-.363,v),at(p,u,y-.08,v),.024,0x597335,4,.101)
 }
}
export function legacyLamp(b,p,d,winter){
 // Double cast-iron lamps and the seasonal hanging flower baskets.
 const metal=b.metal,s=0x373733,side=Math.sign(d);
 const rod=(u,v,t,c=s,r=t)=>metal.rod(at(p,...u),at(p,...v),t,c,7,r);
 rod([d,-.06,0],[d,1.08,0],.18,s,.131);
 rod([d,.72,0],[d,7.36,0],.105,s,.059);
 for(let h of [.26,.95,1.15,3.8,5.29,5.46,6.69,7.31])rod([d,h,0],[d,h+.065,0],h<1.3?.183:.116,0x524e43);
 for(let k of [-1,1]){
  const x=d+k*.813;
  rod([d,5.279,0],[x,5.279,0],.05);
  rod([x,5.26,0],[x,5.69,0],.054);
  rod([x,5.59,0],[x,5.751,0],.092,s,.198);
  ball(b.solid,p,x,6.012,0,.286,0xfff7e3,8);
  let u=[d,4.323,0];
  for(let i=1;i<=5;i++){
   const a=i*Math.PI/10,v=[d+k*.727*(1-Math.cos(a)),4.323+.954*Math.sin(a),0];
   rod(u,v,.029);u=v
  }
  rod([d,3.818,0],[d,3.943,k*.523],.032);
  if(!winter)basket(b,p,d,3.775,k*.574)
 }
 const lip=d-side*1.52;
 rod([d,6.52,0],[lip,7.352,0],.041);
 rod([d,7.18,0],[lip,7.353,0],.053);
 metal.box(p,lip,7.273,0,.927,.16,.33,s);
 b.lit.box(p,lip,7.26,0,.797,.064,.294,0xfff4dd)
}
export function accentPole(b,p,d,winter){
 if(!winter)basket(b,p,d,3.2,0);
 for(let h of [2.77,3.437])b.metal.rod(at(p,d,h),at(p,d,h+.07),.127,dark,7)
}
// Work in bays of constant length, fitting the rise of each span independently.
// Fences stop at mapped entrances and routes through the square.
export function railing(b,p,l,dy,style='iron',winter=false,end=false){
 const S=b.solid,I=b.metal,park=style==='park',museum=style==='museum',silver=style==='silver-x';
 const cross=style==='x'||silver,d=park?green:silver?0xb7b9b6:dark;
 const bank=style==='bank'||style==='bank-end';
 const base=cross?.11:park?.268:museum?.596:.24;
 const H=cross?.94:park?1.584:museum?2.16:1.829;
 const a=-l*.5,t=l*.5;
 I.contact?.edge(at(p,a,-.16),at(p,t,dy-.16),cross?.044:.16,H+.2,'fence');
 if(!cross){
  ribbon(S,p,a,-.31,0,t,dy-.31,0,.311,base+.31,museum?0xa05642:park?0xe2dbce:bank?0x87979f:0x9c9587);
  ribbon(S,p,a,base-.077,0,t,base-.077+dy,0,.353,.081,winter?0xebf0f3:bank?0x9caab1:0x9c9485)
 }
 for(let x of end?[a,t]:[a]){
  let y=x===a?0:dy;
  if(cross||!park&&!museum){
   I.box(p,x,y-.217,0,.067,H+.248,.071,d);
   // Lenina 16: white globes on existing slim dark posts. The prior
   // gap flag duplicates a shared endpoint; draw the globe only once.
   if(bank&&(x===a||style==='bank-end'))ball(S,p,x,y+H+.194,0,.17,0xe5e9e9,6,true);
  }
  else{
   S.box(p,x,y-.19,0,.427,H+.433,.445,museum?0xebd2ae:white);
   S.box(p,x,y+H+.183,0,.596,.132,.57,winter?0xe7edf2:0xbab4ac);
   S.box(p,x,y+H+.292,0,.423,.102,.41,winter?0xecf3fa:white);
   S.box(p,x,y+H-.103,0,.479,.106,.461,0xe8dbc4)
  }
 }
 for(const h of cross?[base,H]:[base+.097,H-.312,H-.102])ribbon(I,p,a,h,0,t,h+dy,0,.056,.053,d);
 if(cross){
  for(let k of [1,-1])I.rod(at(p,a*k,base+(k===1?dy:0)),at(p,t*k,H+(k===1?0:dy)),.028,d,4);
  return
 }
 const n=Math.ceil(l/.189);
 for(let j=1;j<n;j++){
  const x=a+l*j/n,y=dy*j/n;
  band(I,p,x,base+y,0,.033,H-base,d);
  if(j%2===0)I.tri(at(p,x-.071,H+y-.01),at(p,x+.071,H+y-.01),at(p,x,H+y+.108),d,undefined,[-p.fx,0,-p.fz]);
  if(museum&&j%3===0)for(let k of [-1,1]){
   const z=-.027,X=x+k*.216;
   I.quad(at(p,x,H+y-.318,z),at(p,X,H+y-.571,z),at(p,X,H+y-.615,z),at(p,x,H+y-.362,z),d);
   I.quad(at(p,X,H+y-.571,z),at(p,x,H+y-.826,z),at(p,x,H+y-.872,z),at(p,X,H+y-.615,z),d)
  }
  if(park&&j%3===0)for(let k of [-1,1]){
   const A=at(p,x,H+y-.323),B=at(p,x+k*.235,H+y-.608),C=at(p,x,H+y-.917);
   I.rod(A,B,.017,d,3);I.rod(B,C,.017,d,3)
  }
 }
}
export function fence(world,b,index,start,finish,d,style,step=3.54,ignore=false){
 const n=Math.max(1,Math.round((finish-start)/step)),r=world.route;
 let gap=false;
 for(let j=0;j<n;j++){
  const s=start+(finish-start)*j/n,t=start+(finish-start)*(j+1)/n,u=(s+t)*.5;
  if(Math.floor(u/250)!==index)continue;
  const offset=s=>typeof d==='number'?d:d(s);
  const a=offset(s),c=offset(t),sign=Math.sign(a),w=width(u);
  if(!ignore&&exitNear(u,sign,Math.max(0,Math.abs(a)-Math.abs(sign>0?w.r:w.l)),(t-s)*.4)){
   gap=true;continue
  }
  const A=r.at(s,a),C=r.at(t,c);
  let y=world.paving(A.x,A.z)+.064,Y=world.paving(C.x,C.z)+.064;
  const p=axis((A.x+C.x)*.5,y,(A.z+C.z)*.5,Math.atan2(C.z-A.z,C.x-A.x));
  // The documented southern straight frontage begins after the existing
  // open 7 m entrance (m1219–1226); do not change that entrance or its
  // adjoining fence contacts to approximate the real double gate.
  const type=style==='bank-frontage'?(s>=1226-1e-6?(j===n-1?'bank-end':'bank'):'iron'):style;
  railing(b,p,Math.hypot(C.x-A.x,C.z-A.z),Y-y,type,world.winter,j===n-1||gap);
  gap=false
 }
}
export function streetGround(world,b,i,begin,end,inner,outer,material='sidewalk',side=0){
 const lo=Math.max(i*250,begin),hi=Math.min((i+1)*250,end);
 for(let s=lo;s<hi;s+=2){
  let t=Math.min(hi,s+2),a=world.route.at(s),c=world.route.at(t);
  if(side&&exitNear((s+t)/2,side,2.4,.33))continue;
  const grass=material==='turf',col=world.winter?0xe2e7ed:grass?0xa9d197:material==='road'?0xc5c8cb:0xd9d8d5;
  const bottom=grass?.143:material==='road'?.038:.116;
  quadRoad(b[material],a,c,inner,outer,inner,outer,bottom,bottom,col,[inner/4,s/4,outer/4,t/4])
 }
}
// The avenue fronts the lawn behind the long black fence. Keep the
// existing smaller trees, gate and white museum piers where they are.
// Two distinct small trees visible in the 2026 Lenina16 planting verge.
// The existing four mapped roots remain unchanged. The northern root is
// placed 0.44m inside the existing raised turf strip rather than at its edge.
function bankVergeTrees(world,b,index){
 const r=world.route;
 for(const [s,d,h,kind,turf] of [[1241.213,9.55,4.7,2,true],[1252.662,10.285,5.3,0,false]]){
  if(Math.floor(s/250)!==index){
   // Independent seed per root below; do not emit in the adjacent sector.
   continue;
  }
  const p=r.at(s,d),y=turf?r.at(s).y+.143:world.contactGround(p.x,p.z,r.past(p.x,p.z));
  birch(b,[p.x,y+.025,p.z],h,kind,rng(Math.round(s*1000)+61325715),true,world.winter)
 }
}
function campusTrees(world,b){
 const seed=rng(13921473);
 for(const [s,d,h,kind] of [
  [1396.193,15.731,12.41,2],[1403.517,18.427,14.22,0],
  [1411.649,14.817,11.947,1],[1417.753,19.877,14.442,2],
  [1437.342,22.681,12.47,1],[1448.396,14.322,11.81,0]
 ]){
  const p=world.route.at(s,d),y=world.contactGround(p.x,p.z,world.route.past(p.x,p.z));
  birch(b,[p.x,y-.154,p.z],h,kind,seed,true,world.winter)
 }
}
export function dressLenina(world,b,g,index){
 if(index===4||index===5)bankVergeTrees(world,b,index);
 if(index===5)campusTrees(world,b);
 if(index===6)gorkyBust(world,b,g);
 for(let args of [[1205,1275,15.2,'bank-frontage'],[1392,1473,12.41,'iron'],[1488,1516.39,-15.61,'museum'],[1521.06,1558.9,-15.61,'museum'],[1533,1595,12.76,'iron'],[1617,1667,-14.5,'iron']])fence(world,b,index,...args);
 for(let args of [[1151,1215,13.43,23],[1232,1295,13.54,23],[1482,1558,-15.63,-11.63],[1517.24,1520.33,-16.63,-11.47],[1517.56,1520.56,-26,-15.42],[1517.81,1520.92,-38.93,-25.99],[1559,1617,-15,-11.61],[1671.01,1719.54,8.002,13.16],[2262,2351,-30,-16.39],[2371,2445,-25,-16.3]])streetGround(world,b,index,...args);
 for(let args of [[1212,1247,7.82,9.78],[1392,1468,9.88,12.45],[1488,1517.21,-19.94,-15.61],[1521.08,1558,-17.94,-15.61],[1532,1598,11.754,14.7],[2102,2213,-17.6,-14.43]])streetGround(world,b,index,...args,'turf',Math.sign(args[2]));
 for(let args of [[1103,1138,7.042],[1154,1169,7.042],[1182,1209,7.042],[1467,1478,7.389],[1590,1621,7.446],[1748,1764,-13.993],[1913,1931,-13.1],[1958,1976,2.957]])fence(world,b,index,...args,args[0]===1467?'silver-x':'x',2.21);
}
