import {fitRoof,supported} from './roof-plan.js';
// First row of Gorkogo Street. The footprints, street numbers and shop
// locations are mapped. Individual trims, roof pitches and the small yards
// are reconstructions. Keep all geometry in the streamed street batches.
import {at,normal} from './mesh.js';
import {desktopTier} from './desktop-quality.js';
import {clamp} from './route.js';
import {survey,footprint,storey,roofHip,drain,addressPlate} from './city-parcels.js';
import {windowBay,shop,pane} from './city-windows.js';
import {frame,band,steps,sign,tint} from './city-parts.js';

const blue=0x456582,teal=0x366351,wine=0x763636,steel=0x575958,alum=0x969da0;
const honey=0xd09c66,cedar=0xb17b53,timber=0x8c644d,warm=0xead8b1,silver=0xb9c6bf;
const ivory=0xe6e1d3,pine=0x67452e,stone=0x8f8c82,grey=0x686865;
const shops={
 // Primary roof hue, body tone, levels, fascia, number, language of the facade.
 519206561:[blue,silver,1,'','','workshop'],
 519206560:[blue,warm,2,'АЛАНИЯ','5В','inn'],
 519206558:[blue,cedar,1,'','','chalet'],
 519206557:[teal,0xd3c2a8,2,'','','lodge'],
 519206555:[blue,0xc0ad8e,1,'АЛАНИЯ','','cafe'],
 519206554:[wine,timber,2,'МАЛИНОВКА','','lodge'],
 519206552:[alum,0xabad99,1,'','','workshop'],
 519206547:[steel,cedar,2,'','','chalet'],
 519206545:[teal,silver,2,'','','lodge'],
 519206544:[wine,honey,1,'','','izba'],
 519206541:[steel,cedar,1,'','','izba'],
 519206539:[teal,0xceb894,2,'','1А','inn'],
 519206537:[steel,0xd8c6a9,2,'ЧЕМОДАН','','cafe'],
 519206535:[0x774f4e,0x604739,1,"ARTIN’S WINE",'','cafe'],
 519206531:[wine,honey,1,'','','chalet'],
 519206529:[teal,cedar,2,'ПРОШЛЫЙ ВЕК','','lodge'],
 519206526:[wine,pine,1,'БАЙКАЛЬСКИЕ СУВЕНИРЫ','','cafe'],
 519206525:[steel,honey,2,'ВЕЛЕС','','lodge'],
 519206524:[alum,0x977559,1,'','1','izba'],
 925873482:[steel,0x9c6c47,1,'','','chalet'],
 980103771:[teal,honey,2,'','5','lodge'],
 519206521:[wine,0xd2c7af,1,'НИКА','','cafe'],
 925874658:[blue,0x907c67,1,'','','izba'],
 925874659:[alum,0x9c7658,1,'','11','izba'],
 925874660:[steel,0xddd0b9,2,'','13','inn'],
 879815093:[steel,cedar,3,'ОБЕРЕГ','19','obereg'],
 1191779704:[alum,warm,2,'','','inn'],
 1191779705:[wine,timber,2,'','','lodge'],
 519206520:[teal,0xc18a60,1,'ПЛОВ И ПОЗЫ','','cafe'],
 793644857:[teal,silver,1,'','','izba'],
 // Ostrovskogo 1. OSM 793644853, POI 3662533660.
 793644853:[teal,0xd3af7b,1,'','1','garden'],
 907753041:[steel,honey,1,'ПОДЛЕМОРЬЕ','31','lodge'],
 793644855:[wine,cedar,2,'','31Б','lodge'],
 1419344938:[teal,0x9a704e,1,'','','izba'],
 1419344940:[teal,cedar,1,'','33','chalet'],
 1419344941:[teal,0xa38061,1,'','35','izba'],
 1419344942:[alum,0x43634a,1,'','37','izba'],
 210754630:[steel,honey,1,'','39','izba'],
 210754610:[teal,0x9f7158,1,'','41','chalet'],
 210754613:[alum,silver,1,'','','workshop'],
 1419344943:[blue,timber,1,'','43','izba'],
 210754623:[alum,0xa1866c,1,'','45','izba'],
 1419344944:[wine,0xa18b69,1,'','47А','chalet'],
 210754612:[steel,0xd3d6c3,2,'ПОЧТА   РОССИИ','49','post'],
 303436704:[steel,0xb19973,1,'','47','workshop'],
 210754616:[teal,honey,1,'SHAMAN STONE','59А','cafe'],
 519206519:[wine,cedar,1,'ЭТНОСУВЕНИРЫ','','cafe'],
 210754643:[teal,0xb68765,1,'','','izba'],
 // Gorkogo 69, OSM wood. Archive and current school directories disagree.
 418577797:[steel,0xba9276,2,'','69','timber'],
 418577798:[steel,cedar,1,'','','cafe'],
 418577802:[blue,0xa1785a,1,'','','chalet'],
 418577800:[alum,cedar,1,'','','chalet']
};
export const cottageIds=new Set(Object.keys(shops).map(Number));

