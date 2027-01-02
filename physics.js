// SI units. World up is +Y, forward at zero heading is -Z. Positive steering
// turns right, so Three.js uses root.rotation.y = -heading.
// The public x,z are the wheelbase midpoint. Forces act at the mass centre.
import {Euler, Quaternion, Vector3} from './vendor/three.core.min.js';

const G = 9.80665;
const MASS = 1415; // Temporary 1.4 TSI 7DSG chassis, 1340 kg plus 75 kg driver
const FRONT = 0.585;
const BASE = 2.651;
const FRONT_SIDE = .7725, REAR_SIDE = .771;
const TRACK = FRONT_SIDE + REAR_SIDE;
// The GLB describes an unloaded tyre. The tread meets a kerb at the
// outer radius, whereas carcass deformation reduces the rolling radius.
const TYRE_RADIUS = .3305;
const R = TYRE_RADIUS - .008;
const AXLE = BASE / 2;
const CG = BASE * (FRONT - 0.5);
const YAW_I = 2140;
const WHEEL_M = 37;
const BODY_M = MASS - WHEEL_M * 4;
const BODY_CG = CG * MASS / BODY_M;
const PITCH_I = 1870;
const ROLL_I = 485;
const MAX_H = 1 / 120;
const DRIVE_EFFICIENCY = 0.90;
// DQ200 / 0AM. Different pinions drive the same differential. R uses
// the second clutch and its own output shaft. Index zero is reverse.
const RATIOS = [45/22 * 53/26 * 71/17, 64/17 * 71/16, 50/22 * 71/16,
  49/32 * 71/16, 46/41 * 71/16, 40/34 * 71/22, 39/41 * 71/22, 35/44 * 71/22];
const ECONOMY = [0, 1920, 1870, 1860, 1820, 1740, 1690];
const FULL_LOAD = [0, 5930, 5900, 5910, 5670, 5120, 4630];
const TO_RPM = 30 / (Math.PI * R);
const IDLE = 780;
const ZERO = Object.freeze({});
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const sat = x => clamp(x, 0, 1);
const sq = x => x * x;
const follow = (x, target, rate, dt) => x + (target - x) * (1 - Math.exp(-rate * dt));
const ratio = gear => RATIOS[Math.max(0, gear)];
// The imported steering column turns 14.8 radians per road-wheel radian.
// Limits below are specified in handwheel degrees to match driver motion.
export const STEERING_RATIO = 14.8;
const COLUMN = Math.PI / (180 * STEERING_RATIO);
const mix = (a,b,f) => a + (b-a)*f;
const ease = t => t*t*(3-2*t);
// Blend in highway steering assistance between 72 and 125 km/h.
// Reverse and parking manoeuvres retain the original steering calibration.
export const highwayResponse = speed => ease(sat((speed * 3.6 - 72) / 53));
const shiftPoint = (gear, load) => mix(ECONOMY[gear], FULL_LOAD[gear], load);
const lowerPoint = (gear, pedal) => 1030 + (gear < 4 ? 1890 : 2540) * pedal * pedal;
const roadDefault = () => ZERO;
const PARK_LOCK = Math.atan(1 / 1.55);

// Engine profiles are independent of the body mesh. The gearbox is known,
// the exact engine code is not. A custom object can override any parameter.
export const JETTA_ENGINES = Object.freeze({
  // Fictional Stage 3 calibration. Torque management is progressive
  // in lower gears. Tyres, differential and FWD weight transfer still apply.
  sport: Object.freeze({powerKW:195,torqueNm:365,torqueStart:2590,torqueEnd:4820,
    ratedAt:5580,powerEnd:6500,redline:6990,spool:4.69,flywheel:.099,airDrag:.351,sport:true}),
  tsi125: Object.freeze({ powerKW:92, torqueNm:200, torqueStart:1400, torqueEnd:4000,
    ratedAt:5000, powerEnd:6000, redline:6500, spool:6.4, flywheel:0.11, airDrag:0.351 }),
  tsi122: Object.freeze({ powerKW:90, torqueNm:200, torqueStart:1500, torqueEnd:4000,
    ratedAt:5000, powerEnd:5500, redline:6500, spool:5.7, flywheel:0.111, airDrag:0.368 })
});
function torqueAt(e, rpm) {
  if (rpm <= e.torqueStart) return e.torqueNm * mix(0.44, 1, sat((rpm-IDLE)/(e.torqueStart-IDLE)));
  if (rpm <= e.torqueEnd) return e.torqueNm;
  const power = e.powerKW * (30000/Math.PI);
  if (rpm < e.ratedAt)
    return mix(e.torqueNm, power/e.ratedAt, (rpm-e.torqueEnd)/(e.ratedAt-e.torqueEnd));
  return power/rpm * (1 - 0.065 * sat((rpm-e.powerEnd)/900));
}
function wheelTorque(e, rpm, r) {
  // Effective mass includes the inertia of the flywheel in the selected gear.
  return r * torqueAt(e,rpm) / (1 + e.flywheel * r * r / (MASS * R * R));
}

// Equivalent road wheel, before Ackermann correction. Preserve the parking
// lock and reserve some tyre slip angle beyond steady cornering at speed.
export function steeringLock(speed, grip = 0.96) {
  const v = Math.abs(speed);
  // Steering assistance depends mainly on speed. Low friction already
  // limits tyre forces, so it should not also remove most of the lock.
  const g = 0.91 + 0.09 * sat(grip);
  const lock = Math.atan(1 / (1.55 + sq(Math.max(0, v - 2.8)) / (BASE * 10.3 * g))) +
    0.033 * g * v * v / (v * v + 140);
  // A given input commands up to 15% more angle. The tyre force ellipse
  // and physical column speed limits remain independent of this gain.
  return lock * (1 + .15 * highwayResponse(speed));
}

function wheel(i, speed) {
  const front = i < 2;
  const axle = front ? AXLE : -AXLE;
  const staticLoad = MASS * G * (front ? FRONT : 1 - FRONT) * 0.5;
  return {
    front, axle, side: ((i & 1) ? 1 : -1) * (front ? FRONT_SIDE : REAR_SIDE),
    lever: axle - CG, bodyLever: axle - BODY_CG,
    staticLoad, preload: staticLoad - WHEEL_M * G,
    inertia: front ? 1.48 : 1.12, treadSpeed: speed,
    h: 0, road: 0, roadV: 0, y: 0, dy: 0, travel: 0, rate: 0,
    mu: 0.96, rolling: 0.012, roughness: 0, slip: 0, spinSlip: 0,
    sin: 0, cos: 1, driveTorque: 0, brakeTorque: 0, absLimited: false, dryPaved: false, fx: 0, fy: 0, capacity: staticLoad
  };
}

// Combined longitudinal and cornering demand. The multiplier tends to
// 1/magnitude, so the two components share a single friction budget.
function brush(magnitude) {
  return magnitude < 2 ? 1 - 0.25 * magnitude : 1 / magnitude;
}

// A tyre meets the top of a kerb before the axle passes over its edge.
// Roll a disc over the height field along the actual wheel direction.
// Refine only where two samples straddle a step, never on an open road.
function envelope(surface,x,z,angle,ground) {
  const sn=Math.sin(angle),cs=Math.cos(angle);
  const base=ground.height;
  let high=base;
  for(const sign of [-1,1]){
    const dx=sn*sign,dz=-cs*sign;
    let low=0;
    for(let i=1;i<=2;i++){
      let a=low,b=i*.143;
      const top=surface(x+dx*b,z+dz*b,base).height;
      if(top>base+.032){
        for(let k=0;k<4;k++){
          const m=.5*(a+b);
          if(surface(x+dx*m,z+dz*m,base).height>base+.5*(top-base))b=m;else a=m;
        }
        high=Math.max(high,top-TYRE_RADIUS+Math.sqrt(TYRE_RADIUS*TYRE_RADIUS-b*b));
        break
      }
      low=b;
    }
    // Include the tyre shoulder when running almost parallel to the kerb.
    const side=surface(x+.083*cs*sign,z+.083*sn*sign,base).height;
    high=Math.max(high,side-.026);
  }
  return high
}

