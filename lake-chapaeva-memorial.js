// The two simple geometric memorials at Gorkogo opposite 55, Listvyanka.
// OSM nodes 1338135943 / 12071352857 (© OpenStreetMap contributors).
// Regional preservation order 76-683-spр, 10.09.2024, published 28.03.2025 p37:
// two-stepped stylobates, marble-tile pedestals, truncated pyramid with
// pyramidal cap/red five-point star, trapezoidal marble stele. Dimensions
// are approximate visual ratios, not a survey or a copied sculpture.
// No photographic texture, downloaded geometry, or invented victim names.
import * as T from 'three';
import {Batch,at,axis,boardTexture,normal} from './mesh.js';
import {hKey} from './history-tags.js';
const SITE=[
 {osm:1338135943,x:21950.80856016666,z:33379.70926799962,s:71056.43920159325,obelisk:true},
 {osm:12071352857,x:21947.454690978586,z:33375.42537300016,s:71051.00428196944,obelisk:false}
];
export const chapaevaSites=SITE.map(q=>({...q}));
const stone=0xeeeae1,white=0xecebe6,shade=0xd7d5cd;
function pose(world,q){
 const r=world.route,road=r.at(q.s),h=Math.atan2(road.x-q.x,-(road.z-q.z));
 // Actual terrain triangles when resident, same native ground sampler
 // otherwise. Small embedded foundation, never the raised paving field.
 const zero=axis(q.x,0,q.z,h),w=q.obelisk?1.225:.77,d=q.obelisk?1.12:.66;
 const ys=[];
 for(const a of [-w,0,w])for(const b of [-d,0,d]){
  const [x,,z]=at(zero,a,0,b),p=r.past(x,z);
  ys.push(world.contacts?.earth(x,z,p)??world.contactGround(x,z,p))
 }
 return axis(q.x,Math.max(...ys)+.005,q.z,h)
}
function step(B,p,lo,hi,w,d,winter){
 const start=B.idx.length;
 B.box(p,0,lo,0,w,hi-lo,d,winter?0xe9edf0:stone);
 B.contact?.triangles(B,4,start,start+6)
}
function frame(p,w,d,y,backW=w,front=d/2,back=-d/2){
 return [at(p,-w/2,y,front),at(p,w/2,y,front),at(p,backW/2,y,back),at(p,-backW/2,y,back)]
}
function skin(B,a,b,color=white){
 for(let i=0;i<4;i++){const j=(i+1)%4;B.quad(a[j],a[i],b[i],b[j],i===0?color:i===2?shade:0xe1e0d9)}
}
function cap(B,row,peak){
 for(let i=0;i<4;i++)B.tri(row[(i+1)%4],row[i],peak,white,undefined,normal(row[(i+1)%4],row[i],peak))
}
function contactBox(B,p,lo,hi,w,d,id){
 B.contact?.box(p.x,p.y+lo,p.z,p.h,w,d,hi-lo,id,0)
}
function star(B,p){
 // Generic historic five-point star, no expressive sculpture imitation.
 const y=3.64,R=.177,r=.073,z=0;
 B.rod(at(p,0,3.39,z),at(p,0,y-.087,z),.014,0x9c3129,5);
 const tip=(j,d)=>{const a=Math.PI/2+j*Math.PI/5,k=j%2?r:R;return at(p,k*Math.cos(a),y+k*Math.sin(a),d)};
 for(let j=0;j<10;j++){
  const n=(j+1)%10,a=tip(j,.018),b=tip(n,.018),c=tip(n,-.018),d=tip(j,-.018);
  B.tri(at(p,0,y,.018),b,a,0xaa2f24,undefined,[p.fx,0,p.fz]);
  B.tri(at(p,0,y,-.018),d,c,0x9d302a,undefined,[-p.fx,0,-p.fz]);
  B.quad(a,b,c,d,0x7d2824)
 }
}
function inscribedPlaque(B,p,g){
 // The short dedication is attested by local history (1976); roster names
 // are not transcribed without a verified reading. Original typeset text
 // only, not the gallery photo nor an image of the actual engraved plaque.
 const low=.99,high=2.40,w=.69;
 const front=y=>.67+(.35-.67)*(y-.68)/(3.27-.68);
 const quad=(x,y,n=0)=>at(p,x,y,front(y)+n);
 const A=quad(-w/2,low,.012),C=quad(w/2,low,.012),D=quad(w/2,high,.012),E=quad(-w/2,high,.012);
 B.quad(A,E,D,C,0x95877d);
 const t=boardTexture(320,512,(c,W,H)=>{
  c.fillStyle='#968a80';c.fillRect(0,0,W,H);c.strokeStyle='#c2b7ad';c.lineWidth=7;c.strokeRect(7,7,W-14,H-14);
  c.fillStyle='#e7e1d9';c.font='bold 27px system-ui, sans-serif';c.textAlign='center';c.textBaseline='middle';
  const lines=['ВЕЧНАЯ СЛАВА','ПАРТИЗАНАМ БАЙКАЛА','ПАВШИМ В БОРЬБЕ','ЗА СТАНОВЛЕНИЕ','СОВЕТСКОЙ ВЛАСТИ'];
  for(let i=0;i<lines.length;i++)c.fillText(lines[i],W/2,61+i*34,W-28)
 });
 const v=[quad(-w/2,low,.016),quad(w/2,low,.016),quad(w/2,high,.016),quad(-w/2,high,.016)];
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(v.flat(),3));
 geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
 // The plaque faces toward local forward; the original triangles,
 // not a selectable proxy, carry the material.
 geo.setIndex([0,3,2,0,2,1]);geo.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({map:t,side:T.DoubleSide,roughness:.89,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 mat.userData.local=true;
 const mesh=new T.Mesh(geo,mat);mesh.name='Партизанам Байкала · подтверждённое посвящение';mesh.receiveShadow=true;g.add(mesh)
}
function obelisk(B,p,g,winter){
 step(B,p,-.12,.105,2.45,2.24,winter);
 step(B,p,.105,.265,2.05,1.88,winter);
 B.box(p,0,.265,0,1.68,.415,1.54,stone);
 contactBox(B,p,.265,.68,1.68,1.54,'chapaeva-obelisk-pedestal');
 const lo=frame(p,1.37,1.34,.68),hi=frame(p,.69,.70,3.27);
 skin(B,lo,hi);
 cap(B,hi,at(p,0,3.39,0));
 for(let k=0;k<8;k++){
  const f=k/8,t=(k+1)/8;
  contactBox(B,p,.68+2.59*f,.68+2.59*t,1.37+(.69-1.37)*f,1.34+(.70-1.34)*f,'chapaeva-obelisk-1338135943')
 }
 star(B,p);inscribedPlaque(B,p,g)
}
function stele(B,p,winter){
 step(B,p,-.11,.105,1.54,1.32,winter);
 step(B,p,.105,.255,1.25,1.10,winter);
 B.box(p,0,.255,0,1.02,.405,.87,stone);
 contactBox(B,p,.255,.66,1.02,.87,'chapaeva-stele-pedestal');
 // Trapezoidal plan, wider front. The uninscribed rear face has a small
 // documented set-back. Keep the two faces as plain marble rather than
 // fabricate the list of names on the real monument.
 const base=frame(p,.595,.60,.66,.46,.30,-.30);
 const shoulder=frame(p,.58,.57,1.57,.43,.30,-.27);
 const top=frame(p,.565,.53,2.29,.40,.30,-.23);
 skin(B,base,shoulder,0xe9e9e4);skin(B,shoulder,top,0xe9e9e4);
 B.quad(top[0],top[3],top[2],top[1],0xf1f0eb);
 // Front rectangle + two shallow rear bands approximate the actual
 // trapezoid conservatively. All are within the visible plan.
 const shape=(y0,y1,w,depth,s)=>{const [x,y,z]=at(p,0,y0,s);B.contact?.box(x,y,z,p.h,w,depth,y1-y0,'chapaeva-stele-12071352857',0)};
 shape(.66,2.29,.565,.31,.145);
 shape(.66,1.57,.43,.29,-.155);
 shape(1.57,2.29,.40,.25,-.105)
}
export function chapaevaMemorials(world,b,g,index){
 if(index!==284)return;
 const id=hKey('listvyanka-memorial');
 for(const q of SITE){
  const child=new T.Group(),body=new Batch();
  child.name=q.obelisk?'Партизанам Байкала · 1338135943':'Павшим на фронтах · 12071352857';
  // Dedicated small meshes avoid preventing partitioning of the whole
  // sector's opaque solid batch. Register only visible monument geometry.
  body.contact=b.solid.contact;
  const p=pose(world,q);
  if(q.obelisk)obelisk(body,p,child,world.winter);else stele(body,p,world.winter);
  const model=body.emit(child,world.mats.solid,true,true);
  if(!model)continue;
  if(id)child.userData.historyId=id;
  g.add(child)
 }
}