// Gorkogo 49, post office 664520. The two rows have different spacing.
// Fit the photographed off-centre approach to the existing game plinth.
function postOfficeFront(b,g,o,H,base,story){
 const {p,l}=o.main,B=b.solid,M=b.metal,wall=0xe6e5dc,white=0xf1f1ec;
 const navy=0x284979,trim=0x576478,cap=o.snow?0xf1f4f7:0x9ca8af;
 const door=l*.085,belt=base+story+.62;
 band(b.concrete,p,0,-.8,0,l,.81+base,stone,[0,0,l/2.5,.51]);
 band(B,p,0,base,0,l,H-base,wall);
 for(let y=base+.214;y<H-.01;y+=.214)band(B,p,0,y,-.008,l,.014,0xc0c1ba);
 B.box(p,0,belt,-.154,l+.31,.153,.44,cap);
 B.box(p,0,H-.21,-.117,l+.26,.14,.417,white);
 const opening=(x,y,w,h,i)=>{
  band(B,p,x,y,-.025,w+.17,h+.18,trim);
  band(B,p,x,y+.05,-.042,w+.08,h+.093,white);
  band(B,p,x,y+.1,-.059,w,h,i%3===0?0x8094a1:0x718493);
  band(B,p,x,y+.1,-.07,w,h*.79,0x596f7d);
  B.box(p,x,y,-.099,w+.21,.066,.213,o.snow?white:0xb6c1c6)
 };
 for(let i=0;i<9;i++)opening((i-4)*l*.104,belt+.327,1.016,1.989,i);
 for(const [i,t] of [-.371,-.214,-.089,.197,.31,.422].entries())
  opening(t*l,base+.72,.914,1.669,i);
 // Glazed door, narrow flat hood and the independent sign to its right.
 B.box(p,door,base,-.101,1.531,2.573,.22,white);
 B.contact?.box(...at(p,door,base,-.101),p.h,1.531,.22,2.573,'post49-door');
 band(B,p,door,base+.18,-.226,1.331,2.264,0x495d6e);
 band(B,p,door+.31,base+.178,-.24,.069,2.27,white);
 band(B,p,door,base+2.013,-.24,1.34,.067,white);
 M.box(p,door+.199,base+.87,-.277,.044,.341,.074,steel);
 B.box(p,door,base+2.754,-.852,2.963,.127,1.803,cap);
 B.box(p,door,base+2.731,-1.747,2.991,.123,.068,navy);
 for(const k of [-1,1]){
  const x=door+k*1.114;
  M.rod(at(p,x,base+2.09,-.054),at(p,x,base+2.776,-1.385),.039,white,6)
 }
 const sx=.303*l,sy=belt-.648;
 B.box(p,sx,sy-.292,-.087,3.98,.584,.148,navy);
 sign(g,p,sx,sy,-.172,3.856,.548,'ПОЧТА РОССИИ','#f8f8f7','','700 101px Arial',3);
 addressPlate(b,g,p,door-1.42,2.48,-.088,o.address);
 // The photograph gives the rail pair, not a surveyed grade. Tie the
 // open end to yard() and the flat landing to the threshold. Only the
 // actual top faces support feet. No collider spans the opening.
 const run=3.79,pad=1.226,r=1.098,low=-.124-run*.003+.007;
 const floor=o.snow?0xd4dce4:0x94938d;
 const L=door-r,R=door+r;
 const A=at(p,L,low,-run),D=at(p,R,low,-run),C=at(p,R,base,-pad),E=at(p,L,base,-pad);
 B.quad(A,D,C,E,floor);
 B.contact?.stepTop(B,B.idx.length-6);
 B.quad(at(p,L,-.4,-run),A,E,at(p,L,-.4,-pad),stone);
 B.quad(at(p,R,-.4,-pad),C,D,at(p,R,-.4,-run),stone);
 B.box(p,door,-.4,-pad/2,r*2,base+.4,pad,floor);
 B.contact?.stepTop(B);
 for(const x of [L,R]){
  const rail=(t,y)=>at(p,x,base+(low-base)*Math.max(0,(t-pad)/(run-pad))+y,-t);
  for(const [from,to,n] of [[.055,pad,6],[pad,run,13]]){
   for(const h of [.119,.984])
    M.rod(rail(from,h),rail(to,h),.037,navy,6);
   for(let j=0;j<n;j++){
    const t=from+(to-from)*j/n;
    M.rod(rail(t,j?.11:-.05),rail(t,.992),j?.017:.042,navy,5)
   }
  }
  M.rod(rail(run,-.126),rail(run,1.01),.043,navy,6)
 }
 // Preserve the ten seeded shop/window variants consumed by front().
 for(let j=0;j<10;j++)o.rnd()
}

function gallery(b,p,y,w,n,trim,snow){
 const B=b.solid,c=0x65402a,h=1.016;
 B.box(p,0,y-.197,-.72,w+.468,.215,1.52,c);
 B.box(p,0,y+.016,-.81,w+.268,.044,1.38,snow?0xe6ecf1:0x9f7756);
 B.box(p,0,y+h,-1.415,w+.32,.114,.158,snow?0xf0f0ef:trim);
 B.box(p,0,y+.18,-1.415,w+.32,.085,.097,trim);
 for(let i=0;i<=n;i++){
  const x=(i/n-.5)*w;
  B.box(p,x,y-.34,-1.41,.18,1.56,.183,trim);
  if(i===n)continue;
  const r=x+w/n;
  for(let side of [-1,1]){
   const [u,v]=side>0?[x,r]:[r,x];
   B.rod(at(p,u,y+.222,-1.42),at(p,v,y+h-.05,-1.42),.056,trim,4)
  }
  for(const z of [.14,.27,.39,.61,.73,.86]){
   const u=x+w/n*z;
   B.box(p,u,y+.244,-1.385,.057,.774,.057,c)
  }
 }
 for(const a of [-1,1])for(const h of [.21,1.03])B.box(p,a*w*.5,y+h,-.67,.11,.1,1.42,trim)
}

function peak(b,p,l,H,run,rise,color,trim,roof,snow,attic){
 const B=b.solid,r=l/2+.427,P=at(p,0,H+rise),left=at(p,-r,H),right=at(p,r,H);
 B.tri(left,right,P,color,undefined,[-p.fx,0,-p.fz]);
 for(let i=1;i<rise/.204;i++){
  const y=i*.204,w=(1-y/rise)*2*r;
  band(B,p,0,H+y,-.017,w,.011,tint(color,.44))
 }
 if(attic&&rise>1.92){
  windowBay(b,p,0,H+.252,-.049,Math.min(l*.23,1.31),Math.min(1.37,rise*.52),'izba',3,trim,true)
 }else if(rise>1){
  B.box(p,0,H+.38,-.035,.535,.365,.096,0x453832);
  for(let k=0;k<4;k++)band(B,p,0,H+.397+k*.084,-.09,.472,.034,trim)
 }
 for(const a of [-1,1]){
  const e=at(p,r*a,H,-.456),top=at(p,0,H+rise,-.456);
  B.rod(e,top,.126,trim,4);
  B.rod(at(p,r*a,H,-.48),at(p,r*a,H,run+.53),.083,trim,5);
  B.quad(e,top,at(p,0,H+rise,run+.487),at(p,r*a,H,run+.487),snow?0xf0f3f5:roof);
  if(!snow)for(let z=.12;z<run;z+=.91)
   B.rod(at(p,r*a,H+.03,z),at(p,0,H+rise+.03,z),.023,tint(roof,.792),4)
 }
 B.rod(at(p,0,H+rise,-.52),at(p,0,H+rise,run+.55),.087,snow?0xedeef1:roof,5)
}

