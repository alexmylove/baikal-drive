const $=id=>document.getElementById(id);
const fields=[['volume','musicVolume',.58],['ambience','worldVolume',.86]];
export class SoundMenu{
 constructor(prefs,save,guide,audio,stereo){
  Object.assign(this,{prefs,save,guide,audio,stereo});
  const tabs=[...document.querySelectorAll('.panel-tabs [role=tab]')];
  for(const [i,button] of tabs.entries()){
   button.onclick=()=>this.tab(button.id);
   button.onkeydown=e=>{
    const j={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
    if(j==null)return;
    e.preventDefault();e.stopPropagation();this.tab(tabs[j].id);tabs[j].focus({preventScroll:true})
   }
  }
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
  $('soundMessage').textContent=prefs.soundSetting?'':'Звук выключен. Включи его переключателем выше.';
 }
 tab(sound){
  const id=typeof sound==='string'?sound:sound?'tabSound':'tabGame';
  if(id!=='tabSound')this.open(false);
  for(const button of document.querySelectorAll('.panel-tabs [role=tab]')){
   const active=button.id===id;
   $(button.getAttribute('aria-controls')).hidden=!active;
   button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1
  }
  $('settings').scrollTop=0;this.sync()
 }
 open(){}
}
