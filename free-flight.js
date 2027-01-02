// Local inspection camera. No player transform, gameplay clock or stored settings.
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const consume=e=>{if(e.cancelable)e.preventDefault();e.stopImmediatePropagation()};
const editing=el=>el?.isContentEditable||el?.closest?.('input,textarea,select,dialog,[role=textbox],[role=combobox]');

export function bindFreeFlight(canvas,controls,available,onChange){
 let run=null,pointer=null;
 const held=new Set(),released=new Set();
 function begin(stage){
  const {sim,walk}=stage,c=sim.car,w=walk.active&&walk.p;
  const home={...sim.p,x:c.x,y:c.height,z:c.z};
  if(w)Object.assign(home,{x:w.x,y:w.h,z:w.z,s:w.s,d:w.d,bank:w.bank});
  const camera=stage.camera.clone(false);
  camera.rotation.reorder('YXZ');camera.rotation.z=0;
  camera.position.y+=3;
  camera.fov=65;camera.zoom=1;camera.far=Math.max(camera.far,3700);
  camera.clearViewOffset();
  const mask=document.createElement('style');
  mask.textContent='body > :not(#view){display:none!important}body > #view{pointer-events:auto!important;cursor:grab!important}';
  document.head.append(mask);
  run={stage,home,camera,mask,speed:72,delta:camera.position.clone()};
  for(const key of controls.keys)released.add(key);
  controls.keys.clear();
  stage.speedCameras?.suspend();
  onChange(true)
 }
 function release(){
  const p=pointer;pointer=null;
  if(p&&canvas.hasPointerCapture(p.id))canvas.releasePointerCapture(p.id)
 }
 function stop(){
  if(!run)return;
  const {stage,home,mask}=run;
  run=null;release();mask.remove();
  for(const code of held)released.add(code);
  held.clear();
  const {sim,world,camera,light,sea}=stage;
  try{
   if(world.cinematic&&!world.inactive){
    world.update(home,sim.time,sim.clock?.minute,camera,null);
    light.update(home,0,camera,sim.clock?.minute,world);
    light.airForView(home,camera,false);
    light.sun.shadow.needsUpdate=true;
    sea.update(home,sim.time,camera,false)
   }
  }finally{
   // Gamepad buttons pressed while inspection owns input are not fresh
   // gameplay edges on return. Sample silently; normal modal input is unchanged.
   try{controls.pollModal(false)}finally{
    if(!stage.walk.active)stage.speedCameras?.resume();
    onChange(false)
   }
  }
 }
 function frame(dt){
  const {stage,home,camera,delta,speed}=run;
  const {sim,world,renderer,scene,light,sea}=stage;
  const side=+held.has('KeyD')-held.has('KeyA');
  const ahead=+held.has('KeyW')-held.has('KeyS');
  const lift=+held.has('KeyE')-held.has('KeyQ');
  // Horizontal flight avoids sinking when looking down. Diagonals share one budget.
  const a=camera.rotation.y,cs=Math.cos(a),sn=Math.sin(a);
  delta.set(side*cs-ahead*sn,lift,-side*sn-ahead*cs);
  const pos=camera.position;
  pos.addScaledVector(delta.normalize(),dt*speed/3.6);
  const [x0,z0,k,nx,nz]=sim.route.meta.dem;
  pos.x=clamp(pos.x,x0,x0+k*(nx-1.01));pos.z=clamp(pos.z,z0,z0+k*(nz-1.01));
  if(camera.aspect!==stage.camera.aspect){camera.aspect=stage.camera.aspect;camera.updateProjectionMatrix()}
  camera.updateMatrixWorld();
  const q=sim.route.past(pos.x,pos.z);
  Object.assign(q,{x:pos.x,z:pos.z,eyeX:pos.x,eyeZ:pos.z});
  // Standard streamed terrain jobs and pinned home meshes. Do not start the finale.
  world.update(home,sim.time,sim.clock?.minute,camera,q);
  light.update(q,0,camera,sim.clock?.minute,world);
  light.airForView(q,camera,true);
  light.sun.shadow.needsUpdate=true;
  sea.update(q,sim.time,camera,false);
  renderer.info.reset();
  const sky=stage.weather.sky;
  sky.position.copy(pos);
  try{renderer.render(scene,camera)}finally{sky.position.copy(stage.camera.position)}
 }
 window.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.isComposing||editing(e.target)||editing(document.activeElement))return;
  if(released.has(e.code)){
   if(e.repeat){consume(e);return}
   released.delete(e.code)
  }
  if(e.code==='KeyG'&&e.ctrlKey&&e.altKey&&!e.metaKey&&!e.shiftKey){
   if(run){consume(e);if(!e.repeat)stop();return}
   if(e.repeat||document.hidden||document.querySelector('dialog[open]')||controls.dragId!==null||controls.touch.size)return;
   const stage=available();
   if(stage){consume(e);begin(stage)}
   return
  }
  if(!run||e.ctrlKey||e.altKey||e.metaKey||/^F[0-9]+$/.test(e.code))return;
  consume(e);
  if(e.code==='Escape'){if(!e.repeat)stop();return}
  held.add(e.code)
 },true);
 window.addEventListener('keyup',e=>{
  released.delete(e.code);held.delete(e.code)
 },true);
 canvas.addEventListener('wheel',e=>{
  if(!run)return;
  if(e.ctrlKey||e.metaKey){e.stopImmediatePropagation();return}
  consume(e);
  const steps=e.deltaY/(e.deltaMode===1?3:e.deltaMode===2?1:100);
  run.speed=clamp(run.speed*1.12**(-clamp(steps,-4,4)),1,1000)
 },{capture:true,passive:false});
 canvas.addEventListener('pointerdown',e=>{
  if(!run)return;
  consume(e);
  if(e.button!==0||pointer)return;
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
  if(e.buttons&1)canvas.setPointerCapture(e.pointerId)
 },true);
 canvas.addEventListener('pointermove',e=>{
  if(!run)return;
  consume(e);
  if(pointer?.id!==e.pointerId)return;
  const r=run.camera.rotation;
  r.y-=(e.clientX-pointer.x)*.004;
  r.x=clamp(r.x-(e.clientY-pointer.y)*.004,-1.565,1.565);
  pointer.x=e.clientX;pointer.y=e.clientY
 },true);
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{
  if(!run)return;
  consume(e);if(pointer?.id===e.pointerId)release()
 },true);
 const leave=()=>{stop();released.clear()};
 window.addEventListener('blur',leave);
 window.addEventListener('pagehide',leave);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()});
 return {get active(){return !!run},frame,stop}
}
