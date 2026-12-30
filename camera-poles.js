// Existing visual-only roadside speed-camera fixtures. No enforcement logic:
// the registry station and captured event remain owned by SpeedCameras/Gate.
import * as T from 'three';
import {width} from './route.js';
import {sites} from './speed-camera-data.js';
import {visualOnly} from './road-camera-markers.js';

const bySector=new Map();
for(const site of [...sites,...visualOnly]){
 const k=Math.floor(site.s/250),items=bySector.get(k)||[];
 items.push(site);bySector.set(k,items)
}
const temp=new T.Object3D(),color=new T.Color();
// Identical rendered mount to .78: do not move a physical pole or change
// a gate's enforcement coordinates. Sample ground only when sector is live.
export function cameraPolePose(route,site){
 const w=width(site.s),outer=w.tract?w.center-w.back/2:w.l;
 const lateral=site.d<(outer+w.r)/2?Math.min(site.d,outer-.85):Math.max(site.d,w.r+.85);
 const a=route.at(site.s,lateral),base=route.surface(a.x,a.z,undefined,site.s).height;
 return {x:a.x,y:Number.isFinite(base)?base:a.y,z:a.z,h:a.h,d:lateral}
}
const mastWidth=.115,mastHeight=5.4;
// Open BD009/059: the existing Dybovskogo side-road path grazes this
// rendered pole in both seasons. Keep the visual mount, but do not create
// an invisible traffic barrier or relocate real hardware without evidence.
const contactHold=new Set(['gai38-193']);
export function mountCameraPoles(route,index,contact){
 const items=bySector.get(index);if(!items)return [];
 return items.map(site=>{
  const a=cameraPolePose(route,site),sign=site.d<0?1:-1;
  const geo=new T.BoxGeometry(),mat=new T.MeshStandardMaterial({roughness:.82,metalness:.15});
  mat.userData.local=true;
  const m=new T.InstancedMesh(geo,mat,5);
  const cube=(i,x,y,z,sx,sy,sz,hex)=>{
   temp.position.set(x,y,z);temp.rotation.set(0,0,0);temp.scale.set(sx,sy,sz);temp.updateMatrix();
   m.setMatrixAt(i,temp.matrix);m.setColorAt(i,color.setHex(hex))
  };
  cube(0,0,mastHeight*.5,0,mastWidth,mastHeight,mastWidth,0x697077);
  cube(1,sign*.39,5.22,0,.8,.10,.13,0x848a8f);
  cube(2,sign*.72,5.12,0,.36,.25,.49,0xc3c6c6);
  cube(3,sign*.72,5.12,.25,.26,.18,.025,0x242a2d);
  cube(4,sign*.72,5.12,-.25,.26,.18,.025,0x272b2c);
  m.name='BD059 · '+site.id;m.position.set(a.x,a.y,a.z);m.rotation.y=-a.h;m.computeBoundingSphere();
  m.userData.cameraStation=site.s;m.visible=false;
  // The shaft is a square section, not the full pole/offset camera AABB.
  // Keep the clearance below the overhead arm free. Base padding zero:
  // collision top/bottom exactly match the vertical physical shaft.
  if(!contactHold.has(site.id))contact.box(a.x,a.y,a.z,a.h,mastWidth,mastWidth,mastHeight,'camera-pole:'+site.id,0);
  m.addEventListener('sector-dispose',()=>m.dispose());
  return m
 })
}
export function updateCameraPoles(poles,p){
 // Previously a 35 m update gate delayed entry and could retain a pole
 // up to 245 m away. Enter by 210 m, retain to 245 m for the same exit
 // envelope, and keep it visible if physically nearby on a returning road.
 for(const pole of poles)
  pole.visible=Math.abs(p.s-pole.userData.cameraStation)<=(pole.visible?245:210)||
   Math.hypot(p.x-pole.position.x,p.z-pole.position.z)<=30;
}
