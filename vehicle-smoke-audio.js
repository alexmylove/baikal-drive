// Short mechanical and breath sounds generated at the device and mixed into
// DriveAudio before its mute/ducking stage. No additional AudioContext.
const durations={pack:2.81,light:1.9,puff:1.08,exhale:2.27,finish:1.21};
const pan={pack:-.28,light:.335,puff:.04,exhale:.096,finish:.224};
const SR=24000,TAU=Math.PI*2;
const decay=f=>1-Math.exp(-TAU*f/SR);
const clamp=t=>Math.max(0,Math.min(t,1));
const smooth=t=>(t=clamp(t),t*t*(3-2*t));

// Stretch the envelope of cinematic breath, not the sound pitch.
const pace=(phase,slow,final)=>slow?(phase==='puff'?3/1.08*(final?2:1):phase==='exhale'?4.2/2.27*(final?2:1):1):1;
function synth(ctx,phase,speed=1){
  let seed=12731+phase.charCodeAt(1)*376;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216;
  const noise=()=>2*rand()-1;
  const out=ctx.createBuffer(1,Math.ceil(SR*durations[phase]*speed),SR),a=out.getChannelData(0);
  // Damped shell resonance and an upper sideband for hard contact transients.
  function tap(time,f,tail,gain,metal=0){
    time*=speed;
    const from=Math.round(SR*time),n=Math.min(a.length-from,Math.ceil(SR*tail*7.5));
    const stem=TAU*f/SR,harm=stem*(metal?1.87:1.476);
    for(let i=0;i<n;i++){
      const t=i/(SR*tail);
      const shell=Math.sin(stem*i)*.65+Math.sin(harm*i)*(.2+metal*.12);
      a[from+i]+=gain*(noise()*.83*Math.exp(-t*3.1)+shell*Math.exp(-t))*clamp(i*.21);
    }
  }
  // Flow through paper, foil, gas nozzle and lips, with internal turbulence.
  // High/low cutoffs use single-pole filters and independent envelopes.
  function flow(time,duration,gain,lo,hi,attack,release,air=0){
    time*=speed;duration*=speed;attack*=speed;release*=speed;
    const from=Math.round(SR*time),n=Math.min(a.length-from,Math.round(duration*SR));
    const c1=decay(lo),c2=decay(hi),c3=decay(air?37:112);
    let l=0,h=0,rough=0,resonator=0,old=0;
    for(let i=0;i<n;i++){
      const t=i/SR,u=i/n;
      const n0=noise();
      l+=c1*(n0-l);h+=c2*(n0-h);
      rough+=c3*(noise()-rough);
      const edge=smooth(t/attack)*smooth((duration-t)/release);
      let value=(h-l)*(.91+rough*(air?1.35:2.56));
      if(air){
        // Moving formant as the mouth narrows and relaxes. The resonator is
        // excited solely by noise. No sampled voice or pitched oscillator.
        const f=air>0?1315+351*Math.sin(Math.PI*u):911-236*u;
        const q=air>0?.931:.916;
        const next=(h-l)+2*q*Math.cos(TAU*f/SR)*resonator-q*q*old;
        old=resonator;resonator=next;
        value=(.645*value+(next-old)*.143)*(1.12-.33*u+rough);
      }
      a[from+i]+=gain*edge*value;
    }
  }
  function crinkle(time,duration,gain,count){
    flow(time,duration,.463*gain,710,5920,duration*.18,duration*.31);
    for(let i=0;i<count;i++){
      const t=rand(),v=Math.sin(Math.PI*t)*gain*(.224+rand()*.544);
      tap(time+t*duration,1230+rand()*2380,.00108+rand()*.0027,v);
    }
  }
  if(phase==='pack'){
    flow(.031,.511,.088,254,2144,.221,.209);
    crinkle(.401,.414,.085,36);
    tap(.631,742,.009,.088);tap(.668,385,.012,.054);
    crinkle(1.088,.224,.061,19);
    flow(1.209,.481,.071,1121,6040,.081,.217);
    crinkle(1.602,.299,.058,20);
    tap(1.932,616,.007,.084);tap(1.943,1114,.005,.046);
    flow(1.979,.553,.059,217,2198,.219,.261);
  }else if(phase==='light'){
    flow(.037,.418,.061,210,1900,.134,.188);
    // Flint wheel teeth accelerate into the gas valve click.
    for(let i=0;i<16;i++){
      const t=i/15;
      tap(.399+.142*(1-(1-t)**1.39),2581+rand()*1005,.0009+rand()*.0016,.024+t*.064,1);
    }
    tap(.523,1338,.011,.158,1);tap(.541,3721,.004,.094,1);
    flow(.516,.146,.165,410,3044,.012,.093);
    flow(.541,.719,.049,1464,7499,.042,.098);
    flow(.742,.656,.049,790,3134,.211,.342,1);
    tap(1.247,1678,.008,.072,1);
    flow(1.271,.391,.052,196,2511,.111,.171);
  }else if(phase==='puff'){
    flow(.014,1.036,.15,485,4155,.238,.347,1);
    flow(.053,.931,.042,2037,6810,.372,.38);
    for(let i=0;i<11;i++)tap(.179+.641*rand(),930+rand()*2161,.002,.006+.012*rand());
  }else if(phase==='exhale'){
    flow(.051,1.737,.152,202,2521,.279,.904,-1);
    flow(.091,1.441,.048,981,4793,.227,.867);
    flow(1.63,.367,.026,337,1890,.072,.237,-1);
  }else if(phase==='finish'){
    flow(.032,.316,.051,300,2670,.129,.143);
    crinkle(.284,.157,.041,10);
    flow(.415,.441,.049,177,1776,.184,.182);
    tap(.858,575,.011,.043);tap(.926,729,.009,.036);
  }
  return out;
}