// The spin ODE can be much stiffer than yaw or suspension, especially below
// walking speed. Solve it implicitly, with static Coulomb lock at zero spin.
// This also permits a powered wheel to spin when it loses contact.
function contact(w, longitudinal, lateral, torque, brake, dt, service, pavement) {
  const ref = Math.sqrt(longitudinal * longitudinal + 1.5 * 1.5);
  const rootMu = Math.sqrt(Math.max(w.mu, 0.28));
  const scale = 1 / (ref * rootMu);
  const cx = 18 * scale;
  // An ellipse limits peak lateral force at motorway speeds. Preserve
  // small-slip stiffness and the original straight-line braking budget.
  let lateralScale = 1 - .157 * ease(sat((Math.abs(longitudinal) - 25) / 19));
  if (pavement && Math.abs(lateral) > .035 * ref)
    lateralScale *= 1 + .04 * pavement * ease(sat((Math.abs(lateral) / ref - .035) * 12));
  const y = -(w.front ? 14.2 : 15.8) * scale * lateral / lateralScale;
  const yy = y * y;
  const falloff = (0.28 - 0.11 * sat(w.mu)) * sat((w.slip - 0.12) / 0.54);
  const cap = w.capacity * (1 - falloff);
  const h = dt * R / w.inertia;
  const free = w.treadSpeed + h * torque;
  let brakeStep = h * brake;
  const k = h * R * cap;
  if (service && Math.abs(longitudinal) > 1.2 && cap > 0) {
    // Invert this same implicit wheel solve at the allowed braking slip.
    // The current tread speed includes wheel inertia. Cornering consumes
    // part of the brush force, leaving less torque for the service brake.
    const slip = (.12 - .018 * pavement) * rootMu * (1 - .18 * sat(Math.abs(y) * .6));
    const edge = slip * ref * cx;
    const rolling = Math.abs(longitudinal) - slip * ref;
    const budget = Math.sign(longitudinal) * free - rolling + k * edge * brush(Math.sqrt(yy + edge * edge));
    if (brakeStep > budget) {
      const release = Math.min(w.brakeTorque, (brakeStep - budget) / h);
      w.brakeTorque -= release;
      brakeStep -= h * release;
      w.absLimited = true;
    }
  }
  const atLock = -longitudinal * cx;
  const tendency = free - k * atLock * brush(Math.sqrt(yy + atLock * atLock));
  let x;
  if (Math.abs(tendency) <= brakeStep) {
    w.treadSpeed = 0;
    x = atLock;
  } else {
    const delta = free - Math.sign(tendency) * brakeStep - longitudinal;
    const d = Math.abs(delta) * cx;
    const a = k * cx;
    // Newton iterations from a lower bound of the monotone brush equation.
    let b = Math.max(d - a, d / (1 + a * brush(Math.abs(y))));
    for (let j = 0; j < 6; j++) {
      const norm = Math.sqrt(b * b + yy);
      const gain = brush(norm);
      const error = b * (1 + a * gain) - d;
      if (Math.abs(error) < 1e-6) break;
      const slope = norm < 2 ? gain - 0.25 * b * b / norm : yy / (norm * norm * norm);
      b -= error / (1 + a * slope);
    }
    x = Math.sign(delta) * b;
    w.treadSpeed = longitudinal + x / cx;
  }
  const gain = cap * brush(Math.sqrt(x * x + yy));
  w.fx = x * gain;
  w.fy = y * gain * lateralScale;
  w.spinSlip = (w.treadSpeed - longitudinal) / ref;
  w.slip = Math.sqrt(w.spinSlip * w.spinSlip + sq(lateral / ref));
}

// Once all four stops have extended, or an impact trips the chassis,
// the linear strut solver is no longer a valid coordinate frame. Carry
// angular momentum in world axes until the wheels can take over again.
const CG_H = .54;
const INERTIA = new Vector3(PITCH_I + WHEEL_M * BASE ** 2, YAW_I, ROLL_I + WHEEL_M * TRACK ** 2);
const SHELL = [];
for (const side of [-1,1]) {
  for (const end of [-1,1]) {
    // Two sill edges, shoulders, roof corners and bumpers on each side.
    SHELL.push([side*.87,.17,end*1.52], [side*.89,.84,end*1.53],
      [side*.63,1.46,end*.86+.09], [side*.78,.39,end*2.24]);
  }
}
class FreeChassis {
  constructor(c) {
    this.euler = new Euler(Math.atan(c._pitch),-c.heading,Math.atan(c._roll),'YXZ');
    this.q = new Quaternion().setFromEuler(this.euler);
    this.inv = new Quaternion();
    this.dq = new Quaternion();
    this.arm = new Vector3();
    this.dir = new Vector3();
    this.tmp = new Vector3();
    this.omega = new Vector3();
    this.origin = new Vector3(0,-CG_H,CG).applyQuaternion(this.q);
    // Keep the visible wheelbase origin continuous across both transfers.
    // During a tumble the plan-view contact box instead follows the CG.
    c.visualDx=this.origin.x+CG*Math.sin(c.heading);
    c.visualDz=this.origin.z-CG*Math.cos(c.heading);
    c.x-=c.visualDx;c.z-=c.visualDz;
    this.y = c._y - BODY_CG*c._pitch - this.origin.y;
    this.vy = c._dy*BODY_M/MASS;
    for (const w of c._w) this.vy += w.dy*WHEEL_M/MASS;
    // The local axes are pitch, negative heading, roll. Include the
    // unsprung masses: releasing the springs cannot create angular momentum.
    let pitch = PITCH_I*c._dp, roll = ROLL_I*c._dr;
    for (const w of c._w) {
      pitch += WHEEL_M*w.lever*(w.dy-c._dy);
      roll += WHEEL_M*w.side*(w.dy-c._dy);
    }
    this.L = new Vector3(pitch,0,roll).applyQuaternion(this.q);
    this.L.y -= c.yawRate*YAW_I;
    this.points = [];
    this.roofLoad = 0;
    this.shellDelay = 0;
    this.sleep = 0;
  }

  inverse(v) {
    return v.applyQuaternion(this.inv).divide(INERTIA).applyQuaternion(this.q);
  }

  contact(c,p,normal) {
    // Solve at the actual corner of the rotated hull. The tangent impulse
    // spends at most mu times the same contact's normal impulse.
    const r=p.arm,d=this.dir,t=this.tmp;
    const v=d.crossVectors(this.omega,r);
    v.x+=c.vx; v.y+=this.vy; v.z+=c.vz;
    let speed;
    if(normal) {
      if(v.y>=0&&!p.normal)return;
      speed=p.bounce-v.y;
      d.set(0,1,0);
    } else {
      if(!p.normal&&!p.friction.lengthSq())return;
      v.y=0; speed=v.length();
      if(speed<1e-6)return;
      d.multiplyScalar(-1/speed);
    }
    const eff=1/MASS+this.inverse(t.crossVectors(r,d)).cross(r).dot(d);
    let j=speed/eff;
    if(normal) {
      j=Math.max(-p.normal,j);
      p.normal+=j;
    } else {
      t.copy(p.friction);
      p.friction.addScaledVector(d,j).clampLength(0,p.normal*p.mu);
      d.subVectors(p.friction,t);j=1;
    }
    c.vx+=d.x*j/MASS; c.vz+=d.z*j/MASS; this.vy+=d.y*j/MASS;
    this.L.addScaledVector(t.crossVectors(r,d),j);
    this.inverse(this.omega.copy(this.L));
  }

