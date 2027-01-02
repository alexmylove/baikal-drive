import {createCard,beginPixels,pixelStep,display} from './ticket-gallery.js';
import {snapshot,stillValid,photoSizes,buildPhoto,submit,pollRead,freeRead,warm,releaseBuild,disposeWarm} from './ticket-capture.js?v=r107-readback-guard';
import {NOTICE_DELAY,MIN_RENDER_GAP,nextPhotoAction,boundedItems,activate,frameHealth} from './ticket-budget.js';
import {sites} from './speed-camera-data.js';
import {Gate} from './speed-camera-gate.js';
import {TicketWorkerClient,MAX_PHOTO_LATE} from './ticket-worker-client.js';
import {workerSizes} from './ticket-worker-data.js';

function installCSS(){if(document.getElementById('bd-ticket-style'))return;const el=document.createElement('link');el.id='bd-ticket-style';el.rel='stylesheet';el.href=new URL('./speed-cameras.css?v=r273-folded-radio',import.meta.url);document.head.append(el)}
export class SpeedCameras{
 constructor(stage,shutter=()=>{}){
  this.stage=stage;this.gate=new Gate(sites);this.serial=0;this.ticketed=0;this.frames=0;this.active=null;this.pending=null;this.notices=[];this.overflow=null;this.callback=null;this.shutter=shutter;this.lastTick=0;this.gap=16;this.good=0;this.lastGap=Infinity;this.lastShown=-Infinity;this.lastProp=NaN;this.shown=null;this.workerPhotos=new TicketWorkerClient(stage);
  this.suspended=false;this.pumpToken=0;this.hideToken=0;this.hideAt=0;this.hideRemaining=0;
  installCSS();
  this.onLoss=()=>{this.discontinuity();this.workerPhotos.stop();disposeWarm(this.stage)};this.onHide=()=>{if(document.hidden)this.suspend();else if(document.body.dataset.state==='play')this.resume()};stage.renderer.domElement.addEventListener('webglcontextlost',this.onLoss);document.addEventListener('visibilitychange',this.onHide);
 }
 get busy(){return !!(this.active||this.pending||this.overflow||this.notices.length)}
 async prepare(){try{if(!await this.workerPhotos.prepare())await warm(this.stage);else disposeWarm(this.stage)}catch{}}
 // UI pauses are not a trip discontinuity. Preserve genuine event IDs,
 // already captured views and bounded worker jobs; only suspend gameplay
 // sampling, main-thread capture and the visible expiry timer.
 cancelPump(){
  this.pumpToken++;
  if(this.callback!==null){if(this.idle)cancelIdleCallback(this.callback);else clearTimeout(this.callback)}
  this.callback=null
 }
 clearSampling(){
  this.gate.clear();this.lastTick=0;this.gap=16;this.good=0;this.lastGap=Infinity
 }
 suspend(){
  if(this.suspended)return;
  this.suspended=true;this.cancelPump();this.clearSampling();
  if(this.shown){
   this.hideRemaining=Math.max(0,this.hideAt-performance.now());
   this.hideToken++;clearTimeout(this.timer);this.timer=null;
   this.ui.card.hidden=true;this.ui.card.classList.remove('bd-ticket-flash')
  }
 }
 resume(){
  if(!this.suspended||document.hidden||document.body.dataset.state!=='play')return;
  this.suspended=false;this.clearSampling();
  const j=this.shown,now=performance.now();
  if(j&&this.ui){
   // Repaint the exact existing event with any views that arrived while
   // paused, without repeating its shutter, flash, charge or achievement.
   const remaining=this.hideRemaining;
   if(remaining>0){
    display(this.ui,j,j.event);
    if(j.submitMs)this.recordNotice(j,now,this.lastCapture?.elapsed);
    this.lastShown=now;this.flash(j);this.armHide(j,remaining)
   }else this.hide(j)
  }
  if(this.busy)this.schedule()
 }
 // A true relocation/session end/context loss discards old-location work
 // and closes actual image resources. A counted receipt remains counted.
 discontinuity(){
  this.serial++;this.cancelPump();this.clearSampling();
  freeRead(this.active?.read);freeRead(this.pending?.read);releaseBuild(this.active?.builder);releaseBuild(this.pending?.builder);
  for(const j of [this.active,this.pending,...this.notices,this.shown])this.releaseJob(j);this.workerPhotos.cancelAll();this.shown=null;
  this.active=this.pending=this.overflow=null;this.notices=[];this.lastShown=-Infinity;
  if(this.ui){this.ui.card.hidden=true;this.ui.card.classList.remove('bd-ticket-flash')}
  this.hideToken++;clearTimeout(this.timer);this.timer=null;this.hideAt=this.hideRemaining=0
 }
 tick(playing){
  const sim=this.stage.sim;
  if(!playing||this.suspended||document.hidden){this.gate.clear();return}
  const e=this.gate.sample(sim,!this.stage.walk.active),now=performance.now();
  if(this.lastTick&&now-this.lastTick>=4){this.lastGap=now-this.lastTick;this.gap=.7*this.gap+.3*Math.min(250,this.lastGap);this.good=this.lastGap<=43?Math.min(6,this.good+1):0}
  this.lastTick=now;
  if(e&&!document.hidden){
   this.ticketed++;window.dispatchEvent(new CustomEvent('baikal:speed-fine',{detail:{site:e.site.id,amount:e.amount,eventId:e.eventId,kph:e.kph,posted:e.posted,excess:e.excess}}));
   const job={event:e,created:now,activeAt:null,deadline:Infinity,nextRender:Infinity,index:0,photos:[null,null,null],sizes:null,shot:null,builder:null,cams:null,read:null,pixels:null,crop:null,finished:false,slow:false,submitMs:[],readMs:[],pixelMs:0,buildMs:0};
   // Bound to one active + one waiting event; capture only while the exact
   // violation pose is still available. A third event gets metadata only.
   job.serial=this.serial;
   // An idle callback may still be waiting after the worker completed.
   // Promote only a finished roll. No rendering, pixel work or reads here.
   const head=this.active;
   if(head&&this.pending&&this.notices.length+(this.shown?1:0)<3){
    if(head.finished)this.enqueueFinished(head,now);
    else if(head.workerMode&&!head.workerPending)this.finish(head,now)
   }
   if(!this.active||!this.pending){
    // Worker snapshot is packed matrices/refs only. Do not lose a real
    // violation just because the current gameplay RAF isn't fast enough.
    job.workerPending=true;
    job.workerMode=this.workerPhotos.capture(e,m=>this.workerFrame(job,m),m=>this.workerDone(job,m));
    if(job.workerMode)job.sizes=workerSizes(this.stage);
    else{job.workerPending=false;try{job.shot=snapshot(this.stage,e)}catch{}}
   }
   const q=boundedItems(this.active,this.pending,job);this.active=q.active;this.pending=q.pending;if(this.active===job)activate(job,now);if(q.overflow)this.overflow={event:q.overflow,created:now};
  }
  if(playing&&!document.hidden&&this.busy)this.schedule()
 }
 schedule(){
  if(this.callback!==null||this.suspended||document.hidden)return;
  const serial=this.serial,token=++this.pumpToken,cb=d=>{
   if(token!==this.pumpToken)return;
   this.callback=null;
   if(serial!==this.serial||this.suspended||document.hidden||document.body.dataset.state!=='play')return;
   this.pump(performance.now(),d)
  };
  // Fallback timers may only expire/present metadata and poll an already
  // submitted fence; they can never authorize a photo render.
  this.idle=typeof requestIdleCallback==='function';this.callback=this.idle?requestIdleCallback(cb,{timeout:90}):setTimeout(()=>cb(null),40)
 }
 slack(deadline){
  return !!deadline&&!deadline.didTimeout&&deadline.timeRemaining()>5&&frameHealth(this.gap,this.good,this.lastGap,performance.now()-this.lastTick)
 }
 finish(j,now){
  freeRead(j.read);
  if(!j.workerMode)j.sceneCount=j.builder?{car:j.builder.shot.nodes.length,world:j.builder.worldCount,tri:j.builder.shot.tri+j.builder.worldTri}:null;
  releaseBuild(j.builder);j.read=j.pixels=j.builder=j.shot=j.cams=null;j.finished=true;
  this.enqueueFinished(j,now)
 }
 enqueueFinished(j,now){
  // Three gallery slots including the visible card. Before the first
  // toast, use its vacant slot instead of holding a finished job active.
  if(this.notices.length+(this.shown?1:0)>=3)return;
  this.notices.push(j);
  this.active=this.pending;this.pending=null;if(this.active)activate(this.active,now)
 }
 present(now){
  if(this.suspended||document.hidden||document.body.dataset.state!=='play')return;
  const n=this.notices[0];
  if(now-this.lastShown<1600)return;
  // Keep at most the existing active gallery until its actual frames arrive
  // or its bounded photo lifetime ends; don't cancel it with the next toast.
  if(this.shown?.workerPending&&now<this.shown.created+MAX_PHOTO_LATE+300)return;
  if(this.shown?.readyAt&&now-this.shown.readyAt<2000)return;
  const older=this.overflow&&(!n||this.overflow.created<n.created);
  if(!older&&n&&now>=n.created+NOTICE_DELAY){
   this.notices.shift();this.lastShown=now;
   this.recordNotice(n,now);
   this.show(n,n.event)
  }else if(older&&now>=this.overflow.created+NOTICE_DELAY){
   const q=this.overflow;this.overflow=null;this.lastShown=now;this.show({event:q.event,created:q.created,photos:[],sizes:photoSizes(this.stage,true)},q.event)
  }
 }
 pump(now,deadline){
  if(this.suspended||document.hidden||document.body.dataset.state!=='play')return;
  const j=this.active,safe=()=>this.slack(deadline);
  if(j){
   if(j.finished){this.present(now);this.enqueueFinished(j,now);return}
   if(j.workerMode){if(!j.workerPending||now>=j.created+NOTICE_DELAY-35)this.finish(j,now);this.present(now);return}
   if(!j.sizes){
    j.slow=this.gap>35||this.stage.compact||this.stage.eco||this.stage.style==='low';j.sizes=photoSizes(this.stage,j.slow)
   }
   try{
    const action=nextPhotoAction(j,now,safe());
    if(action==='finish')this.finish(j,now);
    else if(action==='poll'){
     const t=performance.now(),raw=pollRead(j.read,safe);if(raw)j.readMs.push(performance.now()-t);
     if(raw===false){freeRead(j.read);j.read=null;j.index++;j.nextRender=now+MIN_RENDER_GAP}
     else if(raw){const p=j.read;freeRead(p);j.read=null;j.pixels=beginPixels(raw,p.w,p.h)}
    }else if(action==='pixels'&&safe()){
     const t=performance.now(),frame=pixelStep(j.pixels);j.pixelMs=Math.max(j.pixelMs,performance.now()-t);
     if(frame){j.photos[j.index++]=frame;j.pixels=null;j.nextRender=now+MIN_RENDER_GAP}
    }else if(action==='build'&&safe()){
     if(!stillValid(this.stage,j.shot))this.finish(j,now);
     else{const t=performance.now(),status=buildPhoto(this.stage,j,safe);j.buildMs=Math.max(j.buildMs,performance.now()-t);if(status==='failed')this.finish(j,now)}
    }else if(action==='render'&&safe()){
     if(!stillValid(this.stage,j.shot))this.finish(j,now);
     else if(safe()){
      // No full-world traversal, no call from the gameplay RAF, no
      // deadline.didTimeout bypass. Only bounded prewarmed proxy scene.
      const t=performance.now(),read=submit(this.stage,j,j.index,safe);if(read===undefined)return;j.read=read;this.frames+=j.read?1:0;
      if(j.read){if(j.index===0)j.crop=j.read.crop}
      else{j.index++;j.nextRender=now+MIN_RENDER_GAP}
      const ms=performance.now()-t;j.submitMs.push(ms);
      // Stop after a surprising submission; do not make a slow frame
      // worse by trying two further angles. Keep already obtained views.
      if(ms>30){j.slow=true;j.stopAfterFrame=true;this.good=0}
     }
    }
   }catch(e){this.finish(j,now);console.warn('Игровая камера: кадр пропущен',e?.message||e)}
  }
  this.present(now)
 }
 releaseJob(j){
  if(!j||j.released)return;j.released=true;
  this.workerPhotos.cancel(j.event?.eventId);
  for(const p of j.photos??[])p?.close?.()
 }
 workerFrame(j,m){
  if(j.serial!==this.serial||j.released){m.bitmap.close?.();return}
  j.photos[m.index]?.close?.();j.photos[m.index]=m.bitmap;if(m.crop){j.crop=m.crop;j.cropIndex=m.index}
  this.frames++;j.workerFrameMs??=[];j.workerFrameMs.push(m.elapsed);
  if(this.shown===j&&this.ui&&!this.suspended&&!document.hidden&&!this.ui.card.hidden&&document.body.dataset.state==='play'){
   display(this.ui,j,j.event);this.recordNotice(j,performance.now(),this.lastCapture?.elapsed)
  }
 }
 workerDone(j,m){
  if(j.serial!==this.serial||j.released)return;
  j.workerPending=false;j.workerResult=m;j.sceneCount=m.sceneCount??j.sceneCount;j.readyAt=performance.now();
  // A late completed gallery updates only its already-visible notice, never
  // issues a second fine, shutter, flash, charge or achievement event.
  if(this.shown===j&&this.ui){
   if(this.suspended){this.hideRemaining=8500}
   else if(!document.hidden&&!this.ui.card.hidden&&document.body.dataset.state==='play'){
    display(this.ui,j,j.event);this.recordNotice(j,performance.now(),this.lastCapture?.elapsed);this.armHide(j,8500)
   }
  }
 }
 recordNotice(j,now,firstElapsed){
  const m=j.workerResult;
  this.lastCapture={elapsed:firstElapsed??now-j.created,submitMs:j.submitMs.slice(),readMs:j.readMs.slice(),maxPixelMs:j.pixelMs,maxBuildMs:j.buildMs,
   photos:j.photos.filter(Boolean).length,slow:j.slow,sceneCount:j.sceneCount,worker:!!j.workerMode,backend:m?.backend??null,workerPending:!!j.workerPending,
   workerReason:m?.reason??(j.workerMode?null:this.workerPhotos.captureReason??this.workerPhotos.reason),workerAttempts:m?.attempts??null,workerElapsed:m?.elapsed??null,workerShotMs:j.workerFrameMs??[],mainRecordMs:m?.recordMs??null,mainMaxSliceMs:m?.maxSliceMs??null,mainMaxSliceBytes:m?.maxSliceBytes??null,photoReadyElapsed:m?.elapsed??null}
 }
 hide(j){
  if(this.shown!==j)return;
  this.hideToken++;clearTimeout(this.timer);this.timer=null;this.hideAt=this.hideRemaining=0;
  this.ui.card.hidden=true;this.ui.card.classList.remove('bd-ticket-flash');
  this.releaseJob(j);this.shown=null
 }
 armHide(j,ms){
  const token=++this.hideToken;clearTimeout(this.timer);this.hideRemaining=ms;this.hideAt=performance.now()+ms;
  if(this.suspended){this.timer=null;return}
  this.timer=setTimeout(()=>{if(token===this.hideToken&&!this.suspended)this.hide(j)},ms)
 }
 flash(j){
  if(j.flashShown)return;
  const serial=this.serial;
  requestAnimationFrame(()=>{
   if(serial!==this.serial||this.shown!==j||j.flashShown||this.suspended||document.hidden||this.ui.card.hidden)return;
   j.flashShown=true;this.ui.card.classList.add('bd-ticket-flash')
  })
 }
 show(j,e){
  if(this.shown&&this.shown!==j)this.releaseJob(this.shown);this.shown=j;
  const ui=this.ui??=createCard();
  display(ui,j,e);ui.card.classList.remove('bd-ticket-flash');
  this.flash(j);
  try{this.shutter()}catch{}
  this.armHide(j,j.workerPending?Math.max(8500,MAX_PHOTO_LATE+500-(performance.now()-j.created)):8500)
 }
 dispose(){this.discontinuity();this.workerPhotos.stop();disposeWarm(this.stage);this.stage.renderer.domElement.removeEventListener('webglcontextlost',this.onLoss);document.removeEventListener('visibilitychange',this.onHide);this.ui?.card.remove()}
}
