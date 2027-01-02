// The old timer only fires on a presented game frame. Subdivide its observed
// beats instead of dividing seconds: at 60 FPS a 52 ms threshold used to
// fire every fourth frame, not every 52 ms. No bursts after a suspended tab.
export class MirrorCadence {
 due(t,base,gain,lastDraw) {
  if(gain===1)return t-lastDraw>=base; // pristine Low and submerged clocks
  if(lastDraw<0||this.base!==base||this.gain!==gain||t<this.sample||t-this.sample>.25){
   this.base=base;this.gain=gain;this.sample=this.beat=t;this.span=base;
   this.frames=this.prevFrames=this.third=0;
   this.part=1;this.odd=false;this.pressure=this.recovery=this.recoveryFrames=0;this.budget=false;
   return true
  }
  const elapsed=t-this.sample;this.sample=t;
  // Only shed *extra* passes under sustained overload. Never lower texture
  // resolution or run more passes than fresh simulation/presented frames.
  if(elapsed>0){
   this.frames++;
   if(elapsed>1/27){
    this.pressure=Math.min(1,this.pressure+elapsed);
    this.recovery=this.recoveryFrames=0;
    if(this.pressure>.7)this.budget=true
   }else{
    this.pressure=Math.max(0,this.pressure-elapsed*.5);
    if(this.budget){
     // Simulation time advances in 1/120 s steps. At 36 FPS a steady
     // 3,3,4-step sequence never clears a per-frame 1/34 s test.
     // Measure the whole recovery window, allowing one tick of clock
     // uncertainty so exactly 34 FPS cannot masquerade as headroom.
     this.recovery+=elapsed;this.recoveryFrames++;
     if(this.recoveryFrames<34*(this.recovery-1/120)){
      this.recovery=this.recoveryFrames=0
     }else if(this.recovery>1.8){
      if(this.recoveryFrames>34*(this.recovery+1/120))this.budget=false;
      this.recovery=this.recoveryFrames=0
     }
    }
   }
  }
  if(t-this.beat>=base){
   // Both boosted modes use thirds. Only predict after two equal Low
   // beats measured in frames with fresh simulation time.
   this.third=this.frames===this.prevFrames&&this.frames%3===0?this.frames/3:0;
   this.prevFrames=this.frames;this.frames=0;
   // Medium spreads three samples over two Low intervals. Skip the middle
   // beat only if the preceding 2/3 sample actually ran. A missed frame
   // or sustained overload falls back to the original Low beat.
   const skip=gain===1.5&&!this.odd&&!this.budget&&this.part===2;
   this.span=t-this.beat;this.beat=t;this.part=1;this.odd=!this.odd;
   if(gain===1.5&&this.odd&&!skip)this.part=2;
   return !skip
  }
  if(this.budget||t<=lastDraw)return false;
  if(gain===1.5){
   if(this.part!==1)return false;
   const part=this.odd?1:2,target=this.span*part/3,expected=this.third*part;
   // At least two ticks per frame keep the rounding margin below a
   // frame. Resolve borderline samples against the stable frame count.
   const early=target-(t-this.beat);
   if(expected&&this.frames<=expected&&this.span+1e-8>=this.third*6/120&&
      early>1e-8&&early<=(1+part/3)/120+1e-8){
    // A slower desktop frame can already occupy the last slot before
    // the Low beat. Keep the nearest 2/3 sample despite stale thirds.
    const lastSlot=base===.095&&part===2&&elapsed>=2.5/120&&
      elapsed<=1/27&&early<=elapsed*.5+1e-8&&t-this.beat+elapsed>=base;
    if(this.frames<expected&&!lastSlot)return false
   }else if(early>elapsed*.5+1e-8)return false;
   this.part=2;return true
  }
  if(this.part>=3)return false;
  // At 55–59 FPS a six-frame beat can span 12–14 simulation ticks.
  // Allow one tick of rounding in elapsed time plus the corresponding
  // fraction of a tick in the previous span, only on the predicted frame.
  const slack=this.third&&this.frames===this.third*this.part?(1+this.part/3)/120:0;
  const phase=t-this.beat;
  // A desktop Low beat can be one presentation longer than the next one.
  // Reserve the last reachable slot before that next beat only when its
  // previous-frame pace would otherwise leave an unfinished subdivision.
  // Keep the normal stable prediction and the pressure gate above.
  const pace=Math.max(elapsed,this.span/Math.max(1,this.prevFrames));
  const lastSlot=base===.095&&this.span>base+1/120+1e-8&&elapsed>=2.5/120&&
    base-phase>=2/120-1e-8&&phase+pace*(3-this.part)+1e-8>=base;
  if(!lastSlot&&phase+slack+1e-8<this.span*this.part/3)return false;
  this.part++;return true
 }
}
