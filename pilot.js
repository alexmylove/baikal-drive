// The pilot has only the same steering and pedal authority as a human driver.
// The lane guide is a planning input. It never writes to the car or the route.
import { PIER, PORT, TURN, approach, progress } from './port-road.js';
import { FINISH, FUEL, fuelLane, gasAccess, islandInset, clamp, limit, mix, smooth, width } from './route.js';
import { precipitation, sharedTaper, staticClear, weatherPace } from './traffic.js';
import { serviceArea, pavedAt } from './fuel-stops.js';

const HALF_BASE = 1.3255;
const SPACE = 2;
const N = Math.ceil((FINISH+4) / SPACE) + 1;
const STOP_GAP = 2.45;
const plans = new WeakMap();
const sq = x => x * x;
const throughShift = (w,i) => w.pocketBlend ? mix(laneShift(w,i),2.7*i,w.pocketBlend) : laneShift(w,i);
const laneShift = (w, i) => w.sovietShift!==undefined ? i*w.sovietShift : clamp(3.48 * i, 0, Math.max(0, w.fw - 3.63));

// A manual driver can hand over in any forward lane, including abreast of
// another car. Return one lane at a time, checking the rear quarter too.
// The varying pavement width bounds the offset through a taper.
function recovery(p) {
  const w = width(p.s);
  const index = clamp(Math.round((w.drive - p.d) / (w.throughPitch??3.48)), 0, w.n - 1);
  if (!index || p.d < w.c + 0.6) return null;
  return { index, start:0, end:0, cap:Infinity };
}

function chooseGap(m, p, speed, cars, snow, clearance, leadSpeed) {
  if (m.end > 0) {
    if (p.s < m.end) {
      // A red light can keep us stopped long enough for a new neighbour
      // to occupy a previously open gap. Recheck before moving off.
      if (speed > 0.2 || p.s - m.start > 0.29 * (m.end - m.start)) return m;
    } else if (--m.index <= 0) return null;
    m.end = 0;
  }
  const time = snow ? 4.3 : 3.5;
  const span = Math.max(21, (speed + 2.1) * time);
  let clear = leadSpeed >= 1.2 || clearance >= span + STOP_GAP;
  m.cap = Infinity;
  for (const other of cars) {
    if (!other.active || other.dir < 0 || Math.abs(other.s - p.s) > 160) continue;
    const w = width(other.s);
    if (Math.abs(other.d - w.drive + throughShift(w, m.index - 1)) > 2.25) continue;
    const ds = other.s - p.s;
    const closing = ds > 0 ? speed - other.speed : other.speed - speed;
    const gap = Math.abs(ds) - 2.31 - other.len * 0.5;
    const room = STOP_GAP + (ds > 0 ? speed : other.speed) * (snow ? 1.8 : 1.32);
    if (gap > room + Math.max(0, closing) * time) continue;
    clear = false;
    // Let an overlapping car run ahead. If the car is stopped or much
    // slower, stay in the current lane and pass it before merging back.
    // In a taper, traffic and pilot already follow a single queue.
    if (ds > -other.len * 0.5 - 3 && other.speed > 1 && other.speed > speed - 1.55 &&
        !sharedTaper(p.s, width(p.s).drive-p.d, other.inner))
      m.cap = Math.min(m.cap, Math.max(1.2, other.speed - Math.max(2.2, speed * 0.2)));
  }
  if (clear) {
    m.start = p.s;
    m.end = p.s + span;
    m.cap = span / time;
  }
  return m;
}

function guideShift(m, s) {
  const w = width(s);
  const current = throughShift(w, m.index);
  if (!m.end) return current;
  const t = clamp((s - m.start) / (m.end - m.start), 0, 1);
  // Quintic interpolation gives zero lateral velocity and acceleration at
  // both ends. Evaluate at the steering preview station, not the rear axle.
  return mix(current, throughShift(w, m.index - 1), t * t * t * (10 + t * (6 * t - 15)));
}

function lane(s) {
  return width(s).drive;
}

