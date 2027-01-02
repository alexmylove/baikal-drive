// Local hints concern only the active WebGL context. Never store the
// renderer string, probe other adapters, change saved prefs or send telemetry.
const phone=typeof document!=='undefined'&&document.documentElement.hasAttribute('data-mobile');
export let desktopTier=0,desktopEco=false;
const recoveryWindows=11;
let requiredWindows=recoveryWindows,trialWindows=0,trialFrom=-1;
// A severe stall can skip ranks. Remember that failed promotion
// boundary separately so returning through a safe tier does not erase it.
const skippedRecovery=Array(4).fill(recoveryWindows);

export function graphicsHint(renderer,compact=false){
 if(phone)return 0;
 let entry=false,shared=false;
 try{
  const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info');
  const name=String(info&&gl.getParameter(info.UNMASKED_RENDERER_WEBGL)||gl.getParameter(gl.RENDERER)||'');
  entry=/swiftshader|llvmpipe|software adapter|microsoft basic render|intel.*(?:uhd|\bhd\b).*graphics|\bintel(?:\(r\))?\s+u?hd\s*620\b|radeon.*(?:vega [35678]\b|r[23457] graphics|610m\b)/i.test(name);
  shared=/intel.*iris|radeon(?:\(tm\)|™) graphics|radeon(?:\(tm\)|™)?\s+(?:680m|780m)\b|radeon.*vega|intel.*graphics/i.test(name)&&!/\barc\b|geforce|radeon.*\brx\b/i.test(name)
 }catch{} // Debug renderer may be disabled. Frame timing still works.
 const cores=globalThis.navigator?.hardwareConcurrency||8,ram=globalThis.navigator?.deviceMemory||8;
 const small=renderer?.capabilities?.maxTextureSize<=4096;
 if(entry||small||ram<=2||cores<=2||shared&&(cores<=4||ram<=4))return 2;
 return shared||compact||cores<=4||ram<=4?1:0
}
export function initialDesktopTier(mode,compact=false,hint){
 // Stage starts each explicit profile selection with a fresh controller.
 requiredWindows=recoveryWindows;trialWindows=0;trialFrom=-1;skippedRecovery.fill(recoveryWindows);
 if(phone||mode==='high')return 0;
 if(mode==='low')return 2;
 if(mode==='medium')return 1;
 return hint??graphicsHint(null,compact)
}
export function setDesktopTier(value,economy=false){
 desktopTier=phone?0:Math.min(2,Math.max(0,value|0));
 desktopEco=desktopTier===2&&!!economy;
 return desktopTier
}

// Request two slow intervals to act, and much longer sustained headroom to
// recover. The resolution changes only after reducing the scene workload.
export function adjustDesktop(q,fps){
 if(phone||q.style!=='auto'||!Number.isFinite(fps)||fps<=0)return null;
 let tier=desktopTier,eco=desktopEco,scale=q.quality;
 q.badWindows=fps<40?(q.badWindows||0)+1:0;
 q.stalled=fps<28?(q.stalled||0)+1:0;
 q.goodWindows=fps>54?(q.goodWindows||0)+1:0;
 q.room=fps>41?(q.room||0)+1:0;
 if(q.stalled>=2){
  if(!eco){tier=2;eco=true}
  else scale=Math.max(.65,scale-(fps<18?.12:.075))
 }else if(q.badWindows>=2&&tier<2)tier++;
 else if(q.room>=5&&scale<1)scale=Math.min(1,scale+.055);
 else if(q.goodWindows>=Math.max(requiredWindows,skippedRecovery[desktopEco?3:desktopTier])&&(eco||tier>q.graphicsHint)){
  if(eco)eco=false;
  else tier--
 }
 // A cheap tier can sustain a high rate while its neighbour immediately
 // stalls. Back off only if the first two samples undo a promotion.
 // Keep fast downgrades and resolution recovery independent of this delay.
 const current=desktopEco?3:desktopTier,next=eco?3:tier;
 if(next<current){trialWindows=2;trialFrom=current}
 else if(next>current){
  // Preserve the original one-rank backoff. Only a skipped-rank
  // rollback adds a bounded retry delay at the failed boundary.
  if(trialWindows&&next>current+1&&trialFrom===current+1)
   skippedRecovery[trialFrom]=Math.min(skippedRecovery[trialFrom]*2,4*recoveryWindows);
  requiredWindows=trialWindows&&next===current+1?
   Math.min(requiredWindows*2,4*recoveryWindows):recoveryWindows;
  trialWindows=0;trialFrom=-1
 }else if(trialWindows>0){
  trialWindows--;
  if(!trialWindows){requiredWindows=recoveryWindows;if(trialFrom>=0)skippedRecovery[trialFrom]=recoveryWindows;trialFrom=-1}
 }
 if(tier===desktopTier&&eco===desktopEco&&Math.abs(scale-q.quality)<.0001)return null;
 q.stalled=q.goodWindows=q.room=q.badWindows=0;
 return {tier,eco,scale}
}