  advance(c,h,surface) {
    const q=this.q,r=this.arm;
    // Spin freely without tyre forces or wheel-based steering in the air.
    for(let i=0;i<4;i++){
      const wheel=c._w[i];
      wheel.treadSpeed*=Math.exp(-h*(.075+c.brake*14+(i>=2?c.handbrake*24:0)));

    }
    const drag=Math.exp(-h*c.engineSpec.airDrag*Math.hypot(c.vx,c.vz)/MASS);
    c.vx*=drag;c.vz*=drag;
    const old=c.heading,dx=c.vx*h,dz=c.vz*h;
    const x=c.x+CG*Math.sin(old)+dx,z=c.z-CG*Math.cos(old)+dz;
    c.distance+=Math.hypot(dx,dz);
    this.y+=(this.vy-G*h*.5)*h;
    this.vy-=G*h;
    // Torque-free midpoint rotation. Gravity acts at the centre, so it
    // changes vy only. Do not orient towards the slope underneath the car.
    this.inv.copy(q).invert();
    const omega=this.inverse(this.omega.copy(this.L));
    const speed=omega.length();
    if(speed>1e-7) {
      const prev=this.dq.copy(q);
      q.premultiply(this.inv.setFromAxisAngle(omega.multiplyScalar(1/speed),speed*h*.5));
      this.inv.copy(q).invert();
      this.inverse(omega.copy(this.L));
      const mid=omega.length();
      q.copy(prev).premultiply(this.inv.setFromAxisAngle(omega.multiplyScalar(1/mid),mid*h)).normalize();
      this.inv.copy(q).invert();
      this.inverse(omega.copy(this.L));
    }
    const e=this.euler.setFromQuaternion(q,'YXZ');
    c.heading+=Math.atan2(Math.sin(-e.y-old),Math.cos(-e.y-old));
    const s=Math.sin(c.heading),co=Math.cos(c.heading);
    c.x=x-CG*s;c.z=z+CG*co;
    this.origin.set(0,-CG_H,CG).applyQuaternion(q);
    c.visualDx=this.origin.x+CG*s;c.visualDz=this.origin.z-CG*co;
    let count=0,gap=Infinity,low=Infinity,high=-Infinity,depth=0;
    for(let i=0;i<4+SHELL.length;i++){
      const tyre=i<4,w=c._w[i];
      if(tyre) {
        c.wheelTravel[i]=follow(c.wheelTravel[i],-.108,27,h);
        r.set(w.side,c.wheelTravel[i]-CG_H+(w.bare?.119:0),-w.lever);
      } else {
        const [side,y,back]=SHELL[i-4];
        r.set(side,y-CG_H,back+CG);
      }
      r.applyQuaternion(q);
      low=Math.min(low,r.y);high=Math.max(high,r.y);
      if(!tyre && this.y+r.y>c.height+1.6)continue;
      const road=surface(x+r.x,z+r.z,c.height)?.height??0;
      const delta=this.y+r.y-road;
      if(tyre)gap=Math.min(gap,delta);
      if(delta>.001)continue;
      const p=this.points[count]??={arm:new Vector3(),friction:new Vector3()};
      const closing=-(this.vy+omega.z*r.x-omega.x*r.z);
      // A slow tip can slide on the roof without a sharp vertical blow.
      // Report first contact and substantially harder strikes only. Never
      // accrue damage from the resting weight at every solver substep.
      if(!tyre&&SHELL[i-4][1]>1.4&&closing>0){
        const impact=3.8+.91*closing+Math.min(3,Math.hypot(c.vx,c.vz)*.16);
        if(impact>this.roofLoad+1.25&&impact>(c.roofImpact?.impact||0)){
          const [x,y,z]=SHELL[i-4];
          this.roofLoad=impact;
          c.roofImpact={x,y,z,nx:Math.sign(x),nz:0,impact,roof:true};
        }
      }
      // Keep the local hull sample until the impulse solver tells us
      // which contact actually took the load. Ignore tyres and roof.
      p.shell=!tyre&&closing>5.5&&SHELL[i-4][1]<1.4?SHELL[i-4]:null;
      p.closing=closing;
      if(closing>5.5)c.landingHit=Math.max(c.landingHit,closing);
      p.arm.copy(r);p.normal=0;p.bounce=closing>1.8?.08*closing:0;
      p.friction.set(0,0,0);p.mu=Math.min(.57,c._mu*.58);
      depth=Math.max(depth,-delta);
      count++;
    }
    for(let n=0;n<12;n++)for(let k=0;k<count;k++){
      const p=this.points[n%2?count-k-1:k];
      this.contact(c,p,true);this.contact(c,p,false);
    }
    // A landing can hit a bumper, shoulder or lower sill before the
    // wheels. Reuse the normal impact channel and the existing contacts.
    // Send at most one loaded corner per bounce, never a tyre landing.
    if(this.shellDelay>0)this.shellDelay-=h;
    if(count&&this.shellDelay<=0&&c.landingHit>5.5){
      let hit=null;
      for(let i=0;i<count;i++){
        const p=this.points[i];
        if(p.shell&&p.normal>MASS*.65&&(!hit||p.normal>hit.normal))hit=p;
      }
      if(hit&&hit.closing>(c.lastImpact?.speed??0)){
        const [sx,sy,sz]=hit.shell;
        // Project world down into the car's local horizontal axes.
        const nx=-2*(q.x*q.y+q.w*q.z),nz=2*(q.w*q.x-q.y*q.z);
        c.lastImpact={x:x+hit.arm.x,z:z+hit.arm.z,nx:0,nz:0,speed:hit.closing,
          body:{x:sx,y:sy,z:sz,nx,nz,impact:hit.closing,ground:true}};
        this.shellDelay=.16
      }
    }
    // Finite contact patch on the roof or sill dissipates rocking energy.
    // No damping torque or target orientation in free flight.
    if(count&&Math.cos(e.x)*Math.cos(e.z)<.45)this.L.multiplyScalar(Math.exp(-h*1.35));
    this.y+=depth;
    c.contactBase=this.y+low;c.contactTop=this.y+high;
    c.bodyHeight=this.y+this.origin.y;
    c.bodyRoll=e.z;c.bodyPitch=e.x;
    c.roll=e.z-c.slopeRoll;c.pitch=e.x-c.slopePitch;
    c.heave=c.bodyHeight-c.height;
    c.yawRate=-omega.y;
    c.speed=c.vx*s-c.vz*co;c.lateralSpeed=c.vx*co+c.vz*s;
    c.overturned=Math.cos(e.z)*Math.cos(e.x)<.38;
    if(count&&c.overturned&&Math.hypot(c.vx,c.vz,this.vy)<.12&&omega.length()<.16) {
      this.sleep+=h;
      if(this.sleep>.12){
        this.L.set(0,0,0);this.vy=c.speed=c.lateralSpeed=c.vx=c.vz=c.yawRate=0;
      }
    } else this.sleep=0;
    // Hand a normal landing back to the four spring/damper and tyre
    // solvers just ahead of first contact. On a roof or side the hull
    // stays in charge until it actually rolls back or the driver resets.
    const handoff=gap<.145 && this.vy<.12 && Math.abs(e.z)<.43 && Math.abs(e.x)<.72 &&
      Math.abs(c.roll)<.43 && Math.abs(omega.z*co-omega.x*s)<2.5;
    c._pitch=handoff?Math.tan(e.x):Math.sin(e.x);
    c._roll=handoff?Math.tan(e.z):Math.sin(e.z)*Math.cos(e.x);
    c._y=c.bodyHeight+BODY_CG*c._pitch;
    c._dy=this.vy;c._dp=omega.x*co+omega.z*s;c._dr=omega.z*co-omega.x*s;
    c.accel=c.lateralAccel=c._ax=c._ay=0;
    for(let i=0;i<4;i++){
      const w=c._w[i];
      w.fx=w.fy=w.capacity=w.driveTorque=w.brakeTorque=c.normalLoads[i]=0;
      w.y=c._y+c._pitch*w.bodyLever+c._roll*w.side+c.wheelTravel[i];
      w.dy=c._dy+c._dp*w.bodyLever+c._dr*w.side;
      c.wheels[i]=w.y-c.height-c._p0*w.axle-c._r0*w.side;
      c.wheelSpins[i]+=h*w.treadSpeed/TYRE_RADIUS;
    }
    if(handoff) {
      if(this.vy< -5.5)c.landingHit=Math.max(c.landingHit,-this.vy);
      c._flight=null;
      c.x+=c.visualDx;c.z+=c.visualDz;
      c.visualDx=c.visualDz=0;
      c.contactBase=c.contactTop=null;
      c._unsupported=0;
    }
  }
}

