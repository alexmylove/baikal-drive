import {axis,at} from './mesh.js';
import {band,tint,pin,frame,ball,steps,sign,relief} from './city-parts.js';
import {districts,footprint,drain,storey,roofHip} from './city-parcels.js';
import {windowBay,ogee,pediment,balcony,shop,pane} from './city-windows.js';
import {artMuseum} from './art-museum.js';
import {bankWing} from './lenina-bank.js';
import {accents} from './city-porticos.js';
// Street elevations observed along Lenina. Entries are in walking order on
// each side of the street. The two schools are multipolygons in OSM.
// levels, parapet, pitch, upper and lower colours, window type, details
const civic=0xf6ebd9;
const facade={
 80927093:[4,16.3,3.98,0xe5ddd2,0xcac0ad,'bay',{rust:1}],
 80927151:[2,10.1,3.44,0xd3cfc6,0xc6bdb2,'arch',{rust:1,hip:1,trim:0xf8f5e9}],
 80238954:[4,16.7,3.7,0xd1d2cd,0xb4b6b4,'flat',{tile:true,trim:0xe4e3de}],
 122211151:[4,21.3,3.45,0xeab771,0xd39b57,'frame',{campus:1,rust:1,trim:0xfff4dd}],
 103155576:[4,22.2,3.74,0x858887,0x686966,'frame',{rust:2,arc:1,trim:0xd9d8d1,base:0x62615e,cityHall:true}],
 103155558:[4,19.1,4.14,0xf2bc9f,0xebae8d,'bay',{rust:1,trim:0xffe6c6,base:0x85827e}],
 103155582:[4,17.1,4.02,0xf2e5d1,0xc59477,'bay',{triples:true,trim:0xfff6eb,base:0x8c715e}],
 864549674:[2,15.2,3.25,0xf3dcba,0xc47a62,'arch',{arc:2,rust:1,trim:0xffedce,university:1,hip:1}],
 '-15966824':[2,13.66,3.72,0xe9cfaf,0xe5c7a2,'arch',{rust:1,arc:1,hip:1,accent:'ХУДОЖЕСТВЕННЫЙ МУЗЕЙ'}],
 '-295951':[3,16.33,3.11,0xf6e2a5,0xc99758,'frame',{rust:1,trim:0xf7eed4,accent:'ИРКУТСКИЙ АВИАЦИОННЫЙ ТЕХНИКУМ'}],
 794343140:[2,11.86,3.1,0xb85240,0xc05e44,'rus',{trim:0xffdeb2,historic:true,arc:1,hip:1,brick:1,base:0x806059}],
 794343136:[4,17.8,3.87,0xefd09a,0xdcb380,'bay',{rust:1,bal:4,shops:['АПТЕКА ОТ СКЛАДА','РОМАШКА'],trim:0xffe6bd}],
 794343137:[4,18.3,3.67,0xecd9b2,0xd68971,'frame',{double:1,bal:4,arc:1,shops:['ОПТИКА ЭКСПРЕСС','СОЛИД','ЧЕБУРЕК'],trim:0xf4ddba}],
 830618290:[4,18.5,3.53,0xe9aa9e,0x686967,'bay',{corner:1,rust:1,bal:3,shops:['КОФЕЙНЯ','КНИГИ']}],
 129388645:[4,18.3,3.62,0xf4d1c5,0x53695e,'bay',{corner:1,rust:1,bal:3,shops:['ФОКС ПИЦЦА','COFFEE']}],
 129388637:[4,17.7,3.63,0xe7d2b8,0xc1a586,'bay',{rust:1,bal:3,shops:['ДИФФЕРЕНЦИАЛ']}],
 129388632:[4,17.9,3.72,0xf7e4c9,0xc6b096,'bay',{rust:1,bal:4,shops:['АРИСТОКРАТ','ИНВИТРО','LENIN STREET COFFEE']}],
 129388646:[4,17.8,3.55,0xf5e9d8,0x9b7663,'bay',{double:1,bal:4,rust:1,trim:0xf7ebd8}],
 129388638:[2,12.58,3.04,0xc3654d,0xaf5842,'rus',{brick:1,arc:2,hip:1,trim:0xf2dfc2}],
 830618309:[1,5.51,3.2,0xffddaa,0xe0c29e,'flat',{shops:['КОФЕ'],hip:1}],
 830618291:[2,11.4,3.1,0xbe5c42,0xbc6049,'rus',{sandriks:true,brick:1,hip:1,shops:['БКС','СБЕР'],trim:0xecaf88}],
 830618305:[3,14.4,3.57,0xe4c6a9,0xb3987f,'bay',{bal:4,shops:['ПОВАРЁШКА','BAIKAL LOVE'],rust:1}],
 830618312:[3,14.06],
 830618284:[2,11.69,3.22,0xe6d9bb,0xe2c9a6,'frame',{rust:1,arc:1,shops:['ГЛОБУС'],hip:1}],
 129207317:[2,11.58,3.62,0xeec9a7,0xd98959,'frame',{rust:1,trim:0xffeddb,bank:true}],
 129207369:[4,17.5,3.63,0xeae3da,0xdca8a5,'bay',{double:1,rust:2,trim:0xf5ebda,base:0x854f42,shops:['POP CAFE']}],
 129207342:[2,11.43,3.52,0xcbbca8,0xaa9883,'arch',{hip:1,arc:1,shops:['БЕЛЫЙ ЗОНТ']}],
 109084647:[4,17.5,4.36,0xf8d992,0xe8bf80,'bay',{bal:5,archway:1,shops:['ПОДАРКИ С БАЙКАЛА'],rust:1}],
 109084649:[3,14.9,3.11,0xf3e7d2,0xd8c6b0,'flat',{rust:1,arc:1,shops:['АПТЕКА 24','ТОЧКА БАЙКАЛА']}],
 849564001:[1,10.1,3.7,0xa1523a,0x984635,'rus',{theatre:1,base:0x9e7662,brick:1,arc:1,trim:0xf0cd99}],
 958560502:[5,19.7,3.68,0xeddcc4,0xb65845,'bay',{bal:3,rust:1,shops:['АЛЬФА-БАНК','СЧАСТЛИВЫЙ ВЗГЛЯД','OZON','ПОЗЫ НА ЛЕНИНА']}]
};
export const leninaIds=Object.keys(facade).map(Number);
const addresses={
 103155576:['city-hall','Администрация Иркутска'],864549674:['geology','Иркутский государственный университет'],
 '-15966824':['art','Музей им. В. П. Сукачёва'],794343140:['bazanov','Базановский приют'],
 129207317:['rusbank','Русско-Азиатский банк'],849564001:['youth','ТЮЗ им. А. Вампилова']
};
function lines(b,p,l,z,h,first,details,trim,base,grand){
 // The masonry closes the mouldings. The fascia above also hides the
 // upper faces of the dentils. Leave cornice lines and corners intact.
 const S=b.solid,W=l+.075,k=details.double?2:1,step=first*k;
 relief(S,p,0,-.16,-.024,W,z+.201,.26,base);
 relief(S,p,0,z-.036,-.1,W,.108,.27,tint(trim,.89));
 if(h>step+.45){
  relief(S,p,0,step-.17,-.061,W,.241,.287,trim);
  if(grand)relief(S,p,0,step+.048,-.116,W,.088,.368,tint(trim,.87));
 }
 relief(S,p,0,h-.58,-.124,W,.312,.33,trim);
 relief(S,p,0,h-.327,-.167,W+.146,.149,.639,tint(trim,.93));
 if(!grand)return;
 band(S,p,0,h-.84,-.034,l,.265,tint(trim,.72),undefined,.77);
 if(!details.tile&&!details.triples)for(let k=-l*.5+.34;k<l*.5;k+=.704)relief(S,p,k,h-.79,-.116,.201,.244,.25,trim,11)
}
function pilaster(b,p,x,l,h,trim,style=0){
 relief(b.solid,p,x,.183,-.085,l,h-.88,.228,trim);
 for(const [dy,w,H,depth] of [[.18,.18,.45,.32],[.56,.116,.14,.319],[h-.99,.13,.224,.4],[h-1.11,.042,.111,.31]]){
  relief(b.solid,p,x,dy,-.124,l+w,H,depth,tint(trim,.965))
 }
 if(style)for(let y=1.28;y<h-1;y+=.64)band(b.solid,p,x,y,-.211,l,.04,tint(trim,.52))
}
function arcade(b,p,x,y,w,h,top,trim){
 b.solid.box(p,x,y-.25,-.044,w,h+.28,.166,0x313236);
 for(let k of [-1,1]){
  b.solid.box(p,x+k*(w*.5-.24),y-.21,-.105,.52,h,.172,0x554f48);
  b.solid.box(p,x+k*(w*.5+.11),y-.18,-.116,.346,h+.24,.244,trim)
 }
 ogee(b.glass,p,x,y+h,-.142,w*.5,w*.36,-w*.5,0x292c31,17);
 ogee(b.solid,p,x,y+h,-.166,w*.5,w*.36,.3,trim,17,true);
 b.solid.box(p,x,y+h+w*.36-.182,-.22,.55,.586,.263,trim);
 for(let k of [-1,1])b.solid.box(p,x+k*w*.31,y-.16,-.216,.223,1.05,.219,0x494948)
}
// Lenina 1, former provincial treasury: the street sees a BLIND west gable,
// not the primary doorway. Opposite Kirov Square the two south-facing wings
// have eight and three bays (2017 heritage register, photo elevations 3–12).
// Reuse the existing polygon, batch atlases, ground and material palette.
function treasurySide(b,o,c,e){
 const [levels,H,,wall,ground,,f]=c, {j,p,l}=e, trim=f.trim, S=b.solid, M=b.metal;
 const cut=4.7, facade=[3,4,5,6].includes(j);
 storey(b,p,l,-.081,cut+.081,'lime',tint(ground,1.14),.66);
 storey(b,p,l,cut,H-cut,'lime',tint(wall,1.133),.81);
 lines(b,p,l,.64,H,cut,f,trim,0x94877c,false);
 const win=(x,upper,arch=true,ornate=true)=>{
  windowBay(b,p,x,upper?5.39:1.02,-.041,upper?1.48:1.28,upper?3.3:2.64,
    upper&&arch?'arch':'flat',(Math.round((x+l)*2)+j)%9,trim,ornate,.91);
 };
 if(j===4||j===6){
  const n=j===4?8:3, step=l/n, mid=j===4;
  for(let k=0;k<n;k++){
   const x=(k+.5-n/2)*step;
   if(!mid||k!==3&&k!==4)win(x,false);
   win(x,true);
  }
  for(const s of [-1,1])pilaster(b,p,s*(l*.5-.28),.35,H,trim);
  if(mid){
   // Paired central fanlights above a single opening; entrance canopy and
   // brackets stay on the existing forecourt rather than creating a road pad.
   for(const s of [-1,1])pilaster(b,p,s*(step+.15),.32,H,trim);
   const width=3.0,bronze=0x514a42;
   S.box(p,0,.12,-.089,2.04,2.72,.13,0x54483d);
   for(const s of [-1,1])band(b.glass,p,s*.47,.67,-.16,.72,1.87,0x52646a);
   ogee(S,p,0,2.84,-.18,1.02,.58,.135,trim,9,true);
   S.box(p,0,3.29,-.78,width,.115,1.42,o.snow?0xe3e6e6:0x585b59);
   for(const s of [-1,1]){
    const x=s*(width*.5-.06);
    M.rod(at(p,x,2.54,-.13),at(p,x,3.27,-1.44),.048,bronze,5);
    M.rod(at(p,x,3.26,-.1),at(p,x,3.26,-1.46),.045,bronze,5);
   }
   S.box(p,0,H-.09,-.055,2*step+.61,.73,.4,wall);
   S.box(p,0,H+.61,-.09,2*step+.75,.13,.47,trim);
   // Roof follows the long west volume, NOT the generic road-facing end wall.
   roofHip(b,p,0,H,6.09,l+.1,12.18,1.80,o.snow?0xe9edf0:0x666966);
  }else{
   for(let k=0;k<=3;k++)S.box(p,(k/3-.5)*(l-.3),H-.09,-.04,.28,.61,.33,trim);
   M.box(p,0,H+.39,-.039,l-.22,.064,.09,0x5d615e);
   roofHip(b,p,0,H,10.2,l+.08,20.4,1.56,o.snow?0xe9edf0:0x666966);
  }
 }else if(j===5){
  // The short return presents a masonry blind arch in its middle upper bay.
  for(let k=-1;k<=1;k++){
   const x=k*l*.30;win(x,false);
   if(k)win(x,true);else{
    const y=5.39; band(S,p,0,y,-.038,1.41,2.60,tint(wall,.84));
    ogee(S,p,0,y+2.60,-.065,.705,.65,.119,trim,9,true);
    for(const s of [-1,1])band(S,p,s*.768,y,-.074,.117,2.62,trim);
   }
  }
 }else if(j!==3&&l>5){
  // Back and service sides: tightly bounded geometry and the existing atlas.
  const n=j===2?11:Math.max(1,Math.round(l/4.1));
  for(let k=0;k<n;k++){const x=(k+.5-n*.5)*l/n;win(x,false,false,false);win(x,true,true,false)}
 }
 if(facade)for(const y of [1.0,4.48,5.22,8.26])
   band(S,p,0,y,-.062,l,.062,trim);
}

