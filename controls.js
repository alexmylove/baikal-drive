import {clamp} from './route.js';
const actionKeys=['Digit8','Digit7','Digit0','Digit5','Digit6','KeyQ','KeyI','KeyO','KeyK','KeyY','Digit1','Digit2','Digit3','Digit4','KeyJ','KeyG','KeyX','KeyT','KeyU','KeyN','KeyC','KeyR','KeyE','KeyH','KeyZ','KeyL','KeyP','KeyM','KeyV','KeyF','Escape','Enter'];
const driveKeys=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyB'];
const read=(pad,i)=>pad.buttons[i]?.value||0;
const padActions=[[0,'KeyE'],[1,'KeyB'],[3,'KeyC'],[4,'KeyP'],[5,'KeyH'],[8,'KeyM'],[9,'Escape'],[10,'KeyR']];
// The walking view's distance is accumulated metres travelled, not zoom.
// Only DriverCamera exposes a boolean cockpit flag and a chase distance.
const canZoom=view=>typeof view?.cockpit==='boolean'&&!view.cockpit&&Number.isFinite(view.distance);
export class Controls{
 constructor(action,view){
  this.action=action;this.view=view;this.keys=new Set();this.touch=new Map();this.previous=[];this.dragId=null;this.padDenied=false;
  addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.code==='KeyF'){
    // Keep the advertised binding while a range, season or graphics
    // selector has focus. Do not steal F from genuine text editing.
    if(e.target.matches?.('textarea,[contenteditable=true],input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button])'))return;
    if(!e.repeat)this.action(e.code);
    e.preventDefault();return
   }
   if(e.code!=='Escape'&&(e.target instanceof HTMLSelectElement||e.target.matches('input,summary,[role=tab]')))return;
   if((e.code==='Enter'||e.code==='Space')&&e.target.matches('button:focus-visible, input:focus-visible,a:focus-visible'))return;
   // Shift is a walking modifier only. Leave the vehicle bindings intact.
   if(e.code==='ShiftLeft'||e.code==='ShiftRight'){
    if(document.body.dataset.state==='walk')this.keys.add(e.code);
    return
   }
   // A single press on dry ground or ice. Keep held Space for swimming and cars.
   if(e.code==='Space'&&document.body.dataset.state==='walk'&&!this.view()?.swimming){
    if(!e.repeat&&!e.defaultPrevented)this.action(e.code);
    e.preventDefault();return
   }
   if(driveKeys.includes(e.code)){
    if(this.active()){this.keys.add(e.code);e.preventDefault()}
   }else if(actionKeys.includes(e.code)){
    if(!e.repeat)this.action(e.code);
    e.preventDefault()
   }
  });
  addEventListener('keyup',e=>this.keys.delete(e.code));
  for(const button of document.querySelectorAll('[data-control]'))this.bindHold(button);
  addEventListener('pagehide',()=>this.clear());
  matchMedia('(orientation:portrait)').addEventListener?.('change',()=>this.clear());
  const canvas=document.querySelector('#view');
  // Two fingers on the scene control the chase distance. A finger on a
  // pedal or on the wheel never participates in this gesture.
  this.fingers=new Map();
  // A recycled pointer ID denotes a fresh gesture, even when the old
  // hold's terminal event was lost. Retire only that ID before the
  // new target binds its own pedal or camera gesture.
  document.addEventListener('pointerdown',e=>this.releaseHold(e.pointerId),true);
  const separation=()=>Math.hypot(this.x-this.pinch.x,this.y-this.pinch.y);
  canvas.addEventListener('pointerdown',e=>{
   const view=this.view();
   if(!view)return;
   if(this.dragId!==null){
    if(e.pointerType!=='touch'||this.pinch||!canZoom(view))return;
    canvas.setPointerCapture(e.pointerId);
    this.pinch={id:e.pointerId,x:e.clientX,y:e.clientY};
    this.pinch.start=Math.max(16,separation());this.pinch.distance=view.distance;
    return
   }
   canvas.setPointerCapture(e.pointerId);this.dragId=e.pointerId;this.x=e.clientX;this.y=e.clientY;
   this.dragBegan=false;this.fromX=e.clientX;this.fromY=e.clientY;
  });
  canvas.addEventListener('pointermove',e=>{
   const view=this.view();
   if(!view)return;
   if(this.pinch){
    if(this.pinch.id===e.pointerId){this.pinch.x=e.clientX;this.pinch.y=e.clientY}
    else if(this.dragId===e.pointerId){this.x=e.clientX;this.y=e.clientY}
    else return;
    if(canZoom(view))
     view.distance=clamp(this.pinch.distance*this.pinch.start/Math.max(16,separation()),5.25,12.4);
    return
   }
   if(this.dragId!==e.pointerId)return;
   if(!this.dragBegan){if(Math.hypot(e.clientX-this.fromX,e.clientY-this.fromY)<5)return;this.dragBegan=true}
   // A seat/camera switch resets the view, not the pointer capture. Resume
   // the active drag on its next movement so held gaze does not auto-centre.
   view.drag=true;
   view.move(e.clientX-this.x,e.clientY-this.y);this.x=e.clientX;this.y=e.clientY
  });
  const dragEnd=e=>{
   if(this.pinch?.id===e.pointerId){
    this.pinch=null;this.fromX=this.x;this.fromY=this.y;return
   }
   if(e.pointerId!==this.dragId)return;
   // Continue orbiting with the remaining captured finger when either
   // side of the pinch ends, including cancellation or lost capture of
   // the primary pointer. An uncaptured second finger is not a new drag.
   if(this.pinch&&(e.type==='pointerup'||canvas.hasPointerCapture(this.pinch.id))){
    this.dragId=this.pinch.id;this.x=this.fromX=this.pinch.x;this.y=this.fromY=this.pinch.y;
    this.pinch=null;return
   }
   this.dragId=null;this.pinch=null;
   if(this.view()){this.view().drag=false;if(this.dragBegan)this.view().delay=document.body.dataset.state==='arrived'?Infinity:2.55}this.dragBegan=false;
  };
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,dragEnd);
  canvas.addEventListener('wheel',e=>{
   const view=this.view();
   if(!canZoom(view))return;
   view.distance=clamp(view.distance+e.deltaY*.004,5.25,12.4);e.preventDefault()
  },{passive:false});
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
 }
 bindHold(button){
  button.addEventListener('pointerdown',e=>{
   if(!this.active()||e.button!==0)return;
   e.preventDefault();button.setPointerCapture(e.pointerId);
   this.touch.set(e.pointerId,button.dataset.control);this.fingers.set(e.pointerId,button);
   button.classList.add('pressed')
  });
  const release=e=>this.releaseHold(e.pointerId,button);
  button.addEventListener('contextmenu',e=>e.preventDefault());
  for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,release)
 }
 releaseHold(id,button){
  const prior=this.fingers.get(id);
  // A terminal event from the old button must not release a new owner's
  // hold on a different button after the ID was reused.
  if(button&&prior!==button)return;
  this.touch.delete(id);this.fingers.delete(id);
  if(!prior)return;
  for(const other of this.fingers.values())if(other===prior)return;
  prior.classList.remove('pressed')
 }
 active(){return ['play','walk'].includes(document.body.dataset.state)}
 clear(){
  this.keys.clear();this.touch.clear();this.fingers.clear();this.dragId=null;this.pinch=null;
  if(this.view()){this.view().drag=false;this.view().back=false}
  for(const el of document.querySelectorAll('.pressed'))el.classList.remove('pressed')
 }
 getPad(){
  // The host may deny gamepad access in an embedded context. Keep the
  // same single-query, fail-closed behaviour in driving and paused menus.
  if(this.padDenied)return;
  try{return Array.from(navigator.getGamepads?.()||[]).find(Boolean)}
  catch(error){if(error?.name!=='SecurityError')throw error;this.padDenied=true}
 }
 pollModal(dispatch=true){
  const pad=this.getPad();
  if(!pad){this.previous.length=0;return}
  let navigate;
  // Sample existing button edges while a modal is open, but dispatch only
  // View/Select or Start. Latch all buttons before one modal transition.
  for(const [i,code] of padActions){
   const down=read(pad,i)>.5;
   if((i===8||i===9)&&down&&!this.previous[i]&&!navigate)navigate=code;
   this.previous[i]=down
  }
  if(dispatch&&navigate)this.action(navigate)
 }
 poll(){
  const held=(...codes)=>codes.some(k=>this.keys.has(k)),touch=[...this.touch.values()];
  const pressed=(name,...keys)=>held(...keys)||touch.includes(name);
  let steer=+pressed('right','KeyD','ArrowRight')-pressed('left','KeyA','ArrowLeft');
  let throttle=+pressed('gas','KeyW','ArrowUp'),brake=+pressed('brake','KeyS','ArrowDown'),handbrake=pressed('handbrake','Space'),analog=false;
  if(this.view())this.view().back=pressed('back','KeyB');
  const pad=this.getPad();
  if(pad){
   for(const [i,code] of padActions){
    const down=read(pad,i)>.5;
    if(i===1&&this.view())this.view().back ||= down;
    else if(down&&!this.previous[i])this.action(code);
    this.previous[i]=down
   }
   const x=pad.axes[0]||0;
   if(Math.abs(x)>.105){
    analog=true;const u=(Math.abs(x)-.105)/.895;
    steer=Math.sign(x)*(.47*u+.53*u*u)
   }
   throttle=Math.max(throttle,read(pad,7));brake=Math.max(brake,read(pad,6));
   handbrake ||= read(pad,2)>.4;
   // An action above may have opened a modal in this very poll. The
   // paused walking route and camera must not consume a late look delta.
   if(['play','walk','arrived'].includes(document.body.dataset.state)&&this.view()&&Math.abs(pad.axes[2])>.12)this.view().move(pad.axes[2]*6,0)
  }
  const run=document.body.dataset.state==='walk'&&held('ShiftLeft','ShiftRight');
  return {steer,throttle,brake,handbrake,analog,run}
 }
}