// Signed curvature from the circumcircle of three lane samples. Use several
// spans to distinguish a short city corner from quantisation on a long bend.
function curvature(x, z, i, span) {
  const a = Math.max(0, i - span), b = Math.min(N - 1, i + span);
  const ax = x[i] - x[a], az = z[i] - z[a];
  const bx = x[b] - x[i], bz = z[b] - z[i];
  const den = (ax * ax + az * az) * (bx * bx + bz * bz) * (sq(ax + bx) + sq(az + bz));
  return den > 1e-8 ? 2 * Math.abs(ax * bz - az * bx) / Math.sqrt(den) : 0;
}

function plan(route) {
  const known = plans.get(route);
  if (known) return known;
  // The mapped road is measured along its reference line. The driving lane
  // has a different arc length on every turn, especially near Sedova.
  const x = new Float64Array(N), z = new Float64Array(N), distance = new Float64Array(N);
  const dry = new Float32Array(N), snow = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const s = i * SPACE, a = s>=PORT?approach(route,s):route.at(s, lane(s));
    x[i] = a.x;
    z[i] = a.z;
    if (i) distance[i] = distance[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]);
  }
  for (let i = N - 1; i >= 0; i--) {
    const s = i * SPACE;
    const k = Math.max(0.0001, curvature(x,z,i,4), curvature(x,z,i,2) - 0.0015,
      curvature(x,z,i,1) - 0.008);
    const posted = limit(s) / 3.6;
    const parking = s>=PORT ? mix(s>TURN-28&&s<TURN+75?3.25:6.25, 2.65, smooth(s, FINISH-61, FINISH-17)) : mix(30,6.25,smooth(s,PORT-94,PORT));
    // Let the TSI stretch on clear straights. Keep the curve, stopping
    // distance and headway budgets independent of the powertrain.
    dry[i] = Math.min(0.965 * posted, Math.max(2.42, Math.sqrt(2.27 / k)), parking);
    snow[i] = Math.min(0.84 * posted, Math.max(2, Math.sqrt(1.38 / k)), parking);
    if (i < N - 1) {
      // Back-propagate deceleration limits. Slow down before the corner,
      // leaving friction for lateral control once the front tyres turn.
      const ds = distance[i + 1] - distance[i];
      dry[i] = Math.min(dry[i], Math.sqrt(sq(dry[i + 1]) + 3.85 * ds));
      snow[i] = Math.min(snow[i], Math.sqrt(sq(snow[i + 1]) + 2.73 * ds));
    }
  }
  const path = { x, z, distance, dry, snow };
  plans.set(route, path);
  return path;
}

function indexAt(distance, start, metres) {
  let i = start;
  while (i < N - 2 && metres > distance[i + 1]) i++;
  while (i > 0 && metres < distance[i]) i--;
  return i;
}

function fraction(distance, i, metres) {
  return clamp((metres - distance[i]) / Math.max(0.1, distance[i + 1] - distance[i]), 0, 1);
}

// Do not steer straight at the highway after a handover under the canopy.
// Choose the occupied drive-through lane, continue past the last pump,
// then yield at the exit. A through trip never enters the forecourt.
function forecourt(route,p) {
  const u=p.s-FUEL;
  if(p.d<3.6||u< -65||u>95)return null;
  const choices=[63,53,73].map(fuelLane);
  const lane=choices.reduce((a,b)=>Math.abs(a(u)-p.d)<=Math.abs(b(u)-p.d)?a:b);
  const samples=[];
  let length=0;
  for(let s=-67;s<=110;s+=.5){
    const a=route.at(FUEL+s,lane(s)),prev=samples.at(-1);
    if(prev)length+=Math.hypot(a.x-prev.x,a.z-prev.z);
    samples.push({x:a.x,z:a.z,length});
  }
  return {samples,commit:false}
}

// The two country pull-offs are on the opposite side of the road.
// Distance along the service lane stays monotone even where its actual
// route station runs backwards through the one-way Big River forecourt.
function servicePlan(route,car,p,v){
  if(p.d> -5.2||car.speed<-.6||!pavedAt(v,p.s,p.d))return null;
  const samples=[];
  let length=0,at=0,best=Infinity,stop=null,merge=null,cross=null;
  const fx=Math.sin(car.heading),fz=-Math.cos(car.heading);
  for(const [s,d] of v.path){
    const q=route.at(s,d),prev=samples.at(-1);
    if(prev){
      const x=q.x-prev.x,z=q.z-prev.z,span=Math.hypot(x,z);
      length+=span;
      const delta=sq(car.x-q.x)+sq(car.z-q.z);
      if(delta<best&&fx*x+fz*z>span*.52){
        at=samples.length;best=delta
      }
      if(d>prev.d&&prev.d< -8.45&&d>= -8.45)stop={length,s};
      if(stop&&!cross&&d>=-2.85)cross=s;
      if(stop&&!merge&&d>1.3)merge=s
    }
    samples.push({x:q.x,z:q.z,d,length})
  }
  if(best>11.2||!stop||!merge||!cross)return null;
  return {samples,stop,cross,merge,length:length-8,at:Math.max(0,at-5),commit:samples[at].length>stop.length+1.6}
}

