// Local trial: the final approach receives its own reversible optical matte.
// This controller never owns input, simulation, music, or the film's clock.
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const smooth=u=>{u=clamp(u);return u*u*(3-2*u)};
const mix=(a,b,u)=>a+(b-a)*u;
const live=m=>m==='play'||m==='arrived'||m==='walk';
const HUD='#distance,#shortcuts,#map-box,.meter,#marker,#authorLinks,#footSmoke,#footOut,#footCamera';
const TOOL='#tools';
const FINAL_MATTE=.116; // #shoreFilm's existing relative matte (each edge).
// The same final matte is used as soon as the last scenic section starts.

export class ApproachFilm {
 constructor(prefs,store,scene,radio){
  this.prefs=prefs;this.store=store;this.scene=scene;this.radio=radio;
  this.age=0;this.ui=0;this.matte=0;this.wait=0;this.revealUntil=0;
  this.modeName='home';this.finishedVisit=false;this.inFilm=false;
  this.reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('./approach-film.css?v=r107-letterbox1',import.meta.url);document.head.append(css);
  const matte=this.overlay=document.createElement('div');matte.id='approachMatte';matte.setAttribute('aria-hidden','true');matte.hidden=true;
  document.getElementById('glass').after(matte);
  // Reversible experiment setting, no duplicate control handling or index markup.
  const row=document.createElement('label');row.className='approach-option';row.htmlFor='approachCinematic';
  const title=document.createElement('span');title.textContent='Кинорежим у Байкала';
  const input=this.setting=document.createElement('input');input.type='checkbox';input.id='approachCinematic';input.checked=this.enabled;
  input.title='Кинематографические чёрные поля и скрытие интерфейса в конце поездки';
  row.append(title,input);
  document.querySelector('#gamePanel .trip-grid .options')?.append(row);
  input.addEventListener('change',()=>{prefs.approachFilm=input.checked;store();if(!input.checked)this.reset()});
  // Invisible controls never steal a pointer. Focus, or a mouse near an edge,
  // wakes them without intercepting driving or camera input. Touch controls
  // never dissolve. Opening the radio is also an explicit request for UI.
  const reveal=()=>{if(this.age>0&&!this.inFilm)this.revealUntil=performance.now()+2400};
  document.addEventListener('focusin',e=>{if(e.target.closest?.(HUD+','+TOOL))reveal()});
  document.addEventListener('keydown',e=>{if(e.key==='Tab')reveal()},true);
  document.addEventListener('pointermove',e=>{
   if(e.pointerType!=='mouse'||document.pointerLockElement||!this.age)return;
   if(e.clientX<24||e.clientX>innerWidth-24||e.clientY<20||e.clientY>innerHeight-20||e.target.closest?.(TOOL))reveal()
  },{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.revealUntil=0});
  this.reduced.addEventListener?.('change',()=>{if(this.reduced.matches){this.ui=0;this.paint()}});
 }
 get enabled(){return this.prefs.approachFilm!==false}
 reset(){
  this.age=this.ui=this.matte=this.wait=0;this.revealUntil=0;this.paint()
 }
 mode(mode){
  const previous=this.modeName;this.modeName=mode;
  // Pause, map and historical overlays retain the existing picture crop.
  // Only a new load/home or explicit exit to free driving resets it.
  if(mode==='home'||mode==='loading'&&previous!=='menu'){this.finishedVisit=false;this.inFilm=false;this.reset()}
  if(this.setting)this.setting.checked=this.enabled
 }
 // Synchronous handoff: the old overlay is removed and the exact relative
 // height is installed into the modal in the same event, before paint.
 beginFilm(){
  this.inFilm=true;this.reset();return 1
 }
 endFilm(){
  this.inFilm=false;this.finishedVisit=true;this.reset()
 }
 leave(){
  // Explicit return to the car/free drive, or a successful road reset.
  // Do not immediately reopen the crop while still on the same shoreline.
  this.finishedVisit=true;this.reset()
 }
 paint(){
  const body=document.body,active=this.matte>.000001||this.ui>.000001;
  const key=active?`${this.matte.toFixed(6)}:${this.ui.toFixed(4)}`:'';
  if(key===this.lastVisual)return;this.lastVisual=key;
  this.overlay.hidden=!active;
  if(!active){
   delete body.dataset.approach;delete body.dataset.approachUi;
   body.style.removeProperty('--approach-matte');body.style.removeProperty('--cinema-matte');body.style.removeProperty('--approach-ui');body.style.removeProperty('--approach-tool');return
  }
  body.dataset.approach='';body.dataset.approachUi=this.ui>=.995?'hidden':'visible';
  body.style.setProperty('--cinema-matte',(this.matte*100).toFixed(4)+'dvh');
  body.style.setProperty('--approach-matte','var(--cinema-matte)');
  body.style.setProperty('--approach-ui',(1-this.ui).toFixed(4));
  body.style.setProperty('--approach-tool',mix(1,.24,this.ui).toFixed(4))
 }
 tick(dt){
  if(this.inFilm||!live(this.modeName)||document.hidden)return;
  if(!this.enabled){if(this.age||this.matte||this.ui)this.reset();return}
  const location=this.scene();
  if(!location){this.finishedVisit=false;this.wait=0}
  const r=this.radio;
  const wantsMusic=!!(r.running&&this.prefs.soundSetting&&(this.prefs.volume??.85)>0&&!r.lakeDeclined);
  const ready=r.lakeRadio&&r.deck?.track?.filename==='polar-afterglow.mp3'&&r.element.readyState>=2&&!r.element.paused;
  dt=clamp(Number(dt)||0,0,.1);
  if(location&&!this.finishedVisit&&!this.age)this.wait+=dt;
  // A disabled or declined radio does not disable the journey. A failed
  // decoder also cannot prevent the visual after a short bounded wait.
  const active=!!(location&&!this.finishedVisit&&(this.age>0||ready||!wantsMusic||this.wait>=6));
  this.age=active?Math.min(10,this.age+dt):Math.max(0,this.age-dt*9);
  const focus=document.activeElement?.closest?.(HUD+','+TOOL);
  const controls=this.modeName==='play'&&(!document.getElementById('dash')?.hidden||!document.getElementById('recoveryHints')?.hidden);
  const reveal=!!(focus||controls||performance.now()<this.revealUntil);
  const aim=active&&!reveal&&!this.reduced.matches?smooth((this.age-1)/8.5):0;
  const rate=aim>this.ui?1.8:4.6;
  this.ui+=clamp(aim-this.ui,-dt*rate,dt*rate);
  if(Math.abs(this.ui-aim)<.00001)this.ui=aim;
  // Static final crop, not coupled to control opacity or pause state.
  this.matte=active?FINAL_MATTE:0;
  this.paint()
 }
}