// Amurskiy, Lenina 34 (830618312). Two street views show six axes
// left of a three-bay portico and two right of it. Heights are estimates.
function amurskiy(b,g,o,H){
 const {main:{p,l},snow}=o,S=b.solid;
 const lower=0xb3a19b,upper=0x9b8e86,stone=0x514b49,trim=0xeee4d4,wood=0x462e23;
 const pitch=l/11,center=2*pitch,span=3*pitch;
 const box=(...args)=>S.box(p,...args);
 const strip=(...args)=>band(S,p,...args);
 for(const e of o.edges){
  storey(b,e.p,e.l,-.08,9.33,'lime',lower,.86);
  storey(b,e.p,e.l,9.25,H-9.25,'lime',upper,.92);
  if(e===o.main)continue;
  // Plain party walls and a simple courtyard return.
  if(e.alignment<-.8)for(let k=-4;k<=4;k++)for(const y of [1.5,5.67,9.98])
   pane(b,e.p,k*e.l/10,y,-.035,1.26,2.38,'frame',k+4)
 }
 roofHip(b,p,0,H,6.292,l+.23,12.88,1.829,snow?0xf0f3f5:0x626765);
 strip(0,-.08,-.027,l,1.06,stone);
 for(let k=0;k<14;k++)strip(0,1.05+k*.55,-.03,l,.021,0x897972);
 for(const [y,h,d] of [[.96,.07,.08],[8.65,.14,.12],[9.07,.23,.21],[H-.78,.13,.14],[H-.38,.28,.27]])
  box(0,y,-.04,l,h,d*2,trim);
 for(let k=0;k<58;k++)box(l*((k+.5)/58-.5),H-.67,-.16,.19,.28,.24,trim);
 // Recesses use the existing wall as a backing. Model the portico in
 // low relief so the steps and columns remain close to the mapped edge.
 const arch=(x,y,w,h,r,c,z)=>{
  strip(x,y,z,w,h,c);
  const a=at(p,x,y+h,z),pt=t=>at(p,x+Math.cos(t)*w*.5,y+h+Math.sin(t)*r,z);
  for(let i=0;i<8;i++)S.tri(a,pt(i*Math.PI/8),pt((i+1)*Math.PI/8),c,undefined,[-p.fx,0,-p.fz])
 };
 const light=(x,y,h,r,port=false)=>{
  const z=port ? -.235 : -.086,w=1.36;
  arch(x,y-.07,w+.22,h+.07,r+.09,trim,z);
  arch(x,y,w,h,r,0x415159,z-.022);
  strip(x,y,z-.037,.063,h+r,trim);
  strip(x,y+h-.42,z-.039,w,.072,trim);
  box(x,y-.122,z-.018,w+.31,.114,.19,trim)
 };
 const restaurant=-4*pitch;
 for(let i=-5;i<=5;i++){
  const x=i*pitch;
  if(i>=1&&i<=3){
   light(x,10.05,2.73,.26,true);
   continue
  }
  const door=i===-4;
  arch(x,door ? .05 : 1.57,door?1.77:1.39,door?3.46:1.94,.18,door?wood:0x283336,-.078);
  for(let k=-2;k<=2;k++){
   const v=k*.32;
   S.quad(at(p,x+v-.147,3.717-v*v*.34,-.065),at(p,x+v+.147,3.717-v*v*.34,-.065),
    at(p,x+v*1.23+.18,4.27,-.065),at(p,x+v*1.23-.18,4.27,-.065),0xc7b6ac)
  }
  light(x,5.42,2.47,.16);
  light(x,9.98,2.38,.67)
 }
 box(restaurant,4.14,-.143,7.99,.64,.26,0x49453e);
 sign(g,p,restaurant,4.46,-.299,2.79,.58,'Asador','#fbebd9','','bold 91px Georgia');
 strip(center,.08,-.107,span,8.94,0x4d4641);
 strip(center,9.05,-.159,span,H-9.05,0xb7a99e);
 for(const i of [-1,0,1])light(center+i*pitch*.73,5.43,2.32,.08,true);
 arch(center,.91,2.33,2.8,1.13,trim,-.18);
 arch(center,.91,2.06,2.8,1.01,wood,-.203);
 strip(center,.91,-.223,.049,3.78,0x221f1b);
 for(const k of [-1,1]){
  const pier=center+k*(span*.5-.71),shaft=center+k*1.73;
  box(pier,.86,-.124,1.42,7.57,.51,trim);
  box(pier,0,-.138,1.48,.9,.51,stone);
  S.rod(at(p,shaft,.87,-.054),at(p,shaft,8.03,-.054),.428,trim,12,.375);
  for(const [y,w,h] of [[.68,.98,.31],[7.82,.91,.16],[8.03,1.11,.26]])
   box(shaft,y,-.056,w,h,.98,trim);
  for(const y of [1.12,2.42])strip(center+k*.51,y,-.226,.77,1.07,0x604535);
  const rail=center+k*2.85;
  for(let n=-2;n<=2;n++)strip(rail+n*.155,.95,-.31,.04,.94,0x382f2a);
  strip(rail,1.87,-.313,.88,.056,0x382f2a);
  const x=center+k*1.72;
  strip(x,2.51,-.494,.052,1.16,0x352c24);
  box(x,3.09,-.501,.22,.33,.23,0x9b835b)
 }
 // Shallow steps are recessed in the portico.
 steps(b,p,center,0,-.55,2.53,.43,.91,5,snow);
 box(center,8.28,-.152,span+.11,.96,.78,trim);
 sign(g,p,center,8.74,-.561,3.64,.42,'АМУРСКИЙ','#443c36','','bold 95px Georgia',4);
 box(center,9.21,-.19,span+.45,.251,.91,snow?0xebecef:trim);
 for(const k of [-1.4,-.54,.54,1.4]){
  const x=center+k*pitch;
  box(x,9.47,-.233,.562,H-9.71,.32,trim);
  box(x,H-.48,-.247,.78,.26,.45,trim)
 }
 pediment(b,p,center,H-.18,-.34,span+.11,1.56,0xd7cbbd,snow?0xeceef1:trim)
}