function apronGuide(m,p,speed,rx,rz,cars,winter){
  const u=p.s-FUEL;
  const samples=m.samples;
  const seed=Math.round((u+67)*2);
  let best=Infinity,at=0,metres=0;
  for(let i=Math.max(0,seed-35);i<=Math.min(samples.length-2,seed+35);i++){
    const a=samples[i],b=samples[i+1];
    const x=b.x-a.x,z=b.z-a.z,px=rx-a.x,pz=rz-a.z;
    const f=clamp((px*x+pz*z)/Math.max(.001,x*x+z*z),0,1);
    const dist=sq(px-f*x)+sq(pz-f*z);
    if(dist<best){best=dist;at=i;metres=mix(a.length,b.length,f)}
  }
  const lead=metres+2.06+Math.min(4.4,speed*(winter?.56:.49));
  while(at<samples.length-2&&samples[at+1].length<lead)at++;
  const a=samples[at],b=samples[at+1];
  const f=clamp((lead-a.length)/(b.length-a.length),0,1);
  const dx=mix(a.x,b.x,f)-rx,dz=mix(a.z,b.z,f)-rz;
  const arc=u< -46||u> -34&&u< -8||u>5&&u<32||u>66&&u<92;
  let cap=arc?(winter?3.04:3.98):(winter?4.25:5.25);
  if(best>3)cap=Math.min(cap,2.22);
  let wait=Infinity;
  if(!m.commit&&u>45){
    const stop=77;
    // At the yield point even the front-left corner is outside the traffic
    // lane. Reserve time to accelerate from rest before entering the road.
    const horizon=(winter?6.6:5.5)-Math.min(1.7,speed*.32);
    const blocked=cars.some(other=>{
      if(!other.active||other.dir<0||other.d<-.68)return false;
      const gap=other.s-(FUEL+87);
      if(gap>other.len*.5+7)return false;
      return gap+other.speed*horizon+other.len*.5+3>0;
    });
    if(blocked)wait=STOP_GAP+Math.max(0,samples[(stop+67)*2].length-metres-HALF_BASE);
    else if(u>stop-1)m.commit=true;
    if(u>stop+1.5){m.commit=true;wait=Infinity}
  }
  return {dx,dz,cap,wait}
}

// A roadside restart is a short forward manoeuvre, not a teleport or a
// route through a building. Try several cubic approaches and reject any
// whose swept body would touch scenery, turn too sharply or leave the map.
function returnPlan(route,car,p){
  const side=p.d-width(p.s).drive;
  const fx=Math.sin(car.heading),fz=-Math.cos(car.heading);
  for(const extra of [0,12,29,53]){
    const ahead=14+side*.88+Math.max(0,car.speed)*1.45+extra;
    if(p.s+ahead>FINISH-12||route.signals.some(s=>s>p.s&&s<p.s+ahead+10))continue;
    const end=p.s+ahead,target=route.at(end,width(end).drive);
    const dx=target.x-car.x,dz=target.z-car.z;
    const span=Math.hypot(dx,dz);
    const handle=span*.365;
    const n=Math.ceil(span/.94),samples=[];
    let length=0,broken=false,stop=null,merge=null;
    for(let i=0;i<=n;i++){
      const f=i/n,u=1-f,q=f*f*(3-2*f),c=3*f*u*handle;
      const x=car.x+q*dx+c*(u*fx-f*target.fx);
      const z=car.z+q*dz+c*(u*fz-f*target.fz);
      const prev=samples.at(-1),s=route.past(x,z,p.s+f*ahead);
      const h=prev?Math.atan2(x-prev.x,prev.z-z):car.heading;
      const y=route.surface(x,z).height,w=width(s.s);
      if(prev){
        const dist=Math.hypot(x-prev.x,z-prev.z);
        const turn=Math.atan2(Math.sin(h-prev.h),Math.cos(h-prev.h));
        if(Math.abs(y-prev.y)>.39*dist||Math.abs(turn)>.142*dist){broken=true;break}
        length+=dist
      }
      if(s.d<w.c+.94||s.d>route.freeDrive-1||!staticClear(route,x,z,h,y,.38)){
        broken=true;break
      }
      if(!stop&&s.d<w.drive+5.88)stop={length,s:s.s};
      if(!merge&&s.d<w.drive+2.55)merge=s.s;
      samples.push({x,z,h,y,length});
    }
    if(broken)continue;
    for(let i=1;i<=16;i++){
      const a=route.at(end+i,width(end+i).drive);
      samples.push({x:a.x,z:a.z,length:length+i});
    }
    return {samples,stop,merge,end,length,at:0,commit:false}
  }
  return null
}

