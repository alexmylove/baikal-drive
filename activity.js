// The parent owns layout. No incoming command can start or control a trip.
const site='https://alexmylove.site';
const framed=parent!==window;
let active=false;
function snapshot(){
 if(framed)parent.postMessage({type:'baikal-drive:activity',v:1,active},site)
}
export function activity(next){
 if(!framed||active===next)return;
 active=next;document.documentElement.toggleAttribute('data-trip-active',active);snapshot()
}
if(framed){
 document.documentElement.setAttribute('data-embedded','');
 addEventListener('message',e=>{
  if(e.source!==parent||e.origin!==site)return;
  if(e.data?.type==='baikal-drive:query'&&e.data.v===1)snapshot()
 });
 addEventListener('pagehide',e=>{
  if(e.persisted){const was=active;activity(false);addEventListener('pageshow',()=>activity(was),{once:true})}
  else activity(false)
 });
 snapshot()
}
