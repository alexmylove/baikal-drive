// Corner of Lenina and Chkalova. Keep the mapped joining walls and the
// pedestrian opening under the bus canopy independent of Lenina 8A.
import {axis,at} from './mesh.js';
import {band,sign} from './city-parts.js';
import {rng} from './route.js';

const ash=0x474847,stone=0x9e8e7c,cream=0xe7dcc6,rail=0x414c50;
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
  band(b.brick,p,0,.68,0,w,H-.68,high?0xbba997:0xb8a996,[0,0,w/4,(H-.68)/4]);
  S.box(p,0,H-.31,-.074,w+.15,.31,.29,ash);
  S.box(p,0,H-.24,-.19,w+.24,.125,.17,world.winter?0xd9dfe2:0xc3bcb0);
  if(high){
   const n=front?11:10,step=(w-2.6)/n;
   for(let f=0;f<4;f++){
    const h=.99+3.82*f;
    if(stonework)band(S,p,0,h-.18,-.02,w,.145,stone);
    for(let i=0;i<n;i++){
     if(front&&i===3)continue;
     const x=-w*.5+1.3+step*(i+.5);
     opening(S,p,x,h,step*.692,2.2,7*i+f,!world.mobile&&stonework)
    }
   }
   if(front){
    const x=-w*.5+1.3+step*3.5;
    S.box(p,x,.45,-.12,step+.25,H-1.15,.26,0x66584f);
    band(S,p,x,.8,-.28,step-.05,H-2.0,0x344655);
    for(let k=-1;k<=1;k++)band(S,p,x+.74*k,.78,-.308,.084,H-2,0xa6adaf);
    for(let f=0;f<8;f++)band(S,p,x,.77+f*1.91,-.32,step,.112,0xc1bfb8)
   }
   if(j===1)for(const d of [-1,1])S.box(p,d*(w/2-.31),.1,-.071,.113,H-.44,.14,0x7c7770);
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
    sign(g,p,x,4.04,-.05,4.3,.78,'И Г У','#fff4dd','#253e53');
   }
  }
 }
}
function stop(b,g,world,poly,y){
 const S=b.solid;
 // Reverse the long kerb edge so its outward face looks toward Chkalova.
 const [f,L]=edgeFrame(poly[2],poly[3],y);
 const d=3.23,cap=world.winter?0xe1e6ec:0x55616a;
 const hit=(x,h,z,W,H,D)=>S.contact?.box(...at(f,x,h,z),f.h,W,D,H,'shelter');
 S.contact?.houseIds.add(656136587);
 S.box(f,0,2.99,d/2,L+.5,.21,d+.84,rail);
 S.box(f,0,3.195,d/2,L+.63,.087,d+.96,cap);
 for(const k of [-1,1]){
  const W=5.34,x=k*(L-W)/2;
  S.box(f,x,-.85,d/2,W,3.84,d,0x474d4b);hit(x,-.85,d/2,W,3.84,d);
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
 for(let i=-1;i<=1;i++){
  const x=i*gap/3;
  S.box(f,x,-.45,d-.14,gap/3-.05,3.43,.092,0x859699);
  band(S,f,x,.65,d-.204,gap/3-.14,1.53,0x70858c);
 }
 hit(0,-.45,d-.14,gap,3.43,.092);
 for(const x of [-gap/2,0,gap/2])S.box(f,x,-.28,d-.29,.09,3.3,.15,rail);
 for(const x of [-1.79,1.79])S.box(f,x,-.35,d-.95,.16,.86,.35,rail);
 S.box(f,0,.44,d-.95,4.4,.12,.56,0xb18051);
 S.box(f,0,.68,d-.66,4.4,.34,.08,0xac7650);
 hit(0,.01,d-.95,4.4,.98,.59);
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
