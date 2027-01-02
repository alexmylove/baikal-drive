import {departureSky} from './departure-sky.js';
import {menuWeather} from './menu-weather.js';
import {localMinute,clockText,timeOfDay,speeds} from './trip-clock.js';
const $=id=>document.getElementById(id);
const weather={sun:'Ясно',rain:'Дождь',storm:'Гроза',snow:'Снег'};
const num=t=>Math.max(0,Math.min(1439,Math.floor(t)));
export function departure(prefs,save,change,mixer,sim,onPower){
 const preview=departureSky($('home')), climate=menuWeather(prefs,mixer.audio);
 // Fresh trips start in daylight, even when local time is night. The
 // existing device-time button remains a separate explicit choice.
 let manual=12*60,last=-1;
 const time=()=>manual??localMinute();
 const active=(node,v)=>node.setAttribute('aria-pressed',String(!!v));
 const setSport=value=>{
  prefs.sport=!!value;
  active($('standardDrive'),!prefs.sport);active($('sportDrive'),prefs.sport);
  $('powerText').textContent=value?'Stage 3 · 265 л.с.':'1.4 TSI · 125 л.с.';
  $('driveMode').value=value?'sport':'standard';
  if(['menu','play'].includes(document.body.dataset.state))sim()?.setSport(value);
  onPower();save()
 };
 const showTime=()=>{
  const minute=num(time()),p=timeOfDay(minute,prefs.snow);
  preview.set(p,prefs.weather);climate.set(p);
  $('departureTime').value=minute;
  $('chosenTime').textContent=clockText(minute);
  $('phaseName').textContent=p.period;
  $('departureTime').setAttribute('aria-valuetext',p.period+' '+clockText(minute));
  $('departureTime').style.setProperty('--up',p.up/24*100+'%');
  $('departureTime').style.setProperty('--down',p.down/24*100+'%');
  active($('useDevice'),manual===null);last=minute
 };
 const rate=value=>{
  const v=+value;prefs.timeRate=speeds.includes(v)?v:1;
  for(const name of ['clockRate','gameRate'])$(name).value=String(prefs.timeRate);
  if(document.body.dataset.state==='menu'&&sim())sim().clock.speed=prefs.timeRate;
  save()
 };
 $('departureTime').oninput=e=>{manual=+e.target.value;showTime()};
 $('useDevice').onclick=()=>{manual=null;showTime()};
 for(const id of ['clockRate','gameRate'])$(id).onchange=e=>{rate(e.target.value);e.target.blur()};
 for(const [id,value] of [['sportDrive',true],['standardDrive',false]])$(id).onclick=()=>setSport(value);
 $('driveMode').onchange=e=>{setSport(e.target.value==='sport');e.target.blur()};
 $('gameHour').oninput=e=>{
  const t=+e.target.value;$('gameHourText').textContent=clockText(t);
  if(document.body.dataset.state==='menu'&&sim())sim().clock.seek(t);
  else{manual=t;showTime()}
 };
 function sync(){
  showTime();
  const kind=prefs.weather||'sun';
  for(const node of document.querySelectorAll('[data-forecast]')){
   const v=node.dataset.forecast;
   node.hidden=v==='snow'?!prefs.snow:v!=='sun'&&prefs.snow;
   active(node,kind===v);
   node.title=weather[v];node.setAttribute('aria-label',weather[v])
  }
  $('powerText').textContent=prefs.sport?'Stage 3 · 265 л.с.':'1.4 TSI · 125 л.с.';
  $('driveMode').value=prefs.sport?'sport':'standard';
  active($('standardDrive'),!prefs.sport);active($('sportDrive'),prefs.sport);
  $('clockRate').value=String(prefs.timeRate||1);
  const inGame=sim()&&document.body.dataset.state==='menu';
  const t=inGame?sim().clock.target:time();
  $('gameRate').value=String(inGame?sim().clock.speed:prefs.timeRate||1);
  $('gameHour').value=num(t);$('gameHourText').textContent=clockText(t);
  if(inGame)$('driveMode').value=sim().sport?'sport':'standard'
 }
 for(const button of document.querySelectorAll('[data-forecast]')){
  button.onclick=()=>change(button.dataset.forecast,prefs.snow)
 }
 for(const [id,key] of [['startMusic','volume'],['startWorld','ambience']]){
  $(id).oninput=e=>{prefs[key]=+e.target.value/100;mixer.sync();save()}
 }
 return {time,sync,refreshDeviceTime(){
  if(manual!==null||last===num(localMinute()))return;
  showTime();
  $('gameHour').value=last;$('gameHourText').textContent=clockText(last)
 },update(){
  if(manual===null&&last!==num(localMinute()))showTime();
  preview.update();climate.update()
 }}
}
