// Corner of Lenina and Chkalova. Keep the mapped joining walls and the
// pedestrian opening under the bus canopy independent of Lenina 8A.
import {axis,at} from './mesh.js';
import {desktopTier} from './desktop-quality.js';
import {pane} from './city-windows.js';
import {band,sign} from './city-parts.js';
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
function classroom(b,p,x,h,w,key,near,snow){
 const S=b.solid,H=2.14;
 band(S,p,x,h-.1,-.027,w+.29,H+.25,0x584b3e);
 band(S,p,x,h-.02,-.05,w+.12,H+.1,0xe2ded3);
 pane(b,p,x,h,-.072,w,H,'flat',key%9,[.74,1.15,.85,1.03,.96][key%5]);
 band(S,p,x,h+1.54,-.093,w+.052,.078,0xf6f2e7);
 band(S,p,x,h,-.108,.081,H,0xece9de);
 // These jambs also emit physical columns. Keep the same wall contour
 // in every profile, especially when switching beside the ground floor.
 for(const d of [-1,1]){
  const X=x+d*(w/2+.088);
  S.box(p,X,h-.074,-.105,.113,H+.22,.187,d<0?0xb5a490:0xd9cbb9);
 }
 if(!near)return;
 S.box(p,x,h+H+.046,-.091,w+.37,.158,.225,0xb5a897);
 S.box(p,x,h-.119,-.16,w+.31,.114,.34,snow?0xf0f0ef:0xd4c9b9);
}
function schoolElevation(b,p,w,H,front,world){
 const S=b.solid,snow=world.winter;
 const count=front?12:10,step=(w-1.74)/count;
 // On the main view eight bays precede the recess and three follow it.
 const bay=i=>step*(i+.5-count/2);
 band(b.concrete,p,0,H-1.22,-.021,w,.91,0xcebba5,[0,0,w/4,.34]);
 for(let f=0;f<4;f++){
  const h=1.13+3.77*f;
  band(S,p,0,h-.3,-.011,w,.113,0x867869);
  for(let i=0;i<count;i++){
   if(front&&i===8)continue;
   classroom(b,p,bay(i),h,front?1.83:2.08,(i*7+f*10+3)%43, !world.mobile&&desktopTier===0,snow)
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
 band(S,p,x,.54,-.078,W-.09,H-1.65,0x26373e);
 for(const d of [-1,1]){
  S.box(p,x+d*(W/2+.003),.13,-.32,.41,H-.38,.69,0x6a5241);
  band(b.brick,p,x+d*W/2,.27,-.675,.43,H-.45,0x8e725d,[0,0,.135,H/3])
 }
 for(let j=0;j<8;j++){
  const y=.61+j*1.86;
  for(let i=-1;i<=1;i++)band(S,p,x+i*.937,y,-.119,.878,1.76,glass[(13+j*3+i)%5]);
  band(S,p,x,y-.057,-.139,W-.29,.096,0xf3f1e7)
 }
 for(let j=-1;j<=1;j+=2)band(S,p,x+.47*j,.46,-.151,.097,H-1.55,0xf0f0e9);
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
   for(const z of [a,e])S.quad(point(t,z),point(u,z),point(u,z,-.139),point(t,z,-.139),0x57534c);
   if(j%3===0)metal.rod(point(t,a,.014),point(t,e,.014),.027,0x7d7970,4)
  }
  for(const z of [a+.01,e-.01]){
   metal.rod(point(-1,z,-.137),point(1,z,-.137),.051,rail,5);
   for(const t of [-.65,-.33,0,.33,.65])metal.rod(point(t,z,-.105),at(f,x+t*r,h-.141,z),.023,rail,4)
  }
 };
 for(const k of [-1,1])arch(k*(L-5.34)/2,2.77,3.03,.51);
 arch(0,(L-10.68)/2+.24,3.15,.94)
}
function faculty(b,g,world,id,poly,y){
 const S=b.solid,link=id===122211165,high=id===122211172;
 const H=high?16.86:link?5.21:4.2;
 S.contact?.house(id,poly,y-6,H+6);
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
     opening(S,p,x,h,step*.692,2.2,7*i+f,false)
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
    if(door)band(S,p,x,.15,-.101,.083,2.95,rail)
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
  for(let j=0;j<3;j++)band(S,f,x,.38+j*.67,d+.012,W-.22,.04,0x697274);
  for(const dx of [-1,1])S.box(f,x+dx*(W*.5-.08),-.39,-.09,.145,3.38,.16,0x434d50);
 }
 // Display case in the short return facing the pedestrian crossing.
 const end=axis(...at(f,-L/2,0,d/2),f.h+Math.PI/2);
 band(S,end,0,.35,-.038,2.75,2.12,0xd2c2a0);
 for(let i=-1;i<=1;i++)band(S,end,i*.87,.43,-.055,.79,1.94,glass[i+2]);
 for(let j=0;j<3;j++)band(S,end,0,.72+j*.53,-.069,2.5,.065,0xbcab8c);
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
 for(const [x,z,h] of [[-18450,-15466,6.1],[-18457,-15468,7.65],[-18469,-15461,5.45],[-18480,-15464,7.6],[-18494,-15461,8.4],[-18501,-15463,9.2],[-18510,-15456,7.3],[-18517,-15466,6.8]]){
  const y=world.ground(x,z,world.route.past(x,z));
  tree(b,[x,y-.23,z],h,1,random,!world.mobile,world.winter)
 }
}
export function chkalova(b,g,world,id,poly,y,tree){
 if(id===656136587){stop(b,g,world,poly,y);court(b,world,tree);return true}
 if(id===122211172||id===122211165||id===122211166){faculty(b,g,world,id,poly,y);return true}
 return false
}
