// The existing frame loop calls departureSky.update() only while home is active.
import {clockText,localMinute,timeOfDay} from './trip-clock.js';
const get=id=>document.getElementById(id);
const state=()=>document.body.dataset.state;
const fixed=v=>v.toFixed(4);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const weak=(navigator.hardwareConcurrency||8)<=4 || (navigator.deviceMemory||8)<=4 || navigator.connection?.saveData;
const frameRate=24;
function landscape(){
 const root=get('menuArt'),find=s=>root.querySelector(s),frame=find('.framing');
 const fold=find('.fold'),alto=find('.alto'),mist=find('.mist');
 const glass=find('.glass-light i'),warm=find('.warm'),cool=find('.cool'),shadow=find('.cast');
 const car=find('.sedan'),wheels=[...root.querySelectorAll('.hub')];
 // Periods in viewport widths match CSS background-size. Near planes overhang
 // the crop by at least the full pattern width, including camera travel.
 const road=[['.verge',.5,.74],['.rails',.133,.83],['.asphalt',.5,1],['.markings',.25,1.04],['.grasses',.5,1.59]]
  .map(([key,width,rate])=>[find(key),width,rate]);
 const actors=[['.pine',3.43,.57,.45],['.birch',3.97,.64,2.88],['.small',3.43,.57,.23],['.pole',1.87,.78,1.74]]
  .map(([key,period,rate,phase])=>[find(key),period,rate,phase]);
 let last=null,elapsed=0,previous=-1,still=true,carWidth=.28,width=1,height=1;
 function measure(){
  // Don't sample layout every frame. The width is the physical scale of the
  // shot. Narrower cars on wide displays also cover fewer pixels a second.
  width=Math.max(1,innerWidth);height=Math.max(1,innerHeight);
  if(state()==='home')carWidth=car.offsetWidth/width||.28;
 }
 function reset(){
  for(const node of [root,car,frame,alto,mist,glass,warm,cool,shadow,...wheels,...road.map(x=>x[0]),...actors.map(x=>x[0])])node.style.transform='';
  fold.style.opacity='';
  frame.style.visibility='';
  root.classList.remove('moving');
  elapsed=0;last=null;previous=-1;
 }
 function policy(){
  still=!!(weak||reduced.matches||get('quality').querySelector('input:checked')?.value==='low');
  if(still)reset();else if(state()==='home'){measure();root.classList.add('moving')}
 }
 function mode(){
  last=null;
  if(state()==='home')policy();
  else if(state()==='loading')reset();
 }
 reduced.addEventListener?.('change',policy);
 document.addEventListener('visibilitychange',()=>{last=null});
 window.addEventListener('resize',measure);
 get('quality').addEventListener('change',policy);
 new MutationObserver(mode).observe(document.body,{attributes:true,attributeFilter:['data-state']});
 queueMicrotask(policy);
 const move=(node,v,lift=0)=>node.style.transform='translate3d('+fixed(v*100)+'vw,'+lift+'px,0)';
 function update(){
  if(still||document.hidden||get('achievements')?.open){last=null;return}
  const now=performance.now();
  if(last!==null)elapsed+=Math.min(.1,(now-last)/1000);
  last=now;
  const n=Math.floor(elapsed*frameRate+1e-6);
  if(n===previous)return;
  previous=n;
  const t=n/frameRate,sin=Math.sin;
  const path=3.42*t+.038*sin(.71*t);
  const metresOnScreen=path*carWidth;
  // Handheld motion belongs to the car and roadside only.
  const pan=.0013*sin(1.7*t)+.0006*sin(3.2*t)+.00024*sin(7.7*t);
  const lift=Math.round(height*(.0016*sin(2.07*t)+.00072*sin(4.23*t)+.00033*sin(10.49*t)));
  move(alto,.027*sin(.25*t));
  move(mist,.036*sin(.33*t));
  fold.style.opacity=fixed(.5+.39*sin(1.26*t)+.095*sin(1.89*t));
  // Under the stationary glass mask only the distant panorama moves.
  glass.style.transform='translate3d('+fixed(12*sin(.84*t))+'%,0,0)';
  move(shadow,((metresOnScreen*.81+.02)%1.87)-.52,lift);
  move(warm,(metresOnScreen*1.93+2.55)%3.28-.9,lift);
  move(cool,(metresOnScreen*1.68+.21)%3.71-.85,lift);
  if(metresOnScreen<.79)move(frame,metresOnScreen*.76+pan,lift);
  else if(frame.style.visibility!=='hidden')frame.style.visibility='hidden';
  for(const [tree,period,speed,phase] of actors){
   move(tree,(metresOnScreen*speed+phase)%period-.43+pan,lift);
  }
  for(const [node,period,speed] of road)move(node,(metresOnScreen*speed)%period+pan,lift);
  // A low-amplitude camera sway, separate from the suspension. UI stays fixed.
  const roll=.061*sin(1.77*t)+.023*sin(3.13*t);
  const drift=.059*sin(.75*t)-.022*sin(1.37*t);
  const bounce=.3*sin(6.6*t)+.21*sin(10.8*t)+.14*sin(16.1*t);
  car.style.transform='translate3d('+fixed((drift*carWidth+pan)*width)+'px,'+fixed(lift+bounce*width*carWidth/300)+'px,0) rotate('+fixed(roll+.07*sin(5.2*t))+'deg)';
  // Rolling radius in the 1200 px orthographic render. Negative rotation
  // corresponds to leftward travel. Keep the hub and tread on the same axis.
  const angle=-(path-drift)*1200/83.286;
  for(const wheel of wheels)wheel.style.transform='rotate('+fixed(angle%(2*Math.PI))+'rad)';
 }
 return update;
}

