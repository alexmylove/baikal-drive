const $=id=>document.getElementById(id);
const fields=[['volume','musicVolume',.58],['ambience','worldVolume',.86]];
export class SoundMenu{
 constructor(prefs,save,guide,audio,stereo){
  Object.assign(this,{prefs,save,guide,audio,stereo});
  $('tabGame').onclick=()=>this.tab(false);
  $('tabSound').onclick=()=>this.tab(true);
  for(const [key,id] of fields){
   $(id).oninput=e=>{
    prefs[key]=+e.target.value/100;this.sync();this.save()
   }
  }
  $('volume').addEventListener('input',()=>this.sync());
  this.sync()
 }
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
  $('volume').value=prefs.volume??.58;this.stereo.volume();
  this.audio.setVolume(prefs.ambience??.86);
  $('soundMessage').textContent=prefs.soundSetting?'':'Звук выключен. Нажми V, чтобы включить.';
 }
 tab(sound){
  if(!sound)this.open(false);
  $('soundPanel').hidden=!sound;$('gamePanel').hidden=sound;
  $('tabSound').setAttribute('aria-selected',String(sound));$('tabGame').setAttribute('aria-selected',String(!sound));
  document.querySelector('.panel').scrollTop=0;this.sync()
 }
 open(){}
}
