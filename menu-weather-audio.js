// Home-screen only weather SFX, never a new global AudioContext or radio deck.
// Rain: authorized .127 Joseph SARDIN field recordings, shortened to local
// 12s seamless loops. Snow/rumble use the existing game's coloured-noise
// sound-design method; no songs, soundtrack fragments, or external services.
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,Number(v)||0));
const TAU=Math.PI*2;
const seeded=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1);
const recordURL=weather=>new URL('assets/menu-weather/'+weather+'.mp3',import.meta.url);
const modeOf=(weather,season)=>{
 const winter=season===true||season==='winter';
 if(weather==='rain'||weather==='storm')return winter?'snow':weather;
 return weather==='snow'&&winter?'snow':'sun';
};
function noiseBuffer(c,kind){
 const fs=16000,seconds=kind==='snow'?6.4:kind==='thunder'?4.8:4.7;
 const n=Math.round(fs*seconds),border=Math.round(.22*fs),stereo=kind!=='thunder';
 const b=c.createBuffer(stereo?2:1,n,fs),r=seeded(kind==='thunder'?99133:kind==='snow'?518991:72911);
 const f=hz=>1-Math.exp(-TAU*hz/fs);
 const aLow=f(110),aMid=f(700),aHi=f(3200),aSub=f(42);
 for(let ch=0;ch<b.numberOfChannels;ch++){
  const out=b.getChannelData(ch);let low=0,mid=0,hi=0,sub=0,grain=0;
  for(let i=0;i<n;i++){
   const t=i/fs,w=r();
   low+=aLow*(w-low);mid+=aMid*(w-mid);hi+=aHi*(w-hi);sub+=aSub*(w-sub);
   let v;
   if(kind==='thunder'){
    const hit=(1-Math.exp(-78*t))*Math.exp(-t*4.9);
    const tail=Math.min(1,t/.085)*Math.exp(-.65*t);
    const swell=(.59+.24*Math.exp(-32*(t-.44)**2)+.55*Math.exp(-11*(t-.98)**2)+.3*Math.exp(-9*(t-1.6)**2));
    v=.92*(mid-low)*hit+(4.0*(low-sub)+2.4*sub)*tail*swell+.45*(hi-mid)*hit;
    v*=Math.min(1,(seconds-t)/.52); // finite distant tail, no tonal notes
   }else if(kind==='snow'){
    // Falling snow itself is almost silent; only soft wind and occasional grains.
    grain*=.986;if(r()>.9987)grain+=.38;
    const a=TAU*t/seconds;
    const gust=.76+.13*Math.cos(a+.6*ch)+.105*Math.sin(a*3+ch);
    v=(1.1*(low-sub)+.36*(mid-low)+.025*grain*(hi-mid))*gust;
   }else{
    // Bounded fallback until the original field loop decodes; noise, not melody.
    const a=TAU*t/seconds;v=(.36*(hi-mid)+.29*(mid-low)+.025*w)*(.88+.12*Math.sin(a*2+ch));
   }
   out[i]=clamp(v,-.88,.88);
  }
  if(stereo){
   // Fade the last short segment towards the beginning without a seam-click.
   const end=out[0],start=out[n-1];
   for(let i=0;i<border;i++){
    const u=i/border;out[n-border+i]+=(end-start)*u*u*(3-2*u);
   }
  }
 }
 return b;
}

