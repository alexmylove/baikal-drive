const byId=id=>document.getElementById(id);
const button=(id,text,fn)=>{
 const b=document.createElement('button');
 b.type='button';b.id=id;b.textContent=text;
 if(fn)b.addEventListener('click',()=>{b.blur();fn()});
 return b
};
function icon(b,label,path){
 b.title=label;b.setAttribute('aria-label',label);
 b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
 return b
}
const pressed=(b,on)=>{
 const next=String(!!on);
 if(b.getAttribute('aria-pressed')!==next)b.setAttribute('aria-pressed',next)
};
const label=(b,text)=>{if(b.textContent!==text)b.textContent=text};
const panel=(id,children)=>{
 const el=document.createElement('section');
 el.id=id;el.className='mobile-page';el.append(...children);return el
};

export function mobileControls({action,keys,getState,getStage,getSim,stereo,prefs}){
 if(!document.documentElement.hasAttribute('data-mobile'))return;
 const dash=byId('dash');
 const hold=(id,name,text,parent,first=false)=>{
  const b=button(id,text);b.dataset.control=name;
  if(first)parent.prepend(b);else parent.append(b);
  keys.bindHold(b);return b
 };
 hold('mobileRear','back','Назад',document.querySelector('.steer-pad')).setAttribute('aria-label','Взгляд назад, удерживать');
 hold('mobileHandbrake','handbrake','Ручник',document.querySelector('.pedal-pad'),true);
 const walkUI=byId('walkUi'),run=hold('mobileRun','handbrake','Бег',byId('footMove'));
 // A touch-only walker has the same Escape command as the keyboard.
 // Do not route pause through the return-to-car buttons.
 const footPause=icon(button('mobileFootPause','Пауза',()=>action('Escape')),'Пауза','M8 5v14m8-14v14');
 footPause.className='round';footPause.setAttribute('aria-keyshortcuts','Escape');walkUI.append(footPause);
 // The held input stays handbrake: walking consumes it as run, swimming
 // consumes it as vertical ascent. Only the visible/accessibility label changes.
 const waterControl=()=>{
  const swimming=walkUI.dataset.footWater==='swim';
  label(run,swimming?'Всплыть':'Бег');
  const name=swimming?'Всплыть, удерживать':'Бег, удерживать';
  if(run.getAttribute('aria-label')!==name)run.setAttribute('aria-label',name)
 };
 new MutationObserver(waterControl).observe(walkUI,{attributes:true,attributeFilter:['data-foot-water']});
 waterControl();
 byId('footCamera').textContent='Вид';byId('footOut').textContent='Потушить';
 document.querySelector('#touch [data-control=brake]').setAttribute('aria-label','Тормоз, удерживать для заднего хода');
 // One shared car panel. Keep the existing radio and global controls in
 // the right toolbar instead of constructing duplicate Auto/Cabin/Trip tabs.
 const more=byId('stereo');
 more.title='Магнитола';more.setAttribute('aria-label','Магнитола');
 byId('dashClose').setAttribute('aria-label','Закрыть магнитолу');
 // A second finger or a recent pinch can suppress native click. Forward only
 // a completed tap, never a cancelled pointer, a drag or a scrolling gesture.
 // Manual takeover can change a pilot toggle from "off" to "on" while
 // the finger is still down. Read the simulation, not the delayed HUD.
 const pilotButtons=new Set(['pilot','irkPilot']);
 const pilotMode=b=>{
  if(!pilotButtons.has(b.id))return;
  const sim=getSim();
  return sim?.irkutsk?2:sim?.automatic?1:0
 };
 const taps=new Map();
 const forwarded=[];
 // A touch belongs to the UI that received its down. If another finger,
 // keyboard or the game changes mode/tab before release, do not hand the
 // old gesture to the newly exposed controls (including a re-opened panel).
 const invalidateTaps=(belongs=()=>true)=>{
  for(const tap of taps.values())if(belongs(tap.b))tap.invalid=true
 };
 new MutationObserver(records=>{
  if(records.some(r=>r.oldValue!==document.body.getAttribute('data-state')))invalidateTaps()
 }).observe(document.body,{attributes:true,attributeFilter:['data-state'],attributeOldValue:true});
 const panelsChanged=new MutationObserver(records=>{
  for(const {target,oldValue} of records){
   if((target===dash||target.id==='keyList'||target.classList.contains('car-group-body'))&&oldValue!==target.getAttribute('hidden'))
    invalidateTaps(b=>target.contains(b))
  }
 });
 for(const root of [dash,byId('keyCard')])panelsChanged.observe(root,{subtree:true,attributes:true,attributeFilter:['hidden'],attributeOldValue:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)invalidateTaps()});
 const consumeClick=e=>{
  if(forwarded.length>=8)forwarded.shift();
  forwarded.push({id:e.pointerId,x:e.clientX,y:e.clientY})
 };
 // A native click may follow pointerup, even on a newly revealed button.
 // Only suppress the matching touch. Keyboard, mouse and assistive clicks stay native.
 document.addEventListener('click',e=>{
  const type=e.pointerType;
  if(!forwarded.length||!e.isTrusted||!e.detail||type&&type!=='touch'&&type!=='mouse')return;
  // Chromium identifies compatibility clicks by the touch pointer. WebKit
  // may instead send a trusted mouse click (pointer 1), without a mouse
  // pointerdown. A real mouse/pen pointerdown retires these pending taps.
  // Never expire by wall time while preparing a heavy new camera view.
  const i=type==='touch'&&e.pointerId>0
   ? forwarded.findIndex(t=>t.id===e.pointerId)
   : forwarded.findIndex(t=>Math.hypot(e.clientX-t.x,e.clientY-t.y)<12);
  if(i>=0){
   forwarded.splice(i,1);e.preventDefault();e.stopImmediatePropagation()
  }
 },true);
 document.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'){
   if(e.isTrusted)forwarded.length=0;
   return
  }
  // Pointer IDs can be reused. Retire the last tap only on a fresh down,
  // never on a wall-clock deadline while the first cockpit frame compiles.
  const stale=forwarded.findIndex(t=>t.id===e.pointerId);
  if(stale>=0)forwarded.splice(stale,1);
  // The OS or an embedded browser may reuse an ID after a lost terminal event.
  // Even a new down on scenery/pedals retires the old button's tap.
  taps.delete(e.pointerId);
  if(!keys.active())return;
  const b=e.target.closest('#tools button,#hud button,#dash button,#walkUi button');
  if(b&&!b.disabled&&!b.dataset.control)taps.set(e.pointerId,{b,x:e.clientX,y:e.clientY,state:getState(),pilot:pilotMode(b)})
 });
 // The release point alone cannot distinguish a tap from an out-and-back drag.
 document.addEventListener('pointermove',e=>{
  const tap=taps.get(e.pointerId);
  if(tap&&!tap.dragged&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>=12)tap.dragged=true
 },{passive:true});
 document.addEventListener('pointerup',e=>{
  const tap=taps.get(e.pointerId);if(!tap)return;
  taps.delete(e.pointerId);
  // Implicit touch pointer capture can still synthesize a click on the
  // original button after release outside it, or after the overlay changed.
  // Every tracked release consumes only its matching native compatibility
  // click; synthesize one action only for a valid tap on the original UI.
  const valid=!tap.invalid&&!tap.dragged&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<12&&
   keys.active()&&tap.state===getState()&&!document.hidden&&tap.b.isConnected&&!tap.b.disabled&&
   tap.pilot===pilotMode(tap.b)&&tap.b.contains(document.elementFromPoint(e.clientX,e.clientY));
  consumeClick(e);
  if(valid)tap.b.click()
 });
 for(const type of ['pointercancel','lostpointercapture'])document.addEventListener(type,e=>taps.delete(e.pointerId));
 addEventListener('blur',()=>{invalidateTaps();forwarded.length=0});
 const hints=document.querySelector('#gamePanel .keys');
 hints.className='mobile-hints';
 hints.replaceChildren();
 for(const text of [
  'Удерживай газ или тормоз и одновременно рули стрелками. После остановки держи тормоз для заднего хода.',
  'Слева «Управление машиной» → «Свет и обзор»: вид из салона, внешний вид и ракурс.',
  'Удерживай «Назад» для взгляда назад. Проведи по дороге для обзора. Во внешнем виде своди и разводи два пальца для масштаба.',
  'На левой панели собраны свет, дворники, мотор, салон, автопилоты и помощь машине. Музыка открывается через значок радио справа.',
  'Нажми на мини-карту или расстояние, чтобы открыть маршрут. Возврат на дорогу и ремонт — в левой панели «Восстановление». Глобальные настройки доступны через паузу.'
 ]){
  const p=document.createElement('p');p.textContent=text;hints.append(p)
 }
 hints.nextElementSibling.hidden=true
}




