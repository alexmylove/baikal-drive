// Feet in the avatar's local frame (+X right, -Z forward). The current
// stance does not slide as stride length changes. Each swing has a landing
// point and a finite time to reach it, including a final footfall on a stop.
import * as T from 'three';
import {clamp,smooth,mix,canvasMap,PI} from './vehicle-mesh.js';

const damp=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt));
const angle=t=>Math.atan2(Math.sin(t),Math.cos(t));
const neutralX=s=>s*(s>0?.114:.121),neutralZ=s=>s>0?-.052:.054;
const toeOut=s=>-s*(s>0?.124:.17);
const sin=Math.sin,cos=Math.cos;

function soles(root,limbs){
  const shade=canvasMap(96,128,(g,w,h)=>{
    g.save();g.scale(w,h);
    const gradient=g.createRadialGradient(.5,.5,.005,.5,.5,.493);
    gradient.addColorStop(0,'#000000e4');gradient.addColorStop(.31,'#000000bf');
    gradient.addColorStop(.63,'#00000069');gradient.addColorStop(1,'#00000000');
    g.fillStyle=gradient;g.fillRect(0,0,1,1);g.restore();
  });
  const plane=new T.PlaneGeometry(.246,.452);
  plane.rotateX(-PI*.5);
  for(const l of limbs){
    const contact=new T.Mesh(plane,new T.MeshBasicMaterial({
      map:shade,depthWrite:false,transparent:true,opacity:.76,polygonOffset:true,
      polygonOffsetFactor:-2,polygonOffsetUnits:-2
    }));
    contact.name='Footprint · local occlusion';root.add(contact);l.contact=contact;
    l.shoe.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  }
}

// Roll about the point of support, keeping the toe planted with the heel
// raised. With a custom ground sampler the footprint follows the tangent
// plane of the pebbles (local metres), not the horizontal plane of the root.
const heelPoint=new T.Vector3(),toePoint=new T.Vector3();
function contactPose(f,terrain,dt,k,shared){
  const {leg,side}=f;
  const x=k?mix(f.x,f.stairX,k):f.x,z=k?mix(f.z,f.stairZ,k):f.z;
  const yaw=k?mix(f.yaw,f.stairYaw,k):f.yaw;
  const pitch=k?mix(f.pitch,f.stairPitch,k):f.pitch;
  const lift=k?mix(f.lift,f.stairLift,k)-shared:f.lift;
  const {shoe,ankle,contact}=leg;
  const c=cos(yaw),s=sin(yaw);
  const at=terrain?.ground;
  const h=Number(side<0?terrain?.leftY:terrain?.rightY)||0;
  let y=h,grade=0,bank=0;
  if(k<1&&typeof at==='function'){
    const heel=Number(at(x+.073*s,z+.073*c))||0;
    const toe=Number(at(x-.164*s,z-.164*c))||0;
    const a=Number(at(x-.049*c,z+.049*s))||0;
    const b=Number(at(x+.049*c,z-.049*s))||0;
    grade=clamp(Math.atan2(toe-heel,.237),-.293,.293);
    bank=clamp(Math.atan2(b-a,.098),-.239,.239);
    y=Math.max(heel+.073*Math.tan(grade),.5*(a+b));
  }
  f.y=y=k?mix(y,f.stairY,k):clamp(y,-.275,.275);
  grade*=1-k;bank*=1-k;
  f.grade=damp(f.grade,grade,45,dt);f.bank=damp(f.bank,bank,45,dt);
  const p=pitch+f.grade;
  const forward=pitch<-.042;
  const reach=forward?-.19:.078,sole=forward?.065:.073;
  const correction=reach*(1-cos(pitch))+sole*sin(pitch);
  const clearance=Math.max(.073*cos(pitch)+.078*sin(pitch),.065*cos(pitch)-.19*sin(pitch));
  const vertical=.0006+lift+y+clearance+.0006*Math.abs(f.bank);
  ankle.set(x+s*correction,vertical,z+c*correction);
  shoe.rotation.set(p,yaw,f.bank,'YXZ');
  if(typeof at==='function'&&!k){
    heelPoint.set(0,-.073,.078).applyQuaternion(shoe.quaternion).add(ankle);
    toePoint.set(0,-.065,-.19).applyQuaternion(shoe.quaternion).add(ankle);
    const rear=(Number(at(heelPoint.x,heelPoint.z))||0)-heelPoint.y;
    const front=(Number(at(toePoint.x,toePoint.z))||0)-toePoint.y;
    ankle.y+=clamp(Math.max(rear,front)+lift+.0006,-.018,.034);
  }
  shoe.position.copy(ankle);
  const centre=-.052+.115*clamp(pitch/.44,-1,1);
  contact.position.set(x+s*centre,y+.005-centre*Math.tan(f.grade),z+c*centre);
  contact.rotation.set(f.grade,yaw,f.bank,'YXZ');
  contact.scale.z=.99-.39*Math.abs(pitch);
  contact.material.opacity=.798-.483*smooth(.018,.114,lift+clearance-.073);
}

