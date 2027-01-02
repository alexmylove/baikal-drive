// R21 BD-056. Local achievements; no player data is sent anywhere.
// Trip streaks are session-local; unlocks and the fine milestone survive reloads.
import {width,FINISH,limit} from './route.js';
import {sites} from './speed-camera-data.js';
import {nominalFine} from './speed-camera-gate.js';
import {TURN,GRAVEL,uphill,villagePoint} from './port-road.js';
import {signalState,stopOffset} from './traffic.js';

const key='baikal:achievements:v1';
export const badges=[
 ['oligarch','Олигарх, да не тот','Капитал накопил. Только он со знаком минус.','Набери 50 000 ₽ штрафов с камер за все поездки.'],
 ['photoalbum','Фотогеничный','Три камеры. И ни одной фотографии на паспорт.','Получи штрафы за скорость на трёх разных камерах.'],
 ['smoke','Куряга','Дым из салона. Двигатель ни при чём.','Докури три сигареты подряд на одной остановке.'],
 ['ring','Байкальский летун','С кольца съехал. Вопрос только в какой плоскости.','Вылети за внешний край Байкальского кольца и проведи в воздухе хотя бы 0,3 с.'],
 ['red','Красная волна','Иркутск заметил, что ты торопишься.','На трёх светофорах подряд остановись на красный и дождись зелёного.'],
 ['babr','Бабр в естественной среде','Зверь не убежал. Удачный кадр.','Остановись у Бабра и держи его в центре своего взгляда 3 с.'],
 ['cinema','Режиссёрская версия','Три плана. Оскара ждём.','На одной остановке посмотри на машину снаружи, с места водителя и пассажира.'],
 ['doctor','Нефтяной магнат','Пятьдесят пять литров счастья.','Дождись завершения заправки до полного бака на настоящей АЗС.'],
 ['history','Краевед на ручнике','Пока все ехали, ты прочитал экскурсию.','Остановись и открой три разные справки прямо из игрового мира за поездку.'],
 ['local','Местный','У колеса обозрения навигатор уже не нужен.','Сверни у колеса и доедь по гравийке до конечной парковки без перемещений по карте.'],
 ['reverse','Без «выйди, посмотри»','И даже один раз хватило.','Заедь на конечную парковку задним ходом: не меньше 3 м, первая остановка внутри, без ударов и движения вперёд.'],
 ['walk','Пять минут пешком','Так ты сказал, когда оставлял машину.','Отойди от припаркованной машины на 500 м по прямой.'],
 ['snow','Снег идёт. Я тоже','Полное согласие с прогнозом.','Пройди пешком 200 м во время снегопада за одну прогулку.'],
 ['bench','Первая береговая','Номер без стен. Зато с видом.','Спустись по лестнице и просиди 15 с на лавочке у костра лицом к Байкалу.'],
 ['ambient','Эмбиент с натуры','Радио выключил, а альбом продолжается.','Выключи музыку у самого берега и 20 с не двигайся, оставив звук окружения.'],
 ['flood','Уровень масла: Байкал','Щуп показывает озеро.','Затопи салон автомобиля.'],
 ['recover','Эвакуатор, не волшебник','На дорогу вернул. Вмятина твоя.','Верни повреждённую машину на дорогу, сохранив урон.'],
 ['wheel','Развал без схождения','Колесо ушло своим маршрутом.','Потеряй колесо при ударе.','BD-057'],
 ['totalwalk','Шаговый двигатель','Расход: две подошвы на сотню.','После тотала выйди и пройди 100 м без починки.','BD-057'],
 ['totalrepair','Жестянщик вышел на смену','Было «только на запчасти». Стало «поехали».','Почини машину после тотала и проедь на ней 50 м.','BD-057'],
 ['forecast','Прогноз по заявкам','Не нравится погода? Секундочку.','На одной остановке переключи погоду: ясно → дождь → снег → ясно.'],
 ['pristine','Как забрал, так и вернул','От Московских ворот до Байкала. Даже царапины не добавил.','Проедь весь маршрут от старта без новых повреждений, починки и телепорта.']
];
const ids=new Set(badges.map(b=>b[0])),byId=new Map(badges.map(b=>[b[0],b]));
// The original aggregate is retained for existing saves and old clients.
// One durable key per known badge prevents two independently running tabs
// from replacing each other's unlocks with last-writer aggregate snapshots.
const badgePrefix='baikal:achievements:badge:v1:';
const validTime=t=>typeof t==='number'&&Number.isFinite(t)&&t>0;
function keepEarliest(map,id,time){
 if(!ids.has(id)||!validTime(time)||map.has(id)&&map.get(id)<=time)return false;
 map.set(id,time);return true
}
function mergeBadges(map,entries){
 let changed=false;
 for(const [id,time] of entries)changed=keepEarliest(map,id,time)||changed;
 return changed
}
function legacyBadges(raw){
 const map=new Map();
 try{const x=JSON.parse(raw||'{}');
  if(x&&typeof x==='object'&&!Array.isArray(x))for(const id of ids)keepEarliest(map,id,x[id])
 }catch{}
 return map
}
function badgeTime(raw){
 if(typeof raw!=='string')return null;
 const t=Number(raw);return validTime(t)&&String(t)===raw?t:null
}
function load(){
 const map=new Map();
 try{
  mergeBadges(map,legacyBadges(localStorage.getItem(key)));
  for(const id of ids)keepEarliest(map,id,badgeTime(localStorage.getItem(badgePrefix+id)))
 }catch{}return map
}
function retainBadge(map,id){
 try{
  const storageKey=badgePrefix+id,prior=badgeTime(localStorage.getItem(storageKey));
  keepEarliest(map,id,prior);
  const time=map.get(id);
  if(prior!==time)localStorage.setItem(storageKey,String(time));
  return prior!==null
 }catch{return false}
}
function saveBadges(map){
 // Merge all known records before writing the compatibility aggregate.
 // Migrate only absent receipts or earlier valid dates; never clear saves.
 mergeBadges(map,load());
 for(const [id] of map)retainBadge(map,id);
 try{
  const prior=legacyBadges(localStorage.getItem(key));
  if(mergeBadges(map,prior))for(const [id] of map)retainBadge(map,id);
  if([...map].some(([id,t])=>prior.get(id)!==t))localStorage.setItem(key,JSON.stringify(Object.fromEntries(map)))
 }catch{}
}
const element=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text)a.textContent=text;return a};
const stationary=sim=>Math.abs(sim.car.speed)<.35&&Math.hypot(sim.car.vx,sim.car.vz)<.4&&!sim.automatic;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const damage=stage=>stage?.jet?.snapshotDamage?.()??null;
const damageKey=stage=>JSON.stringify(damage(stage));
const nearWater=(sim,walk)=>walk?.active?(walk.mode==='walk'&&(walk.atWater||walk.seated)):sim.p.s>=64420&&sim.p.d>=sim.p.bank-3.78;
function headingMatches(camera,x,y,z){
 const p=camera.position,m=camera.matrixWorld.elements,dx=x-p.x,dy=y-p.y,dz=z-p.z;
 const distance=Math.hypot(dx,dy,dz);
 return distance>1&&distance<65&&(-m[8]*dx-m[9]*dy-m[10]*dz)/distance>Math.cos(8*Math.PI/180);
}
// Distinct storage keys keep simultaneous trips in different tabs from overwriting one
// another. Stop recording after the badge; at the smallest tariff this takes 67 receipts.
const finePrefix='baikal:achievements:fine:v1:',fineGoal=50000;
const fineAmounts=new Set([750,1500,3000,7500]);
const validFineId=id=>typeof id==='string' && /^speed:[A-Za-z0-9._:-]{1,112}$/.test(id);
const rubles=n=>new Intl.NumberFormat('ru-RU').format(n)+' ₽';
const earnedDate=t=>new Intl.DateTimeFormat('ru-RU',{year:'numeric',month:'short',day:'numeric'}).format(t);
class FineProgress{
 constructor(){
  this.ids=new Set();this.total=0;
  try{for(let i=0;i<localStorage.length;i++){
   const k=localStorage.key(i);if(k?.startsWith(finePrefix))this.fromStorage(k,localStorage.getItem(k))
  }}catch{} // Storage can be denied in private browsing or an iframe.
 }
 add(id,amount){
  if(!validFineId(id)||!fineAmounts.has(amount)||this.ids.has(id))return false;
  this.ids.add(id);this.total+=amount;return true
 }
 fromStorage(k,v){
  if(typeof k!=='string'||!k.startsWith(finePrefix)||typeof v!=='string')return false;
  const amount=Number(v);return String(amount)===v&&this.add(k.slice(finePrefix.length),amount)
 }
 record(id,amount){
  if(this.total>=fineGoal||!this.add(id,amount))return false;
  try{localStorage.setItem(finePrefix+id,String(amount))}catch{}return true
 }
}
// Photo album: record one durable receipt per registered physical camera.
// A legacy aggregate is preserved for earlier clients. Independent keys avoid
// lost sites when two tabs cross different cameras before storage callbacks.
const albumKey='baikal:photoalbum:sites:v1',albumPrefix='baikal:photoalbum:site:v1:';
const cameraSites=new Map(sites.map(s=>[s.id,s]));
function validFineEvent(d){
 const site=cameraSites.get(d?.site);
 return !!site&&validFineId(d.eventId)&&fineAmounts.has(d.amount)&&Number.isInteger(d.kph)&&
  Number.isInteger(d.posted)&&Number.isInteger(d.excess)&&d.excess===d.kph-d.posted&&
  nominalFine(d.kph,d.posted)===d.amount&&site.dirs.some(dir=>limit(site.s-dir*15)===d.posted)
}
const validAlbumReceipt=v=>v==='legacy'||validFineId(v);
function legacySites(raw){
 try{const x=JSON.parse(raw||'[]');return Array.isArray(x)?x.filter(id=>cameraSites.has(id)):[]}catch{return []}
}
class PhotoAlbum{
 constructor(){this.receipts=new Map();this.sync()}
 get size(){return this.receipts.size}
 hasEvent(id){return [...this.receipts.values()].includes(id)}
 keep(site,receipt){
  if(!cameraSites.has(site)||!validAlbumReceipt(receipt))return false;
  const old=this.receipts.get(site);
  if(old===receipt||old&&old!=='legacy'||receipt!=='legacy'&&this.hasEvent(receipt))return false;
  this.receipts.set(site,receipt);return true
 }
 sync(eventKey=null,eventValue=null){
  // Merge payloads as well as current storage so a subsequent legacy write
  // cannot erase a site before the storage callback is delivered.
  try{
   for(const site of cameraSites.keys())this.keep(site,localStorage.getItem(albumPrefix+site));
   if(eventKey?.startsWith(albumPrefix))this.keep(eventKey.slice(albumPrefix.length),eventValue);
   for(const site of legacySites(localStorage.getItem(albumKey)))this.keep(site,'legacy');
   if(eventKey===albumKey)for(const site of legacySites(eventValue))this.keep(site,'legacy');
   for(const [site,receipt] of this.receipts){
    const k=albumPrefix+site,prior=localStorage.getItem(k);
    if(!validAlbumReceipt(prior)||prior==='legacy'&&receipt!=='legacy')localStorage.setItem(k,receipt)
   }
   const aggregate=JSON.stringify([...cameraSites.keys()].filter(id=>this.receipts.has(id)).slice(0,3));
   if(aggregate!==localStorage.getItem(albumKey))localStorage.setItem(albumKey,aggregate)
  }catch{}
 }
 record(site,id){
  this.sync();if(this.size>=3||!this.keep(site,id))return false;
  this.sync();return true
 }
 fromStorage(k,v){
  if(typeof k!=='string'||v===null||!(k===albumKey||k.startsWith(albumPrefix)))return false;
  this.sync(k,v);return true
 }
}
export class Achievements{
 constructor(context){
  this.context=context;this.unlocked=load();saveBadges(this.unlocked);this.pending=[];this.timer=0;this.currentToast=null;this.toastSuppressed=false;this.damageReady=document.body.dataset.damageAchievements==='true';
  this.filter='earned';this.fines=new FineProgress();this.album=new PhotoAlbum();this.resetTrip(false);this.mount();
  if(this.fines.total>=fineGoal)this.unlock('oligarch');
  if(this.album.size>=3)this.unlock('photoalbum');
  window.addEventListener('baikal:speed-fine',e=>{
   const detail=e.detail;
   if(this.context().state!=='play'||!validFineEvent(detail))return;
   const duplicateFine=this.fines.ids.has(detail.eventId);
   if(!this.unlocked.has('oligarch')&&this.fines.record(detail.eventId,detail.amount)){
    if(this.fines.total>=fineGoal)this.unlock('oligarch');
    else if(this.dialog.open)this.refresh()
   }
   if(!this.unlocked.has('photoalbum')&&!duplicateFine){
    this.album.record(detail.site,detail.eventId);
    if(this.album.size>=3)this.unlock('photoalbum')
   }
  });
  window.addEventListener('baikal:damage-achievement',e=>this.onDamage(e.detail?.kind));
  window.addEventListener('storage',e=>{
   if(this.album.fromStorage(e.key,e.newValue)){
    if(this.album.size>=3)this.unlock('photoalbum');return
   }
   if(this.fines.fromStorage(e.key,e.newValue)){
    if(this.fines.total>=fineGoal)this.unlock('oligarch');
    else if(this.dialog.open)this.refresh();
    return
   }
   if(e.newValue===null)return;
   if(e.key===key)mergeBadges(this.unlocked,legacyBadges(e.newValue));
   else if(typeof e.key==='string'&&e.key.startsWith(badgePrefix)){
    const id=e.key.slice(badgePrefix.length);if(!ids.has(id))return;
    keepEarliest(this.unlocked,id,badgeTime(e.newValue))
   }else return;
   // Use the event payload too: its aggregate may already have been
   // overwritten by a concurrent tab before this callback is delivered.
   saveBadges(this.unlocked);this.refresh();
  });
 }
 mount(){
  const link=element('link');link.rel='stylesheet';link.href=new URL('./achievements.css?v=r108-ach-crop1',import.meta.url).href;document.head.append(link);
  const home=element('button','quiet ach-button','Достижения'),pause=element('button','pill ach-button','Достижения');
  home.id='homeAchievements';pause.id='pauseAchievements';home.type=pause.type='button';
  document.querySelector('#home .home-bottom')?.append(home);
  // Same controls are accessible in home settings and during a paused trip.
  const row=element('div','ach-settings-row');row.append(pause);
  document.querySelector('#settings .panel-tabs')?.after(row);
  this.buttons=[home,pause];
  for(const button of this.buttons){button.setAttribute('aria-haspopup','dialog');button.onclick=()=>this.open()}
  const dialog=element('dialog','ach-dialog');dialog.id='achievements';dialog.setAttribute('aria-labelledby','ach-title');
  const head=element('header','ach-header'),title=element('h2',null,'Мои достижения'),count=element('p','ach-count');
  title.id='ach-title';const label=element('div');label.append(title,count);
  const close=element('button','round ach-close','×');close.type='button';close.setAttribute('aria-label','Закрыть достижения');
  head.append(label,close);
  const filters=element('div','ach-filters');filters.setAttribute('role','group');filters.setAttribute('aria-label','Показать достижения');
  this.filters=new Map();
  for(const [id,title] of [['earned','Полученные'],['all','Все достижения']]){
   const b=element('button','ach-filter',title);b.type='button';b.setAttribute('aria-controls','ach-collection');b.onclick=()=>{this.filter=id;this.refresh()};this.filters.set(id,b);filters.append(b)
  }
  const empty=element('p','ach-empty','Пока ничего не открыто. Выбери «Все достижения», чтобы посмотреть условия.');this.empty=empty;
  const list=element('ul','ach-list');list.id='ach-collection';dialog.append(head,filters,empty,list);document.body.append(dialog);
  dialog.addEventListener('keydown',e=>{if(e.code!=='KeyF'||e.isComposing||e.target?.isContentEditable||e.target?.matches?.('input,select,textarea'))e.stopPropagation();if(e.code==='Escape'){e.preventDefault();dialog.close()}});
  close.onclick=()=>dialog.close();
  // Native dialog padding and ::backdrop both retarget clicks to the dialog.
  // Dismiss only for a gesture that starts and finishes outside its bounds.
  let backdropDown=false;
  const outside=e=>{
   if(e.target!==dialog)return false;
   const r=dialog.getBoundingClientRect();
   return e.clientX<r.left||e.clientX>=r.right||e.clientY<r.top||e.clientY>=r.bottom
  };
  dialog.addEventListener('pointerdown',e=>{backdropDown=e.isPrimary&&e.button===0&&outside(e)});
  dialog.addEventListener('pointercancel',()=>{backdropDown=false});
  dialog.addEventListener('close',()=>{backdropDown=false});
  dialog.addEventListener('click',e=>{
   const dismiss=backdropDown&&outside(e);backdropDown=false;if(dismiss)dialog.close()
  });
  dialog.addEventListener('close',()=>{this.opener?.focus({preventScroll:true});this.opener=null});
  close.autofocus=true;this.dialog=dialog;this.closeButton=close;this.count=count;this.list=list;
  this.toast=element('aside','ach-toast');this.toast.hidden=true;this.toast.setAttribute('role','status');this.toast.setAttribute('aria-live','polite');this.toast.setAttribute('aria-atomic','true');
  this.toast.append(element('small',null,'Достижение получено'),element('strong'),element('span'));document.body.append(this.toast);
  document.addEventListener?.('visibilitychange',()=>{
   if(document.hidden)this.suspendToast();else this.present()
  });
  // finale-ui owns this marker for the full modal lifetime, including
  // credits, pause and mobile orientation. Preserve the visible time
  // budget of any earlier notice, and resume the queue only on exit.
  if(typeof MutationObserver!=='undefined'){
   const cinema=new MutationObserver(()=>{
    if(document.body.dataset.shore==='film'||this.context().stage?.walk?.finale?.active)this.suspendToast();
    else this.present()
   });
   cinema.observe(document.body,{attributes:true,attributeFilter:['data-shore']});
  }
  this.refresh();
 }
 refresh(){
  for(const b of this.buttons)b.textContent='Достижения · '+this.unlocked.size+'/'+badges.length;
  this.count.textContent='Открыто '+this.unlocked.size+' из '+badges.length;
  if(!this.dialog.open)return;
  for(const [id,b] of this.filters)b.setAttribute('aria-pressed',String(id===this.filter));
  const earned=badges.filter(([id])=>this.unlocked.has(id)).sort(([a],[b])=>this.unlocked.get(b)-this.unlocked.get(a));
  const visible=this.filter==='earned'?earned:[...earned,...badges.filter(([id])=>!this.unlocked.has(id))];
  this.empty.hidden=visible.length!==0;
  this.list.replaceChildren(...visible.map(([id,name,joke,rule,hold])=>{
   const done=this.unlocked.has(id),blocked=hold==='BD-057'?!this.damageReady:!!hold;
   const li=element('li','ach-item');li.dataset.achievement=id;li.dataset.status=done?'unlocked':blocked?'pending':'locked';
   const mark=element('span','ach-mark',done?'✓':'○');mark.setAttribute('aria-hidden','true');
   const body=element('div');body.append(element('h3',null,name),element('p',null,done?joke:rule));
   if(done){
    const t=this.unlocked.get(id);body.append(element('small',null,Number.isFinite(new Date(t).getTime())?'Получено: '+earnedDate(t):'Получено'))
   }else if(id==='oligarch'){
    const progress=element('progress','ach-progress');progress.max=fineGoal;progress.value=Math.min(fineGoal,this.fines.total);
    progress.setAttribute('aria-label','Прогресс достижения «Олигарх, да не тот»');
    body.append(progress,element('small',null,rubles(Math.min(fineGoal,this.fines.total))+' из '+rubles(fineGoal)))
   }
   else if(blocked)body.append(element('small',null,hold==='BD-057'?'После обновления повреждений':hold));
   li.append(mark,body);return li
  }));
 }
 open(){
  if(!['home','menu','help'].includes(this.context().state)||this.dialog.open)return;
  this.filter='earned';this.opener=document.activeElement;this.dialog.showModal();this.refresh();this.closeButton.focus({preventScroll:true});
 }
 unlock(id,deferToast=false){
  if(!ids.has(id)||this.unlocked.has(id))return false;
  // Storage events can be delayed. Avoid showing an already earned badge
  // as new while waiting for another tab's notification.
  mergeBadges(this.unlocked,load());
  if(this.unlocked.has(id)){saveBadges(this.unlocked);this.refresh();return false}
  const time=Date.now();this.unlocked.set(id,time);
  const observed=retainBadge(this.unlocked,id);
  saveBadges(this.unlocked);
  if(observed||this.unlocked.get(id)<time){this.refresh();return false}
  this.pending.push(id);this.refresh();if(!deferToast)this.present();return true
 }
 present(){
  const {state,stage}=this.context();
  if(this.toastSuppressed||this.timer||!['play','walk','arrived'].includes(state)||document.hidden||stage?.walk?.finale?.active||document.body.dataset.shore==='film')return;
  if(!this.currentToast){
   if(!this.pending.length)return;
   const [id,name,joke]=byId.get(this.pending.shift());
   this.currentToast={id,remaining:3600,startedAt:null};
   this.toast.dataset.achievement=id;this.toast.children[1].textContent=name;this.toast.children[2].textContent=joke
  }
  // The notice's budget is visible gameplay time, not time inside a menu,
  // history card or a hidden tab. Resume the same item before the queue.
  const item=this.currentToast;
  this.toast.hidden=false;item.startedAt=performance.now();
  const timer=setTimeout(()=>{
   if(this.timer!==timer||this.currentToast!==item)return;
   this.toast.hidden=true;this.currentToast=null;this.timer=0;this.present()
  },item.remaining);
  this.timer=timer
 }
 suspendToast(){
  this.toast.hidden=true;
  if(!this.timer)return;
  clearTimeout(this.timer);this.timer=0;
  const item=this.currentToast;
  if(item){
   item.remaining=Math.max(0,item.remaining-Math.max(0,performance.now()-item.startedAt));
   item.startedAt=null;
   if(!item.remaining)this.currentToast=null
  }
 }
 mode(next,previous){
  this.toastSuppressed=!['play','walk','arrived'].includes(next);
  if(next==='history'&&['play','walk'].includes(previous)){
   const {stage,sim}=this.context(),entry=stage?.historyGuide?.entry;
   // A world card opened on foot belongs to the stopped walker, not
   // the parked car (which may be hundreds of metres behind them).
   const onFoot=previous==='walk',walk=stage?.walk;
   const position=onFoot?walk?.p:sim?.p;
   const stopped=onFoot?walk?.active&&walk.mode==='walk'&&Math.abs(walk.speed)<.04:sim&&stationary(sim);
   // The road sometimes bends around a square: travelling 100 m along it
   // is not the same as standing 100 m from the visible face of a monument.
   // Preserve the established station-based award; use exact actor-to-hit
   // distance only for a trusted world click that passed scene occlusion.
   const read=stage?.historyGuide?.worldReadHit,actor=onFoot?position:sim?.car;
   const ay=onFoot?walk?.y:actor?.bodyHeight;
   const nearbyFace=!!read&&read.id===entry?.id&&!!actor&&
    Math.hypot(read.world.x-actor.x,read.world.y-ay,read.world.z-actor.z)<100;
   if(entry?.bind&&sim&&stopped&&Number.isFinite(position?.s)&&(Math.abs(entry.routeM-position.s)<100||nearbyFace)){
    this.history.add(entry.id);if(this.history.size>=3)this.unlock('history')
   }
  }
  if(this.toastSuppressed)this.suspendToast();
  if(next==='home')this.resetTrip(false);
  // Esc/settings/map temporarily suspend the same pedestrian excursion.
  // Retain already walked distance and a real stair descent without counting
  // paused time. A true car return, relocation or new trip resets as before.
  const sameWalk=!!this.context().stage?.walk?.active&&['menu','map','loading','history'].includes(next);
  if(previous==='walk'&&next!=='walk'&&next!=='history'&&!sameWalk)this.snowWalk=this.benchTime=0;
  if(next!=='history'&&previous!=='history'&&next!=='walk'&&!sameWalk){this.stairsSeen=false;this.stairStart=null}
  // Pauses and dialogs cannot stand in for time spent holding a view.
  this.babrTime=this.ringTime=this.ambientTime=0;
 }
 resetTrip(pristine){
  this.isPristine=pristine;this.history=new Set();this.smoked=0;this.smokeStart=null;this.smokePhase=null;
  this.redIndex=-2;this.redCount=0;this.redWait=-1;this.babrTime=0;this.ringTime=0;this.ringArmed=false;
  this.branch=null;this.snowWalk=0;this.walkPrevious=null;this.walkSample=null;this.swimX=this.swimZ=0;this.stairsSeen=false;this.stairStart=null;this.benchTime=0;
  this.ambientTime=0;this.ambientArmed=false;this.radioPrevious=null;this.weatherStep=0;this.weatherTravel=null;
  this.total=false;this.totalWalk=0;this.repairTravel=null;
  this.acc=0;this.prevPos=null;this.floodSeen=false;
  this.cameraStop=null;this.cameraMask=0;this.refillsSeen=null;
  this.reverseAttempt=null;this.reverseBlocked=false;this.prevBay=null;this.reverseLast=null;
 }
 begin(sim,stage,fromStart){
  this.resetTrip(fromStart&&damage(stage)===null);
  this.total=!!sim.totaled;
  this.prevPos={x:sim.car.x,z:sim.car.z,travel:sim.travel};
  this.smokePhase=stage.smoke.phase;this.refillsSeen=sim.refills;this.prevBay=sim.parking;
 }
 discontinuity(){
  this.isPristine=false;this.branch=null;this.redWait=-1;this.redIndex=-2;this.redCount=0;
  this.smoked=0;this.smokeStart=null;this.ringTime=0;this.ringArmed=false;
  this.repairTravel=null;this.totalWalk=0;this.walkPrevious=null;this.walkSample=null;this.swimX=this.swimZ=0;this.stairsSeen=false;this.stairStart=null;this.snowWalk=0;
  this.weatherStep=0;this.weatherTravel=null;this.radioPrevious=null;this.ambientArmed=false;this.ambientTime=0;this.babrTime=0;this.benchTime=0;this.prevPos=null;
  this.cameraStop=null;this.cameraMask=0;this.reverseAttempt=null;this.reverseBlocked=false;this.prevBay=null;this.reverseLast=null;
 }
 recovered(before,stage){
  this.discontinuity();
  if(before!==null&&JSON.stringify(before)===damageKey(stage))this.unlock('recover')
 }
 repaired(){this.isPristine=false}
 finish(sim,stage){
  if(this.isPristine&&sim.completed&&sim.parking&&sim.travel>=FINISH-120&&damage(stage)===null&&!sim.car.lastImpact&&!sim.car.roofImpact)
   this.unlock('pristine')
 }
 weather(previous,next,sim){
  if(!stationary(sim)||previous===next||this.weatherTravel!==null&&Math.abs(sim.travel-this.weatherTravel)>.5){this.weatherStep=0;this.weatherTravel=null}
  if(!stationary(sim)||previous===next)return;
  if(previous==='sun'&&next==='rain'){this.weatherStep=1;this.weatherTravel=sim.travel}
  else if(this.weatherStep===1&&next==='storm'){}
  else if(this.weatherStep===1&&next==='snow'){this.weatherStep=2}
  else if(this.weatherStep===2&&next==='sun'){this.unlock('forecast');this.weatherStep=0;this.weatherTravel=null}
  else{this.weatherStep=0;this.weatherTravel=null}
 }
 onDamage(kind){
  if(!['available','wheel-detached','total','repaired-total'].includes(kind))return;
  this.damageReady=true;this.refresh();
  const {sim,state}=this.context();
  if(!['play','walk','arrived','menu'].includes(state)||!sim||kind==='available')return;
  if(kind==='wheel-detached'){this.isPristine=false;this.unlock('wheel')}
  if(kind==='total'){this.isPristine=false;this.total=true;this.totalWalk=0;this.repairTravel=null}
  if(kind==='repaired-total'){this.total=false;this.totalWalk=0;this.repairTravel=sim.travel;this.repaired()}
 }
 // Only the seated, unpaused part of the greeting can advance this clock.
 // A new unlock is persisted immediately but its notice waits until the film ends.
 bench(dt,walk,deferToast=false){
  const seated=walk?.active&&walk.mode==='walk'&&walk.seated&&walk.pose>=.99&&walk.first&&Math.cos(walk.body-walk.yaw)>.86;
  this.benchTime=seated&&this.stairsSeen?this.benchTime+dt:0;
  if(this.benchTime+1e-9>=15)this.unlock('bench',deferToast)
 }
 // Cheap exact edge checks once per rendered gameplay frame. No DOM, raycasts,
 // route search, allocation-heavy geometry or storage work in this path.
 tick(dt,hadImpact){
  const {sim,stage,state,prefs,stereo}=this.context();
  if(!sim||!stage||!['play','walk','arrived'].includes(state))return;
  const c=sim.car,p=sim.p,parked=stationary(sim),walk=stage.walk,walking=state==='walk'&&walk?.active;
  if(this.isPristine&&(hadImpact||sim.hit>0)&&damage(stage)!==null)this.isPristine=false;
  if(this.isPristine&&(sim.flooded||c.overturned))this.isPristine=false;
  if(sim.flooded&&!this.floodSeen)this.unlock('flood');
  this.floodSeen=sim.flooded;
  // A refuel edge must occur in this trip: a restored count/full tank is not proof.
  if(!this.unlocked.has('doctor')&&this.refillsSeen!==null&&sim.refills>this.refillsSeen&&!sim.refueling&&sim.fuel>=54.8&&sim.gas)this.unlock('doctor');
  this.refillsSeen=sim.refills;
  if(!this.unlocked.has('reverse')&&p.s>=72429&&p.s<=72558&&state==='play')this.checkReverse(sim,hadImpact||sim.hit>0,dt);
  else{this.reverseAttempt=null;this.reverseBlocked=false;this.prevBay=null;this.reverseLast=null}
  // Natural burn only (putOut enters finish with remaining tobacco).
  if(!this.unlocked.has('smoke')){
   const pack=stage.smoke;
   if(!parked||walking||this.smokeStart!==null&&Math.abs(sim.travel-this.smokeStart)>.5){this.smokeStart=null;this.smoked=0}
   const phase=pack.phase,old=this.smokePhase;
   if(phase==='pack'&&old!=='pack'&&parked&&!walking&&this.smokeStart===null)this.smokeStart=sim.travel;
   if(phase==='finish'&&old!=='finish'&&this.smokeStart!==null&&parked&&!walking){
    if(pack.remaining<=1e-8){if(++this.smoked>=3)this.unlock('smoke')}
    else{this.smoked=0;this.smokeStart=null}
   }
   if(phase==='drop'){this.smoked=0;this.smokeStart=null}
   this.smokePhase=phase
  }
  if(!this.unlocked.has('ring')&&state==='play'&&p.s>=7536&&p.s<=7830){
   const w=width(p.s),flight=!!c._flight&&c.normalLoads.every(n=>n<1)&&!c.overturned;
   // The free-chassis solver also handles hull contact. Zero tyre load
   // alone is not a jump: require the lowest body point to clear the
   // sampled road/ground plane by 3.5 cm beyond the outer road edge.
   const air=flight&&Number.isFinite(c.contactBase)&&Number.isFinite(c.height)&&c.contactBase-c.height>.035;
   if(!flight&&p.d>=w.c&&p.d<=w.r+.2){this.ringArmed=true;this.ringTime=0}
   if(this.ringArmed&&air&&p.d>w.r+.2){
    this.ringTime+=dt;if(this.ringTime+1e-9>=.30)this.unlock('ring')
   }else this.ringTime=0;
   // A takeoff may have a brief hull/curb contact in the flight solver.
   // It may continue collecting only after real clearance, but a grounded
   // departure disarms until the player actually re-enters the ring road.
   if(!flight&&(p.d>w.r+.2||p.d<w.c))this.ringArmed=false
  }else{this.ringArmed=false;this.ringTime=0}
  this.acc+=dt;
  if(this.acc>=.10){
   // Bounded 10Hz stage checks; dt is simulation time, not wall-clock.
   if(this.prevPos&&(dist(c,this.prevPos)>Math.max(14,Math.abs(sim.travel-this.prevPos.travel)+5)||sim.travel<this.prevPos.travel-.01))this.discontinuity();
   this.prevPos={x:c.x,z:c.z,travel:sim.travel};
  }
  // A camera view can last fewer frames than the 10 Hz checks.
  if(!this.unlocked.has('cinema')){
   if(state!=='play'||!parked||this.cameraStop!==null&&Math.abs(sim.travel-this.cameraStop)>.5){this.cameraStop=null;this.cameraMask=0}
   if(state==='play'&&parked){
    if(this.cameraStop===null)this.cameraStop=sim.travel;
    this.cameraMask|=stage.view.cockpit?(stage.view.passenger?4:2):1;
    if(this.cameraMask===7)this.unlock('cinema')
   }
  }
  if(this.acc<.10){this.present();return}
  const elapsed=this.acc;this.acc=0;
  if(state==='play'&&p.s<9789&&!this.unlocked.has('red'))this.checkSignal(sim,parked);
  if(!this.unlocked.has('babr')&&parked&&state==='play'&&Math.abs(p.s-2510)<65){
   const k=sim.route.meta.landmarks.find(v=>v[0]==='babr');
   const aimed=k&&headingMatches(stage.camera,k[1],sim.route.at(k[5]).y+2.2,k[2]);
   this.babrTime=aimed?this.babrTime+elapsed:0;
   if(this.babrTime>=3)this.unlock('babr')
  }else this.babrTime=0;
  if(!this.unlocked.has('local')&&p.s>=TURN-75&&state==='play')this.checkBranch(sim);
  if(walking){
   const active=walk.mode==='walk',delta=active&&this.walkPrevious!==null?Math.max(0,walk.distance-this.walkPrevious):0;
   const swimming=active&&(walk.swimming||walk.waterMode==='swim'||walk.p.waterMode==='swim'),previous=this.walkSample;
   // The transition sample can span both water and land; conservatively omit
   // a single mixed interval from foot totals. Walking on ice and wading count.
   const onFoot=active&&!swimming&&!previous?.swimming;
   if(active){
    if(swimming||previous?.swimming){
     const origin=previous??c;this.swimX+=walk.p.x-origin.x;this.swimZ+=walk.p.z-origin.z
    }
    this.walkSample={x:walk.p.x,z:walk.p.z,swimming};
   }else{this.walkSample=null;this.swimX=this.swimZ=0}
   this.walkPrevious=walk.distance;
   if(onFoot&&!this.unlocked.has('walk')&&dist(walk.p,c)>=500&&
      Math.hypot(walk.p.x-c.x-this.swimX,walk.p.z-c.z-this.swimZ)>=500)this.unlock('walk');
   if(active&&delta<=elapsed*4.5+.25){
    if(prefs.weather==='snow'&&stage.weather.snow>.1){if(onFoot){this.snowWalk+=delta;if(this.snowWalk>=200)this.unlock('snow')}}
    else if(onFoot)this.snowWalk=0;
    if(this.total&&onFoot){this.totalWalk+=delta;if(this.totalWalk>=100)this.unlock('totalwalk')}
   }
   // The badge says descend: grazing the first tread or going up is not proof.
   // Use actual movement and ground height, not elapsed time or button presses.
   if(!this.stairsSeen&&active&&walk.onSteps){
    const h=walk.p.h,travel=walk.distance;
    if(!this.stairStart||h>this.stairStart.h||travel<this.stairStart.travel)this.stairStart={h,travel};
    else if(this.stairStart.h-h>=.30&&travel-this.stairStart.travel>=.8){this.stairsSeen=true;this.stairStart=null}
   }else this.stairStart=null;
   this.bench(elapsed,walk)
  }else{this.walkPrevious=null;this.walkSample=null;this.swimX=this.swimZ=0;this.benchTime=0}
  if(!this.unlocked.has('ambient')){
   const near=nearWater(sim,walk),still=walking?walk.mode==='walk'&&walk.speed<.04:parked;
   const sound=prefs.soundSetting&&prefs.ambience>.01;
   if(this.radioPrevious===true&&!stereo.running&&near&&still&&sound)this.ambientArmed=true;
   if(!near||!still||!sound||stereo.running)this.ambientArmed=false;
   this.ambientTime=this.ambientArmed?this.ambientTime+elapsed:0;
   if(this.ambientTime>=20)this.unlock('ambient')
  }
  this.radioPrevious=stereo.running;
  if(this.weatherTravel!==null&&(!parked||Math.abs(sim.travel-this.weatherTravel)>.5)){this.weatherStep=0;this.weatherTravel=null}
  if(this.repairTravel!==null&&state==='play'&&sim.travel-this.repairTravel>=50){
   this.unlock('totalrepair');this.repairTravel=null
  }
  this.present()
 }
 // Drive.parking delegates to port-road.inBay(), i.e. the mapped final gravel
 // apron. This tracks a true outside→inside crossing, not a fictional stall.
 checkReverse(sim,hit,dt){
  const inside=sim.parking,c=sim.car,backing=sim.reverse&&c.speed<-.18;
  const parked=Math.abs(c.speed)<.10&&Math.hypot(c.vx,c.vz)<.12;
  const jump=this.reverseLast&&(sim.travel<this.reverseLast.travel-.01||dist(c,this.reverseLast)>Math.max(.7,sim.travel-this.reverseLast.travel+.4));
  const unsafe=hit||jump||sim.automatic||sim.flooded||c.overturned;
  this.reverseLast={x:c.x,z:c.z,travel:sim.travel};
  if(unsafe){this.reverseAttempt=null;this.reverseBlocked=true}
  if(!inside&&parked&&!unsafe){this.reverseBlocked=false;this.reverseAttempt=null}
  if(this.reverseAttempt){
   if(c.speed>.15||!inside&&this.reverseAttempt.entered){this.reverseAttempt=null;this.reverseBlocked=true}
   else if(inside&&this.prevBay===false){
    if(backing)this.reverseAttempt.entered=true;
    else{this.reverseAttempt=null;this.reverseBlocked=true}
   }
   if(this.reverseAttempt){
    this.reverseAttempt.still=parked?this.reverseAttempt.still+dt:0;
    if(this.reverseAttempt.still>=.3){
     if(inside&&this.reverseAttempt.entered&&sim.travel-this.reverseAttempt.start>=3)this.unlock('reverse');
     this.reverseAttempt=null;this.reverseBlocked=inside
    }
   }
  }
  if(!inside&&!unsafe&&!this.reverseBlocked&&!this.reverseAttempt&&backing)this.reverseAttempt={start:sim.travel,entered:false,still:0};
  this.prevBay=inside
 }
 checkSignal(sim,parked){
  const p=sim.p,c=sim.car,w=width(p.s),forward=Math.cos(c.heading-p.h)>.8;
  if(!forward||p.d<w.c||p.d>w.r){this.redWait=-1;this.redCount=0;this.redIndex=-2;return}
  const signals=sim.route.signals;
  // The actual front bumper and exported per-junction offset.
  const i=signals.findIndex(s=>s-p.s-stopOffset(s)-2.36>=-.55);
  const gap=i<0?Infinity:signals[i]-p.s-stopOffset(signals[i])-2.36;
  if(this.redWait>=0){
   if(i!==this.redWait||!parked||gap>12){this.redWait=-1;this.redCount=0;this.redIndex=-2}
   else if(signalState(signals[i],sim.time)==='green'){
    this.redCount=this.redIndex===i-1?this.redCount+1:1;
    this.redIndex=i;this.redWait=-1;
    if(this.redCount>=3)this.unlock('red')
   }
  }
  if(i>=0&&i!==this.redIndex&&gap<=12&&parked&&signalState(signals[i],sim.time)==='red')this.redWait=i
 }
 checkBranch(sim){
  const p=sim.p,q=sim.progress;
  if(q<TURN&&q>=TURN-75&&p.d>=width(p.s).l&&p.d<=width(p.s).r&&!this.branch)
   this.branch={next:TURN,travel:sim.travel};
  if(!this.branch)return;
  const h=uphill(sim.route,p);
  if(q>=TURN+8){
   if(!h||dist(villagePoint(sim.route,...h),sim.car)>5.2){this.branch=null;return}
  }
  if(q>=this.branch.next){
   if(q>this.branch.next+16||sim.travel-this.branch.travel<q-TURN-20){this.branch=null;return}
   this.branch.next=Math.min(FINISH-4,this.branch.next+25);
  }
  if(this.branch.next>=FINISH-4&&sim.parking&&q>=GRAVEL&&q>=FINISH-7)this.unlock('local')
 }
}
