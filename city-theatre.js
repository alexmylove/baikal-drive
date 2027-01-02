import {portico} from './city-heritage.js';
import {mark} from './history-tags.js';
// Загурского. Both public walkways were measured separately, OSM ways
// 1546532181 and 165373704. Coordinates in the street frame at Sedova, 26.
import {MeshStandardMaterial,ShapeUtils,Vector2} from 'three';
import {at,axis,Batch,boardTexture} from './mesh.js';
import {relief,band,frame,half,post,ball,ribbon,sign,steps,pin} from './city-parts.js';
import {rng} from './route.js';
import {birch} from './verge.js';
export const theatreIds=[129822169,1495929070,1495929071,727086191,232983999,232983995,727086189,125726886,533712904];
const concrete=0xd4cbb8,trim=0xefe9de,stone=0x9f9e98,steel=0x536779,black=0x364048,glass=0x384950;
const deck=9.76;
function rails(b,p,width,z,winter){
 b.metal.contact?.edge(at(p,-width/2,.12,z),at(p,width/2,.12,z),.039,.98,'theatre-rail');
 for(let h of [.12,.89,1.08])b.metal.box(p,0,h,z,width,.045,.06,black);
 const N=Math.round(width/.149);
 for(let j=0;j<=N;j++){
  const x=(j/N-.5)*width;
  if(j%10===0||j===N)b.metal.box(p,x,0,z,.06,1.12,.07,black);
  else band(b.metal,p,x,.12,z,.027,.96,black);
 }
 if(winter)b.snow.box(p,0,1.125,z,width,.03,.095,0xf5f8ff)
}
function globe(b,p,x,y,z,height=2.3){
 post(b,p,x,y,z,height,black,.058);
 b.metal.rod(at(p,x,y+height-.19,z),at(p,x,y+height,z),.055,0x353c3d,8,.139);
 ball(b.solid,p,x,y+height+.171,z,.196,0xf8f2e7,8,true)
}
function crossing(b,p,x,z,u,v,w,winter){
 // Extend just the floor into the existing abutment at either end.
 const len=Math.hypot(u-x,v-z),q=frame(p,(x+u)*.5,deck,(z+v)*.5,-Math.atan2(v-z,u-x));
 b.solid.box(q,0,-.35,0,len+.28,.342,w,0xb6b8b1);
 if(winter)b.snow.box(q,0,-.01,0,len+.28,.052,w,0xf1f6ff);
 b.solid.contact?.stepTop(winter?b.snow:b.solid);
 for(let k of [-1,1]){
  const offset=k*(w*.5-.17),c=k*(w*.5-.55);
  b.metal.box(q,0,-.4,offset,len,.119,.21,steel);
  b.metal.box(q,0,-1.21,c,len,.89,.147,steel);
  for(let h of [-1.25,-.515])b.metal.box(q,0,h,c,len,.095,.43,steel);
  for(let d=-len*.5+.5;d<len*.5;d+=2.9)b.metal.box(q,d,-1.17,c,.084,.78,.344,steel);
  rails(b,q,len,offset,winter);
  for(let t=0;t<=4;t++)globe(b,q,len*(t/4-.5),0,offset,2.34)
 }
 const n=Math.floor(len/3.6),span=len/n;
 for(let j=0;j<n;j++){
  const a=-len*.5+j*span,c=w*.5-.63;
  b.metal.box(q,a,-1.1,0,.12,.74,c*2,steel);
  for(let k of [-1,1])b.metal.rod(at(q,a,-1.134,c*k),at(q,a+span,-.97,-c*k),.064,steel,4)
 }
 for(let d of [-11.4,10.48]){
  let s=(d-(x+u)*.5)/Math.cos(q.h-p.h);
  for(let k of [-1,1]){
   let z=k*w*.26;
   b.concrete.rod(at(q,s,-10.7,z),at(q,s,-1.65,z),.417,0xe4e1d9,14);
   b.solid.rod(at(q,s,-2.14,z),at(q,s,-1.6,z),.43,stone,14,.62);
   b.metal.box(q,s,-1.42,z,.39,.2,.39,black)
  }
  b.concrete.box(q,s,-1.74,0,1.19,.351,w,0xe2e1d8)
 }
}
// Changes of direction in the wings of way 1495929071, in the street
// frame at 2850 m. The terrace below, the foyer and the tall fly tower
// are separate. Roof levels are visual estimates, not survey heights.
function wing(b,p,path,top,winter){
 const pt=([x,z],h)=>at(p,x,h,z);
 for(let i=0;i<path.length;i++){
  const a=path[i],c=path[(i+1)%path.length];
  b.solid.quad(pt(a,4),pt(c,4),pt(c,top),pt(a,top),0xdeceb6,undefined,null,.71);
  b.solid.quad(pt(a,top),pt(c,top),pt(c,top+.29),pt(a,top+.29),trim);
  if(i>0&&i<path.length-1)
   b.solid.tri(pt(path[0],top+.29),pt(c,top+.29),pt(a,top+.29),winter?0xebf0f3:0x787777)
 }
}
// One line on the limestone lintel, as seen from the square on 03.09.2025.
// Parallel cutouts share a single alpha mask and draw call. A shallow dark
// return gives the raised lettering depth at street angles without a font asset.
function foyerLetters(g,foy){
 const ink=boardTexture(2048,176,(c,w,h)=>{
  c.font='bold 150px Georgia, serif';c.textAlign='center';c.textBaseline='middle';
  c.fillStyle='#fff';c.fillText('Музыкальный театр им. Н.М. Загурского',w*.5,h*.51,w*.99)
 });
 const relief=new Batch();
 const layer=(x,y,z,color)=>band(relief,foy,x,y,z,26.64,2.39,color);
 layer(-.13,12.16,-.628,0x867f74);
 for(let i=0;i<6;i++)layer(0,12.46,-.646-.032*i,0x15382e);
 layer(0,12.46,-.838,0x197052);
 const material=new MeshStandardMaterial({map:ink,alphaTest:.39,vertexColors:true,roughness:.48});
 material.userData.local=true;
 relief.emit(g,material,false,true).name='Загурского · вывеска'
}
// Flat limestone panels, set-back glass side walls and high stage house.
function hall(world,b,g,p){
 const winter=world.winter,S=b.solid,M=b.metal;
 const block=(x,z,w,l,top,color=concrete,base=4)=>{
  S.box(p,x,base,z,w,top-base,l,color);
  S.box(p,x,top-.24,z,w+.14,.29,l+.13,trim);
  M.box(p,x,top+.035,z,w+.21,.065,l+.21,winter?0xebf0f3:0x787777)
 };
 wing(b,p,[[-111,41.8],[-126.8,47],[-126.9,76.5],[-112,81.4]],21.2,winter);
 wing(b,p,[[-111,34.4],[-112.2,88.4],[-94.2,88.8],[-93,34.8]],25.9,winter);
 wing(b,p,[[-94,42.4],[-94.2,80.6],[-85.3,78.5],[-85.4,44.1]],23.2,winter);
 wing(b,p,[[-83.9,37.7],[-86,48],[-85.3,78.5],[-84.3,85.4],[-74.4,82.4],[-74,41]],26.8,winter);
 wing(b,p,[[-74,38.3],[-74.5,85.6],[-61.8,85.7],[-61.4,38.5]],25.64,winter);
 block(-101.5,61.7,16.3,29.4,38.2,0xe5ddcb);
 block(-101.5,61.7,14.4,27.3,39.2,0xc9c3b9,37.9);
 // Narrow precast fins on the tour are legible against the sky even from Babr.
 for(let j=0;j<=9;j++){
  // Rear caps sit 35 mm inside the opaque stage tower at z=47.
  relief(S,p,-109.4+j*1.72,26,46.94,.104,11.86,.19,0xd3cbbd);
  S.box(p,-93.32,26.13,48+j*3.1,.19,11.86,.1,0xd1c7b5)
 }
 for(let [pos,z] of [[-110.6,34.36],[-95.12,34.63],[-67.61,38.19],[-75.5,40.13],[-87.66,43.04]]){
  let q=frame(p,pos,0,z);
  band(M,q,0,9.3,-.08,1.34,15.86,glass);
  S.box(q,0,9.4,-.07,.2,15.79,.16,trim);
  for(let j=0;j<6;j++)band(S,q,0,10.1+j*2.7,-.15,1.37,.1,stone)
 }
 // Follow the surveyed slight skew instead of clipping the windows behind
 // the newly aligned stage wall.
 const stage=frame(p,-111,0,34.4,-Math.atan2(.4,18));
 for(let j=0;j<14;j++){
  band(M,stage,2+j*1.03,20.84,-.06,.79,2.54,glass);
  band(M,stage,1+j*1.15,12.6,-.06,.74,2.04,glass)
 }
 const foy=frame(p,-48.98,deck,62.29,-half);
 S.box(foy,0,-1,6.53,26.18,13.43,13.16,0x45535c);
 for(let k of [-1,1]){
  // The wings widen AWAY from the front. The previous inverted angle
  // buried the entire side wall inside the dark rectangular glass box.
  const a=frame(foy,k*13.08,0,-.03,k*.326);
  S.box(a,0,-3.93,6.72,.38,19.1,13.5,0xece1c9);
  const side=frame(a,k*.204,0,6.72,-k*half);
  for(let j=0;j<8;j++){
   const x=(j-3.5)*1.623;
   band(b.glass,side,x,.09,-.027,1.622,11.67,j%2?0x536e7c:0x405964,undefined,.47);
   band(S,side,x-.811,.02,-.229,.159,11.89,trim);
  }
  for(const h of [3.1,4.76,7.14,9.52,11.74])M.box(side,0,h,-.108,13.1,.105,.17,0x93928d);
  S.box(side,0,11.87,-.136,13.52,3.54,.51,0xe6d9bf);
  S.tri(at(foy,k*13.05,15.39,0),at(foy,k*17.53,15.39,12.78),at(foy,k*13.05,15.39,12.78),trim);
 }
 S.box(foy,0,11.84,6.21,27.78,3.54,13.58,0xe9dfca);
 for(let j=0;j<25;j++)band(S,foy,-13.6+1.132*j,11.9,-.6,.027,3.2,0xc7bfad);
 S.box(foy,0,15.34,6.25,28,.25,13.96,trim);
 M.box(foy,0,15.56,6.25,28.16,.11,14.11,winter?trim:0x6a716c);
 for(let j=0;j<16;j++){
  const x=(j-7.5)*1.62;
  band(b.glass,foy,x,.14,-.138,1.62,11.65,[0x617986,0x5b6d79,0x495d6a,0x535f68][j%4],undefined,.26);
  M.box(foy,x-.81,.08,-.24,.104,11.97,.23,0xa9a7a0);
  S.box(foy,x-.81,4.59,-.3,.148,7.36,.33,0xeae3d5);
  if(j>=3&&j<13){
   M.box(foy,x-.7,.04,-.225,.075,2.96,.12,0xb29a64);
   M.box(foy,x+.48,1,-.28,.057,.69,.15,0xc7b38a)
  }
 }
 for(let h of [2.91,4.8,7.18,9.56,11.75])M.box(foy,0,h,-.21,26.22,.119,.16,0xaca999);
 S.box(foy,0,3.79,-1.48,27.42,.78,3.37,0xf1ead7);
 M.box(foy,0,4.51,-1.49,27.56,.082,3.6,0x666456);
 // Narrow mullions above a tiled lintel and a deep shaded soffit.
 // All finish layers sit on the existing canopy and glazed foyer.
 for(let i=0;i<32;i++){
  const x=(i-15.5)*.81;
  band(S,foy,x,4.59,-.193,.031,7.218,i%2?0x284050:0x374850);
  band(S,foy,x,3.8,-3.176,.025,.761,0xa79e94)
 }
 for(const h of [3.839,4.174,4.478])band(S,foy,0,h,-3.181,27.34,.028,0xc0b6ac);
 for(const side of [-1,1]){
  const x=side*12.971;
  band(S,foy,x,4.611,-.49,.288,7.188,0xcfc5b2);
  band(S,foy,x+side*.209,4.611,-.493,.121,7.188,0xf3ebdb)
 }
 // Split the central door leaves and bring back the horizontal push bars.
 for(let j=0;j<4;j++){
  const x=(j-1.5)*1.62;
  band(M,foy,x,.134,-.421,1.569,2.524,0x47372e);
  band(M,foy,x,.365,-.432,1.356,2.062,0x252930);
  band(M,foy,x,1.052,-.445,1.462,.148,0x614d42);
  band(M,foy,x+.33,1.384,-.451,.131,.131,0xd1ad53)
 }
 portico(world,b,p,foy);
 foyerLetters(g,foy);
 for(let j=0;j<11;j++)band(M,p,-72.8+j*.92,14.78,37.91,.54,8.94,glass);
 // Thin reveal joints and the recess between the front and stage volumes.
 for(let j=0;j<9;j++){
  const x=-83.7+j*1.14,z=37.71+(x+83.9)*.333;
  band(S,p,x,deck,z-.064,.052,16.9,0xb8a995);
 }
 for(const x of [-31,-27])post(b,p,x,deck,11.8,6.15,0x898c8e,.056);
 for(let j=0;j<8;j++){
  S.box(p,-72.9+j*1.37,deck,37.84,.186,15.35,.32,concrete)
 }
 pin(world,g,'zagursky','Музыкальный театр им. Н. М. Загурского',2911,p,-51.5,25.66,55)
}
function plaza(world,b,g,p){
 const S=b.solid,M=b.metal,snow=world.winter,surface=snow?0xe2e7ec:0xcac0ad;
 // The north staircase goes uphill in five flights. The top forms the theatre square.
 S.box(p,-73,-3,40.5,72,12.41,77,stone);
 S.box(p,-54.4,deck-.69,36.9,71.9,.689,58.4,surface);
 S.contact?.stepTop(S);
 S.box(p,-47.5,deck-.68,25.9,60.9,.68,37.5,surface);
 S.contact?.stepTop(S);
 S.box(p,-51.8,deck-1.42,62.76,43.53,1.42,27.7,surface);
 S.contact?.stepTop(S);
 S.box(p,-37.4,-3,57,20.78,12.74,17.4,stone);
 S.box(p,-27.9,-1,22.26,16.9,9.82,30.87,0x645f5a);
 S.box(p,-27.5,-1,42.6,10.06,9.82,13.58,0x71675e);
 // Maintain clearance following the curve at the lower end of ulitsa 25 Oktyabrya.
 for(const [x,z,n] of [[-17.49,10,5],[-19.36,40,4],[-25.51,55,2]]){
  for(let j=0;j<n;j++){
   const v=z+j*5.34;
   b.concrete.rod(at(p,x,-1.7,v),at(p,x,deck-.51,v),.52,0xdedbd2,12);
   S.box(p,x,deck-1.1,v,1.28,.45,1.41,0xcacac6)
  }
 }
 for(const [x,v,span] of [[-19.32,21.32,26.8],[-22.3,42.46,12.3]]){
  let q=frame(p,x,0,v,-half),n=Math.floor(span/1.53);
  let y=world.route.at(2850+v).y-p.y;
  S.box(q,0,deck-2.37,0,span,1.72,.41,0x827871);
  for(let j=0;j<n;j++){
   let x=span*((j+.5)/n-.5);
   band(b.glass,q,x,y-.22,-.32,span/n,5.72,0x3c484b,undefined,.4);
   M.box(q,x-span/(n*2),y,-.34,.093,5.77,.16,0x9c9b95);
   if(j%5===3)band(S,q,x,y+.81,-.37,.95,1.69,j%2?0xa75536:0xd9c282)
  }
  M.box(q,0,y+3.1,-.38,span,.135,.136,0x8e8f91);
  M.box(q,0,y+4.41,-.49,span,.09,1.4,0x595b60);
 }
 const start=-32.7,end=7.68,length=end-start;
 let y=-.59,high=(deck-y)/5;
 S.box(p,-29.22,y-.52,start-.301,23.14,.52,.62,surface);
 S.contact?.stepTop(S);
 for(let j=0;j<5;j++){
  const z=start+length*j/5,a=6.01,land=length/5-a;
  steps(b,p,-29.22,y,z,23.14,a,high,13,snow);
  S.box(p,-29.22,-1.6,z+a+land*.5,23.14,y+high+1.6,land+.05,surface);
  S.contact?.stepTop(S);
  S.box(p,-29.22,-1.6,z+a*.5,23.14,y+1.55,a+.04,0xc6c0b9);
  for(let k of [-1,1]){
   for(let d of [4.1,5.8,11.38]){
    let x=-29.22+k*d;
    ribbon(S,p,x,y,z,x,y+high,z+a,.44,.63,trim);
    ribbon(S,p,x,y+.59,z,x,y+high+.59,z+a,.49,.084,snow?0xf9fcff:0xaca8a2);
    S.box(p,x,y+high,z+a+land*.5,.47,.671,land+.018,trim)
   }
   const x=-29.22+k*4.97;
   ribbon(S,p,x,y+.02,z,x,y+high+.02,z+a,1.61,.39,snow?0xeaeff4:0x6d7f44);
   S.box(p,x,y+high,z+a+land*.5,1.69,.374,land+.04,snow?0xe6e7ea:0x6c834b);
   for(let p0=0;p0<5&&!snow;p0++){
    let f=(p0+.5)/5;
    S.rod(at(p,x,y+f*high+.27,z+f*a),at(p,x,y+f*high+.63,z+f*a),.38,p0%2?0x5c773b:0x567138,7,.28)
   }
   if(j%2===0)globe(b,p,-29.22+k*11.41,y+high+.54,z+a+land*.5)
  }
  y+=high
 }
 for(let z of [15.6,35.6,56.2]){
  for(let x of [-43.3,-29.2])globe(b,p,x,deck,z,3.8)
 }
 for(let x of [-15.79,-13.6,-11.4]){
  const y=world.route.at(2854).y-p.y;
  M.box(p,x,y,3.82,.12,3,.12,black);
  M.box(p,x,y+1.1,3.82,1.95,2.38,.22,black);
  const c=x>-13?'#782730':x>-15?'#3b4962':'#b3854e';
  sign(g,p,x,y+2.32,3.68,1.75,2.15,x>-13?'ТЕАТР':x>-15?'БАЛЕТ':'АФИША','#efe7ce',c,'bold 32px Georgia',3)
 }
 for(let [x,z,len] of [[-17.04,15.2,15.1],[-17.04,33.8,11.1],[-18.49,52.4,12.4]]){
  rails(b,frame(p,x,deck,z,-half),len,0,snow)
 }
 // Shopfronts and the public stairs at the 130th quarter end.
 S.box(p,23.72,deck-.91,43.26,21.1,.9,14.68,surface);
 S.contact?.stepTop(S);
 S.box(p,23.8,-1,43,15.91,9.86,14.01,0x695a51);
 S.box(p,21.02,deck-.66,34.1,10.38,.65,6,0xcfc7b8);
 S.contact?.stepTop(S);
 for(let z of [37.82,48.39]){
  b.concrete.rod(at(p,13.9,-.84,z),at(p,13.9,deck-.83,z),.553,trim,12);
  S.box(p,13.9,deck-1.39,z,1.33,.53,1.45,0xc2bdb6)
 }
 for(let k=0;k<8;k++){
  const q=frame(p,15.73,1.1,37.23+k*1.65,half);
  band(b.glass,q,0,0,0,1.65,5.91,0x4c6066);
  M.box(q,.8,0,-.074,.095,6.45,.16,0x9f9e94)
 }
 const q=frame(p,16.8,0,13.67);
 S.box(q,0,-1.6,0,5.94,5.03,6.61,0x958469);
 S.box(q,0,3.4,0,6.21,.34,6.99,0x72695f);
 for(let j=0;j<3;j++)band(b.glass,q,-1.88+j*1.88,.18,-3.36,1.65,2.88,0x465059);
 S.box(p,21.77,.093,11.316,4.23,.527,.682,surface);
 S.contact?.stepTop(S);
 steps(b,p,21.77,.62,11.65,4.23,19.5,deck-.62,52,snow);
 for(let x of [19.6,23.94]){
  ribbon(S,p,x,.41,11.65,x,deck-.2,31.15,.42,.76,surface);
  M.rod(at(p,x,1.6,11.65),at(p,x,deck+1,31.15),.049,black,6)
 }
 for(let [x,z,len] of [[13.19,42.97,5.26],[23.25,50.6,17.63]]){
  rails(b,frame(p,x,deck,z,x<15?half:Math.PI),len,0,snow)
 }
}
function mall(world,b,g,p){
 const S=b.solid,M=b.metal;
 const r=rng(3112),snow=world.winter;
 const body=frame(p,36.38,0,26.44,half-.283);
 function wing(q,l,top,name){
  S.box(q,0,-1,30.2,l,top+1,60.36,0xcaae88);
  // Match the flat underside too. The ground falls away behind the mall.
  const [x,y,z]=at(q,0,-1,30.2);
  if(name)S.contact?.box(x,y,z,q.h,l,60.36,top+1,'mall-wing',0);
  else{
   const plan=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>
    [x+q.rx*u*l*.5+q.fx*v*30.18,z+q.rz*u*l*.5+q.fz*v*30.18]);
   S.contact?.lowHouse('mall-wing',plan,y,y+top+1);
  }
  S.box(q,0,top-.69,30.2,l+.81,.72,60.95,0xe3c7a2);
  M.box(q,0,top,30.2,l+.94,.23,61.1,snow?trim:0x615f55);
  const n=Math.round(l/4.5);
  for(let j=0;j<n;j++){
   let x=l*((j+.5)/n-.5);
   S.box(q,x-l/(2*n),3,-.17,.54,top-3.74,.61,0xe2caa5);
   for(let k=0;k<4;k++){
    band(b.glass,q,x,2+k*4.54,-.061,l/n-.66,k===0?3.5:3.26,r()>.6?0x516063:0x485352,undefined,.62);
    M.box(q,x,2+k*4.54,-.11,.095,3.2,.15,0x353c3a)
   }
  }
  if(name)sign(g,q,0,top-1.79,-.56,l*.73,1.83,'МОДНЫЙ КВАРТАЛ','#92413b','','bold 98px Arial',10)
 }
 wing(body,51.25,21.25,true);
 wing(frame(p,48.3,0,79.7,half-.283),51,19.58,false);
 wing(frame(p,44.08,0,122.87,half-.283),44.81,20.76,false)
}
// Dom muzyki, Kommunarov 10A, way 533712904. Keep the six sector-005
// contact edges in scenery.house. The street elevation and glazed east
// return follow the BaikalGo and Ronson views. Heights are visual estimates.
function musicHouse(world,b,g){
 const plan=[[-17684.6,-13890],[-17665.3,-13882.8],[-17660.5,-13892.8],[-17669.4,-13896.4],[-17664.6,-13907.2],[-17679,-13902.7]];
 const x=plan.reduce((s,v)=>s+v[0]/6,0),z=plan.reduce((s,v)=>s+v[1]/6,0);
 const y=world.ground(x,z,world.route.past(x,z));
 const S=b.solid,M=b.metal,G=b.glass,brick=0x914a36,face=0xdacfb9,frame=0x443b36;
 const snow=world.winter,cap=snow?0xe5e9ee:0x575755,H=11.42,ledge=4.65;
 const edge=([a,c],[u,v])=>[axis(a,y,c,Math.atan2(v-c,u-a)),Math.hypot(u-a,v-c)];
 const [p,L]=edge(plan[0],plan[1]),[sx,,sz]=at(p,3.84);
 const upper=[[sx,sz],...plan.slice(1)];
 function slab(poly,h){
  const points=poly.map(([a,c])=>[a,y+h,c]);
  for(const [i,j,k] of ShapeUtils.triangulateShape(poly.map(v=>new Vector2(...v)),[]))
   S.tri(points[i],points[k],points[j],cap)
 }
 slab(plan,ledge);slab(upper,H);
 for(let k=0;k<6;k++){
  const [q,l]=edge(plan[k],plan[(k+1)%6]);
  // Low brick courses share the registered house perimeter; no extra wall.
  for(let i=0;i<5;i++)band(b.brick,q,l/2,-1.35+i*1.2,0,l,1.2,brick,[0,i*.45,l/3.2,(i+1)*.45]);
  const [u,w]=edge(upper[k],upper[(k+1)%6]);
  band(b.concrete,u,w/2,ledge,0,w,H-ledge,face,[0,0,w/6,1]);
  M.box(u,w/2,H-.08,0,w+.035,.105,.133,cap);
  if(k>1)continue;
  // The stone panels turn the corner. Use shallow seams only on public faces.
  const count=Math.round(w/.74);
  for(let j=1;j<count;j++)band(S,u,w*j/count,ledge,-.012,.019,H-ledge,0xb6ac9e);
  for(let j=1;j<9;j++)band(S,u,w/2,ledge+j*(H-ledge)/9,-.014,w,.02,0xb6ac9e)
 }
 function glazing(q,left,right,h,t,bars){
  const w=right-left,c=(left+right)/2;
  band(S,q,c,h,-.035,w,t,frame);
  band(G,q,c,h+.095,-.055,w-.19,t-.19,0x49606a,undefined,.67);
  for(const u of bars)band(M,q,left+w*u,h,-.079,.088,t,frame)
 }
 glazing(p,7.83,L-.57,3.21,1.43,[.14,.2,.43,.49,.67,.72,.94]);
 glazing(p,5.19,10.35,6.42,.99,[.13,.22,.71,.81,.92]);
 const [side,W]=edge(plan[1],plan[2]);
 glazing(side,.32,2.54,3.21,1.43,[.74]);
 glazing(side,1.84,W-.79,4.69,5.69,[.24,.5,.76]);
 for(const h of [6.64,9.29])band(M,side,(W+1.05)/2,h,-.087,W-2.63,.08,frame);
 // Low porch on the left. Steps rise towards the door, in front of the
 // ribbon window, with shallow relief. Keep the public footway clear.
 const wall=(a,h,c,t,d)=>band(b.brick,p,(a+c)/2,h,d,c-a,t,brick,[0,0,(c-a)/3.2,t/2.66]);
 wall(0,4.62,6.37,1.33,-.097);wall(0,5.95,6.37,.73,-.097);
 S.box(p,3.185,4.62,.454,6.37,2.06,1.04,brick);
 M.box(p,3.185,6.68,.35,6.37,.082,1.019,cap);
 band(G,p,3.47,3.76,-.106,5.42,.85,0x483e36);
 for(const a of [1.21,2.27,5.91])band(M,p,a,3.76,-.128,.072,.85,frame);
 wall(0,2.24,9.96,1.37,-.15);
 wall(0,.38,4.96,1.07,-.148);wall(0,1.45,4.96,.79,-.148);
 band(G,p,7.44,1.19,-.07,4.94,1.02,0x3a4345);
 for(let j=0;j<10;j++){
  const h=1.23+j*.183;
  const a=13.832-j*.404,c=a-.404;
  band(S,p,a-.202,1.14,-.184,.404,h-1.14,0x594b41);
  S.quad(at(p,c,h,-.184),at(p,a,h,-.184),at(p,a,h,0),at(p,c,h,0),snow?0xe2e6ec:0xb1a79b);
  S.quad(at(p,a,h-.183,-.184),at(p,a,h-.183,0),at(p,a,h,0),at(p,a,h,-.184),0x78675d);
  band(S,p,a-.202,h-.037,-.19,.404,.037,snow?0xe2e6ec:0xb1a79b)
 }
 wall(0,.08,16.53,1.06,-.202);
 M.box(p,8.265,1.14,-.121,16.53,.05,.221,cap);
 M.box(p,4.98,3.61,-.092,9.96,.067,.182,cap);
 const ink=boardTexture(512,104,(ctx,w,h)=>{
  ctx.font='bold 40px Arial';ctx.textAlign='center';ctx.fillStyle='#f9e7c8';
  ctx.fillText('ДОМ МУЗЫКИ',w/2,42,w*.95);ctx.fillText('ДЕНИСА МАЦУЕВА',w/2,90,w*.95)
 });
 const letters=new Batch();
 band(letters,p,3.095,5.14,-.142,4.44,.903,0xffffff);
 const material=new MeshStandardMaterial({map:ink,alphaTest:.39,vertexColors:true,roughness:.55});
 material.userData.local=true;
 letters.emit(g,material,false,true).name='Дом музыки · Коммунаров 10А'
}
export function theatre(world,b,g){
 mark(b,533712904,()=>musicHouse(world,b,g),g);
 const p=world.route.at(2850);
 mark(b,'zagursky',()=>hall(world,b,g,p),g);
 plaza(world,b,g,p);
 sideCourt(world,b,p);
 mark(b,129822169,()=>sideHall(world,b),g);
 crossing(b,p,-17.1,26,14.23,38.2,4.04,world.winter);
 crossing(b,p,-22.61,42.81,13.51,48,4.07,world.winter);
 mall(world,b,g,p)
}

