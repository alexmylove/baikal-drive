const html=document.documentElement;
const by=id=>document.getElementById(id);
export function phoneView({pause,clear,refresh}){
 const orient=matchMedia('(orientation: portrait)'),screenBox=by('turnPhone'),full=by('turnFull');
 let pending=false,scheduled=0,attempted=false;
 const isFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
 const canFull=!!((html.requestFullscreen&&document.fullscreenEnabled!==false)||(html.webkitRequestFullscreen&&document.webkitFullscreenEnabled!==false));
 const api=screen.orientation;
 const sync=()=>{
  const vertical=orient.matches;
  if(vertical!==!screenBox.hidden){
   clear();if(vertical)pause();
   screenBox.hidden=!vertical;
   if(vertical)document.activeElement?.blur?.()
  }
  full.hidden=!canFull||isFull();
  if(vertical&&isFull())by('turnHint').textContent='Разверни телефон на бок. Если экран не меняется, отключи блокировку поворота.';
  by('full').hidden=!canFull;
  by('full').querySelector('use').setAttribute('href',isFull()?'#i-exit':'#i-full');
  cancelAnimationFrame(scheduled);scheduled=requestAnimationFrame(refresh)
 };
 async function enter(){
  if(pending)return;
  pending=true;attempted=true;
  try{
   if(canFull&&!isFull()){
    if(html.requestFullscreen)await html.requestFullscreen({navigationUI:'hide'});
    else await html.webkitRequestFullscreen();
   }
   if(api?.lock)await api.lock('landscape');
  }catch{
   if(orient.matches)by('turnHint').textContent='Поверни телефон на бок вручную. Если экран не меняется, отключи блокировку поворота.'
  }finally{pending=false;sync()}
 }
 async function toggle(){
  if(!isFull())return enter();
  try{api?.unlock?.();if(document.exitFullscreen)await document.exitFullscreen();else await document.webkitExitFullscreen()}catch{}
  sync()
 }
 full.onclick=enter;
 for(const id of ['start','continue'])by(id).addEventListener('click',()=>{if(!attempted&&!isFull())enter()},{capture:true});
 for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,sync);
 window.addEventListener('resize',sync);
 window.visualViewport?.addEventListener('resize',sync);
 if(orient.addEventListener)orient.addEventListener('change',sync);else orient.addListener(sync);
 sync();
 return {toggle,portrait:()=>orient.matches}
}