export class CarPhysics {
  constructor(engine = JETTA_ENGINES.tsi125) {
    this.wheelMask=0;this.crush=0;
    this.engineSpec = Object.freeze({ ...JETTA_ENGINES.tsi125, ...engine });
    this.mass = MASS;
    this.inertia = YAW_I;
    this.cgOffset = CG;
    this.reset(0, 0, 0);
  }

  reset(x = 0, z = 0, heading = 0, speed = 0) {
    this.roofImpact=null;this.rearRelease=0;
    this.x = x;
    this.z = z;
    this.heading = heading;
    this.vx = speed * Math.sin(heading);
    this.vz = -speed * Math.cos(heading);
    this.speed = speed;
    this.lateralSpeed = this.yawRate = this.distance = 0;
    this.accel = this.lateralAccel = 0;
    this.steerRate = 0;
    this.steer = this.slip = this.wheelSpin = 0;
    this.steerLimit = steeringLock(speed);
    this.gear = speed < 0 ? -1 : 1;
    while (this.gear > 0 && this.gear < 7 && speed * ratio(this.gear) * TO_RPM > 2000) this.gear++;
    this.rpm = clamp(Math.abs(speed) * ratio(this.gear) * TO_RPM, IDLE, this.engineSpec.redline);
    this.lastImpact = null;
    this.shiftFrom = this.gear;
    this.shiftProgress = 1;
    this.shiftCut = this.boost = this.limiter = this.engineKW = 0;
    this._shiftDuration = 0;
    this.throttle = this.brake = this.handbrake = 0;
    this.absActive = this.tcActive = this.escActive = false;
    this.height = this.slopePitch = this.slopeRoll = 0;
    this.pitch = this.roll = this.heave = 0;
    this.wheels = [0, 0, 0, 0];
    this.wheelTravel = [0, 0, 0, 0]; this.bodyHeight = this.bodyPitch = this.bodyRoll = 0;
    this.wheelSteer = [0, 0, 0, 0];
    this.wheelSpins = [0, 0, 0, 0];
    this._w = [0, 1, 2, 3].map(i => wheel(i, speed));
    this.tyres = this._w; // Read-only contact telemetry for dust and snow effects.
    this.normalLoads = this._w.map(w => w.staticLoad);
    this._sampled = false;
    this._y = this._pitch = this._roll = 0;
    this._dy = this._dp = this._dr = 0;
    this._flight = null;
    this._unsupported = this.landingHit = 0;
    this.visualDx=this.visualDz=0;
    this.contactBase=this.contactTop=null;
    this.overturned = false;
    this._ax = this._ay = this._tractionCut = 0;
    this._shift = this._shiftLoad = 0;
    this._dwell = speed ? 0.15 : 0;
    this._mu = 0.96;
    return this;
  }

  // Sample the four contact patches once per 120 Hz tick. The noise field is
  // spatial, so a stopped car does not vibrate and the rear follows the front.
  _sample(dt, surface, winter) {
    // Predict the end of the tick so the wheel centres and visual road
    // plane agree while climbing. Avoid another four terrain queries.
    const yaw = this.heading + this.yawRate * dt;
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const midX = this.x + this.vx * dt + CG * (Math.sin(this.heading) - s);
    const midZ = this.z + this.vz * dt + CG * (c - Math.cos(this.heading));
    const a = this._w;
    const init = !this._sampled;
    let grip = 0;
    for (let i = 0; i < 4; i++) {
      const w = a[i];
      const x = midX + s * w.axle + c * w.side;
      const z = midZ - c * w.axle + s * w.side;
      const ground = surface(x, z, init ? undefined : w.h) || ZERO;
      w.h = Number.isFinite(ground.height) ? ground.height : 0;
      w.bare=!!(this.wheelMask&(1<<i));
      if(ground.nearCurb&&!w.bare)w.h=envelope(surface,x,z,yaw+this.wheelSteer[i],ground);
      w.mu = clamp(Number.isFinite(ground.grip) ? ground.grip : winter ? 0.41 : 0.96, 0.025, 1.5);
      // Preserve the original winter tyre term, then rebalance only
      // the winter-road contact limit. Cleared/compacted roads benefit most;
      // snow shoulders benefit much less, and ice/water stay unchanged.
      if(winter){
        const rawGrip=w.mu;
        w.mu*=1+.115*sat((rawGrip-.08)/.21)*sat((.68-rawGrip)/.19);
        const usable=ease(sat((rawGrip-.17)/.12))*sat((.68-rawGrip)/.15);
        const paved=ground.offroad?0:1-ease(sat(((ground.roughness||0)-.18)/.28));
        w.mu*=1+(ground.waterDepth>.12?0:usable*(.075+.195*paved));
      }
      w.dryPaved = !winter && !ground.offroad && !(ground.waterDepth > 0) &&
        (ground.roughness || 0) <= .08 && w.mu >= .88;
      // Loose gravel cannot sustain the same lateral acceleration as clean asphalt.
      w.mu*=ground.offroad?1.015:1.30;
      w.waterDepth=ground.waterDepth||0;
      grip += w.mu;
      const r = sat(ground.roughness || 0);
      w.roughness = r;
      w.offroad=!!ground.offroad;
      w.rolling = 0.011 + (winter ? 0.004 : 0) + r * (0.014 + r * 0.054) +
        (w.offroad?(winter?.025:.014):0);
      const wave = r > 0 ? (0.004 + 0.011 * r) * r *
        (Math.sin(2.2 * x + 3.8 * z) + 0.48 * Math.sin(6.7 * x - 4.7 * z) +
          0.23 * Math.sin(9.3 * z - 10.1 * x)) : 0;
      // Hub/sill contact lies higher than the tread. Keep the terrain
      // reference unchanged so one missing wheel cannot invent a slope.
      const newRoad = w.h + wave - (w.bare?.119:0);
      w.roadV = init || dt === 0 ? 0 : clamp((newRoad - w.road) / dt, -5, 5);
      w.road = newRoad;
    }
    this._mu = 0.25 * grip;
    this.height = (a[0].h + a[1].h + a[2].h + a[3].h) * 0.25;
    this._p0 = clamp((a[0].h + a[1].h - a[2].h - a[3].h) / (2 * BASE), -0.5, 0.5);
    this._r0 = clamp((a[1].h + a[3].h - a[0].h - a[2].h) / (2 * TRACK), -0.5, 0.5);
    this.slopePitch = Math.atan(this._p0);
    this.slopeRoll = Math.atan(this._r0);
    if (init) { // Re-anchor only after an explicit place/reset, never during a jump.
      this._sampled = true;
      this._y = this.height + BODY_CG * this._p0;
      this._dy = this.speed * this._p0 + this.lateralSpeed * this._r0;
      this._pitch = this._p0;
      this._roll = this._r0;
      this._dp = this._dr = 0;
      for (const w of a) {
        w.y = w.road;
        w.dy = w.roadV = this._dy;
      }
    }
  }

