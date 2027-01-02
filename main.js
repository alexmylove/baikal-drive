
import {build} from './config.js';
import {bindFilm,installAuthorLinks} from './finale-ui.js';
import {ApproachFilm} from './approach-film.js';
import {installBugContext} from './bug-context.js';
import {Achievements} from './achievements.js';
import {phoneView} from './mobile-view.js';
import {mobileControls} from './mobile-controls.js';
const mobile=document.documentElement.hasAttribute('data-mobile');
import {activity} from './activity.js';
import {timeOfDay} from './trip-clock.js';
import {departure} from './departure.js';
import {beginEntry,entryError} from './menu-entry.js?v=r275-integrated';
let entry,preparing,uncommitted=false;
function returnFromEntry(error){
 if(!entry)return;
 entry.close();entry=null;keys.clear();
 returnTo='home';setMode('home');
 if(error){console.error(error);entryError(error)}
}
import {WHEEL_BAY,GRAVEL} from './port-road.js';
import {Route,CHAPTERS,clamp,FUEL,FINISH,width,zone,LENGTH,gasAccess} from './route.js';
import {estimateFuel} from './fuel-stops.js';
import {Drive,STEP} from './driving.js';
import {Stereo} from './stereo.js';
import {DriveAudio} from './audio.js';
import {SoundMenu} from './sound-menu.js';
import {Controls} from './controls.js';
import {Guide,Hud} from './hud.js';
import {Maps,loadHydro,km} from './maps.js';
import {RouteJourney} from './route-skip.js';
const $=q=>document.querySelector(q);
const getKey=k=>{try{return JSON.parse(localStorage.getItem('baikal:'+k)||'null')}catch{return null}};
const put=(key,value)=>{try{localStorage.setItem('baikal:'+key,JSON.stringify(value))}catch{}};
const audio=new DriveAudio(),guide=new Guide();
let reducedMode=false,contextLost=false,phoneUI,nextFrameAt=0,stablePeriods=0,slowPeriods=0,submitMs=0;
let reducedCar=false;
try{
 const recovery=mobile&&sessionStorage.getItem('baikal:reduced');
 reducedMode=recovery==='1'||recovery==='scene';
 reducedCar=recovery==='1'||recovery==='car'
}catch{}
const listening=false;
let prefs={density:100,initialFuel:18.5,soundSetting:true,narrationLevel:.92,volume:.85,music:true,program:'air',ambience:.55,weather:null,assist:false,narration:false,hands:true,touchSetting:mobile||matchMedia('(pointer:coarse)').matches,quality:'auto',carQuality:'web',snow:false,...getKey('prefs')};
if(!['auto','low','medium','high'].includes(prefs.quality))prefs.quality='auto';
prefs.response=Number.isFinite(prefs.response)?clamp(prefs.response,60,140):100;
prefs.volume=Number.isFinite(prefs.volume)?clamp(prefs.volume,0,1):.85;
prefs.ambience=Number.isFinite(prefs.ambience)?clamp(prefs.ambience,0,1):.55;
prefs.carQuality=['standard','detail'].includes(prefs.carQuality)?'detail':'web';
let pauseContext;
let state='home',returnTo='home',pausedReturn='play',sim,stage,maps,hud,road,loadingJob;
let last=0,carry=0,saveAt=0,refills=0,autopause=false,endLook=false,opening=null;
let frameCount=0,frameSpan=0,fps=0;
import {bindFreeFlight} from './free-flight.js';
const keys=new Controls(action,()=>stage?.walk.active?stage.walk:stage?.view);
const inspection=mobile?null:bindFreeFlight($('#view'),keys,()=>
 sim&&stage?.world&&(state==='play'||state==='walk'&&stage.walk.mode==='walk')&&!contextLost&&!opening&&!entry&&!preparing&&!uncommitted&&
 !film()?.active&&!stage.walk.sitPath&&!stage.walk.seated&&!stereo.shown&&!journey.busy?stage:null,
 active=>{
  last=0;
  audio.pause(active||document.hidden);
  if(active)guide.pause();else if(state==='play')guide.resume();
  stereo.refresh()
 });
