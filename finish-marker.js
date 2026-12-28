import * as T from 'three';
import {approach} from './port-road.js';
import {shoreGround} from './coast-level.js';
import {FINISH,smooth,clamp} from './route.js';

// A world-space decal follows the actual camber of the bay. Both the
// projection and the sign are depth tested. They cannot leak through a car.
function art(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 draw(canvas.getContext('2d'),w,h);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 return tex
}
export function parkingLight(scene,route){
 const station=FINISH,p=approach(route,station),root=new T.Group();
 p.y=shoreGround(p)+.155;
 scene.add(root);root.name='Партизанская, 1 · финиш';root.visible=false;
 const panel=art(384,480,(g,w,h)=>{
  g.fillStyle='rgba(179,255,0,0.28)';g.shadowBlur=42;g.shadowColor='#c1ff00';
  g.beginPath();g.roundRect(45,28,294,294,73);g.fill();
  g.shadowBlur=0;g.fillStyle='#beff06';g.fill();
  g.strokeStyle='white';g.lineWidth=7;g.stroke();
  g.fillStyle='#112024';g.font='800 245px Arial';g.textAlign='center';g.fillText('P',w*.5,261);
  g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(117,372);g.lineTo(192,435);g.lineTo(267,372);
  g.strokeStyle='#253328';g.lineWidth=45;g.stroke();g.strokeStyle='#d2ff43';g.lineWidth=31;g.stroke()
 });
 const pin=new T.Sprite(new T.SpriteMaterial({map:panel,transparent:true,depthWrite:false,toneMapped:false}));
 pin.position.set(p.x,p.y+3,p.z);root.add(pin);
 const decal=art(512,1024,(g,w,h)=>{
  g.fillStyle='#bcff003d';g.fillRect(12,12,w-24,h-24);
  g.shadowColor='#aeff00';g.shadowBlur=35;g.lineWidth=18;g.strokeStyle='#cdff21';
  g.beginPath();g.roundRect(21,21,w-42,h-42,40);g.stroke();g.stroke();
  g.shadowBlur=0;g.lineWidth=5;g.strokeStyle='#ffffff';g.stroke();
  g.lineCap='round';g.lineWidth=17;
  for(let i=0;i<3;i++){let k=h-136-i*86;g.beginPath();g.moveTo(151,k);g.lineTo(256,k-51);g.lineTo(361,k);g.stroke()}
  g.font='800 216px Arial';g.textAlign='center';g.fillStyle='#fff';g.fillText('P',256,422)
 });
 const n=20,geo=new T.PlaneGeometry(3.84,8,1,n);
 const pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++){
  const q=approach(route,station+pos.getY(i)),x=q.x+pos.getX(i)*Math.cos(q.h),z=q.z+pos.getX(i)*Math.sin(q.h);
  pos.setXYZ(i,x,shoreGround(route.past(x,z))+.23,z)
 }
 const mat=new T.MeshBasicMaterial({map:decal,side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false});
 const mark=new T.Mesh(geo,mat);root.add(mark);
 const halo=new T.Mesh(new T.CylinderGeometry(2.1,2.1,1.12,44,1,true),new T.ShaderMaterial({
  uniforms:{strength:{value:1}},transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;uniform float strength;void main(){gl_FragColor=vec4(.76,1.,.04,strength*pow(1.-v.y,3.));}'
 }));
 halo.position.set(p.x,p.y+.56,p.z);halo.rotation.y=-p.h;halo.scale.z=1.99;root.add(halo);
 return {root,update(sim){
  const ds=station-sim.progress,dist=Math.hypot(p.x-sim.car.x,p.z-sim.car.z);
  root.visible=!sim.completed&&dist<260&&ds> -30;
  if(!root.visible)return;
  const pulse=.5+.5*Math.sin(sim.time*3.1),f=smooth(dist,5.5,12)*smooth(260-dist,0,45);
  const a=clamp(dist*.049,1.17,6.45);
  pin.position.y=p.y+1.98+.73*a+.19*pulse;
  pin.scale.set(a,a*1.25,1);pin.material.opacity=f;
  mat.opacity=.86+.14*pulse;halo.material.uniforms.strength.value=(.29+.17*pulse)*f
 }}
}
