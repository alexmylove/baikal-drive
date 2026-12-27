import {clamp} from './route.js';
const actionKeys=['Digit0','Digit5','KeyQ','KeyI','KeyO','KeyK','KeyY','Digit1','Digit2','Digit3','Digit4','KeyJ','KeyG','KeyX','KeyT','KeyU','KeyN','KeyC','KeyR','KeyE','KeyH','KeyZ','KeyL','KeyP','KeyM','KeyV','KeyF','Escape','Enter'];
const driveKeys=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyB'];
const read=(pad,i)=>pad.buttons[i]?.value||0;
export class Controls{
 constructor(action,view){
  this.action=action;this.view=view;this.keys=new Set();this.touch=new Map();this.previous=[];this.dragId=null;
  addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.code!=='Escape'&&(e.target instanceof HTMLSelectElement||e.target.matches('input[type=range]')&&e.code.startsWith('Arrow')))return;
   if((e.code==='Enter'||e.code==='Space')&&e.target.matches('button:focus-visible, input:focus-visible,a:focus-visible'))return;
   if(driveKeys.includes(e.code)){
    if(this.active()){this.keys.add(e.code);e.preventDefault()}
   }else if(actionKeys.includes(e.code)){
    if(!e.repeat)this.action(e.code);
    e.preventDefault()
   }
  });
  addEventListener('keyup',e=>this.keys.delete(e.code));
  for(const button of document.querySelectorAll('[data-control]')){
   button.addEventListener('pointerdown',e=>{
    if(!this.active())return;e.preventDefault();button.setPointerCapture(e.pointerId);
    this.touch.set(e.pointerId,button.dataset.control);button.classList.add('pressed')
   });
   const release=e=>{this.touch.delete(e.pointerId);button.classList.remove('pressed')};
   for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,release)
  }
  const canvas=document.querySelector('#view');
  canvas.addEventListener('pointerdown',e=>{
   if(!this.view()||this.dragId!==null)return;
   canvas.setPointerCapture(e.pointerId);this.dragId=e.pointerId;this.x=e.clientX;this.y=e.clientY;
   this.view().drag=true
  });
  canvas.addEventListener('pointermove',e=>{
   if(this.dragId!==e.pointerId||!this.view())return;
   this.view().move(e.clientX-this.x,e.clientY-this.y);this.x=e.clientX;this.y=e.clientY
  });
  const dragEnd=e=>{
   if(e.pointerId!==this.dragId)return;
   this.dragId=null;
   if(this.view()){this.view().drag=false;this.view().delay=document.body.dataset.state==='arrived'?Infinity:2.55}
  };
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,dragEnd);
  canvas.addEventListener('wheel',e=>{
   if(!this.view()||this.view().cockpit)return;
   this.view().distance=clamp(this.view().distance+e.deltaY*.004,5.25,12.4);e.preventDefault()
  },{passive:false});
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
 }
 active(){return ['play','walk'].includes(document.body.dataset.state)}
 clear(){
  this.keys.clear();this.touch.clear();this.dragId=null;
  if(this.view()){this.view().drag=false;this.view().back=false}
  for(const el of document.querySelectorAll('.pressed'))el.classList.remove('pressed')
 }
 poll(){
  const held=(...codes)=>codes.some(k=>this.keys.has(k)),touch=[...this.touch.values()];
  const pressed=(name,...keys)=>held(...keys)||touch.includes(name);
  let steer=+pressed('right','KeyD','ArrowRight')-pressed('left','KeyA','ArrowLeft');
  let throttle=+pressed('gas','KeyW','ArrowUp'),brake=+pressed('brake','KeyS','ArrowDown'),handbrake=held('Space'),analog=false;
  if(this.view())this.view().back=held('KeyB');
  const pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean);
  if(pad){
   for(const [i,code] of [[0,'KeyE'],[1,'KeyB'],[3,'KeyC'],[4,'KeyP'],[5,'KeyH'],[8,'KeyM'],[9,'Escape'],[10,'KeyR']]){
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
   if(this.view()&&Math.abs(pad.axes[2])>.12)this.view().move(pad.axes[2]*6,0)
  }
  return {steer,throttle,brake,handbrake,analog}
 }
}