// The finale radio starts at the actual gravel transition after the
// final branch's right bend. GRAVEL is the shared mapped navigation and
// contact station; twelve metres of return hysteresis avoid audio chatter.
let nearBaikalAudio=false;
function lakeAudioScene(){
 if(state==='home'){nearBaikalAudio=false;return ''}
 if(!sim||!stage||!['play','arrived','walk'].includes(state))return '';
 if(state==='walk'&&stage.walk?.active&&stage.walk.seated&&(nearBaikalAudio||sim.progress>=GRAVEL||sim.completed&&sim.parking)){nearBaikalAudio=true;return 'camp'}
 nearBaikalAudio=sim.progress>=(nearBaikalAudio?GRAVEL-12:GRAVEL);
 return nearBaikalAudio?'approach':''
}
const film=()=>stage?.walk?.finale;
const stereo=new Stereo(()=>inspection?.active||film()?.paused?'menu':state,prefs,a=>put('prefs',a),msg=>hud?.notify(msg,sim,1.9),cigarette,audio,()=>!!sim?.irkutsk,lakeAudioScene);
const approachFilm=new ApproachFilm(prefs,()=>put('prefs',prefs),lakeAudioScene,stereo);
function filmChanged(event){
 keys.clear();last=carry=nextFrameAt=0;
 // An optional music clock only controls the offscreen opening gull.
 // Music-off / old section / failed decode are the unmodified visual path.
 if(event==='begin')film().entryMusicClock=()=>stereo.cinematicEntryClock();
 if(event==='end'){film().entryMusicClock=null;stereo.syncCinematic(null);audio.endFlightWind()}
 audio.pause(document.hidden||film().paused);
 stereo.refresh()
}
const mixer=new SoundMenu(prefs,()=>put('prefs',prefs),guide,audio,stereo);
const achievements=new Achievements(()=>({sim,stage,state,prefs,stereo}));
const click=(selector,fn)=>$(selector).addEventListener('click',e=>{e.currentTarget.blur();fn(e)});
const nextFrame=()=>new Promise(ok=>requestAnimationFrame(ok));
const journey=new RouteJourney($('#hud'),()=>({sim,available:state==='play'&&!opening&&!document.hidden&&!contextLost&&!stereo.shown&&!film()?.active&&!document.querySelector('dialog[open]')}),leg=>{
 write();keys.clear();achievements.discontinuity();return start(leg.to,{keep:true,routeSkip:leg.metres})
});
const saved=()=>{
 const a=getKey('save');
 return a&&a.s>20&&a.s<=WHEEL_BAY&&Number.isFinite(a.s)&&a.winter===prefs.snow?a:null
};
function snapshot(){return {...sim.saved(),revision:3,engine:sim.engine,damage:stage.jet.snapshotDamage?.()??null,smoke:stage.smoke.snapshot(),weather:prefs.weather}}
const weatherCycle=[['sun',false],['rain',false],['storm',false],['snow',true],['sun',true]];
const cycleIndex=()=>weatherCycle.findIndex(([sky,winter])=>sky===(prefs.weather||'sun')&&winter===prefs.snow);
const forecastNext=()=>weatherCycle[(cycleIndex()+1)%weatherCycle.length];
const weatherLabel=(type,winter)=>(winter?'Зима':'Лето')+' · '+(skies[type]||skies.sun).toLowerCase();
const skies={sun:'Ясно',rain:'Дождь',storm:'Гроза',snow:'Снегопад'};
const setup=departure(prefs,()=>put('prefs',prefs),setWeather,mixer,()=>sim,fuelCheck);
function weatherReadout(){
 setup.sync();
 const selector=$('#weather');
 if(selector)selector.value=prefs.weather||'sun';
 const button=$('#forecast');
 if(button){
  button.title=weatherLabel(prefs.weather,prefs.snow)+' → '+weatherLabel(...forecastNext())+' (T)';
  button.setAttribute('aria-label',button.title);
  button.classList.toggle('cold',prefs.snow);
  button.querySelector('use').setAttribute('href','#i-'+(prefs.weather||'sun'))
 }
 const season=$('#season');if(season)season.value=prefs.snow?'winter':'summer'
}
async function setWeather(kind,winter=kind==='snow'||kind==='sun'&&prefs.snow){
 if(!Object.hasOwn(skies,kind)||!['play','menu','home','help'].includes(state))return;
 const prev=state,previousWeather=prefs.weather||'sun';
 prefs.weather=kind;snow(winter);weatherReadout();
 if(!stage||prev==='home'||prev==='help')return;
 const reload=sim.winter!==winter;
 stage.weather.set(kind,reload);
 if(reload){
  setMode('loading');progress(.1,'Меняем время года');
  $('#loadHint').textContent='Машина останется на том же месте.';
  sim.route.winter=winter;
  sim.route.wetness=stage.weather.wet;sim.route.snowfall=stage.weather.snow;
  try{
   await stage.prepare(progress,true);await stage.speedCameras?.prepare();if(contextLost)return;setMode(prev);
   if((document.hidden||phoneUI?.portrait())&&prev==='play')pause()
  }catch(e){failed(e);return}
 }
 achievements.weather(previousWeather,kind,sim);
 // A successful settings change while walking/arrived is a parked checkpoint,
 // even though the settings menu (not that gameplay mode) owns the screen.
 const parkedCheckpoint=prev==='menu'&&(returnTo==='walk'&&stage.walk.active||returnTo==='arrived'&&sim.completed);
 hud.notify(weatherLabel(kind,winter),sim,2.24);writeFor(state,parkedCheckpoint)
}
function cigarette(putOut){
 const pack=stage.smoke;
 if(putOut){
  if(pack.putOut())hud.notify('Погашено · В пачке '+pack.count,sim,1.72)
 }else if(pack.phase==='idle'&&!pack.count){
  hud.notify('Пачка пуста',sim,1.5)
 }else{
  const fresh=pack.phase==='idle';
  if(pack.action()){
   if(!stage.view.cockpit)stage.view.set(true);
   if(fresh)hud.notify('В пачке '+pack.count+(mobile?' · Сигарета в панели управления':' · G  Затяжка · X  Потушить'),sim,3.8)
  }
 }
 write()
}
function write(){writeFor(state)}
function writeFor(mode,parkedCheckpoint=false){
 if(uncommitted||film()?.active)return;
 if(stage)stereo.remember();
 if(sim?.arrived&&(mode==='walk'||parkedCheckpoint))put('save',snapshot());
 if(sim&&sim.p.s>20&&!sim.arrived&&mode!=='home'&&mode!=='loading'&&returnTo!=='arrived')put('save',snapshot())
}
// These are the same controls in the travelling panel or the paused
// settings, never duplicate form elements, values or click handlers.
const carPanelFields=['driveMode','response','assist'];
// The parked car cannot be recovered while the walking session owns it.
const pausedWalkService=()=>state==='menu'&&returnTo==='walk'&&!!stage?.walk.active;
function mountCarPanel(mode){
 const driving=mode==='play';
 for(const id of carPanelFields){
  const label=$('#'+id).closest('label'),parent=driving?$('#carSettingsHere'):$('#'+id+'Home');
  if(label.parentElement!==parent)parent.append(label)
 }
 const service=$('#carService'),home=driving?$('#carServiceHere'):$('#carServiceHome');
 if(service.parentElement!==home)home.append(service);
 service.hidden=!driving&&mode!=='menu';
 $('#reset').disabled=pausedWalkService()
}
for(const toggle of document.querySelectorAll('.car-group'))toggle.onclick=()=>{
 const section=$('#'+toggle.getAttribute('aria-controls')),open=section.hidden;
 for(const other of document.querySelectorAll('.car-group')){
  other.setAttribute('aria-expanded','false');$('#'+other.getAttribute('aria-controls')).hidden=true
 }
 if(open){section.hidden=false;toggle.setAttribute('aria-expanded','true');toggle.scrollIntoView({block:'nearest'})}
};
function setMode(mode){
 inspection?.stop();
 if(contextLost&&mode!=='loading')return;
 // A history card can close between ticks (pointer or keyboard). Consume
 // held controller edges while its action guard still owns the input.
 if(state==='history'&&mode!=='history')keys.pollModal();
 // Opening the pause/settings panel must not cancel a valid bench approach.
 const samePausedWalk=stage?.walk.active&&(
  mode==='menu'&&returnTo==='walk'&&['walk','menu','map'].includes(state)||
  mode==='map'&&state==='menu'&&returnTo==='menu'&&pausedReturn==='walk');
 const keepWalkCue=samePausedWalk&&!film()?.active&&film()?.beatLeft()!=null;
 if(mode!=='walk'&&!keepWalkCue)film()?.stop();
 if(mode==='home')activity(false);
 achievements.mode(mode,state);
 stage?.historyGuide?.modeChanged(mode);
 state=mode;
 // Home art and weather own the visual state until a matched frame is ready.
 document.body.dataset.state=entry&&mode==='loading'?'home':mode;
 approachFilm.mode(mode);
 if(mode==='home')stage?.speedCameras?.discontinuity();
 else if(mode==='play'&&!document.hidden)stage?.speedCameras?.resume();
 else stage?.speedCameras?.suspend();
 if(['home','help','menu'].includes(mode))setup.sync();
 if(mode!=='play')stereo.show(false);
 stereo.refresh();
 const visible=mode==='play'||mode==='arrived'||mode==='walk';
 $('#missionIntro').hidden=true;
 $('#walkUi').hidden=mode!=='walk';
 $('#home').hidden=mode!=='home'&&!(mode==='loading'||!stage&&['help','map'].includes(mode));
 $('#loading').hidden=mode!=='loading';
 $('#hud').hidden=mode!=='play';
 // Arrival is a mission overlay in the current camera, not a cutscene.
 if(stage)stage.view.lakeView=false;
 $('#arrived').hidden=mode!=='arrived'||endLook;
 $('#returnEnd').hidden=mode!=='arrived'||!endLook;
 $('#modal').hidden=!['menu','help','map'].includes(mode);
 $('#mapPage').hidden=mode!=='map';$('#settings').hidden=mode==='map';
 pauseContext?.mode(mode);
 $('#pause-row').hidden=mode!=='menu';
 $('#initialFuel').parentElement.hidden=mode==='menu';
 $('#toHome').hidden=mode==='help';mountCarPanel(mode);
 if(!visible){keys.clear();guide.pause()}
 if(mode==='play')guide.resume();
 if(mode!=='help'&&mode!=='menu')mixer.open(false);
 if(mode==='help'||mode==='menu')mixer.tab(false);
 document.activeElement?.blur?.();audio.pause(!visible);
 if(visible){last=0;carry=0;nextFrameAt=0}
 if(mode==='home')resumeButton()
}
function resumeButton(){
 const v=saved();$('#continue').hidden=!v;
 if(v)$('#continue').title='Продолжить · '+km(v.routeMetres??v.s)
}
const litres=v=>v.toFixed(1).replace('.',',')+' л';
function fuelCheck(){
 const v=estimateFuel(0,prefs.snow,prefs.weather==='rain'?.74:prefs.weather==='storm'?1:0,+(prefs.weather==='snow'),prefs.sport);
 const alert=$('#startAlert');
 alert.hidden=prefs.initialFuel>=v;
 if(!alert.hidden)alert.textContent='В баке '+litres(prefs.initialFuel)+'. На путь с запасом нужно '+litres(v)+'. Первая АЗС через 7,3 км.'
}
const profile=()=>reducedMode?'low':prefs.quality;
function trafficLabel(){
 const val=clamp(Number(prefs.density)||0,0,120),label=val?val+'%':'Выкл.';
 $('#density').value=val;$('#densityReadout').textContent=label;
 $('#density').setAttribute('aria-valuetext',label);
 $('#density').style.setProperty('--fraction',val/1.2+'%');
 return val*.01*(mobile?(profile()==='low'?.45:profile()==='high'?.80:.60):1)
}
function snow(val){
 if(prefs.snow!==val&&prefs.weather!=='sun'){
   if(val&&prefs.weather!=='snow')prefs.weather='snow';
   if(!val&&prefs.weather==='snow')prefs.weather='sun'
 }
 prefs.snow=val;weatherReadout();fuelCheck();document.body.classList.toggle('snow',val);
 $('#summer').setAttribute('aria-pressed',String(!val));$('#winter').setAttribute('aria-pressed',String(val));
 put('prefs',prefs);resumeButton()
}
function graphicsReadout(){
 const level=profile();
 $('#quality input[value="'+level+'"]').checked=true;
 const tips={
  auto:!mobile&&stage?.eco?'Включён экономичный режим. Игра подбирает разрешение по частоте кадров.':'Игра сама подбирает детализацию и разрешение под нагрузку.',
  low:mobile?'Простые текстуры без динамических теней. До 30 кадров/с.':'Меньше дальних объектов и отражений. Сглаживание остаётся включённым.',
  medium:mobile?'Детальные текстуры и мягкие тени. До 1280 пикселей по длинной стороне.':'Детальные текстуры и тени, умеренная дальность прорисовки и двойное сглаживание.',
  high:mobile?'До 1920 пикселей по длинной стороне, самые чёткие тени и зеркала.':'Полная дальность прорисовки, детальные тени, отражения и эффекты освещения.'
 };
 $('#qualityHint').textContent=reducedMode?'После сбоя временно включено низкое качество. Выбери режим, чтобы сменить его.':tips[level]
}
function foldKeys(val){
 prefs.foldKeys=val==null?mobile:!!val;$('#showKeys').checked=!prefs.foldKeys;
 $('#keyFold').setAttribute('aria-expanded',String(!prefs.foldKeys));
 $('#keyList').hidden=prefs.foldKeys
}
click('#keyFold',()=>{foldKeys(!prefs.foldKeys);put('prefs',prefs)});
function applySettings(gesture=false){
 foldKeys(prefs.foldKeys);
 const on=prefs.soundSetting;
 $('#sound use').setAttribute('href',on?'#i-sound':'#i-mute');
 $('#sound').setAttribute('aria-pressed',String(on));
 // Archive and route recordings remain available only in the private review page.
 guide.enabled=listening&&!!prefs.narration&&state!=='home';guide.sound=on;
 if(!guide.enabled||!on)guide.stop();
 if(gesture||!on){audio.enable(on);audio.pause(!['play','arrived','walk'].includes(state))}
 guide.connect(audio.ctx);mixer.sync()
 stereo.refresh();
 document.body.classList.toggle('touch',mobile||prefs.touchSetting);
 for(const id of ['soundSetting','assist','hands','touchSetting'])$('#'+id).checked=prefs[id];
 graphicsReadout();
 $('#response').value=prefs.response;$('#responseValue').textContent=prefs.response+'%';
 for(const [id,cls] of [['showTurns','hide-turns'],['showPlaces','hide-places']]){
  $('#'+id).checked=prefs[id]!==false;document.body.classList.toggle(cls,prefs[id]===false)
 }
 $('#motion').value=prefs.motion??(matchMedia('(prefers-reduced-motion: reduce)').matches?'off':'normal');
 $('#carQuality').value=reducedCar?'web':prefs.carQuality;
 $('#initialFuel').value=String(prefs.initialFuel);
 $('#initialFuel').parentElement.hidden=state==='menu';
 const density=trafficLabel();
 if(sim){
  sim.assist=prefs.assist;
  if(sim.trafficDensity!==density)sim.setTrafficDensity?.(density)
 }
 if(stage){
  stage.jet.setHands(prefs.hands);
  stage.carQuality=$('#carQuality').value;
  stage.motion=({off:0,normal:1,strong:1.55})[$('#motion').value]??1;
  stage.view.effects=stage.motion?1:.18;
  stage.setEnvironment(profile());graphicsReadout()
 }
 put('prefs',prefs)
}
function progress(value,title){
 if(contextLost&&!title.startsWith('Графика'))return;
 $('#loadText').textContent=title;$('#percent').textContent=Math.round(value*100)+'%';
 $('#progress').style.width=value*100+'%'
}
async function needRoute(){
 if(!loadingJob)loadingJob=Promise.all([Route.load(),loadHydro()]).then(([r,water])=>{
  road=r;maps=new Maps(r,water);hud=new Hud(maps,guide)
 }).catch(e=>{loadingJob=null;throw e});
 return loadingJob
}
function failed(error){
 if(entry)return returnFromEntry(error);
 opening?.close(false);
 if(contextLost)return;
 activity(false);
 console.error(error);
 stage?.speedCameras?.discontinuity();
 setMode('loading');progress(0,'Не удалось запустить');
 $('#loadHint').textContent=String(error).includes('WebGL')?
 'Нужен браузер с WebGL 2. Проверь аппаратное ускорение в настройках браузера.':
 'Не загрузился участок игры. Проверь подключение к интернету и повтори запуск.';
 $('#retry').hidden=false
}
// The mission card appears once, after a new zero-kilometre trip actually
// loaded. Continue and all map/relocation/recovery paths bypass it.
function missionIntro(){
 const shell=$('#tripOpening'),card=$('#missionIntro'),hold=$('#openingPause'),skip=$('#openingSkip');
 $('#home').hidden=true;$('#loading').hidden=true;shell.hidden=card.hidden=false;keys.clear();
 document.body.dataset.opening='';card.style.opacity='0';
 return new Promise(resolve=>{
  let age=0,prev=null,paused=false;
  const pause=value=>{
   paused=value;prev=null;hold.textContent=paused?'Продолжить':'Пауза';
   if(paused)card.style.opacity='1'
  };
  const close=(ready,code)=>{
   if(!opening)return;
   removeEventListener('keydown',key,true);hold.onclick=skip.onclick=null;
   opening=null;stage.view.opening=null;delete document.body.dataset.opening;
   shell.hidden=card.hidden=true;keys.clear();
   resolve(ready?code||true:false)
  };
  const key=e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   if((e.code==='Enter'||e.code==='Space')&&e.target.closest?.('button'))return;
   if(!['Escape','Enter','Space','KeyW','ArrowUp','KeyC','KeyQ'].includes(e.code))return;
   e.preventDefault();e.stopImmediatePropagation();
   if(e.repeat)return;
   if(e.code==='Escape'||paused)pause(!paused);
   else close(true,e.code)
  };
  hold.onclick=()=>{hold.blur();pause(!paused)};skip.onclick=()=>close(true);
  addEventListener('keydown',key,true);
  opening={pause,close,frame(now){
   if(paused)return;
   if(prev!==null)age+=clamp(now-prev,0,100);
   prev=now;
   const t=Math.min(1,age/3450);
   card.style.opacity=String(Math.min(1,t*9,(1-t)*7));
   if(stage.motion)stage.view.opening=t;
   if(t===1)close(true);
   else if(stage.motion)stage.tick(0)
  }};
  pause(!!(document.hidden||phoneUI?.portrait()))
 })
}
async function start(s=0,opt={}){
 if(state==='loading'||phoneUI?.portrait()||contextLost)return;
 const shot=!opt.keep&&(state==='home'||state==='map'&&returnTo==='home')?
  beginEntry(()=>returnFromEntry()):null;
 if(shot){entry=shot;uncommitted=true}
 const stale=()=>contextLost||shot&&!shot.active;
 try{
 const newTrip=state==='home'&&s===0&&!opt.keep&&!opt.resume;
 const previous=opt.keep?snapshot():null;
 const resume=opt.resume||previous;
 const auto=opt.keep&&sim?.automatic&&!sim.irkutsk;
 const winter=resume?!!resume.winter:prefs.snow;
 snow(winter);endLook=false;returnTo='play';autopause=false;
 $('#retry').hidden=true;
 $('#loadHint').textContent=(mobile||prefs.touchSetting)?'Удерживай тормоз для заднего хода. Потяни по дороге, чтобы оглядеться.':'W или ↑ — газ. Нажми C, чтобы сесть за руль.';
 audio.enable(prefs.soundSetting);stereo.init();
 stage?.speedCameras?.discontinuity(); // new trip or map/shortcut relocation
 activity(true);setMode('loading');progress(.04,'Открываем маршрут');
  await nextFrame();
  if(stale())return;
  const [,mod,hist,cameras]=await Promise.all([needRoute(),import('./scene.js'),import('./history-guide.js').then(async h=>{await h.loadHistory();return h}),import('./speed-cameras.js')]);
  if(stale())return;
  // A cancelled prepare may still own the streaming world. Release its UI
  // immediately, but never start a second writer on the same renderer.
  if(preparing)await preparing.catch(()=>{});
  if(stale())return;
  progress(.18,winter?'Готовим зимнюю дорогу':'Готовим летнюю дорогу');
  if(!sim)sim=new Drive(road);
  stage?.walk?.leave();
  sim.start(clamp(s,0,FINISH),winter,resume&&opt.keep?{...resume,completed:false,bay:false,hill:null}:resume,!!opt.keep);
  if(!resume)sim.fuel=prefs.initialFuel;
  if(!resume||resume.minute==null){
   sim.clock.reset(setup.time(),prefs.timeRate);sim.setSport(prefs.sport)
  }
  if(!stage){
   const compact=mobile||matchMedia('(pointer:coarse)').matches||navigator.hardwareConcurrency<=4;
   stage=new mod.Stage($('#view'),sim,compact);
   stage.jet.onDamage=(after,type)=>{
    const wasTotal=sim.totaled;
    sim.setDamage(after,type);
    $('#damageTools').hidden=!after.severity;
    if(type==='impact'&&!wasTotal&&after.totaled){
     hud.notify('Тотал · '+(after.bodyDamage>=1?'Сильно смят кузов':'Потеряно несколько колёс'),sim,4);write()
    }
   };
   document.body.dataset.damageAchievements='true';
   window.dispatchEvent(new CustomEvent('baikal:damage-achievement',{detail:{kind:'available'}}));
   stage.maps=maps;
   stage.speedCameras=new cameras.SpeedCameras(stage,()=>audio.shutter());
   stage.historyGuide=new hist.HistoricalGuide(stage,{mode:()=>state,modeTo:mode=>{
    // Closing a card behind the phone rotation overlay must not resume
    // its underlying drive/walk until the player explicitly continues.
    if(phoneUI?.portrait()&&['play','walk'].includes(mode)){
     writeFor(mode);pausedReturn=returnTo=mode;
     if(stage.walk.active)stage.walk.input={};
     $('#modalHeading').textContent='Пауза';setMode('menu');$('.panel').scrollTop=0
    }else setMode(mode)
   },available:()=>!stereo.shown&&!contextLost&&!film()?.active,reset:()=>{last=carry=nextFrameAt=0}});

   stage.smoke.setAudio?.(audio);
   stage.smoke.onLuckyBlocked=()=>{const text='Эту сигарету нужно выкурить у Байкала';if(state==='walk')stage.walk.message(text,3.8);else if(['play','arrived'].includes(state))hud.notify(text,sim,3.8)};
   // Only the inventory consumed by a real ignition is durable during the
   // cinematic. Keep the saved car, position, clock and completion intact.
   stage.walk.finale.onCigaretteSpent=smoke=>{
    const savedTrip=getKey('save');if(savedTrip?.completed)put('save',{...savedTrip,smoke})
   };
   bindFilm(stage.walk.finale,filmChanged,approachFilm);
   stage.walk.onLake=()=>guide.play(47,sim);
   const iceMoving=()=>state==='walk' && !!stage.walk.onIce && !stage.walk.air && stage.walk.speed>.15;
   stage.walk.sound=kind=>audio.foot?.(kind,iceMoving);
  }
  prefs.weather=resume?.weather||((winter?!['snow','sun'].includes(prefs.weather):!['rain','storm','sun'].includes(prefs.weather))?(winter?'snow':'sun'):prefs.weather);
  stage.weather.set(prefs.weather,true);weatherReadout();
  if(!opt.keep)stage.smoke.restore(resume?.smoke);
  if(!opt.keep){stage.view.mode=0;stage.jet.resetOpenings();stage.view.set(false);stage.beam=0;stage.fogs=0;lampReadout();stage.view.distance=stage.view.defaultDistance}
  if(auto)sim.auto(true);
  // Keep the previous checkpoint if initial scene allocation fails.
  applySettings();hud.reset(sim);
  if(!opt.keep){
   stage.beam=timeOfDay(sim.clock.minute,winter).day<.8?2:0;
   stage.manualBeam=false;lampReadout()
  }
  const job=preparing=stage.prepare((value,title)=>{
   if(!stale())progress(value,title)
  },false,!!opt.keep).then(()=>{if(!stale())return stage.speedCameras?.prepare()});
  try{await job}finally{if(preparing===job)preparing=null}
  if(stale())return;
  if(opt.resume&&!opt.keep)stage.jet.restoreDamage(opt.resume.damage??null);
  if(contextLost)return;
  if(!reducedCar&&prefs.carQuality!==stage.jet.kind){prefs.carQuality=stage.jet.kind;applySettings()}
  if(shot){
   await shot.reveal(stage,progress);
   if(stale())return;
  }else{
   progress(1,'В путь');await nextFrame();if(contextLost)return;
   stage.tick(0)
  }
  hud.draw(sim,stage);
  if(shot){shot.close();entry=null;keys.clear()}
  saveAt=sim.time+6;refills=sim.refills;
  achievements.begin(sim,stage,!resume&&s===0);
  setMode('play');
  if(!opt.keep&&!opt.resume)put('save',null);
  uncommitted=false;
  if(newTrip||!opt.keep&&!opt.resume||opt.routeSkip)journey.showMap(sim.progress,opt.routeSkip||0);
  if(opt.routeSkip)write();
  if(!sim.totaled&&sim.fuel<sim.requiredFuel&&s<71400)hud.notify('Бензина может не хватить · С запасом нужно '+litres(sim.requiredFuel)+(mobile?' · АЗС на карте':' · M  АЗС'),sim,6.6);
  if(document.hidden||phoneUI?.portrait())pause();
 }catch(e){if(!stale()||shot&&entry===shot)failed(e)}
}
function menuFromPlay(){if(sim?.irkutsk)sim.auto(false);write();setMode('home')}
function pause(){
 if(opening){opening.pause(true);return}
 if(film()?.active){film().pause(true);return}
 if(!['play','arrived','walk'].includes(state))return;
 write();pausedReturn=state;returnTo=state;
 if(stage.walk.active)stage.walk.input={};
 $('#modalHeading').textContent='Пауза';setMode('menu');$('.panel').scrollTop=0
}
function help(sound=false){
 returnTo='home';$('#modalHeading').textContent='Настройки';setMode('help');$('.panel').scrollTop=0;
 if(sound===true)mixer.tab(true)
}
function close(){
 if(phoneUI?.portrait())return;
 if(state==='map'&&returnTo==='menu'){returnTo=pausedReturn;$('#modalHeading').textContent='Пауза';setMode('menu')}
 else{setMode(returnTo);autopause=false}
}
function toggleMap(quick=false){
 if(phoneUI?.portrait())return;
 if(state==='map'){close();return}
 if(!['home','menu','play'].includes(state))return;
 const prev=state;returnTo=prev;
 if(prev==='play')write();
 $('#modalHeading').textContent=quick===true?'Быстрое перемещение':'Иркутск → Листвянка';
 $('#placesTitle').textContent=prev==='home'?'Выбери место старта':quick===true?'Куда переместиться?':'Нажми на место для перемещения';
 setMode('map');$('.panel').scrollTop=0;
 const s=prev==='home'?0:sim.progress,completed=prev!=='home'&&sim.completed;
 const buttons=$('#places');buttons.replaceChildren();
 // Manual arrival can be on the apron before the route endpoint. Keep s at the car.
 const focus=completed&&sim.parking?CHAPTERS.length-1:CHAPTERS.findLastIndex(c=>c[0]<=s+2);
 CHAPTERS.forEach(([station,title,sub],i)=>{
  const b=document.createElement('button');b.title=sub;
  if(title.startsWith('АЗС'))b.classList.add('fuel');
  b.classList.toggle('active',i===focus);
  const el=document.createElement('span'),sm=document.createElement('small');
  el.textContent=title;sm.textContent=station===0?'Старт':km(station);
  const badge=document.createElement('b');badge.textContent=i+1;
  b.append(badge,el,sm);
  b.onclick=()=>start(station,{keep:prev!=='home'});
  b.onmouseenter=b.onfocus=()=>{
   if(!maps||state!=='map')return;
   maps.chart(s,i,maps.area==='all'?'all':maps.region(station),completed)
  };
  buttons.appendChild(b)
 });
 const scroll=i=>{
  const el=buttons.children[i];if(!el)return;
  buttons.scrollTop=Math.max(0,el.offsetTop-buttons.firstElementChild.offsetTop-buttons.clientHeight*.38)
 };
 scroll(focus);
 needRoute().then(()=>{
  if(state!=='map')return;
  const canvas=$('#overview');
  const hit=ev=>maps.hits?.map(a=>({...a,d:Math.hypot(ev.offsetX-a.x,ev.offsetY-a.y)})).filter(a=>a.d<=Math.max(14,a.r+5)).sort((a,b)=>a.d-b.d)[0];
  const chart=(i,region)=>maps.chart(s,i,region,completed);
  const local=(i,region)=>{
   if(region!=='all')scroll(i);
   chart(i,region)
  };
  for(let button of document.querySelectorAll('#regions button'))button.onclick=()=>{
   const area=button.dataset.region;
   const i=area==='all'||maps.region(s)===area?focus:CHAPTERS.findIndex(c=>maps.region(c[0])===area);
   local(i,area)
  };
  canvas.onmousemove=ev=>{canvas.style.cursor=hit(ev)?'pointer':'default'};
  canvas.onclick=ev=>{
   const a=hit(ev);if(!a)return;
   const region=maps.region(CHAPTERS[a.i][0]);
   // With the full route shown, clustered city markers open their local view first.
   if(maps.area==='all'&&region!=='all'){local(a.i,region);return}
   buttons.children[a.i]?.click()
  };
  chart(focus,quick===true?maps.region(s):'all')
 }).catch(e=>{if(state==='map')failed(e)})
}
// A physics contact beyond the last DEM sample otherwise repeats the
// edge elevation forever. Warn before the real data boundary, without
// constraining lateral distance, shore driving, junctions or the hill.
let mapReminder=0;
function mapLimit(){
 const walking=state==='walk';
 const margin=road.mapMargin(walking?stage.walk.p:sim.car);
 if(margin>=360){mapReminder=0;return false}
 if(margin>48){
  if(sim.time>=mapReminder){
   const note='Впереди край карты · Развернись';
   if(walking)stage.walk.message(note,3.2);else hud.notify(note,sim,3.2);
   mapReminder=sim.time+3.8
  }
  return false
 }
 mapReminder=0;
 returnFromEdge(walking).catch(failed);
 return true
}
async function returnFromEdge(walking){
 achievements.discontinuity();
 // Preload the landing area before looking for a traffic-free lane.
 // Do not restart the trip or replace the active vehicle/damage model.
 const car=sim.car,near=road.past(car.x,car.z);
 const target=walking?sim.p:road.at(clamp(near.s,0,WHEEL_BAY));
 keys.clear();setMode('loading');progress(.42,'Край карты · Возвращаемся на маршрут');
 await stage.world.prepare(target);
 if(contextLost||state!=='loading')return;
 if(walking){
  stage.walk.leave();sim.resumeDrive(false)
 }else{
  sim.p=near;
  if(!sim.recover(315)){
   // In a queue, offer the normal map and recovery actions. Never
   // materialize in another vehicle and never clear traffic to make room.
   setMode('play');pause();$('#modalHeading').textContent='Край карты · Выбери место на карте';
   return
  }
 }
 stage.speedCameras?.discontinuity(); // successful return from outside the route
 stage.view.reset();stage.fx?.reset();hud.reset(sim);
 returnTo='play';endLook=false;setMode('play');
 hud.notify(walking?'Край карты · Снова у машины':'Край карты · Снова на дороге',sim,3.4);write()
}
function reset(){
 if(!sim||pausedWalkService())return;
 const achievementDamageBefore=stage?.jet?.snapshotDamage?.()??null;
 if(!sim.recover()){setMode('play');return hud.notify(sim.refueling?'Идёт заправка':'Дорога занята. Попробуй ещё раз',sim)}
 stage.speedCameras?.discontinuity(); // successful recovery really relocates the car
 approachFilm.leave();
 achievements.recovered(achievementDamageBefore,stage);
 stage.view.reset();stage.fx?.reset();
 hud.reset(sim);setMode('play');hud.notify('Снова на дороге',sim);write()
}
function repair(){
 if(!stage||!sim||!['play','menu'].includes(state))return;
 achievements.repaired();
 sim.car.lastImpact=sim.car.roofImpact=null;
 stage.jet.resetDamage(true);stage.fx?.reset();
 // Keep the parked checkpoint and explicit Continue when repairing on foot.
 if(pausedWalkService()){writeFor('walk');return}
 setMode('play');hud.notify('Машина отремонтирована',sim);write()
}
function finish(){
 achievements.finish(sim,stage);
 // Keep the arrival/checkpoint and achievement, but hand the player to the mission, not a results board.
 stage.view.drag=false;keys.clear();
 stage.finishLight.root.visible=false;
 put('save',snapshot());endLook=false;setMode('arrived')
}
function driveOn(ignite=true,cockpit=null){
 stage.walk?.leave();approachFilm.leave();
 sim.resumeDrive(ignite);
 if(cockpit!==null)stage.view.set(cockpit);keys.clear();returnTo='play';endLook=false;
 setMode('play');write();
 if(sim.totaled)return hud.notify(sim.engine?'Тотал · Мотор работает':'Тотал · Можно завести мотор',sim,4);
 hud.notify(sim.engine?(sim.completed?'Свободная поездка · M  Карта':sim.progress>71997?'По улице Горького к «Хранителю Байкала»':'К повороту у колеса обозрения'):'1  Окно  ·  G  Закурить  ·  E  Завести мотор',sim,4)
}
function stepOutside(){
 if(!sim||!['play','arrived'].includes(state))return;
 if(!sim.canExit){
  if(state==='play')hud.notify(sim.exitSpeed>=5?'Сбавь скорость до менее 5 км/ч':'Сначала останови машину на безопасной поверхности',sim);
  return
 }
 keys.clear();
 if(!stage.walk.begin()){
  if(sim.arrived)driveOn(false);
  hud.notify('Нет места у дверей. Переставь машину',sim);return
 }
 sim.park();setMode('walk');write()
}
function interact(engineOnly=false){
 if(sim.flooded||sim.car.overturned){reset();return}
 if(!sim.engine&&sim.fuel<=0&&!sim.refueling){
  achievements.discontinuity();
  stage.speedCameras?.discontinuity(); // emergency fuel relocation
  const station=sim.nearestFuel;sim.fuel=3;sim.place(station.s,station.d);sim.auto(false);sim.idle=true;hud.reset(sim);stage.view.reset();
  stage.world.prepare(sim.p).then(()=>hud.notify(mobile?'У колонки. Нажми «Заправить до полного»':'У колонки. Нажми E для заправки',sim)).catch(failed);return
 }
 if(sim.refueling)return;
 const result=sim.interact(engineOnly);
 hud.notify(({stop:'Сначала остановись',off:'Двигатель выключен',on:'Двигатель запущен',fuel:'АИ-95'})[result],sim);
 if(result==='finish')finish()
}
const fullscreenElement=()=>document.fullscreenElement||document.webkitFullscreenElement||document.mozFullScreenElement;
let fullscreenBusy=false,fullscreenUntil=0,fullscreenNoticeTimer;
function showFullscreenFallback(){
 let note=$('#fullscreenStatus');
 if(!note){
  note=document.createElement('div');note.id='fullscreenStatus';note.role='status';
  note.style.cssText='position:fixed;z-index:2147483647;top:18px;left:50%;transform:translateX(-50%);max-width:90vw;padding:12px 16px;background:#1a1b1b;color:white;border:1px solid #ffffff44;font:14px/1.45 system-ui,sans-serif;text-align:center;border-radius:6px;pointer-events:auto;';
  document.body.append(note)
 }
 note.replaceChildren(document.createTextNode('Браузер не разрешил полный экран. '));
 if(parent!==window){
  const link=document.createElement('a');link.textContent='Открыть игру отдельно';link.href=location.href;link.target='_blank';link.rel='noopener noreferrer';link.style.color='white';note.append(link,document.createTextNode(' и нажать F.'))
 }else note.append(document.createTextNode('Используй полноэкранный режим браузера (F11).'));
 const overlay=document.querySelector('dialog[open]');if(overlay&&note.parentElement!==overlay)overlay.append(note);else if(!overlay&&note.parentElement!==document.body)document.body.append(note);
 note.hidden=false;clearTimeout(fullscreenNoticeTimer);fullscreenNoticeTimer=setTimeout(()=>note.hidden=true,9000)
}
async function fullscreen(){
 if(fullscreenBusy)return;
 fullscreenBusy=true;fullscreenUntil=performance.now()+900;
 try{
  if(phoneUI){await phoneUI.toggle();return}
  const elem=document.documentElement,full=fullscreenElement();
  const request=full?(document.exitFullscreen||document.webkitExitFullscreen||document.mozCancelFullScreen):
    (elem.requestFullscreen||elem.webkitRequestFullscreen||elem.mozRequestFullScreen);
  if(!request){showFullscreenFallback();return}
  await request.call(full?document:elem);
 }catch(e){showFullscreenFallback()}
 finally{fullscreenBusy=false}
}
const beams=['Свет выключен','Габариты','Ближний свет','Дальний свет'];
const fogModes=['ПТФ выкл.','Передние ПТФ','ПТФ + задний'];
function lampReadout(){
 const {beam=0,fogs=0}=stage;
 const status=$('#lampReadout');
 status.hidden=!beam;
 status.textContent=beams[beam]+(fogs===1?' · ПТФ':fogs===2?' · ПТФ + задний':'');
 status.classList.toggle('high',beam===3);
 for(const [key,text,on] of [['beamCycle','L · '+beams[beam],!!beam],['fogCycle','Z · '+fogModes[fogs],!!fogs]]){
  const button=$('#'+key);button.textContent=text;button.setAttribute('aria-pressed',String(on))
 }
}
function action(code){
 if(code==='KeyF'){fullscreen();return}
 if(phoneUI?.portrait())return;
 // A controller edge bypasses native dialog keyboard propagation.
 // Start dismisses the achievement top layer before any underlying menu transition.
 if(achievements.dialog.open){if(code==='Escape')achievements.dialog.close();return}
 if(film()?.active){
  if(code==='Escape')film().pause(!film().paused);
  return
 }
 if(entry&&code==='Escape'){returnFromEntry();return}
 if(state==='loading'||state==='history')return;
 if(code==='Escape'&&(state==='walk'||state==='arrived')){pause();return}
 if(state==='walk'&&!['KeyF','KeyV'].includes(code)){stage.walk.key(code);return}
 if(code==='KeyV'){prefs.soundSetting=!prefs.soundSetting;applySettings(true);return}
 if(code==='KeyM'||code==='KeyJ'){toggleMap(code==='KeyJ');return}
 if(state==='home'){if(code==='Enter')start();return}
 if(['menu','map','help'].includes(state)){
  if(code==='Escape'||code==='Enter')close();
  return
 }
 if(state==='arrived'){
  if(['Enter','KeyE','Digit5'].includes(code)){stepOutside();return}
  if(['KeyG','KeyX','KeyU','KeyI','KeyY','Digit1','Digit2','Digit3','Digit4','KeyO','KeyK'].includes(code))driveOn(false,true);
  else if(code!=='KeyC')return
  else if(!endLook){endLook=true;setMode('arrived')}
 }
 if(code==='KeyC'){
  if(mobile&&stereo.shown)stereo.show(false);
  stage.view.set(!stage.view.cockpit);
  if(state==='play')hud.notify(stage.view.cockpit?'Вид из салона':stage.view.mode?'Вид снаружи':'Камера сзади',sim,1.12);
  return
 }
 switch(code){
  case 'Digit7':{
   const passenger=!stage.view.cockpit||!stage.view.passenger;
   stage.view.set(true,passenger);
   hud.notify(passenger?'Вид пассажира':'Вид водителя',sim,1.3);break
  }
  case 'Digit5':stepOutside();break;
  case 'KeyQ':hud.notify(stage.view.cycle(),sim,1.2);break;
  case 'KeyU':stereo.show(!stereo.shown);cabinReadout();break;
  case 'Digit1':case 'Digit2':case 'Digit3':case 'Digit4':
  case 'KeyI':case 'KeyY':{
   const i=code==='KeyY'?-1:code==='KeyI'?0:+code.slice(-1)-1;
   const lower=stage.jet.toggleWindow(i);
   const name=['Все стёкла','Окно водителя','Окно пассажира','Заднее левое','Заднее правое'][1+i];
   hud.notify(name+' · '+(lower?'Опускаем':'Поднимаем'),sim,1.3);
   cabinReadout();break
  }
  case 'KeyO':case 'KeyK':{
   if(Math.abs(sim.car.speed)>.3||sim.automatic){hud.notify('Сначала останови машину',sim);break}
   const i=+(code==='KeyK'),open=stage.jet.toggleDoor(i);
   hud.notify((i?'Дверь пассажира':'Дверь водителя')+' · '+(open?'Открываем':'Закрываем'),sim,1.4);
   cabinReadout();break
  }
  case 'KeyN':stereo.toggle();break;
  case 'Escape':if(stereo.shown)stereo.show(false);pause();break;
  case 'KeyR':reset();break;
  case 'Digit6':{
   const modes=['auto','low','high','off'];
   const i=(modes.indexOf(stage.jet.wiperMode||'auto')+1)%4;
   stage.jet.wiperMode=modes[i];hud.notify(['Дворники · Авто','Дворники · Медленно','Дворники · Быстро','Дворники выключены'][i],sim,1.3);break
  }
  case 'Digit0':repair();break;
  case 'KeyH':audio.horn();break;
  case 'KeyG':cigarette(false);break;
  case 'KeyX':cigarette(true);break;
  case 'KeyT':setWeather(...forecastNext());break;
  case 'KeyL':{
   stage.manualBeam=true;stage.beam=(stage.beam+1)%4;if(!stage.beam)stage.fogs=0;
   lampReadout();hud.notify(beams[stage.beam],sim,1.42);break
  }
  case 'KeyZ':{
   stage.manualBeam=true;stage.fogs=(stage.fogs+1)%3;if(stage.fogs&&!stage.beam)stage.beam=1;
   lampReadout();hud.notify(['Противотуманные выключены','Передние противотуманные','Передние ПТФ и задний фонарь'][stage.fogs],sim,1.7);break
  }
  case 'MobileEngine':interact(true);break;
  case 'KeyE':interact();break;
  case 'Digit8':case 'KeyP': {
   if(sim.refueling)break;
   if(sim.parking&&sim.progress>=FINISH-2&&!sim.automatic){hud.notify("Ты у замка · остановись и заверши поездку",sim);break}
   const irkutsk=code==='Digit8',enable=!sim.automatic||sim.irkutsk!==irkutsk;
   if(enable&&irkutsk&&(sim.totaled||sim.damageState.wheelMask)){
    hud.notify('Иркутский автопилот · Сначала почини авто',sim,2.4);break
   }
   if(!sim.auto(enable,irkutsk)){
    hud.notify(sim.fuel<=0?'Бак пуст. Нажми E для помощи':'Вырули на дорогу или нажми R',sim,2.4);break
   }
   if(sim.irkutsk){
    const pack=stage.smoke;
    if(pack.phase==='idle'&&pack.count>0&&pack.action())write();
    hud.notify(pack.phase==='idle'&&!pack.count?'Иркутский автопилот · Пачка пуста':'Иркутский автопилот · Держись за поручни!',sim,2.4);break
   }
   hud.notify(sim.automatic?(mobile||document.body.classList.contains('touch')?'Автопилот · Коснись руля или педали':'Автопилот включён · WASD вернёт управление'):'Ты за рулём',sim,2.1);break
  }
 }
}
for(const [id,code] of Object.entries({footBack:'KeyE',footSmoke:'KeyG',footOut:'KeyX',footGo:'KeyP',beamCycle:'KeyL',fogCycle:'KeyZ',lensCycle:'KeyQ',jump:'KeyJ',pilot:'KeyP',forecast:'KeyT',camera:'KeyC',carEngine:'MobileEngine',carWipers:'Digit6',carHorn:'KeyH',carWindows:'KeyY',carSeat:'Digit7',sound:'KeyV',full:'KeyF',pause:'Escape',action:'KeyE',routeAction:'KeyE'}))click('#'+id,()=>action(code));
click('#irkPilot',()=>action('Digit8'));
click('#footDrive',()=>{if(!film()?.active)driveOn(false,true)});
for(const [id,fn] of Object.entries({summer:()=>snow(false),winter:()=>snow(true),start:()=>start(),continue:()=>{const v=saved();if(v)start(v.s,{resume:v})},retry:()=>location.reload(),
 homeHelp:help,homeSound:()=>help(true),menu:pause,homeMap:toggleMap,map:toggleMap,distance:toggleMap,routeBtn:toggleMap,close,resume:close,reset,repair,toHome:menuFromPlay,
 driveOn:()=>driveOn(),stayInside:()=>driveOn(false,true),walkOut:stepOutside,stepOutside,again:menuFromPlay,look:()=>{endLook=true;setMode('arrived')},returnEnd:()=>{endLook=false;setMode('arrived')}}))if($('#'+id))click('#'+id,fn);
