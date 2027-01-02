import {IceFieldAudio} from './ice-field-audio.js';
// The field SFX are local assets. The graph is created on the first enabled
// gesture and its size is independent of trip length, speed and frame rate.
const sat = x => Math.max(0, Math.min(1, x || 0));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const TAU = Math.PI * 2;
const seedNoise = seed => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
};

// Two combustion events per crank revolution. The firing sequence is a
// loop of many distinct cycles. Valve ticks, pulse spacing, cylinder balance
// and exhaust reflections therefore change in time, even at constant RPM.
function cylinders(ctx) {
  const rate = 28000, beat = 200, count = 256;
  const n = beat * count, noise = seedNoise(5817);
  const firing = ctx.createBuffer(1, n, rate), gear = ctx.createBuffer(1, n, rate);
  const exhaust = firing.getChannelData(0), mechanics = gear.getChannelData(0);
  const trim = [1.01, 0.93, 1.055, 0.97];
  // Precompute the common pulse envelope once, keeping the expensive
  // trigonometry independent of the number of cycles in the recording.
  const len = Math.ceil(beat * 1.6);
  const attack = new Float32Array(len), reflected = new Float32Array(len);
  const tap = new Float32Array(len), hiss = new Float32Array(len);
  for (let j = 0; j < len; j++) {
    const t = j / beat, tail = Math.max(0, t - 0.275), valve = Math.max(0, t - 0.44);
    attack[j] = (1 - Math.exp(-44*t)) * 1.28;
    reflected[j] = 0.64 * (1 - Math.exp(-24*tail)) * Math.exp(-4.6*tail);
    tap[j] = Math.sin(TAU * 7.3*t) * Math.exp(-12*t) +
      0.6 * Math.sin(TAU * 11*valve) * Math.exp(-20*valve);
    hiss[j] = 0.33 * Math.exp(-12*t);
  }
  for (let i = 0; i < count; i++) {
    const power = trim[i % 4] * (1 + 0.095 * noise());
    const offset = i * beat + Math.round(beat * 0.011 * noise());
    const decay = Math.exp(-(5.2 + noise() * 0.5) / beat);
    let pressure = 1;
    for (let j = 0; j < len; j++) {
      const k = (offset + j + n) % n;
      exhaust[k] += power * (attack[j] * pressure - reflected[j]);
      mechanics[k] += tap[j] + noise() * hiss[j];
      pressure *= decay;
    }
  }
  let dc = 0;
  for (let i = 0; i < n; i++) dc += exhaust[i];
  for (let i = 0; i < 4 * beat; i++) {
    const p = i * TAU / beat;
    const low = 0.057 * Math.sin(p * 0.5) + 0.023 * Math.sin(p * 0.25 + 0.5) - dc/n;
    const high = 0.081 * Math.sin(2.5 * p) + 0.062 * Math.sin(4 * p + 1);
    for (let k = i; k < n; k += 4 * beat) {
      exhaust[k] += low;
      mechanics[k] += high;
    }
  }
  return { firing, gear, rpm: 30 * rate / beat };
}

