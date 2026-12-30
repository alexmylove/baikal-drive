import {clamp,width,upcomingTurn,FINISH} from './route.js';
import {TURN} from './port-road.js';
import {km,dist} from './maps.js';

const $=q=>document.querySelector(q);
export class Guide { reset(){} update(){} play(){} stop(){} pause(){} resume(){} connect(){} announce(){} }
const show=(el,t)=>{if(el.textContent!==t)el.textContent=t};
export class Hud{
 constructor(maps,guide){
  this.maps=maps;this.guide=guide;
  for(const name of ['distance','next','marker','speed','tach','gear','liters','odo','action','note'])this[name]=$('#'+name);
  this.meters=this.distance.querySelector('span');this.title=this.next.querySelector('b');
  this.nextDistance=this.next.querySelector('small');this.arrow=this.next.querySelector('use');
  this.titlePOI=this.marker.querySelector('span');
  this.until=-1;this.cooldown=0;this.last=-1;this.pilot=$('#pilot');this.irkPilot=$('#irkPilot');this.currentNote='';
 }
 reset(sim){
  this.last=-1;this.until=-1;this.note.hidden=true;this.cooldown=0;
  this.start=sim.time;this.guide.reset(sim.p.s)
 }
 notify(msg,sim,duration=2.3){
  if(!msg)return;
  this.until=sim.time+duration;this.note.textContent=msg;this.note.hidden=false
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
  for(const name of ['.destination','#tools','#note','#shortcuts']){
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
  $('#stepOutside').hidden=!sim.canExit;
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
  else if(s>11489&&s<43389&&!sim.automatic&&v<.3)action='Перейти к Тальцам';
  this.action.hidden=!action;
  if(action)show(this.action,(document.body.classList.contains('touch')||sim.refueling?'':'E · ')+action);
  const text=stage.smoke.phase==='idle'?(stage.smoke.count?'Закурить':'Пачка пуста'):'Затяжка';
  show($('#keySmoke span'),text);
  if(t>this.until||sim.car.overturned){
   let message='';
   if(sim.car.overturned)message='Машина перевернулась';
   else if(sim.totaled)message=sim.damageState.bodyDamage>=1?'Тотал · Сильно смят кузов':'Тотал · Потеряно несколько колёс';
   else if(stage.dive?.nearTyre)message='На дне Байкала находят старые шины. Не оставляй мусор на берегу.';
   else if(!sim.completed&&s>TURN+7&&sim.p.d> -12)message='Вернись к повороту у колеса';
   else if(sim.flooded)message='Мотор заглох в воде';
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
