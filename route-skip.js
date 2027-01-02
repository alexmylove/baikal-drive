import {CHAPTERS,FINISH,width} from './route.js';

// A quick leg is an optional relocation between existing map waypoints.
// Start at the mapped entrance to the tract, and end well before the first
// view of the Angara / Listvyanka story. Short gaps are intentionally driven.
export const TRACT_START=10745;
export const TRACT_END=63320;
export const MIN_LEG=1000;
export const LEG_TARGETS=CHAPTERS.filter(([s])=>s>=13242&&s<=TRACT_END);
const kmFmt=new Intl.NumberFormat('ru-RU',{minimumFractionDigits:1,maximumFractionDigits:1});
export const routeKm=m=>kmFmt.format(Math.max(0,m)/1000)+' км';
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
export function nextLeg(sim){
 if(!sim||sim.completed||sim.arrived||sim.parking||sim.refueling||sim.flooded||sim.car?.overturned||sim.totaled||sim.damageState?.wheelMask||!sim.engine||sim.fuel<=0)return null;
 const s=sim.progress;
 if(!Number.isFinite(s)||s<TRACT_START-.1||s>=TRACT_END||!sim.p||!Number.isFinite(sim.p.d))return null;
 const lane=width(s);
 // Don't present a route shortcut as a recovery tool in the forest,
 // a side road or the opposing carriageway.
 if(sim.p.d<lane.c-.5||sim.p.d>lane.r+.5)return null;
 const to=LEG_TARGETS.find(([station])=>station>s+1);
 if(!to||to[0]-s<MIN_LEG)return null;
 return {from:s,to:to[0],name:to[1],metres:to[0]-s};
}

