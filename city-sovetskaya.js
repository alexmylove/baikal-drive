import {mark} from './history-tags.js';
// 25 Октября → Советская. Reference stations in qa/city/REFERENCES.md.
// +x along the facade, +z into it. These meshes are local to 250 m sectors.
import * as T from 'three';
import {at,axis,boardTexture,roadSign} from './mesh.js';
import {relief,frame,band,ball,ribbon,steps,sign,pin} from './city-parts.js';
import {fence,railing,streetGround} from './city-street.js';
import {addressPlate,districts,footprint,storey} from './city-parcels.js';
import {districts as outlines} from './geo/districts.js';
import {pane} from './city-windows.js';
import {width} from './route.js';

const cream=0xf5ebda,stone=0xb9b1a6,verdigris=0x3e6258;
const gold=0xb89144,black=0x222829,slate=0x454b50,PI=Math.PI;
const tau=2*PI;
function face(c){
 // Leave the brown panels visible between the twelve separate indices.
 c.fillStyle='#ffffff';
 for(let i=0;i<12;i++){
  c.save();c.translate(256,256);c.rotate(i*tau/12);
  c.fillRect(-6,-246,12,57);c.restore()
 }
}
function cityMap(c){
 c.lineWidth=9;c.lineJoin='round';c.strokeStyle='#ffffe8';
 for(let j=0;j<outlines.length;j++){
  const path=outlines[j];c.beginPath();
  for(let i=0;i<path.length;i+=2)c.lineTo(32+path[i]*.96,32+path[i+1]*.96);
  c.closePath();c.fillStyle=j===3?'#d6301c':'#382e2455';c.fill();c.stroke()
 }
}
// Slab on the triangular island. It shares the same minute as the driver display.
function october(world,b,g){
 const s=2973.3,p=frame(world.route.at(s),15.43,0,0,.49);
 p.y=world.paving(p.x,p.z)+.037;
 for(let k of [-1,1])for(let n=0;n<3;n++){
  const x=k*(3.25+n*1.14),h=1.09+.13*n;
  const pos=at(p,x,.032,.42);
  b.solid.rod(pos,at(p,x,h,.42),.826,world.winter?0x9ca5a5:0x435337,9,.665)
 }
 const B=b.solid,W=3.64;
 B.box(p,0,-1.2,0,5.63,1.35,2.52,0xa2988b);
 B.box(p,0,.157,0,4.59,.18,1.314,0x646263);
 B.box(p,0,.31,0,W,7.64,.75,0x463d36);
 B.contact?.box(p.x,p.y,p.z,p.h,W,.79,8,'district');
 for(let i=0;i<43;i++){
  const y=.326+i*.177,x=i%3;
  const col=[0x87634c,0x815b46,0x835b40][x];
  B.box(p,0,y,0,W+.017,.16,.778,col);
  for(const k of [-1,1])B.box(p,k*(W*.5-.18),y+.078,-.393,.014,.014,.02,0xc0ad95)
 }
 for(const k of [-1,1])b.metal.box(p,k*(W*.5),.31,0,.082,7.697,.806,0x372f28);
 B.box(p,0,7.964,0,3.8,.103,.872,world.winter?0xebeff1:0x454035);
 roadSign(g,p,0,2.152,-.422,3.21,3.21,boardTexture(1024,1024,cityMap));
 const name=sign(g,p,0,4.36,-.442,3.241,.498,'ОКТЯБРЬСКИЙ','#fffdf0','','bold 103px Arial',5);
 // Keep each letter centred even on canvases without letterSpacing.
 const district=roadSign(g,p,0,.607,-.442,3.241,.408,boardTexture(1024,128,(c,w,h)=>{
  c.fillStyle='#fffdf0';c.font='bold 103px Arial';
  c.textAlign='center';c.textBaseline='middle';
  for(let i=0;i<5;i++)c.fillText('ОКРУГ'[i],w*(.08+.21*i),h*.55)
 }));
 district.material.side=T.FrontSide;
 for(const label of [name,district])label.material.emissive.setHex(0xb3a38b);
 const dial=roadSign(g,p,0,6.169,-.462,2.277,2.277,boardTexture(512,512,face));
 dial.material.side=T.FrontSide;
 const metal=new T.MeshBasicMaterial({color:0xff5124});metal.userData.local=true;
 const hand=(l,w,z)=>{
  const mesh=new T.Mesh(new T.BoxGeometry(w,l,.026).translate(0,l*.4,0),metal);
  mesh.position.z=z;dial.add(mesh);return mesh
 };
 const hour=hand(.774,.045,.028),minute=hand(1.055,.034,.066);
 ball(b.metal,p,0,6.169,-.564,.069,0xff5124,12);
 g.userData.clock=t=>{
  minute.rotation.z=-tau*(t%60)/60;
  hour.rotation.z=-tau*(t%720)/720
 };
 g.userData.clock(615)
}

