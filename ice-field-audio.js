// Genuine field recordings. The bank is local, decoded once and only after a real
// ice step on an unlocked context. Never start a voice from a loader or a timer.
import {iceCues} from './ice-field-cues.js';
const bank = new URL('./assets/ice-audio/ice-field.mp3', import.meta.url);
export class IceFieldAudio {
  constructor(owner, random=Math.random, load=url=>fetch(url)) {
    this.owner=owner; this.random=random; this.load=load;
    this.ctx=null; this.buffer=null; this.pending=null; this.next=0; this.steps=0;
    this.last=-1; this.voice=null; this.valid=null; this.retry=-Infinity; this.generation=0;
  }
  allowed(check=this.valid) {
    const o=this.owner;
    return o.enabled && !o.paused && o.ctx?.state==='running' &&
      (o.level??1)>0 && typeof check==='function' && !!check();
  }
  prime(c) {
    if(this.buffer||this.pending||c.currentTime<this.retry)return;
    const generation=this.generation;
    this.pending=Promise.resolve().then(()=>this.load(bank)).then(r=>{
      if(!r.ok)throw Error('Ice recording unavailable');
      return r.arrayBuffer();
    }).then(bytes=>c.decodeAudioData(bytes)).then(b=>{
      if(generation===this.generation && this.ctx===c) this.buffer=b;
    }).catch(()=>{ if(generation===this.generation)this.retry=c.currentTime+30; })
      .finally(()=>{if(generation===this.generation)this.pending=null;});
  }
  step(check) {
    if(!this.allowed(check)){this.stop();return;}
    const c=this.owner.ctx;
    if(this.ctx!==c){this.dispose();this.ctx=c;}
    this.valid=check; this.prime(c);
    // Natural shallow boot contact is already produced by DriveAudio.foot.
    // The lake should answer occasionally, not play a laser with every stride.
    if(!this.steps && !this.next) this.steps=2+Math.floor(this.random()*3);
    if(this.steps>0 && --this.steps>0)return;
    if(!this.buffer||this.voice||c.currentTime<this.next)return;
    let i=Math.floor(this.random()*iceCues.length);
    if(i===this.last)i=(i+1+Math.floor(this.random()*(iceCues.length-1)))%iceCues.length;
    this.last=i;
    const [offset,length,weight]=iceCues[i], n=c.currentTime, src=c.createBufferSource(), gain=c.createGain();
    src.buffer=this.buffer; src.playbackRate.value=.984+.032*this.random();
    gain.gain.value=(.35+.19*this.random())*weight;
    const pan=c.createStereoPanner?.();
    src.connect(gain); if(pan){pan.pan.value=(this.random()-.5)*1.12;gain.connect(pan);}
    (pan||gain).connect(this.owner._g.master);
    const v={src,gain,pan};
    src.onended=()=>{try{src.disconnect();gain.disconnect();pan?.disconnect();}catch{}if(this.voice===v)this.voice=null;};
    this.voice=v; src.start(n,offset,length); // Never replay or seek the radio.
    this.steps=3+Math.floor(this.random()*8); this.next=n+2.6+7.5*this.random();
  }
  update() { if(this.valid&&!this.allowed())this.stop(); }
  stop(){
    this.valid=null; this.steps=0; this.next=0;
    const v=this.voice; this.voice=null;
    if(v){
      try {const n=this.ctx.currentTime;
        v.gain.gain.cancelScheduledValues(n); v.gain.gain.setValueAtTime(v.gain.gain.value,n);
        v.gain.gain.linearRampToValueAtTime(0,n+.026);v.src.stop(n+.028);
      } catch{}
    }
  }
  dispose(){this.stop();++this.generation;this.buffer=null;this.pending=null;this.ctx=null;this.retry=-Infinity;}
}
