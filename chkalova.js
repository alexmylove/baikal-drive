// Corner of Lenina and Chkalova. Keep the mapped joining walls and the
// pedestrian opening under the bus canopy independent of Lenina 8A.
import {axis,at} from './mesh.js';
import {desktopTier} from './desktop-quality.js';
import {pane} from './city-windows.js';
import {band,sign,relief} from './city-parts.js';
import {rng} from './route.js';

const ash=0x474847,cream=0xe7dcc6,rail=0x414c50;
const glass=[0x526372,0x45525e,0x81909a,0x374450,0x59656d];
export function edgeFrame(a,b,y){
 return [axis((a[0]+b[0])/2,y,(a[1]+b[1])/2,Math.atan2(b[1]-a[1],b[0]-a[0])),Math.hypot(b[0]-a[0],b[1]-a[1])]
}
function opening(S,p,x,y,w,H,i,near){
 band(S,p,x,y-.085,-.029,w+.19,H+.19,0x4c4743);
 band(S,p,x,y,-.048,w,H,0xe2ded3);
 band(S,p,x,y+.075,-.065,w-.15,H-.15,glass[i%5]);
 if(!near)return;
 band(S,p,x,y+H*.68,-.08,w-.08,.066,cream);
 for(const k of [-.178,.178])band(S,p,x+w*k,y+.05,-.09,.061,H-.1,cream);
 band(S,p,x,y-.09,-.105,w+.22,.099,cream);
 if(i%4===0)band(S,p,x-w*.32,y+.11,-.084,w*.22,H*.52,0x827d6d)
}
// Chkalova frontage. The glazed stair bay is set back between masonry
// returns. This elevation is distinct from the pilasters of No. 8A.
function classroom(b,p,x,h,w,key,near,snow,shared){
 // Keep the same column sequence in the 25.8 m joint with the low wing.
 // Nothing inside that opaque wall can be seen from either street.
 const S=b.solid,H=2.14;
 if(!shared){
 band(S,p,x,h-.1,-.027,w+.32,H+.25,0x564632);
 band(S,p,x,h-.02,-.05,w+.12,H+.1,0xe2ded3);
 pane(b,p,x,h,-.072,w,H,'flat',key%9,[.74,1.15,.85,1.03,.96][key%5]);
 band(S,p,x,h+1.54,-.093,w+.052,.078,0xf6f2e7);
 band(S,p,x,h,-.108,.09,H,0xf5f3e9);
 // Recess shadows below the head and just inside each white sash.
 band(S,p,x,h+H-.094,-.112,w+.04,.094,0x716966);
 band(S,p,x,h+.012,-.114,w+.05,.091,0xfff8e9);
 }
 const trim=(u,y,z,W,a,d,c,mask)=>shared?S.contact?.column(p,u,y,z,W,a,d):relief(S,p,u,y,z,W,a,d,c,mask);
 // These jambs also emit physical columns. Keep the same wall contour
 // in every profile, especially when switching beside the ground floor.
 for(const d of [-1,1]){
  const X=x+d*(w/2+.088);
  trim(X,h-.074,-.105,.113,H+.22,.187,d<0?0xa18b71:0xc8b094,near?3:15);
 }
 if(!near)return;
 trim(x,h+H+.046,-.091,w+.37,.158,.225,0xa8957f,15);
 trim(x,h-.119,-.16,w+.31,.114,.34,snow?0xf0f0ef:0xd4c9b9,15);
}
function schoolElevation(b,p,w,H,front,world){
 const S=b.solid,snow=world.winter;
 const count=front?12:10,step=(w-1.74)/count;
 // On the main view eight bays precede the recess and three follow it.
 const bay=i=>step*(i+.5-count/2);
 band(b.concrete,p,0,H-1.22,-.021,w,.91,0xc1af91,[0,0,w/4,.34]);
 for(let i=0;i<=count;i++)band(S,p,bay(i)-step/2,H-1.22,-.042,.029,.92,0x907e69);
 band(S,p,0,H-1.263,-.054,w,.071,0x8e7b63);
 for(let f=0;f<4;f++){
  const h=1.13+3.77*f;
  band(S,p,0,h-.3,-.011,w,.113,0x867869);
  for(let i=0;i<count;i++){
   if(front&&i===8)continue;
   classroom(b,p,bay(i),h,front?1.83:2.08,(i*7+f*10+3)%43, !world.mobile&&desktopTier===0,snow,!front&&f===0&&bay(i)>-5.3)
  }
 }
 for(const d of [-1,1]){
  const x=d*(w/2-.355);
  S.box(p,x,.1,-.082,.141,H-.42,.17,0x847b71);
  for(let f=0;f<4;f++)band(S,p,x,1.8+3.77*f,-.177,.196,.1,0x534b47)
 }
 if(!front)return;
 const x=bay(8),W=step+.3;
 band(S,p,x,.14,-.045,W+.16,H-.14,0x4a4036);
 band(S,p,x,.54,-.078,W-.09,H-1.65,0x192427);
 // Deep, weathered masonry on both returns with a continuous white grid.
 const light=W-.49;
 band(b.brick,p,x,H-1.22,-.092,W+.45,.91,0xab9072,[0,0,1.55,.38]);
 for(const d of [-1,1]){
  S.box(p,x+d*(W/2+.003),.13,-.32,.41,H-.38,.69,0x6a5241);
  band(b.brick,p,x+d*W/2,.27,-.675,.43,H-.45,0x785943,[0,0,.18,H/2.39]);
  const jamb=axis(...at(p,x+d*(W/2-.205),0,-.357),p.h+d*Math.PI/2);
  band(b.brick,jamb,0,.28,-.016,.622,H-.55,0x6d4937,[0,0,.26,H/2.39]);
  band(S,p,x+d*light/2,.55,-.162,.114,H-1.75,0xeaece7)
 }
 for(let j=0;j<8;j++){
  const y=.61+j*1.86;
  for(let i=-1;i<=1;i++){
   const u=x+i*light/3;
   band(S,p,u,y,-.119,light/3-.05,1.76,[0x424f56,0x313a40,0x627077,0x293238,0x4f5c63][(13+j*3+i)%5]);
   band(S,p,u,y+1.22,-.124,light/3-.084,.51,j%2?0x586569:0x73848a)
  }
  band(S,p,x,y+1.177,-.135,light,.052,0xd3d7d3);
  band(S,p,x,y-.057,-.139,W-.29,.096,0xf3f1e7)
 }
 for(let j=-1;j<=1;j+=2)band(S,p,x+light/6*j,.46,-.151,.088,H-1.55,0xf0f0e9);
 S.box(p,x,3.2,-.77,W+.61,.197,1.71,0x5e615c);
 S.box(p,x,3.38,-.79,W+.66,.073,1.74,snow?0xe1e8e9:0xb8b6a5)
}
// Curved translucent-looking canopies are separate spans. Keep the centre
// clear between shop returns; the braces begin above pedestrian head height.
function stopRoof(b,f,L,d,snow){
 const S=b.solid,metal=b.metal;
 const arch=(x,r,h,rise)=>{
  const point=(t,z,y=0)=>at(f,x+t*r,h+rise*(1-t*t)+y,z);
  const a=-.64,e=d+.28;
  for(let j=0;j<12;j++){
   const t=j/6-1,u=(j+1)/6-1;
   S.quad(point(t,a),point(u,a),point(u,e),point(t,e),snow?0xe1e7eb:j%2?0xa9bac2:0xb8c6c9);
   S.quad(point(t,e,-.045),point(u,e,-.045),point(u,a,-.045),point(t,a,-.045),0x726f61);
   // The street edge faces -Z in the shelter frame.
   S.quad(point(u,a),point(t,a),point(t,a,-.139),point(u,a,-.139),0x969990);
   S.quad(point(t,e),point(u,e),point(u,e,-.139),point(t,e,-.139),0x787874);
   if(j%3===0)metal.rod(point(t,a,.014),point(t,e,.014),.027,0x7d7970,4)
  }
  for(const z of [a+.01,e-.01]){
   metal.rod(point(-1,z,-.137),point(1,z,-.137),.051,rail,5);
   // Fan trusses on both exposed arch ends, above the clear opening.
   for(const t of [-.76,-.44,0,.44,.76])metal.rod(point(t,z,-.052),at(f,x,h-.14,z),.023,0xbec5ba,4)
  }
 };
 for(const k of [-1,1])arch(k*(L-5.34)/2,2.77,3.03,.51);
 arch(0,(L-10.68)/2+.24,3.15,.94)
}
// Lenina 8, the tall hall above the low entrance, seen from Chkalova.
// January 2024 and the opposite stop view agree on the roof direction.
// Visual heights only. Retain the mapped footprint and ground-level contacts.
function hallRoof(b,poly,y,winter){
 const S=b.solid,H=10.72,peak=12.78,wall=0x8e877e,cap=0x484742;
 const corners=poly.map(([x,z])=>[x,y+H,z]);
 const ridge=i=>[(poly[i][0]+poly[i+1][0])*.5,y+peak,(poly[i][1]+poly[i+1][1])*.5];
 const a=ridge(0),c=ridge(2),roof=winter?0xe4e9ec:0x747c82;
 S.quad(corners[0],corners[3],c,a,roof);
 S.quad(corners[1],a,c,corners[2],roof);
 for(let i=0;i<4;i++){
  const [p,w]=edgeFrame(poly[(i+1)%4],poly[i],y),end=i===0||i===2;
  const bottom=i===0?3.67:5.2;
  band(b.concrete,p,0,bottom,-.006,w,H-bottom,wall,[0,0,w/4.2,(H-bottom)/4.2]);
  band(S,p,0,H-.132,-.04,w,.14,cap);
  if(end){
   S.tri(at(p,-w/2,H,0),at(p,w/2,H,0),at(p,0,peak,0),0x7d8791,undefined,[-p.fx,0,-p.fz]);
   if(i===0)for(let k=-35;k<=35;k++){
    const f=k/36;
    band(S,p,f*w*.5,H+.014,-.028,.051,(peak-H)*(1-Math.abs(f))-.018,0x69727b)
   }
  }
  if(i>=2)continue;
  const count=i?13:18;
  for(let j=1;j<count;j++)band(S,p,w*(j/count-.5),bottom,-.018,.032,H-bottom-.15,0x736e68);
  for(const v of [5.24,8.52])band(S,p,0,v,-.033,w,.049,0x655f59);
  for(const d of [-1,1])band(S,p,d*(w/2-.229),bottom,-.054,.129,H-bottom-.111,cap);
  if(!i){
   const x=-w*.442;
   band(S,p,x,4.846,-.066,1.67,2.52,0xb7af9f);
   band(S,p,x,4.948,-.078,1.48,2.31,0x6a6865);
   band(S,p,x,5.403,-.086,1.54,.088,0xd3cfc6);
   continue
  }
  // Light transoms on the long classroom side. Keep the corner mostly blind.
  for(let j=0;j<7;j++){
   const x=-w*.338+j*2.39;
   for(const v of [1.01,5.53]){
    band(S,p,x,v,-.073,1.97,1.942,0x524e4b);
    band(S,p,x,v+.055,-.084,1.79,1.817,0xcec8bb);
    for(const d of [-1,1])band(S,p,x+d*.425,v+.13,-.101,.766,1.657,glass[(j+(d+1))%5]);
    band(S,p,x,v+1.317,-.114,1.766,.073,0xdedbcf)
   }
  }
  band(S,p,w*.329,8.486,-.058,1.35,.616,0x53504b)
 }
}
// Upper access on the short wall facing Lenina. The corner photo fixes
// its orientation, not dimensions. Keep both landings clear of No. 8A.
function hallStair(b,p,world){
 const M=b.metal,steel=0x343338,z=-1.047,top=5.43,end=5.64,run=7.21,n=27;
 const point=(x,h,v=z)=>at(p,x,h,v);
 const [a,,c]=point(end+run,0),base=world.paving(a,c)+.064-p.y;
 const tread=run/n,dh=(top-base)/n;
 const deck=(x,h,w)=>{
  M.box(p,x,h-.084,z,w,.084,1.52,world.winter?0xcbd1d1:0x555454);
  M.contact?.stepTop(M);
  M.contact?.box(...point(x,h-.084),p.h,w,1.52,.084,'r107-isu-tread',0)
 };
 for(let i=0;i<n;i++)deck(end+(i+.5)*tread,top-i*dh,tread+.003);
 deck(end-.642,top,1.29);
 const wire=(x,y,u,h,v,r)=>M.rod(point(x,y,v),point(u,h,v),r,steel,4);
 for(const side of [-1,1]){
  const v=z+side*.716;
  for(const [dy,r] of [[-.058,.099],[.535,.023],[1.041,.033]]){
   wire(end,top+dy,end+run,base+dy,v,r);
   wire(end-1.28,top+dy,end,top+dy,v,r)
  }
  for(let i=0;i<=6;i++){
   const x=end+run*i/6,h=top-(top-base)*i/6;
   wire(x,h-.052,x,h+1.04,v,.025);
   const length=run/6;
   if(i<6)M.contact?.box(...point(x+length/2,h-n*dh/6-.096,v),p.h,length,.076,1.16+n*dh/6,'r107-isu-rail',0)
  }
  wire(end-1.22,-.28,end-1.22,top+1.04,v,.058);
  if(side<0)wire(end,-.28,end,top,v,.058)
 }
 const cross=(x,h)=>M.rod(point(x,h,z-.72),point(x,h,z+.72),.034,steel,4);
 cross(end-1.22,top+1.04);cross(end-1.22,top+.51);
 M.contact?.box(...point(end-1.22,top),p.h,.076,1.5,1.07,'r107-isu-rail',0);
 // Rainwater pipe and collars on the corner, tight to the existing wall.
 const x=12.49;
 M.rod(point(x,.25,-.183),point(x,10.64,-.183),.089,0x697477,6);
 for(let k=1;k<=5;k++)band(M,p,x,k*1.93,-.28,.238,.072,0x353942)
}
function faculty(b,g,world,id,poly,y){
 const S=b.solid,link=id===122211165,high=id===122211172;
 const H=high?16.86:link?5.21:4.2;
 S.contact?.house(id,poly,y-6,H+6);
 if(link){
  hallRoof(b,poly,y,world.winter);
  hallStair(b,edgeFrame(poly[2],poly[1],y)[0],world)
 }
 const top=poly.map(([x,z])=>[x,y+H,z]);
 for(let j=1;j<3;j++)S.tri(top[0],top[j+1],top[j],world.winter?0xe3e8e8:0x6a7070);
 for(let j=0;j<4;j++){
  const [p,w]=edgeFrame(poly[(j+1)%4],poly[j],y),front=j===0;
  const stonework=front||j===1;
  band(b.concrete,p,0,-6,0,w,6.68,0x625953);
  band(b.brick,p,0,.68,0,w,H-.68,high?0xd4b89a:0xc2b098,[0,0,w/2.39,(H-.68)/2.39]);
  S.box(p,0,H-.31,-.074,w+.15,.31,.29,ash);
  S.box(p,0,H-.24,-.19,w+.24,.125,.17,world.winter?0xd9dfe2:0xc3bcb0);
  if(high&&stonework){
   schoolElevation(b,p,w,H,front,world)
  }else if(high){
   const n=10,step=(w-2.6)/n;
   for(let f=0;f<4;f++){
    const h=.99+3.82*f;
    for(let i=0;i<n;i++){
     const x=-w*.5+1.3+step*(i+.5);
     if(j===2)pane(b,p,x,h,-.052,step*.692,2.2,'flat',(7*i+f)%9,.84);
     else opening(S,p,x,h,step*.692,2.2,7*i+f,false)
    }
   }
  }else if(link&&j===1){
   band(b.concrete,p,0,.81,-.028,w,3.8,0xbda991,[0,0,w/3.3,1]);
   for(let j=-4;j<=4;j++)band(S,p,j*w/9,.8,-.043,.048,3.81,0x82766c);
   S.box(p,0,4.52,-.082,w,.29,.26,0x786856);
   for(const x of [-w*.42,w*.42])S.box(p,x,.15,-.098,.124,4.63,.18,0x777269)
  }else if(front){
   const n=link?12:7,step=(w-1.42)/n;
   for(let i=0;i<n;i++){
    const x=step*(i+.5-n/2),door=link&&(i===7||i===8);
    opening(S,p,x,door?.14:.9,step-.44,door?2.98:2.24,i+1,true);
    if(door)band(S,p,x,.15,-.101,.083,2.95,rail);
    else{
     pane(b,p,x,.98,-.074,step-.65,1.37,'flat',(i+2)%9,.64);
     band(S,p,x,2.43,-.116,step-.52,.078,0xf0ece1)
    }
   }
   S.box(p,0,3.43,-.18,w+.18,.23,.52,ash);
   if(link){
    const x=step*2;
    S.box(p,x,3.12,-1.36,7.32,.21,2.77,rail);
    for(const d of [-3.22,3.22])S.box(p,x+d,-.4,-2.49,.135,3.61,.135,rail);
    for(let i=-4;i<=4;i++)S.box(p,x+i*.788,3.31,-1.34,.073,.064,2.71,0x9f9e96);
    for(const k of [-1,1]){
     const u=x+k*.48;band(S,p,u,.21,-.125,.88,2.49,0x253d43);
     band(S,p,u,.53,-.147,.72,1.95,0x51707d);band(S,p,u-k*.29,1.05,-.164,.051,.47,0xdedbc8)
    }
    sign(g,p,x,4.04,-.05,4.3,.78,'И Г У','#fff4dd','#253e53');
   }
  }
 }
}
// Chkalova, east end of the shelter, seen from Lenina. The kiosk
// has a dark roller shutter above light siding and a round blade sign.
function coffeeEnd(S,f){
 band(S,f,0,.03,-.028,3.12,2.95,0x514433);
 band(S,f,0,.105,-.043,3.06,.53,0xab9e7d);
 for(let i=-9;i<=9;i++)band(S,f,i*.155,.113,-.053,.014,.512,0x75684f);
 band(S,f,0,.644,-.044,3.04,2.281,0x392824);
 for(let i=0;i<24;i++)band(S,f,0,.686+i*.092,-.055,3.03,.017,0x261d1b);
 for(const d of [-1,1])band(S,f,d*1.485,.082,-.071,.096,2.91,0xbaa97e);
 band(S,f,0,.594,-.072,2.92,.058,0x5a4a39)
}
function coffeeSign(S,p,x){
 const dark=0x392920,light=0xffecd0;
 // Project from the fascia, above the pedestrian clearance.
 S.box(p,x,2.884,-.478,.073,.064,.709,rail);
 const point=(i,r,u)=>at(p,x+u,2.92+r*Math.sin(i*Math.PI/9),-.996+r*Math.cos(i*Math.PI/9));
 for(let i=0;i<18;i++){
  S.quad(point(i,.406,-.05),point(i+1,.406,-.05),point(i+1,.406,.05),point(i,.406,.05),dark);
  for(const d of [-1,1]){
   const u=d*.05,a=d>0?i:i+1,c=d>0?i+1:i;
   S.quad(point(a,.406,u),point(c,.406,u),point(c,.379,u),point(a,.379,u),light);
   S.tri(point(0,0,u),point(a,.379,u),point(c,.379,u),dark,undefined,[p.rx*d,0,p.rz*d])
  }
 }
 // Generic cup, no advertiser artwork.
 for(const d of [-1,1]){
  const face=axis(...at(p,x+d*.058,2.92,-.996),p.h-d*Math.PI/2);
  const pt=(a,b)=>at(face,a,b,0);
  S.quad(pt(-.127,-.133),pt(.127,-.133),pt(.176,.096),pt(-.176,.096),light);
  band(S,face,0,-.191,0,.405,.029,light);
  for(let i=-1;i<=1;i++)band(S,face,.078*i,.143,0,.024,.094,light);
  for(const h of [-.045,.064])band(S,face,.2,h,0,.105,.032,light);
  band(S,face,.238,-.045,0,.029,.125,light)
 }
}
// The west display keeps its existing footprint.
function display(b,f){
 const S=b.solid;
 band(S,f,0,.036,-.028,3.12,2.91,0x885938);
 for(let i=-6;i<=6;i++)band(S,f,.227*i,.046,-.041,.202,2.88,[0xa9784b,0x946239,0xa16a42][(i+6)%3]);
 band(S,f,0,.61,-.053,2.66,1.88,0x3a3126);
 band(S,f,0,.684,-.069,2.51,1.735,0xe0d8c3);
 for(let i=-1;i<=1;i++){
  const x=.817*i;
  band(S,f,x,.73,-.078,.752,1.64,[0x465462,0x36434d,0x53636c][i+1]);
  band(S,f,x,1.93,-.094,.72,.42,[0x86a0aa,0x728996,0x92a3ab][i+1]);
  for(let j=0;j<2;j++)for(let k=-1;k<=1;k++){
   const u=x+k*.211,y=.86+.48*j;
   band(S,f,u,y,-.095,.17,.1,0xbc7442);
   band(S,f,u,y+.087,-.1,.122,.057,0xe1b36b)
  }
 }
 for(let j=0;j<3;j++)band(S,f,0,.794+j*.48,-.107,2.54,.056,0xd0b58e);
 band(S,f,0,1.88,-.113,2.54,.057,cream);
 band(S,f,0,.558,-.117,2.82,.137,0x4d392b);
 band(S,f,0,2.54,-.12,2.82,.075,0x60412c);
 band(S,f,0,.033,-.126,3.19,.19,0x403a33)
}
function stop(b,g,world,poly,y){
 const S=b.solid;
 // Reverse the long kerb edge so its outward face looks toward Chkalova.
 const [f,L]=edgeFrame(poly[2],poly[3],y);
 const d=3.23;
 const hit=(x,h,z,W,H,D)=>S.contact?.box(...at(f,x,h,z),f.h,W,D,H,'shelter');
 S.contact?.houseIds.add(656136587);
 stopRoof(b,f,L,d,world.winter);
 for(const k of [-1,1]){
  const W=5.34,x=k*(L-W)/2;
  S.box(f,x,-.85,d/2,W,3.84,d,0x6a5542);hit(x,-.85,d/2,W,3.84,d);
  for(let i=0;i<4;i++){
   const u=x+(i-1.5)*1.28;
   band(S,f,u,.19,-.031,1.18,2.27,i===2?0x39454d:0x56707b);
   band(S,f,u,1.96,-.047,1.13,.44,0x8198a3);
   for(let n=0;n<3;n++)band(S,f,u,.48+n*.39,-.064,1.07,.048,0xbc9874);
   if(i!==2)for(let n=0;n<3;n++)band(S,f,u+(n-1)*.31,.53,-.082,.22,.26,[0xcdae76,0xb1784c,0xa7b19a][n])
  }
  const fascia=k>0?0x925736:0x53634a;
  S.box(f,x,2.44,-.082,W+.06,.52,.19,fascia);
  sign(g,f,x,2.71,-.19,3.74,.435,k>0?'ПЕКАРНЯ':'КОФЕ','#fff5de','', '700 90px Arial',5);
  band(S,f,x,.061,-.09,W-.16,.164,0x403a33);
  band(S,f,x,2.389,-.192,W-.02,.062,0x3b3730);
  for(let j=0;j<3;j++)band(S,f,x+(j-1)*1.28,.19,-.096,.081,2.22,cream);
  const end=axis(...at(f,k*L/2,0,d/2),f.h-k*Math.PI/2);
  if(k<0){coffeeEnd(S,end);coffeeSign(S,f,x)}
  else display(b,end);
  // Inner returns facing the covered walkway.
  const face=axis(...at(f,k*(L/2-W),0,d/2),f.h+k*Math.PI/2);
  band(S,face,0,.04,-.027,d-.08,2.85,0x996440);
  for(let j=0;j<12;j++)band(S,face,(j-5.5)*.25,.054,-.043,.027,2.82,0x68432c);
  band(S,face,0,.08,-.055,d-.04,.14,0x403a33);
  band(S,face,0,2.45,-.055,d-.04,.41,fascia);
  for(const dx of [-1,1])S.box(f,x+dx*(W*.5-.08),-.39,-.09,.145,3.38,.16,0x434d50);
 }
 const gap=L-10.68;
 // The sidewalk and stop masks used to leave a strip of bare terrain
 // between their edges. Stitch only the sheltered boarding area.
 const kerb=(x,v)=>{
  const [a,,z]=at(f,x,0,v);
  return [a,world.paving(a,z)+.119,z]
 };
 for(let i=0;i<6;i++){
  const l=gap*(i/6-.5),r=l+gap/6;
  b.sidewalk.quad(kerb(l,-2.39),kerb(r,-2.39),kerb(r,-1.05),kerb(l,-1.05),world.winter?0xe0e2e5:0xb8b6b3,[0,0,.32,.38],[0,1,0])
 }
 for(let i=-1;i<=1;i++){
  const x=i*gap/3;
  S.box(f,x,-.45,d-.14,gap/3-.05,3.43,.092,0x859699);
  band(S,f,x,.65,d-.204,gap/3-.14,1.53,0x374043);
  band(S,f,x,.82,d-.225,gap/3-.33,1.18,i?0xc2ad8d:0xced0c4);
  for(let j=0;j<7;j++)band(S,f,x,.94+j*.14,d-.24,gap/3-.58,j===6?.104:.038,j===6?0x923c32:0x64645b);
 }
 hit(0,-.45,d-.14,gap,3.43,.092);
 for(const x of [-gap/2,0,gap/2])S.box(f,x,-.28,d-.29,.09,3.3,.15,rail);
 for(const x of [-1.79,1.79])S.box(f,x,-.35,d-.95,.16,.86,.35,rail);
 S.box(f,0,.44,d-.95,4.4,.12,.56,0xb18051);
 S.box(f,0,.68,d-.66,4.4,.34,.08,0xac7650);
 hit(0,.01,d-.95,4.4,.98,.59);
 for(const x of [-gap/2+.13,gap/2-.13]){
  S.box(f,x,-.21,.055,.119,3.271,.131,rail);
  b.metal.rod(at(f,x,2.37,.07),at(f,x,3.01,-.54),.039,rail);
 }
 S.box(f,0,2.46,-.22,gap,.53,.112,0x274965);
 sign(g,f,0,2.73,-.3,5.52,.45,'СКВЕР ИМ. КИРОВА');
}

