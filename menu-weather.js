import {MenuWeatherAudio} from './menu-weather-audio.js';

const clamp=x=>Math.min(1,Math.max(0,x));
const lerp=(a,b,k)=>a+(b-a)*k;
const blend=(a,b,t)=>a.map((x,i)=>lerp(x,b[i],t));
const rgb=c=>'rgb('+c.map(Math.round).join(' ')+')';
const clear=[[35,72,114],[72,134,176],[178,217,225]];
const frost=[[37,68,109],[98,150,185],[217,229,234]];
const dawn=[[35,55,98],[153,121,158],[255,181,144]];
const dusk=[[37,48,90],[144,98,132],[255,141,83]];
const night=[[5,11,30],[17,32,63],[49,75,108]];
const wet=[[39,57,79],[86,109,133],[166,186,195]];
const tempest=[[14,25,48],[38,54,81],[103,125,144]];
const flurry=[[53,73,100],[113,138,165],[182,198,208]];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const weak=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4||navigator.connection?.saveData;
const id=name=>document.getElementById(name);

export function menuWeather(prefs,audio){
 const art=id('menuArt'),vista=art.querySelector('.vista');
 const sound=new MenuWeatherAudio({audio});
 const add=(parent,name)=>{
  const el=document.createElement('i');el.className='wx-'+name;parent.append(el);return el;
 };
 const dome=add(vista,'dome');
 const stars=add(dome,'stars'),sun=add(dome,'orb'),clouds=add(dome,'clouds'),bolt=add(dome,'bolt');
 const land=add(dome,'land'),water=add(dome,'water'),gleam=add(water,'gleam');
 const fall=add(art,'fall'),far=add(fall,'far'),near=add(fall,'near');
 const lamp=add(art.querySelector('.sedan'),'lamp');
 const live=()=>document.body.dataset.state==='home'&&!document.hidden&&!document.body.hasAttribute('data-opening')&&!id('achievements')?.open;
 // A matched entry deliberately keeps the home artwork moving while it loads.
 // Sound belongs to the interactive menu only, never to the entry/cut.
 const audible=()=>live()&&!document.body.hasAttribute('data-entry');
 let lastState='',active=false,still=true,kind='',sky,winter,prev=-1,start=0,strikeAt=Infinity,flash;
 function syncSound(){
  const on=live(),args=[prefs.weather||'sun',prefs.snow,clamp(prefs.ambience),!prefs.soundSetting,audible()];
  const key=args.join('/');
  if(key!==lastState){
   lastState=key;sound.update(...args);
   if(active&&!on)sound.stop();
  }
  if(active!==on){active=on;resetMotion()}
 }
 function gesture(e){
  if(e.isTrusted&&audible()&&!e.repeat){
   syncSound();
   if(prefs.soundSetting)sound.unlock(e);
  }
 }
 function resetMotion(){
  still=!!(weak||reduced.matches||id('quality').querySelector('input:checked')?.value==='low');
  prev=-1;start=performance.now();
  strikeAt=active&&!still&&kind==='storm'?start+4600+Math.random()*2400:Infinity;
  flash?.cancel();flash=null;
  far.style.transform=near.style.transform='';
 }
 function relight(){
  if(!sky||!vista.clientWidth)return;
  // Same centered cover as R104's 1672×941 mask. The lake starts at row 585.
  const w=vista.clientWidth,h=vista.clientHeight,scale=Math.max(w/1672,h/941);
  const {hour,up,down,elevation,night:n,sunset:s}=sky;
  const day=hour>=up&&hour<=down;
  const moon=!day&&n>.5;
  const t=moon?((hour-down+24)%24)/(24-down+up):clamp((hour-up)/(down-up));
  const elevationArc=moon?Math.sin(Math.PI*t):Math.max(0,elevation);
  const x=w*lerp(w<850?.616:.573,.868,t);
  const y=h*.5+scale*23-elevationArc*(h*(w<h?.235:.096));
  const r=Math.min(scale*15.25,h*.025);
  const dim=kind==='storm'?.64:kind==='rain'?.82:kind==='snow'?.91:1;
  const clearSky=kind==='sun';
  const base=clearSky?(winter?frost:clear):kind==='storm'?tempest:kind==='rain'?wet:flurry;
  const twilight=hour<12?dawn:dusk;
  const warm=s*(clearSky?1:.18);
  const colour=base.map((c,i)=>rgb(blend(blend(c,twilight[i],warm),night[i],n*(clearSky?1:.87))));
  const accent=moon?'#b9dafa':rgb(blend([234,246,255],hour<12?[255,192,145]:[255,164,92],s));
  dome.style.background='linear-gradient('+colour[0]+','+colour[1]+' 35%,'+colour[2]+' 57%, '+colour[1]+')';
  Object.assign(sun.style,{left:x+'px',top:y+'px',width:(r*2)+'px',height:(r*2)+'px',color:accent,
   opacity:clearSky?String(moon?clamp(2*n-1):clamp(1-2*n)):'0'});
  sun.classList.toggle('moon',moon);
  stars.style.opacity=clearSky?n:0;
  clouds.style.opacity=clearSky?.06*(1-n):kind==='storm'?.94:.53;
  clouds.style.filter='brightness('+(1-.57*n)+')';
  // Grade reflected skylight separately from direct light on the car.
  const atmosphere=' grayscale('+(.85*n)+') sepia('+(.56*n+.47*warm)+') hue-rotate('+(166*n-25*warm)+'deg) saturate('+(1+.7*n+.44*warm)+')';
  land.style.filter='brightness('+((1-.58*n-.17*warm)*dim)+') grayscale('+(.92*n+.34*warm)+') sepia('+(.68*n+.32*warm)+') hue-rotate('+(165*n-26*warm)+'deg) saturate('+(1+.91*n+.42*warm)+')';
  land.style.setProperty('--wx-rose',warm.toFixed(3));
  art.style.setProperty('--wx-tint','brightness('+((1-.54*n-.09*warm)*dim)+')'+atmosphere);
  art.style.setProperty('--wx-auto','brightness('+((1-.43*n-.08*warm)*Math.sqrt(dim))+')'+atmosphere);
  art.style.setProperty('--wx-haze',(1-.63*n)*(clearSky?.7:.46));
  lamp.style.opacity=Math.max(n,s*.7,kind==='storm'?.86:0);
  Object.assign(gleam.style,{left:x+'px',top:(h*.5+114.5*scale)+'px',width:230*scale+'px',height:180*scale+'px',
   backgroundColor:accent,opacity:clearSky?(winter?.19:.45)*(+sun.style.opacity)*(1+s*.84-n*.61):0});
 }
 function set(p){
  const next=prefs.weather||'sun';
  const changed=kind!==next||winter!==prefs.snow;
  if(changed){
   kind=next;winter=prefs.snow;
   art.dataset.wx=kind;art.dataset.winter=String(winter);
   resetMotion();
  }
  const dirty=!sky||p.hour!==sky.hour||p.up!==sky.up||changed;
  sky=p;
  if(dirty)relight();
  syncSound();
 }
 function strike(now){
  strikeAt=now+19500+Math.random()*18500;
  bolt.style.left=(62+Math.random()*28)+'%';
  bolt.style.transform='translateX(-50%) scaleX('+(Math.random()<.5?-1:1)+')';
  // One local, monotonic afterglow. Never lighten the viewport or the UI.
  flash=bolt.animate([{opacity:0},{opacity:.83,offset:.21},{opacity:.31,offset:.55},{opacity:0}],{duration:760,easing:'linear'});
  const strength=.56+.28*Math.random();
  if(audible())sound.flash(strength);
  window.dispatchEvent(new CustomEvent('baikal:menu-flash',{detail:{strength}}));
 }
 function update(){
  if(!active||still||kind==='sun')return;
  const now=performance.now(),frame=Math.floor((now-start)*.024);
  if(prev===frame)return;
  prev=frame;
  const snow=kind==='snow',speed=snow?3:kind==='rain'?21:28;
  // Two repeated textures. Transforms wrap at their exact CSS periods.
  const drift=snow?9*Math.sin(frame*.042):0;
  const move=(el,d,period)=>el.style.transform='translate3d('+Math.round(-((d*.25)%period)+drift)+'px,'+Math.round(d%period)+'px,0)';
  move(far,frame*speed*.57,364);
  move(near,frame*speed,536);
  if(now>=strikeAt&&live())strike(now);
 }
 new ResizeObserver(relight).observe(vista);
 const watch=new MutationObserver(syncSound);
 watch.observe(document.body,{attributes:true,attributeFilter:['data-state','data-opening','data-entry']});
 watch.observe(id('sound'),{attributes:true,attributeFilter:['aria-pressed']});
 watch.observe(id('achievements'),{attributes:true,attributeFilter:['open']});
 document.addEventListener('visibilitychange',syncSound);
 document.addEventListener('input',syncSound);
 document.addEventListener('change',syncSound);
 for(const key of ['click','keydown','pointerup'])document.addEventListener(key,gesture);
 reduced.addEventListener?.('change',resetMotion);
 id('quality').addEventListener('change',resetMotion);
 window.addEventListener('pagehide',()=>{active=false;lastState='';resetMotion();sound.stop()});
 window.addEventListener('pageshow',syncSound);
 return {set,update};
}