function memorial(world,b,g){
 const p=frame(world.route.at(3147.2),-28.68,0,0,-.988);
 p.y=world.paving(p.x,p.z)+.061;
 const snow=world.winter,B=b.solid;
 // Pave the corner continuously up to the existing walk on each side.
 const apr=(x,z)=>{
  const v=at(p,x,0,z),e=world.route.past(v[0],v[2],3147.2);
  v[1]=Math.max(world.ground(v[0],v[2],e)+.085,e.y+.154,
    p.y-.32-Math.max(0,-z-9.4)*.085);
  return v
 };
 for(let i=0;i<18;i++)for(let j=0;j<10;j++){
  const mark=(a,h)=>{
   const x=(a/18-.5),t=h/10;
   return apr(x*(24.5-9.1*t),-4.1-t*(15.88-11.8*x))
  };
  const corners=[mark(i,j),mark(i+1,j),mark(i+1,j+1),mark(i,j+1)];
  if(corners.some(([x,,z])=>{const q=world.route.past(x,z,3147.2);return q.d>width(q.s).l-.74}))continue;
  b.sidewalk.quad(...corners,snow?0xe5e8e9:0xe2ddd1,[i/3,j/3,(i+1)/3,(j+1)/3],[0,1,0])
 }
 for(let k of [-1,1]){
  const pedestal=frame(p,k*1.72,0,-6.49);
  pedestal.y=apr(k*1.72,-6.49)[1]-.16;
  B.box(pedestal,0,0,0,.98,.396,.692,0x71443a);
  B.box(pedestal,0,.35,0,.86,1.694,.428,0x91453b);
  B.box(pedestal,0,.653,-.223,.754,1.229,.045,0x4c4947);
  for(let j=0;j<9;j++)B.box(pedestal,0,1.648-j*.086,-.256,j===8?.317:.582,.016,.023,0xb7ae9a)
 }
 // Paired flights and open pavilion beyond the corner of Parkovaya.
 B.box(p,0,-1.82,.38,23.5,2.995,8.73,stone);
 B.box(p,0,1.168,.38,23.928,.157,8.963,snow?0xe9ecec:0xd9d3c9);
 for(const k of [-1,1]){
  const x=6.779*k;
  steps(b,p,x,-.409,-9.41,6.36,5.694,1.744,11,snow);
  for(const m of [-1,1]){
   const d=x+m*3.165;
   ribbon(B,p,d,.04,-9.44,d,1.759,-3.88,.386,.168,cream);
   ribbon(B,p,d,-1.56,-9.44,d,.159,-3.88,.294,1.61,stone);
   for(let j=0;j<4;j++){
    const u=j/3;B.box(p,d,1.71*u-.413,-9.4+5.52*u,.481,.773,.481,cream)
   }
  }
  for(const z of [-2.734,1.678])for(const a of [3.3,6.81,10.22]){
   const d=a*k;
   B.box(p,d,1.297,z,1.03,.448,1.03,0xded7cd);
   B.rod(at(p,d,1.735,z),at(p,d,5.66,z),.363,cream,12,.286);
   for(const [y,r,h] of [[1.71,.454,.14],[1.84,.395,.116],[5.532,.335,.12],[5.651,.424,.163]])
    B.rod(at(p,d,y,z),at(p,d,y+h,z),r,0xede4d4,12);
   B.box(p,d,5.79,z,1.027,.255,1.027,cream)
  }
  for(const [y,w,h,col] of [[5.965,8.544,.728,0xede1d1],[6.688,8.86,.19,cream],[6.854,8.92,.133,snow?0xe9eef4:verdigris]])
   B.box(p,6.8*k,y,-.53,w,h,5.95,col);
  const c=frame(p,k*8.46,0,-.483);
  for(let i=-1;i<=1;i++){
   const h=i===0?2.036:1.824,x=i*1.126;
   B.box(c,x,1.327,0,1.008,h,.422,0x92453c);
   B.box(c,x,1.664,-.228,.859,h-.477,.074,0xbca097);
   for(let j=0;j<8;j++)B.box(c,x,1.91+j*.101,-.278,j===7?.471:.638,.024,.013,0x706256)
  }
 }
 const ring=(radius,y,rt,h,col)=>B.rod(at(p,0,y,-.52),at(p,0,y+h,-.52),radius,col,32,rt);
 for(let j=0;j<8;j++){
  const a=(j+.5)*PI/4,x=2.76*Math.sin(a),z=-.52+2.76*Math.cos(a);
  B.box(p,x,1.3,z,.805,.352,.805,stone);
  B.rod(at(p,x,1.65,z),at(p,x,6.326,z),.283,cream,10,.236);
  B.box(p,x,6.278,z,.712,.281,.712,cream)
 }
 ring(3.43,6.489,3.477,1.018,cream);ring(3.71,7.411,3.71,.234,0xe6d8c6);
 const roof=snow?0xd4e1e4:verdigris;
 for(const [a,y,d,h] of [[3.854,7.621,3.39,.428],[3.39,8.049,2.54,.616],[2.54,8.665,1.33,.429],[1.33,9.094,.627,.301]])ring(a,y,d,h,roof);
 ring(.581,9.386,.465,.816,cream);ring(.612,10.173,.229,.474,verdigris);
 ring(.233,10.62,.029,1.865,gold);ball(B,p,0,12.451,-.52,.118,gold);
 B.box(p,0,10.865,-.52,.069,1.2,.072,gold);B.box(p,0,11.616,-.52,.728,.078,.073,gold);
 sign(g,p,0,6.962,-4.054,4.069,.482,'ИЕРУСАЛИМСКАЯ ГОРА','#655741','','700 97px Georgia');
 pin(world,g,'parkHill','Иерусалимская гора',3149,p,0,7.745,-.43);
 B.contact?.box(p.x,p.y-1,p.z,p.h,23.5,8.7,2.32,'memorial')
}


