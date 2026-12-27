import {at} from './mesh.js';
import {band,tint,pin,frame,ball,steps,sign} from './city-parts.js';
import {districts,footprint,drain,storey,roofHip} from './city-parcels.js';
import {windowBay,ogee,pediment,balcony,shop,pane} from './city-windows.js';
import {accents} from './city-porticos.js';
// Street elevations observed along Lenina. Entries are in walking order on
// each side of the street. The two schools are multipolygons in OSM.
// levels, parapet, pitch, upper and lower colours, window type, details
const civic=0xf6ebd9;
const facade={
 80927093:[4,16.3,3.98,0xe5ddd2,0xcac0ad,'bay',{rust:1}],
 80927151:[2,10.1,3.44,0xd3cfc6,0xc6bdb2,'arch',{rust:1,hip:1,trim:0xf8f5e9}],
 80238954:[4,16.7,3.7,0xf5ebd6,0xc8bca9,'flat',{tile:true,accent:'ЕВРАЗИЯ',top:1}],
 122211151:[4,21.3,3.45,0xf3daaa,0xe8c288,'flat',{campus:1,rust:1}],
 103155576:[4,22.2,3.74,0xc4b3a2,0xac9986,'frame',{rust:2,arc:1,trim:0xeadaC4,cityHall:true}],
 103155558:[4,19.1,4.14,0xf2bc9f,0xebae8d,'bay',{rust:1,trim:0xffe6c6,base:0x85827e}],
 103155582:[4,17.1,4.02,0xf2e5d1,0xc59477,'bay',{triples:true,trim:0xfff6eb,base:0x8c715e}],
 864549674:[2,15.2,3.25,0xf3dcba,0xc47a62,'arch',{arc:2,rust:1,trim:0xffedce,university:1,hip:1}],
 '-15966824':[2,13.66,3.72,0xe9cfaf,0xe5c7a2,'arch',{rust:1,arc:1,hip:1,accent:'ХУДОЖЕСТВЕННЫЙ МУЗЕЙ'}],
 '-295951':[3,16.33,3.11,0xf6e2a5,0xc99758,'frame',{rust:1,trim:0xf7eed4,accent:'ИРКУТСКИЙ АВИАЦИОННЫЙ ТЕХНИКУМ'}],
 794343140:[2,11.86,3.1,0xb85240,0xc05e44,'rus',{trim:0xffdeb2,historic:true,arc:1,hip:1,brick:1,base:0x806059}],
 794343136:[4,17.8,3.87,0xefd09a,0xdcb380,'bay',{rust:1,bal:4,shops:['АПТЕКА ОТ СКЛАДА','РОМАШКА'],trim:0xffe6bd}],
 794343137:[4,18.3,3.67,0xecd9b2,0xb96e59,'frame',{double:1,bal:4,arc:1,shops:['ОПТИКА','СОЛИД','ЧЕБУРЕК'],trim:0xf4ddba}],
 830618290:[4,18.5,3.53,0xe9aa9e,0x686967,'bay',{corner:1,rust:1,bal:3,shops:['КОФЕЙНЯ','КНИГИ']}],
 129388645:[4,18.3,3.62,0xf4d1c5,0x53695e,'bay',{corner:1,rust:1,bal:3,shops:['ФОКС ПИЦЦА','COFFEE']}],
 129388637:[4,17.7,3.63,0xe7d2b8,0xc1a586,'bay',{rust:1,bal:3,shops:['ДИФФЕРЕНЦИАЛ']}],
 129388632:[4,17.9,3.72,0xf7e4c9,0xc6b096,'bay',{rust:1,bal:4,shops:['АРИСТОКРАТ','ИНВИТРО','LENIN STREET COFFEE']}],
 129388646:[4,17.8,3.55,0xf5e9d8,0x9b7663,'bay',{double:1,bal:4,rust:1,trim:0xf7ebd8}],
 129388638:[2,12.58,3.04,0xc3654d,0xaf5842,'rus',{brick:1,arc:2,hip:1,trim:0xf2dfc2}],
 830618309:[1,5.51,3.2,0xffddaa,0xe0c29e,'flat',{shops:['КОФЕ'],hip:1}],
 830618291:[2,11.4,3.1,0xbe5c42,0xbc6049,'rus',{sandriks:true,brick:1,hip:1,shops:['БКС','СБЕР'],trim:0xecaf88}],
 830618305:[3,14.4,3.57,0xe4c6a9,0xb3987f,'bay',{bal:4,shops:['ПОВАРЁШКА','BAIKAL LOVE'],rust:1}],
 830618312:[2,11.53,3.1,0xd2b796,0xa88a6b,'arch',{arc:1,shops:['ASADOR'],hip:1}],
 830618284:[2,11.69,3.22,0xe6d9bb,0xe2c9a6,'frame',{rust:1,arc:1,shops:['ГЛОБУС'],hip:1}],
 129207317:[3,16.89,3.62,0xe6ad9e,0xdc9988,'arch',{arc:2,rust:1,hip:1,trim:0xffeddb,bank:true}],
 129207369:[4,17.5,3.63,0xf4c0ac,0xe3aa91,'bay',{bal:4,rust:1,shops:['АПТЕКА','POP CAFE']}],
 129207342:[2,11.43,3.52,0xcbbca8,0xaa9883,'arch',{hip:1,arc:1,shops:['БЕЛЫЙ ЗОНТ']}],
 109084647:[4,17.5,4.36,0xf8d992,0xe8bf80,'bay',{bal:5,archway:1,shops:['ПОДАРКИ С БАЙКАЛА'],rust:1}],
 109084649:[3,14.9,3.11,0xf3e7d2,0xd8c6b0,'flat',{rust:1,arc:1,shops:['АПТЕКА 24','ТОЧКА БАЙКАЛА']}],
 849564001:[1,10.1,3.7,0xb25942,0xbf604b,'rus',{theatre:1,base:0x9e7662,brick:1,arc:1,trim:0xf0cd99}],
 958560502:[5,19.7,3.68,0xeddcc4,0xb65845,'bay',{bal:3,rust:1,shops:['АЛЬФА-БАНК','СЧАСТЛИВЫЙ ВЗГЛЯД','OZON','ПОЗЫ НА ЛЕНИНА']}]
};
export const leninaIds=Object.keys(facade).map(Number);
const addresses={
 103155576:['city-hall','Администрация Иркутска'],864549674:['geology','Иркутский государственный университет'],
 '-15966824':['art','Музей им. В. П. Сукачёва'],794343140:['bazanov','Базановский приют'],
 129207317:['rusbank','Русско-Азиатский банк'],849564001:['youth','ТЮЗ им. А. Вампилова']
};
function lines(b,p,l,z,h,first,details,trim,base,grand){
 const S=b.solid,W=l+.075,k=details.double?2:1,step=first*k;
 S.box(p,0,-.16,-.024,W,z+.201,.26,base);
 S.box(p,0,z-.036,-.1,W,.108,.27,tint(trim,.89));
 if(h>step+.45){
  S.box(p,0,step-.17,-.061,W,.241,.287,trim);
  if(grand)S.box(p,0,step+.048,-.116,W,.088,.368,tint(trim,.87));
 }
 S.box(p,0,h-.58,-.124,W,.312,.33,trim);
 S.box(p,0,h-.327,-.167,W+.146,.149,.639,tint(trim,.93));
 if(!grand)return;
 band(S,p,0,h-.84,-.034,l,.265,tint(trim,.72),undefined,.77);
 if(!details.tile&&!details.triples)for(let k=-l*.5+.34;k<l*.5;k+=.704)S.box(p,k,h-.79,-.116,.201,.244,.25,trim)
}
function pilaster(b,p,x,l,h,trim,style=0){
 b.solid.box(p,x,.183,-.085,l,h-.88,.228,trim);
 for(const [dy,w,H,depth] of [[.18,.18,.45,.32],[.56,.116,.14,.319],[h-.99,.13,.224,.4],[h-1.11,.042,.111,.31]]){
  b.solid.box(p,x,dy,-.124,l+w,H,depth,tint(trim,.965))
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
function frontSide(world,b,g,o,c,e){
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
 if(l<1.6)return;
 lines(b,p,l,plinth,H,low,f,trim,base,grand);
 if(grand&&f.rust){
  const step=Math.min(H-.6,f.rust===2?low+floor:low);
  for(let y=plinth+.53;y<step-.2;y+=.56){
   band(S,p,0,y,-.019,l,.03,tint(ground,.57));
   band(S,p,0,y+.031,-.018,l,.021,tint(ground,1.12))
  }
 }
 if(grand&&f.tile)for(let y=.8;y<H-.44;y+=1)band(S,p,0,y,-.017,l,.022,tint(wall,.75));
 const n=main&&f.theatre?21:Math.max(1,Math.round((l-.29)/pitch));
 const span=l/n,dx=k=>span*(k+.5)-l*.5,mid=Math.floor((n-1)/2);
 const door=main?f.bank||f.corner||f.urban?0:mid:-70;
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
  if(grand&&f.triples&&k)pilaster(b,p,x-span*.5,.436,H,trim);
  if(grand&&f.theatre&&k%3===0&&k>0)pilaster(b,p,x-span*.5,.655,H,tint(ground,1.14),1);
  if(grand&&f.university&&k&&k%6===0)pilaster(b,p,x-span*.5,.568,H,trim,1);
  const passage=main&&f.archway&&k===mid;
  if(passage)arcade(b,p,x,.02,3.8,3.055,low,trim);
  const entry=k===door&&!f.theatre&&!f.cityHall&&!f.archway;
  for(let v=0;v<levels;v++){
   const height=plinth+v*floor,upper=height+floor;
   if(passage&&v<2)continue;
   if(!v&&front&&(f.shops||entry)){
    const shopWidth=Math.min(span*(f.shops?.866:.602),4.3);
    const shopHeight=Math.min(3.24,low-.88);
    shop(b,p,x,entry?.09:.26,-.013,shopWidth,shopHeight,k,entry||k%7===1&&!!f.shops);
    if(f.arc)ogee(S,p,x,shopHeight*.91,-.226,shopWidth*.512,.57,.17,trim,14,true);
    continue
   }
   if(!v&&main&&f.cityHall&&Math.abs(x)<4.12)continue;
   if(!v&&main&&f.theatre&&Math.abs(x)<6.13)continue;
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
  let x=l*((k+.5)/f.shops.length-.5),y=Math.min(low-.43,3.741);
  let fill=({'АЛЬФА-БАНК':'#a83227','АПТЕКА':'#237846','АПТЕКА 24':'#096e49','СБЕР':'#1e7543','OZON':'#265da1','ИНВИТРО':'#237885','ОПТИКА':'#742724','ФОКС ПИЦЦА':'#9e3022'})[text]||'#2e302e';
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
export function makeLenina(world,b,g,index){
 districts(world,b,g,index,facade,(world,b,g,o,c)=>{
  footprint(world,b,o,c[1],0x666462);
  for(let e of o.edges)frontSide(world,b,g,o,c,e);
  accents(world,b,g,o,c)
 })
}