function footprint(leg){
  const side=leg.side;
  return {leg,side,x:neutralX(side),z:neutralZ(side),yaw:toeOut(side),
    y:0,grade:0,bank:0,pitch:0,lift:0,air:0,load:.5,start:0};
}

function drift(f,c,s,dx,dz,dyaw){
  const x=f.x;
  f.x=x*c+f.z*s+dx;
  f.z=-x*s+f.z*c+dz;
  f.yaw=angle(f.yaw+dyaw);
}
function advance(p,x,z,a){
  p.x=x;p.z=z;p.yaw=a;
}

// The last flight to the water is a measured stair, not a tilted plane.
// u is continuous tread distance from the top edge. Keep alternate ankles
// over separate tread centres. Advance horizontally first, then lower the
// trailing heel once the shoe has cleared the next riser.
function stairFoot(f,stair,ground,dt,idle){
  const {u,rise,count,tread}=stair;
  const parity=f.side<0?1:0;
  const q=u+.092;
  const index=Math.floor((q-parity)/2)*2+parity;
  const cycle=q-index;
  let t=clamp((cycle-1.189)/.811);
  const x=f.side*.101;
  if(f.tread!==index){
    f.tread=index;f.progress=t;
  }
  if(idle>.058&&t>0&&t<1){
    const landing=t>.448?1:0;
    f.progress+=clamp(landing-f.progress,-dt*2.88,dt*2.88);
  }else{
    f.progress+=clamp(t-f.progress,-dt*4.68,dt*4.68);
  }
  t=f.progress;
  const a=smooth(0,.866,t),b=smooth(.278,1,t),bell=sin(PI*t);
  const swing=bell*bell;
  const z=(u-index-.5-2*a)*tread+.056;
  const sample=n=>{
    if(typeof ground==='function'){
      const h=ground(x,(u-n-.5)*tread);
      if(Number.isFinite(h))return h;
    }
    return rise*(clamp(u,0,count)-clamp(n+1,0,count));
  };
  const landing=-.157;
  const takeOff=-.321;
  const rock=landing*smooth(.285,0,cycle)+takeOff*smooth(.73,1.187,cycle);
  const pitch=cycle<1.189?rock:mix(takeOff,landing,b)-.195*swing;
  f.stairX=x+f.side*.019*swing;
  f.stairZ=z;f.stairYaw=-f.side*.076;f.stairPitch=pitch;
  f.stairY=mix(sample(index),sample(index+2),b);
  f.stairLift=(.042+.023*t)*swing;
  f.stairLoad=smooth(.017,.244,cycle)*smooth(1.198,.944,cycle);
  f.stairCycle=cycle;
}

