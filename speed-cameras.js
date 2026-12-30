import * as T from 'three';
import {width} from './route.js';
import {createCard,beginPixels,pixelStep,display} from './ticket-gallery.js';
import {snapshot,stillValid,photoSizes,buildPhoto,submit,pollRead,freeRead,warm,releaseBuild,disposeWarm} from './ticket-capture.js';
import {NOTICE_DELAY,MIN_RENDER_GAP,nextPhotoAction,boundedItems,activate,frameHealth} from './ticket-budget.js';
import {sites} from './speed-camera-data.js';
import {visualOnly} from './road-camera-markers.js';
const mountedSites=[...sites,...visualOnly];
import {Gate} from './speed-camera-gate.js';
import {TicketWorkerClient,MAX_PHOTO_LATE} from './ticket-worker-client.js';
import {workerSizes} from './ticket-worker-data.js';

const temp=new T.Object3D(),white=new T.Color();
function installCSS(){if(document.getElementById('bd-ticket-style'))return;const el=document.createElement('link');el.id='bd-ticket-style';el.rel='stylesheet';el.href=new URL('./speed-cameras.css?v=r24-rc1',import.meta.url);document.head.append(el)}
export class SpeedCameras{
 constructor(stage,shutter=()=>{}){
  this.stage=stage;this.gate=new Gate(sites);this.serial=0;this.ticketed=0;this.frames=0;this.active=null;this.pending=null;this.notices=[];this.overflow=null;this.callback=null;this.shutter=shutter;this.lastTick=0;this.gap=16;this.good=0;this.lastGap=Infinity;this.lastShown=-Infinity;this.lastProp=NaN;this.shown=null;this.workerPhotos=new TicketWorkerClient(stage);
  this.geo=new T.BoxGeometry();this.mat=new T.MeshStandardMaterial({roughness:.82,metalness:.15});this.nodes=new Map();installCSS();
  this.onLoss=()=>{this.discontinuity();this.workerPhotos.stop();disposeWarm(this.stage)};this.onHide=()=>{if(document.hidden)this.discontinuity()};stage.renderer.domElement.addEventListener('webglcontextlost',this.onLoss);document.addEventListener('visibilitychange',this.onHide);
 }
 get busy(){return !!(this.active||this.pending||this.overflow||this.notices.length)}
 async prepare(){try{if(!await this.workerPhotos.prepare())await warm(this.stage);else disposeWarm(this.stage)}catch{}}
 discontinuity(){
  this.gate.clear();this.serial++;if(this.callback!==null){if(this.idle)cancelIdleCallback(this.callback);else clearTimeout(this.callback)}this.callback=null;
  freeRead(this.active?.read);freeRead(this.pending?.read);releaseBuild(this.active?.builder);releaseBuild(this.pending?.builder);
  for(const j of [this.active,this.pending,...this.notices,this.shown])this.releaseJob(j);this.workerPhotos.cancelAll();this.shown=null;
  this.active=this.pending=this.overflow=null;this.notices=[];this.lastTick=0;this.gap=16;this.good=0;this.lastGap=Infinity;this.lastShown=-Infinity;
  if(this.ui)this.ui.card.hidden=true;clearTimeout(this.timer)
 }
 // One batched mesh per physical pole, no frame work for distant poles. The actual
 // registry position may be a carriageway centre: move the prop, not the station, outside the lane.
 mount(site){
  const sim=this.stage.sim,r=sim.route,w=width(site.s),outer=w.tract?w.center-w.back/2:w.l;
  const lateral=site.d<(outer+w.r)/2?Math.min(site.d,outer-.85):Math.max(site.d,w.r+.85);
  const a=r.at(site.s,lateral),base=r.surface(a.x,a.z,undefined,site.s).height;
  return {x:a.x,y:Number.isFinite(base)?base:a.y,z:a.z,h:a.h,d:lateral}
 }
 props(s){
  if(Number.isFinite(this.lastProp)&&Math.abs(s-this.lastProp)<35)return;this.lastProp=s;
  for(const site of mountedSites){let entry=this.nodes.get(site.id);
   if(Math.abs(s-site.s)>210){if(entry)entry.visible=false;continue}
   if(entry){entry.visible=true;continue}
   const a=this.mount(site),sign=site.d<0?1:-1,m=new T.InstancedMesh(this.geo,this.mat,5);
   const cube=(i,x,y,z,sx,sy,sz,color)=>{temp.position.set(x,y,z);temp.rotation.set(0,0,0);temp.scale.set(sx,sy,sz);temp.updateMatrix();m.setMatrixAt(i,temp.matrix);m.setColorAt(i,white.setHex(color))};
   cube(0,0,2.7,0,.115,5.4,.115,0x697077);cube(1,sign*.39,5.22,0,.8,.10,.13,0x848a8f);cube(2,sign*.72,5.12,0,.36,.25,.49,0xc3c6c6);cube(3,sign*.72,5.12,.25,.26,.18,.025,0x242a2d);cube(4,sign*.72,5.12,-.25,.26,.18,.025,0x272b2c);
   m.name='BD059 · '+site.id;m.position.set(a.x,a.y,a.z);m.rotation.y=-a.h;m.computeBoundingSphere();this.stage.scene.add(m);this.nodes.set(site.id,m);
  }
 }
 tick(playing){
  const sim=this.stage.sim;this.props(sim.p.s);
  const e=this.gate.sample(sim,playing&&!this.stage.walk.active),now=performance.now();
  if(this.lastTick&&now-this.lastTick>=4){this.lastGap=now-this.lastTick;this.gap=.7*this.gap+.3*Math.min(250,this.lastGap);this.good=this.lastGap<=43?Math.min(6,this.good+1):0}
  this.lastTick=now;
  if(e&&!document.hidden){
   this.ticketed++;window.dispatchEvent(new CustomEvent('baikal:speed-fine',{detail:{site:e.site.id,amount:e.amount,eventId:e.eventId,kph:e.kph,posted:e.posted,excess:e.excess}}));
   const job={event:e,created:now,activeAt:null,deadline:Infinity,nextRender:Infinity,index:0,photos:[null,null,null],sizes:null,shot:null,builder:null,cams:null,read:null,pixels:null,crop:null,finished:false,slow:false,submitMs:[],readMs:[],pixelMs:0,buildMs:0};
   // Bound to one active + one waiting event; capture only while the exact
   // violation pose is still available. A third event gets metadata only.
   job.serial=this.serial;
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
  if(this.callback!==null)return;
  const serial=this.serial,cb=d=>{
   this.callback=null;
   if(serial!==this.serial||document.hidden||document.body.dataset.state!=='play')return;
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
  // Notice timing is independent of capture timing. Promote the next
  // physical event immediately instead of blocking it behind the 5s toast.
  this.notices.push(j);
  if(this.notices.length>2){const old=this.notices.shift();this.releaseJob(old);this.overflow={event:old.event,created:old.created}}
  this.active=this.pending;this.pending=null;if(this.active)activate(this.active,now)
 }
 present(now){
  const n=this.notices[0];
  if(now-this.lastShown<1600)return;
  // Keep at most the existing active gallery until its actual frames arrive
  // or its bounded photo lifetime ends; don't cancel it with the next toast.
  if(this.shown?.workerPending&&now<this.shown.created+MAX_PHOTO_LATE+300)return;
  if(this.shown?.readyAt&&now-this.shown.readyAt<2000)return;
  if(n&&now>=n.created+NOTICE_DELAY){
   this.notices.shift();this.lastShown=now;
   this.recordNotice(n,now);
   this.show(n,n.event)
  }else if(!n&&this.overflow&&now>=this.overflow.created+NOTICE_DELAY){
   const q=this.overflow;this.overflow=null;this.lastShown=now;this.show({photos:[],sizes:photoSizes(this.stage,true)},q.event)
  }
 }
 pump(now,deadline){
  const j=this.active,safe=()=>this.slack(deadline);
  if(j){
   if(j.workerMode){if(!j.workerPending||now>=j.created+NOTICE_DELAY-35)this.finish(j,now);this.present(now);return}
   if(!j.sizes){
    j.slow=this.gap>35||this.stage.compact||this.stage.eco||this.stage.style==='low';j.sizes=photoSizes(this.stage,j.slow)
   }
   try{
    const action=nextPhotoAction(j,now,safe());
    if(action==='finish')this.finish(j,now);
    else if(action==='poll'){
     const t=performance.now(),raw=pollRead(j.read);if(raw)j.readMs.push(performance.now()-t);
     if(raw===false){freeRead(j.read);j.read=null;j.index++;j.nextRender=now+MIN_RENDER_GAP}
     else if(raw){const p=j.read;freeRead(p);j.read=null;j.pixels=beginPixels(raw,p.w,p.h)}
    }else if(action==='pixels'){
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
  j.photos[m.index]?.close?.();j.photos[m.index]=m.bitmap;if(m.index===0)j.crop=m.crop;
  this.frames++;j.workerFrameMs??=[];j.workerFrameMs.push(m.elapsed);
  if(this.shown===j&&this.ui&&!this.ui.card.hidden&&document.body.dataset.state==='play'){
   display(this.ui,j,j.event);this.recordNotice(j,performance.now(),this.lastCapture?.elapsed)
  }
 }
 workerDone(j,m){
  if(j.serial!==this.serial||j.released)return;
  j.workerPending=false;j.workerResult=m;j.sceneCount=m.sceneCount??j.sceneCount;j.readyAt=performance.now();
  // A late completed gallery updates only its already-visible notice, never
  // issues a second fine, shutter, flash, charge or achievement event.
  if(this.shown===j&&this.ui&&!this.ui.card.hidden&&document.body.dataset.state==='play'){
   display(this.ui,j,j.event);this.recordNotice(j,performance.now(),this.lastCapture?.elapsed);this.armHide(j,8500)
  }
 }
 recordNotice(j,now,firstElapsed){
  const m=j.workerResult;
  this.lastCapture={elapsed:firstElapsed??now-j.created,submitMs:j.submitMs.slice(),readMs:j.readMs.slice(),maxPixelMs:j.pixelMs,maxBuildMs:j.buildMs,
   photos:j.photos.filter(Boolean).length,slow:j.slow,sceneCount:j.sceneCount,worker:!!j.workerMode,workerPending:!!j.workerPending,
   workerReason:m?.reason??(j.workerMode?null:this.workerPhotos.captureReason??this.workerPhotos.reason),workerAttempts:m?.attempts??null,workerElapsed:m?.elapsed??null,workerShotMs:j.workerFrameMs??[],mainRecordMs:m?.recordMs??null,mainMaxSliceMs:m?.maxSliceMs??null,mainMaxSliceBytes:m?.maxSliceBytes??null,photoReadyElapsed:m?.elapsed??null}
 }
 armHide(j,ms){
  clearTimeout(this.timer);this.timer=setTimeout(()=>{if(this.shown!==j)return;this.ui.card.hidden=true;this.ui.card.classList.remove('bd-ticket-flash');this.releaseJob(j);this.shown=null},ms)
 }
 show(j,e){
  if(this.shown&&this.shown!==j)this.releaseJob(this.shown);this.shown=j;
  const ui=this.ui??=createCard();
  display(ui,j,e);ui.card.classList.remove('bd-ticket-flash');
  const serial=this.serial;
  requestAnimationFrame(()=>{if(serial===this.serial&&!ui.card.hidden)ui.card.classList.add('bd-ticket-flash')});
  try{this.shutter()}catch{}
  this.armHide(j,j.workerPending?Math.max(8500,MAX_PHOTO_LATE+500-(performance.now()-j.created)):8500)
 }
 dispose(){this.discontinuity();this.workerPhotos.stop();disposeWarm(this.stage);this.stage.renderer.domElement.removeEventListener('webglcontextlost',this.onLoss);document.removeEventListener('visibilitychange',this.onHide);for(const n of this.nodes.values()){n.removeFromParent();n.dispose()}this.geo.dispose();this.mat.dispose();this.ui?.card.remove()}
}
