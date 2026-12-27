import * as T from 'three';
import {clockText,localMinute} from './trip-clock.js';
import {clamp} from './route.js';

// Reuse the owner's real VDO materials. Keep the screen on its 43 mm panel.
export function instruments(get){
 const nodes=['Speed','RPM','Coolant','Fuel'].map(k=>get('Needle'+k));
 const lamps=['Parking','Seatbelt','Reserve','Coolant','Left','Right'].map(k=>get('Lamp'+k));
 const screen=get('MFA'),canvas=document.createElement('canvas'),s=canvas.getContext('2d');
 canvas.width=416;canvas.height=640;
 const map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=4;
 screen.material.map=map;screen.material.toneMapped=false;
 let last='',rpm=820,temp=81;
 function draw(v,gear,km,winter,engine,beam,fogs,minute){
  const clock=clockText(minute??localMinute()),air=winter?'−16.0 °C':'20.0 °C';
  const string=engine?[clock,v,gear,km,air,beam,fogs].join(' '):'off';
  if(string===last)return;
  last=string;
  s.fillStyle='#14171c';s.fillRect(0,0,416,640);
  if(engine){
   const text=(x,y,n,size,align='left',bold=false)=>{
    s.textAlign=align;s.font=(bold?'600 ':'500 ')+size+'px Arial, sans-serif';s.fillStyle='#fffbec';s.fillText(n,x,y)
   };
   text(17,58,clock,48);text(394,58,gear,49,'right',true);
   for(const y of [83,423,510])s.fillRect(13,y,390,3);
   text(288,300,v,144,'right',true);text(300,299,'km/h',33);
   text(208,486,air,52,'center');text(12,550,'km',32);text(404,550,'trip',32,'right');
   text(12,610,String(Math.floor(+km)).padStart(6,'0'),46);text(404,610,km,46,'right');
   if(beam){
    s.strokeStyle=beam===3?'#3ea5ff':'#8de78f';s.lineWidth=7;s.lineCap='round';
    s.beginPath();s.moveTo(194,344);s.bezierCurveTo(249,344,249,391,194,391);s.closePath();s.stroke();
    for(let i=0;i<3;i++){s.beginPath();s.moveTo(179,350+i*15);s.lineTo(140,350+i*15+(beam===2?11:0));s.stroke()}
    if(fogs){s.strokeStyle=fogs===2?'#ffb235':'#9eedaf';s.beginPath();s.moveTo(260,341);s.bezierCurveTo(249,361,277,366,262,395);s.stroke()}
   }
   s.fillStyle='rgba(0,0,0,.13)';for(let j=0;j<640;j+=3)s.fillRect(0,j,416,1)
  }
  map.needsUpdate=true
 }
 return function update(c,sim,dt){
  const engine=sim.engine,speed=Math.abs(c.speed||0)*3.6;
  rpm+=((engine?c.rpm:0)-rpm)*(1-Math.exp(-dt*13));
  temp+=((engine?90:22)-temp)*(1-Math.exp(-dt/145));
  const values=[speed,rpm,engine?temp:50,engine?sim.fuel*100/55:0];
  for(let i=0;i<4;i++){
   const a=nodes[i],u=a.userData,[l,r]=u.range;
   a.rotation.z=(u.startDegrees+u.sweepDegrees*clamp((values[i]-l)/(r-l),0,1))*Math.PI/180
  }
  const blink=(sim.time%1)<.47;
  const lit=[c.handbrake||sim.idle,false,sim.fuel<=6.5,temp>106,sim.turn<0&&blink,sim.turn>0&&blink];
  lamps.forEach((v,i)=>{v.visible=engine&&!!lit[i]});
  draw(Math.round(speed),sim.idle?'P':sim.reverse||c.gear<0?'R':'D'+(c.gear||1),((sim.travel||0)/1000).toFixed(1),sim.winter,engine,c.beam,c.fogs,sim.clock?.minute)
 }
}

// The glass is part of the chrome/alloy mesh, with a different curvature
// and angle on each side. Sample the owner's actual faces in the door's
// local frame so the reflection follows the hinge, including on Web GLBs.
const optics=[
 ['Frame_Alloy',.892,-.103,.44,.833,.666],
 ['Door_L_BrightChrome',.946,.082,-.303,.989,.303],
 ['Door_R_BrightChrome',.87,.043,.49,.314,.303]
];
export function createMirrors(){
 return [0,-1,1].map(side=>{
  const face=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({
   side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  }));
  face.name='Rear view '+side;face.visible=false;
  return face
 })
}

function mirrorSurface(get,index){
 const [name,nx,ny,nz,from,span]=optics[index];
 const part=get(name),src=part.geometry;
 const {position,normal}=src.attributes,idx=src.index.array;
 const front=new T.Vector3(nx,ny,nz).normalize();
 const across=new T.Vector3(nz,0,-nx).normalize(),up=new T.Vector3().crossVectors(front,across);
 const p=new T.Vector3(),n=new T.Vector3(),map=new Map(),vertices=[],tri=[],uv=[];
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
 for(let k=0;k<position.count;k++){
  p.fromBufferAttribute(position,k).multiply(part.scale).add(part.position);
  if(index?(p.x<.18||p.y<.193||p.y>.331):(p.y<1.2||p.y>1.31||p.x>-.32||p.x<-.6||Math.abs(p.z)>.14))continue;
  n.fromBufferAttribute(normal,k).normalize();
  if(n.dot(front)<.944)continue;
  const u=p.dot(across),v=p.dot(up);
  map.set(k,[p.clone().addScaledVector(n,.00018),u,v])
 }
 const compact=new Map();
 for(let i=0;i<idx.length;i+=3){
  if(!map.has(idx[i])||!map.has(idx[i+1])||!map.has(idx[i+2]))continue;
  for(let j=i;j<i+3;j++){
   const k=idx[j];
   if(!compact.has(k)){
    const [q,x,y]=map.get(k);
    x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
    compact.set(k,vertices.length/3);
    vertices.push(q.x,q.y,q.z);uv.push(x,y)
   }
   tri.push(compact.get(k))
  }
 }
 if(!tri.length)throw Error('Missing Jetta reflective surface '+name);
 for(let i=0;i<uv.length;i+=2){
  uv[i]=from-span*(uv[i]-x0)/(x1-x0);
  uv[i+1]=.052+.89*(uv[i+1]-y0)/(y1-y0)
 }
 const geometry=new T.BufferGeometry();
 geometry.setIndex(tri);
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 return geometry
}
export function attachMirrors(rig,mirrors){
 rig.mirrorGeometry??=optics.map((v,i)=>mirrorSurface(rig.get,i));
 mirrors.forEach((face,i)=>{
  face.geometry=rig.mirrorGeometry[i];
  rig.get(optics[i][0]).parent.add(face)
 })
}