// Gorkogo 19. Photo-based proportions within the existing mapped facade.
// Keep the two pairs of balconies separate from the glazed stair bay.
function oberegFront(b,g,o,H,base,story){
 const {p,l}=o.main,B=b.solid,wood=0x9b5635,dark=0x57321e,cap=o.snow?0xe8eff4:steel;
 const half=l*.207,wing=l*.5-half,cx=half+wing*.5,first=base+story;
 const log=(x,y,z,u,v,t,r,c=wood)=>B.rod(at(p,x,y,z),at(p,u,v,t),r,c,8);
 const glass=(x,y,z,w,h,n)=>{
  band(B,p,x,y,z,w+.22,h+.22,dark);
  band(B,p,x,y+.11,z-.015,w,h,0x44647a);
  band(B,p,x,y+.11+h*.61,z-.022,w,h*.39,0x7896a9);
  for(let i=1;i<n;i++)band(B,p,x+w*(i/n-.5),y+.11,z-.041,.099,h,dark);
  band(B,p,x,y+.11+h*.61,z-.047,w,.083,dark)
 };
 const gable=(y,r,rise,z,t,glazed)=>{
  const face=[-p.fx,0,-p.fz],front=z+.19;
  B.tri(at(p,-r,y,front),at(p,r,y,front),at(p,0,y+rise,front),glazed?0x7094a9:wood,undefined,face);
  for(const a of [-1,1]){
   const [u,v]=a<0?[-r,0]:[0,r],h=a<0?y:y+rise,k=a<0?y+rise:y;
   B.quad(at(p,u,h,z),at(p,v,k,z),at(p,v,k,t),at(p,u,h,t),cap);
   log(u,h,z,v,k,z,.127,dark)
  }
  B.box(p,0,y-.16,(z+t)/2,2*r,.18,t-z,dark);
  if(glazed)band(B,p,0,y,front-.025,.22,rise,dark);
  else for(let h=.2;h<rise;h+=.21)band(B,p,0,y+h,front-.02,2*r*(1-(h+.02)/rise),.02,dark)
 };
 band(b.concrete,p,0,-.8,0,l,.81+base,stone,[0,0,l/2.5,.51]);
 storey(b,p,l,base,H-base,'log',wood,.95);
 B.box(p,0,first-.24,-.48,2*half,H-first+.24,1.02,dark);
 storey(b,p,2*half,first-.19,H-first+.19,'log',wood,.96,0,-1);
 glass(-half*.59,first+.23,-1.03,1.64,H-first-.86,2);
 band(B,p,-half*.59,first+story,-1.09,1.75,.15,dark);
 for(const a of [-1,1]){
  const x=a*cx;
  glass(x,base+.14,-.045,wing-.98,2.38,4);
  glass(a*2.7,base+.14,-.045,1.94,2.29,2);
  for(const edge of [half+.1,l*.5-.24]){
   const d=a*edge;
   log(d,first-.26,-1.35,d,H,-1.35,.17);
   B.box(p,d,H-.22,-.76,.36,.19,1.56,dark)
  }
  const joint=a*(half-.16);
  B.box(p,joint,first,-1.065,.247,H-first,.166,dark);
  for(let y=first+.025;y<H-.1;y+=.266){
   const rim=t=>at(p,joint+.124*Math.cos(t),y+.124*Math.sin(t),-1.153);
   for(let i=0;i<6;i++)B.tri(rim(0),rim((i+1)*Math.PI/4),rim((i+2)*Math.PI/4),0xb47c50,undefined,[-p.fx,0,-p.fz])
  }
  for(let j=1;j<=2;j++){
   const y=base+j*story;
   if(a>0)glass(half*.61,y+.53,-1.03,1.35,2.29,2);
   glass(x,y+.13,-.05,wing-1.42,2.47,4);
   B.box(p,x,y-.208,-.71,wing,.22,1.52,dark);
   B.box(p,x,y+.01,-.71,wing,.052,1.52,o.snow?ivory:cedar);
   for(const h of [.3,.67,1.045]){
    log(x-wing*.49,y+h,-1.35,x+wing*.49,y+h,-1.35,.094,o.snow&&h>1?ivory:wood);
    for(const k of [-1,1]){
     const d=x+k*(wing*.5-.18);
     log(d,y+h,-1.35,d,y+h,0,.088)
    }
   }
   log(x,y,-1.35,x,y+1.09,-1.35,.108,dark)
  }
  log(a*2.73,-.44,-2.27,a*2.73,3.17,-2.27,.166)
 }
 gable(H,half+.28,2.94,-1.58,7.02,true);
 gable(3.21,3.87,1.64,-2.71,.04,false);
 B.box(p,0,base,-.103,2.22,2.55,.238,dark);
 B.contact?.box(...at(p,0,base,-.103),p.h,2.22,.238,2.55,'obereg-door');
 glass(0,base+.04,-.23,1.92,2.21,2);
 steps(b,p,0,-.136,-2.05,3,1.56,base+.136,4,o.snow);
 B.box(p,0,-.32,-.24,3,base+.32,.5,o.snow?0xc1c4c6:stone);
 B.contact?.stepTop(B);
 drain(b,p,l*.5-.25,H,-.216,grey);
 addressPlate(b,g,p,-half+.06,2.28,-.109,o.address);
 const h=base+story*2+.52;
 B.box(p,-cx,h-.486,-1.556,4.35,.972,.139,0xe3c48e);
 sign(g,p,-cx,h,-1.638,4.17,.883,'ОБЕРЕГ','#4b291b','','700 95px Georgia',4);
 sign(g,p,0,3.827,-2.559,3.01,.78,'КАФЕ','#ffebbb','','700 105px Arial');
 // Keep the side windows, roof and chimney on the same seeded sequence.
 for(let k=0;k<15;k++)o.rnd()
}