export class MenuWeatherAudio {
 constructor({audio,random=Math.random,load=url=>fetch(url)}={}){
  if(!audio)throw new TypeError('MenuWeatherAudio needs the existing DriveAudio instance');
  this.audio=audio;this.random=random;this.load=load;this.ctx=null;this.bus=null;
  this.mode='sun';this.level=0;this.muted=true;this.active=false;this.unlocked=false;this.resumeJob=null;
  this.fields=new Map();this.generated=new Map();this.sources=new Set();
  this.thunders=new Set();this.voice=null;this.lastFlash=-Infinity;this.version=0;this.lastGain=-1;
  this.hidden=()=>{if(globalThis.document?.hidden)this.stop()};
  this.modeChanged=()=>{if(!this.home())this.stop()};
  this.pageHide=()=>this.stop();
  if(globalThis.document){
   document.addEventListener('visibilitychange',this.hidden);
   globalThis.addEventListener?.('pagehide',this.pageHide);
   this.observer=globalThis.MutationObserver&&document.body?new MutationObserver(this.modeChanged):null;
   this.observer?.observe(document.body,{attributes:true,attributeFilter:['data-state']});
  }
 }
 home(){
  const d=globalThis.document,s=d?.body?.dataset.state;
  return !d?.hidden&&(!s||s==='home');
 }
 wanted(){return this.active&&!this.muted&&this.level>.001&&this.mode!=='sun'&&this.home()}
 running(){return this.wanted()&&this.audio.enabled&&this.ctx?.state==='running'&&this.audio.ctx===this.ctx}
 unlock(event){
  if(event&&event.isTrusted!==true)return false;
  const gesture=event?.isTrusted===true||globalThis.navigator?.userActivation?.isActive===true;
  if(!gesture||!this.home())return false;
  this.unlocked=true;
  this.ensure(true); // synchronous, inside the actual user gesture
  this.refresh();return true;
 }
 ensure(gesture=false){
  if(!this.wanted())return false;
  const drive=this.audio;
  // Do not re-enable the sound while the global sound preference is off.
  // This expensive game graph is first opened only for an audible home
  // forecast, and then reused by the original Start/Resume code.
  if((!drive.ctx||!drive.enabled||drive.ctx.state!=='running')&&gesture&&this.unlocked){
   drive.enable(true);drive.pause(true);
   const context=drive.ctx;
   // DriveAudio intentionally keeps its road mixer paused in home. Its
   // own _gate() only resumes an unpaused road mixer; after a V mute,
   // home must explicitly resume the *same* suspended context under
   // this trusted user activation. A completed promise is not permission
   // to start a stale preview after the player left, hid or muted it.
   if(context&&drive.enabled&&context.state!=='running'&&context.state!=='closed'&&this.resumeJob?.ctx!==context){
    const job={ctx:context};this.resumeJob=job;
    try{
     Promise.resolve(context.resume()).then(()=>{
      if(this.resumeJob!==job)return;
      this.resumeJob=null;
      if(this.wanted()&&this.audio.ctx===context&&this.audio.enabled&&context.state==='running'){
       if(this.ensure(false))this.refresh();
      }else if(this.audio.ctx===context&&!this.audio.enabled&&context.state==='running'){
       context.suspend().catch(()=>{});
      }
     }).catch(()=>{if(this.resumeJob===job)this.resumeJob=null;});
    }catch{if(this.resumeJob===job)this.resumeJob=null;}
   }
  }
  const c=drive.ctx;
  if(!c||!drive.enabled||c.state!=='running')return false;
  if(this.ctx!==c){
   this.silence();this.version++;this.bus?.disconnect();
   this.ctx=c;this.fields.clear();this.generated.clear();this.bus=c.createGain();this.bus.gain.value=0;
   // DriveAudio's graph master is deliberately paused on the home screen.
   // Join the common post-master soft limiter, not the road-sound gain.
   this.bus.connect(drive.output??c.destination);this.lastGain=-1;this.lastFlash=-Infinity;
  }
  return true;
 }
 update(weather,season,envVolume,muted,active){
  const next=modeOf(weather,season);
  if(next!==this.mode){
   this.mode=next;const old=this.voice;this.voice=null;
   for(const rec of [...this.sources])this.stopOne(rec,rec===old ? .038 : 0);
   this.thunders.clear();this.lastFlash=-Infinity;
  }
  this.level=clamp(envVolume);this.muted=!!muted;this.active=!!active;
  if(!this.wanted()){this.silence();return}
  const gesture=this.unlocked&&globalThis.navigator?.userActivation?.isActive===true;
  if(this.ensure(gesture))this.refresh();
 }
 refresh(){
  if(!this.running()){if(!this.wanted())this.silence();return}
  const c=this.ctx,v=.83*this.level;
  if(this.lastGain!==v){
   this.bus.gain.setTargetAtTime(v,c.currentTime,.052);this.lastGain=v;
  }
  const kind=this.mode;
  if(kind==='storm')this.generatedBuffer('thunder'); // prewarm once before a bolt
  if(kind==='snow'){
   if(!this.voice)this.install(this.generatedBuffer('snow'),'snow',.82);
  }else{
   const item=this.fields.get(kind);
   if(item?.buffer){
    if(this.voice?.tag!==kind)this.install(item.buffer,kind,kind==='storm'?.86:.77);
   }else{
    if(!this.voice)this.install(this.generatedBuffer('rain'),kind+'-fallback',kind==='storm'?.67:.51);
    this.loadField(kind);
   }
  }
 }
 generatedBuffer(kind){
  if(!this.generated.has(kind))this.generated.set(kind,noiseBuffer(this.ctx,kind));
  return this.generated.get(kind);
 }
 loadField(kind){
  let e=this.fields.get(kind);
  if(e?.pending||e?.buffer||e?.retry>this.ctx.currentTime)return;
  if(!e){e={};this.fields.set(kind,e)}
  const version=this.version,c=this.ctx;
  e.pending=Promise.resolve().then(()=>this.load(recordURL(kind)))
   .then(r=>{if(!r.ok)throw Error('Weather recording unavailable');return r.arrayBuffer()})
   .then(data=>c.decodeAudioData(data))
   .then(buffer=>{
    if(version!==this.version)return;
    e.buffer=buffer;e.pending=null;
    // The future completion may cache bytes but must not start a sound
    // after a weather toggle, mute, pause, hidden page or game launch.
    if(this.mode===kind&&this.running())this.refresh();
   }).catch(()=>{if(version===this.version){e.pending=null;e.retry=c.currentTime+20}});
 }
 node(buffer,gain,tag){
  const src=this.ctx.createBufferSource(),g=this.ctx.createGain();
  src.buffer=buffer;g.gain.value=gain;src.connect(g);g.connect(this.bus);
  const rec={src,g,tag};
  this.sources.add(rec);
  src.onended=()=>this.release(rec);
  return rec;
 }
 release(rec){
  this.sources.delete(rec);this.thunders.delete(rec);
  if(this.voice===rec)this.voice=null;
  try{rec.src.disconnect();rec.g.disconnect()}catch{}
 }
 stopOne(rec,fade=0){
  if(!rec)return;
  const c=this.ctx;
  try{
   if(fade&&c?.state==='running'){
    const now=c.currentTime;
    rec.g.gain.cancelScheduledValues(now);rec.g.gain.setValueAtTime(rec.g.gain.value,now);
    rec.g.gain.linearRampToValueAtTime(0,now+fade);rec.src.stop(now+fade+.002);
   }else{rec.src.stop();this.release(rec)}
  }catch{this.release(rec)}
 }
 install(buffer,tag,gain){
  if(!this.running()||this.voice?.tag===tag)return;
  // At most one continuously playing weather loop. A 40ms fade-out then
  // a fresh fade-in avoids stacking same-weather loops during a swap.
  const c=this.ctx,old=this.voice,t=c.currentTime+(old?.src.loop ? .040 : 0);
  if(old)this.stopOne(old,.038);
  const rec=this.node(buffer,0,tag);rec.src.loop=true;
  rec.g.gain.setValueAtTime(0,t);rec.g.gain.linearRampToValueAtTime(gain,t+.18);
  this.voice=rec;rec.src.start(t,this.random()*buffer.duration);
 }
 flash(strength=1){
  if(!this.running()||this.mode!=='storm')return null;
  const c=this.ctx,n=c.currentTime,s=clamp(strength,.06,1);
  // One event per actual bolt. Repeated flicker isn't another thunderclap.
  if(n-this.lastFlash<.57||this.thunders.size>=2)return null;
  this.lastFlash=n;
  // Light precedes sound: closer/louder bolts have shorter delay.
  const delay=.30+1.05*(1-s)+.36*this.random(),rec=this.node(this.generatedBuffer('thunder'),(.55+.35*s),'thunder');
  rec.src.playbackRate.value=.94+.13*this.random();this.thunders.add(rec);
  rec.src.start(n+delay);
  return delay;
 }
 stopVoices(){
  this.voice=null;for(const rec of [...this.sources])this.stopOne(rec);
  this.thunders.clear();this.lastFlash=-Infinity;
 }
 silence(){
  this.stopVoices();
  if(this.ctx&&this.bus&&this.lastGain!==-1){
   const t=this.ctx.currentTime;this.bus.gain.cancelScheduledValues(t);this.bus.gain.setValueAtTime(0,t);
  }
  this.lastGain=-1;
 }
 stop(){this.active=false;this.silence()}
 dispose(){
  this.stop();this.version++;this.resumeJob=null;this.bus?.disconnect();this.bus=null;this.ctx=null;
  this.fields.clear();this.generated.clear();this.observer?.disconnect();
  globalThis.document?.removeEventListener('visibilitychange',this.hidden);
  globalThis.removeEventListener?.('pagehide',this.pageHide);
 }
}