const blocks={
 1562119501:{n:9,brick:true,shop:'',step:3.26},
 1562119502:{n:15,brick:true,tower:true,step:3.18},
 133116711:{n:4,shop:'АСФ',step:3.85},
 133116705:{n:4,shop:'',long:true,step:3.71}
};
export const sovietIds=Object.keys(blocks).map(Number);
function offices(world,b,g,o,c){
 const B=b.solid,H=.78+c.step*c.n,grey=0x9b9b92,red=c.tower?0x9d4940:0xa95840;
 footprint(world,b,o,H,o.snow?0xe5e8ed:slate);
 for(const e of o.edges){
  const {p,l,front}=e;
  if(l<.61)continue;
  const back=e.setback>42||o.id===1562119501&&e.s>3553||c.tower&&e.s<3559;
  const bays=Math.max(1,Math.round(l/(c.brick?3.29:3.24))),dx=l/bays;
  const cladding=c.brick?0xe3ded3:0xeae6df;
  storey(b,p,l,0,H,'lime',cladding);
  B.box(p,0,-.224,-.075,l,.96,.175,slate);
  B.box(p,0,H-.21,-.162,l+.187,.213,.37,o.snow?0xe8ecf1:grey);
  if(back){
   band(b.modern,p,0,.81,-.093,l,H-.98,0xe7d9cb,[0,0,l/10,c.n/3]);continue
  }
  for(let i=0;i<bays;i++){
   const x=-l*.5+dx*(i+.5),end=i===0||i===bays-1;
   const dark=c.brick?(i%6===1||i%6===2||end):c.long?i%5>1:true;
   const projecting=c.brick&&front&&i%6===1;
   if(dark)storey(b,p,l/bays,.741,H-.92,c.brick?'brick':'lime',c.brick?red:slate,.91,x,-.042);
   if(!c.brick||end)B.box(p,x-dx*.5+.105,.685,-.133,.214,H-.965,.337,c.brick?cream:0xcacccd);
   if(projecting){
    for(let k of [-1,1])B.box(p,x+k*dx*.453,3.98,-.53,.145,H-4.1,1.08,cladding);
    B.box(p,x,H-.312,-.653,dx,.147,1.33,grey)
   }
   for(let j=0;j<c.n;j++){
    const y=.745+j*c.step;
    if(c.brick&&j>0&&!projecting){
     const shade=.79+.265*o.rnd(),w=Math.min(dx-.54,dark?1.696:1.961);
     const z=-.158;
     B.box(p,x,y+.52,z+.069,w+.183,1.87,.143,0x64666a);
     pane(b,p,x,y+.61,z-.016,w,1.729,'flat',Math.floor(o.rnd()*9),shade);
     relief(B,p,x,y+.544,z-.027,w+.153,.054,.15,cream);
     if(front&&o.rnd()<.086)B.box(p,x+.37,y+.01,-.277,.656,.438,.375,0xcbcbc5);
     continue
    }
    const h=projecting&&j?2.176:j?c.step-.721:2.65;
    const z=projecting&&j?-1.078:-.186;
    const w=dx-(c.brick?.282:dark?.1:.526);
    B.box(p,x,y+.062,z+.095,w+.087,h+.091,.18,0x383c3b);
    const tint=dark?[0x2b4051,0x42545d,0x324852]:[0x47525e,0x596776,0x334651];
    for(let k=-1;k<=1;k++){
     const x0=x+k*w/3,col=tint[Math.floor(o.rnd()*3)];
     band(b.glass,p,x0,y+.153,z-.008,w/3-.054,h-.107,col,undefined,.59)
    }
    const trim=c.brick?cream:0xa0a7a5;
    B.box(p,x,y+h*.76,z-.024,w,.06,.065,trim);
    B.box(p,x,y+.093,z-.037,w+.104,.086,.084,trim);
    if(projecting&&j>0)B.box(p,x,y-.417,z+.542,dx-.056,.563,1.194,red)
   }
  }
  if(!front)continue;
  const x=c.tower?l*.236:-l*.312;
  B.box(p,x,.118,-.42,2.4,2.66,.57,black);
  for(const k of [-1,1])B.box(p,x+k*.532,.261,-.752,1.008,2.327,.143,0x455158);
  B.box(p,x,2.882,-1.092,3.854,.231,2.233,slate);
  steps(b,p,x,.035,-2.066,3.24,1.33,.257,2,o.snow);
  if(c.shop)sign(g,p,0,H-.145,-.321,5.83,1.36,c.shop,'#f8f6e8','#364056','600 112px Arial',10);
  if(o.id!==1562119502)addressPlate(b,g,p,x+1.903,2.09,-.271,o.address)
 }
}