function returnGuide(m,rx,rz,speed,cars,winter){
  const a=m.samples;
  const dist=i=>sq(rx-a[i].x)+sq(rz-a[i].z);
  while(m.at<a.length-2&&dist(m.at+1)<dist(m.at))m.at++;
  const pos=a[m.at].length,lead=pos+2.2+Math.min(5,speed*(m.cross?.426:.54));
  let k=m.at;
  while(k<a.length-2&&a[k+1].length<lead)k++;
  const f=clamp((lead-a[k].length)/(a[k+1].length-a[k].length),0,1);
  const dx=mix(a[k].x,a[k+1].x,f)-rx,dz=mix(a[k].z,a[k+1].z,f)-rz;
  let wait=Infinity;
  if(!m.commit&&m.stop&&m.merge){
    const left=m.stop.length-pos-HALF_BASE;
    const blocked=cars.some(v=>{
      if(m.cross){
        if(!v.active)return false;
        const ahead=v.dir>0?v.s-m.merge:m.cross-v.s;
        const time=(v.dir>0?winter?7.8:6.6:winter?5.7:4.9)-Math.min(speed*.46,1.35);
        return ahead<v.len*.5+(v.dir>0?10:4)&&ahead+v.speed*time+v.len*.5+4>0
      }
      if(!v.active||v.dir<0||Math.abs(v.d-width(v.s).drive)>2.43&&!v.pass)return false;
      const gap=v.s-m.merge;
      return gap<v.len*.5+9&&gap+v.speed*(winter?6.6:5.7)+v.len*.5+6>0
    });
    if(blocked&&left> -2)wait=STOP_GAP+Math.max(0,left);
    else if(left<.85)m.commit=true
  }
  return {dx,dz,wait}
}

export class Pilot {
  constructor(route) {
    this.route = route;
    this.path = plan(route);
    this.reset();
  }

  reset() {
    this.targetSpeed = 0;
    this._command = 0;
    this._demand = 0;
    this._accel = 0;
    this._first = true;
    this._parked = false;
    this._rejoin = null;
    this._apron = null;
    this._return = null;
  }

  prepare(car,p){
    const w=width(p.s),cos=Math.cos(car.heading-p.h);
    if(p.s>=PORT){
      const m=progress(p),q=approach(this.route,m);
      return car.speed>-.6&&Math.hypot(car.x-q.x,car.z-q.z)<4.3&&Math.cos(car.heading-q.h)>.27
    }
    const stop=serviceArea(p.s,p.d);
    if(stop){
      this._return=servicePlan(this.route,car,p,stop);
      return !!this._return
    }
    if(p.d<w.c||cos<.23||car.speed<-.6)return false;
    // The former pier saves start parked on an apron included in edge.
    // Join the lane on the checked return curve, yielding to cars behind.
    // A driver already moving down Gorkogo keeps the normal lane guide.
    if(p.s>PIER-60&&p.s<=PIER+20&&p.d>w.r+2&&p.d<=w.edge-.9&&
       car.speed<.5&&cos>.75){
      this._return=returnPlan(this.route,car,p);
      return !!this._return
    }
    if(p.d<=w.edge+.12)return cos>.45;
    if(gasAccess(p.s,p.d)&&islandInset(p.s,p.d)<0)return true;
    if(!this.route.freeDrive||cos<.45||p.d>this.route.freeDrive-1)return false;
    this._return=returnPlan(this.route,car,p);
    return !!this._return
  }

