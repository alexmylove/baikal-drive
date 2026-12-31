// Two independent decks. One track plays while the tail of the previous
// track fades away. Public-domain files stay within this origin. Local user
// selections live only in memory and are never transmitted.
const $=q=>document.getElementById(q);
const enable=(id,on)=>$(id).disabled=!on;
const icon=(id,name)=>$(id).querySelector('use').setAttribute('href','#i-'+name);
const base=new URL('./assets/radio/',import.meta.url);
const programs={road:'Байкал FM',beat:'Чиллхоп',air:'Эмбиент',files:'Моя музыка',irk:'Иркутский фонк',lake:'У Байкала',camp:'У костра'};
const FADE=4.25;
// One existing OpenLo-Fi CC0 track follows the approach, camp and credits.
// Never fetch external music or change the station catalogue.
const shoreTrack='polar-afterglow.mp3';
function newDeck(){
 const el=new Audio();
 el.preload='none';
 return {el,level:0,ticket:0}
}
function display(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
export class Stereo{
 constructor(state,prefs,store,toast,smoke,audio,isIrkutsk=()=>false,lakeScene=()=>''){
  this.isIrkutsk=isIrkutsk;this.pilotRadio=null;this.pilotDeclined=false;
  this.lakeScene=lakeScene;this.lakeRadio=null;this.lakeDeclined=false;
  this.state=state;this.prefs=prefs;this.store=store;this.toast=toast;this.drive=audio;
  this.local=[];this.list=[];this.index=0;this.side=0;this.mix=0;this.playing=false;
  this.decks=[newDeck(),newDeck()];
  this.shown=false;this.running=prefs.music!==false;this.attempt=0;
  this.bind('stereo',()=>this.show(!this.shown));
  this.bind('dashClose',()=>this.show(false));
  this.bind('choose',()=>$('files').click());
  this.bind('prev',()=>this.jump(-1));
  this.bind('skip',()=>this.jump(1));
  this.bind('listen',()=>this.toggle());
  this.bind('lightUp',()=>smoke(false));
  this.bind('out',()=>smoke(true));
  $('files').onchange=e=>{this.files(e.target.files);e.target.value=''};
  $('volume').value=prefs.volume??.58;
  $('volume').oninput=e=>{
   this.prefs.volume=Number(e.target.value);this.store(this.prefs);
   this.volume()
  };
  $('seek').oninput=e=>{
   if(Number.isFinite(this.element.duration)){
    this.cancelNext();this.element.currentTime=Number(e.target.value)*this.element.duration;
    this.time()
   }
  };
  for(const node of document.querySelectorAll('[data-mix]'))node.onclick=()=>{
   node.blur();
   if(node.dataset.mix==='files'&&!this.local.length){$('files').click();return}
   if(node.dataset.mix!==this.program)this.station(node.dataset.mix,true)
  };
  for(const d of this.decks){
   d.el.onended=()=>{
    if(d===this.deck&&this.running){
     if(this.temporaryRadio){if(this.canPlay){d.el.currentTime=0;this.startDeck(d)}return}
     if(this.cross)this.advance();
     else this.jump(1,false)
    }
   };
   d.el.ontimeupdate=()=>{if(d===this.deck&&this.shown)this.time()};
   d.el.onloadedmetadata=()=>{if(d===this.deck)enable('seek',this.element.duration>0)};
   d.el.onplaying=()=>{if(d===this.deck){
    // A direct arrival at the bench can start Polar cold. Fade only the
    // newly-loaded lake deck, never restart an already playing cue.
    if(this.lakeRadio?.fadeOnStart){
     this.lakeRadio.fadeOnStart=false;
     if(d.channel){d.level=1;d.channel.gain.setTargetAtTime(1,this.drive.ctx.currentTime,.85)}
     else{this.lakeRadio.fadeStart=performance.now();this.volume()}
    }
    this.attempt=0;this.paint()
   }};
   d.el.onpause=()=>{if(d===this.deck)this.paint()};
  }
  document.addEventListener('pointerdown',e=>{if(this.shown&&!e.target.closest('#dash,#stereo'))this.show(false)});
  addEventListener('dragover',e=>{if(this.state()==='play'&&e.dataTransfer.types.includes('Files'))e.preventDefault()});
  addEventListener('drop',e=>{
   if(this.state()!=='play'||!e.dataTransfer.files?.length)return;
   e.preventDefault();this.files(e.dataTransfer.files);this.show(true)
  });
 }
 get deck(){return this.decks[this.side]}
 get next(){return this.decks[1-this.side]}
 get element(){return this.deck.el}
 get temporaryRadio(){return this.lakeRadio||this.pilotRadio}
 get canPlay(){
  const mode=this.state(),visible=mode==='play'||(['walk','arrived'].includes(mode)&&!!this.lakeScene());
  return this.running&&this.prefs.soundSetting&&visible&&!document.hidden
 }
 init(){
  if(!this.manifest){
   this.manifest=fetch(new URL('manifest.json',base)).then(r=>{
    if(!r.ok)throw Error('catalog');
    return r.json()
   }).then(c=>{
    if(c.license!=='CC0-1.0'||!c.tracks?.length||c.tracks.some(t=>!/^[-a-z0-9]+\.mp3$/.test(t.filename)))throw Error('catalog');
    this.catalog=c.tracks;
    if(!this.list.length){
     const key=['road','air','beat'].includes(this.prefs.program)?this.prefs.program:'air';
     this.station(key,false)
    }
   }).catch(()=>{
    this.manifest=null;
    if(!this.list.length)$('track').textContent='Выбери музыку с устройства'
   })
  }
  this.connect()
 }
 connect(){
  const ctx=this.drive?.ctx;
  if(!ctx||this.master)return;
  this.master=ctx.createGain();this.master.gain.value=0;
  this.master.connect(this.drive.output??ctx.destination);
  for(const d of this.decks){
   d.channel=ctx.createGain();d.channel.gain.value=d.level;
   d.input=ctx.createMediaElementSource(d.el);d.input.connect(d.channel);d.channel.connect(this.master);
  }
  this.volume()
 }
 station(name,force){
  if(name!=='files'&&!this.catalog)return;
  // An explicit station/file choice is honoured for the rest of this pilot session.
  if(this.pilotRadio){this.pilotDeclined=true;this.leavePilotRadio()}
  if(force&&this.lakeScene())this.lakeDeclined=true;
  if(this.lakeRadio){this.lakeDeclined=true;this.leaveLakeRadio()}
  this.program=name;
  this.list=name==='files'?this.local:this.catalog.filter(t=>
   name==='road'||(name==='air'?t.category==='ambient-lofi':['jazzhop','chillhop','late-night'].includes(t.category)));
  if(!this.list.length)return;
  if(name!=='files'){
   this.prefs.program=name;this.store(this.prefs)
  }
  for(const node of document.querySelectorAll('[data-mix]'))node.setAttribute('aria-pressed',String(node.dataset.mix===name));
  const last=force?null:this.prefs.playback;
  this.index=-1;
  this.jump(last?.program===name&&Number.isInteger(last.index)&&last.index>=0&&last.index<this.list.length?last.index+1:1,force,last)
 }
 remember(){
  if(this.list.length&&this.program!=='files'&&!this.temporaryRadio){
   // A silent or still-loading deck has a requested resume point, but its media clock is 0.
   // Preserve it until metadata exists; after that, intentional seeks (including 0) win.
   const seconds=this.element.readyState>=1?this.element.currentTime:(this.element.currentTime||this.deck.position||0);
   this.prefs.playback={program:this.program,index:this.index,seconds};
   this.store(this.prefs)
  }
 }
 bind(id,f){$(id).onclick=e=>{e.currentTarget.blur();f()}}
 show(visible){
  this.shown=visible;
  $('dash').hidden=!visible;
  $('stereo').setAttribute('aria-expanded',String(visible));
  if(visible){this.paint();this.time()}
 }
 files(files){
  const next=Array.from(files).filter(f=>f.type.startsWith('audio/')||/\.(mp3|wav|flac|m4a|ogg|aac)$/i.test(f.name));
  if(!next.length){this.toast('Выбери аудиофайл');return}
  this.remember();
  this.local=next.map(file=>({file,title:file.name.replace(/\.[^.]+$/,'')}));
  this.station('files',true)
 }
 stop(d){
  d.ticket++;d.el.pause();d.el.onloadeddata=null;d.waiting=false;
  d.request?.abort();d.request=null;d.loaded=false;
  if(d.url){URL.revokeObjectURL(d.url);d.url=null}
  d.el.removeAttribute('src');d.el.load();d.track=null
 }
 cue(d,entry,position=0){
  if(d.track)this.stop(d);
  d.track=entry;d.el.preload=this.prefs.soundSetting&&this.running?'auto':'none';
  d.position=position>0&&position<entry.seconds-1?position:0;
  if(this.prefs.soundSetting&&this.running)this.load(d)
 }
 async load(d){
  if(d.request||d.loaded||!d.track)return;
  // Object URLs let the player seek on simple static hosts without byte-range
  // responses. Only the current file and, during a segue, its successor live.
  const entry=d.track,request=d.request=new AbortController();
  try{
   let data=entry.file;
   if(!data){
    const res=await fetch(new URL(entry.filename,base),{signal:request.signal});
    if(!res.ok)throw Error('Missing audio');
    data=await res.blob()
   }
   if(d.request!==request)return;
   d.el.src=d.url=URL.createObjectURL(data);
   d.loaded=true;d.el.preload='auto';
   if(d.position)d.el.currentTime=d.position;
   if(d===this.deck&&this.canPlay)this.startDeck(d)
  }catch(e){
   if(request.signal.aborted)return;
   if(this.temporaryRadio){
    if(d===this.deck){this.declineTemporary();this.refresh()}
    return
   }
   if(d===this.deck){
    if(++this.attempt<3&&this.list.length>1)this.jump(1,false);
    else{this.running=false;$('source').textContent='Трек недоступен'}
   }else{this.cancelNext();this.crossBlocked=this.index}
  }finally{if(d.request===request)d.request=null}
 }
 cancelNext(){
  if(this.temporaryRadio)return; // spare deck holds the parked station and its exact playhead
  this.cross=false;
  if(this.next.track)this.stop(this.next);
  this.level(this.deck,1);this.level(this.next,0)
 }
 jump(step,force=true,last=null){
  if(!this.list.length||this.temporaryRadio)return;
  this.cancelNext();this.crossBlocked=null;
  this.index=(this.index+step+this.list.length)%this.list.length;
  this.cue(this.deck,this.list[this.index],last?.program===this.program?last.seconds:0);
  if(force){this.running=true;this.prefs.music=true;this.store(this.prefs)}
  this.resetUI();this.refresh()
 }
 resetUI(){
  this.title=this.list[this.index].title;
  $('seek').value=0;
  enable('seek',this.element.readyState>=1);enable('prev',!this.temporaryRadio);enable('skip',!this.temporaryRadio);
  this.paint();this.time()
 }
 level(d,g){
  if(d.level===g)return;
  d.level=g;
  if(d.channel)d.channel.gain.setTargetAtTime(g,this.drive.ctx.currentTime,.018);
  else this.volume()
 }
 campBoost(){return this.lakeRadio&&this.lakeScene()==='camp'&&this.running&&this.prefs.soundSetting?1.12:1}
 volume(){
  const target=this.campBoost(),now=performance.now();
  const prev=this.campTarget??1;
  this.campTarget=target;
  if(this.master)this.campMix=target;
  else{
   const dt=Math.max(0,Math.min(.25,(now-(this.campAt??now))/1000));
   this.campMix=target+((this.campMix??1)-target)*Math.exp(-dt/.85);
   const visit=this.lakeRadio;
   if(visit?.fadeStart!=null){
    const d=this.deck,f=Math.min(1,(now-visit.fadeStart)/1800);
    d.level=f*f*(3-2*f);if(f===1)visit.fadeStart=null
   }
  }
  this.campAt=now;
  const v=Math.min(1,(this.prefs.volume??.58)*(this.campMix??1))*(this.duck?.35:1);
  if(this.master)this.master.gain.setTargetAtTime(v,this.drive.ctx.currentTime,this.duck?.11:(target!==1||prev!==target)?.85:.32);
  for(const d of this.decks){d.el.muted=!this.prefs.soundSetting;d.el.volume=this.master?1:v*d.level}
 }
 toggle(){
  if(!this.list.length){this.show(true);$('files').click();return}
  this.running=!this.running;this.prefs.music=this.running;this.store(this.prefs);this.refresh();
  if(!this.shown)this.toast(!this.prefs.soundSetting?'Звук выключен · V':this.running?this.title:'Музыка на паузе')
 }
 time(){
  const d=this.element.duration,t=this.element.currentTime;
  $('seek').value=d?t/d:0;
  $('trackTime').textContent=d&&Number.isFinite(d)?display(t)+' / '+display(d):'';
 }
 paint(){
  const play=!this.element.paused;
  icon('listen',play?'pause':'play');
  $('stereo').classList.toggle('playing',play&&this.prefs.soundSetting);
  if(!this.list.length)return;
  $('source').textContent=this.prefs.soundSetting?programs[this.program]+' · '+(this.index+1)+' / '+this.list.length:'Звук выключен · V';
  $('track').textContent=this.title;
  $('track').title=this.title
 }
 startDeck(d){
  if(!d.track||d.waiting||!d.el.paused)return;
  if(!d.loaded){this.load(d);return}
  d.waiting=true;
  const ticket=++d.ticket;
  d.el.play().catch(e=>{
   if(ticket!==d.ticket||e.name==='AbortError')return;
   if(this.temporaryRadio&&d===this.deck){this.declineTemporary();this.refresh();return}
   if(d!==this.deck){this.cancelNext();this.crossBlocked=this.index;return}
   if(e.name!=='NotAllowedError'&&this.list.length>1&&++this.attempt<3){
    this.jump(1,false);return
   }
   this.running=false;
   const message=e.name==='NotAllowedError'?'Нажми ▶, чтобы включить музыку':'Не удалось открыть трек';
   this.toast(message);$('source').textContent=message;
  }).finally(()=>{if(ticket===d.ticket)d.waiting=false})
 }
 // Reuse the two existing decks: the user's active deck is paused in place,
 // including local files. No third player, per-frame media work, preferred station
 // writes, or request until the running game actually enables this pilot.
 syncPilotRadio(){
  const pilot=!!this.isIrkutsk(),state=this.state();
  if(!pilot||state==='home'||state==='loading'||state==='arrived'||state==='walk'||this.lakeRadio||state==='play'&&this.lakeScene()){
   this.pilotDeclined=false;
   if(this.pilotRadio){this.leavePilotRadio();return true}
   return false
  }
  if(this.pilotRadio||this.pilotDeclined||!this.list.length||!this.canPlay||(this.prefs.volume??.58)<=0)return false;
  this.cancelNext();this.remember();
  const old=this.deck;
  this.pilotRadio={side:this.side,program:this.program,list:this.list,index:this.index,title:this.title};
  old.ticket++;old.waiting=false;old.el.pause();this.level(old,0);
  this.side=1-this.side;
  const ext=this.element.canPlayType('audio/ogg; codecs="vorbis"')?'ogg':'m4a';
  this.program='irk';this.list=[{title:'Косая колея',filename:'irkutsk-koleya.'+ext,seconds:40}];this.index=0;
  this.element.loop=true;this.level(this.deck,1);this.cue(this.deck,this.list[0]);
  for(const n of document.querySelectorAll('[data-mix]'))n.setAttribute('aria-pressed','false');
  this.resetUI();return true
 }
 leavePilotRadio(){
  const parked=this.pilotRadio;
  if(!parked)return;
  const transient=this.deck;transient.el.loop=false;
  this.level(transient,0);this.stop(transient);
  this.side=parked.side;this.program=parked.program;this.list=parked.list;this.index=parked.index;this.title=parked.title;
  this.pilotRadio=null;this.cross=false;this.crossBlocked=null;this.level(this.deck,1);
  for(const n of document.querySelectorAll('[data-mix]'))n.setAttribute('aria-pressed',String(n.dataset.mix===this.program));
  this.resetUI()
 }
 // Park the ordinary station in its original deck once, then use the
 // other existing deck for the journey finale. Never nest two overrides.
 declineTemporary(){
  if(this.lakeRadio){this.lakeDeclined=true;this.leaveLakeRadio()}
  else if(this.pilotRadio){this.pilotDeclined=true;this.leavePilotRadio()}
 }
 syncLakeRadio(){
  const mode=this.state();
  // Pausing, history cards, settings and loading preserve the exact playhead.
  if(!['play','arrived','walk','home'].includes(mode))return false;
  const location=this.lakeScene(),scene=mode==='home'?'':location;
  if(!scene){
   this.lakeDeclined=false;
   if(this.lakeRadio){this.leaveLakeRadio();return true}
   return false
  }
  let changed=false;
  if(this.pilotRadio){this.leavePilotRadio();changed=true}
  if(this.lakeDeclined||!this.list.length||!this.canPlay||(this.prefs.volume??.58)<=0)return changed;
  // Once cued, even approach→camp keeps the same deck, request, loop and
  // playhead. Only the displayed station label changes when the player sits.
  const next=this.lakeRadio?.scene==='camp'||scene==='camp'?'camp':'approach';
  if(this.lakeRadio){
   if(this.lakeRadio.scene===next)return changed;
   this.lakeRadio.scene=next;this.program='camp';return true
  }
  const entry=this.catalog?.find(t=>t.filename===shoreTrack);
  if(!entry){this.lakeDeclined=true;return changed}
  this.cancelNext();this.remember();
  const old=this.deck;
  this.lakeRadio={side:this.side,program:this.program,list:this.list,index:this.index,title:this.title,scene:next,fadeOnStart:next==='camp'};
  old.ticket++;old.waiting=false;old.el.pause();this.level(old,0);
  this.side=1-this.side;
  this.program=next==='camp'?'camp':'lake';this.list=[entry];this.index=0;
  this.element.loop=true;this.level(this.deck,next==='camp'?0:1);this.cue(this.deck,entry);
  for(const n of document.querySelectorAll('[data-mix]'))n.setAttribute('aria-pressed','false');
  this.resetUI();return true
 }
 leaveLakeRadio(){
  const parked=this.lakeRadio;
  if(!parked)return;
  const transient=this.deck;transient.el.loop=false;
  this.level(transient,0);this.stop(transient);
  this.side=parked.side;this.program=parked.program;this.list=parked.list;this.index=parked.index;this.title=parked.title;
  this.lakeRadio=null;this.cross=false;this.crossBlocked=null;this.level(this.deck,1);
  for(const n of document.querySelectorAll('[data-mix]'))n.setAttribute('aria-pressed',String(n.dataset.mix===this.program));
  this.resetUI()
 }
 refresh(){
  this.syncLakeRadio();this.syncPilotRadio();this.connect();this.volume();
  if(this.canPlay&&this.list.length){
   this.startDeck(this.deck);
   if(this.cross)this.startDeck(this.next)
  }else{
   for(const d of this.decks){d.ticket++;d.waiting=false;d.el.pause()}
  }
  this.paint()
 }
 advance(){
  const old=this.deck;
  this.side=1-this.side;
  this.index=(this.index+1)%this.list.length;
  this.cross=false;this.crossBlocked=null;
  this.level(this.deck,1);this.level(old,0);this.stop(old);
  this.resetUI();this.remember()
 }
 tick(pack,speaking){
  if(this.syncLakeRadio()||this.syncPilotRadio())this.refresh();
  if(this.duck!==speaking||this.campTarget!==this.campBoost()||(!this.master&&(Math.abs((this.campMix??1)-this.campTarget)>.001||this.lakeRadio?.fadeStart!=null))){this.duck=speaking;this.volume()}
  if(this.canPlay&&this.list.length>1){
   const el=this.element,remain=el.duration-el.currentTime;
   if(remain<13&&this.crossBlocked!==this.index&&el.duration>13){
    if(!this.next.track)this.cue(this.next,this.list[(this.index+1)%this.list.length]);
    if(remain<=FADE&&this.next.el.readyState>=2&&this.next.el.duration>13){
     if(!this.cross){this.cross=true;this.startDeck(this.next)}
     if(!this.next.el.paused){
      const theta=(1-Math.max(0,remain)/FADE)*Math.PI*.5;
      this.level(this.deck,Math.cos(theta));this.level(this.next,Math.sin(theta));
      if(remain<.044)this.advance()
     }
    }
   }
  }
  if(this.state()!=='play')return;
  const signature=pack.count+':'+pack.phase+':'+pack.canPuff+':'+!!pack.reservedOnly;
  if(this.packState===signature)return;
  this.packState=signature;
  const active=pack.phase!=='idle';
  $('packLabel').textContent=pack.reservedOnly?'Последняя · у Байкала':pack.count?'В пачке '+pack.count:'Пачка пуста';
  $('lightUp').textContent=active?'Затяжка':'Закурить';
  enable('lightUp',active?pack.canPuff:pack.count>0);
  enable('out',['smoke','puff','exhale'].includes(pack.phase))
 }
}