// Place a small card only in vacant HUD space. On a short/mobile screen it
// can move just right of the folded/expanded car controls. No permanent HUD
// node gets moved, shrunk, hidden, or covered by the new notification.
export function freeSlot(view,rects,w,h,pad=10){
 const gap=8,edge=Math.max(8,pad),maxX=Math.min(view.width-w-edge,view.width*.62);
 if(maxX<edge||view.height-h-edge<edge)return null;
 const top=Math.max(edge,Math.min(view.height*.17,view.height-h-edge));
 const xs=[edge,...rects.map(r=>Math.ceil(r.right+gap))].filter(x=>x>=edge&&x<=maxX);
 const ys=[top,edge,...rects.map(r=>Math.ceil(r.bottom+gap))].filter(y=>y>=edge&&y+h<=view.height-edge);
 let winner=null;
 for(const x of xs)for(const y of ys){
  if(rects.some(r=>x<r.right+gap&&x+w>r.left-gap&&y<r.bottom+gap&&y+h>r.top-gap))continue;
  const cost=x+Math.abs(y-top)*.34;
  if(!winner||cost<winner.cost)winner={x,y,cost};
 }
 return winner?{x:winner.x,y:winner.y}:null;
}
const blockers=['.destination','#keyCard','#jump','#map-box','.meter','#tools','#subtitle','#note','#recoveryHints','#routeAction','.steer-pad','.pedal-pad','#dash','#marker','#authorLinks','.ach-toast','.bd-ticket-card'];
function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el}
export class RouteJourney {
 constructor(hud,read,relocate){
  this.hud=hud;this.read=read;this.relocate=relocate;this.mapUntil=0;this.nextUpdate=0;this.busy=false;this.choice=null;
  this.el=node('aside','route-journey');
  this.el.id='routeJourney';this.el.hidden=true;this.el.setAttribute('aria-label','Путь до Байкала');
  this.heading=node('p','journey-heading','');this.heading.setAttribute('role','status');this.detail=node('p','journey-detail','');
  this.strip=node('div','journey-strip');this.strip.setAttribute('role','img');
  const ticks=CHAPTERS.filter(([s],i)=>i===0||[11329,30260,47189,63320,FINISH].includes(s));
  for(const [s] of ticks){const tick=node('i','journey-tick');tick.style.left=(s/FINISH*100)+'%';tick.setAttribute('aria-hidden','true');this.strip.append(tick)}
  this.dot=node('i','journey-dot');this.dot.setAttribute('aria-hidden','true');this.strip.append(this.dot);
  this.ends=node('div','journey-ends');this.ends.append(node('span','','Иркутск'),node('span','','Байкал'));
  this.btn=node('button','journey-skip');this.btn.type='button';this.btn.setAttribute('aria-keyshortcuts','9');this.btn.setAttribute('aria-describedby','journeyDetail');
  this.detail.id='journeyDetail';
  this.mobile=document.documentElement.hasAttribute('data-mobile');
  const label=node('span','','Пропустить участок');const k=node('kbd','','9');k.setAttribute('aria-hidden','true');this.btn.append(label,k);
  this.el.append(this.heading,this.detail,this.strip,this.ends,this.btn);hud.append(this.el);
  this.btn.addEventListener('click',()=>this.skip());
  // 9 is unassigned in the existing game. One press only; never consume
  // typing, modal keyboard navigation, shortcuts or keys outside the HUD.
  window.addEventListener('keydown',e=>{
   if(e.code!=='Digit9'&&(e.code!=='Numpad9'||e.key==='PageUp'))return;
   if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target instanceof Element&&(e.target.closest('input,textarea,select,[contenteditable=true],dialog[open]')))return;
   if(this.skip()){e.preventDefault();e.stopImmediatePropagation()}
  },true);
  window.addEventListener('resize',()=>{this.nextUpdate=0});
 }
 showMap(s,skipped=0,now=performance.now()){
  this.skipped=Number.isFinite(skipped)?Math.max(0,skipped):0;
  this.mapUntil=now+6200;this.nextUpdate=0;
 }
 skip(){
  const {sim,available}=this.read();
  if(!available||this.busy||this.el.hidden||this.el.dataset.shown!=='1'||this.el.dataset.kind!=='offer')return false;
  const fresh=nextLeg(sim);
  if(!fresh||!this.choice||fresh.to!==this.choice.to)return false;
  this.busy=true;this.choice=null;this.btn.disabled=true;this.hide(true);
  const done=()=>{this.busy=false;this.btn.disabled=false;this.nextUpdate=0};
  try{Promise.resolve(this.relocate(fresh)).then(done,done)}
  catch(err){done();throw err}
  return true;
 }
 hide(immediate=false){
  this.el.dataset.shown='0';this.el.style.pointerEvents='none';this.btn.disabled=true;
  if(immediate){this.el.hidden=true;this.hideAt=0}
  else if(!this.hideAt)this.hideAt=performance.now()+360;
 }
 layout(){
  const root=this.hud.getBoundingClientRect();
  const actual=[...document.querySelectorAll(blockers.join(','))].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>{const r=e.getBoundingClientRect();return {left:r.left-root.left,right:r.right-root.left,top:r.top-root.top,bottom:r.bottom-root.top}}).filter(r=>r.right-r.left>0&&r.bottom-r.top>0);
  const W=root.width,H=root.height;
  const layoutKey=JSON.stringify([W,H,this.el.dataset.kind,this.heading.textContent,this.detail.textContent,actual.map(r=>Object.values(r).map(Math.round))]);
  if(layoutKey===this.layoutKey)return this.layoutFit;
  this.layoutKey=layoutKey;this.layoutFit=false;
  const anchor=document.querySelector('#distance')?.getBoundingClientRect();
  const compact=this.mobile&&this.el.dataset.kind==='map';
  const margin=anchor&&anchor.left>=root.left?(compact?Math.max(8,anchor.left-root.left):Math.min(24,Math.max(8,anchor.left-root.left))):10;
  // Fit the compact counter to its measured text. Keep the existing desktop
  // widths and free-slot collision search for every other journey prompt.
  let sizes;
  if(compact){this.el.style.width='max-content';sizes=[Math.ceil(this.el.getBoundingClientRect().width)]}
  else sizes=[Math.min(252,Math.round(W*.38)),Math.min(216,Math.round(W*.36)),Math.min(184,Math.round(W*.34)),164].filter((n,i,a)=>n>=150&&a.indexOf(n)===i);
  for(const w of sizes){
   if(this.el.style.width!==w+'px')this.el.style.width=w+'px';
   const h=this.el.getBoundingClientRect().height,spot=freeSlot({width:W,height:H},actual,w,h,margin);
   if(!spot)continue;
   this.el.style.left=spot.x+'px';this.el.style.top=spot.y+'px';this.layoutFit=true;return true
  }
  return false
 }
 update(now=performance.now()){
  if(now<this.nextUpdate)return;this.nextUpdate=now+250;
  const {sim,available}=this.read();
  if(!available||!sim||this.busy){this.choice=null;this.hide(true);return}
  const map=now<this.mapUntil;
  const choice=map?null:nextLeg(sim);this.choice=choice;
  if(!map&&!choice){
   if(this.hideAt&&now>=this.hideAt){this.el.hidden=true;this.hideAt=0}
   if(!this.el.hidden)this.hide();return
  }
  this.el.hidden=false;this.hideAt=0;
  const kind=map?'map':'offer';this.el.dataset.kind=kind;
  if(this.mobile&&map!==this.detail.hasAttribute('role')){if(map)this.detail.setAttribute('role','status');else this.detail.removeAttribute('role')}
  this.strip.hidden=this.ends.hidden=!map;this.btn.hidden=map;
  if(map){
   const m=clamp(Number.isFinite(sim.progress)?sim.progress:0,0,FINISH);
   if(this.heading.textContent!=='Дорога на Байкал')this.heading.textContent='Дорога на Байкал';
   const detail=this.mobile?kmFmt.format(m/1000)+' из '+routeKm(FINISH):'Сейчас '+routeKm(m)+' из '+routeKm(FINISH)+(this.skipped?' · пропущено '+routeKm(this.skipped):'');if(this.detail.textContent!==detail)this.detail.textContent=detail;
   this.dot.style.left=(m/FINISH*100)+'%';
   this.strip.setAttribute('aria-label','Текущая отметка '+routeKm(m)+' из '+routeKm(FINISH)+'. Это положение на маршруте, не пройденный пробег.');
  }else{
   if(this.heading.textContent!=='Длинный участок можно пропустить')this.heading.textContent='Длинный участок можно пропустить';
   const detail='Следующая точка: '+choice.name+' (пропустишь '+routeKm(choice.metres)+' пути)';if(this.detail.textContent!==detail)this.detail.textContent=detail;
   this.btn.title='Переместиться к следующей точке карты (9)';
  }
  if(!this.layout()){this.hide(true);return}
  this.el.style.pointerEvents='none';this.btn.disabled=map;
  if(this.el.dataset.shown!=='1'){
   // Resolve the initial opacity after unhiding to make the entrance fade.
   this.el.dataset.shown='0';void this.el.offsetHeight;this.el.dataset.shown='1';
  }
 }
}