  _suspension(dt, timeToEnd) {
    const a = this._w;
    let up = -BODY_M * G;
    // Longitudinal and lateral contact forces enter below the mass centre.
    let pitchTorque = MASS * this._ax * 0.49;
    let rollTorque = MASS * this._ay * 0.455;
    for (let i = 0; i < 4; i++) {
      const w = a[i];
      w.travel = w.y - (this._y + this._pitch * w.bodyLever + this._roll * w.side);
      w.rate = w.dy - (this._dy + this._dp * w.bodyLever + this._dr * w.side);
    }
    for (let i = 0; i < 4; i++) {
      const w = a[i];
      // Stiffer roll bars and differential damping reduce roll without
      // changing heave, pitch or the droop/compression stops on bumps.
      const pair = a[i ^ 1];
      const arb = (w.travel - pair.travel) * (w.front ? 23000 : 14700)
        + (w.rate - pair.rate) * (w.front ? 560 : 395);
      const stop = 115000 * Math.max(0, w.travel - 0.071) + 85000 * Math.min(0, w.travel + 0.082);
      const damper = w.rate * (w.rate > 0 ? 1840 : 2420) / (1 + 0.25 * Math.abs(w.rate)) + Math.max(0,w.rate-1.1)*370*sat((w.travel-.024)/.061);
      const spring = w.preload + (w.front ? 25800 : 20700) * w.travel + damper + arb + stop;
      const penetration = w.road - timeToEnd * w.roadV - w.y;
      const load = penetration < -.04 ? 0 : clamp(w.staticLoad + 202000 * penetration + 920 * (w.roadV - w.dy),
        0, 5 * w.staticLoad);
      w.dy += (load - spring - WHEEL_M * G) * dt / WHEEL_M;
      w.y += w.dy * dt;
      this.normalLoads[i] = load;
      w.capacity = w.bare?0:w.mu * load * (1 - 0.065 * (load / w.staticLoad - 1));
      up += spring;
      pitchTorque += spring * w.bodyLever;
      rollTorque += spring * w.side;
    }
    this._dy += dt * up / BODY_M;
    this._dp += dt * pitchTorque / PITCH_I;
    this._dr += dt * rollTorque / ROLL_I;
    this._y += this._dy * dt;
    this._pitch += this._dp * dt;
    this._roll += this._dr * dt;
    // End stops constrain axle travel relative to the sprung chassis. Apply
    // equal and opposite impulses; a wheel reaching full droop cannot pull
    // the whole car down to the road. The tyre floor is unilateral.
    for(let it=0;it<8;it++){
      let constrained=false;
      // Solve each axle's two sides against the same beginning-of-iteration
      // body state. Sequential left/right projection introduced spurious roll
      // on symmetric, flat landings.
      for(let ax=0;ax<4;ax+=2){
        let by=0,bp=0,br=0,bv=0,bpv=0,brv=0;
        for(let i=ax;i<ax+2;i++){
          const w=a[i],road=w.road-Math.max(0,timeToEnd-dt)*w.roadV;
          const floor=road-.052;
          if(w.y<floor){w.y=floor;if(w.dy<w.roadV)w.dy=w.roadV}
          const l=w.bodyLever,r=w.side,t=w.y-(this._y+this._pitch*l+this._roll*r);
          const e=t-clamp(t,-.108,.099);if(Math.abs(e)<1e-8)continue;constrained=true;
          // A tyre on the floor cannot be driven through it by the bump stop.
          const iw=e>0&&w.y<=floor+.00005?0:1/WHEEL_M;
          const im=iw+1/BODY_M+l*l/PITCH_I+r*r/ROLL_I,p=.75*e/im;
          w.y-=p*iw;by+=p/BODY_M;bp+=p*l/PITCH_I;br+=p*r/ROLL_I;
          const vel=w.dy-(this._dy+this._dp*l+this._dr*r);
          if(vel*e>0){const j=.75*vel/im;w.dy-=j*iw;bv+=j/BODY_M;
            bpv+=j*l/PITCH_I;brv+=j*r/ROLL_I;}
        }
        this._y+=by;this._pitch+=bp;this._roll+=br;
        this._dy+=bv;this._dp+=bpv;this._dr+=brv;
      }
      if(!constrained)break;
    }
  }

