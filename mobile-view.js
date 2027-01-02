const html=document.documentElement;
const by=id=>document.getElementById(id);
export function phoneView({pause,clear,refresh}){
 const orient=matchMedia('(orientation: portrait)'),screenBox=by('turnPhone'),full=by('turnFull');
 const hint=by('turnHint'),defaultHint=hint.textContent;
 const api=screen.orientation;
 // Use the permitted implementation. A denied attempt is not a lasting user preference.
 const standard=typeof html.requestFullscreen==='function'&&document.fullscreenEnabled!==false;
 const prefixed=!standard&&typeof html.webkitRequestFullscreen==='function'&&document.webkitFullscreenEnabled!==false;
 const request=standard?()=>html.requestFullscreen({navigationUI:'hide'}):
  prefixed?()=>html.webkitRequestFullscreen():null;
 const isFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
 let pending=false,scheduled=0,preferWindow=false,manualTurn=false,wasFull=isFull(),returningToSite=false;
 // The orientation lock can outlive a rejected or unavailable fullscreen request.
 let wantLandscape=false,locked=false,waitingForFull=false,lockJob=null;
 const releaseOrientation=(force=false)=>{
  wantLandscape=false;
  if(!locked&&!force)return;
  try{api?.unlock?.();locked=false}catch{}
 };
 const sync=()=>{
  const vertical=orient.matches,active=isFull();
  if(vertical!==!screenBox.hidden){
   clear();if(vertical)pause();
   screenBox.hidden=!vertical;
   if(vertical&&!document.activeElement?.closest?.('#history-card[open]'))document.activeElement?.blur?.()
  }
  full.hidden=!request||active;
  hint.textContent=!vertical?defaultHint:manualTurn?'Поверни телефон на бок вручную. Если экран не меняется, отключи блокировку поворота.':
   active?'Разверни телефон на бок. Если экран не меняется, отключи блокировку поворота.':defaultHint;
  by('full').hidden=!request;
  by('full').querySelector('use').setAttribute('href',active?'#i-exit':'#i-full');
  cancelAnimationFrame(scheduled);scheduled=requestAnimationFrame(refresh)
 };
 async function lockLandscape(){
  if(!wantLandscape||!api?.lock||locked)return;
  if(lockJob)return lockJob;
  // Never issue two orientation requests in parallel. Older WebKit can
  // signal fullscreen entry later than the void-valued request() return.
  lockJob=(async()=>{
   try{
    await api.lock('landscape');locked=true;
    if(!wantLandscape)releaseOrientation()
   }catch{if(wantLandscape)manualTurn=true}
  })();
  try{await lockJob}finally{lockJob=null}
 }
 async function afterWebKitEntry(){
  if(lockJob)await lockJob;
  // Some implementations require actual fullscreen before orientation.lock.
  // Retry once on the confirmed entry, never on an unrelated resize or error.
  if(wantLandscape&&isFull()&&!locked)await lockLandscape();
  if(wantLandscape&&isFull()&&locked)manualTurn=false;
  sync()
 }
 async function enter(){
  wantLandscape=true;
  if(pending)return;
  pending=true;manualTurn=false;
  try{
   // Invoke directly in the trusted launch gesture (before route/WebGL loading).
   if(request&&!isFull()){
    waitingForFull=true;
    try{await request()}catch{waitingForFull=false;manualTurn=true}
   }
   // Some installed browsers can lock orientation independently of Element Fullscreen.
   await lockLandscape();
  }finally{pending=false;sync()}
 }
 async function toggle(){
  if(!isFull()){preferWindow=false;return enter()}
  preferWindow=true;releaseOrientation(true);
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
 function returnToSite(){
  releaseOrientation(isFull());
  if(!isFull())return;
  returningToSite=true;
  try{
   const exit=document.exitFullscreen?document.exitFullscreen():document.webkitExitFullscreen();
   Promise.resolve(exit).catch(()=>{returningToSite=false})
  }catch{returningToSite=false}
 }
 if(parent!==window){
  // Pause-menu and arrival-screen buttons both call menuFromPlay.
  for(const id of ['toHome','again'])by(id).addEventListener('click',returnToSite,{capture:true})
 }
 for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,()=>{
  const active=isFull(),entered=active&&!wasFull;
  if((wasFull||returningToSite)&&!active){
   if(!returningToSite)preferWindow=true;
   returningToSite=false;releaseOrientation()
  }
  wasFull=active;
  // WebKit can finish the launch request after the player has already left.
  if(entered&&waitingForFull){
   waitingForFull=false;
   if(!returningToSite&&!wantLandscape&&parent!==window&&(document.fullscreenElement||document.webkitFullscreenElement)===html)returnToSite();
   else if(prefixed&&wantLandscape&&(document.fullscreenElement||document.webkitFullscreenElement)===html)void afterWebKitEntry()
  }
  sync()
 });
 function failedFullscreen(){
  // A prefixed void API may reject asynchronously via an event, not a Promise.
  if(!waitingForFull)return;
  waitingForFull=false;
  if(wantLandscape&&!isFull()){manualTurn=true;sync()}
 }
 document.addEventListener('fullscreenerror',failedFullscreen);
 document.addEventListener('webkitfullscreenerror',failedFullscreen);
 window.addEventListener('resize',sync);
 window.visualViewport?.addEventListener('resize',sync);
 if(orient.addEventListener)orient.addEventListener('change',sync);else orient.addListener(sync);
 sync();
 return {toggle,portrait:()=>orient.matches}
}