// Sedova 29A, behind low wing 1495929070. Keep exactly the four corners,
// centre ground sample, eaves and hipped roof of the published sector.
// The generic house already registers its obstacle before testing theatreIds.
function sideHall(world,b){
 const plan=[[-17485.7,-13808.3],[-17463.2,-13836.2],[-17482.2,-13851.4],[-17504.6,-13823.5]];
 const x=plan.reduce((s,p)=>s+p[0]*.25,0),z=plan.reduce((s,p)=>s+p[1]*.25,0);
 const y=world.ground(x,z,world.route.past(x,z)),H=2*4.05+.52;
 const S=b.solid,eave=world.winter?0xc6cdd6:0x545e68;
 const top=plan.map(([a,c])=>[a,y+H,c]);
 for(const [a,i,j] of ShapeUtils.triangulateShape(plan.map(p=>new Vector2(...p)),[]))
  S.tri(top[a],top[j],top[i],eave);
 for(let i=0;i<4;i++){
  const k=(i+1)%4,[a,c]=plan[i],[u,v]=plan[k],L=Math.hypot(u-a,v-c);
  const p=axis((a+u)/2,y,(c+v)/2,Math.atan2(v-c,u-a));
  S.tri(top[i],top[k],[x,y+H+1.04,z],eave,undefined,[.2,.96,.2]);
  S.box(p,0,H-.19,0,L+.19,.27,.39,world.winter?0xf0f0ef:eave);
  S.box(p,0,.37,0,L,.16,.17,0xb7af9f);
  // Scenery has already registered the full footprint. Lay the cladding
  // in horizontal courses below the height of a second physical wall.
  for(let j=0;j<5;j++)band(b.concrete,p,0,-6+j*6.43/5,0,L,6.43/5,0x8c827e,[0,j*.36,L/3,(j+1)*.36]);
  for(let j=0;j<6;j++)band(b.concrete,p,0,.43+j*(H-.43)/6,0,L,(H-.43)/6,0xe1dacb,[0,j*.2,L/6.9,(j+1)*.2]);
  if(i===1)continue;
  const n=Math.round(L/1.79);
  for(let j=1;j<n;j++)band(S,p,L*(j/n-.5),.51,-.024,.023,H-.74,0xb3ada3);
  for(let j=1;j<=4;j++)band(S,p,0,.53+1.59*j,-.029,L,.024,0xb8b1a3);
  if(i!==3)continue;
  // Narrow vertical openings between the first and second frames.
  for(const X of [-5.51,-4.41]){
   band(S,p,X,3.439,-.045,.76,4.24,0x958f84);
   band(S,p,X,3.47,-.057,.63,4.07,0x45494d);
   band(S,p,X,6.68,-.07,.74,.094,0xe6e1d7)
  }
  // Three framed hoardings. Original graphic shapes only, no copied art,
  // portraits, advertisements, invented performances, names or dates.
  for(const [j,X,w,c,accent] of [[0,-8.91,4.73,0x873d37,0xe4b771],[1,-.28,6.55,0x364765,0x54aea9],[2,7.44,8.02,0x323652,0xb9a3c9]]){
   band(S,p,X,4.09,-.065,w+.24,4.19,0x544e48);
   band(S,p,X,4.19,-.082,w+.14,4.117,0x27292d);
   band(S,p,X,4.27,-.101,w,3.932,c);
   const X0=X+w*(j===1?-.247:.244),X1=X+w*(j===1?.184:-.18);
   for(let i=0;i<9;i++){
    const h=.45+2.44*(.5+.5*Math.cos(i*.65+j*1.8));
    band(S,p,X0+w*(i-4)*.039,5.71-h*.38,-.118,w*.032,h,accent)
   }
   for(let i=0;i<5;i++)band(S,p,X1,7.42-i*.39,-.129,w*[.432,.316,.376,.225,.305][i],i===0?.162:.089,i<2?trim:accent);
   band(S,p,X1,4.674,-.129,w*.319,.22,stone)
  }
 }
}

