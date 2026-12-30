// Lenina 14B. The simplified sector polygon spans OSM service 784118394.
// Preserve its roof, split the two ground-floor piers around the passage.
import {axis,at,roadSign,boardTexture} from './mesh.js';
import {desktopTier} from './desktop-quality.js';
import {band} from './city-parts.js';
import {windowBay,pane} from './city-windows.js';

// Original freehand study with masonry gaps and lettering. The paint follows the blank brick frontage
// facing the parking lot. No external raster is referenced, packed or cached.
function paintedWall(g,p,x,y,w,h,compact){
 const tex=boardTexture(compact?1024:2048,compact?80:160,(c,W,H)=>{
  c.scale(W/2048,H/160);
  const poly=(col,...xy)=>{
   c.fillStyle=col;c.beginPath();c.moveTo(xy[0],xy[1]);
   for(let j=2;j<xy.length;j+=2)c.lineTo(xy[j],xy[j+1]);c.closePath();c.fill()
  };
  const circle=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
  // Scale by brick courses. Groups keep their own palettes, negative
  // space and overpaint so this reads as a painted wall, not a billboard.
  c.fillStyle='#779899';c.fillRect(0,0,2048,160);
  const stroke=(color,w,points,fill)=>{
   c.strokeStyle=color;c.lineWidth=w;c.lineJoin='round';c.beginPath();
   for(let j=0;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);
   if(fill){c.closePath();c.fillStyle=fill;c.fill()}
   c.stroke()
  };
  const tones=[['#6879a7','#a8cccc','#34374f'],['#b28ca8','#9da555','#192929'],
   ['#73649a','#ce97af','#172f3f'],['#47719b','#a8bec0','#213038'],
   ['#baa47c','#e3be95','#573c47'],['#746a8a','#c8ae7d','#28293a'],
   ['#498779','#aaad80','#2c4443'],['#bc8069','#8d9ea2','#273842']];
  for(let i=0;i<8;i++){
   c.save();c.translate(i*256-12,0);
   const [base,a,b]=tones[i];c.fillStyle=base;c.fillRect(0,0,280,160);
   for(let j=0;j<13;j++)circle(17*j+11,16+(j*43+i*11)%129,13+j*2,j%2?'#f7edd737':'#ffffff21');
   if(i===4||i===7){
    const y=i===4?71:46;
    circle(129,y+79,123,a);poly(b,12,120,31,44,117,6,205,13,264,103,143,42,109,66,84,38);
    for(const k of [-1,1]){
     c.save();c.translate(132+k*57,y+22);c.scale(k,1);
     stroke(b,5,[-41,2,-14,-13,28,-8,46,3,7,17,-29,11],'#e1d8b8');
     circle(-2,3,14,b);circle(-5,1,7,'#83656d');circle(1,-1,3,'#efe5c3');
     stroke(b,8,[-34,-20,11,-37,43,-27]);c.restore()
    }
    stroke(b,4,[127,y+31,113,y+60,144,y+63])
   }else{
    poly(a,0,115,98,15,167,42,267,3,270,131,64,151);
    for(let j=0;j<4;j++){
     c.save();c.translate(60*j+4,j%2?7:-6);
     const sig=[-12,132,34,65,6,75,43,33,90,16,57,79,115,51,59,114,57,88,30,123];
     stroke('#f1dcbe',11,sig,b);stroke(b,5,sig,j%2?a:b);
     stroke(j%2?b:'#e7d2ab',2,[0,132,27,105,42,75,67,32]);
     c.restore()
    }
   }
   for(let j=0;j<22;j++){
    const x=(j*71+i*6)%264,y=(j*17+2)%139;
    circle(x,y,1+j%4,j%3?b:'#eee4d0');
    if(j%3===0){c.fillStyle=b;c.fillRect(x,y,1.8,28-j*.56)}
   }
   c.restore()
  }
  for(const x of [180,797,1427,1910]){
   stroke('#1b2b32',7,[x-81,1,x+41,94,x-16,89,x+104,163]);
   stroke('#e7dcd3',3,[x-81,1,x+41,94,x-16,89,x+104,163])
  }
  // Bare mortar, lime wash and damp brick at the parking edge.
  // Local wear only. Keep the existing original artwork.
  const wear=c.createLinearGradient(0,115,0,160);
  wear.addColorStop(0,'rgba(87,65,56,0)');
  wear.addColorStop(1,'rgba(75,50,37,.64)');
  c.fillStyle=wear;c.fillRect(0,115,2048,45);
  for(let i=0;i<176;i++){
   const x=(i*117+29)%2048,y=151-(i*i*17)%19;
   c.fillStyle=i%2?'#b47a5747':'#51382e5a';
   c.fillRect(x,y,4+i%8,1+i%4)
  }
  // Broken paint over running bond, with discontinuous mortar joints.
  c.fillStyle='rgba(36,24,29,.39)';
  for(let i=0;i<52;i++){
   const y=i*3.19;
   c.fillRect(0,y,2048,.54);
   for(let x=4.8*(i%2);x<2048;x+=9.6)c.fillRect(x,y,.61,3.18)
  }
  for(let k=0;k<1763;k++){
   const y=157-(k*67%157);
   c.fillStyle=k%4===0?'#43283936':'#f6e6c038';
   c.fillRect((k*877)%2047,y,1+k%6,1.13);
   if(y>139&&k%2)c.clearRect(k*719%2048,y-8,2+k%11,2+k%7)
  }
 });
 const wall=roadSign(g,p,x,y,-.051,w,h,tex);
 wall.name='Ленина, 14Б · Роспись у стоянки';
 wall.material.emissive.setHex(0);wall.material.roughness=.91;
 wall.receiveShadow=true;
}
// Utility steel on the blank parking wall, two views in summer 2023.
// The tray stops at the passage. No new posts at pavement level.
function wallSteel(b,p,lo,H,compact){
 const M=b.metal,rust=0x613a2c;
 const link=(x,y,d,u,v,z,r=.018)=>M.rod(at(p,x,y,-d),at(p,u,v,-z),r,rust,3);
 // The inner rail and diagonal stays form triangular brackets.
 link(.23,4.81,.092,lo-.18,4.81,.092,.026);
 const stride=1.534;
 for(let i=0,x=1.8;x<lo-.1;x+=stride,i++){
  link(x,5.155,.072,x,5.155,.394,.021);
  if(!compact&&x+stride<lo)
   link(x,4.823,.103,x+stride,5.158,.391);
 }
 // Short return of the access ladder hangs above the tray on the
 // right of the main downpipe. Fixing eyes touch the masonry.
 const mid=lo*.632;
 for(const d of [-.271,.271])link(mid+d,5.139,.409,mid+d,H-.184,.409,.026);
 const n=Math.max(2,Math.floor((H-5.48)/(compact?.692:.473)));
 for(let j=0;j<=n;j++){
  const y=5.219+(H-5.48)*j/n;
  link(mid-.276,y,.409,mid+.276,y,.409,.022);
  if(j%4===0)for(const d of [-.271,.271])link(mid+d,y,.41,mid+d,y,.018,.024)
 }
 // Painted upper border and a shallow cable sag under it.
 const spans=12;
 for(let j=0;j<spans;j++){
  const x=.09+(lo-.18)*j/spans,u=.09+(lo-.18)*(j+1)/spans;
  const y=3.339-(j%3)*.008;
  const v=(x,h)=>at(p,x,h,-.083);
  M.quad(v(x,y),v(u,y),v(u,3.407),v(x,3.407),0xf3ece0);
  const mid=(x+u)/2;
  link(x,3.33,.106,mid,3.249-.026*(j%3),.12,.021);
  link(mid,3.249-.026*(j%3),.12,u,3.33,.106,.021)
 }
}
function streetWall(b,g,world,p,l,lo,hi,H){
 const B=b.solid,M=b.metal,colour=0xd99d7f;
 const red=(u,v,y,h)=>band(b.brick,p,(u+v)/2,y,0,v-u,h,colour,[u/2.42,0,v/2.42,h/2.42]);
 // No windows along the long wall. Only the through passage breaks the base.
 red(0,l,4.4,H-4.4);red(0,lo,-4,8.4);red(hi,l,-4,8.4);
 paintedWall(g,p,lo/2,1.507,lo-.13,3.713,world.mobile||desktopTier===2);
 B.box(p,l*.5,H-.42,-.112,l+.11,.269,.328,0x6d5141);
 B.box(p,l*.5,H-.121,-.158,l+.302,.165,.487,world.winter?0xdfebf5:0x514842);
 B.box(p,lo*.5,3.409,-.077,lo,.127,.164,0xdad6ce);
 for(const x of [lo-.091,hi+.091]){
  B.box(p,x,.012,-.073,.176,4.516,.183,0x9b6d5b);
  B.box(p,x,4.496,-.086,.249,.143,.208,0x694a3d)
 }
 B.box(p,(hi+lo)/2,4.409,-.127,hi-lo+.238,.232,.267,0x957871);
 for(const x of [1.34,27.84,lo-1.03]){
  M.rod(at(p,x,-1.003,-.128),at(p,x,H,-.128),.089,0x797e7d,6);
  for(let y=.35;y<H;y+=2.6)B.box(p,x,y,-.118,.218,.065,.244,0x493d36)
 }
 for(let x=1.8;x<lo;x+=1.534){
  B.box(p,x,4.72,-.079,.045,.506,.051,0x583f34);
  M.rod(at(p,x,4.741,-.072),at(p,x,5.161,-.391),.023,0x4e372e,4)
 }
 B.box(p,lo/2,5.146,-.397,lo,.056,.051,0x46352d);
 wallSteel(b,p,lo,H,world.mobile||desktopTier===2);
 // Low open rail around the service recess. Keep the vehicle opening
 // and travel aisle clear. One contact box for the whole guard.
 const k=11.17,tone=0xb33323;
 for(const j of [0,.49,.93])B.box(p,k,j-.086,-1.14,3.34,.067,.071,tone);
 for(let j=-5;j<=5;j++)B.box(p,k+j*.326,-.51,-1.14,.056,1.41,.054,tone);
 B.contact?.box(...at(p,k,-.48,-1.14),p.h,3.37,.084,1.43,'parking-rail');
 for(const x of [k-1.621,k+1.621]){
  B.box(p,x,-.348,-1.103,.66,.387,.52,0xa28376);
  B.box(p,x,-.043,-1.108,.63,.091,.54,world.winter?0xe5ecf1:0xcfbeb6);
  B.contact?.box(...at(p,x,-.41,-1.108),p.h,.66,.54,.49,'block')
 }
 for(const x of [8.41,10.119])B.box(p,x,H-5.66,-.064,.562,3.15,.156,0x814530);
 // The mapped lot stops short of the wall. Pave the strip to the aisle,
 // leaving the arch and the marked vehicle entrances free.
 const edge=(x,v)=>{
  const [a,,z]=at(p,x,0,v);
  return [a,world.contactGround(a,z,world.route.past(a,z))+.113,z]
 };
 for(let i=0;i<16;i++){
  const x=lo*i/16,d=lo*(i+1)/16;
  b.sidewalk.quad(edge(x,-6.509),edge(d,-6.509),edge(d,0),edge(x,0),world.winter?0xd9e1e6:0x928e86,[0,0,1.17,2])
 }
 for(const x of [1.67,5.314,8.959,16.25,19.9,27.19,30.84,34.49,41.78,45.43,49.08]){
  const [a,y,z]=edge(x,-3.559),q=axis(a,y,z,p.h);
  B.box(q,0,-.133,0,1.467,.694,.428,0x908c82);
  B.box(q,0,.516,0,1.431,.068,.409,world.winter?0xf6f7f7:0xb1aca0);
  B.contact?.box(q.x,q.y-.128,q.z,q.h,1.467,.428,.709,'parking-block')
 }
}