// Stationary noise, snow grains and the shoreline are independent stereo
// fields. Wrap the coloured noise filters with a short overlap at the seam.
function texture(ctx, mode, seed) {
  // The highest useful band here is only 5 kHz. Keep generated fields
  // independent of hardware sampling rates (including 96/192 kHz DACs).
  const sr = mode === 'lake' ? 16000 : 24000;
  const seconds = mode === 'lake' ? 13 : mode === 'snow' ? 3.8 : 3.1;
  const n = Math.round(sr * seconds), overlap = Math.round(sr * 0.055);
  const buffer = ctx.createBuffer(2, n, sr), rnd = seedNoise(seed);
  const tint = f => 1 - Math.exp(-TAU * f / sr);
  const r1 = tint(130), r2 = tint(1080), r3 = tint(5100), decay = 1 - tint(34);
  for (let side = 0; side < 2; side++) {
    const channel = buffer.getChannelData(side);
    let low = 0, mid = 0, high = 0, grain = 0, foam = 0, swell = 0;
    for (let i = 0; i < n + overlap; i++) {
      const noise = rnd();
      low += r1 * (noise - low);
      mid += r2 * (noise - mid);
      high += r3 * (noise - high);
      if (mode !== 'air') {
        grain *= decay;
        if (rnd() > 1 - 225 / sr) grain += 0.2 + 0.16 * rnd();
      }
      let out;
      if (mode === 'lake') {
        // Breaking fronts share their rhythm but reach each side at slightly
        // different times. Foam follows the heavier swell.
        if ((i & 63) === 0) {
          const phi = (i / sr + 0.047 * side) * TAU / seconds;
          const a = 5 * phi + 0.66 * Math.sin(2 * phi) + 0.21 * Math.sin(7 * phi);
          swell = 0.6 + 0.31 * Math.sin(a) + 0.09 * Math.sin(3 * phi);
          foam = Math.pow(0.5 + 0.5 * Math.sin(a - 0.8), 3) * (0.73 + 0.24 * Math.sin(4 * phi));
        }
        out = low * (0.78 + 2.95 * swell) + (mid - low) * (0.16 + 0.75 * foam) +
          (high - mid) * (0.08 + 0.57 * foam) * (0.58 + grain * 2.1);
      } else if (mode === 'snow') {
        out = mid * 0.56 + (high - mid) * grain * 3.7 + low * 1.4;
      } else {
        out = noise * 0.42 + mid * 0.51 + low * 1.85;
      }
      out *= mode === 'lake' ? 0.61 : 0.74;
      if (i < n) channel[i] = out;
      else {
        const k = i - n, a = k / overlap;
        channel[k] = a * channel[k] + (1 - a) * out;
      }
    }
  }
  return buffer;
}

// Random drops striking sheet metal and glass. Each impulse has a different
// short resonance and decay. Wrap tails across the loop boundary.
function drops(ctx) {
  const sr = 22050, n = sr * 5, buffer = ctx.createBuffer(2,n,sr);
  const rnd = seedNoise(98601);
  for (let side = 0; side < 2; side++) {
    const channel = buffer.getChannelData(side);
    for (let j = 0; j < 570; j++) {
      const start = Math.floor((rnd()+1)*n*0.5);
      const omega = TAU * (1550 + 1130 * rnd()) / sr;
      const decay = Math.exp(-1 / (sr * (0.0045 + 0.003 * rnd())));
      let level = 0.054 + 0.32 * ((rnd()+1)*0.5) ** 4;
      for (let i = 0; i < 630; i++) {
        channel[(start+i)%n] += level * (Math.sin(omega*i) + 0.47 * rnd());
        level *= decay;
      }
    }
  }
  return buffer;
}

