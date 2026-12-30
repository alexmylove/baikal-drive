// The old timer only fires on a presented game frame. Subdivide its observed
// beats instead of dividing seconds: at 60 FPS a 52 ms threshold used to
// fire every fourth frame, not every 52 ms. No bursts after a suspended tab.
export class MirrorCadence {
 due(t,base,gain,lastDraw) {
  if(gain===1)return t-lastDraw>=base; // pristine Low and submerged clocks
  if(lastDraw<0||this.base!==base||this.gain!==gain||t<this.sample||t-this.sample>.25){
   this.base=base;this.gain=gain;this.sample=this.beat=t;this.span=base;
   this.part=1;this.odd=false;this.pressure=this.recovery=this.recoveryFrames=0;this.budget=false;
   return true
  }
  const elapsed=t-this.sample;this.sample=t;
  // Only shed *extra* passes under sustained overload. Never lower texture
  // resolution or run more passes than fresh simulation/presented frames.
  if(elapsed>0){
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
   const target=this.span*(this.odd?1:2)/3;
   if(this.part!==1||t-this.beat+elapsed*.5+1e-8<target)return false;
   this.part=2;return true
  }
  if(this.part>=3||t-this.beat+1e-8<this.span*this.part/3)return false;
  this.part++;return true
 }
}