// The newly planted row has narrow crowns. Scale only the existing foliage
// cards around each trunk. The physical trunk and seasonal RNG stay intact.
function sapling(b,point,h,random,snow){
 const [x,,z]=point;
 const narrow=([u,y,v])=>[x+(u-x)*.417,y,z+(v-z)*.417];
 const tree={quad:(a,c,d,e,...args)=>b.tree.quad(narrow(a),narrow(c),narrow(d),narrow(e),...args)};
 birch({tree,trunk:b.trunk,metal:b.metal,solid:b.solid,snow:b.snow,physical:b.physical},point,h,2,random,true,snow)
}

// Renovated side court, October 2026. Former OSM fountain 78391061
// beside wing 1495929070, west of service lane 806567423. Local heights
// follow the sloping terrain here, not the high deck over the highway.
function sideCourt(world,b,p){
 const S=b.solid,snow=world.winter;
 // The generic building used a second storey of historic windows. Keep
 // its surveyed outline and the existing house contact registered by scenery.
 const wall=frame(p,-94.92,0,121.51,-half-Math.atan2(1.46,65.38));
 const length=Math.hypot(1.46,65.38);
 const body=(u,w,z,d)=>{
  S.box(wall,u,3.85,z,w,5.78,d,0xdedbcf);
  S.box(wall,u,9.63,z,w+.055,.109,d+.078,snow?0xe7ebed:0x706f6b)
 };
 body(0,length,3.68,7.36);
 body(-14.91,35.56,10.43,6.16);
 body(29.95,5.49,9.95,5.23);
 S.box(wall,0,4.2,-.067,length,2.14,.136,0x885742);
 band(S,wall,0,6.341,-.073,length,.075,0xb7af9f);
 for(let i=0;i<16;i++){
  const u=(i-7.5)*3.94,w=i%5===1?1.27:i%3===0?2.91:3.24;
  band(S,wall,u,6.405,-.061,w,1.707,0xf4f3e8);
  const n=w>2?3:1;
  for(let k=0;k<n;k++){
   const x=u+w*((k+.5)/n-.5);
   band(S,wall,x,6.486,-.084,w/n-.086,1.545,[0x485453,0x506365,0x435355,0x334348][(i+k)%4]);
   if((i+k)%4===1)band(S,wall,x,7.601,-.101,w/n-.09,.426,0x758384)
  }
  // October 2026 court view. The window band sits behind a pale
  // projecting lintel. Keep the existing openings and contact wall.
  const cream=0xf2eee3;
  band(S,wall,u,8.124,-.026,.024,1.504,0xbcb8ad);
  band(S,wall,u,8.126,-.039,3.94,.075,0x897f71);
  for(const s of [-1,1]){
   const x=u+s*w*.5;
   band(S,wall,x,6.41,-.119,.115,1.70,cream);
   const edge=frame(wall,x+s*.055,0,-.074,s*half);
   band(S,edge,0,6.41,0,.098,1.7,0xb2aca2)
  }
  band(S,wall,u,6.37,-.148,w+.18,.086,cream);
  const a=u-w/2-.09,c=u+w/2+.09;
  S.quad(at(wall,a,6.456,-.147),at(wall,c,6.456,-.147),
    at(wall,c,6.456,-.054),at(wall,a,6.456,-.054),snow?0xf1f3f5:cream);
  // Partially closed vertical blinds on the broad panes by the parking area.
  if(i===5||i===9||i===14){
   for(let j=0;j<3;j++)for(let k=0;k<6;k++){
    const x=u+w*((j-1)/3+(k-2.5)/21);
    band(S,wall,x,6.499,-.11,.079,1.515,k%2?0x657675:0x859391)
   }
  }
  for(const t of [-1,0,1])band(S,wall,u+t*1.313,5.08,-.14,.017,1.24,0x663f36)
 }
 // Heights are sampled on a regular 2 m grid. Both the paint and the
 // contact mesh interpolate the same vertices as the road and the walk.
 const cache=new Map();
 function pt(d,z,h){
  const key=d+512*z;
  let y=cache.get(key);
  if(y===undefined){
   const [x,,v]=at(p,d,0,z);
   y=world.contactGround(x,v,world.route.past(x,v))-p.y;
   cache.set(key,y)
  }
  return at(p,d,y+h,z)
 }
 function strip(batch,a,c,start,end,dy,col,scale=6.4){
  const n=Math.ceil((end-start)/2),m=Math.ceil((c-a)/2.8);
  for(let j=0;j<n;j++)for(let k=0;k<m;k++){
   const u=start+(end-start)*j/n,v=start+(end-start)*(j+1)/n;
   const x=a+(c-a)*k/m,t=a+(c-a)*(k+1)/m;
   batch.quad(pt(x,u,dy),pt(t,u,dy),pt(t,v,dy),pt(x,v,dy),col,[x/scale,u/scale,t/scale,v/scale],[0,1,0]);
   if(batch===b.turf||batch===b.snow)S.contact?.walkQuad(batch)
  }
 }
 const road=snow?0xfefefe:0xd0d1d8,white=snow?0xb7b4ab:0xe6e1d6;
 strip(b.sidewalk,-94.11,-91.5,97,153,.107,snow?0xe6e8ed:0xbdb6a9,3.6);
 strip(b.road,-83.58,-79.75,113.7,161.95,.064,road);
 strip(b.road,-91.5,-83.58,153,161.95,.064,road);
 strip(b.sidewalk,-91.5,-83.58,130,132.3,.111,snow?0xe6e8ed:0xbdb6a9,3.6);
 for(let j=0;j<4;j++)strip(b.paint,-91.2+2.56*j,-91.1+2.56*j,153.66,158.86,.095,white);
 const random=rng(78391061);
 for(const [a,c] of [[115,130],[132.3,153]]){
  strip(snow?b.snow:b.turf,-91.5,-83.58,a,c,.152,snow?0xe9eef1:0xabb98d,9.5);
  for(const d of [-91.5,-83.58]){
   strip(S,d-.083,d+.083,a,c,.19,snow?trim:0xcac6b9);
   const count=Math.ceil((c-a)/2),x=d+(d< -90?-.083:.083);
   for(let j=0;j<count;j++){
    const u=a+(c-a)*j/count,v=a+(c-a)*(j+1)/count;
    const A=d< -90?u:v,B=d< -90?v:u;
    S.quad(pt(x,A,-.047),pt(x,B,-.047),pt(x,B,.19),pt(x,A,.19),0xb9b8b2)
   }
  }
  for(const v of [a,c])strip(S,-91.58,-83.5,v-.086,v+.086,.191,trim);
  for(let v=a+2;v<c-1;v+=4.68){
   const h=2.74+.37*Math.sin(v);
   sapling(b,pt(-88.2,v,.153),h,random,snow)
  }
 }
}