function front(b,g,o,e,cfg,H,base,story){
 const [roof,wall,n,title,no,kind]=cfg,{p,l}=e,B=b.solid;
 const main=e===o.main,street=e.front||e.alignment>-.17&&e.setback<28;
 if(main&&o.id===210754612)return postOfficeFront(b,g,o,H,base,story);
 const inn=kind==='inn'||kind==='post'||kind==='workshop',logs=!inn,privateHome=kind==='izba'||kind==='chalet';
 const obereg=kind==='obereg',galleryFloor=main&&n>1&&(kind==='lodge'||obereg)&&e.setback>7.5;
 const trim=obereg?0x683f26:o.id%5===1?0xb7d8d1:o.id%4?ivory:0x708e8f;
 const facade=kind==='post'?'brick':logs?'log':'lime';
 const count=Math.max(1,Math.round(l/(obereg?4.219:privateHome?2.54:3.52))),pitch=l/count;
 const door=Math.min(count-1,obereg?Math.floor(count*.5):kind==='post'?1:privateHome?count-1:o.id%count);
 const shopfront=title&&main||obereg&&street&&e.l>7;
 const depth=e.setback-5.31;
 const view=obereg?'new':inn?'flat':kind==='lodge'?'chocolate':o.id%3===0?'siberian':'izba';
 band(b.concrete,p,0,-.8,0,l,.81+base,stone,[0,0,l/2.5,.51]);
 storey(b,p,l,base,H-base,facade,wall,street?.95:.76);
 if(!street&&Math.abs(e.alignment)>.72||l<1.6)return;
 if(logs&&l>3){
  for(const a of [-1,1]){
   const x=a*(l*.5-.147);
   B.box(p,x,base,-.065,.194,H-base,.174,tint(wall,.71));
   if(main||l>=7)for(let k=base+.119;k<H-.1;k+=.257){
    const t=(k-base)*31.83;
    B.rod(at(p,x,k,-.01),at(p,x,k,-.185-.065*Math.sin(t)),.114,0xb58860,7,.108)
   }
  }
 }else{
  for(const a of [-1,1])B.box(p,a*(l*.5-.102),base,-.027,.206,H-base,.093,trim)
 }
 for(let floor=0;floor<n;floor++){
  const y=base+story*floor;
  if(floor)B.box(p,0,y-.097,-.04,l+.21,.159,.217,inn?trim:pine);
  for(let i=0;i<count;i++){
   const x=(i+.5-count*.5)*pitch,k=Math.floor(o.rnd()*9),entry=main&&i===door&&floor===0&&l>3.512;
   if(shopfront&&!floor){
    shop(b,p,x,y+.017,-.022,Math.min(pitch-.388,entry?2.17:3.456),obereg?2.536:2.271,k,entry,pine);
   }else if(entry){
    const w=1.054;
    B.box(p,x,y,-.089,w+.212,2.184,.162,trim);
    B.box(p,x,y,-.191,w,2.045,.074,pine);
    if(y<1.5)B.contact?.box(...at(p,x,y,-.159),p.h,w,.279,2,'lake-door');
    pane(b,p,x,y+1.134,-.235,.765,.753,view,k,.76);
    B.box(p,x,y+.18,-.247,.78,.739,.038,0x865538);
    b.metal.box(p,x+.343,y+.849,-.277,.044,.276,.041,0xc0ad8e);
    B.box(p,x,y+2.285,-.666,w+.809,.137,1.58,o.snow?ivory:roof);
    for(let a of [-1,1])B.rod(at(p,x+a*.75,y+1.7,-.047),at(p,x+a*.75,y+2.29,-1.34),.043,pine,4)
   }else if(pitch>1.3){
    const w=Math.min(pitch*.626,obereg?2.825:privateHome?1.27:1.757);
    const tall=galleryFloor&&floor&&i%2===0;
    const h=tall?2.302:obereg?2.031:privateHome?1.384:1.491;
    const bottom=y+(tall?.128:privateHome?.823:.715);
    windowBay(b,p,x,bottom,-.044,w,h,view,k,trim,main&&kind!=='workshop',.943);
    if(w>1&&privateHome&&main){
     B.box(p,x,bottom+h+.33,-.174,w+.239,.076,.163,trim);
     for(const a of [-1,1]){
      B.box(p,x+(w*.5+.092)*a,bottom-.182,-.159,.088,.356,.108,trim);
      B.box(p,x+a*(w*.5-.068),bottom+h+.321,-.162,.097,.192,.086,trim)
     }
    }
    if(tall)B.box(p,x,bottom-.064,-.208,.072,h+.078,.095,trim)
   }
   if(entry&&depth>1.26){
    const run=Math.min(1.59,depth-.39);
    steps(b,p,x,-.136,-run-.373,shopfront?2.58:1.621,run,.136+base,Math.max(2,Math.round(base/.16)),o.snow);
    B.box(p,x,-.11,-.23,shopfront?2.58:1.621,.109+base,.515,stone)
   }
  }
  if(galleryFloor&&floor>0)gallery(b,p,y,l-.317,count,obereg?0x784c31:trim,o.snow)
 }
 if(!main)return;
 if(l>5.32)drain(b,p,l*.5-.33,H,-.216,grey);
 if(no&&l>3.31)addressPlate(b,g,p,-l*.5+.65,2.28,-.291,no);
 if(kind==='garden'){
  const x=(door+.5-count*.5)*pitch,h=base+story-.328;
  B.box(p,x,h-.327,-.254,4.55,.654,.122,teal);
  sign(g,p,x+.25,h,-.33,3.682,.534,'СОЛНЫШКО','#fff1c8');
  // Small carved sun on the entrance fascia, in the same facade batch.
  const a=x-1.815;
  for(let i=0;i<8;i++){
   const k=i*Math.PI/4,v=Math.cos(k),u=Math.sin(k);
   B.rod(at(p,a+v*.176,h+u*.176,-.352),at(p,a+v*.268,h+u*.268,-.352),.021,0xffd06a,4)
  }
  B.rod(at(p,a,h,-.325),at(p,a,h,-.363),.14,0xffd06a,9)
 }
 if(o.id===1419344943){
  const u=l*.5-.727;
  B.box(p,u,1.44,-.177,.956,1.119,.135,0x393133);
  sign(g,p,u,2.06,-.251,.877,.231,'ПРОТОИЕРЕЮ','#e0c895');
  sign(g,p,u,1.81,-.251,.892,.244,'Н. ОБУХОВУ','#e0c895')
 }
 if(title){
  const W=Math.min(l-.63,title.length*(obereg?.846:.614)+1.234),h=obereg?.856:.616;
  const front=galleryFloor?-1.553:-.37,level=base+story-(galleryFloor?.131:.492);
  const c=kind==='post'?0x225498:obereg?0x623221:o.id===519206554?0x8e3835:0x413b32;
  B.box(p,0,level-h*.5,front,W+.091,h+.08,.133,c);
  sign(g,p,0,level,front-.073,W,h,title,'#faecc3','','700 91px Georgia',4);
  if(obereg){
   const q=frame(p,-l*.42,0,-1.039,1.08);
   B.box(q,0,2.634,-.085,2.29,.739,.235,0x5f3221);
   sign(g,q,0,3.019,-.213,2.225,.711,'КАФЕ','#ffde96','','700 103px Georgia')
  }
 }
}