export class SmokeAudio{
  constructor(){this.audio=null;this.bank=new Map();this.finalBreath=false}
  setAudio(audio){
    if(this.audio===audio)return;
    this.stop();this.audio=audio;this.bank.clear();this.ctx=null;
  }
  stop(){
    if(!this.source)return;
    try{this.source.stop()}catch{}
    this.source.disconnect();this.panner?.disconnect();this.accent?.disconnect();this.accent=null;
    for(const node of this.space??[])node.disconnect();this.space=null;
    this.panner=null;this.source=null;this.phase=null;
  }
  update(phase,t,play,slow=false){
    const final=!!(this.finalBreath&&slow&&(phase==='puff'||phase==='exhale'));
    const speed=pace(phase,slow,final),key=speed===1?phase:phase+'-cinematic'+(final?'-final':'');
    const audio=this.audio;
    const ctx=audio?.ctx,sink=audio?._g?.limiter||audio?._g?.damp;
    if(!play||!durations[phase]||!audio?.enabled||audio?.paused||!sink||!ctx||ctx.state!=='running'){
      this.stop();return;
    }
    if(this.ctx!==ctx){
      this.stop();this.bank.clear();this.ctx=ctx;
    }
    const now=ctx.currentTime;
    if(this.phase===key&&Math.abs(now-this.started-t)<.157)return;
    this.stop();
    if(t>durations[phase]*speed-.016)return;
    if(!this.bank.has(key))this.bank.set(key,synth(ctx,phase,speed));
    const source=ctx.createBufferSource();
    source.buffer=this.bank.get(key);
    // The existing buffer already carries the inhale / air attack and tail.
    // Accent only the final pair, upstream of normal limiting, mute and pause.
    let output=source;
    if(final){
      this.accent=ctx.createGain();
      const envelope=phase==='puff'?[[0,1.08],[2.5,1.38],[5.3,1.26]]:[[0,.87],[1.55,1.48],[4.4,1.34],[7.8,.93]];
      let gain=envelope[0][1];
      for(let i=1;i<envelope.length;i++){
        const [u,a]=envelope[i-1],[v,b]=envelope[i];
        if(t>=v)gain=b;
        else if(t>u){gain=a+(b-a)*clamp((t-u)/(v-u));break}
      }
      this.accent.gain.setValueAtTime(gain,now);
      for(const [at,value] of envelope)if(at>t)this.accent.gain.linearRampToValueAtTime(value,now+at-t);
      output=source.connect(this.accent);
      // Mild, dark stereo early reflections of the existing breath. These
      // are runtime effects on the same SFX only – no track, new recording,
      // second context, feedback loop, or sound escaping master/mute.
      if(phase==='exhale'&&ctx.createDelay){
        this.space=[];
        for(const [delay,level,hz,side] of [[.084,.18,2200,-.34],[.173,.11,1400,.30]]){
          const tap=ctx.createDelay(.25),filter=ctx.createBiquadFilter(),wet=ctx.createGain();
          tap.delayTime.value=delay;filter.type='lowpass';filter.frequency.value=hz;wet.gain.value=level;
          output.connect(tap).connect(filter).connect(wet);
          this.space.push(tap,filter,wet);
          if(ctx.createStereoPanner){const pan=ctx.createStereoPanner();pan.pan.value=side;wet.connect(pan).connect(sink);this.space.push(pan)}
          else wet.connect(sink)
        }
      }
    }
    if(ctx.createStereoPanner){
      this.panner=ctx.createStereoPanner();this.panner.pan.value=pan[phase];
      output.connect(this.panner).connect(sink);
    }else output.connect(sink);
    this.phase=key;this.started=now-t;this.source=source;
    source.start(now,Math.max(0,t));
  }
}