// Approximate normal gait timing: about 60% stance, 40% swing, two
// short double-support phases. Steps shorten on gravel; lateral foot
// placement and toe clearance vary slightly from one step to the next.
export function footwork(root,limbs){
  soles(root,limbs);
  const feet=limbs.map(footprint),origin=new T.Vector3(),motion=new T.Vector3();
  const start={},landing={};
  let yaw=0,initial=true,age=0,id=0,leg=-1,next=1,idle=0;
  let t=0,duration=0,delay=0,settle=false,first=true;
  let direction=1,speed=0,driftX=0,support=0,weight=0;
  const gait={feet,travel:0,sway:0,turn:0,bob:0,ground:0,effort:0,tilt:0,step:0};
  function begin(i,velocity,correction){
    const a=feet[i],b=feet[1-i];
    next=1-i;leg=i;t=0;settle=correction;
    const d=Math.abs(velocity);
    id++;
    // A quicker first step leaves the original support near the hip.
    const period=Math.min((direction>0?.644:.516)/Math.max(.35,d),mix(.574,.406,smooth(.16,1.94,d)));
    const swing=mix(.746,.833,smooth(.51,1.93,d));
    const hold=period*(1-swing);
    duration=correction?.279:period*swing;
    if(!correction){
      const available=clamp((direction>0?.467:.346)-direction*b.z,.108,.9);
      duration=Math.max(.133,Math.min(duration,available/Math.max(.31,d)-hold*.76));
      if(first)duration=Math.min(.303,duration);
      first=false;
    }
    const jitter=.0058*sin(1.7*id);
    const lead=correction?neutralZ(a.side):-direction*(clamp(.45*period*d,.054,.299)+jitter);
    const spread=correction?neutralX(a.side):a.side*(.092+.015*smooth(1.67,.31,d)+jitter);
    a.start=a.pitch;
    advance(start,a.x,a.z,a.yaw);
    advance(landing,spread+driftX*duration,lead-velocity*duration,
      correction?toeOut(a.side):-a.side*(.103+jitter*3.4));
    landing.hold=correction?.052:hold;
    landing.pitch=correction?0:direction*(.055+.108*smooth(.27,1.63,d));
    landing.high=correction?.032:(.032+.043*smooth(.18,1.51,d)+jitter*.74);
    landing.dx=spread;landing.dz=lead;
    landing.velocity=velocity;landing.period=period;
    a.load=0;
  }
  function tick(dt,velocity,dx,dz,dyaw){
    const s=sin(dyaw),c=cos(dyaw);
    for(const f of feet)drift(f,c,s,dx,dz,dyaw);
    if(leg!==-1){
      drift(start,c,s,dx,dz,dyaw);drift(landing,c,s,dx,dz,dyaw);
    }
    const magnitude=Math.abs(velocity),walking=magnitude>.026;
    speed=damp(speed,magnitude,walking?16:9.5,dt);
    const reach=clamp(speed/1.49);
    if(walking){
      direction=Math.sign(velocity);
      idle=0;
    }else idle+=dt;
    delay=Math.max(0,delay-dt);
    if(leg<0&&walking&&direction*feet[next].z>(direction>0?.422:.307))delay=0;
    if(leg<0&&delay<=0){
      if(walking){
        const trailing=(feet[next].z-feet[1-next].z)*direction;
        if(trailing<-.092)next=1-next;
        begin(next,velocity,false);
      }else if(idle>.043){
        // Finish only the steps still required to stand at ease. Keep a
        // narrow natural stagger rather than recentering both shoes at once.
        const cost=f=>Math.hypot(f.x-neutralX(f.side),f.z-neutralZ(f.side))+.067*Math.abs(angle(f.yaw-toeOut(f.side)));
        const dl=cost(feet[0]),dr=cost(feet[1]);
        if(Math.max(dl,dr)>.051)begin(dl>dr?0:1,0,true);
        else first=true;
      }
    }
    const moving=leg;
    if(moving>=0){
      const a=feet[moving],b=feet[1-moving];
      const behind=direction*b.z;
      const urgent=walking?smooth(direction>0?.308:.194,direction>0?.467:.327,behind):0;
      const stop=(!walking||direction*landing.velocity<0)&&!settle;
      t=clamp(t+dt/duration*(1+urgent*1.41));
      const u=t*t*(3-2*t),bell=sin(t*PI),h=1-u;
      if(t<.89){
        const k=smooth(.882,.47,t);
        const lead=-direction*clamp(.447*landing.period*magnitude,.063,.291);
        const wantZ=stop?neutralZ(a.side):settle?landing.dz:mix(landing.dz,lead,.714);
        const wantX=stop?neutralX(a.side):landing.dx;
        const catchUp=stop?26:14;
        landing.z=damp(landing.z,wantZ-velocity*(1-t)*duration,catchUp*k,dt);
        landing.x=damp(landing.x,wantX+driftX*(1-t)*duration,catchUp*k,dt);
        if(stop)landing.pitch=damp(landing.pitch,0,22*k,dt);
      }
      a.x=start.x*h+landing.x*u+a.side*.016*bell*bell;
      a.z=start.z*h+landing.z*u;
      a.yaw=angle(start.yaw+angle(landing.yaw-start.yaw)*u);
      a.air=bell*bell;
      a.lift=landing.high*a.air*(1.15-.34*t);
      const dip=settle?.042:.19+.052*reach;
      a.pitch=mix(a.start,landing.pitch,smooth(.108,.852,t))-dip*bell*bell*(1-.63*t);
      if(t>=1){
        leg=-1;a.air=a.lift=0;delay=landing.hold;
        a.pitch=landing.pitch;gait.step++;
      }
    }
    for(let i=0;i<feet.length;i++){
      const a=feet[i];
      if(i===moving)continue;
      const heel=walking?direction>0?-.46*smooth(.106,.469,a.z):.282*smooth(-.087,-.343,a.z):0;
      a.pitch=damp(a.pitch,heel,heel<-.001?31:23,dt);
      a.lift=a.air=0;
    }
    const side=moving<0?0:-feet[moving].side;
    const transfer=side*(moving<0?0:smooth(0,.35,t)*smooth(1,.633,t));
    support=damp(support,transfer,24,dt);
    const ease=smooth(.086,.79,idle);
    const balanced=.34*sin(.718*age-.66)-.263+.131*sin(.317*age+1.068);
    weight=damp(weight,ease*balanced+(1-ease)*support,15,dt);
    for(const f of feet)f.load=clamp(.5+.5*weight*f.side);
    const spread=clamp((feet[0].z-feet[1].z)/.581,-1,1);
    const effort=smooth(.023,.87,speed);
    gait.effort=effort;
    gait.sway=.034*weight;
    gait.turn=damp(gait.turn,spread*(.041+.071*effort),22,dt);
    gait.travel=damp(gait.travel,spread*effort,13,dt);
    gait.bob=damp(gait.bob,(.018-.039*spread*spread)*effort,33,dt);
  }
  function update(dt,stride,terrain){
    age+=dt;
    const rotation=root.rotation.y;
    motion.subVectors(root.position,origin);
    const cy=cos(rotation),sy=sin(rotation),lateral=cy*motion.x-sy*motion.z,forward=-sy*motion.x-cy*motion.z;
    const dist=Math.hypot(lateral,forward);
    const useTravel=!initial&&dt>0&&dist>1e-6&&dist<.012+4.41*dt;
    const dyaw=initial?0:angle(yaw-rotation);
    const twist=Math.abs(dyaw)<.42?dyaw:0;
    const velocity=useTravel?forward/dt:stride;
    driftX=useTravel?lateral/dt:0;
    const pieces=Math.max(1,Math.ceil(dt*120)),h=dt/pieces;
    for(let i=0;i<pieces;i++)tick(h,velocity,-driftX*h,velocity*h,twist/pieces);
    yaw=rotation;origin.copy(root.position);initial=false;
    const [left,right]=feet;
    const stairs=terrain?.stairs;
    const k=stairs&&Number.isFinite(stairs.u)&&stairs.tread>.1&&stairs.count>0?
      smooth(-1.94,-.54,stairs.u)*smooth(stairs.count+1.93,stairs.count+.04,stairs.u):0;
    if(k){
      for(const f of feet)stairFoot(f,stairs,terrain?.ground,dt,idle);
    }else{
      left.tread=right.tread=null;
    }
    // When the promenade gait and the first stair have opposite phase,
    // the lower of the two shoes is always planted through the blend.
    const shared=k>0&&k<1?Math.min(mix(left.lift,left.stairLift,k),mix(right.lift,right.stairLift,k)):0;
    for(const f of feet)contactPose(f,terrain,dt,k,shared);
    gait.stairs=k;
    const loaded=k?mix(left.load,left.stairLoad/(left.stairLoad+right.stairLoad||1),k):left.load;
    gait.ground=left.y*loaded+right.y*(1-loaded);
    gait.tilt=(1-k)*clamp((right.y-left.y)*1.44,-.091,.091);
    if(k){
      const rock=cos(PI*(right.stairCycle-.047));
      gait.sway=mix(gait.sway,.025*sin(PI*right.stairCycle),k);
      gait.turn=mix(gait.turn,.065*rock,k);
      gait.travel=mix(gait.travel,.436*rock,k);
      gait.bob=mix(gait.bob,-.048-.014*rock*rock,k);
    }
    return gait;
  }
  return update;
}