// Gorkogo, the gated yard beside the small U Ozera hotel. Three adjacent
// 2026 panoramas show a closed decorated pair, wicket and garage; the
// separate hotel driveway farther east is open. No source pixels or logo.
function ozeraEntry(world,b){
 const r=world.route,S=b.solid,M=b.metal,snow=world.winter;
 const A=68692.80,B=68697.07,C=68698.28;
 // Positions triangulated from street level. Top and small details estimated.
 const lateral=s=>-10.38+.054*(s-A);
 // Grounded explicitly at the three posts: avoid an uphill floating gate.
 const nodes=[68685.7,A,B,C,68708.82].map(s=>{
  const q=r.at(s,lateral(s)),p=r.past(q.x,q.z,s);
  return [s,world.contactGround(q.x,q.z,p)]
 });
 const G=s=>{
  const j=Math.max(0,Math.min(nodes.length-2,nodes.findIndex(n=>s<=n[0])-1));
  if(s<=nodes[0][0])return nodes[0][1];if(s>=nodes.at(-1)[0])return nodes.at(-1)[1];
  const [a,y]=nodes[j],[k,z]=nodes[j+1];return y+(z-y)*(s-a)/(k-a)
 };
 const P=(s,y,v=0)=>{const q=r.at(s,lateral(s)+v);return [q.x,G(s)+y,q.z]};
 const face=(batch,a,z,y,h,v,col,uv)=>batch.quad(P(a,y,v),P(z,y,v),P(z,h,v),P(a,h,v),col,uv);
 const panel=(a,z,lo,hi,th,col)=>{
  face(S,a,z,lo,hi,th,col);face(S,z,a,lo,hi,-th,col);
  S.quad(P(a,hi,th),P(z,hi,th),P(z,hi,-th),P(a,hi,-th),col);
  for(const [s,t] of [[a,th],[z,-th]])S.quad(P(s,lo,-t),P(s,lo,t),P(s,hi,t),P(s,hi,-t),col)
 };
 // Brick joints come from the existing tiling brick atlas, not new textures.
 const post=s=>{
  const e=.16,h=2.19,brick=0xb15b3c;
  face(b.brick,s-e,s+e,-.15,h,e,brick,[0,0,.13,.875]);
  face(b.brick,s+e,s-e,-.15,h,-e,brick,[0,0,.13,.875]);
  for(const side of [-1,1]){const n=s+e*side;b.brick.quad(P(n,-.15,e*side),P(n,-.15,-e*side),P(n,h,-e*side),P(n,h,e*side),brick,[0,0,.13,.875])}
  let q=r.at(s,lateral(s));q.y=G(s);S.box(q,0,h-.05,0,.37,.11,.37,snow?0xc1bcb3:0x8e4a39);
  S.box(q,0,h+.06,0,.245,.09,.245,0xa5573d);
  S.contact?.box(q.x,q.y-.13,q.z,q.h,.32,.32,h+.27,'ozera-brick-pier')
 };
 for(const s of [A,B,C])post(s);
 const black=0x343632,rail=0x393a34,gold=0xc1a06b;
 // Flat ribbons: readable at normal driving distance without extra draw calls
 // or individual colliders on the ornament. The grille at the top is open.
 const stroke=(a,y,z,h,w,col,v=.052)=>{
  const dx=z-a,dy=h-y,l=Math.hypot(dx,dy);if(l<.0001)return;
  const u=-dy/l*w*.5,e=dx/l*w*.5;
  S.quad(P(a-u,y-e,v),P(z-u,h-e,v),P(z+u,h+e,v),P(a+u,y+e,v),col)
 };
 const leaf=(cx,cy,L,W,ang)=>{
  const c=Math.cos(ang),k=Math.sin(ang),map=(x,y)=>[cx+x*c-y*k,cy+x*k+y*c];
  const q=[map(0,0),map(L*.48,W),map(L,0),map(L*.51,-W)];
  for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4];stroke(...a,...b,.024,gold)}
 };
 const grille=(a,z,wicket)=>{
  const lo=.065,top=1.69,upper=2.015;
  panel(a,z,lo,top,.044,black);
  const mid=(a+z)*.5;
  for(const y of [top+.017,upper])stroke(a,y,z,y,.034,rail,.044);
  const bays=Math.ceil((z-a)/.19);
  for(let i=0;i<bays;i++){const u=a+(z-a)*i/bays,e=a+(z-a)*(i+1)/bays;stroke(u,top,e,upper,.015,rail,.039);stroke(u,upper,e,top,.015,rail,.039)}
  if(!wicket){
   for(let j=0;j<8;j++)leaf(mid,.86,j%2?.25:.35,.049,j*Math.PI/4);
   for(let sign of [-1,1]){const x=mid+sign*(z-a)*.417;
    for(const [y,k] of [[.16,1],[1.56,-1]]){stroke(x,y,x-sign*.143,y+k*.174,.023,gold);leaf(x-sign*.143,y+k*.174,.12,.028,sign>0?.25:2.9)}}
  }
  const pull=wicket?mid:mid+(mid<(A+B)*.5?1:-1)*(z-a)*.352;
  leaf(pull,.78,.139,.032,Math.PI*.5)
 };
 const h=(A+B)*.5;grille(A+.161,h-.009,false);grille(h+.009,B-.161,false);grille(B+.161,C-.161,true);
 for(const [a,z] of [[A+.16,B-.16],[B+.16,C-.16]])S.contact?.edge(P(a,.034),P(z,.034),.047,2.0,'ozera-closed-entry');
 // Low garage immediately to the west: double brown doors, a near-black
 // pedestrian door and shallow burgundy canopy. Not a new walk-through.
 const start=68685.70,end=A-.16,brick=0xa85c41;
 face(b.brick,start,end,-.15,2.72,-.04,brick,[0,0,(end-start)/2.74,1.08]);
 const doorA=68687.82,doorB=68691.56;
 for(const [a,z] of [[doorA,(doorA+doorB)*.5-.015],[(doorA+doorB)*.5+.015,doorB]])panel(a,z,.03,2.39,.029,0x645d51);
 panel(68686.03,68687.02,.04,2.27,.032,0x373a35);
 S.quad(P(start-.14,2.73,.27),P(end+.05,2.73,.27),P(end+.05,2.92,-3.04),P(start-.14,2.92,-3.04),snow?0xdbdfe3:0x7d4742);
 face(S,start-.13,end+.05,2.63,2.74,.27,0x753f38);
 S.contact?.edge(P(start,-.02),P(end,-.02),.085,2.77,'ozera-garage');
 // The brown screen ends before the neighbouring open hotel entry.
 const west=C+.16,east=68708.82;panel(west,east,-.09,1.86,.064,0x745246);
 for(let y=.20;y<1.88;y+=.233)face(S,west,east,y,y+.021,.072,0x61473b);
 for(const s of [68702.55,68706.28]){const q=r.at(s,lateral(s));q.y=G(s);S.box(q,0,-.08,0,.216,2.01,.22,0x8e6147)}
 S.contact?.edge(P(west,-.04),P(east,-.04),.08,1.94,'ozera-yard-screen')
}

