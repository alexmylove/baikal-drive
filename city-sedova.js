import {ShapeUtils,Vector2,Float32BufferAttribute,FrontSide} from 'three';
import {fitRoof,supported} from './roof-plan.js';
import {axis,at,normal,boardTexture,roadSign} from './mesh.js';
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
   // Leave the left upper bay clear for the actual veranda door.
   if(o.id===255528547&&e===o.main&&k===1&&j===0)continue;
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
// Sedova 26 (Gotlibov house), OSM 125726854. ARM-10's executed restoration
// elevations: main eave 7.800/ridge 9.910, adjoining lean-to roofs
// 6.700->5.920 and 6.580->5.850. Stable visible features; the Dec 2026
// entrance repair is not reconstructed. Use existing footprint as collider.
function gotlibov(world,b,g,o){
 const S=b.solid,q={...world.route.at(2850),y:o.y};
 const stone=0x9c7561,wall=0x865b41,brick=0xb06d49,trim=0xf2eee3,shutter=0xcf9d95;
 const steel=o.snow?0xf0f2f6:0x5d686b,base=.79,H=7.8;
 const window=(p,x,y,detail=true,w=1.02,h=1.71)=>{
  band(S,p,x,y-.12,-.028,w+.36,h+.245,trim);
  if(detail){
   for(const k of [-1,1]){
    const v=x+k*(w*.5+.304);
    band(S,p,v,y-.04,-.044,.445,h+.10,shutter);
    for(const t of [.09,.55])band(S,p,v,y+h*t,-.061,.30,h*.32,0xe3c1b6)
   }
   pediment(b,p,x,y+h+.13,-.056,w+1.07,.38,shutter,trim);
   band(S,p,x,y-.17,-.062,w+.96,.142,trim)
  }
  band(b.glass,p,x,y,-.066,w,h,0x3e4749);
  band(S,p,x,y,-.084,.055,h,trim);
  for(const t of [1/3,2/3])band(S,p,x,y+h*t,-.084,w,.055,trim)
 };
 const fascia=(p,l,h,detail)=>{
  band(S,p,0,h-.31,-.033,l,.26,trim);
  band(S,p,0,h-.045,-.062,l,.085,trim);
  if(detail)for(let x=-l*.5+.14;x<l*.5-.08;x+=.31){
   S.tri(at(p,x-.095,h-.28,-.056),at(p,x+.095,h-.28,-.056),at(p,x,h-.43,-.056),trim,undefined,[-p.fx,0,-p.fz])
  }
 };
 const face=(p,l,h0,h1,kind,useDetail=false,windowCount=0)=>{
  band(b.concrete,p,0,-6,0,l,6.03,0x948e87,[0,0,l/2.5,2.4],.72);
  storey(b,p,l,-.31,base+.345,'brick',stone,.72);
  const h=Math.min(h0,h1),color=kind==='brick'?brick:wall;
  storey(b,p,l,base,h-base,kind,color,.93);
  if(h0!==h1){
   const a=at(p,-l/2,h,0),v=at(p,l/2,h,0),top=at(p,h0>h1?-l/2:l/2,Math.max(h0,h1),0);
   S.tri(a,v,top,color,undefined,[-p.fx,0,-p.fz]);
  }else fascia(p,l,h,useDetail);
  for(let j=0;j<windowCount;j++){
   const x=(j+.5-windowCount/2)*l/windowCount;
   window(p,x,1.13,useDetail);
   window(p,x,h>7?4.51:3.61,useDetail,1.02,h>7?1.87:1.41)
  }
  if(useDetail)band(S,p,0,3.98,-.035,l,.096,trim);
 };
 const e=o.edges;
 face(e[9].p,e[9].l,H,H,'log',true,5);
 face(e[0].p,e[0].l,H,H,'log',false,0);
 face(e[5].p,e[5].l,H,H,'log',false,0);
 // Outer side spans a main wall and its lower wooden gallery.
 const w=e[8].l-2.91;
 face(frame(e[8].p,(e[8].l-w)*.5),w,H,H,'log',true,2);
 face(frame(e[8].p,-w*.5),2.91,5.85,6.58,'log',false,0);
 face(e[6].p,e[6].l,6.58,5.85,'log',false,0);
 face(e[7].p,e[7].l,5.85,5.85,'log',false,0);
 // Low sash rows in the brick wing. The entry and steps are not guessed.
 face(e[1].p,e[1].l,6.7,5.92,'brick',false,0);
 face(e[2].p,e[2].l,5.92,5.92,'brick',false,0);
 face(e[3].p,e[3].l,5.92,6.7,'brick',false,0);
 face(e[4].p,e[4].l,6.7,6.7,'brick',false,0);
 window(e[1].p,.08,3.6,false,1.,1.32);
 // Side gallery seen in the restoration photograph: simple repeated glazing.
 for(let i=0;i<3;i++)window(e[7].p,(i-1)*1.48,3.65,false,.83,1.46);
 // Cover the true main rectangle, with two distinct lower, supported sheds.
 S.box(q,18.64,H-.13,-7.53,8.52,.13,12.67,steel);
 roofHip(b,q,18.64,H,-7.53,8.52,12.67,2.11,steel);
 const shed=(x0,x1,z0,z1,a,b,c,d)=>{
  const A=at(q,x0,a,z0),B=at(q,x1,b,z0),C=at(q,x1,c,z1),D=at(q,x0,d,z1);
  S.quad(A,B,C,D,steel);
  const lower=([x,y,z])=>[x,y-.11,z];
  for(const [u,v] of [[A,B],[B,C],[C,D],[D,A]])S.quad(v,u,lower(u),lower(v),steel);
  // Weatherproof underside closes the sloping return above its supported walls.
  S.quad(lower(D),lower(C),lower(B),lower(A),steel)
 };
 shed(17.91,24.78,-17.16,-13.4,5.87,5.87,6.72,6.72);
 shed(22.40,25.57,-6.66,-1.35,6.60,5.80,5.80,6.60);
 for(const x of [17.12,20.18]){
  S.box(q,x,8.62,-6.0,.62,1.91,.73,0x966347);
  S.box(q,x,10.48,-6.0,.74,.12,.87,steel)
 }
}
// The neighbouring 125726889 has two folded hips. Keep its existing plan.
const sedovaRoofs={
 125726889:[[16.2,24.4,-37.9,-31.5,2.24],[21.4,24.4,-33.5,-27.7,1.31]]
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
// Sedova 2/1, exact 125726875 short end towards the Babr crossing.
// The owner's facade and January 2026 street photograph show three upper
// windows, a glazed low entrance on brick plinth, and stairs on the left.
// Retain the surveyed body and original roof. No logo/photo copied.
function pavaEnd(world,b,o,e,H){
 const p=e.p,l=e.l,S=b.solid,M=b.metal,snow=o.snow;
 const oak=0x493227,cream=0xe1dfcc,shutter=0xb6bbb2,steel=0x484749;
 const base=1.04,brick=0x9b5140,pale=0xb4b6a2;
 storey(b,p,l,-.31,base+.345,'brick',0x9c5643,.569);
 storey(b,p,l,base,H-base,'log',tint(0x4d3025,1.132),.79);
 S.box(p,0,base-.068,-.027,l+.17,.115,.276,0x877363);
 S.box(p,0,H-.369,-.141,l+.203,.225,.414,tint(cream,.78));
 S.box(p,0,H-.172,-.192,l+.421,.183,.583,snow?0xf3f6f7:0x5d6060);
 for(const side of [-1,1])S.box(p,side*(l*.5-.056),base-.06,-.031,.235,H-base-.084,.198,cream);
 const win=(x,y,w,h)=>{
   band(b.glass,p,x,y,-.066,w,h,0x637b86,undefined,.62);
   const v=w*.5+.056;
   for(const k of [-1,1]){
     S.box(p,x+k*v,y-.06,-.083,.112,h+.12,.153,cream);
     const z=x+k*(v+.242);
     S.box(p,z,y-.028,-.091,.372,h+.09,.052,shutter);
     band(S,p,z,y+.096,-.128,.261,h*.38,tint(shutter,.86));
     band(S,p,z,y+h*.54,-.128,.261,h*.39,tint(shutter,.86))
   }
   for(const h0 of [0,h*.53,h])S.box(p,x,y+h0-.022,-.107,w,.062,.105,cream);
   band(S,p,x,y+.015,-.122,.048,h-.021,cream);
   S.box(p,x,y-.114,-.106,w+.245,.109,.217,cream);
   // Broad curved cap, rather than a stereotypical triangular pediment.
   for(let j=0;j<10;j++){
     const a=-1+2*j/10,t=-1+2*(j+1)/10,r=w*.5+.205;
     const h0=k=>y+h+.143+.239*(1-k*k);
     S.quad(at(p,x+r*a,y+h,-.104),at(p,x+r*t,y+h,-.104),at(p,x+r*t,h0(t),-.104),at(p,x+r*a,h0(a),-.104),cream);
     M.rod(at(p,x+r*a,h0(a),-.145),at(p,x+r*t,h0(t),-.145),.027,cream,3)
   }
 };
 for(const x of [-2.03,0,2.03])win(x,4.78,1.054,1.83);
 win(-2.41,1.43,.95,1.76);win(2.42,1.43,.95,1.76);
 // Existing OSM polygon excludes the small entrance projection. Only the
 // enclosed brick/glazed bay has a matching outside contact; the staircase
 // and landing retain actual tread surfaces with an open approach.
 const cx=.57,w=2.40,depth=1.15,z=-depth/2,land=1.04;
 const [gx,,gz]=at(p,cx,0,z),baseY=Math.min(-.21,world.contactGround(gx,gz,world.route.past(gx,gz))-p.y);
 S.box(p,cx,baseY,z,w,land-baseY,depth,brick);
 S.box(p,cx,land-.075,z,w+.055,.125,depth+.07,pale);
 S.contact?.box(gx,p.y+baseY,gz,p.h,w,depth,3.54-baseY,'pava-entry');
 const glass=0x4e6067;
 band(b.glass,p,cx,land+.05,-depth-.014,w-.083,2.31,glass,undefined,.7);
 for(const k of [-1,0,1])S.box(p,cx+k*(w*.5-.055),land+.043,-depth-.033,.077,2.36,.097,0x604633);
 for(const side of [-1,1]){
   const q=frame(p,cx+side*w*.5,0,z,-side*half);
   band(b.glass,q,0,land+.05,-.012,depth-.08,2.31,glass,undefined,.71);
   for(const k of [-1,1])S.box(q,k*(depth*.5-.05),land+.043,-.034,.073,2.36,.08,0x604633);
 }
 S.box(p,cx,3.44,z-.065,w+.31,.211,depth+.41,pale);
 S.box(p,cx,3.651,z-.074,w+.38,.083,depth+.49,snow?0xeaf0f3:0x646c62);
 // Real left-hand stairs. Lower end follows the game ground and upper
 // landing meets the glazed entrance; no road-level/route edits.
 const sx=-1.52,sw=1.16,from=-3.03,end=-.89;
 const [ax,,az]=at(p,sx,0,from),bottom=Math.min(world.paving(ax,az)+.105,world.contactGround(ax,az,world.route.past(ax,az))+.018)-p.y;
 const n=Math.max(5,Math.ceil((land-bottom)/.18)),run=end-from;
 steps(b,p,sx,bottom,from,sw,run,land-bottom,n,snow);
 const start=S.idx.length;
 S.box(p,sx,bottom-.15,(end-.14)*.5,sw,land-bottom+.15,-.14-end,snow?0xe4e9ec:0xa69a87);
 S.contact?.stepTop(S,start);
 for(const k of [-1,1]){
   const x=sx+k*(sw*.5-.035),col=steel;
   for(let j=0;j<=4;j++){
     const f=j/4,v=from+run*f,y=bottom+(land-bottom)*f;
     M.rod(at(p,x,y,v),at(p,x,y+.91,v),.028,col,4)
   }
   M.rod(at(p,x,bottom+.91,from),at(p,x,land+.91,end),.036,col,5);
   M.rod(at(p,x,land+.91,end),at(p,x,land+.91,-.14),.036,col,5);
   M.contact?.edge(at(p,x,bottom,from),at(p,x,land,end),.036,.91,'pava-stair-rail');
   M.contact?.edge(at(p,x,land,end),at(p,x,land,-.14),.036,.91,'pava-landing-rail')
 }
 // Preserve the original per-building seeded roof variation.
 for(let i=0;i<4;i++)o.rnd()
}
// Sedova 12. A recessed attic over the two log storeys, on the street
// pitch only. The six openings follow the existing bay rhythm. The cuts,
// setbacks and heights are estimates in the surveyed main-wall frame.
function marussiaAttic(b,p,H,steel){
 const S=b.solid,wall=0xdec599,frame=0xf2e5c7,reveal=0x8c7155,cap=0x554739;
 const v=.337,half=6.18,ledge=H+2.32,peak=H+3.18;
 const pt=(x,y,d)=>at(p,x,y,d);
 // Side cheeks follow the roof back into the existing fitted slopes.
 // All returns meet the roof inside its first notch at depth 6.14.
 band(S,p,0,H+.14,v,2*half,2.18,wall);
 const a=pt(-half,ledge,v),c=pt(half,ledge,v);
 const left=pt(-half,H+.14,5.51),right=pt(half,H+.14,5.51);
 const m=pt(-2.46,peak,3.54),n=pt(2.46,peak,3.54);
 const tri=(x,y,z,paint)=>S.tri(x,y,z,paint,undefined,normal(x,y,z));
 tri(pt(-half,H+.14,v),a,left,tint(wall,.89));
 tri(pt(half,H+.14,v),right,c,tint(wall,.89));
 S.quad(a,c,n,m,steel);
 S.quad(right,left,m,n,steel);
 tri(left,a,m,tint(steel,.91));
 tri(c,right,n,tint(steel,.91));
 // Shallow folded eave with a shadow line and a return over each cheek.
 const e=pt(-half-.14,ledge-.084,.059),f=pt(half+.14,ledge-.084,.059);
 S.quad(e,f,c,a,steel);
 S.box(p,0,ledge-.199,.109,2*half+.28,.115,.104,cap);
 S.box(p,0,ledge-.246,.195,2*half+.11,.059,.245,frame);
 S.box(p,0,H+.478,.246,2*half+.07,.103,.207,reveal);
 for(let i=0;i<6;i++){
  const x=(i-2.5)*1.956,y=H+.775,w=1.156,h=1.177;
  band(S,p,x,y-.078,.309,w+.205,h+.163,reveal);
  band(b.glass,p,x,y,.285,w,h,i%2?0x536874:0x455b67,undefined,.79);
  for(const k of [-1,1])band(S,p,x+k*(w+.068)*.5,y-.027,.255,.074,h+.063,frame);
  band(S,p,x,y,.258,.053,h,frame);
  band(S,p,x,y+h*.732,.256,w,.048,frame);
  S.box(p,x,y-.082,.222,w+.31,.091,.205,frame);
  S.box(p,x,y+h,.245,w+.234,.085,.156,frame);
 }
}

function assemble(world,b,g,o,c){
 if(o.id===125726854)return gotlibov(world,b,g,o);
 const [wall,trim,eave,n,base,title,f={}]=c;
 const {p,l}=o.main,S=b.solid,H=base+(f.chapel?4.682:f.mass?3.831:o.s>2960?3.009:3.532)*n+.37;
 const steel=o.snow?0xf0f2f6:eave;
 footprint(world,b,o,H,steel);
 for(let e of o.edges)if(o.id===125726875&&e.j===2)pavaEnd(world,b,o,e,H);else lateral(b,o,e,c,H);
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
  if(o.id===125726922)marussiaAttic(b,p,H,steel);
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
// Navigation board at 52.276109 N, 104.286322 E (OSM 5178411774).
// Approach 1529023673 gives the board's facing and the line of the plaza.
// One atlas for this and the lettering at the veranda, in the same sector.
function quarterGuide(world,b,g,porch){
 const S=b.solid,winter=world.winter,steel=0x727e7f,ink=0x252629;
 const point=(x,z,h)=>axis(x,world.paving(x,z)+.14,z,h);
 const post=point(-17959.63,-14032.15,Math.atan2(14.41,-17.87));
 S.contact?.box(post.x,post.y-.17,post.z,post.h,1.041,.585,2.528,'quarter-map');
 S.box(post,0,-.165,0,1.041,.299,.585,0xaca89f);
 S.box(post,0,.129,0,1.036,.034,.58,winter?0xf1f4f4:0xd3cfc4);
 S.box(post,0,.161,0,.924,2.199,.06,steel);
 for(const side of [-1,1]){
  band(S,post,side*.443,.163,-.036,.037,2.191,0xd1d5cf);
  S.box(post,side*.438,.164,0,.042,.059,.37,0x7a8182)
 }
 const W=752,cut=484;
 const map=boardTexture(W,128,c=>{
  c.textAlign='center';c.textBaseline='middle';c.font='bold 97px Arial';
  c.letterSpacing='3px';
  c.fillStyle='#233b36';c.fillText('КРУЖАЛЬ',241,70,462);
  c.fillStyle='#fffdf0';c.fillText('КРУЖАЛЬ',239,66,462);
  c.translate(W,0);c.rotate(Math.PI/2);
  c.letterSpacing='0px';
  const fill=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  const label=(s,y,size,col='#fff')=>{c.fillStyle=col;c.font='bold '+size+'px Arial';c.fillText(s,64,y,114)};
  const line=(pairs,color,w)=>{
   c.strokeStyle=color;c.lineWidth=w;c.beginPath();
   for(let [x,y] of pairs)c.lineTo(x,y);
   c.stroke()
  };
  fill(0,0,128,268,'#a9b1ac');fill(3,8,122,45,'#253539');
  label('ИРКУТСК',21,14);label('130-Й КВАРТАЛ',39,10,'#f6d39f');
  fill(3,53,122,111,'#efeadd');
  // Original schematic in local metres, north up. Only mapped streets
  // and paths are used for the geometry of the diagram.
  c.save();c.beginPath();c.rect(3,53,122,111);c.clip();
  const xy=(x,z)=>[55+(x+17940.23)*.69,96+(z+14017.97)*.69];
  const road=[];
  for(let s=2410;s<2685;s+=4){const {x,z}=world.route.at(s);road.push(xy(x,z))}
  line(road,'#9b9688',6);line(road,'#fffefa',4);
  for(const way of [
    [[-17960.13,-14036.62],[-17958.62,-14034.7],[-17944.21,-14016.83],[-17930.67,-13999.01],[-17921.08,-13986.78],[-17919.56,-13984.84],[-17906.52,-13968.19],[-17894.26,-13952.55],[-17891.66,-13949.23],[-17880.03,-13934.39]],
    [[-17932.5,-14029.71],[-17934.77,-14027.22],[-17944.21,-14016.83],[-17948.33,-14012.3],[-17954.99,-14004.98]],
    [[-17896.99,-14005.54],[-17919.56,-13984.84]]
  ])line(way.map(a=>xy(...a)),'#b08351',2);
  const dot=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
  dot(...xy(post.x,post.z),4,'#b94639');dot(55,96,3,'#314045');
  c.fillStyle='#263430';c.font='bold 10px Arial';c.fillText('Бабр',68,108);c.restore();
  fill(3,164,122,19,'#2b4243');label('ул. 3 Июля',174,10);
  // Independent route motif, with no copied logos or map tiles.
  c.lineJoin='round';
  for(const [pts,col] of [
   [[[2,195],[40,195],[40,232],[78,232]],'#298879'],
   [[[23,266],[23,219],[100,219],[100,186]],'#c7785e'],
   [[[57,198],[57,249],[126,249]],'#4c79a6'],
   [[[125,205],[80,205],[80,266]],'#e2bc6d']
  ])line(pts,col,9)
 });
 const m=roadSign(g,post,0,0,0,1,1,map),pos=[],uv=[],norm=[],indices=[];
 m.rotation.y=0;m.material.side=FrontSide;m.name='130-й квартал · вход';
 function panel(p,x,y,z,w,h,corners){
  const start=pos.length/3;let i=0;
  for(const v of [1,-1])for(const u of [-1,1]){
   const [X,Y,Z]=at(p,x+u*w*.5,y+v*h*.5,z);
   pos.push(X-post.x,Y-post.y,Z-post.z);
   norm.push(-p.fx,0,-p.fz);uv.push(...corners[i++])
  }
  indices.push(start,start+2,start+1,start+2,start+3,start+1)
 }
 const a=(cut-5)/W,t=cut/W;
 panel(porch,-5.785,7.342,-3.488,2.973,.698,[[0,1],[a,1],[0,0],[a,0]]);
 panel(post,0,1.296,-.047,.847,1.979,[[1,1],[1,0],[t,1],[t,0]]);
 for(const [key,data,n] of [['position',pos,3],['normal',norm,3],['uv',uv,2]])
  m.geometry.setAttribute(key,new Float32BufferAttribute(data,n));
 m.geometry.setIndex(indices);m.geometry.computeBoundingSphere();
 // Three slatted seats on the west margin. Spacing interpolated from
 // the July 2026 public view, keeping the centreline and stairs open.
 const dx=14.59/24.506,dz=19.69/24.506;
 for(let j=0;j<5;j++){
  const along=5.88+j*2.142;
  const p=point(-17962.92+along*dx+.564*dz,-14031.99+along*dz-.564*dx,Math.atan2(-dz,-dx));
  const bin=j%2;
  S.contact?.box(p.x,p.y-.139,p.z,p.h,bin?.419:1.747,bin?.394:.673,1.104,bin?'quarter-bin':'quarter-seat');
  if(bin){
   S.box(p,0,-.133,0,.419,.648,.394,ink);
   S.box(p,0,.514,0,.419,.36,.394,ink);
   for(let i=0;i<9;i++)band(S,p,0,.065+i*.081,-.211,.362,.058,0x96694a);
   S.box(p,0,.873,0,.436,.037,.417,winter?0xe2e3e5:steel);
   continue
  }
  const oak=winter?0x96745c:0xa87651;
  for(const k of [-1,1]){
   const x=.641*k;
   for(const side of [-1,1]){
    const a=[x,-.101,side*.047],v=[x,.429,side*.226];
    S.rod(at(p,...a),at(p,...v),.069,ink,4,.054)
   }
   S.rod(at(p,x,.398,.153),at(p,x,.943,.296),.037,ink,4)
  }
  S.box(p,0,.348,-.015,1.732,.089,.559,0x493a31);
  for(let i=0;i<5;i++){
   const z=-.275+i*.111;
   S.quad(at(p,-.875,.444,z),at(p,.875,.444,z),at(p,.875,.444,z+.099),at(p,-.875,.444,z+.099),winter?0xe7eced:oak)
  }
  for(let j=0;j<6;j++){
   const y=.455+j*.084,z=.124+j*.024;
   S.quad(at(p,-.875,y,z),at(p,.875,y,z),at(p,.875,y+.071,z+.022),at(p,-.875,y+.071,z+.022),j===5&&winter?0xe8edf2:oak)
  }
 }
}
// 3 Iyulya 1/9, front seen from Babr in the July 2026 street report.
// The left bay is the porch. Dark log courses and tall glazed windows
// continue to the right above a pale perforated apron.
function kruzhalFront(world,b,p,l){
 const S=b.solid,cream=0xefe9d8,wood=0x513728,shadow=0x2b221d;
 const step=(l-.45)/6;
 const face=(x,y,d,w,h,c)=>band(S,p,x,y,-d,w,h,c);
 const tri=(x,y,d,w,h,c)=>{
  const left=at(p,x-w/2,y,-d),right=at(p,x+w/2,y,-d);
  S.tri(h<0?right:left,h<0?left:right,at(p,x,y+h,-d),c,undefined,[-p.fx,0,-p.fz])
 };
 // Keep the porch open between its existing posts and the lettering.
 for(let i=1;i<=5;i++){
  const x=(i-2.5)*step;
  for(let k=0;k<11;k++){
   const h=4.425+k*.251;
   face(x,h,1.698,step,.251,k%2?wood:0x493229);
   face(x,h,1.712,step,.026,shadow)
  }
  face(x,4.924,1.722,1.538,1.826,shadow);
  face(x,4.997,1.75,1.318,1.656,0x956644);
  for(const s of [-1,1]){
   face(x+s*.311,5.047,1.769,.567,1.491,i%2?0x324343:0x463c32);
   face(x+s*.311,6.312,1.782,.565,.222,0x666456);
   face(x+s*.79,4.955,1.827,.141,1.807,cream);
   face(x+s*.71,5.002,1.841,.039,1.734,0xcbbb9d)
  }
  face(x,6.239,1.82,1.354,.059,0xb1845a);
  face(x,6.601,1.833,1.691,.158,cream);
  face(x,6.746,1.845,1.917,.081,0xd1c1a8);
  tri(x,6.825,1.842,.864,.177,cream);
  for(const s of [-1,1])tri(x+s*.516,6.825,1.842,.445,.113,cream);
  face(x,4.929,1.848,1.814,.086,cream);
  face(x,4.551,1.785,step,.352,shadow);
  for(let j=0;j<9;j++){
   const a=x+(j-4)*step/9;
   tri(a,4.894,1.822,step/9,-.277,cream);
   if(!world.mobile)tri(a+step/18,4.553,1.823,.161,.194,cream)
  }
 }
 // Close the two exposed returns at the porch and the far corner.
 for(const s of [-1,1]){
  const x=s>0?step*3:-step*2;
  const side=frame(p,x,0,-.849,-s*half);
  for(let k=0;k<11;k++)band(S,side,0,4.425+k*.251,0,1.698,.251,k%2?wood:0x493229);
  face(s*(l/2-.121),4.416,1.839,.157,2.704,cream)
 }
 for(const h of [4.464,6.998,7.144])face(0,h,1.849,l,.064,cream);
 const n=world.mobile?36:72;
 for(let j=0;j<n;j++)tri(l*((j+.5)/n-.5),7.183,1.86,l/n,-.109,cream)
}
// July 2026 view from Babr. The porch is reached from the right,
 // parallel to the windows. The run is fitted to the in-game grade.
function verandaStair(world,b,p){
 const M=b.metal,wood=0x5e3a2a,pale=0xe6ddc9,top=4.456,z=-2.666;
 const end=-4.89,run=7.86,n=28,w=1.48;
 const v=(x,h,d=z)=>at(p,x,h,d);
 const [a,,c]=v(end+run,0),base=world.contactGround(a,c,world.route.past(a,c))-p.y;
 const dy=(top-base)/n,step=run/n;
 const board=(x,y,d,width,depth)=>{
  M.box(p,x,y-.143,d,width,.143,depth,world.winter?0xebe8e3:wood);
  M.contact?.stepTop(M);
  M.contact?.box(...v(x,y-.143,d),p.h,width,depth,.143,'r107-veranda-tread',0)
 };
 for(let i=0;i<n;i++){
  const x=end+(i+.5)*step,h=top-i*dy;
  board(x,h,z,step+.003,w);
  M.box(p,x+step/2-.022,h-.04,z,.044,.043,w,world.winter?0xd4dce4:0xad8460)
 }
 board(end-1.11,top,z,2.22,1.63);
 const porchStart=M.idx.length;
 M.quad(v(end-2.22,top,-1.86),v(end,top,-1.86),v(end,top,-.11),v(end-2.22,top,-.11),pine);
 M.contact?.stepTop(M,porchStart);
 M.contact?.box(...v(end-1.11,4.16,-.985),p.h,2.22,1.75,.296,'r107-veranda-tread',0);
 // Timber balustrade. Blocking edges follow the slope in short lengths,
 // leaving the open air below the upper end accessible.
 for(const s of [-1,1]){
  const d=z+s*.705;
  ribbon(M,p,end,top-.286,d,end+run,base-.286,d,.115,.315,wood);
  ribbon(M,p,end,top+.914,d,end+run,base+.914,d,.096,.073,wood);
  ribbon(M,p,end,top+.983,d,end+run,base+.983,d,.102,.027,world.winter?0xf0f0ee:pale);
  for(let i=0;i<=n;i++){
   const x=end+i*step,h=top-dy*i;
   M.box(p,x,h-.019,d,.053,1.002,.053,wood);
   if(i%4===0&&i<n)M.contact?.box(...v(x+step*2,h-4*dy-.286,d),p.h,4*step,.115,1.29+4*dy,'r107-veranda-rail',0)
  }
  for(const x of [end-2.13,end])M.box(p,x,-1.14,d,.149,top+1.173,.149,wood)
 }
 // Guard the outside corner, with a clear turn onto the porch.
 for(let i=0;i<=8;i++)M.box(p,end-i*.27,top,z-.705,.047,.967,.047,wood);
 M.box(p,end-1.09,top+.918,z-.705,2.245,.086,.099,wood);
 M.contact?.box(...v(end-1.09,top,z-.705),p.h,2.245,.099,1.004,'r107-veranda-rail',0);
 for(let i=0;i<=11;i++)M.box(p,end-2.16,top,-.33-i*.27,.047,.967,.047,wood);
 M.box(p,end-2.16,top+.918,-1.821,.099,.086,3.151,wood);
 M.contact?.box(...v(end-2.16,top,-1.821),p.h,.099,3.151,1.004,'r107-veranda-rail',0);
 // Dark framed door on the previously blank log return.
 band(M,p,-5.875,top,-.405,1.526,2.432,0x293f36);
 band(M,p,-5.875,top+.06,-.416,1.344,2.27,wood);
 for(const s of [-1,1])band(M,p,-5.875+s*.304,top+.734,-.435,.503,1.418,0x243639);
 band(M,p,-5.875,top+1.739,-.442,1.24,.043,wood)
}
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
 // Existing porch supports and floor slab.
 const S=b.solid;
 S.box(p,0,4.16,-.86,l+.12,.228,1.86,pine);
 S.box(p,0,4.38,-.94,l+.206,.076,1.82,winter?0xefeee7:0x476960);
 for(let j=0;j<=6;j++){
  const x=(l-.45)*(j/6-.5);
  S.box(p,x,4.42,-1.651,.085,3.01,.103,ivory);
  S.box(p,x,4.31,-1.65,.152,1.02,.159,ivory);
 }
 kruzhalFront(world,b,p,l);
 verandaStair(world,b,p);
 S.box(p,0,7.264,-.809,l+.41,.183,2.22,winter?0xe1e1dc:pine);
 for(const m of [-1,1]){
  S.box(p,m*4.63,-.52,-1.429,.246,4.73,.254,0x684633);
  S.box(p,m*4.63,3.81,-1.429,.38,.371,.399,ivory)
 }
 // Retain the fascia under the porch without a rail across the new glass.
 S.box(p,0,4.045,-1.616,l+.129,.101,.144,0x446450);
 // July 2026: the porch has its own lower projecting eave over
 // the landing. The lettering sits on that eave, below the main trim.
 const hood=-5.785;
 S.box(p,hood,6.925,-2.472,3.108,.138,2.064,pine);
 S.box(p,hood,7.063,-2.474,3.181,.065,2.134,winter?0xe4e9e9:0x366054);
 band(S,p,hood,6.94,-3.512,3.108,.072,0xe4dcc2);
 band(S,p,hood,7.038,-3.548,3.196,.036,0x263e39);
 for(const side of [-1,1]){
  const x=hood+side*1.418;
  S.box(p,x,6.84,-2.445,.113,.085,1.957,0x4f3930);
  S.box(p,x,7.126,-3.451,.054,.165,.074,0x3c4740)
 }
 quarterGuide(world,b,g,p);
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