  _controls(dt, input) {
    this.steerLimit = steeringLock(this.speed, this._mu);
    const wheel = clamp(input.steer || 0, -1, 1);
    // At speed a normal aiming correction needs little steering angle.
    // A countersteer needs enough travel to point the tyres back along
    // their velocity. Extra travel needs an actual input into the slide.
    const frontAngle=Math.atan2(this.lateralSpeed+this.yawRate*(AXLE-CG),Math.max(3,Math.abs(this.speed)));
    const counter=wheel*frontAngle>0&&this.speed>4?Math.max(0,Math.abs(frontAngle)-.039):0;
    const target = wheel * Math.min(PARK_LOCK,this.steerLimit+1.12*counter);
    // Both the pilot and a human driver turn the physical column. Allow
    // self-centring and countersteer to accelerate faster. Approaching
    // lock, reserve enough angular distance to stop before the target.
    const delta = target - this.steer;
    const returning = this.steer * delta < 0;
    const assist = sat((Math.abs(this.speed) - 3) / 10);
    const rate = (returning ? 650 : 620) * COLUMN;
    const acceleration = (returning ? 11000 + 2300 * assist : 7700 + 5200 * assist) * COLUMN;
    const dv = acceleration * dt;
    const stop = Math.sqrt(2 * acceleration * Math.abs(delta) + 0.25 * dv * dv) - 0.5 * dv;
    const cap = Math.min(rate, stop);
    const response = 26 * (1 + .38 * highwayResponse(this.speed));
    const wanted = clamp(delta * (1 - Math.exp(-response * dt)) / dt, -cap, cap);
    this.steerRate += clamp(wanted - this.steerRate, -dv, dv);
    this.steer = clamp(this.steer + this.steerRate * dt, -PARK_LOCK, PARK_LOCK);
    const tangent = Math.tan(this.steer);
    for (let i = 0; i < 2; i++) {
      const w = this._w[i];
      const angle = Math.atan2(tangent, 1 - w.side * tangent / BASE);
      this.wheelSteer[i] = angle;
      w.sin = Math.sin(angle);
      w.cos = Math.cos(angle);
    }

    const gas = sat(input.throttle || 0);
    let braking = sat(input.brake || 0);
    this.handbrake = sat(+input.handbrake || 0);
    this._dryRoad = !input.winter && !(input.wetness > 0);
    const direction = input.reverse ? -1 : 1;
    // A requested change of direction is first treated as a brake demand.
    const opposing = this.speed * direction < -0.25;
    if (opposing) braking = Math.max(braking, gas);
    if (!opposing && Math.sign(this.gear) !== direction) {
      this.shiftFrom = 0;
      this.gear = direction;
      this._shiftDuration = this._shift = 0.16;
      this._dwell = 0.32;
    }
    this.brake = follow(this.brake, braking, braking > this.brake ? 30 : 43, dt);
    const requested = opposing ? 0 : gas * sat(1 - this.brake * 2.3);
    this.throttle = follow(this.throttle, requested, requested > this.throttle ? 12 : 22, dt);
    this._shift = Math.max(0, this._shift - dt);
    this._dwell = Math.max(0, this._dwell - dt);
    const v = Math.abs(this.speed);
    const t = this.throttle;
    // A brief pedal lift should not cause an upshift immediately followed
    // by a kickdown. Release the remembered load more slowly than it rises.
    this._shiftLoad = follow(this._shiftLoad, t, t > this._shiftLoad ? 6.7 : 1.85, dt);
    const e = this.engineSpec;
    const shaft = v * TO_RPM, shaftRpm = shaft * ratio(this.gear);
    const rpmForShift = Math.max(shaftRpm,Math.min(this.rpm,shaftRpm*1.09));
    if (this.gear > 0 && this._shift === 0 &&
        (this._dwell === 0 || shaftRpm > e.redline - 420 || shaftRpm < 930)) {
      const g = this.gear;
      const kick = requested > 0.92 && t > 0.68;
      const load = (kick ? requested : this._shiftLoad) ** 1.82;
      const down = lowerPoint(g, kick ? requested : Math.min(this._shiftLoad, t));
      let next = g;
      if (g < 7 && rpmForShift > Math.min(shiftPoint(g,load)+(e.sport?471*load:0), e.redline - 450) &&
          ((this.brake < 0.01 && this.accel > -0.75) || shaftRpm > 4650)) {
        // Avoid alternating between two gears at a steady uphill cruise.
        // The higher gear must have enough torque reserve to hold the grade.
        const nextRpm = shaft * ratio(g+1);
        const boost = ratio(g) * torqueAt(e,shaftRpm) / (ratio(g+1) * torqueAt(e,nextRpm));
        const need = t * mix(1, boost, sat(1 - this.accel/0.85));
        if (g < 3 || kick || shaftRpm > 4500 || nextRpm > lowerPoint(g+1,need) + 165) next++;
      } else {
        while (next > 1 && shaft * ratio(next) < (next===g ? down : lowerPoint(next,kick ? requested : t)) &&
            shaft * ratio(next-1) < Math.min(e.redline - 650, shiftPoint(next-1,load)-165)) next--;
      }
      if (g !== next) {
        this.shiftFrom = g;
        this.gear = next;
        this._shiftDuration = this._shift = next > g ? 0.18 - t*0.055 :
          Math.min(0.31, 0.185 + 0.042 * (g-next-1));
        this._dwell = next > g ? 0.83 : 1.1;
      }
    }
    // The next gear is already engaged on the other input shaft. Transfer
    // wheel torque across the two clutches with zero slopes at both ends.
    // On a change of direction, engage from an open clutch instead.
    const change = this._shift > 0;
    this.shiftProgress = change ? sat(1 - this._shift/this._shiftDuration) : 1;
    const handoff = ease(this.shiftProgress);
    const to = ratio(this.gear);
    const from = change && this.shiftFrom ? ratio(this.shiftFrom) : to;
    const driveRatio = mix(from, to, handoff);
    const signed = Math.sign(this.gear);
    const shafts=this.wheelMask&3;
    const driven = Math.max(0, signed * (this._w[0].treadSpeed + this._w[1].treadSpeed) * (shafts?1:.5));
    const spindle = driven * TO_RPM;
    const mechanical = spindle * driveRatio;
    const launch = IDLE + (this.gear <= 1 ? (e.sport?1680:1160) : 360) * t * sat((7-v)/2);
    const targetRpm = clamp(Math.max(mechanical, launch), IDLE, e.redline);
    this.rpm = follow(this.rpm, targetRpm, change ? 32 : 24, dt);
    const boostDemand = sat((t-0.18)/0.82) * sat((this.rpm-IDLE)/(e.torqueStart-IDLE));
    this.boost = follow(this.boost, boostDemand, this.boost < boostDemand ? e.spool : 13, dt);
    const induction = 1 - 0.29 * Math.max(0, boostDemand - this.boost);
    const up = this.gear > this.shiftFrom && this.shiftFrom > 0;
    const cross = 4 * handoff * (1-handoff);
    this.shiftCut = change ? cross * (up ? 0.032 : 0.055) : 0;
    this.limiter = ease(sat((this.rpm - e.redline + 430) / 430));
    const locked = !change || this.shiftFrom > 0;
    const before = change && locked ? wheelTorque(e, Math.max(launch,spindle*from), from) : 0;
    const after = wheelTorque(e, Math.max(launch,spindle*to), to);
    const torqueScale = e.sport ? mix(.74,1,ease(sat((v-5)/16))) : 1;
    const torque = (change ? mix(before,after,handoff) : after)*torqueScale;
    this._drive = signed * t * induction * (1-this.shiftCut) * (1-this.limiter) *
      torque * DRIVE_EFFICIENCY;
    // Shaft power before transmission losses. This includes the clutch
    // slipping at launch. A tuned engine needs less pedal at the same load.
    this.engineKW = torqueAt(e, this.rpm) * this.rpm * Math.PI / 30000 *
      t * torqueScale * induction * (1-this.shiftCut) * (1-this.limiter);
    const coast = (1-t) * (7.4 + 0.0039*this.rpm) * sat((mechanical-IDLE)/540);
    this._drag = driveRatio * coast * (locked ? 0.91 : handoff*0.91);
  }

  get appliedPowerKW(){
    return this.engineKW * (1 - this._tractionCut);
  }