function yard(b,o,cfg){
 const {p,l,setback}=o.main,kind=cfg[5];
 const home=kind==='chalet'||kind==='izba',special=o.id===519206554;
 if(setback<9.3||l<4.2||o.main.alignment<.83||setback>32)return;
 const depth=Math.min(15.15,setback-6.02),w=Math.min(l,19.86);
 const path=home?1.69:w-.19,center=home?l*(.5-.5/Math.max(1,Math.round(l/2.54))):0;
 const place=(d,v)=>{
  const a=at(p,center+d,0,v);
  return [a[0],p.y-.124+v*.003,a[2]]
 };
 if(!home||o.main.s>70646){
  const u=Math.min(depth,Math.max(1,(setback-5.72-.5*path*Math.abs(Math.sqrt(Math.max(0,1-o.main.alignment**2)))))/o.main.alignment);
  b.gravel.quad(place(-path*.5,-u),place(path*.5,-u),place(path*.5,0),place(-path*.5,0),o.snow?0xe8ecf1:0xc2bbb0,[0,0,path/3.2,u/3.2],[0,1,0])
 }
 if(!home&&!special)return;
 const col=special?0x406d96:o.id%3===0?0x456754:0x786152;
 // Leave the actual entrance open, even when the facade is oblique.
 const v=-Math.min(11.87,depth-.41-.5*w*Math.sqrt(Math.max(0,1-o.main.alignment**2)));
 if(v> -1.32)return;
 const B=b.solid,H=special?1.659:1.04+o.rnd()*.353;
 for(const [x0,x1] of [[-w/2,center-1.42],[center+1.42,w/2]]){
  if(x1<x0+.91)continue;
  const n=Math.ceil((x1-x0)/2.69),step=(x1-x0)/n;
  for(let i=0;i<=n;i++){
   const x=x0+step*i;
   B.box(p,x,-.412,v,.243,H+.536,.243,special?0x9c5e40:0x594738);
   B.box(p,x,H+.106,v,.292,.064,.292,o.snow?ivory:grey);
   if(i===n)continue;
   B.box(p,x+step/2,-.247,v,step,.401,.136,stone);
   B.box(p,x+step/2,.132,v,step,.777*H,.072,col);
   B.box(p,x+step/2,H*.777+.133,v,step,.048,.114,o.snow?ivory:pine);
   // The board backs and top are already continuous. A single joint
   // on the road face replaces six faces per thin decorative groove.
   const joint=tint(col,.56);
   for(let j=1;j<step/.177;j++)band(B,p,x+j*.177,.132,v-.055,.014,.776*H,joint)
  }
  B.contact?.edge(at(p,x0,-.183,v),at(p,x1,-.183,v),.078,H+.308,'yard')
 }
}
// Gorkogo 5Б, OSM 519206557: the 2026
// Yandex views show an orange-red brick two-storey shell and vivid cobalt
// folded roof, simple tall white casements; not the stock timber lodge.
// Geometry and colors are original approximations, footprint unchanged.
function alaniya5B(world,b,g,o,poly){
 const B=b.solid,M=b.metal,snow=o.snow,H=5.94,base=.295,
 brick=0xa8583d,roof=0x2353ad,coat=snow?0xdbe7f0:roof,
 detail=!world.mobile&&desktopTier===0;
 const {p,l}=o.main;
 B.contact?.house(o.id,poly,o.y-6,H+6+.08);
 footprint(world,b,o,H,coat);
 const trim=0xe5e6db;
 for(const e of o.edges){
  const q=e.p,w=e.l;
  // Drab rear wall stays economical. The road and lateral faces have the
  // same brick course texture, with only the observed tall window language.
  storey(b,q,w,base,H-base,'brick',brick,e===o.main?.99:.91);
  band(b.concrete,q,0,-.8,0,w,.8+base,0x645c54);
  if(e.alignment<-.65)continue;
  const count=e===o.main?3:2;
  for(let k=0;k<count;k++){
   if(e===o.main&&k===1)continue;
   const x=w*((k+.5)/count-.5);
   for(const y of [base+.83,base+3.45]){
    const wid=e===o.main?.95:.91,ht=1.38;
    band(B,q,x,y-.035,-.028,wid+.12,ht+.08,0x854431);
    band(B,q,x,y,-.041,wid,ht,trim);
    band(b.glass,q,x,y+.066,-.056,wid-.115,ht-.124,0x7d8f91);
    band(B,q,x-.011,y+.055,-.074,.042,ht-.11,trim);
    if(detail)band(B,q,x,y+ht*.72,-.074,wid-.118,.035,trim);
    B.box(q,x,y-.056,-.081,wid+.12,.049,.097,trim)
   }
  }
  if(e===o.main){
   // The face-on 2026 view from the lake side shows a central dark door
   // and a third white two-light window above it. A shallow brick reveal
   // suggests the central bay without moving the mapped contact envelope.
   const half=Math.min(w*.16,1.98),z=-.080;
   storey(b,q,half*2,base,H-base,'brick',brick,.965,0,z);
   for(const a of [-1,1]){
    const x=a*half,wall=b.brick;
    const A=at(q,x,base,z),C=at(q,x,H,z),D=at(q,x,H,-.002),E=at(q,x,base,-.002);
    if(a<0)wall.quad(A,C,D,E,brick,[0,0,.03,2],null,.85);
    else wall.quad(E,D,C,A,brick,[0,0,.03,2],null,.85);
   }
   const doorY=base+.025,winY=base+3.45;
   band(B,q,0,doorY,z-.012,1.29,2.18,0x5b483d);
   band(B,q,0,doorY+.025,z-.021,1.16,2.075,0x3e403d);
   band(B,q,0,doorY+.10,z-.028,.96,1.88,0x454642);
   band(B,q,0,winY-.025,z-.012,1.34,1.50,0x885039);
   band(B,q,0,winY,z-.020,1.26,1.435,trim);
   band(b.glass,q,0,winY+.067,z-.029,1.12,1.30,0x7d8f91);
   band(B,q,0,winY+.065,z-.034,.045,1.305,trim);
   band(B,q,0,winY-.032,z-.036,1.33,.052,trim);
   if(detail)drain(b,q,w*.5-.19,H,-.095,0x665d54);
  }
 }
 let run=0,left=-l/2,right=l/2;
 for(const pt of o.outline){
  const x=pt.x-p.x,z=pt.y-p.z;run=Math.max(run,x*p.fx+z*p.fz);
  left=Math.min(left,x*p.rx+z*p.rz);right=Math.max(right,x*p.rx+z*p.rz)
 }
 const w=right-left+.82,mid=(right+left)*.5;
 const roofStart=B.idx.length;
 // Dominant blue hip; a smaller gabled front fold above the left third
 // follows the distinctive silhouette seen on the first two approaches.
 roofHip(b,p,mid,H,run*.5,w,run+.86,2.77,coat,.74);
 const x=mid-w*.24,z0=-.39,zw=4.46,r=2.58,peak=H+2.42;
 const A=at(p,x-r,H+.075,z0),C=at(p,x+r,H+.075,z0),U=at(p,x,peak,z0);
 const D=at(p,x-r,H+1.57,zw),E=at(p,x+r,H+1.57,zw),V=at(p,x,H+2.65,zw);
 B.tri(A,C,U,0x603e2a,undefined,[-p.fx,0,-p.fz]);
 B.quad(A,U,V,D,coat);B.quad(U,C,E,V,coat);
 M.rod(A,U,.045,coat,4);M.rod(U,C,.045,coat,4);
 if(detail){
  for(const a of [-1,1])for(let n=1;n<5;n++){
   const h=n/5,j=H+.075+(peak-H-.075)*(1-h);
   M.rod(at(p,x+a*r*h,j,z0+.05),at(p,x+a*r*h,H+1.57+(2.65-1.57)*(1-h),zw-.04),.015,snow?0xb3c3cf:0x21498d,3)
  }
 }
 B.contact?.triangles(B,4,roofStart,B.idx.length);
 // Keep the address marker; the photographed private rental banner is not reproduced.
 addressPlate(b,g,p,l*.34,2.24,-.084,'5Б');
 // The photographed fence has a brown brick half-wall and iron oval
 // panels with dark/white successive runs; a solid dark gate remains
 // between. Restrict its approximate extent to the 5Б parcel frontage.
 // Separate from the existing 5В/5А yards and the public paved walk.
 const route=world.route,offset=-6.93,iron=0x43403e,white=0xe4e1d7,
 wall=0x674a43,pier=0x584139;
 const P=(s,h=0)=>{const a=route.at(s,offset),y=world.contactGround(a.x,a.z,route.past(a.x,a.z,s));return [a.x,y+h,a.z]};
 const cell=(from,to,paint,gate=false)=>{
  const a=P(from,-.12),c=P(to,-.12);


  const normal=[route.at(from).rx,0,route.at(from).rz];
  const face=(s,y,d)=>{const a=P(s,y),q=route.at(s);return [a[0]+q.rx*d,a[1],a[2]+q.rz*d]};
  const panel=(m,lo,hi,d,color)=>{const a=face(from,lo,d),c=face(to,lo,d),A=face(from,hi,d),C=face(to,hi,d);if(d>0)m.quad(a,c,C,A,color,[0,0,(to-from)/2.74,(hi-lo)/2.74],normal);else m.quad(c,a,A,C,color,[0,0,(to-from)/2.74,(hi-lo)/2.74])};
  const lid=(m,hi,d,color)=>m.quad(face(from,hi,-d),face(from,hi,d),face(to,hi,d),face(to,hi,-d),color,undefined,[0,1,0]);
  if(gate){panel(B,-.02,1.31,.04,0x444243);panel(B,-.02,1.31,-.04,0x444243);lid(B,1.31,.04,0x454647);}
  else{
   panel(b.brick,-.12,.58,.103,wall);panel(b.brick,-.12,.58,-.103,wall);
   lid(B,.58,.103,snow?0xb7b0aa:0x735950);
   B.contact?.edge(a,c,.105,.70,'alaniya5b-plinth');
   for(const h of [.60,1.30])M.rod(P(from,h),P(to,h),.023,paint,4);
   const count=Math.ceil((to-from)/.425);
   for(let j=0;j<count;j++){
    const u=(j+.5)/count,s=from+(to-from)*u;
    if(detail){for(let k=0;k<8;k++){
     const rim=t=>P(s+.224*Math.cos(t),.95+.30*Math.sin(t));
     M.rod(rim(k*Math.PI/4),rim((k+1)*Math.PI/4),.017,paint,4)
    }}else M.rod(P(s,.62),P(s,1.28),.018,paint,3)
   }
  }
  // Closed gate and panel are each one slender actual physics surface.
  M.contact?.edge(a,c,.073,1.45,'alaniya5b-fence');
 };
 const runs=[[68519.8,68523.35,iron],[68523.35,68526.9,iron],[68526.9,68530.5,iron,true],[68530.5,68534.05,white],[68534.05,68537.6,white],[68537.6,68541.15,white]];
 for(const [a,c,color,gate] of runs)cell(a,c,color,gate);
 for(const s of [...runs.map(v=>v[0]),runs.at(-1)[1]]){
  const q=route.at(s,offset);q.y=P(s)[1];
  B.box(q,0,-.12,0,.40,1.61,.39,pier);
  B.box(q,0,1.42,0,.54,.10,.53,snow?0xd8d9d4:0x634d46);
  if(detail){const Y=1.55;M.rod(at(q,0,Y,0),at(q,0,Y+.225,0),.108,0xe5e1d8,7,.065)}
 }
 return true;
}
export function lakeHouse(world,b,g,id,point,poly){
 if(!cottageIds.has(id))return false;
 const cfg=shops[id],[roof,wall,n,,,kind]=cfg;
 let area=0;
 for(let j=0;j<poly.length;j++){
  const [x,z]=poly[j],[u,v]=poly[(j+1)%poly.length];area+=x*v-u*z
 }
 const path=(area>0?poly.slice().reverse():poly).flat();
 const o=survey(world,[id,point.s,point.d,cfg[4],path]),{main:{p,l},rnd,snow}=o;
 if(id===519206557)return alaniya5B(world,b,g,o,poly);
 const base=(kind==='izba'?.446:.298)+rnd()*.164,story=kind==='obereg'?3.634:kind==='cafe'||kind==='inn'?3.738:3.027+rnd()*.255;
 const H=n*story+base+.259,coat=snow?0xe6ecf0:roof;
 // OSM has no storeys for this particular cafe; inferred two-storey
 // wall was up to 2 m above the actual front/side wall. Own exact body.
 // Explicit two-storey school was inferred as one storey from OSM usage.
 const ownsContact=id===519206520||id===418577797;
 // Lower roof edge remains solid at the same perimeter; the .25 m
 // cap is an eave allowance, not a second storey.
 // The school roof overhang floats above its wall edge: do not fill
 // the visible gap with a vertical collider. Its sloped roof follows TREAD.
 if(ownsContact)b.solid.contact?.house(id,poly,o.y-6,H+6+(id===418577797?.02:.25));
 footprint(world,b,o,H,coat);
 for(const e of o.edges){
  if(id===879815093&&e===o.main)oberegFront(b,g,o,H,base,story);
  else front(b,g,o,e,cfg,H,base,story)
 }
 let left=-l*.5,right=l*.5,run=0;
 for(const pt of o.outline){
  const x=pt.x-p.x,z=pt.y-p.z;
  left=Math.min(left,x*p.rx+z*p.rz);right=Math.max(right,x*p.rx+z*p.rz);
  run=Math.max(run,x*p.fx+z*p.fz)
 }
 const w=right-left,mid=(right+left)*.5;
 const rise=clamp(Math.min(w,run)*(.23+.125*rnd()),1.19,3.546);
 const fitted=!supported(o,p,mid,run*.5,w+.95,run+.896);
 const roofStart=b.solid.idx.length;
 if(fitted)fitRoof(b,o,H,rise,coat);
 else if(o.edges.length===4&&kind!=='inn'&&kind!=='post'&&l<16&&l<run*1.52){
  peak(b,p,l,H,run,rise,wall,ivory,roof,snow,kind!=='workshop');
  const q=frame(p,0,0,run,Math.PI);
  b.solid.tri(at(q,-l/2,H),at(q,l/2,H),at(q,0,H+rise),wall,undefined,[p.fx,0,p.fz])
 }else if(o.edges.length<=6&&w<1.6*l){
  roofHip(b,p,mid,H,run*.5,w+.95,run+.896,rise,coat,kind==='obereg'?.24:.694);
  if(id===519206535&&rise>2.9&&w>22&&run>11){
   // Actual 2026 Gorkogo 1G/2A: muted burgundy folded roof, dark
   // timber and one street-facing triangular roof fold. Keep the
   // mapped shell, previous contacts and rear roof. Original approximate
   // shape; no copied advertising, surveyed pitch or new path/structure.
   const V=Object.create(b.solid,{contact:{value:null}}),x=mid+w*.12,half=w*.115,
      g=Math.min(rise*.80,2.85),eave=-.448,front=eave-.034,
      end=eave+(run*.5-eave)*g/rise;
   // Central front roof plane rises linearly from eave to ridge.
   // A narrow triangular fold terminates on it, not over the old ridge.
   // The old roof remains continuous underneath; small eave overhang
   // avoids a visible crack under float32 rounding, no new collision.
   const L=at(p,x-half,H,front),R=at(p,x+half,H,front),U=at(p,x,H+g,front),J=at(p,x,H+g,end);
   V.tri(L,R,U,wall,undefined,[-p.fx,0,-p.fz]);
   const up=(a,c,d)=>{let n=normal(a,c,d);if(n[1]<0){[c,d]=[d,c];n=normal(a,c,d)}V.tri(a,c,d,coat,undefined,n)};
   up(L,U,J);up(U,R,J);
   for(const A of [L,R])V.rod(A,U,.036,snow?0xc1c5c6:0x95877d,4);
  }
 }else{
  // Stepped footprint. Follow its original outline with a low parapet.
  for(const e of o.edges)b.solid.box(e.p,0,H,0,e.l+.041,.347,.205,coat)
 }
 // TREAD (4) is selected only at the existing wheel/foot reference
 // height; preserve real sloped roof support without a vertical phantom.
 if(ownsContact)b.solid.contact?.triangles(b.solid,4,roofStart,b.solid.idx.length);
 if(!fitted&&l>5&&run>4&&o.edges.length<=6&&kind!=='workshop'){
  const x=mid-w*.267,h=H+rise*.961+.756,v=run*.512;
  b.solid.box(p,x,H-.41,v,.573,h-H+.41,.548,o.rnd()<.48?0x915442:0x928981);
  b.solid.box(p,x,h-.1,v,.691,.154,.646,snow?ivory:grey);
  b.metal.rod(at(p,x,h,v),at(p,x,h+.328,v),.146,0x4c4946,9)
 }
 if(id===519206547)ozeraEntry(world,b);else yard(b,o,cfg);
 return true
}
