import {narration} from './voice-guide.js';

const $=id=>document.getElementById(id);
const fmt=t=>Math.max(0,t).toFixed(1).replace('.',',')+' с';
const num=i=>String(i).padStart(2,'0');
const fields=[['narrationLevel','voiceVolume',.92],['volume','musicVolume',.29],['ambience','worldVolume',.86]];
export class SoundMenu{
 constructor(prefs,save,guide,audio,stereo){
  Object.assign(this,{prefs,save,guide,audio,stereo});
  this.preview=new Audio();this.preview.preload='none';
  this.index=0;this.ticket=0;
  const list=$('takeIndex');
  for(const entry of narration){
   const opt=document.createElement('option');
   opt.value=entry.id;opt.text=num(entry.id)+' · '+entry.text;list.add(opt)
  }
  $('tabGame').onclick=()=>this.tab(false);
  $('tabSound').onclick=()=>this.tab(true);
  for(const [key,id] of fields){
   $(id).oninput=e=>{
    prefs[key]=+e.target.value/100;this.sync();this.save()
   }
  }
  $('volume').addEventListener('input',()=>this.sync());
  $('openTakes').onclick=()=>this.open($('takePlayer').hidden);
  $('takeBack').onclick=()=>this.choose(this.index-1);
  $('takeNext').onclick=()=>this.choose(this.index+1);
  $('takeRepeat').onclick=()=>this.choose(this.index);
  $('takePlay').onclick=()=>this.preview.paused?this.start():this.preview.pause();
  list.onchange=()=>{list.blur();this.choose(+list.value-1)};
  $('takeSeek').oninput=e=>{
   if(Number.isFinite(this.preview.duration))this.preview.currentTime=this.preview.duration*(+e.target.value/1000)
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.preview.pause()});
  this.preview.ontimeupdate=()=>this.paint();
  this.preview.onpause=()=>this.paint();
  this.preview.onplay=()=>this.paint();
  this.preview.onended=()=>{
   this.paint();
   if($('consecutive').checked&&this.index<narration.length-1&&!$('takePlayer').hidden)this.choose(this.index+1)
  };
  this.preview.onerror=()=>{if(this.visible)$('takeState').textContent='Не удалось открыть запись'};
  this.key=e=>{
   if(!this.visible||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('select,input'))return;
   if(e.code==='ArrowRight'||e.code==='ArrowLeft'){
    e.stopImmediatePropagation();e.preventDefault();
    if(!e.repeat)this.choose(this.index+(e.code==='ArrowRight'?1:-1))
   }
   if(e.code==='Space'&&!e.target.matches('button')){
    e.stopImmediatePropagation();e.preventDefault();
    if(!e.repeat)$('takePlay').click()
   }
  };
  addEventListener('keydown',this.key,true);
  this.sync()
 }
 get visible(){return !$('modal').hidden&&!$('settings').hidden&&!$('soundPanel').hidden&&!$('takePlayer').hidden}
 sync(){
  const prefs=this.prefs;
  for(const [key,id,fallback] of fields){
   let u=prefs[key];if(!Number.isFinite(u))u=fallback;
   const v=Math.round(100*Math.min(1,Math.max(0,u)));
   $(id).value=v;$(id+'Value').value=v+' %';
   $(id).style.setProperty('--level',v+'%')
  }
  for(const [id,key] of [['startMusic','volume'],['startWorld','ambience']]){
   const value=Math.round(100*prefs[key]);
   $(id).value=value;$(id+'Value').textContent=value+'%';$(id).style.setProperty('--gain',value+'%')
  }
  $('volume').value=prefs.volume??.29;this.stereo.volume();
  const level=prefs.narrationLevel??.92;
  this.guide.volume(level);this.audio.setVolume(prefs.ambience??.86);
  this.preview.volume=this.previewGain?1:level;
  this.preview.muted=!prefs.soundSetting;
  if(this.previewGain)this.previewGain.gain.setTargetAtTime(level,this.audio.ctx.currentTime,.02);
  $('soundMessage').textContent=!prefs.soundSetting?'Звук выключен. Нажми V, чтобы включить.':!level&&!$('openTakes').hidden?'Громкость комментариев на нуле.':'';
 }
 paint(){
  const a=this.preview,item=narration[this.index];
  $('takeNumber').textContent=num(item.id)+' / '+narration.length;
  $('takePlay').querySelector('use').setAttribute('href',a.paused?'#i-resume':'#i-pause');
  $('takePlay').setAttribute('aria-label',a.paused?'Слушать':'Пауза');
  $('takeSeek').value=a.currentTime&&a.duration?a.currentTime/a.duration*1000:0;
  $('takeTime').textContent=fmt(a.currentTime||0)+' / '+fmt(item.duration);
  $('takeState').textContent=a.ended?'Прослушано':a.paused?'Пауза':'Воспроизведение';
  $('takePlay').classList.toggle('is-playing',!a.paused);
  $('takeBack').disabled=this.index===0;$('takeNext').disabled=this.index===narration.length-1
 }
 tab(sound){
  if(!sound)this.open(false);
  $('soundPanel').hidden=!sound;$('gamePanel').hidden=sound;
  $('tabSound').setAttribute('aria-selected',String(sound));$('tabGame').setAttribute('aria-selected',String(!sound));
  document.querySelector('.panel').scrollTop=0;this.sync()
 }
 open(on){
  $('takePlayer').hidden=!on;$('openTakes').setAttribute('aria-expanded',String(on));
  if(on){this.choose(this.index);$('takePlayer').scrollIntoView({block:'nearest'})}
  else{this.ticket++;this.preview.pause()}
 }
 choose(index){
  if(index<0||index>=narration.length||!this.visible)return;
  this.preview.pause();this.index=index;
  const item=narration[index];
  $('takeIndex').value=item.id;$('takeText').textContent=item.text;
  this.preview.src=item.url;this.preview.currentTime=0;
  this.paint();this.start()
 }
 start(){
  if(!this.visible)return;
  const token=++this.ticket,ctx=this.audio.ctx;
  if(ctx&&!this.previewGain&&ctx.createMediaElementSource){
   try{
    const src=ctx.createMediaElementSource(this.preview);this.previewGain=ctx.createGain();
    src.connect(this.previewGain);this.previewGain.connect(ctx.destination);
    this.previewGain.gain.value=this.prefs.narrationLevel??.92;this.preview.volume=1
   }catch{}
  }
  if(ctx&&this.prefs.soundSetting)ctx.resume().catch(()=>{});
  if(!this.prefs.soundSetting||this.prefs.narrationLevel===0){this.sync();return}
  this.preview.play().catch(e=>{if(token===this.ticket&&e.name!=='AbortError')$('takeState').textContent='Нажми ▶ для запуска'});
  this.paint()
 }
}