function court(b,world,tree){
 // Service lane 1412492785, a footpath to the low wing and planted verges.
 const paving=(x,z,u,v,w,color)=>{
  const n=Math.ceil(Math.hypot(u-x,v-z)/2),a=Math.atan2(v-z,u-x),dx=Math.sin(a)*w/2,dz=-Math.cos(a)*w/2;
  const pos=(k,q)=>{
   const X=x+(u-x)*k/n+dx*q,Z=z+(v-z)*k/n+dz*q;
   return [X,world.paving(X,Z)+.028,Z]
  };
  for(let k=0;k<n;k++)b.sidewalk.quad(pos(k,1),pos(k,-1),pos(k+1,-1),pos(k+1,1),color,undefined,[0,1,0])
 };
 const pale=world.winter?0xcbd3d7:0xc5b8a4;
 paving(-18519.17,-15448.15,-18524.71,-15473,4.55,pale);
 paving(-18484.61,-15452.72,-18488.9,-15471.8,3.31,pale);
 paving(-18477.8,-15474.5,-18462.2,-15459.6,2.86,pale);
 const random=rng(122211165);
 for(const [x,z,h] of [[-18450,-15466,6.1],[-18457,-15468,7.65],[-18469,-15461,5.45],[-18480,-15464,7.6],[-18494,-15461,8.4],[-18501,-15463,9.2],[-18509.5,-15453.5,7.3],[-18517,-15466,6.8]]){
  const y=world.ground(x,z,world.route.past(x,z));
  tree(b,[x,y-.23,z],h,1,random,!world.mobile,world.winter)
 }
}
export function chkalova(b,g,world,id,poly,y,tree){
 if(id===656136587){stop(b,g,world,poly,y);court(b,world,tree);return true}
 if(id===122211172||id===122211165||id===122211166){faculty(b,g,world,id,poly,y);return true}
 return false
}