const pressed=(button,active)=>button.setAttribute('aria-pressed',String(active));
const trigger=(node,type)=>node.dispatchEvent(new Event(type,{bubbles:true}));
function wire(home){
 const settings=get('settings'),dialog=get('modal'),hour=get('gameHour'),device=get('useDevice');
 const ranges=[...document.querySelectorAll('#settings input[type=range],#home input[type=range]')];
 const fill=node=>node.style.setProperty('--filled',100*(node.value-node.min)/(node.max-node.min)+'%');
 const syncClock=()=>{
  const minute=+hour.value;
  get('gamePhase').textContent=timeOfDay(minute,get('season').value==='winter').period;
  hour.setAttribute('aria-valuetext',clockText(minute));
  pressed(get('currentTime'),state()==='help'&&device.getAttribute('aria-pressed')==='true');
 };
 function sync(){
  for(const range of ranges)fill(range);
  syncClock();
 }
 get('currentTime').onclick=()=>{
  if(state()==='menu'){hour.value=Math.floor(localMinute());trigger(hour,'input')}
  else {
   device.click();hour.value=get('departureTime').value;
   get('gameHourText').textContent=clockText(+hour.value);
  }
  sync();
 };
 // All values still flow through the game's input/change listeners.
 for(const node of [settings,home]){
  node.addEventListener('input',e=>{if(e.target.type==='range')fill(e.target);if(e.target===hour)syncClock()});
  node.addEventListener('change',sync);
 }
 get('homeBack').onclick=()=>get('close').click();
 get('immersion').onclick=()=>get('full').click();
 const close=get('close');
 let opener,entryOpener=null,wasEntry=false;
 home.addEventListener('click',e=>{opener=e.target.closest('button')},true);
 function mode(){
  const view=state(),entry=document.body.dataset.entry;
  home.inert=view!=='home'||!!entry;
  close.setAttribute('aria-label',view==='help'?'Назад':'Закрыть');
  // The match-cut intentionally preserves visual home during real loading.
  // Never give its transparent controls focus until the entry is cancelled.
  if(entry){
   const cancel=get('entryCancel');
   if(!wasEntry){
    wasEntry=true;entryOpener=opener;
    if(entry==='loading'&&cancel&&!get('loading').hidden)cancel.focus({preventScroll:true});
   }
   if(entry==='cut'&&cancel){cancel.tabIndex=-1;if(document.activeElement===cancel)cancel.blur()}
   return;
  }
  if(wasEntry){
   wasEntry=false;const target=entryOpener;entryOpener=null;opener=null;
   if(view==='home'){
    sync();
    const focus=target?.isConnected&&!target.hidden&&!target.disabled&&target.getClientRects().length?target:get('start');
    focus.focus({preventScroll:true});
    return;
   }
  }
  if(view==='help'||view==='menu'||view==='map'){
   sync();dialog.scrollTop=0;
   if(view!=='map')settings.scrollTop=0;
   if(document.activeElement===document.body)close.focus({preventScroll:true});
  }else if(view==='home'){
   sync();
   if(opener&&['homeHelp','homeMap','homeSound'].includes(opener.id))opener.focus({preventScroll:true});
   opener=null;
  }
 }
 new MutationObserver(mode).observe(document.body,{attributes:true,attributeFilter:['data-state','data-entry']});
 new MutationObserver(sync).observe(get('chosenTime'),{childList:true});
 dialog.addEventListener('keydown',e=>{
  if(e.key!=='Tab')return;
  const list=[...dialog.querySelectorAll('button:not(:disabled),input:not(:disabled),a[href],select:not(:disabled),summary')]
    .filter(node=>node.tabIndex>=0&&node.getClientRects().length);
  const a=list[0],b=list.at(-1);
  if(e.shiftKey&&e.target===a){e.preventDefault();b.focus()}
  if(!e.shiftKey&&e.target===b){e.preventDefault();a.focus()}
 });
 queueMicrotask(mode);
}

export function departureSky(home){
 wire(home);
 const update=landscape();
 return {set(){},update};
}