export function yardPassage(b,world,id,poly,y,H,g){
 const [a,c,d,e]=poly,S=b.solid;
 const frame=(u,v)=>axis(u[0],y,u[1],Math.atan2(v[1]-u[1],v[0]-u[0]));
 const p=frame(e,a),rear=frame(d,c);
 const span=Math.hypot(a[0]-e[0],a[1]-e[1]),depth=Math.hypot(d[0]-e[0],d[1]-e[1]);
 const left=2.74,right=7.94,rise=4.4,trim=0xd6d2c9;
 const point=(p,t)=>[p.x+p.rx*t,p.z+p.rz*t];
 for(const [u,v] of [[0,left],[right,span]]){
  S.contact?.house(id,[point(p,u),point(p,v),point(rear,v),point(rear,u)],y-6,H+6);
 }
 const top=poly.map(([x,z])=>[x,y+H,z]);
 S.quad(top[0],top[3],top[2],top[1],world.winter?0xe9eff5:0x626569);
 for(const [f,l,gates] of [[frame(a,e),span,true],[rear,span,true],[frame(e,d),depth,false],[frame(c,a),depth,false]]){
  const front=f!==rear,lo=front?l-right:left,hi=front?l-left:right;
  if(gates&&front){streetWall(b,g,world,f,l,lo,hi,H);continue}
  const panels=gates?[[0,lo],[hi,l]]:[[0,l]];
  for(const [i,j] of panels){
   band(b.concrete,f,(i+j)/2,-6,0,j-i,6.6,0x89857e);
   band(b.lime,f,(i+j)/2,.6,0,j-i,rise-.6,0xaaa79f,[0,0,(j-i)/4,1]);
  }
  band(b.lime,f,l/2,rise,0,l,H-rise,0xbab9b5,[0,0,l/4,3]);
  for(const h of [rise,H-.52,H-.25])S.box(f,l/2,h,-.127,l+.15,.18,.38,trim);
  const n=gates?19:4;
  for(let j=0;j<n;j++){
   const x=(j+.5)*l/n;
   for(let floor=0;floor<4;floor++){
    if(gates&&!floor&&x>lo-.87&&x<hi+.87)continue;
    const variant=(j*3+floor)%8;
    if(front&&gates&&!world.mobile)
     windowBay(b,f,x,1.05+floor*3.94,-.035,1.61,2.52,'flat',variant,trim,true,.87);
    else pane(b,f,x,1.05+floor*3.94,-.035,1.61,2.52,'flat',variant,.87);
   }
  }
 }
 const middle=(left+right)/2;
 S.box(p,middle,rise-.05,-depth/2,right-left,.18,depth,0x706a62);
 for(const sign of [-1,1]){
  const t=sign<0?left:right;
  const f=frame(point(sign<0?rear:p,t),point(sign<0?p:rear,t));
  band(S,f,depth/2,-1,0,depth,rise+1,0x494850);
  // Original angular skyline. No reproduction of the photographed artwork.
  for(let j=0;j<12;j++){
   const x=(j+.5)*depth/12,h=1.28+((j*7)%5)*.37;
   const tone=[0xc76944,0xd59d60,0x54867e,0x6a8fa1,0xb64e3d][j%5];
   band(S,f,x,.16,-.023,1.15,h,tone);
   S.tri(at(f,x-.57,h+.16,-.023),at(f,x+.57,h+.16,-.023),at(f,x,h+.95,-.023),0xf0cd91,undefined,[-f.fx,0,-f.fz]);
   for(const dx of [-.24,.24])band(S,f,x+dx,h-.52,-.035,.25,.49,0x334659);
  }
  S.box(p,t+sign*.145,-.31,.14,.28,rise+.38,.38,trim);
 }
}