function graph(ctx) {
  const link = (a, ...nodes) => {
    let cursor = a;
    for (const n of nodes) { cursor.connect(n); cursor = n; }
    return a;
  };
  const gain = (v = 0) => {
    const g = ctx.createGain();
    g.gain.value = v;
    return g;
  };
  const filter = (type, f, q = 0.7, level = 0) => {
    const b = ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    b.gain.value = level;
    return b;
  };
  const loop = (buffer, offset = 0) => {
    const n = ctx.createBufferSource();
    n.buffer = buffer;
    n.loop = true;
    n.start(0, offset);
    return n;
  };
  const osc = (frequency, wave = null) => {
    const n = ctx.createOscillator();
    n.frequency.value = frequency;
    if (wave) n.setPeriodicWave(wave);
    n.start();
    return n;
  };
  const source = cylinders(ctx);
  const air = texture(ctx, 'air', 72911);
  const snow = texture(ctx, 'snow', 518991);
  const lake = texture(ctx, 'lake', 53191);
  const master = gain();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.knee.value = 6;
  limiter.ratio.value = 8;
  limiter.attack.value = 0.004;
  limiter.release.value = 0.18;
  // Preserve ordinary dynamics, rounding off only the rare peaks where a
  // collision, horn and a passing vehicle coincide with full-throttle audio.
  const safety = ctx.createWaveShaper();
  safety.curve = Float32Array.from({ length: 1025 }, (_, i) => {
    const x = i / 512 - 1;
    return Math.abs(x) < 0.78 ? x : Math.sign(x) * (0.78 + 0.22 * Math.tanh((Math.abs(x) - 0.78) / 0.22));
  });
  const damp = gain(1);
  // Common stereo output for music and road sounds. Leave ordinary peaks
  // untouched, including fades between decks. Only round peaks near full scale.
  const output = ctx.createWaveShaper();
  output.curve = Float32Array.from({ length: 4097 }, (_, i) => {
    const x = i / 2048 - 1;
    return Math.abs(x) <= .82 ? x : Math.sign(x) * (.82 + .16 * Math.tanh((Math.abs(x) - .82) / .16));
  });
  link(limiter, safety, damp, master, output, ctx.destination);
  const exterior = gain(1), windows = filter('lowpass', 14500, -1.5);
  link(exterior, windows, limiter);

  const fire = loop(source.firing), valves = loop(source.gear);
  fire.playbackRate.value = valves.playbackRate.value = 780 / source.rpm;
  const motor = gain(), shell = filter('lowpass', 1200, -1);
  const tick = gain(), intake = gain(), intakeFilter = filter('bandpass', 640, 0.87);
  link(fire, filter('highpass', 31, -1.5), filter('peaking', 113, 1.24, 2.5),
    filter('peaking', 335, 1.15, 2.4), filter('peaking', 570, 1.33, 2.5), shell, motor, limiter);
  link(valves, filter('highpass', 260, -1), filter('lowpass', 3600, -2), tick, limiter);
  const breath = gain(0.58);
  link(fire, gain(0.94), breath.gain);
  link(loop(air, 0.31), intakeFilter, breath, intake, limiter);
  // TSI induction air is broad-band. The compressor pitch follows boost
  // with more inertia than the crank. The bypass valve vents on pedal lift.
  const turbo = gain(), release = gain(), compressor = filter('bandpass', 2400, 4.1);
  link(loop(air, 2.45), compressor, turbo, limiter);
  link(loop(air, 0.49), filter('bandpass', 1920, 0.91), release, limiter);

  const road = gain(), asphalt = loop(air, 1.26), tyreFilter = filter('lowpass', 1250, -1);
  link(asphalt, filter('highpass', 33), filter('peaking', 145, 1.25, 4), tyreFilter, road, exterior);
  const wind = gain(), gust = filter('lowpass', 2300, -1.5);
  link(loop(air, 0.85), filter('highpass', 190), gust, wind, exterior);
  // The bird is outside the car. Reuse its existing unpitched air loop
  // without a second source, asset, or the parked Jetta's window filter.
  const flightWind=gain();link(gust,flightWind,limiter);
  const crunch = gain(), crystals = loop(snow, 0.21);
  link(crystals, filter('highpass', 220), filter('lowpass', 4400), crunch, exterior);
  const slide = gain(), slideFilter = filter('bandpass', 1150, 3.2);
  link(loop(air, 1.83), slideFilter, filter('peaking', 1450, 6, 4), slide, exterior);
  const brake = gain(), disk = filter('bandpass', 2300, 8.5);
  link(loop(air, 2.73), disk, brake, exterior);
  const abs = gain(), chatter = gain(0.42);
  link(osc(12.8), gain(0.4), chatter.gain);
  link(loop(snow, 2.11), filter('bandpass', 116, 1.9), chatter, abs, limiter);
  const water = gain();
  link(loop(lake), filter('highpass', 50), water, exterior);
  const rain = gain(), roof = gain(), spray = gain();
  link(loop(air, 0.19), filter('highpass', 560), filter('lowpass', 6800), rain, exterior);
  // Rain on the roof reaches the cabin through the body as well as the air.
  link(loop(drops(ctx)), filter('lowpass', 3000), roof, limiter);
  // Two CC0 field recordings from inside a parked car. Start each only
  // when its weather is first selected. Delay independent high-frequency
  // returns so the stereo image follows impacts on both sides of the roof.
  function field(name) {
    const bus=gain(), record={bus,loaded:false,pending:null,retry:0};
    link(bus,limiter);
    record.load=()=>{
      if(record.pending||ctx.currentTime<record.retry||!ctx.decodeAudioData)return;
      record.pending=fetch(new URL('assets/weather/'+name+'.mp3',import.meta.url))
        .then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})
        .then(b=>ctx.decodeAudioData(b))
        .then(b=>{
          if(ctx.state==='closed')return;
          const source=loop(b,Math.random()*b.duration);
          link(source,gain(.89),bus);
          if(ctx.createStereoPanner){
            for(const sign of [-1,1]){
              const p=ctx.createStereoPanner();p.pan.value=sign*.86;
              const add=loop(b,sign>0?b.duration*.23:b.duration*.61);
              link(add,filter('highpass',sign>0?595:820,.64),gain(.38),p,bus)
            }
          }
          record.loaded=true
        }).catch(e=>{record.pending=null;record.retry=ctx.currentTime+30;console.warn('Запись дождя',name,e)})
    };
    return record
  }
  const patter=field('roof'),pour=field('downpour');
  link(loop(snow, 0.83), filter('bandpass', 2700, 0.74), spray, exterior);
  const strike = gain(), rumble = gain(), thunderFilter = filter('lowpass', 172, 0.77);
  link(loop(air, 0.91), filter('lowpass', 1200), strike, exterior);
  link(loop(lake, 3.19), filter('highpass', 27), thunderFilter, rumble, exterior);

  const pass = gain(), traffic = loop(source.firing, 0.23);
  const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1);
  const whoosh = filter('bandpass', 920, 0.5);
  link(traffic, filter('lowpass', 510), gain(0.59), pass);
  link(loop(air, 0.63), whoosh, gain(1.47), pass);
  link(pass, pan, exterior);

  // Preallocated effect voices avoid starting oscillators on every impact or
  // accumulating callbacks when frames stall. All envelopes have finite ends.
  const horn = gain(), pilotHorn = gain(), bump = gain(), crash = gain(), shift = gain();
  const tone = ctx.createPeriodicWave(new Float32Array(7),
    Float32Array.from([0, 1, 0.52, 0.33, 0.19, 0.12, 0.04]));
  const hi=osc(405,tone),lo=gain(.84);
  link(osc(492,tone),lo);
  // Same timbre, separate envelopes: cancelling the pilot never clips manual H.
  hi.connect(horn);lo.connect(horn);hi.connect(pilotHorn);lo.connect(pilotHorn);
  link(horn, exterior);link(pilotHorn, exterior);
  link(loop(air, 0.15), filter('bandpass', 86, 2.1), bump, limiter);
  link(loop(air, 1.6), filter('lowpass', 1800), filter('peaking', 125, 1, 6), crash, limiter);
  link(loop(snow, 1.3), filter('bandpass', 180, 1.1), shift, limiter);
  return {
    master, output, windows, exterior, motor, shell, fire, valves, tick, intake, intakeFilter,
    turbo, compressor, release, damp, rain, roof, spray, patter, pour, strike, rumble, thunderFilter,
    road, asphalt, tyreFilter, wind, gust, flightWind, crunch, crystals, slide, slideFilter, brake,
    disk, abs, water, pass, pan, traffic, whoosh, horn, pilotHorn, bump, crash, shift,
    baseRpm: source.rpm
  };
}