  _integrate(dt) {
    const a = this._w;
    const v = this.speed, u = this.lateralSpeed, yaw = this.yawRate;
    const direction = Math.sign(this.gear);
    const speed = Math.abs(v);
    // Rear contact patches rebuild grip progressively when the handbrake is released.
    this.rearRelease=follow(this.rearRelease,this.handbrake,this.handbrake>this.rearRelease?22:5.8,dt);
    const assist = sat((speed - 2.5) * 0.4) * (1 - Math.max(this.handbrake,this.rearRelease));
    const yawLimit = this._mu * G / Math.max(speed, 1);
    const expected = clamp(v * Math.tan(this.steer) / (BASE + 0.0033 * v * v), -yawLimit, yawLimit);
    const beta = Math.atan2(u, Math.max(3, speed));
    const rearAngle = Math.atan2(u - yaw * (AXLE+CG), Math.max(3,speed));
    const recovery = v>0?assist*ease(sat((Math.abs(rearAngle)-.069)/.098)):0;
    const slipDemand = Math.abs((u+yaw*(AXLE-CG))/Math.max(3,speed)-Math.tan(this.steer));
    const turnDemand = sat(Math.abs(expected) / yawLimit) * (1-recovery);
    // At steering lock reserve part of the contact patch for cornering.
    // During oversteer let the driven tyres pull instead of cutting power
    // at a straight-line slip threshold while the tyres are moving sideways.
    const spinTarget = .088*Math.sqrt(this._mu)*(1-.46*turnDemand) +
      recovery*(.015+.58*Math.min(.54,slipDemand));
    const maxSpin = Math.max(a[0].spinSlip * direction, a[1].spinSlip * direction);
    const cut = sat((maxSpin - spinTarget) * 8.5) * this.throttle;
    this._tractionCut = follow(this._tractionCut, cut, cut > this._tractionCut ? 55 : 9, dt);
    const limit = R*(a[0].capacity+a[1].capacity)*(1.02-.57*sq(turnDemand)+.1*recovery);
    this.tcActive ||= this._tractionCut > 0.05 || Math.abs(this._drive)>limit;
    // A crushed body does not derate the engine or transmission. With
    // one wheel missing reduce the excessive speed-dependent loss, while
    // the other three contacts and the dragging hub still govern traction.
    // Two or more missing contacts retain the original driveline losses.
    const several=!!(this.wheelMask&(this.wheelMask-1));
    const loadLoss=this.wheelMask?(1+(this.wheelMask&12?(several?.48:.31):0)+
      (several?.165:.052)*speed*speed):1;
    const transfer=1/loadLoss;
    const axleTorque = (1 - this._tractionCut) * clamp(this._drive,-limit,limit)*transfer;
    // Open front differential: equal torque, independent speeds. A spinning
    // wheel can receive extra braking through the traction controller.
    const differentialSlip = direction * (a[0].spinSlip - a[1].spinSlip);
    const excess = yaw - mix(expected,clamp(1.6*beta,-.6,.6),recovery);
    const esc = v > 4 ? assist*sat((Math.abs(excess)-.08)*3.1)*(excess*yaw>0?1:recovery) : 0;
    this.escActive ||= esc > 0.05;
    const service = this.brake > .01 && !this.handbrake;
    const pavementScale = this._dryRoad && !this.handbrake ? 1 - this.rearRelease : 0;
    const dryDemand = service ? ease(sat(this.brake * 1.6)) * sat(1 - 4 * this.throttle) : 0;
    let fx = 0, fy = 0, moment = 0, slip = 0, totalLoad = 0;
    for (let i = 0; i < 4; i++) {
      const w = a[i];
      w.absLimited = false;
      // Accumulate in wheel order, including the load at a bare hub.
      const load = this.normalLoads[i];
      totalLoad += load;
      const vf = v - yaw * w.side, vs = u + yaw * w.lever;
      if(w.bare){
        // A grounded corner can only dissipate energy. No steering force,
        // drive, tyre friction, wheelspin or ABS at a missing contact.
        const speed2=vf*vf+vs*vs;
        const drag=load*Math.min(.5,.32*w.mu)/Math.sqrt(speed2+.016);
        w.fx=-vf*drag;w.fy=-vs*drag;
        w.driveTorque=w.brakeTorque=w.treadSpeed=w.spinSlip=w.slip=0;
        fx+=w.fx;fy+=w.fy;
        moment+=w.fy*w.lever-w.fx*w.side;
        continue;
      }
      const longitudinal = vf * w.cos + vs * w.sin;
      const lateral = vs * w.cos - vf * w.sin;
      const powered = w.front ? axleTorque * 0.5 : 0;
      w.driveTorque = powered;
      const outside = w.front && w.side*excess<0 ? esc : 0;
      // The dry reserve is applied after the driveline limit. It does
      // not raise launch torque or change the handbrake's rear breakaway.
      const pavement = w.dryPaved ? pavementScale : 0;
      const dry = pavement * dryDemand;
      w.capacity *= 1 + .075 * dry;
      let requested = (w.front ? 1910 + 510 * dry : 980 + 80 * dry) * this.brake;
      if (w.front) {
        requested += this._drag * 0.5;
        const faster = i === 0 ? differentialSlip : -differentialSlip;
        requested += Math.abs(powered) * sat((faster - 0.06) * 3) * (1-esc);
        requested += outside * (Math.max(0,powered)+w.capacity*R*.79);
      }
      // On split-friction braking reduce high-side pressure before yaw grows.
      // Compare surface coefficients, not loads (lateral weight transfer is real).
      const otherMu = a[i ^ 1].mu;
      if (this.brake > 0.02 && w.mu - otherMu > 0.04 && speed > 1.2) {
        const pull = (yaw - expected) * Math.sign(w.side * v);
        const margin = clamp(0.06 + 0.06 * otherMu - 1.6 * pull, -0.07, 0.35);
        const limit = w.capacity * R * Math.max(0.02, otherMu + margin) / w.mu;
        if (requested > limit) {
          this.escActive = true;
          requested = limit;
        }
      }
      const locking = -w.spinSlip * Math.sign(longitudinal);
      const desired = 0.092 * Math.sqrt(w.mu) + outside*.49*Math.min(.72,slipDemand);
      const modulation = clamp(0.97 + 2.6 * (desired - locking), 0.15, 1.19);
      const absCap = w.capacity * R * modulation + outside*Math.max(0,powered);
      if (this.handbrake && this.brake > .01) {
        // Reserve front force for lateral load. No wheel-speed regulation in
        // a parking-brake slide, and never reduce the rear cable torque.
        if (w.front && speed > 1.2) requested = Math.min(requested, .97 * w.capacity * R / Math.hypot(1, 8 * lateral / speed));
      } else if (Math.abs(longitudinal) > 1.2 && requested > absCap) {
        w.absLimited = service;
        requested = absCap;
      }
      // The parking brake bypasses ABS on the rear pair.
      w.brakeTorque = requested + (w.front ? 0 : this.handbrake * 1750);
      const resistance = load * R * (w.rolling + 0.0000014 * v * v);
      contact(w, longitudinal, lateral, powered, w.brakeTorque + resistance, dt, service, pavement);
      this.absActive ||= w.absLimited;
      this.wheelSpins[i] += w.treadSpeed * dt / TYRE_RADIUS;
      if(!w.front)w.fy*=1-.14*this.rearRelease*sat(Math.abs(lateral)/3);
      const f = w.fx * w.cos - w.fy * w.sin;
      const l = w.fy * w.cos + w.fx * w.sin;
      fx += f;
      fy += l;
      moment += l * w.lever - f * w.side;
      slip = Math.max(slip, w.slip);
    }
    this.slip = follow(this.slip, sat((slip - 0.05) * 2.9) * sat(speed * 0.5), 14, dt);
    this._ax = fx / MASS;
    this._ay = fy / MASS;
    const supported=sat(totalLoad/(MASS*G*.16));
    this.accel = this._ax - this.engineSpec.airDrag * v * speed / MASS - supported * G * Math.sin(this.slopePitch);
    this.lateralAccel = this._ay - 1.15 * u * Math.abs(u) / MASS - supported * G * Math.sin(this.slopeRoll);

    // Exact static hold prevents tiny gravity/rolling oscillations near rest.
    const hold = Math.min(this._mu, 0.011 + 1.31 * this.brake + this.handbrake * this._mu * (1 - FRONT));
    if (supported>.95 && speed < 0.12 && Math.abs(u) < 0.095 && Math.abs(yaw) < 0.08 && this.throttle < 0.01 &&
        Math.sqrt(sq(this._p0) + sq(this._r0)) < hold) {
      this.vx = this.vz = this.speed = this.lateralSpeed = this.yawRate = 0;
      this.accel = this.lateralAccel = 0;
      this._ax = G * Math.sin(this.slopePitch);
      this._ay = G * Math.sin(this.slopeRoll);
      for (const w of a) w.treadSpeed = 0;
      return;
    }

    const s = Math.sin(this.heading), c = Math.cos(this.heading);
    const oldVx = this.vx, oldVz = this.vz;
    this.vx += (s * this.accel + c * this.lateralAccel) * dt;
    this.vz += (-c * this.accel + s * this.lateralAccel) * dt;
    this.yawRate += moment / YAW_I * dt;
    this.heading += (yaw + this.yawRate) * dt * 0.5;
    const sn = Math.sin(this.heading), cn = Math.cos(this.heading);
    const dx = (oldVx + this.vx) * dt * 0.5, dz = (oldVz + this.vz) * dt * 0.5;
    this.x += dx + CG * (s - sn);
    this.z += dz + CG * (cn - c);
    this.distance += Math.sqrt(dx * dx + dz * dz);
    this.speed = this.vx * sn - this.vz * cn;
    this.lateralSpeed = this.vx * cn + this.vz * sn;
    this.wheelSpin += (v + this.speed) * 0.5 * dt / TYRE_RADIUS;
  }

  _pose() {
    if(this._flight)return;
    this.bodyHeight=this._y-BODY_CG*this._pitch;
    this.bodyPitch=Math.atan(this._pitch);this.bodyRoll=Math.atan(this._roll);
    this.heave = this.bodyHeight-this.height;
    this.pitch = Math.atan(this._pitch) - this.slopePitch;
    this.roll = Math.atan(this._roll) - this.slopeRoll;
    for (let i = 0; i < 4; i++) {
      const w = this._w[i];
      this.wheelTravel[i]=clamp(w.y-this._y-this._pitch*w.bodyLever-this._roll*w.side,-.108,.099);
      this.wheels[i] = w.y - this.height - this._p0 * w.axle - this._r0 * w.side;
    }
  }