  drive(car, p, dt, clearance = Infinity, leadSpeed = 0, cars = []) {
    const winter = !!this.route.winter;
    const { x, z, distance } = this.path;
    const profile = winter ? this.path.snow : this.path.dry;
    const speed = Math.max(0, car.speed);
    const sn = Math.sin(car.heading), cs = Math.cos(car.heading);
    const rearX = car.x - HALF_BASE * sn, rearZ = car.z + HALF_BASE * cs;

    // Project the rear axle, not the camera or the nose. A local search
    // prevents neighbouring carriageways from stealing the target.
    const metres=progress(p);
    const seed = clamp(Math.floor(metres / SPACE), 0, N - 2);
    const end = Math.min(N - 2, seed + 5);
    let best = Infinity, rear = 0, nearest = seed;
    for (let i = Math.max(0, seed - 5); i <= end; i++) {
      const dx = x[i + 1] - x[i], dz = z[i + 1] - z[i];
      const rx = rearX - x[i], rz = rearZ - z[i];
      const t = clamp((rx * dx + rz * dz) / Math.max(0.01, dx * dx + dz * dz), 0, 1);
      const d = sq(rx - dx * t) + sq(rz - dz * t);
      if (d < best) {
        nearest = i;
        best = d;
        rear = mix(distance[i], distance[i + 1], t);
      }
    }

    const ahead = rear + 2.35 + speed * (winter ? 0.68 : 0.61);
    const j = indexAt(distance, nearest, ahead), f = fraction(distance, j, ahead);
    let dx = mix(x[j], x[j + 1], f) - rearX;
    let dz = mix(z[j], z[j + 1], f) - rearZ;
    if(this._first&&!this._return)this._apron=forecourt(this.route,p);
    if(this._apron&&p.s>FUEL+93)this._apron=null;
    let apronCap=Infinity;
    if(this._return){
      const m=this._return;
      const guide=returnGuide(m,rearX,rearZ,speed,cars,winter);
      dx=guide.dx;dz=guide.dz;apronCap=m.cross?(winter?2.84:3.64):(winter?3.2:4.15);
      if((m.cross?p.d<.96:p.d>width(p.s).drive+3.1)||guide.wait<clearance){clearance=guide.wait;leadSpeed=0}
      if(m.samples[m.at].length>=m.length-1.6)this._return=null;
    }
    if(this._apron){
      const guide=apronGuide(this._apron,p,speed,rearX,rearZ,cars,winter);
      dx=guide.dx;dz=guide.dz;apronCap=guide.cap;
      // Ignore the unrelated queue on the main road until we merge.
      if(p.d>5.1){clearance=guide.wait;leadSpeed=0}
    }
    if (p.s<PORT && this._first && !this._rejoin) this._rejoin = recovery(p);
    if (this._rejoin) {
      const m = this._rejoin = chooseGap(this._rejoin, p, speed, cars, winter, clearance, leadSpeed);
      if (m) {
        const station = (j + f) * SPACE;
        const point = this.route.at(station);
        const shift = guideShift(m, station);
        dx -= point.rx * shift;
        dz -= point.rz * shift;
      }
    }
    const k = 2 * (dx * cs + dz * sn) / Math.max(1, dx * dx + dz * dz);
    const angle = Math.atan((2 * HALF_BASE + (winter ? 0.0048 : 0.0032) * speed * speed) * k);
    const steer = clamp(angle / Math.max(0.01, car.steerLimit), -1, 1);

    // Look past the time it takes the brake pressure to build up.
    const ref = rear + HALF_BASE + 0.46 * speed;
    const i = indexAt(distance, nearest, ref), a = fraction(distance, i, ref);
    const pace = weatherPace(this.route);
    const target = Math.min(pace * mix(profile[i], profile[i + 1], a), this._rejoin?.cap ?? Infinity,apronCap);
    const feed = sq(pace) * (sq(profile[i + 1]) - sq(profile[i])) /
      Math.max(0.2, 2 * (distance[i + 1] - distance[i]));
    let demand = clamp((target - speed) * 1.2 + clamp(feed, winter ? -1.35 : -1.9, 0) * 0.65,
      winter ? -2.35 : -3.4, winter ? 1.16 : 1.67);
    this.targetSpeed = target;

    let hold = false;
    if (Number.isFinite(clearance)) {
      const lead = Math.max(0, leadSpeed), closing = speed - lead;
      const gap = clearance - STOP_GAP;
      // While following a moving vehicle, preserve headway at our current
      // speed. A braking lead must not make its own safety margin disappear.
      // Static lights use the stopping profile all the way to the stop line.
      const following = Math.max(lead, Math.min(speed, 4 * lead));
      const wet = precipitation(this.route);
      const room = gap - following * ((winter ? 2.05 : 1.52) + wet * .33);
      const decel = (winter ? 1.55 : 2.2) * (1 - .11 * wet);
      const approach = Math.min(room / 1.8, Math.sqrt(2 * decel * Math.max(0, room)));
      const desired = Math.max(0, lead + approach);
      this.targetSpeed = Math.min(this.targetSpeed, desired);
      demand = Math.min(demand, Math.max(-1.28 * decel, 1.1 * (desired - speed)));
      // Following distance is a comfort target. Only the actual remaining
      // gap is a hard constraint if another driver cuts into the lane.
      const usable = Math.max(room, gap * 0.74);
      if (closing > 0 && usable < sq(closing) / (2 * decel) + closing * 0.46) {
        demand = Math.min(demand, -sq(closing) / (2 * Math.max(0.15, usable - closing * 0.12)));
      }
      hold = lead < 0.1 && gap < 0.18;
    }

    const remaining = FINISH + 0.2 - metres;
    if (remaining < 33) {
      const stopAt = Math.max(0, remaining);
      const desired = Math.sqrt(2.22 * stopAt);
      this.targetSpeed = Math.min(this.targetSpeed, desired);
      demand = Math.min(demand, (desired - speed) * 1.45);
      if (stopAt < sq(speed) / 2.22 + 0.28 * speed) {
        demand = Math.min(demand, -sq(speed) / (2 * Math.max(0.12, stopAt - speed * 0.11)));
      }
      if (remaining < 0.1) this._parked = true;
    } else this._parked = false;

    if (hold || this._parked) {
      this._command = this._demand = 0;
      this.targetSpeed = 0;
      const brake = speed < 0.1 ? 0.52 : clamp(0.073 + 0.16 * speed, 0.09, 1);
      return { steer, throttle:0, brake, reverse:false, handbrake:this._parked && speed < 0.1 ? 1 : 0 };
    }

    // Acceleration feedback compensates grade, gear changes and rolling
    // drag without assuming any particular engine map or mutating velocity.
    demand = Math.max(winter ? -4.25 : -9.5, demand);
    const emergency = demand < (winter ? -2.65 : -4.2);
    const stationary = Math.abs(car.speed) < 0.2;
    if (this._first) {
      // The manual idle hold can be at full pressure. A parked brake
      // is not a request for sustained deceleration after switching to P.
      this._accel = stationary ? 0 : car.accel;
      this._command = stationary ? 0 : car.throttle * 3.4 - car.brake * 11;
      // Take over the brake immediately when a manual driver enables
      // guidance with almost no stopping distance left.
      if (!stationary && emergency) this._command = this._demand = demand;
      this._first = false;
    }
    if (stationary && demand > 0) {
      // Take up the uphill load while the brake pressure is releasing.
      this._command = Math.max(0, this._command, 8.8 * car.slopePitch + Math.min(0.13,demand*0.25));
      this._demand = Math.max(0, this._demand);
    }
    this._accel += (car.accel - this._accel) * (1 - Math.exp(-dt * 19));
    const release = this._demand < (winter ? -2.5 : -4) ? 18 : 3.4;
    this._demand += clamp(demand - this._demand, -dt * (emergency ? 50 : 5), dt * release);
    const error = this._demand - this._accel;
    const ceiling = clamp((winter ? 0.54 : 0.62) + speed * 0.005 + Math.max(0, car.slopePitch) * 4.2, 0, 0.88);
    const rise = this._command < -3.4 ? 25 : 4.1;
    this._command = clamp(this._command + dt * clamp(3.75 * error, emergency ? -65 : -13, rise), -11, 3.4 * ceiling);
    const brake = Math.max(0, -this._command / 11);
    const throttle = Math.max(0, this._command / 3.4);
    return { steer, throttle, brake, reverse:false, handbrake:0 };
  }
}
