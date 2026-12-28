import {verandaTrim} from './city-heritage.js';
import {ShapeUtils,Vector2} from 'three';
import {fitRoof,supported} from './roof-plan.js';
import {axis,at} from './mesh.js';
import {band,frame,ribbon,steps,tint,sign,pin,half,ball} from './city-parts.js';
import {addressPlate,survey,drain,districts,footprint,roofHip,storey} from './city-parcels.js';
import {shop,pane,pediment,windowBay,ogee} from './city-windows.js';
import {fence,streetGround,railing} from './city-street.js';
import {rng,clamp,smooth} from './route.js';
import {bush} from './verge.js';
const ivory=0xf2e5c7,white=0xf4f3e5,blue=0x94b6b9,sage=0x789992;
const ash=0x68594d,red=0x873a32,roof=0x5d6060,pine=0x41645c;
const slate=0x716056,oak=0x8c5c39,coal=0x493024,larch=0x614032;
// wall, frames, roof, levels, plinth, sign, details
const timber={
 161547497:[0xb4513b,ivory,pine,1,.76,'',{mass:'brick',chapel:true}],
 125726875:[0x4d3025,0xa7bab2,roof,2,1.04,'ПАВА',{lace:true}],
 125726906:[0x724239,ivory,pine,2,.77,"HARAT'S PUB",{lace:true}],
 668607966:[0xe9998b,white,roof,2,.72,'NORTH STAR',{shutters:true,porch:true}],
 668607318:[0x8f6e5e,ivory,pine,1,.42,'',{shutters:true}],
 668608084:[larch,white,pine,1,.96,'',{shutters:true}],
 125726858:[0x775044,ivory,red,2,.58,''],
 125726909:[coal,ivory,roof,1,1.03,'ПАРТИЗАН',{lace:true}],
 125726922:[0x814935,ivory,roof,2,.91,'',{bay:true,lace:true}],
 129822167:[0x807064,0xb5c2b9,pine,1,.55,'',{shutters:true}],
 129822174:[0x889895,white,roof,1,.43,''],
 125726929:[0x795044,0xb5c2b9,slate,1,1.231,'RAFINAD',{porch:true}],
 129822166:[0x7d5037,0xdfd7bd,0x5e6c6d,1,.63,'',{lace:true}],
 448758009:[0x50342b,ivory,0x59494a,1,.97,'ANNET',{lace:true}],
 129822163:[larch,white,pine,1,.77,'',{shutters:true,lace:true}],
 125726928:[0x946241,white,0x5e5955,1,1.14,'',{lace:true}],
 125726867:[larch,ivory,roof,1,1.28,'ЛЕСНАЯ ЛАВКА',{shutters:true}],
 125726845:[0xb4703e,ivory,red,1,1.11,'МАЖОРЪ',{lace:true,porch:true}],
 125726889:[coal,white,roof,2,.64,'ВАЙНЯРД',{lace:true}],
 125726854:[0x503123,white,roof,2,.79,'',{lace:true,end:0xb16c3b}],
 232984001:[0xe9cd9f,white,pine,2,.82,'',{mass:'lime'}],
 232984003:[0xeac690,ivory,pine,2,.76,'',{mass:'lime'}],
 129831571:[0x8f6b58,ivory,0x687679,1,.49,''],
 668607493:[0x876257,white,roof,1,.43,''],
 642078974:[0x684b3e,0xbaceca,roof,1,.72,'',{shutters:true}],
 129831572:[0x876863,0xc3b89f,0x696159,1,.92,''],
 132194138:[0x705048,ivory,roof,1,.69,''],
 136955270:[0x96796a,0xd7d0bc,0x6a685f,1,.65,'',{shutters:true}],
 642072978:[ash,0xe5dcc4,red,1,.78,''],
 642072979:[0x856759,0xf2e5c9,0x535756,1,.62,''],
 670641960:[ash,0x98b1ad,0x73706c,1,.54,''],
 136955323:[0x74503a,0xc7d7ce,roof,1,.72,'',{shutters:true}],
 670641961:[0xac5040,ivory,red,2,.69,'',{mass:'brick'}],
 670641963:[0x675449,0x9ca5a0,roof,1,.471,''],
 670641964:[0x856857,ivory,roof,1,.98,''],
 670641965:[0x6d6255,0xafcdc7,0x69615b,1,.41,''],
 670641968:[0x88564a,0xc4ded1,red,1,.64,''],
 136955290:[0xc4a687,blue,roof,1,.459,''],
 136955318:[0xa95a44,ivory,red,2,.593,'АВТОБИЗНЕС',{mass:'brick'}],
 670641969:[0x715249,ivory,0x635b55,1,.58,''],
 670641970:[0xe1ccb6,white,red,2,.657,'',{mass:'lime'}]
};
export const timberIds=[...Object.keys(timber).map(Number),255528547];
function shingle(b,p,x,y,h,c){
 const S=b.solid;
 S.box(p,x,y,-.101,.454,h,.085,c);
 for(let sx of [-.21,.21])band(S,p,x+sx,y,-.151,.032,h,tint(c,.67));
 for(let sy of [.032,h*.498,h-.082])band(S,p,x,y+sy,-.151,.46,.05,tint(c,.73));
 for(let v of [.25,.75]){
  let a=y+h*v;
  S.quad(at(p,x-.151,a,-.157),at(p,x,a-.232,-.157),at(p,x+.151,a,-.157),at(p,x,a+.232,-.157),tint(c,.67))
 }
}
function ornate(b,p,x,y,w,h,style,variant,trim,f){
 const S=b.solid,q=w*.5+.032;
 pane(b,p,x,y,-.057,w,h,style,variant,.86);
 for(let k of [-1,1]){
  S.box(p,x+q*k,y-.068,-.088,.115,h+.208,.139,trim);
  if(f.shutters)shingle(b,p,x+(q+.298)*k,y,h,trim);
  if(f.lace){
   S.box(p,x+q*k,y+h-.037,-.13,.205,.251,.161,trim);
   S.rod(at(p,x+k*q,y-.31,-.126),at(p,x+k*q,y+.071,-.126),.018,trim,5,.099)
  }
 }
 S.box(p,x,y-.127,-.093,w+.313,.145,.301,trim);
 S.box(p,x,y+h,-.104,w+.34,.127,.218,trim);
 if(f.lace){
  pediment(b,p,x,y+h+.157,-.119,w+.541,.343,trim,tint(trim,.85));
  for(let k=-4;k<=4;k++){
   let d=x+k*w*.097;
   S.tri(at(p,d-.056,y-.117,-.136),at(p,d+.056,y-.117,-.136),at(p,d,y-.249+.057*(k%2),-.14),trim,undefined,[-p.fx,0,-p.fz])
  }
  S.rod(at(p,x,y+h+.261,-.116),at(p,x,y+h+.267,-.166),.082,tint(trim,.539),6)
 }
}
function lateral(b,o,e,c,H){
 const [wall,trim,eave,n,base,title,f={}]=c;
 const {p,l,front}=e,S=b.solid;
 const low=o.id===670641970?0x484441:f.mass==='brick'||o.s>2930?0x827268:0x9c5643;
 const end=f.end&&!front;
 storey(b,p,l,-.31,base+.345,'brick',low,.569);
 if(o.id===670641970){
  storey(b,p,l,base,3.54,'lime',0x635c58,.85);
  storey(b,p,l,base+3.54,H-base-3.54,'lime',tint(wall,1.132),.79)
 }else storey(b,p,l,base,H-base,f.mass||'log',tint(end?f.end:wall,1.132),.79);
 if(l<1.6)return;
 S.box(p,0,base-.068,-.027,l+.17,.115,.276,0x877363);
 S.box(p,0,H-.369,-.141,l+.203,.225,.414,tint(trim,.78));
 S.box(p,0,H-.172,-.192,l+.421,.183,.583,o.snow?0xf3f6f7:eave);
 if(o.s<2950||front){
  const pitch=f.mass?.45:.254;
  for(let k of [-1,1]){
   const x=k*(l*.5-.056);
   S.box(p,x,base-.06,-.031,.235,H-base-.084,.198,f.mass?trim:tint(wall,.85));
   if(!f.mass&&l>1.92&&front&&o.s<2946){
    for(let t=base+.12;t<H-.276;t+=pitch)S.rod(at(p,x,t,-.081),at(p,x,t,-.291),.116,tint(wall,1.37),7)
   }
  }
  if(l>5&&front)drain(b,p,-l*.5+.291,H,-.232,0x665c56)
 }
 if(l<2.32||end||!front&&e.alignment<-.53)return;
 const step=(H-base-.36)/n,N=Math.max(1,Math.floor((l+.06)/(f.shutters?2.317:2.564))),pitch=l/N;
 const door=e===o.main&&!f.chapel&&l>6.43&&(!f.bay||N>4)?N-1:-1;
 for(let j=0;j<N;j++){
  const x=(j+.5-N/2)*pitch;
  for(let k=0;k<n;k++){
   const h=base+step*k,variant=Math.floor(o.rnd()*9);
   if(k===0&&j===door){
    const y=base*.52;
    S.box(p,x,y-.07,-.086,1.53,2.52,.279,trim);
    S.box(p,x,y,-.169,1.345,2.381,.196,0x3e3029);
    pane(b,p,x,y+.842,-.281,.88,1.161,'chocolate',6,.454);
    for(let u of [-.546,.545])S.box(p,x+u,y+.089,-.274,.035,2.17,.04,0xa48b64);
    S.box(p,x+.546,y+.84,-.302,.069,.327,.134,0xccad6b);
    S.box(p,x,y+2.42,-.782,2.13,.124,1.791,eave);
    for(let u of [-.95,.95])b.metal.rod(at(p,x+u,y+1.6,-.19),at(p,x+u,y+2.411,-1.466),.051,0x493d34,6);
    steps(b,p,x,-.36,-1.945,1.925,1.376,y+.36,Math.ceil((y+.36)/.169),o.snow);
    S.box(p,x,-.441,-.28,1.956,y+.453,.581,0x998e7f);
    continue
   }
   if(f.mass){
    windowBay(b,p,x,h+.698,-.057,Math.min(pitch*.52,1.424),step*.61,f.chapel?'arch':'flat',variant,trim,front);
    continue
   }
   const w=Math.min(pitch*(f.shutters?.419:.53),1.42),hh=step*.553;
   const kind=f.lace?'izba':f.shutters?'siberian':'chocolate';
   if(front||o.s<2960)ornate(b,p,x,h+.62,w,hh,kind,variant,trim,f);
   else pane(b,p,x,h+.65,-.068,w,hh,kind,variant,.91)
  }
  if(front&&base>.81&&j!==door&&j%2)band(b.glass,p,x,.17,-.021,.676,.326,0x313539)
 }
}
// These two plans have projecting wings. A single rectangle clipped to the
// longest street edge leaves exposed roof decks and unsupported floating hips.
// The coordinates below are the rectangles of ways 125726889 and 125726854
// projected into the same local frame as the theatre across the street.
const sedovaRoofs={
 125726889:[[16.2,24.4,-37.9,-31.5,2.24],[21.4,24.4,-33.5,-27.7,1.31]],
 125726854:[[14.75,22.5,-13.5,-1.6,2.72],[18.1,24.6,-16.9,-10.65,2.15],[19.1,25.4,-6.5,-1.6,1.74]]
};
function foldedRoof(world,b,o,H,steel){
 const p={...world.route.at(2850),y:o.y},snow=o.snow;
 for(const [x0,x1,z0,z1,rise] of sedovaRoofs[o.id]){
  const x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0+.84,l=z1-z0+.84;
  // A closed soffit is visible from a low camera on Sedova.
  b.solid.box(p,x,H-.118,z,w,.16,l,snow?0xe5e7ee:0x585956);
  roofHip(b,p,x,H+.04,z,w,l,rise,steel,.8);
 }
}
function assemble(world,b,g,o,c){
 const [wall,trim,eave,n,base,title,f={}]=c;
 const {p,l}=o.main,S=b.solid,H=base+(f.chapel?4.682:f.mass?3.831:o.s>2960?3.009:3.532)*n+.37;
 const steel=o.snow?0xf0f2f6:eave;
 footprint(world,b,o,H,steel);
 for(let e of o.edges)lateral(b,o,e,c,H);
 let left=0,right=0,back=0;
 for(let a of o.outline){
  const u=(a.x-p.x)*p.rx+(a.y-p.z)*p.rz,v=(a.x-p.x)*p.fx+(a.y-p.z)*p.fz;
  left=Math.min(left,u);right=Math.max(right,u);back=Math.max(back,v)
 }
 left=Math.max(left,-l*.5-2.53);right=Math.min(right,l*.5+2.53);back=clamp(back,3,17);
 const center=(left+right)*.5;
 const w=right-left,rise=Math.min(w*.287,back*.354,3.396)*(.84+o.rnd()*.23);
 const fitted=!sedovaRoofs[o.id]&&!supported(o,p,center,back*.5,w+.94,back+.96);
 if(fitted){
  const apex=fitRoof(b,o,H,rise,steel);
  if(apex&&l>=5.6){
   const q=axis(apex[0],apex[1],apex[2],p.h);
   S.box(q,0,-.55,0,.737,1.21,.635,0xa37c5f);
   S.box(q,0,.66,0,.95,.157,.879,steel);
   b.metal.box(q,0,.817,0,.482,.321,.473,ash)
  }
 }
 else if(sedovaRoofs[o.id])foldedRoof(world,b,o,H,steel);
 else roofHip(b,p,center,H,back*.5,w+.94,back+.96,rise,steel,.876);
 if(!fitted&&l>=5.6&&!sedovaRoofs[o.id]){
  const q=frame(p,center-w*.203,H,back*.45);
  S.box(q,0,.183,0,.737,rise+.638,.635,0xa37c5f);
  S.box(q,0,rise+.749,0,.95,.157,.879,steel);
  b.metal.box(q,0,rise+.849,0,.482,.321,.473,ash)
 }
 if(title){
  const w=Math.min(l*.77,Math.max(3.47,title.length*.418)),top=base+(n>1?3.493:2.967);
  S.box(p,0,top-.428,-.402,w+.224,.769,.184,tint(trim,.89));
  sign(g,p,0,top-.043,-.512,w,.67,title,'#ffe8ba',o.id===125726906?'#254631':o.id===668607966?'#752f32':'#342921','700 91px Georgia',5);
 }
 if(l>5&&o.s<2949&&o.address)addressPlate(b,g,p,l*.5-.627,2.411,-.167,o.address);
 if(f.bay){
  // Sedova 12, the three-sided bay over the entrance.
  const x=.407,h=base+3.474;
  S.box(p,x,h,-.563,3.589,3.64,1.497,wall);
  S.box(p,x,h,-1.336,2.12,3.64,.706,wall);
  for(let k of [-1,0,1]){
   const q=frame(p,x+1.567*k,h,k?-1.379:-1.711,-k*.681);
   S.box(q,0,.047,.003,k?1.42:2.177,3.547,.167,wall);
   ornate(b,q,0,.664,k?.87:1.55,1.957,'izba',3,trim,{lace:true});
   S.box(q,0,-.061,-.018,k?1.538:2.25,.148,.346,trim)
  }
  roofHip(b,p,x,H,-.471,4.117,3.19,1.733,steel);
  for(let k of [-1,1])S.rod(at(p,x+1.48*k,2.848,-.037),at(p,x+1.48*k,h,-1.181),.152,wall,7)
 }
 if(f.chapel){
  S.box(p,0,H-.51,.271,6.42,1.103,.854,wall);
  pediment(b,p,0,H+.39,-.1,6.56,1.931,wall,ivory,true);
  for(let k of [-1,1])S.box(p,3.133*k,.238,-.172,.51,H+.39,.566,ivory);
  for(let k=-1;k<=1;k++){
   let x=k*1.391;
   S.box(p,x,H-.131,-.276,.216,1.039,.323,ivory)
  }
 }
}
function hill(world,b,g){
 const r=world.route,S=b.solid,M=b.metal,snow=world.winter,p=r.at(2545);
 const q=frame(p,-11.99,.081,-1.179,-1.047);
 // The stair axes follow the gate of the Holy Cross church. A lower
 // grassy ramp rises behind the iron rail, the last landing is level.
 const run=17.967,rise=4.83,red=0xb65945,trim=0xffedd7;
 for(let j=0;j<3;j++){
  const h=rise*j/3,z=j*run/3;
  steps(b,q,0,h-.12,z,4.646,4.5,rise/3,10,snow);
  S.box(q,0,-.36,z+5.23,4.71,h+rise/3+.263,1.552,snow?white:0xbdb9ad);
  S.contact?.stepTop(S);
  for(let x of [-2.167,2.167]){
   ribbon(S,q,x,h-.213,z,x,h+rise/3-.214,z+4.5,.326,.56,trim);
   ribbon(S,q,x,h+rise/3-.214,z+4.5,x,h+rise/3-.214,z+run/3,.326,.56,trim);
   M.rod(at(q,x,h+1.04,z),at(q,x,h+rise/3+1.04,z+4.5),.041,pine,6);
   M.rod(at(q,x,h+rise/3+1.04,z+4.5),at(q,x,h+rise/3+1.04,z+run/3),.041,pine,6);
   for(let v of [0,2.25,4.5])M.rod(at(q,x,h+v*rise/13.5,z+v),at(q,x,h+v*rise/13.5+1.059,z+v),.034,pine,5)
  }
 }
 for(let k of [-1,1]){
  const x=k*2.043;
  S.box(q,x,rise-.54,run,.861,4.491,.86,red);
  for(let h of [-.25,.065,3.11,3.423,3.753])S.box(q,x,rise+h,run,1.058,.151,1.03,trim);
  roofHip(b,q,x,rise+3.876,run,1.294,1.18,.814,snow?white:pine);
  ball(M,q,x,rise+4.883,run,.134,bronze);
  const a=frame(q,x,rise,run,-.124*k);
  for(let t=0;t<4;t++)railing(b,frame(a,k*(t+.5)*3.11,0,0),3.11,.037,'park',snow,true);
 }
 ogee(S,q,0,rise+3.276,run-.212,1.745,1.549,.341,red,20,true);
 ogee(S,q,0,rise+3.276,run-.265,1.71,1.508,.087,trim,20);
 M.box(q,0,rise+4.966,run,.081,1.225,.083,bronze);
 M.box(q,0,rise+5.749,run,.621,.074,.081,bronze)
}
const bronze=0x9a7138;
// OSM 262765120 (sett), 255528544 (steps), and the bar at node
// 6813465293. The curved route station is not a Cartesian paving grid.
const square=[
 [-17962.92,-14031.99],[-17958.62,-14034.70],[-17953.13,-14038.20],
 [-17934.77,-14027.22],[-17925.46,-14021.80],[-17933.34,-14016.68],
 [-17923.94,-14008.20],[-17922.75,-14006.92],[-17921.39,-14005.51],
 [-17912.26,-13995.55],[-17921.08,-13986.78],[-17921.06,-13986.13],
 [-17929.10,-13996.35],[-17933,-13994.27],[-17934.20,-13996.46],
 [-17935.28,-13998.38],[-17942.38,-14010.62],[-17945.92,-14008.71],[-17948.33,-14012.30]
];
const paved=ShapeUtils.triangulateShape(square.map(a=>new Vector2(...a)),[]);
function entranceSquare(world,b,g){
 const r=world.route,winter=world.winter;
 const floor=(x,z)=>{
  // Retain the bronze's own level plinth and the ring around it.
  const d=Math.hypot(x+17940.23,z+14017.97);
  return [x,world.paving(x,z)+.145-.344*(1-smooth(d,3.15,7.19)),z]
 };
 const uv=([x,y,z])=>[(x*.824+z*.566)/3.55,(z*.824-x*.566)/3.55];
 const mid=(a,c)=>[(a[0]+c[0])*.5,(a[1]+c[1])*.5];
 const slab=(a,c,d,depth)=>{
  if(depth>0){
   const h=mid(a,c),k=mid(c,d),l=mid(d,a);
   slab(a,h,l,depth-1);slab(h,c,k,depth-1);slab(l,k,d,depth-1);slab(h,k,l,depth-1);
   return
  }
  const A=floor(...a),C=floor(...c),D=floor(...d);
  b.sidewalk.tri(A,D,C,winter?0xf4f0eb:0xd0b69e,[...uv(A),...uv(D),...uv(C)])
 };
 for(const [a,c,d] of paved)slab(square[a],square[c],square[d],3);
 // Three low risers towards 3 Iyulya. Interpolate the surveyed plan,
 // deriving only their rise from the game's existing terrain.
 const x=-17934.2,z=-13996.46,u=-17945.02,v=-13988.64;
 const h=world.paving(x,z)+.102,y=world.paving(u,v)+.115;
 const n=Math.ceil((h-y)/.158),len=Math.hypot(x-u,z-v);
 const a=axis(u,y,v,Math.atan2(x-u,v-z));
 if(n>0){
  steps(b,a,0,-.012,0,3.12,len,h-y+.012,n,winter);
  for(const m of [-1,1])for(let i=0;i<=n;i++){
   const y=i*(h-a.y)/n;
   b.solid.box(a,m*1.47,y-.326,i*len/n,.196,.983,.207,0x423e38);
   b.metal.box(a,m*1.47,y+.527,i*len/n,.206,.058,.216,0xd9c09e)
  }
 }
 // The terrace and its access were interrupted by procedural lawn.
 const plot=[255528547,2543,45,'1/9',[-17918.31,-13980,-17926.06,-13991.64,-17938.25,-13983.52,-17930.49,-13971.87]];
 const o=survey(world,plot);
 o.main=o.edges[1];o.main.front=true;
 const {p,l}=o.main;
 assemble(world,b,g,o,[0x6d402b,0xf2ebd8,pine,2,.86,'',{lace:true}]);
 // Painted wood fascia and a veranda beneath the hipped roof.
 const S=b.solid,I=b.metal;
 S.box(p,0,4.16,-.86,l+.12,.228,1.86,pine);
 S.box(p,0,4.38,-.94,l+.206,.076,1.82,winter?0xefeee7:0x476960);
 for(let j=0;j<=6;j++){
  const x=(l-.45)*(j/6-.5);
  S.box(p,x,4.42,-1.651,.085,3.01,.103,ivory);
  S.box(p,x,4.31,-1.65,.152,1.02,.159,ivory);
  if(j===6)continue;
  for(let k=1;k<11;k++){
   const t=x+(l-.45)*k/60;
   I.box(p,t,4.49,-1.67,.043,.613,.045,ivory);
   I.box(p,t,4.727,-1.67,.106,.155,.111,ivory)
  }
 }
 for(const h of [4.433,5.123,7.11])S.box(p,0,h,-1.666,l,.092,.121,ivory);
 S.box(p,0,7.264,-.809,l+.41,.183,2.22,winter?0xe1e1dc:pine);
 for(const m of [-1,1]){
  S.box(p,m*4.63,-.52,-1.429,.246,4.73,.254,0x684633);
  S.box(p,m*4.63,3.81,-1.429,.38,.371,.399,ivory)
 }
 verandaTrim(world,b,p,l);
 S.box(p,0,3.11,-1.924,4.36,1.247,.22,0x2d664f);
 sign(g,p,0,3.769,-2.068,3.94,.816,'КРУЖАЛЬ','#a42e28','#f6edd7','bold 93px Georgia',4);
}
function plaza(world,b){
 const r=world.route,k=r.meta.landmarks.find(v=>v[0]==='babr');
 const p=axis(k[1],r.at(k[5]).y,k[2],-k[3]*Math.PI/180);
 const S=b.solid,snow=world.winter,rnd=rng(8783);
 // The old hollow cylinders registered as one pole across all four
 // entrances. Carry the paving from the plinth to the surrounding walks.
 S.contact?.box(p.x,p.y-.216,p.z,p.h,4.604,1.917,.736,'babr-base');
 const centre=at(p,0,.093),outer=6.799,inner=4.783;
 const atRadius=(i,d)=>{
  const t=i*Math.PI/18,x=d*Math.sin(t),z=d*Math.cos(t);
  const a=at(p,x,0,z);
  const finish=world.paving(a[0],a[2])+.116;
  a[1]=centre[1]+(finish-centre[1])*smooth(d,1.8,outer);
  return a
 };
 const rim=[],pad=[];
 for(let i=0;i<36;i++){rim.push(atRadius(i,outer));pad.push(atRadius(i,inner))}
 const tile=b.sidewalk,uv=([x,y,z])=>[(x-p.x)/3.9,(z-p.z)/3.9];
 const floor=(a,c,d,col)=>tile.tri(a,c,d,col,[...uv(a),...uv(c),...uv(d)]);
 for(let i=0;i<36;i++){
  const n=(i+1)%36,band=snow?0xe3e6ee:0xc2b7ab;
  floor(centre,pad[n],pad[i],snow?0xf0f2f6:0xdedcda);
  floor(pad[i],pad[n],rim[n],band);
  floor(pad[i],rim[n],rim[i],band)
 }
 for(let j=0;j<36;j++){
  let t=j*Math.PI/18,z=5.56*Math.cos(t),x=5.56*Math.sin(t);
  if(j%9===0||j%9===1||j%9===8)continue;
  const h=pad[j][1]+(rim[j][1]-pad[j][1])*(5.56-inner)/(outer-inner);
  const v=frame(p,x,h-p.y,z,-t);
  S.contact?.box(v.x,h-.41,v.z,v.h,1.011,1.29,.823,'babr-planter');
  S.box(v,0,-.41,0,1.011,.743,1.29,0x89756a);
  S.box(v,0,.321,0,.979,.092,1.189,snow?0xf4f7fb:0x556b33);
  if(!snow)bush(b,at(v,0,.36,.25),.57,j%5,rng(718+j),true);
  for(let n=0;!snow&&n<16;n++){
   const a=(rnd()-.5)*.98,c=(rnd()-.5)*1.088;
   S.rod(at(v,a,.299,c),at(v,a,.56+rnd()*.124,c),.066,n%3?0xb73448:0xefd8cb,4,.119)
  }
 }
}
export function sedova(world,b,g,index){
 districts(world,b,g,index,timber,assemble);
 if(index===10){hill(world,b,g);entranceSquare(world,b,g);plaza(world,b)}
 for(const a of [[2494,2537,-12.587],[2550,2588,-12.64],[2604,2636,-12.163],[2648,2664,-12.37]])fence(world,b,index,...a,'iron',3.13);
 for(let args of [[2540,2553,-13.1,-11.706],[2562,2599,11.19,14.01],[2633,2686,10.81,14.26],[2698,2739,11.27,14.46],[2750,2795,11.371,15.459],[2809,2847,11.79,16.56]])streetGround(world,b,index,...args,'sidewalk',Math.sign(args[2]))
}