// Lenina 18, surviving Sibir wing. Follow the four mapped chords at
// Kanadzavy. Photographs published by Verblud v ogne and Culture38 show
// terracotta spandrels, two adjacent doors and a blue gabled hood.
function sibirCorner(b,o,e,c){
 const {p,l,j}=e,[levels,H,pitch]=c,S=b.solid;
 const n=Math.round((l-.29)/pitch),span=l/n,w=2.09;
 // Lenina 18. Keep the four stepped chords from the mapped footprint.
 const chalk=0xe5e5e1,clay=0xc57e5f,trim=0xe6e5df,shadow=0x645953;
 const strip=(...args)=>band(S,p,...args);
 const glass=[0x4d5a61,0x697980,0x859499,0x58676e];
 // Preserve the parcel seed for the unmodified return at the far end.
 for(let i=0;i<levels*n;i++)o.rnd();
 storey(b,p,l,-.11,H+.11,'lime',chalk,.94);
 strip(0,-1.19,-.029,l,1.27,0x82766c);
 strip(0,H-.34,-.03,l,.15,0xc3bcb0);
 strip(0,H-.48,-.036,l,.094,0x9a9b97);
 strip(0,.128,-.046,l,.074,0xb6b1a9);
 strip(0,-.036,-.052,l,.157,0x7e7773);
 for(let i=0;i<n;i++){
  const x=(i+.5)*span-l/2,door=j===8&&i>=1,hood=j===9&&i===0;
  // Only the two upper gaps have the tall orange infill over the entrance.
  const start=j<9||hood?5.1:1.04;
  strip(x,start,-.041,w,15.46-start,clay);
  for(const side of [-1,1]){
   const u=x+side*(w*.5+.031);
   strip(u,start,-.046,.044,15.46-start,side>0?0xb47259:0xd49775)
  }
  for(let k=0;k<4;k++){
   if(!k&&(door||hood))continue;
   const y=1.04+k*4.06,h=2.24;
   strip(x,y-.07,-.057,w+.09,h+.14,shadow);
   strip(x,y,-.069,w,h,trim);
   for(let a=-1;a<=1;a++){
    const u=x+a*.675;
    band(b.glass,p,u,y+.071,-.081,.61,h-.142,glass[(j+i*3+k+a)%4]);
    strip(u-.302,y+.069,-.097,.026,h-.137,0x9ea3a3);
    strip(u,y+h-.112,-.098,.617,.041,0xc3c6c3);
    if(a===-1&&(j+i+k)%3===0)strip(u,y+1.57,-.096,.62,.066,trim)
   }
   S.box(p,x,y-.102,-.072,w+.143,.091,.221,o.snow?0xe6eaec:shadow)
  }
  if(door){
   strip(x,0,-.061,1.87,3.21,0x847970);
   strip(x,.038,-.078,1.72,3.071,trim);
   for(const k of [-1,1]){
    const u=x+k*.397;
    band(b.glass,p,u,.832,-.093,.736,2.139,0x43545b);
    strip(u,.826,-.108,.788,.056,shadow);
    strip(u+k*.364,.133,-.124,.054,2.902,0xa9aba8);
    strip(u,.123,-.092,.716,.616,0xc6c6bf)
   }
   strip(x-.105,1.08,-.117,.051,.502,0x373c3d)
  }
  if(hood){
   strip(x,.774,-.054,2.34,2.542,0xb6c1ca);
   for(let t=-8;t<=8;t++)strip(x+t*.134,.79,-.079,.042,2.51,0xd3dbdf);
   const v=(u,d)=>at(p,x+u,3.36+(1-Math.abs(u)/1.63)*.54,d);
   for(const k of [-1,1]){
    const points=[v(0,-.04),v(k*1.63,-.04),v(k*1.63,-1.07),v(0,-1.07)];
    S.quad(...(k>0?points.reverse():points),o.snow?0xe0e7eb:0x264a7b)
   }
   S.tri(v(-1.63,-1.07),v(1.63,-1.07),v(0,-1.07),0x214371,undefined,[-p.fx,0,-p.fz]);
   S.box(p,x,3.28,-.561,3.26,.084,1.04,0x203757);
   for(const side of [-1,1]){
    const u=x+side*1.35;
    b.metal.rod(at(p,u,2.628,-.077),at(p,u,3.268,-.954),.032,0x47535e,5)
   }
  }
 }
 if(j===8){
  const mid=span/2;
  steps(b,p,mid,-.49,-1.21,6.11,1.16,.52,3,o.snow);
  for(const k of [-1,1])S.box(p,mid+k*3.165,-.72,-.63,.213,.904,1.2,0xa27d6a)
 }
}