function target(param, value, now, tau = 0.045) {
  // One current target, no gain/frequency ramps queued into future frames.
  param.cancelScheduledValues(now);
  param.setTargetAtTime(value, now, tau);
}
function envelope(node, now, peak, duration, attack, hold = 0) {
  const g = node.gain;
  g.cancelScheduledValues(now);
  g.setValueAtTime(0, now);
  g.linearRampToValueAtTime(peak, now + attack);
  if (hold) g.setValueAtTime(peak, now + attack + hold);
  g.exponentialRampToValueAtTime(0.00001, now + duration);
  g.setValueAtTime(0, now + duration + 0.01);
}

export class DriveAudio {
  constructor() {
    this.enabled = false;
    this.paused = false;
    this.ctx = null;
    this._g = null;
    this._last = -1;
    this._pass = 0;
    this._gear = 0;
    this._shock = 0;
    this._boost = 0;
    this._muffle = 0;
    this._storm = 0;
    this._engine = false;
    this._thunderAt = -10;
    this._hornAt = this._impactAt = this._bumpAt = this._shiftAt = -10;
  }

  get output(){return this._g?.output}
  setVolume(level){
    this.level=sat(level);
    if(this.level===0)this._iceField?.stop();
    if(this.ctx&&!this.paused&&this.enabled)target(this._g.master.gain,.84*this.level,this.ctx.currentTime,.025)
  }
  enable(enabled = true) {
    this.enabled = !!enabled;
    if (this.enabled && !this.ctx) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return (this.enabled = false);
      try {
        this.ctx = new AC({ latencyHint: 'interactive' });
        this._g = graph(this.ctx);
      } catch {
        this.dispose();
        return false;
      }
    }
    this._gate();
    return this.enabled;
  }
  endFlightWind(){if(this.ctx)target(this._g.flightWind.gain,0,this.ctx.currentTime,.13)}
  pause(paused = true) {
    this.paused = !!paused;
    this._gate();
  }
  muffle(amount = 1) {
    this._muffle = sat(amount);
    if (this.ctx) target(this._g.damp.gain, 1 - this._muffle * 0.96, this.ctx.currentTime, 0.07);
  }
  _gate() {
    if (!this.ctx) return;
    const ctx = this.ctx, g = this._g, now = ctx.currentTime;
    if (this.enabled && !this.paused) {
      // Also queue a resume after an in-flight suspend on fast toggles.
      ctx.resume().catch(() => {});
      target(g.master.gain, 0.84*(this.level??1), now, 0.018);
    } else {
      this._iceField?.stop();
      this._pilotHornHeld=false;
      // Silence after the compressor to avoid leaking delayed transients.
      for (const voice of [g.master, g.horn, g.pilotHorn, g.bump, g.crash, g.shift, g.motor, g.tick,
          g.intake, g.turbo, g.release, g.road, g.wind, g.flightWind, g.crunch, g.slide, g.brake,
          g.abs, g.water, g.pass, g.rain, g.roof, g.spray, g.patter.bus, g.pour.bus, g.strike, g.rumble]) {
        voice.gain.cancelScheduledValues(now);
        voice.gain.setValueAtTime(0, now);
      }
      this._last = -1;
      this._pass = this._shock = this._gear = this._boost = this._storm = 0;
      this._thunderAt = -10;
      if (!this.enabled) ctx.suspend().catch(() => {});
    }
  }
  foot(kind, iceMoving) {
    if (!this.enabled || this.paused || !this.ctx) return;
    if(kind==='ice'){
      if(this.ctx.state!=='running'||this.level===0||!iceMoving?.())return;
      (this._iceField??=new IceFieldAudio(this)).step(iceMoving);
    }else this._iceField?.stop();
    const c=this.ctx, src=c.createBufferSource(), gain=c.createGain(), tone=c.createBiquadFilter();
    const stone=kind==='stone',gravel=kind==='gravel';
    const b=c.createBuffer(1,Math.floor(c.sampleRate*.209),c.sampleRate),values=b.getChannelData(0);
    for(let i=0;i<values.length;i++){
      const t=i/c.sampleRate;
      const shoe=.31*Math.sin(t*(stone?830:626))*Math.exp(-35*t);
      const sand=(Math.random()-.5)*(gravel?.62:.29)*(Math.exp(-28*t)+.47*Math.exp(-62*Math.abs(t-.084)));
      values[i]=(shoe+sand)*Math.min(t*201,1)
    }
    src.buffer=b;src.playbackRate.value=.945+Math.random()*.15;
    tone.type='lowpass';tone.frequency.value=gravel?3500:stone?1890:1200;
    gain.gain.value=.177;src.connect(tone).connect(gain).connect(this._g.master);
    src.start()
  }
  shutter(){
    const c=this.ctx;if(!this.enabled||this.paused||!c||c.state!=='running'||this.level===0)return;
    const length=Math.floor(c.sampleRate*.11),buffer=c.createBuffer(1,length,c.sampleRate),v=buffer.getChannelData(0);
    let r=0x4788;
    for(let i=0;i<length;i++){
      const t=i/c.sampleRate;
      r=(Math.imul(r,1664525)+1013904223)>>>0;
      const n=(r/4294967296-.5),u=t-.054;
      const a=Math.exp(-155*t)*Math.min(t*900,1),b=u>0?Math.exp(-120*u)*Math.min(u*700,1):0;
      v[i]=(.56*n+.19*Math.sin(t*8400))*a+(.45*n+.09*Math.sin(u*4700))*b;
    }
    const source=c.createBufferSource(),gain=c.createGain(),filter=c.createBiquadFilter();source.buffer=buffer;gain.gain.value=.28;
    filter.type='highpass';filter.frequency.value=560;source.connect(filter).connect(gain).connect(this._g.master);
    source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect()};source.start()
  }
  pilotHorn(seconds) {
    if (!this.enabled || this.paused || !this.ctx) return;
    const held=seconds>0;
    if (!!this._pilotHornHeld===held) return;
    this._pilotHornHeld=held;
    const now=this.ctx.currentTime,node=this._g.pilotHorn;
    if (held) {
      // Finite end even if the foreground frame loop stalls or exits.
      const duration=clamp(seconds,.12,.9);
      envelope(node,now,.235,duration,.013,Math.max(0,duration-.075));
    } else {
      target(node.gain,0,now,.012);
    }
  }
  horn() {
    if (!this.enabled || this.paused || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this._hornAt < 0.31) return;
    this._hornAt = now;
    envelope(this._g.horn, now, 0.235, 0.31, 0.013, 0.17);
  }
  impact(speed) {
    if (!this.enabled || this.paused || !this.ctx || !(speed > 0.34)) return;
    const now = this.ctx.currentTime;
    if (now - this._impactAt < 0.15) return;
    this._impactAt = now;
    const force = Math.sqrt(sat(speed / 13));
    envelope(this._g.crash, now, 1.2 * force, 0.22 + 0.4 * force, 0.003);
    envelope(this._g.bump, now, 1.35 * force, 0.45, 0.007);
    this._bumpAt = now;
  }
  thunder(strength = 1) {
    if (!this.enabled || this.paused || !this.ctx || !(strength > 0)) return;
    const now = this.ctx.currentTime;
    if (now - this._thunderAt < 1.65) return;
    this._thunderAt = now;
    const g = this._g, level = sat(strength), tail = g.rumble.gain;
    envelope(g.strike, now, level ** 1.65 * 0.83, 1.31, 0.023);
    target(g.thunderFilter.frequency, 86 + level * 111, now, 0.05);
    tail.cancelScheduledValues(now);
    tail.setValueAtTime(0,now);
    // Two distant reflections, with a much longer bass tail than the crack.
    for (const [t,v] of [[0.08,1.8],[0.39,0.87],[0.65,1.22],[1.12,0.52],
        [1.32,0.64],[1.84,0.29],[2.65,0.11],[3.3,0.055],[4.3,0]])
      tail.linearRampToValueAtTime(level * v, now + t);
  }

  update(car, state = {}) {
    this._iceField?.update();
    if (!this.enabled || this.paused || !this.ctx) return;
    const g = this._g, now = this.ctx.currentTime, elapsed = now - this._last;
    // Weather emits thunder for one frame, even between mixer updates.
    const storm = state.winter ? 0 : sat(state.thunder);
    if (storm > 0.04 && this._storm <= 0.04) this.thunder(storm);
    this._storm = storm;
    if (this._last >= 0 && elapsed < 0.006) return;
    const dt = clamp(state.dt || elapsed, 0.006, 0.2);
    const fresh = this._last < 0 || elapsed > 0.45;
    this._last = now;
    const cockpit = !!state.cockpit, winter = !!state.winter;
    const on = state.engine !== false;
    const rpm = clamp(car.rpm || 780, 560, 6800);
    const rev = sat((rpm - 780) / 5500);
    const pedal = sat(state.throttle ?? car.throttle), brake = sat(state.brake ?? car.brake);
    const load = sat(0.68 * sat(car.throttle ?? pedal) + 0.32 * pedal);
    const speed = Math.abs(car.speed || 0);
    const roll = sat(speed / 32), moving = sat(speed / 4);
    const rough = sat(state.roughness), slip = sat(car.slip);
    const loud = on ? (cockpit ? 0.45 : 1) : 0;
    const boost = on ? sat(car.boost) : 0;
    const overlap = sat(car.shiftCut / 0.032);
    const firePower = 1 - 0.105 * overlap - 0.68 * sat(car.limiter);
    const pulse = rpm / g.baseRpm * (1 + (1 - rev) *
      (0.0048 * Math.sin(8.7 * now) + 0.0031 * Math.sin(12.9 * now)));
    const set = (p, value, tau) => target(p, value, now, tau);
    set(g.damp.gain, 1 - sat(state.muffle ?? this._muffle) * 0.96, 0.07);
    const open = cockpit ? Math.sqrt(sat(state.open ?? 0)) : 1;
    set(g.windows.frequency, 840 + open * 14260, 0.09);
    set(g.exterior.gain, cockpit ? 0.115 + open * 0.68 : 1, 0.09);
    if (!on && this._engine && !fresh) {
      envelope(g.bump, now, cockpit ? 0.17 : 0.23, 0.41, 0.088);
      this._bumpAt = now;
    }
    this._engine = on;
    set(g.fire.playbackRate, on ? pulse : 390 / g.baseRpm, on ? 0.018 : 0.14);
    set(g.valves.playbackRate, pulse, 0.018);
    set(g.shell.frequency, (cockpit ? 480 : 815) + rev * 750 + load * (cockpit ? 280 : 1150));
    set(g.motor.gain, loud * firePower * (0.119 + 0.078 * rev + 0.12 * load), on ? 0.024 : 0.081);
    set(g.tick.gain, loud * (0.053 + rev * 0.069 + 0.031 * load) * (cockpit ? 0.46 : 1));
    set(g.intakeFilter.frequency, 390 + rev * 760 + load * 180);
    set(g.intake.gain, loud * (cockpit ? 0.51 : 1) * (0.041 + load * 0.26 + rev * 0.14 + 0.05 * boost));
    set(g.compressor.frequency, 1280 + 1810 * boost + 1200 * rev, 0.103);
    set(g.turbo.gain, loud * (cockpit ? 0.51 : 1) * boost * (0.082 + 0.11 * rev), 0.075);
    if (on && !fresh && this._boost > 0.53 && boost <= 0.53 && pedal < 0.37) {
      envelope(g.release, now, loud * (cockpit ? 0.17 : 0.33), 0.45, 0.016);
    }
    this._boost = boost;

    set(g.asphalt.playbackRate, 0.5 + roll * 0.77);
    set(g.tyreFilter.frequency, (winter ? 650 : 1150) + 1000 * roll);
    set(g.road.gain, moving * (0.045 + 0.26 * roll + 0.17 * rough) * (winter ? 0.8 : 1));
    set(g.gust.frequency, 1050 + roll * 2910);
    const snowfall = winter ? sat(state.snow ?? 0) : 0;
    set(g.wind.gain, 0.007 + snowfall * (0.017 + roll * 0.014) + 0.375 * roll * roll + 0.098 * sat((speed - 32) / 17));
    set(g.flightWind.gain,.024*sat(state.flightWind),.16);
    set(g.crystals.playbackRate, 0.41 + 0.85 * roll);
    set(g.crunch.gain, moving * ((winter ? 0.135 + roll * 0.18 + 0.32 * slip : 0) + rough * 0.23));
    set(g.slideFilter.frequency, (winter ? 290 : 840) + 490 * slip + roll * 225);
    set(g.slide.gain, moving * slip ** 1.5 * (winter ? 0.38 : 0.95), 0.024);
    set(g.disk.frequency, 1920 + 620 * sat(speed / 16) + 57 * Math.sin(now * 10));
    set(g.brake.gain, brake * moving * (0.035 + 0.14 * sat(1 - speed / 14)), 0.035);
    set(g.abs.gain, car.absActive ? 0.19 * moving : 0, 0.03);
    set(g.water.gain, sat(state.water) * (winter ? 0.13 : 0.36) * (on ? 0.7 : 1), 0.21);
    const rain = winter ? 0 : sat(state.rain);
    const stormLevel=winter ? 0 : sat(state.storm??0);
    if(rain>.01)g.patter.load();
    if(stormLevel>.05)g.pour.load();
    const downpour=g.pour.loaded?stormLevel:0, recorded=g.patter.loaded;
    const interior=cockpit?.39+.10*open:.27;
    set(g.patter.bus.gain, recorded?rain*interior*Math.sqrt(1-.91*downpour):0,.24);
    set(g.pour.bus.gain, rain*interior*Math.sqrt(downpour)*1.24,.24);
    set(g.rain.gain, rain*(recorded?.103:.205), .18);
    set(g.roof.gain, rain*(recorded?.013:cockpit?.18:.29), .16);
    set(g.spray.gain, rain*roll*(recorded?.38:.51), .11);

    const pass = sat(state.pass), pan = clamp(state.passPan || 0, -1, 1);
    const doppler = fresh ? 0 : clamp((pass - this._pass) / dt, -4, 4) * 0.047;
    this._pass = pass;
    set(g.traffic.playbackRate, 0.59 + roll * 0.23 + doppler, 0.062);
    set(g.whoosh.frequency, 500 + 620 * pass + 1040 * doppler);
    set(g.pass.gain, 0.47 * pass ** 1.25, 0.046);
    if (g.pan.pan) set(g.pan.pan, pan * 0.87);

    const gear = car.gear || 1;
    if (on && !fresh && this._gear !== gear && now - this._shiftAt > 0.23) {
      this._shiftAt = now;
      // Quiet dry-clutch engagement. Most of the cue comes from the actual
      // rev change and the reduction in firing pressure during the handoff.
      envelope(g.shift, now, 0.085 + 0.105 * load, 0.17, 0.028);
    }
    this._gear = gear;
    const loads = car.normalLoads;
    const shock = loads ? Math.max(...loads) / 3900 : 0;
    if (!fresh && moving && now - this._bumpAt > 0.14 && shock > 1.37 && shock - this._shock > 0.24) {
      this._bumpAt = now;
      envelope(g.bump, now, 0.71 * sat((shock - 1.14) * 0.92) * moving, 0.27, 0.007);
    }
    this._shock = shock;
  }
  dispose() {
    this._iceField?.dispose();this._iceField=null;
    this.enabled = false;
    this._pilotHornHeld=false;
    if (this.ctx?.close) this.ctx.close().catch(() => {});
    this.ctx = null;
    this._g = null;
    this._last = -1;
    this._thunderAt = -10;
    this._storm = 0;
    this._hornAt = this._impactAt = this._bumpAt = this._shiftAt = -10;
  }
}