  // For a fixed-step loop call at 1/120 s. A zero step after reset samples
  // the terrain, allowing the unstarted car to be rendered in the right pose.
  step(dt, input = ZERO, surface = roadDefault) {
    if (!(dt >= 0) || !Number.isFinite(dt)) return this;
    const n = Math.max(1, Math.ceil(Math.min(dt, 0.25) / MAX_H - 1e-9));
    const h = Math.min(dt, 0.25) / n;
    this.absActive = this.tcActive = this.escActive = false;
    this.landingHit=0;
    if (!this._sampled && h > 0) this._sample(0, surface, !!input.winter);
    for (let i = 0; i < n; i++) {
      this._sample(h, surface, !!input.winter);
      if (h > 0) {
        this._controls(h, input);
        if(this._flight){
          this._flight.advance(this,h,surface);
          continue;
        }
        this._suspension(h * 0.5, h);
        this._integrate(h * 0.5);
        this._suspension(h * 0.5, h * 0.5);
        this._integrate(h * 0.5);
        this._unsupported=this.normalLoads.every(n=>n<1)?this._unsupported+h:0;
        if(this._unsupported>.024 || Math.abs(this._roll)>.56 || Math.abs(this._pitch)>.81){
          this._pose();
          this._flight=new FreeChassis(this);
        }
      }
    }
    this._pose();
    return this;
  }

  // The ninth argument is the other movable body, if present. Preserve the
  // static-wall API for boundaries and objects with prescribed velocity.
  collide(nx, nz, penetration = 0, obstacleVx = 0, obstacleVz = 0, restitution = 0.1,
    contactX = this.x, contactZ = this.z, other = null) {
    const oldYaw=this.yawRate,oldVx=this.vx,oldVz=this.vz;
    const closing = exchangeImpulse(this, other, nx, nz, penetration, contactX, contactZ,
      restitution, obstacleVx, obstacleVz);
    if (!closing) return 0;
    const s = Math.sin(this.heading), c = Math.cos(this.heading);
    const forward = this.vx * s - this.vz * c, lateral = this.vx * c + this.vz * s;
    const ds=(this.vx-oldVx)*c+(this.vz-oldVz)*s;
    const dp=clamp((forward-this.speed)*.08,-.46,.46);
    // A broadside wheel/sill catch against a fixed obstacle acts below
    // the centre. Glancing blows and bumper-to-bumper impacts transfer
    // much less roll momentum. Limit energy to part of the closing loss.
    const side=sat(Math.abs(nx*c+nz*s));
    const trip=other?0:ease(sat((Math.abs(ds)-6)/12))*side*side;
    const arm=.044+.22*trip;
    const dr=clamp(ds*MASS*arm/INERTIA.z,-17,17);
    const existing=this._flight;
    if(!existing && this._sampled && Math.abs(dr)>4.4)this._flight=new FreeChassis(this);
    if(this._flight){
      const L=this._flight.L;
      L.x+=INERTIA.x*dp*c-INERTIA.z*dr*s;
      L.z+=INERTIA.x*dp*s+INERTIA.z*dr*c;
      if(existing)L.y-=(this.yawRate-oldYaw)*YAW_I;
    }else{
      this._dp+=dp;
      this._dr+=dr;
    }
    this.speed = forward;
    this.lateralSpeed = lateral;
    return closing;
  }
}

// Rigid contact in the horizontal plane. Linear velocity lives at the mass
// centre, whereas the rendered body origin may be the wheelbase midpoint.
// A rail vehicle has only one free axis. Its transverse reaction is carried
// by the track, while longitudinal momentum is exchanged with its driver.
function contactBody(o, x, z) {
  const h = o.heading ?? o.h, fx = Math.sin(h), fz = -Math.cos(h);
  return { o, fx, fz, dx:x - o.x - (o.cgOffset || 0) * fx, dz:z - o.z - (o.cgOffset || 0) * fz,
    invM:1 / o.mass, invI:o.rail ? 0 : 1 / o.inertia };
}
function inverseMass(p, nx, nz) {
  return p.o.rail ? p.invM * sq(nx * p.fx + nz * p.fz) :
    p.invM + p.invI * sq(p.dx * nz - p.dz * nx);
}
function velocity(p, nx, nz) {
  const { o } = p;
  return o.vx * nx + o.vz * nz + o.yawRate * (p.dx * nz - p.dz * nx);
}
function impulse(p, jx, jz) {
  const { o } = p;
  if (o.rail) {
    const step = p.invM * (jx * p.fx + jz * p.fz);
    o.vx += p.fx * step;
    o.vz += p.fz * step;
  } else {
    o.vx += p.invM * jx;
    o.vz += p.invM * jz;
    o.yawRate += p.invI * (p.dx * jz - p.dz * jx);
  }
}
function remember(o, x, z, nx, nz, speed) {
  if (speed <= 1.65) return;
  if (speed > (o.lastImpact?.speed ?? 0)) {
    o.lastImpact = { x, z, nx, nz, speed };
    if (o instanceof CarPhysics) {
      // The contact box follows yaw only. Its right edge maps to the
      // left side of the body when inverted (YXZ roll past 90 degrees).
      // Freeze the panel and outward normal before the next physics step.
      const dx=x-o.x,dz=z-o.z,sn=Math.sin(o.heading),cs=Math.cos(o.heading);
      const side=Math.cos(o.bodyRoll)<0?-1:1;
      o.lastImpact.body={x:side*(cs*dx+sn*dz),y:.58,z:-sn*dx+cs*dz,
        impact:speed,nx:side*(-cs*nx-sn*nz),nz:sn*nx-cs*nz};
    }
  }
  if (o.dents !== undefined && !o.rail && Number.isFinite(o.h)) {
    // Positions and normals stay in the local frame as the car spins,
    // even if the body is drawn several frames after a second impact.
    const c = Math.cos(o.h), s = Math.sin(o.h), dx = x - o.x, dz = z - o.z;
    const mark = { x:dx*c+dz*s, z:dz*c-dx*s, impact:speed, nx:nx*c+nz*s, nz:nz*c-nx*s };
    o.dents = [...(o.dents?.slice(-3) ?? []), mark];
  }
}
export function exchangeImpulse(a, b, nx, nz, penetration, x, z, restitution = 0.08, vx = 0, vz = 0) {
  const length = Math.hypot(nx,nz);
  if (!(length > 1e-8)) return 0;
  nx /= length;
  nz /= length;
  const A = contactBody(a,x,z), B = b && contactBody(b,x,z);
  // Positional correction is independent of velocity. It cannot add kinetic
  // energy when resting contacts repeat or bodies are already separating.
  const d = Math.max(0,penetration);
  const db = B && !b.rail ? d * B.invM / (A.invM + B.invM) : 0;
  a.x += nx * (d - db);
  a.z += nz * (d - db);
  if (db) { b.x -= nx * db; b.z -= nz * db; }
  const closing = (B ? velocity(B,nx,nz) : vx*nx + vz*nz) - velocity(A,nx,nz);
  if (!(closing > 0)) return 0;
  const k = inverseMass(A,nx,nz) + (B ? inverseMass(B,nx,nz) : 0);
  const normal = (1 + clamp(restitution,0,1)) * closing / k;
  impulse(A, nx * normal, nz * normal);
  if (B) impulse(B, -nx * normal, -nz * normal);
  const along = (B ? velocity(B,-nz,nx) : vz*nx - vx*nz) - velocity(A,-nz,nx);
  const kt = inverseMass(A,-nz,nx) + (B ? inverseMass(B,-nz,nx) : 0);
  const tangent = clamp(along / kt, -0.22 * normal, 0.22 * normal);
  impulse(A, -nz * tangent, nx * tangent);
  if (B) impulse(B, nz * tangent, -nx * tangent);
  remember(a, x, z, nx, nz, closing);
  if (B) remember(b, x, z, -nx, -nz, closing);
  return closing;
}
