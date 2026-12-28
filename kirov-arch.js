// Lenina 14B. The simplified sector polygon spans OSM service 784118394.
// Preserve its roof, split the two ground-floor piers around the passage.
import {axis,at,roadSign,boardTexture} from './mesh.js';
import {band} from './city-parts.js';
import {windowBay,pane} from './city-windows.js';

// Original lake-and-swifts frieze. The paint follows the blank brick frontage
// facing the parking lot. No external raster is referenced, packed or cached.
function paintedWall(g,p,x,y,w,h,compact){
 const tex=boardTexture(compact?1024:2048,compact?80:160,(c,W,H)=>{
  c.scale(W/2048,H/160);
  const poly=(col,...xy)=>{
   c.fillStyle=col;c.beginPath();c.moveTo(xy[0],xy[1]);
   for(let j=2;j<xy.length;j+=2)c.lineTo(xy[j],xy[j+1]);c.closePath();c.fill()
  };
  const circle=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
  const ground=c.createLinearGradient(0,0,2048,0);
  for(const [v,col] of [[0,'#235375'],[.21,'#35857f'],[.47,'#c3a3a6'],[.74,'#ebbd78'],[1,'#6ababc']])ground.addColorStop(v,col);
  c.fillStyle=ground;c.fillRect(0,0,2048,160);
  for(const [x,y,r,col] of [[376,87,85,'#ef9760'],[1622,89,81,'#ffe6ac'],[117,45,34,'#4289ac'],[1961,24,64,'#508e99']])circle(x,y,r,col);
  for(let j=0;j<18;j++){
   const x=j*127-91,y=14+(j*37)%57;
   poly(j%3?'#386178':'#375174',x-82,142,x+56,y,x+178,114,x+220,152);
   poly('#dce6d7',x+15,y+35,x+56,y,x+113,y+43,x+69,y+24,x+60,y+40,x+52,y+20,x+34,y+32);
   poly(j%2?'#248686':'#599f98',x-40,135,x+52,y+43,x+165,114,x+101,149);
  }
  poly('#1e454c',0,108,290,118,510,90,721,112,1359,103,1471,81,1805,113,2048,88,2048,160,0,160);
  for(let i=0;i<42;i++){
   const a=i*53;
   poly(i%2?'#69c7b5':'#e1b963',a-85,137,a+78,118+i%8,a+39,132+i%9,a-8,141);
  }
  for(const [x,y,s] of [[76,58,1.13],[212,29,.82],[490,48,.79],[1575,67,1.06],[1813,41,.66],[1900,81,1.05]]){
   c.save();c.translate(x,y);c.scale(s,s);c.rotate(-.18);
   poly('#232837',-66,-24,-48,-19,-19,-1,0,3,31,-14,81,-24,43,-6,7,12,6,21,18,33,-3,22,-17,36,-12,16,-33,5);
   c.restore();
  }
  c.save();c.transform(1,-.037,-.152,1,1026,81);c.textAlign='center';c.textBaseline='middle';c.font='900 137px Arial';
  c.lineJoin='round';const word='ИРКУТСК';
  for(const [col,thick,d] of [['#311f37',21,6],['#dfa270',14,2],['#182b45',8,0]]){
   c.lineWidth=thick;c.strokeStyle=col;c.strokeText(word,-d,d,792)
  }
  c.fillStyle='#f8d787';c.fillText(word,0,0,792);c.restore();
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
function streetWall(b,g,world,p,l,lo,hi,H){
 const B=b.solid,M=b.metal,colour=0xd99d7f;
 const red=(u,v,y,h)=>band(b.brick,p,(u+v)/2,y,0,v-u,h,colour,[u/3.3,0,v/3.3,h/3.3]);
 // No windows along the long wall. Only the through passage breaks the base.
 red(0,l,4.4,H-4.4);red(0,lo,-4,8.4);red(hi,l,-4,8.4);
 paintedWall(g,p,lo/2,1.15,lo-.13,4.37,world.mobile);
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
