const html=document.documentElement;
const by=id=>document.getElementById(id);
export function phoneView({pause,clear,refresh}){
 const orient=matchMedia('(orientation: portrait)'),screenBox=by('turnPhone'),full=by('turnFull');
 const hint=by('turnHint'),defaultHint=hint.textContent;
 const api=screen.orientation;
 // Use the permitted implementation. A denied attempt is not a lasting user preference.
 const request=html.requestFullscreen&&document.fullscreenEnabled!==false?
  ()=>html.requestFullscreen({navigationUI:'hide'}):
  html.webkitRequestFullscreen&&document.webkitFullscreenEnabled!==false?()=>html.webkitRequestFullscreen():null;
 const isFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
 let pending=false,scheduled=0,preferWindow=false,manualTurn=false,wasFull=isFull(),returningToSite=false;
 const sync=()=>{
  const vertical=orient.matches,active=isFull();
  if(vertical!==!screenBox.hidden){
   clear();if(vertical)pause();
   screenBox.hidden=!vertical;
   if(vertical)document.activeElement?.blur?.()
  }
  full.hidden=!request||active;
  hint.textContent=!vertical?defaultHint:manualTurn?'Поверни телефон на бок вручную. Если экран не меняется, отключи блокировку поворота.':
   active?'Разверни телефон на бок. Если экран не меняется, отключи блокировку поворота.':defaultHint;
  by('full').hidden=!request;
  by('full').querySelector('use').setAttribute('href',active?'#i-exit':'#i-full');
  cancelAnimationFrame(scheduled);scheduled=requestAnimationFrame(refresh)
 };
 async function enter(){
  if(pending)return;
  pending=true;manualTurn=false;
  try{
   // Invoke directly in the trusted launch gesture (before route/WebGL loading).
   if(request&&!isFull()){try{await request()}catch{manualTurn=true}}
   // Some installed browsers can lock orientation independently of Element Fullscreen.
   if(api?.lock){try{await api.lock('landscape')}catch{manualTurn=true}}
  }finally{pending=false;sync()}
 }
 async function toggle(){
  if(!isFull()){preferWindow=false;return enter()}
  preferWindow=true;
  try{api?.unlock?.()}catch{}
  try{if(document.exitFullscreen)await document.exitFullscreen();else await document.webkitExitFullscreen()}catch{}
  sync()
 }
 full.onclick=()=>{preferWindow=false;enter()};
 function enterOnLaunch(ev){
  // The map canvas activates the selected place's button in the original tap.
  if(!ev.isTrusted&&!navigator.userActivation?.isActive)return;
  if(!preferWindow&&!isFull()&&!orient.matches)enter()
 }
 for(const id of ['start','continue'])by(id).addEventListener('click',enterOnLaunch,{capture:true});
 by('places').addEventListener('click',ev=>{
  if(ev.target.closest?.('button'))enterOnLaunch(ev)
 },{capture:true});
 // A fullscreen child hides the website menu even when the Tilda parent unhides it.
 // Release it only on an explicit return to the embedded lobby; pause and direct play stay untouched.
 if(parent!==window){
  const returnToSite=()=>{
   if(!isFull())return;
   returningToSite=true;
   try{api?.unlock?.()}catch{}
   try{
    const exit=document.exitFullscreen?document.exitFullscreen():document.webkitExitFullscreen();
    Promise.resolve(exit).catch(()=>{returningToSite=false})
   }catch{returningToSite=false}
  };
  // Pause-menu and arrival-screen buttons both call menuFromPlay.
  for(const id of ['toHome','again'])by(id).addEventListener('click',returnToSite,{capture:true})
 }
 for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,()=>{
  const active=isFull();if(wasFull&&!active){if(!returningToSite)preferWindow=true;returningToSite=false}wasFull=active;sync()
 });
 window.addEventListener('resize',sync);
 window.visualViewport?.addEventListener('resize',sync);
 if(orient.addEventListener)orient.addEventListener('change',sync);else orient.addListener(sync);
 sync();
 return {toggle,portrait:()=>orient.matches}
}
