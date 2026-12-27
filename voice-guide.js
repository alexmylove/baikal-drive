import {stories,moreLines} from './voice-lines.js';
import {seconds} from './voice-duration.js';

// Public script numbers are stable. Text here follows the recorded wording,
// including the shorter directions Alex actually said on the second take.
const wording={
 4:'А вот и Спасская церковь. На её наружных стенах сохранились росписи.',
 7:'Слева вдоль Ленина тянется фасад Иркутского государственного университета.',
 11:'Впереди сто тридцатый квартал. У входа стоит Бабр с соболем в зубах, как на гербе Иркутска.',
 14:'Выходим на улицу Двадцать Пятого Октября. Прямо за перекрёстком начнётся Советская.',
 19:'Справа поворот к музею «Тальцы». Здесь собирали деревянные дома и церкви Прибайкалья.',
 24:'Ну что, поехали на Байкал? Стартуем с Нижней Набережной.',
 31:'Вот он. Дальше по Байкальской.',
 33:'Сбавь скорость. Справа у воды будет парковка.',
 40:'Справа дорога уходит на плотину Иркутской гидроэлектростанции.',
 42:'Посмотри направо. В воде у истока Ангары виден Шаман-камень.',
 46:'Всё, приехали. Глуши мотор. Пойдём к воде.'
};
export const narration=[...stories,...moreLines].map((row,i)=>({
 id:i+1,text:wording[i+1]||row[1],duration:seconds[i+1],
 url:new URL('assets/voice/'+String(i+1).padStart(2,'0')+'.mp3',import.meta.url).href
}));
// [clip, earliest station, latest useful start]. Leave space for instructions
// on short city blocks. The clock stops at red lights but speech continues.
export const cues=[
 [1,2,68],[2,143,199],[3,225,323],[4,352,442],[25,494,595],
 [5,779,884],[6,1098,1190],[7,1338,1420],[8,1479,1583],
 [9,1974,2062],[10,2144,2242],[26,2258,2419],[11,2353,2474],
 [12,2505,2591],[13,2699,2810],[27,2825,2932],[14,2960,3048],[28,3079,3133],
 [15,3230,3385],[16,3620,3707],[29,3742,3807],[17,3827,3941],
 [35,7050,7222],[30,7356,7510],[39,7482,7603],[40,7564,7641],[31,7745,7818],
 [32,10542,10735],[18,10829,11051],[19,48102,48407],[36,53760,54036],
 [41,54980,55641],[37,63320,63612],[20,64799,65093],[21,66533,66771],
 [22,66953,67180],[42,67159,67354],[43,67418,67523],[44,67691,67786],
 [45,70567,70670],[23,71340,71480],[33,71516,71595]
].map(([id,a,b])=>({id,a,b}));

export class Guide{
 constructor(){
  this.box=document.getElementById('subtitle');
  this.enabled=true;this.sound=true;this.gain=.92;
  this.el=new Audio();this.el.preload='auto';
  this.el.onended=()=>{this.playing=false};
  this.el.onerror=()=>{this.playing=false};
  this.reset(0)
 }
 reset(s){
  this.stop();this.seen=new Set(cues.filter(v=>v.b<s).map(c=>c.id));
  this.start=s;this.end=-1;this.previous=s;this.queue=[];this.started=false;
  this.id=0;this.pausedForMenu=false
 }
 volume(v){
  this.gain=Math.min(1,Math.max(0,v));
  if(this.bus)this.bus.gain.setTargetAtTime(this.gain,this.ctx.currentTime,.025);
  else this.el.volume=this.gain;
 }
 connect(ctx){
  if(!ctx||this.bus)return;
  try{
   this.ctx=ctx;this.bus=ctx.createGain();this.bus.gain.value=this.gain;
   this.input=ctx.createMediaElementSource(this.el);
   this.input.connect(this.bus);this.bus.connect(ctx.destination);this.el.volume=1
  }catch{this.bus=null;this.el.volume=this.gain}
 }
 stop(){
  this.el.pause();this.playing=false;this.pausedForMenu=false;this.box.hidden=true;
  this.id=0;this.end=-1
 }
 pause(){
  this.pausedForMenu||=this.playing;this.el.pause();this.playing=false;this.box.hidden=true
 }
 resume(){
  if(!this.pausedForMenu)return;
  this.pausedForMenu=false;
  if(this.enabled&&this.sound&&this.id&&this.gain>0){
   this.playing=true;this.el.play().catch(()=>{this.playing=false})
  }
 }
 play(id,sim){
  if(!this.enabled)return false;
  const item=narration[id-1];
  if(!item)return false;
  this.stop();this.id=id;this.seen.add(id);
  this.end=sim.time+item.duration;
  this.box.textContent=item.text;this.box.hidden=false;
  if(!this.sound||this.gain<=0)return true;
  this.el.src=item.url;this.playing=true;
  this.el.play().catch(e=>{if(this.id===id&&e.name!=='AbortError')this.playing=false});
  return true
 }
 announce(id,sim){
  if(!this.enabled)return;
  if(!this.playing&&sim.time>this.end+.2)this.play(id,sim);
  else if(!this.queue.includes(id))this.queue.push(id)
 }
 update(sim){
  if(!this.enabled){if(this.id)this.stop();return}
  const time=sim.time,s=sim.p.s,v=sim.car.speed;
  if(this.playing&&time>this.end+1.9)this.stop();
  this.box.hidden=!this.id||!this.playing&&time>this.end+.12;
  if(this.playing||time<this.end+.36)return;
  if(!this.started){
   this.started=true;
   if(sim.fuel<sim.requiredFuel&&s<71400)return this.play(34,sim);
   if(s<8&&sim.travel<5)return this.play(24,sim)
  }
  if(this.queue.length)return this.play(this.queue.shift(),sim);
  if(sim.arrived||v<.25)return;
  for(const item of cues){
   if(s<item.a)break;
   if(this.seen.has(item.id)||s>item.b)continue;
   this.play(item.id,sim);return
  }
 }
}
