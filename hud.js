import {clamp,width,upcomingTurn,FINISH} from './route.js';
import {TURN} from './port-road.js';
import {km,dist} from './maps.js';

const $=q=>document.querySelector(q);
export class Guide { reset(){} update(){} play(){} stop(){} pause(){} resume(){} connect(){} announce(){} }
const show=(el,t)=>{if(el.textContent!==t)el.textContent=t};
export class Hud{
 constructor(maps,guide){
  this.maps=maps;this.guide=guide;
  this.mobileExit=document.documentElement.hasAttribute('data-mobile')?$('#stepOutside span'):null;
  for(const name of ['distance','next','marker','speed','tach','gear','liters','odo','action','routeAction','note'])this[name]=$('#'+name);
  this.meters=this.distance.querySelector('span');this.title=this.next.querySelector('b');
  this.nextDistance=this.next.querySelector('small');this.arrow=this.next.querySelector('use');
  this.titlePOI=this.marker.querySelector('span');
  this.until=-1;this.cooldown=0;this.last=-1;this.pilot=$('#pilot');this.irkPilot=$('#irkPilot');this.currentNote='';
  this.recoveryHints=$('#recoveryHints');
  this.returnHint=$('#hintReturn');this.repairHint=$('#hintRepair');this.engineHint=$('#hintEngine');
  this.returnUntil=-1;this.engineHintKey=this.engineHint.querySelector('kbd');this.engineHintText=this.engineHint.querySelector('span');this.engineHintTarget='#carEngine';
  for(const [button,target] of [[this.returnHint,'#roadReturn'],[this.repairHint,'#autoRepair'],[this.engineHint,null]]){
   button.addEventListener('click',()=>{if(this.hintSim)this.recovery(this.hintSim);if(!$('#hud').hidden&&!button.hidden&&!this.recoveryHints.hidden){button.blur();$(target||this.engineHintTarget).click()}})
  }
 }
 reset(sim){
  this.last=-1;this.until=-1;this.note.hidden=true;this.cooldown=0;this.wasFlooded=false;
  this.returnUntil=-1;this.recoveryHints.hidden=true;this.hintSim=null;
  this.start=sim.time;this.guide.reset(sim.p.s)
 }
 notify(msg,sim,duration=2.3){
  if(!msg)return;
  // A hard collision already asks for R in the normal game loop. Put
  // that affordance in the center rather than repeating it in the toast.
  if(msg==='R · Вернуть на дорогу'){this.returnUntil=sim.time+duration;return}
  if(msg==='Машина отремонтирована')this.returnUntil=-1;
  this.until=sim.time+duration;this.note.textContent=msg;this.note.hidden=false
 }
 recovery(sim){
  this.hintSim=sim;
  const c=sim.car,v=Math.abs(c.speed),d=sim.damageState;
  const stopped=v<=.45&&!c._flight;
  const valid=!sim.arrived&&!sim.refueling;
  const offroad=stopped&&c.tyres?.length===4&&c.tyres.every(w=>w.offroad);
  if(!valid)this.returnUntil=-1;
  const stranded=sim.flooded||c.overturned;
  const returning=valid&&(stranded||offroad||(!c._flight&&v<4&&sim.time<this.returnUntil));
  const repairing=valid&&d.severity>0&&(sim.totaled||d.wheelMask||stranded||stopped);
  const starting=valid&&!stranded&&stopped&&!sim.engine;
  const hide=(el,x)=>{if(el.hidden!==!!x)el.hidden=!!x};
  hide(this.returnHint,!returning);hide(this.repairHint,!repairing);hide(this.engineHint,!starting);
  const dryTank=!(sim.fuel>0);
  this.engineHintTarget=dryTank?'#action':'#carEngine';
  const label=dryTank?'Вернуться на АЗС':'Завести двигатель';
  show(this.engineHintText,label);
  if(this.engineHint.getAttribute('aria-label')!==label)this.engineHint.setAttribute('aria-label',label);
  // E is contextual at a fuel pump or the finish: the explicit start button
  // still goes through the dedicated engine-only command in those states.
  hide(this.engineHintKey,!dryTank&&(sim.gas&&sim.fuel<54.9||sim.stoppedAtLake&&!sim.completed));
  hide(this.recoveryHints,!(returning||repairing||starting));
 }
 pin(stage,s){
  let nearest=null,best=Infinity;
  for(const target of stage.world.poi.values()){
   const delta=target.s-s;
   if(!target.g.visible||delta< -28||delta>239)continue;
   const projected=target.target.clone().project(stage.camera);
   if(projected.z<=0||projected.z>=1||Math.abs(projected.x)>1.05||projected.y<-.27||projected.y>1.17)continue;
   const rank=Math.abs(delta);
   if(rank<best){best=rank;nearest={target,projected}}
  }
  this.marker.hidden=!nearest;
  if(!nearest)return;
  const {target,projected}=nearest;
  show(this.titlePOI,target.label);
  const width=this.marker.offsetWidth,ht=this.marker.offsetHeight,limit=Math.min(width*.5+14,innerWidth*.5);
  const x=clamp(.5*(1+projected.x)*innerWidth,limit,innerWidth-limit);
  let y=clamp(.5*(1-projected.y)*innerHeight,ht+15,innerHeight*.63);
  for(const name of ['.destination','#tools','#note','#keyCard','#jump']){
   const panel=document.querySelector(name);
   if(panel.hidden)continue;
   const a=panel.getBoundingClientRect();
   if(x+width/2>a.left-7&&x-width/2<a.right+7&&y-ht<a.bottom+8)y=a.bottom+ht+8
  }
  if(y>innerHeight*.52||!document.querySelector('#dash').hidden){this.marker.hidden=true;return}
  this.marker.style.left=Math.round(x)+'px';this.marker.style.top=Math.round(y)+'px'
 }
 draw(sim,stage){
  const c=sim.car,s=sim.p.s,t=sim.time;
  this.recovery(sim);
  this.pin(stage,s);
  if(this.last>=0&&t-this.last<.046)return;
  this.last=t;
  const v=Math.abs(c.speed);
  this.guide.update(sim);
  if(!stage.view.cockpit)this.maps.radar(sim,stage);
  show(this.speed,String(Math.round(v*3.6)));
  show(this.gear,sim.engine?(c.gear<0?'R':'D'+c.gear):'P');
  this.tach.style.transform='scaleX('+clamp(sim.engine?c.rpm/6450:0,0,1)+')';
  this.tach.style.background=c.rpm>5800?'#ff7955':'';
  show(this.liters,sim.fuel.toFixed(1).replace('.',',')+' л');
  this.liters.classList.toggle('low',sim.fuel<sim.requiredFuel);
  show(this.odo,km(sim.travel));
  const port=sim.atPort;
  const m=sim.progress;
  show(this.meters,sim.completed?'Свободная поездка':dist(FINISH-m));
  const exit=$('#stepOutside'),allowed=sim.canExit,fast=!allowed&&sim.exitSpeed>=5;
  const title=allowed?'Выйти из машины':fast?'Сбавь скорость до менее 5 км/ч':'Нужна безопасная остановка';
  if(exit.hidden)exit.hidden=false;
  if(exit.disabled===allowed)exit.disabled=!allowed;
  if(exit.title!==title)exit.title=title;
  if(this.mobileExit)show(this.mobileExit,allowed?title:fast?'Выйти · ниже 5 км/ч':'Выйти · нужна безопасная остановка');
  const next=!sim.completed&&upcomingTurn(m);
  const delta=next?next[0]-m:Infinity;
  this.next.hidden=delta>(s>10745?630:244)||!next;
  if(!this.next.hidden){
   show(this.title,next[2]);show(this.nextDistance,delta<12?'Сейчас':dist(delta));
   this.arrow.setAttribute('href','#i-'+next[1])
  }
  let action='';
  if(sim.car.overturned)action='Вернуться на дорогу';
  else if(sim.flooded)action='Вытянуть на дорогу';
  else if(sim.refueling)action='Заправляем · '+Math.ceil(sim.refueling)+' с';
  else if(sim.gas&&v<.5&&sim.fuel<54.9)action='Заправить до полного';
  else if(sim.stoppedAtLake&&!sim.completed)action='Завершить поездку';
  else if(sim.engine&&(sim.canExit&&port||(sim.totaled||sim.damageState.wheelMask)&&v<.35))action='Заглушить мотор';
  else if(!sim.engine)action=sim.fuel>0?'Завести мотор':'Вернуться на АЗС';
  // Route-level actions stay separate, while the unique left control
  // handles contextual refuelling. Engine/recovery have their own buttons.
  const routeAction=action==='Завершить поездку';
  const carAction=action==='Заправить до полного'||action.startsWith('Заправляем')||action==='Вернуться на АЗС';
  this.action.hidden=!carAction;this.routeAction.hidden=!routeAction;
  if(carAction)show(this.action,action);if(routeAction)show(this.routeAction,(document.body.classList.contains('touch')?'':'E · ')+action);
  const read=(id,text,pressed,disabled)=>{
   const el=$('#'+id);show(el.querySelector('span'),text);
   if(pressed!==undefined&&el.getAttribute('aria-pressed')!==String(pressed))el.setAttribute('aria-pressed',String(pressed));
   if(disabled!==undefined&&el.disabled!==!!disabled)el.disabled=!!disabled
  };
  read('carEngine',sim.engine?'Заглушить мотор':'Завести мотор',sim.engine,sim.refueling||sim.flooded||sim.car.overturned||!sim.fuel||sim.engine&&v>.3);
  const mode=stage.jet.wiperMode||'auto';
  read('carWipers','Дворники · '+({auto:'авто',low:'медленно',high:'быстро',off:'выкл.'})[mode],mode!=='off');
  const camera=!!stage.view.cockpit;read('camera',camera?'Вид снаружи':'Вид из салона',camera);
  read('carSeat',stage.view.passenger?'На место водителя':'На место пассажира',!!stage.view.passenger);
  read('carWindows','Все стёкла',stage.jet.state.windowTargets.every(Boolean));
  // A fresh water stall supersedes an unrelated driving tip, once.
  // Later explicit notices (e.g. failed recovery) may use their normal duration.
  if(sim.flooded&&!this.wasFlooded)this.until=-1;
  this.wasFlooded=!!sim.flooded;
  if(t>this.until||sim.car.overturned){
   let message='';
   if(sim.car.overturned)message='Машина перевернулась';
   else if(sim.totaled)message=sim.damageState.bodyDamage>=1?'Тотал · Сильно смят кузов':'Тотал · Потеряно несколько колёс';
   else if(sim.flooded)message=stage.dive?.nearTyre?'Мотор заглох в воде · На дне Байкала старые шины. Не оставляй мусор на берегу.':'Мотор заглох в воде';
   else if(stage.dive?.nearTyre)message='На дне Байкала находят старые шины. Не оставляй мусор на берегу.';
   else if(!sim.completed&&s>TURN+7&&sim.p.d> -12)message='Вернись к повороту у колеса';
   else if(sim.automatic)message=sim.irkutsk?'Иркутский автопилот':'Автопилот';
   else if(!sim.completed&&m>FINISH-95)message='Остановись на метке у замка';
   else if(!sim.completed&&m>TURN+52)message='Улица Горького · к «Хранителю Байкала»';
   else if(!sim.completed&&m>TURN-160)message='У колеса поверни налево';
   else{
    const a=sim.nearestFuel;
    const turn=a.side>0?'справа':'слева';
    if(sim.gas&&sim.fuel<54.9)message=v>.5?'Остановись у колонки':'';
    else if(s>a.entry-235&&s<Math.max(a.entry,a.exit)+35){
     if(sim.p.d*a.side>6)message=sim.fuel<54.9?'По стрелкам к колонке':(a.side>0?'Выезд налево':'К выезду на тракт');
     else if(s<a.entry+5)message='АЗС '+turn+' · '+a.name+' · '+dist(Math.max(0,a.entry-s));
    }
   }
   this.note.hidden=!message;show(this.note,message)
  }
  this.pilot.setAttribute('aria-pressed',String(sim.automatic&&!sim.irkutsk));
  const pressed=String(sim.irkutsk);
  if(this.irkPilot.getAttribute('aria-pressed')!==pressed)this.irkPilot.setAttribute('aria-pressed',pressed)
 }
}