// Lenina 6. Keep the existing footprint and openings. Sections of the
// street facade visible from Lenina have a light, small-panel cladding.
function eurasiaEntry(b,g,p,x,H,winter){
 const S=b.solid,M=b.metal,metal=0x5b6362,stone=0x8e8d88;
 const top=.619,from=-3.174,run=1.902,base=.022,wide=4.657;
 const first=S.idx.length;
 S.box(p,x,-.342,-.68,wide,.961,1.251,winter?0xe2e6e9:stone);
 S.contact?.stepTop(S,first);
 steps(b,p,x,base,from,wide,run,top-base,4,winter);
 const A=at(p,x-wide*.54,base-.017,-5.631),B=at(p,x+wide*.54,base-.017,-5.631);
 const C=at(p,x+wide*.54,base+.008,from),D=at(p,x-wide*.54,base+.008,from);
 b.sidewalk.quad(A,B,C,D,winter?0xd4dce3:0xbbbfbe,[0,0,1.82,.909],[0,1,0]);
 for(const side of [-1,1]){
  const off=x+side*(wide*.5-.124);
  for(const [v,y] of [[from,base],[-2.223,.313],[from+run,top],[-.278,top]]){
   M.rod(at(p,off,y-.128,v),at(p,off,y+.924,v),.039,metal,6);
   M.rod(at(p,off,y,v),at(p,off,y+.063,v),.087,metal,6)
  }
  for(const h of [.442,.913]){
   M.rod(at(p,off,base+h,from),at(p,off,top+h,from+run),.035,metal,6);
   M.rod(at(p,off,top+h,from+run),at(p,off,top+h,-.272),.035,metal,6)
  }
  S.box(p,off,3.37,-.92,.104,.182,1.844,metal)
 }
 S.box(p,x,3.434,-.959,wide+.427,.149,2.029,winter?0xe1e6e9:metal);
 // Use only the place name already present on the game's sign.
 for(const d of [-4.02,-1.34,1.34,4.02]){
  M.rod(at(p,d,H-.123,.184),at(p,d,H+1.929,.184),.043,metal,6);
  M.rod(at(p,d,H+.017,1.106),at(p,d,H+1.391,.184),.025,metal,4)
 }
 S.box(p,0,H+.315,.113,9.951,1.601,.151,0x535b60);
 sign(g,p,0,H+1.117,.027,9.836,1.501,'ЕВРАЗИЯ','#f0eadc','','bold 94px Arial',4)
}

