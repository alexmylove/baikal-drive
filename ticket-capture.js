import * as T from 'three';
import {recordCar,startBuild,buildStep,releaseBuild,warm,disposeWarm,ready} from './ticket-photo-scene.js';
export {warm,disposeWarm,releaseBuild};
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
export function photoSizes(stage,slow=false){
 const low=slow||stage.compact||stage.eco||stage.style==='low'||stage.constrained;
 const w=low?320:stage.style==='high'?544:448;
 return [[w,Math.round(w*.67)],[Math.round(w*.52),Math.round(w*.30)],[Math.round(w*.52),Math.round(w*.30)]]
}
const specs=[[7.8,1.05,2.25,28,.76],[13.3,-4.4,4.6,35,.58],[-8.3,4.6,2.7,34,.72]];
const damage=stage=>JSON.stringify(stage.jet.snapshotDamage?.()?.hits??[]);
export function snapshot(stage,ev){
 const cache=ready(stage);if(!cache)return null;
 const geometry=recordCar(stage);if(!geometry)return null;
 const jet=stage.jet,body=jet.root,car=new T.Vector3().setFromMatrixPosition(body.matrixWorld),nose=new T.Vector3(0,0,-1).transformDirection(body.matrixWorld);
 nose.y=0;nose.normalize();
 return {...geometry,world:stage.world,kind:jet.kind,damage:damage(stage),winter:stage.sim.winter,style:stage.style,car,nose,
  side:new T.Vector3(-nose.z,0,nose.x),s:ev.at,
  segment:stage.world?.segments?.get(Math.floor(ev.at/250))?.g}
}
export function stillValid(stage,shot){
 if(!shot||ready(stage)!==shot.cache||stage.world!==shot.world||shot.kind!==stage.jet.kind||shot.winter!==stage.sim.winter||shot.style!==stage.style)return false;
 if(Math.abs(stage.sim.p.s-shot.s)>120||Math.hypot(stage.jet.root.position.x-shot.car.x,stage.jet.root.position.z-shot.car.z)>140)return false;
 if(shot.segment&&stage.world.segments.get(Math.floor(shot.s/250))?.g!==shot.segment)return false;
 return damage(stage)===shot.damage
}
function cameraFor(shot,i,w,h,near){
 const [f,s,high,fov,look]=specs[i],cam=new T.PerspectiveCamera(fov,w/h,.18,near);
 cam.position.copy(shot.car).addScaledVector(shot.nose,f).addScaledVector(shot.side,s);
 cam.position.y=shot.car.y+high;cam.lookAt(shot.car.x,shot.car.y+look,shot.car.z);cam.updateMatrixWorld(true);return cam
}
function cropFor(plateMatrix,cam,w,h){
 if(!plateMatrix)return null;
 const pts=[[-.259,-.056],[-.259,.056],[.259,-.056],[.259,.056]].map(([x,y])=>new T.Vector3(x,y,0).applyMatrix4(plateMatrix).project(cam));
 const xs=pts.map(p=>(p.x*.5+.5)*w),ys=pts.map(p=>(.5-p.y*.5)*h),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const cw=(x1-x0)*1.48,ch=(y1-y0)*1.75;
 return cw>=5&&ch>=3&&x0>=0&&x1<w&&y0>=0&&y1<h?{x:clamp((x0+x1-cw)/2,0,w-cw),y:clamp((y0+y1-ch)/2,0,h-ch),w:cw,h:ch}:null
}
export function buildPhoto(stage,j,slack){
 if(!j.builder){
  const range=j.slow||stage.compact||stage.eco||stage.style==='low'?72:94;
  j.cams=j.sizes.map(([w,h],i)=>cameraFor(j.shot,i,w,h,range));j.builder=startBuild(stage,j.shot,j.cams,range);
  if(!j.builder)return 'failed'
 }
 return buildStep(j.builder,slack)
}
// One shoe-box photo scene, no mutation or render of the gameplay scene.
// The dedicated scene never binds the main world's ambient/spotlight/shadow
// programs or the player's local-depth map. No extra depth pass.
export function submit(stage,j,i,permit=()=>false){
 if(!permit())return undefined;
 const r=stage.renderer,gl=r.getContext(),scene=j.builder?.scene,cam=j.cams?.[i];
 if(!j.builder?.done||j.builder.failed||!scene||scene===stage.scene||!cam||!gl.fenceSync||!gl.getBufferSubData||gl.isContextLost())return null;
 const [w,h]=j.sizes[i],target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace,depthBuffer:true});
 const old=r.getRenderTarget(),oldFace=r.getActiveCubeFace?.()||0,oldMip=r.getActiveMipmapLevel?.()||0,oldAuto=r.shadowMap.autoUpdate,oldNeeds=r.shadowMap.needsUpdate,oldClear=r.autoClear;
 let buffer=null,fence=null,crop=null;
 try{
  r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=false;r.autoClear=true;
  r.setRenderTarget(target);if(!permit()){target.dispose();return undefined}r.clear();r.render(scene,cam);
  if(i===0)crop=cropFor(j.shot.plate,cam,w,h);
  const oldPack=gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
  try{
   buffer=gl.createBuffer();if(!buffer)throw Error('photo pack unavailable');
   gl.bindBuffer(gl.PIXEL_PACK_BUFFER,buffer);gl.bufferData(gl.PIXEL_PACK_BUFFER,w*h*4,gl.STREAM_READ);
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,0);
   fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(!fence)throw Error('photo fence unavailable');gl.flush()
  }finally{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,oldPack)}
  return {w,h,target,gl,buffer,fence,crop}
 }catch(e){if(fence)gl.deleteSync(fence);if(buffer)gl.deleteBuffer(buffer);target.dispose();throw e}
 finally{r.setRenderTarget(old,oldFace,oldMip);r.shadowMap.autoUpdate=oldAuto;r.shadowMap.needsUpdate=oldNeeds;r.autoClear=oldClear}
}
export function freeRead(p){
 if(!p||p.freed)return;p.freed=true;
 p.gl.deleteSync(p.fence);p.gl.deleteBuffer(p.buffer);p.target.dispose()
}
export function pollRead(p,permitCopy=()=>false){
 const gl=p.gl;if(gl.isContextLost())return false;
 const ready=gl.clientWaitSync(p.fence,0,0);
 if(ready===gl.TIMEOUT_EXPIRED)return null;
 if(ready!==gl.ALREADY_SIGNALED&&ready!==gl.CONDITION_SATISFIED)return false;
 // Polling a fence is nonblocking; copying a signaled pack buffer is not.
 // Only healthy idle time may perform this synchronous main-context copy.
 if(!permitCopy())return null;
 const raw=new Uint8Array(p.w*p.h*4),old=gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
 try{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,p.buffer);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,raw)}
 finally{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,old)}
 let opaque=false;for(let i=3;i<raw.length;i+=Math.max(4,4*Math.floor(raw.length/256)))if(raw[i]){opaque=true;break}
 return opaque?raw:false
}
