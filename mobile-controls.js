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
 const dash=byId('dash'),tools=byId('tools'),more=byId('stereo');
 const hold=(id,name,text,parent,first=false)=>{
  const b=button(id,text);b.dataset.control=name;
  if(first)parent.prepend(b);else parent.append(b);
  keys.bindHold(b);return b
 };
 hold('mobileRear','back','Назад',document.querySelector('.steer-pad')).setAttribute('aria-label','Взгляд назад, удерживать');
 hold('mobileHandbrake','handbrake','Ручник',document.querySelector('.pedal-pad'),true);
 hold('mobileRun','handbrake','Бег',byId('footMove'));
 byId('footCamera').textContent='Вид';byId('footOut').textContent='Потушить';
 byId('stepOutside').textContent='Выйти из машины';
 document.querySelector('#touch [data-control=brake]').setAttribute('aria-label','Тормоз, удерживать для заднего хода');
 const quick=(id,title,code,path)=>{
  const b=icon(button(id,'',()=>action(code)),title,path);
  b.className='round road-only';tools.insertBefore(b,byId('camera'));return b
 };
 const beam=quick('mobileBeam','Сменить свет фар','KeyL','M13 5Q22 6 22 12T13 19H11Q7 12 11 5ZM2 9l4-2m-4 7 4-2m-4 7 4-2');
 quick('mobileHorn','Сигнал','KeyH','M2 9h5l7-5v16l-7-5H2Zm5 6V9m10 0q3 3 0 6m3-9q5 6 0 12');
 more.title='Управление машиной';more.setAttribute('aria-label',more.title);
 more.textContent='Ещё';
 byId('dashClose').setAttribute('aria-label','Закрыть панель');
 dash.setAttribute('aria-label','Управление машиной');
 const control=(id,title,code,close=false)=>button(id,title,()=>{
  if(close)stereo.show(false);
  action(code);sync()
 });
 // The view switch and the exterior angle selector have different jobs.
 const view=byId('camera');
 const cabinView=control('mobileView','Вид из салона','KeyC',true);
 const cabinTabView=control('mobileCabinView','Вид из салона','KeyC',true);
 function syncView(){
  const inside=document.body.classList.contains('cockpit');
  label(view,inside?'Снаружи':'В салон');
  view.title=inside?'Сейчас в салоне · Показать машину снаружи':'Сейчас снаружи · Сесть в салон';
  view.setAttribute('aria-label',view.title);
  for(const b of [cabinView,cabinTabView]){
   label(b,inside?'Вид снаружи':'Вид из салона');
   pressed(b,inside)
  }
  pressed(view,inside)
 }
 new MutationObserver(syncView).observe(document.body,{attributes:true,attributeFilter:['class']});
 syncView();
 const engine=control('mobileEngine','Мотор','MobileEngine',true);
 const wipers=control('mobileWipers','Дворники','Digit6');
 const windows=control('mobileWindows','Все стёкла','KeyY');
 const exit=control('mobileExit','Выйти у финиша','Digit5',true);
 const sound=control('mobileSound','Звук','KeyV');
 const full=control('mobileFull','Во весь экран','KeyF',true);
 full.hidden=byId('full').hidden;
 const [glass,doors]=dash.querySelectorAll('.door-grid');
 const drive=panel('mobileCar',[
  cabinView,byId('lensCycle'),byId('beamCycle'),byId('fogCycle'),wipers,engine,
  control('mobileForecast','Сменить погоду','KeyT',true),sound,full
 ]);
 drive.querySelector('#lensCycle').textContent='Внешний ракурс';
 const cabin=panel('mobileCabin',[cabinTabView,exit,control('mobileSeat','Сменить место','Digit7',true),glass,windows,doors,dash.querySelector('.cab-row')]);

 for(const [i,w] of Array.from(glass.children).entries())w.textContent=['Окно водителя','Окно пассажира','Заднее левое','Заднее правое'][i];
 const [driver,passenger]=cabin.querySelectorAll('[data-door]');
 driver.textContent='Дверь водителя';passenger.textContent='Дверь пассажира';
 const music=panel('mobileMusic',['.mix-tabs','.media-screen','.station-title','.stations'].map(q=>dash.querySelector(q)));
 const trip=panel('mobileTrip',[
  control('mobileMap','Карта','KeyM',true),control('mobileJump','Перемещение','KeyJ',true),
  control('mobileReset','Вернуть на дорогу','KeyR',true),control('mobileRepair','Починить авто','Digit0',true),
  control('mobilePilot','Автопилот','KeyP',true),control('mobileIrk','Иркутский автопилот','Digit8',true),
  control('mobileSettings','Пауза и настройки','Escape',true)
 ]);
 const head=dash.querySelector('.dash-head');
 const tabs=[['Авто',drive],['Салон',cabin],['Музыка',music],['Путь',trip]];
 function select(active){
  for(const [,page] of tabs){
   page.hidden=page!==active;
   pressed(byId(page.id+'Tab'),page===active)
  }
  dash.scrollTop=0;sync()
 }
 head.replaceChildren(...tabs.map(([text,page])=>{
  const b=button(page.id+'Tab',text,()=>select(page));b.setAttribute('aria-controls',page.id);
  return b
 }),byId('dashClose'));
 dash.replaceChildren(head,...tabs.map(([,page])=>page));
 const lightNames=['Свет выключен','Габариты','Ближний свет','Дальний свет'];
 const fogNames=['ПТФ выключены','Передние ПТФ','ПТФ + задний'];
 const modes={auto:'авто',low:'редко',high:'часто',off:'выкл.'};
 function sync(){
  const stage=getStage(),sim=getSim();
  if(!stage||!sim||getState()!=='play')return;
  pressed(beam,stage.beam);
  beam.classList.toggle('high',stage.beam===3);
  const title=lightNames[stage.beam||0];
  if(beam.title!==title){beam.title=title;beam.setAttribute('aria-label','Сменить свет фар. '+title)}
  if(!stereo.shown)return;
  label(byId('beamCycle'),title);label(byId('fogCycle'),fogNames[stage.fogs||0]);
  const mode=stage.jet.wiperMode||'auto';
  label(wipers,'Дворники · '+modes[mode]);pressed(wipers,mode!=='off');
  label(full,document.fullscreenElement||document.webkitFullscreenElement?'Выйти из полного экрана':'Во весь экран');
  label(sound,prefs.soundSetting?'Звук включён':'Звук выключен');pressed(sound,prefs.soundSetting);
  label(engine,sim.engine?'Заглушить мотор':'Завести мотор');
  engine.disabled=!!(sim.refueling||sim.flooded||sim.car.overturned||!sim.fuel);
  pressed(byId('mobilePilot'),sim.automatic&&!sim.irkutsk);
  pressed(byId('mobileIrk'),sim.irkutsk);
  pressed(windows,stage.jet.state.windowTargets.every(Boolean));
  exit.disabled=!sim.canExit;label(exit,exit.disabled?'Выход у финиша':'Выйти из машины')
 }
 select(drive);
 // No animation loop. The open panel tracks the contextual action and vehicle state.
 let timer;
 new MutationObserver(()=>{
  clearInterval(timer);
  if(stereo.shown){sync();timer=setInterval(sync,200)}
 }).observe(dash,{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(sync).observe(byId('beamCycle'),{childList:true});
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-state']});
 dash.addEventListener('click',sync);
 // A second finger or a recent pinch can suppress native click. Forward only
 // a completed tap, never a cancelled pointer, a drag or a scrolling gesture.
 // Manual takeover can change a pilot toggle from "off" to "on" while
 // the finger is still down. Read the simulation, not the delayed HUD.
 const pilotButtons=new Set(['pilot','irkPilot','mobilePilot','mobileIrk','hintPilot','hintIrk']);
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
 new MutationObserver(records=>{
  for(const {target,oldValue} of records){
   if((target===dash||target.classList.contains('mobile-page'))&&oldValue!==target.getAttribute('hidden'))
    invalidateTaps(b=>target.contains(b))
  }
 }).observe(dash,{subtree:true,attributes:true,attributeFilter:['hidden'],attributeOldValue:true});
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
  '«В салон» переключает вид от водителя, «Снаружи» возвращает внешний вид. В «Ещё» → «Авто» можно выбрать внешний ракурс.',
  'Удерживай «Назад» для взгляда назад. Проведи по дороге для обзора. Во внешнем виде своди и разводи два пальца для масштаба.',
  '«Ещё» открывает свет, дворники, мотор, салон, музыку и перемещение. Двери открываются на стоянке. Выйти можно у финиша.',
  'Нажми на мини-карту или расстояние, чтобы открыть маршрут. Пауза открывает настройки, возврат на дорогу и ремонт.'
 ]){
  const p=document.createElement('p');p.textContent=text;hints.append(p)
 }
 hints.nextElementSibling.hidden=true
}