click('#roadReturn',reset);click('#autoRepair',repair);
$('#modal').addEventListener('click',e=>{if(e.target===$('#modal'))close()});
$('#quality input[value=low]').addEventListener('click',()=>{
 if(reducedMode){clearReducedMode();prefs.quality='low';applySettings(true)}
});
$('#response').oninput=e=>{
 prefs.response=+e.target.value;$('#responseValue').textContent=prefs.response+'%';put('prefs',prefs)
};
$('#showKeys').onchange=e=>{foldKeys(!e.target.checked);put('prefs',prefs)};
for(const id of ['soundSetting','assist','hands','quality','touchSetting','showTurns','showPlaces']){
 $('#'+id).addEventListener('change',async e=>{
  if(id==='quality')clearReducedMode();
  prefs[id]=id==='quality'?e.target.value:e.target.checked;
  if(id==='assist'&&state==='play'&&sim){sim.assist=prefs.assist;put('prefs',prefs);return}
  applySettings(true);
  if(id!=='quality'||!stage||state!=='menu')return;
  slowPeriods=stablePeriods=frameCount=submitMs=frameSpan=0;
  setMode('loading');progress(.12,'Настраиваем графику');
  $('#loadHint').textContent='Положение автомобиля сохранится.';
  try{await stage.prepare(progress,true);await stage.speedCameras?.prepare();if(!contextLost){setMode('menu');mixer.tab('tabGraphics')}}
  catch(error){failed(error)}
 })
}
function cabinReadout(){
 if(!stage||state!=='play'||$('#keyList').hidden)return;
 const q=stage.jet.state;
 for(const el of document.querySelectorAll('#keyList .door-grid button')){
  const win=el.hasAttribute('data-win');
  const on=!!(win?q.windowTargets[el.dataset.win]:q.doorTargets[el.dataset.door]);
  if(el.getAttribute('aria-pressed')!==String(on))el.setAttribute('aria-pressed',String(on));
  if(!win&&el.disabled!==(Math.abs(sim.car.speed)>.3||sim.automatic))el.disabled=Math.abs(sim.car.speed)>.3||sim.automatic
 }
}
for(const button of document.querySelectorAll('[data-win],[data-door]')){
 button.onclick=()=>{button.blur();action(button.hasAttribute('data-win')?'Digit'+(1+Number(button.dataset.win)):(button.dataset.door==='0'?'KeyO':'KeyK'))}
}
$('#initialFuel').onchange=e=>{prefs.initialFuel=Number(e.target.value);e.target.blur();fuelCheck();put('prefs',prefs)};
$('#density').oninput=e=>{prefs.density=+e.target.value;trafficLabel()};
$('#density').onchange=()=>{
 const density=trafficLabel();sim?.setTrafficDensity?.(density);put('prefs',prefs)
};
$('#motion').onchange=e=>{prefs.motion=e.target.value;e.target.blur();applySettings()};
let navTap=null;
$('#view').addEventListener('pointerdown',e=>{
 if(state==='play'&&stage?.view.cockpit&&stage.phone.hit(e.clientX,e.clientY,stage.camera))
  navTap={id:e.pointerId,x:e.clientX,y:e.clientY}
});
$('#view').addEventListener('pointerup',e=>{
 if(navTap&&navTap.id===e.pointerId&&Math.hypot(e.clientX-navTap.x,e.clientY-navTap.y)<6)toggleMap();
 navTap=null
});
$('#carQuality').onchange=async e=>{
 clearReducedMode(true);
 const el=e.target,kind=el.value,label=el.selectedOptions[0].textContent.split(' · ')[0],status=$('#carStatus');
 el.blur();status.hidden=true;
 if(stage&&!uncommitted){
  status.hidden=false;status.textContent='Загружаем '+label+'…';
  el.disabled=true;
  const previous=stage.jet.kind;stage.carQuality=kind;
  try{
   if(!await stage.jet.load(kind,['home','menu','help'].includes(state)))return;
   if(['menu','help'].includes(state)&&stage.world)stage.tick(0);
   status.textContent=label+' · Готово'
  }catch(error){
   console.warn('Jetta',error);el.value=previous;stage.carQuality=previous;
   status.textContent='Модель недоступна. Сохранили предыдущую.';return
  }finally{el.disabled=false}
 }
 prefs.carQuality=kind;put('prefs',prefs)
};
$('#weather').onchange=e=>{e.target.blur();setWeather(e.target.value)};
$('#season').onchange=e=>{
 const winter=e.target.value==='winter';e.target.blur();
 setWeather(winter?'snow':'sun',winter)
};
function refreshSize(){
 if(contextLost)return;
 stage?.resize();
 if(state==='map')maps?.chart(returnTo==='home'?0:sim.progress,undefined,undefined,returnTo!=='home'&&sim.completed);
 if(!uncommitted&&stage&&sim&&!['home','play','arrived','loading','history'].includes(state))stage.tick(film()?.active||stage.walk.active?0:.001)
}
if(!mobile)addEventListener('resize',refreshSize);
for(const event of ['fullscreenchange','webkitfullscreenchange','mozfullscreenchange'])document.addEventListener(event,()=>{
 const full=!!fullscreenElement(),button=$('#full');
 button?.querySelector('use')?.setAttribute('href',full?'#i-exit':'#i-full');
 button?.setAttribute('aria-pressed',String(full));
 if(button)button.title=full?'Выйти из полного экрана (F)':'Полный экран (F)';
 if($('#fullscreenStatus'))$('#fullscreenStatus').hidden=true;
 fullscreenUntil=performance.now()+650;refreshSize()
});
for(const event of ['fullscreenerror','webkitfullscreenerror','mozfullscreenerror'])document.addEventListener(event,()=>{
 if(!phoneUI&&performance.now()<fullscreenUntil)showFullscreenFallback()
});
addEventListener('blur',()=>{keys.clear();if(fullscreenBusy||performance.now()<fullscreenUntil)return;if(opening||film()?.active)pause();else if(['play','walk','arrived'].includes(state)){autopause=true;pause()}});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){keys.clear();if(opening||['play','walk','arrived'].includes(state)||film()?.active)pause();audio.pause(true)}
 else if(['arrived','walk'].includes(state))audio.pause(!!film()?.paused);
 stereo.refresh()
});
addEventListener('pagehide',write);
function clearReducedMode(car=false){
 if(!reducedMode&&!reducedCar)return;
 if(car)reducedCar=false;
 else reducedMode=false
 try{
  if(reducedMode||reducedCar)sessionStorage.setItem('baikal:reduced',reducedMode?'scene':'car');
  else sessionStorage.removeItem('baikal:reduced')
 }catch{}
}
$('#view').addEventListener('webglcontextlost',e=>{
 e.preventDefault();if(contextLost)return;
 // The old shader graph, PMREM targets and in-flight streaming work must
 // not be resumed after a loss. Start a fresh renderer from the checkpoint.
 write();keys.clear();contextLost=true;activity(false);
 entry?.close();entry=null;
 opening?.close(false);
 if(mobile)try{sessionStorage.setItem('baikal:reduced','1')}catch{}
 setMode('loading');progress(0,'Графика остановлена');
 $('#loadHint').textContent='Перезапусти игру'+(mobile?' с облегчённой графикой':'')+(saved()?' и выбери «Продолжить».':'.');
 $('#retry').textContent='Перезапустить';$('#retry').hidden=false
});
$('#view').addEventListener('webglcontextrestored',()=>{
 if(contextLost)progress(1,'Графика снова доступна')
});
if(window.parent!==window){
 addEventListener('message',e=>{
  if(e.source!==window.parent||typeof e.data!=='object'||!e.data)return;
  if(e.data.type==='baikal:pause')pause();
  if(e.data.type==='baikal:mute'){
   prefs.soundSetting=false;applySettings()
  }
 })
}
function tick(now){
 if(contextLost||document.hidden||phoneUI?.portrait())return;
 if(film()?.active&&film().paused)return;
 if(mobile){
  const gap=state==='home'?1000/24:profile()==='high'?1000/60:1000/30;
  if(now+1<nextFrameAt&&nextFrameAt-now<gap*2)return;
  nextFrameAt=(nextFrameAt>0&&now-nextFrameAt<gap*.8?nextFrameAt:now)+gap
 }
 if(opening){opening.frame(now);return}
 if(!['play','arrived','walk'].includes(state)){
  if(['menu','map','help'].includes(state))keys.pollModal();
  if(state==='home'||entry&&!entry.freeze)setup.update();
  else if(state==='help')setup.refreshDeviceTime();
  return
 }
 const elapsed=last?Math.max(.0001,(now-last)/1000):1/60;
 const dt=Math.min(.097,elapsed);last=now;
 if(inspection?.active){inspection.frame(dt);return}
 carry+=dt;
 const input=film()?.active?{}:keys.poll();input.response=prefs.response/100;
 if(!['play','arrived','walk'].includes(state))return;
 if(state==='walk')stage.walk.input=input;
 const wasAuto=sim.automatic;
 if(film()?.active)carry=0; // Keep save and driving clocks on the parked player; the film has its own visual clock.
 else while(carry>=STEP){sim.step(input);carry-=STEP}
 if((state==='play'||state==='walk')&&mapLimit())return;
 if(sim.arrived&&state==='play')finish();
 else if(wasAuto&&!sim.automatic&&!sim.arrived)hud.notify('Ты за рулём',sim,1.2);
 if(sim.refills!==refills){refills=sim.refills;guide.announce(38,sim);hud.notify('Полный бак · 55 л',sim)}
 if(sim.time>=saveAt){saveAt=sim.time+6;write()}
 if(sim.hit>1.3){audio.impact(sim.hit);if(sim.hit>4.7&&!sim.car.overturned&&!mobile)hud.notify('R · Вернуть на дорогу',sim)}
 if(!stage.manualBeam&&!sim.arrived&&stage.light.dayFactor!=null){
  const next=stage.light.dayFactor<.72?2:stage.light.dayFactor>.89?0:stage.beam;
  if(stage.beam!==next){stage.beam=next;lampReadout()}
 }
 const submitStart=mobile?performance.now():0;
 const achievementImpact=!!(sim.car.lastImpact||sim.car.roofImpact);
 // Pulse only the front high beams. Keep the driver's switch, tail
 // lamps and automatic dusk setting unchanged, even if rendering fails.
 const jokester=state==='play'&&sim.irkutsk&&sim._irkutsk;
 audio.pilotHorn(jokester?.hornSeconds||0);
 if(jokester?.flash){
  const car=sim.car;
  car.highBeamFlash=true;
  try{stage.tick(dt)}finally{car.highBeamFlash=false}
 }else stage.tick(dt);
 if(!film()?.active){achievements.tick(dt,achievementImpact);stage.speedCameras?.tick(state==='play')}
 else if(film().lift===null&&!film().paused)achievements.bench(dt,stage.walk,true);
 sim.hit=0;
 if(mobile)submitMs+=Math.min(50,performance.now()-submitStart);
 if(state==='walk'&&stage.walk.returned){driveOn(false,true);return}
 if(stage.dropped){hud.notify(mobile?'Сигарета выпала':'Сигарета выпала · R вернёт на дорогу',sim);stage.dropped=false}
 if(state==='play'&&!$('#keyList').hidden)cabinReadout();
 if(state==='play'){hud.draw(sim,stage);journey.update(now)}
 // Walking/arrival are still visible gameplay, including the seated shore.
 // The new music cue waits for the actual committed seated shot.
 // Its separate music-only rollback preserves the old pending-route cue.
 const beatLeft=film()?.beatLeft(dt)??null;
 if(beatLeft!==null||stereo.cinema)stereo.syncCinematic(beatLeft,dt,film()?.active===true);
 stereo.tick(stage.smoke,!!(guide.playing&&guide.gain>0));
 approachFilm.tick(dt);
 const p=sim.p,c=sim.car,b=sim.traffic;
 const air=1-(stage.light.flightDusk||0);
 audio.update(c,{dt,throttle:c.throttle,brake:c.brake,engine:sim.engine,cockpit:stage.view.cockpit,winter:sim.winter,
  roughness:road.surface(c.x,c.z).roughness,water:stage.walk.onIce?0:stage.walk.active&&stage.walk.atWater?1:(1-clamp((p.bank-12)/88,0,1))*(sim.winter&&p.s>67289?.12:1),
  snow:stage.weather.snow*air,rain:stage.weather.rain*air,storm:stage.weather.storm*air,thunder:stage.weather.thunder*air,open:stage.jet.air,
  pass:b.pass,passPan:b.passPan,flightWind:film()?.windLevel??0});
 const adaptive=!mobile&&profile()==='auto';
 // Long pauses and tab restores are not a rendering benchmark. A single
 // shader compile can contribute only a small part of one sampling window.
 frameSpan+=adaptive?Math.min(elapsed,.32):elapsed;frameCount++;
 if(frameSpan>(adaptive?1.35:2.3)){
  fps=frameCount/frameSpan;
  if(mobile&&profile()==='auto'){
   let q=stage.quality;
   // Submission time is a heuristic, not a blocking GPU timer.
   const busy=submitMs/frameCount>23;
   slowPeriods=fps<26?slowPeriods+1:0;
   stablePeriods=fps>29&&submitMs/frameCount<22?stablePeriods+1:0;
   if(slowPeriods>=2){
    q=Math.max(stage.constrained?.68:busy?.76:.64,q-(busy?.055:.10));
    q=Math.min(q,stage.quality);slowPeriods=0
   }else if(stablePeriods>=4){q=Math.min(1,q+.05);stablePeriods=0}
   if(q!==stage.quality){stage.quality=q;stage.resize()}
  }else if(adaptive&&stage.desktopPerformance(fps)){
   graphicsReadout()
  }
  submitMs=frameCount=frameSpan=0
 }
}
function frame(now){
 try{tick(now)}catch(e){failed(e)}
 requestAnimationFrame(frame)
}
// If element fullscreen is unavailable, the button still explains the browser fallback.
if(mobile){
 $('#touchSetting').parentElement.hidden=true;
 $('#touchSetting').checked=true;
 $('#showKeys').parentElement.hidden=true;
}
if(mobile)phoneUI=phoneView({pause,clear:()=>keys.clear(),refresh:refreshSize});
if(mobile)mobileControls({action,keys,getState:()=>state,getStage:()=>stage,getSim:()=>sim,stereo,prefs});
pauseContext=installBugContext($('#settings footer'),()=>state==='menu'&&sim?{
 build,metres:sim.progress,chapters:CHAPTERS,automatic:sim.automatic,irkutsk:sim.irkutsk,winter:sim.winter,quality:profile()
}:null);
installAuthorLinks();
snow(prefs.snow);applySettings();setMode('home');requestAnimationFrame(frame);



// On a cold CDN/iframe load the HTML can appear before module listeners exist.
const launchButton=document.getElementById('start');document.getElementById('boot-label').textContent='Поехали';launchButton.removeAttribute('aria-busy');launchButton.disabled=false;