function frontSide(world,b,g,o,c,e){
 if(o.id===103155582&&e.j>=7&&e.j<=10)return sibirCorner(b,o,e,c);
 if(o.id===80927151)return treasurySide(b,o,c,e);
 const [levels,H,pitch,wall,ground,glass,f]=c;
 const {p,l,front,alignment,setback,j}=e,main=o.main===e;
 const grand=(front||alignment>-.36&&setback<34)&&l>2.45;
 const trim=f.trim||civic,base=f.base||0x94877c;
 const plinth=f.theatre?.96:f.shops?.307:.69;
 const floor=(H-plinth-.78)/levels,low=plinth+floor,cut=f.double?low+floor:low;
 const mass=f.brick?'brick':'lime';
 const {rnd,id}=o;
 const S=b.solid;
 storey(b,p,l,-.081,Math.min(cut,H)+.086,mass,tint(ground,1.14),.66);
 if(cut<H)storey(b,p,l,cut,H-cut,mass,tint(wall,1.133),.814);
 if(f.theatre&&main){
  // youth() supplies the five doors and both wings. Preserve the old
  // shade sequence (21 bays less 3 door bays) on the side elevations.
  for(let i=0;i<18;i++){rnd();rnd()}
  pin(world,g,...addresses[id],e.s,p,0,H-.066,-.432);
  return
 }
 if(f.cityHall&&main){
  // duma() supplies the entire street frontage. Keep the existing pin
  // and the seeded pane variants on every following courtyard edge.
  const bays=Math.round((l-.29)/pitch);
  for(let k=0;k<bays;k++){
   const rows=levels-(Math.abs(l*((k+.5)/bays-.5))<4.12?1:0);
   for(let i=0;i<rows;i++){rnd();rnd()}
  }
  pin(world,g,...addresses[id],e.s,p,0,H-.066,-.432);
  return
 }
 // The two porticos, recessed wing and Chkalova end share one survey frame.
 if(id===122211151&&[3,5,7,8].includes(j))return;
 // Only the three street sides of Sverdlova 14 use the dedicated elevation.
 // Keep both wall courses, the surveyed hip and the existing history anchor.
 if(id===794343140&&j>=4&&j<=6){
  if(main){
   roofHip(b,p,0,H,6.292,l+.23,12.88,1.829,o.snow?0xf0f3f5:0x635858);
   pin(world,g,...addresses[id],e.s,p,0,H-.066,-.432)
  }
  return
 }
 if(l<1.6)return;
 lines(b,p,l,plinth,H,low,f,trim,base,grand);
 if(grand&&f.rust){
  const step=Math.min(H-.6,f.rust===2?low+floor:low);
  for(let y=plinth+.53;y<step-.2;y+=.56){
   band(S,p,0,y,-.019,l,.03,tint(ground,.57));
   band(S,p,0,y+.031,-.018,l,.021,tint(ground,1.12))
  }
 }
 if(id===129207369&&grand){
  S.box(p,0,cut-.17,-.135,l+.06,.273,.462,trim);
  S.box(p,0,cut+.13,-.101,l+.056,.116,.324,tint(trim,.85));
  const m=0x47433e;
  for(let k=-l*.5+.35;k<l*.5;k+=1.161)b.metal.box(p,k,H,.22,.038,.612,.038,m);
  for(const dy of [.204,.588])b.metal.box(p,0,H+dy,.22,l,.036,.042,m)
 }
 if(grand&&f.tile){
  for(let y=.8;y<H-.44;y+=1)band(S,p,0,y,-.017,l,.022,tint(wall,.75));
  if(id===80238954){
   const columns=Math.round(l/.956);
   for(let j=1;j<columns;j++)band(S,p,l*(j/columns-.5),.804,-.019,.023,H-1.42,0x979e9f);
  }
 }
 const n=Math.max(1,Math.round((l-.29)/pitch));
 const span=l/n,dx=k=>span*(k+.5)-l*.5,mid=Math.floor((n-1)/2);
 const door=f.campus&&front&&l<22?mid:main&&!f.campus&&!f.bank?f.corner||f.urban?0:mid:-70;
 if(!grand&&l<4)return;
 if(grand){
  for(let a of [-1,1]){
   const x=a*(l*.5-.266);
   pilaster(b,p,x,.462,H,trim,f.rust||f.historic);
   if(l>12)drain(b,p,x-a*.282,H,-.262,0x928779)
  }
 }
 for(let k=0;k<n;k++){
  const x=dx(k);
  if(f.campus&&front&&l>22&&k)pilaster(b,p,x-span*.5,.53,H,trim,1);
  if(grand&&f.triples&&k)pilaster(b,p,x-span*.5,.436,H,trim);
  if(grand&&f.theatre&&k%3===0&&k>0)pilaster(b,p,x-span*.5,.655,H,tint(ground,1.14),1);
  if(grand&&f.university&&k&&k%6===0)pilaster(b,p,x-span*.5,.568,H,trim,1);
  if(id===129207369&&grand&&k>0&&k<n&&((k+1)%7<4)&&front){
   const u=x-span/2;
   S.box(p,u,cut+.178,-.125,.525,H-cut-.734,.277,trim);
   for(let j=0;j<9;j++){
    const h=cut+.647+j*.842;
    S.box(p,u,h,-.296,.294,.311,.183,tint(trim,j%3===0?.85:.969));
    S.box(p,u,h+.103,-.383,.41,.091,.101,trim)
   }
  }
  const passage=main&&f.archway&&k===mid;
  if(passage)arcade(b,p,x,.02,3.8,3.055,low,trim);
  const entry=k===door&&!f.theatre&&!f.cityHall&&!f.archway;
  for(let v=0;v<levels;v++){
   const height=plinth+v*floor,upper=height+floor;
   if(passage&&v<2)continue;
   if(!v&&front&&(f.shops||entry)&&(id!==129207369||k===1||k===n-2||entry)){
    if(id===794343137&&main&&k<=3){
     const isDoor=k===1;
     const y=isDoor?.62:1.014;
     windowBay(b,p,x,y,-.031,2.067,3.576-y,'arch',k,0xfff7ef,true);
     if(isDoor){
      S.box(p,x,.544,-.199,1.91,2.233,.162,0x493127);
      for(const m of [-1,1])S.box(p,x+m*.442,.91,-.316,.751,1.634,.113,0x556870);
      steps(b,p,x,-.22,-1.653,2.58,1.424,.777,5,o.snow)
     }
     continue
    }
    const shopWidth=Math.min(span*(f.shops?.866:.602),4.3);
    const shopHeight=Math.min(3.24,low-.88);
    const officeDoor=id===80238954&&main&&entry;
    shop(b,p,x,officeDoor?.624:entry?.09:.26,-.013,shopWidth,officeDoor?shopHeight-.526:shopHeight,k,entry||k%7===1&&!!f.shops);
    if(officeDoor)eurasiaEntry(b,g,p,x,H,o.snow);
    if(f.arc)ogee(S,p,x,shopHeight*.91,-.226,shopWidth*.512,.57,.17,trim,14,true);
    continue
   }
   const arch=f.arc>v,variant=Math.floor(rnd()*9);
   const type=arch?(glass==='rus'?'rus':'arch'):glass==='arch'&&f.arc?'bay':glass;
   const w=Math.min(span*(f.theatre?.553:f.triples?.761:arch?.53:.475),f.theatre?2.45:2.17);
   const h=Math.min(floor*(f.theatre?.654:arch?.665:.603),f.theatre?5.372:3.71);
   const balconyHere=front&&v>0&&f.bal&&(k%f.bal===1||n>8&&k===n-2);
   const y=height+(balconyHere?.061:(floor-h)*.495);
   const windowH=balconyHere?h+(floor-h)*.45:h;
   if(!grand){
    pane(b,p,x,y,-.031,w,h,type,variant,.9);continue
   }
   if(f.triples){
    if(v)band(S,p,x,height-.38,-.192,w+.41,.99,0xb56d54);
    for(let i=-1;i<=1;i++)windowBay(b,p,x+i*w*.331,y,-.071,w*.306,h,'new',variant+i+2,trim,false,.96);
    S.box(p,x,y-.107,-.164,w+.19,.14,.369,trim)
   }else{
    windowBay(b,p,x,y,-.024,w,windowH,type,variant,trim,grand&&(front||arch),.78+.38*rnd());
    if(f.sandriks&&v===1)pediment(b,p,x,upper-.685,-.213,w+.644,.644,ground,tint(trim,1.08));
    if(f.historic&&!v&&k%4===0)pilaster(b,p,x-span*.43,.284,H,trim,true);
    if(balconyHere)balcony(b,p,x,height,-.139,Math.min(span*.758,2.95),id===958560502&&(k+v)%4!==2||id===109084647&&k===1,trim)
   }
  }
 }
 if(!main)return;
 if(f.shops)for(let k=0;k<f.shops.length;k++){
  let text=f.shops[k],w=Math.min(l/f.shops.length-.65,Math.max(3.46,text.length*.445));
  let x=id===129207369?dx(n-2):l*((k+.5)/f.shops.length-.5),y=Math.min(low-.43,3.741);
  let fill=({'АЛЬФА-БАНК':'#a83227','АПТЕКА':'#237846','АПТЕКА 24':'#096e49','СБЕР':'#1e7543','OZON':'#265da1','ИНВИТРО':'#237885','ОПТИКА':'#742724','ОПТИКА ЭКСПРЕСС':'#85261f','ФОКС ПИЦЦА':'#9e3022'})[text]||'#2e302e';
  S.box(p,x,y-.396,-.248,w+.14,.81,.157,0x4c4947);
  sign(g,p,x,y,-.34,w,.759,text,'#fff6dc',fill,'bold 92px Arial',3)
 }
 if(f.accent){
  const w=Math.min(l*.77,Math.max(f.accent.length*.462,4.78));
  sign(g,p,0,f.top?H-.881:low-.044,-.536,w,.79,f.accent,'#504039','','bold 94px Arial',3)
 }
 if(f.hip&&!f.bank)roofHip(b,p,0,H,6.292,l+.23,12.88,f.university?2.174:1.829,o.snow?0xf0f3f5:f.historic?0x635858:0x626765);
 if(addresses[id])pin(world,g,...addresses[id],e.s,p,0,H-.066,-.432)
}
// OSM 129207345. The café POI predates the closure. Use the actual
// footprint, a shuttered storefront and a procedural timber entrance.
export function lenina13a(b,world,poly){
 const [[x,z],[u,v],[f,t],[a,c]]=poly;
 const face=axis((x+a)/2,0,(z+c)/2,Math.atan2(c-z,a-x));
 const S=b.solid,W=Math.hypot(a-x,c-z),L=((u-x+f-a)*face.fx+(v-z+t-c)*face.fz)/2;
 const y=face.y=Math.max(world.paving(face.x,face.z)+.105,world.ground(face.x,face.z)+.127);
 const brick=0xab5334,oak=0x663727,rust=0xb3542d,seal=0x382e2a,stone=0x82766c;
 const roof=world.winter?0xe9ebf0:0x754533;
 const box=(...args)=>S.box(face,...args);
 // Keep the side walls on the slightly skew survey rather than extending
 // a rectangular collision footprint into the passage around the back.
 S.contact?.house(129207345,poly,y-3,6.18);
 for(let j=0;j<4;j++){
  const [x,z]=poly[j],[u,v]=poly[(j+1)%4],q=axis((x+u)/2,y,(z+v)/2,Math.atan2(z-v,x-u)),w=Math.hypot(u-x,v-z);
  b.brick.box(q,0,-2.61,0,w,5.57,.156,brick);
  S.box(q,0,-.8,0,w+.047,1.207,.229,stone);
  for(const h of [.592,.836,2.617])S.box(q,0,h,0,w+.056,.089,.222,0xdcab73);
  S.box(q,0,2.851,0,w+.343,.201,.481,oak)
 }
 roofHip(b,face,0,3.012,L/2,W+1.15,L+1.34,1.857,roof,.36);
 box(0,2.932,L/2,W+.991,.104,L+1.103,seal);
 for(const side of [-1,1]){
  const cx=side*W*.31;
  box(cx,.968,-.13,3.938,1.644,.135,oak);
  for(let k=0;k<15;k++)box(cx,1.012+k*.102,-.207,3.764,.095,.044,k%2?0x694937:0x74513c);
  box(cx,.892,-.188,4.03,.095,.286,0x76513a);
  for(const d of [1.777,5.99])box(side*d,.166,-.218,.268,2.814,.383,rust);
  box(side*.578,.057,-.159,1.118,2.391,.198,0x4c3b32);
  S.contact?.box(...at(face,side*.578,.057,-.159),face.h,1.118,.247,2.391,'wood-door');
  for(let k=0;k<8;k++)box(side*.578,.135+.28*k,-.272,1.043,.252,.038,0x795b43);
  // Only the two structural uprights interrupt the sheltered apron.
  b.brick.box(face,side*1.52,-.411,-1.235,.227,3.251,.226,brick);
  S.contact?.box(...at(face,side*1.52,-.411,-1.235),face.h,.227,.226,3.251,'lenina-porch');
  box(side*1.52,-.228,-1.235,.321,.495,.344,stone);
  box(side*1.52,2.66,-1.235,.338,.144,.358,seal)
 }
 box(0,.067,-.265,.082,2.399,.082,seal);
 box(0,-.49,-.901,3.611,.604,1.84,stone);S.contact?.walkQuad(S,S.idx.length-36);
 // A short footpath bridges the existing setback, below the sill.
 const toe=world.route.at(world.route.past(face.x,face.z).s,-15.86);
 const foot=(d,s)=>{
  const x=toe.x*(1-s)+(face.x-1.72*face.fx)*s+d*face.rx;
  const z=toe.z*(1-s)+(face.z-1.72*face.fz)*s+d*face.rz;
  return [x,Math.max(world.paving(x,z)+.106,world.ground(x,z)+.066),z]
 };
 for(let i=0;i<8;i++){
  const a=i/8,c=(i+1)/8;
  b.sidewalk.quad(foot(-1.07,a),foot(-1.07,c),foot(1.07,c),foot(1.07,a),world.winter?0xe5e8eb:0xb4afa3,[0,i/3,.54,(i+1)/3])
 }
 box(0,2.725,-.781,3.955,.194,2.024,oak);
 pediment(b,face,0,2.861,-1.768,4.078,1.846,rust,0x82381e);
 box(0,2.984,-1.831,2.109,.35,.148,seal);
 for(const d of [-1,1]){
  const a=at(face,2.15*d,2.837,-1.936),c=at(face,0,4.823,-1.936);
  const u=at(face,0,4.823,2.645),v=at(face,2.15*d,2.837,2.645);
  S.quad(...(d>0?[a,v,u,c]:[a,c,u,v]),roof);
  S.rod(a,c,.105,world.winter?roof:0xbf562c,5);S.rod(a,v,.091,oak,4)
 }
}
export function makeLenina(world,b,g,index){
 districts(world,b,g,index,facade,(world,b,g,o,c)=>{
  footprint(world,b,o,c[1],0x666462);
  if(o.id===830618312)return amurskiy(b,g,o,c[1]);
  if(o.id===103155558)return bankWing(world,b,g,o,c[1]);
  if(o.id===-15966824){
   artMuseum(world,b,g,o,c[1]);
   for(const e of o.edges.slice(2))frontSide(world,b,g,o,c,e);
   return
  }
  for(let e of o.edges)frontSide(world,b,g,o,c,e);
  accents(world,b,g,o,c)
 })
}