function warning(c){
 c.fillStyle='#d9ef35';c.fillRect(0,0,320,320);
 for(const [color,x,y] of [['#fafafa',296,22],['#bc2417',284,34],['#fffffc',247,78]]){
  c.fillStyle=color;c.beginPath();c.moveTo(160,y);c.lineTo(x,282-(y-22)*.46);c.lineTo(320-x,282-(y-22)*.46);c.fill()
 }
 c.lineCap=c.lineJoin='round';c.strokeStyle='#262524';c.fillStyle='#262524';
 const head=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fill()};
 const limb=(w,x,y,u,v,a,k)=>{
  c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineTo(a,k);c.stroke()
 };
 head(145,147,10);
 limb(16,150,166,154,176,160,187);
 limb(9,148,164,132,180,120,176);
 limb(10,152,165,171,168,178,187);
 limb(12,158,188,135,202,119,229);
 limb(12,158,188,161,213,170,219);
 head(192,177,8);
 limb(12,194,193,198,200,202,209);
 limb(7,195,193,188,192,178,187);
 limb(7,197,193,209,196,215,208);
 limb(9,202,210,188,223,181,238);
 limb(9,202,210,213,231,222,224);
}
function school(world,b,g){
 const r=world.route,p=r.at(3690),d=width(p.s).r+.82;
 b.metal.rod(at(p,d,-.21),at(p,d,4.27),.052,0x78797e);
 roadSign(g,p,d,3.792,-.08,.962,.962,boardTexture(320,320,warning),.101);
 const lim=boardTexture(256,256,c=>{
  c.fillStyle='#cb3422';c.beginPath();c.arc(128,128,127,0,tau);c.fill();
  c.fillStyle='white';c.beginPath();c.arc(128,128,101,0,tau);c.fill();
  c.fillStyle='#171822';c.font='bold 131px Arial';c.textAlign='center';c.fillText('40',128,175)
 });
 roadSign(g,p,d,2.842,-.085,.84,.84,lim,.101);
 const plate=boardTexture(384,152,c=>{
  c.fillStyle='#f6f5ee';c.fillRect(0,0,384,152);
  c.strokeStyle=c.fillStyle='#18191b';c.lineWidth=5;c.strokeRect(6,6,372,140);
  c.textAlign='center';c.font='bold 80px Arial';c.fillText('100 м',192,104,224);
  for(const x of [44,340]){
   c.fillRect(x-5,49,10,72);
   c.beginPath();c.moveTo(x,26);c.lineTo(x+18,60);c.lineTo(x-18,60);c.fill()
  }
 });
 roadSign(g,p,d,2.195,-.092,.894,.354,plate,.101);

 // The 2026 photographed 40 roundel is centered across the approach
 // before the fork. Preserve its original emitted survey-model offset
 // when the simulation restores separate forward traffic lanes.
 const centre=3.411423039999999,ink=world.winter?0xaaa79b:0xe4e1d8;
 const xy=(x,y)=>at(r.at(3696+y),centre+x,.017);
 const face=(a,c,e,f)=>b.paint.quad(a,c,e,f,ink,undefined,[0,1,0]);
 const oval=(x,rx,ry,dx,dy,count)=>{
  const point=(j,k)=>xy(x+(rx-k*dx)*Math.cos(j*tau/count),(ry-k*dy)*Math.sin(j*tau/count));
  for(let j=0;j<count;j++)face(point(j,0),point(j+1,0),point(j+1,1),point(j,1))
 };
 oval(0,1.16,2.54,.125,.25,48);
 oval(.414,.337,1.264,.142,.283,28);
 face(xy(-.318,-1.23),xy(-.17,-1.23),xy(-.17,1.23),xy(-.318,1.23));
 face(xy(-.77,-.49),xy(-.318,-.49),xy(-.318,-.215),xy(-.77,-.215));
 face(xy(-.17,-.49),xy(-.045,-.49),xy(-.045,-.215),xy(-.17,-.215));
 face(xy(-.77,-.215),xy(-.61,-.215),xy(-.318,.751),xy(-.318,1.23));
 const s=3756,q=r.at(s),offset=width(s).r+.708;
 b.metal.rod(at(q,offset,-.16),at(q,offset,3.61),.051,0x868885);
 roadSign(g,q,offset,3.11,-.086,2.13,1.233,boardTexture(540,312,c=>{
  c.fillStyle='#17539c';c.fillRect(0,0,540,312);c.strokeStyle='#fff';c.lineWidth=7;c.strokeRect(7,7,526,298);
  c.lineWidth=17;
  for(let k=0;k<3;k++){
   const x=89+174*k;
   c.beginPath();c.moveTo(x,269);c.lineTo(x,103);c.lineTo(x+(k?65:-65),103);c.stroke();
   c.save();c.translate(x,103);c.scale(k?1:-1,1);
   c.beginPath();c.moveTo(27,-41);c.lineTo(64,0);c.lineTo(27,41);c.stroke();c.restore()
  }
 }),.09)
}
export function sovetskaya(world,b,g,i){
 if(i===11)october(world,b,g);
 if(i===12)mark(b,'parkHill',()=>memorial(world,b,g),g);
 if(i===14)school(world,b,g);
 if(i<=12)fence(world,b,i,2983,3052,14.01,'iron',3.3);
 if(i>=12){
  // OSM 26300174 turns at node 288115697. Join the outer stair cheek
  // to the first existing post without fencing the gate at 2702402730.
  if(i===12){
   const corner={x:-17383.47,z:-13763.92},first=world.route.at(3159,-13.283);
   const join=(a,c)=>{
    const y=world.paving(a.x,a.z)+.064,dy=world.paving(c.x,c.z)+.064-y;
    const dx=c.x-a.x,dz=c.z-a.z;
    const p=axis(a.x+dx*.5,y,a.z+dz*.5,Math.atan2(dz,dx));
    railing(b,p,Math.hypot(dx,dz),dy,'park',world.winter)
   };
   join({x:-17385.36,z:-13768.77},corner);
   join(corner,first)
  }
  fence(world,b,i,3159,3662,-13.283,'park',4.131);
  streetGround(world,b,i,3163,3662,-13.05,-10.851,'turf',-1);
  streetGround(world,b,i,3463,3590,10.06,16.49,'sidewalk',1);
  streetGround(world,b,i,3609,3684,10.06,16.52,'sidewalk',1)
 }
 districts(world,b,g,i,blocks,offices)
}
