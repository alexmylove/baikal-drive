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
function contactPose(f,terrain,dt,k,shared,turnBlend){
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
  // The actual tread may meet the shoe across a blended landing. Prevent
  // the sole from disappearing into the step while ascending.
  if(typeof at==='function'&&k){
    const floor=Number(at(ankle.x,ankle.z))||0;
    ankle.y=Math.max(ankle.y,floor+.0736);
    // During a pivot blend, the toe or heel may cross a riser before its
    // ankle centre does. Apply clearance smoothly while swapping solvers.
    if(turnBlend){
      heelPoint.set(0,-.073,.078).applyQuaternion(shoe.quaternion).add(ankle);
      toePoint.set(0,-.065,-.19).applyQuaternion(shoe.quaternion).add(ankle);
      const clearance=Math.max(0,(Number(at(heelPoint.x,heelPoint.z))||0)-heelPoint.y,
        (Number(at(toePoint.x,toePoint.z))||0)-toePoint.y);
      ankle.y+=turnBlend*clearance;
    }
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
  const a=smooth(0,.866,t),b=rise<0?smooth(0,.67,t):smooth(.278,1,t),bell=sin(PI*t);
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
  f.stairLift=((rise<0?.069:.042)+.023*t)*swing;
  f.stairLoad=smooth(.017,.244,cycle)*smooth(1.198,.944,cycle);
  f.stairCycle=cycle;
}

// A shared clock switches from double support while walking to a short flight
// when running. The stance ankle stays in world space; swing targets, step
// length and cadence follow actual displacement, not just the input button.
export function footwork(root,limbs){
  soles(root,limbs);
  const feet=limbs.map(footprint),origin=new T.Vector3(),motion=new T.Vector3();
  const gait={feet,travel:0,sway:0,turn:0,bob:0,ground:0,effort:0,tilt:0,step:0,run:0};
  let initial=true,yaw=0,age=0,phase=.08,speed=0,energy=0,weight=0,idle=0;
  let settling=-1,stairBlend=0;
  for(const f of feet){f.take={};f.swing=false;f.q=0;f.stance=true}
  function liftOff(f){
    Object.assign(f.take,{x:f.x,z:f.z,yaw:f.yaw,pitch:f.pitch,lift:f.lift});
    f.swing=true;f.stance=false;
  }
  function tick(h,vx,vf,twist){
    const c=cos(twist),s=sin(twist),dx=-vx*h,dz=vf*h;
    for(const f of feet){
      drift(f,c,s,dx,dz,twist);
      if(f.swing)drift(f.take,c,s,dx,dz,twist);
    }
    const linear=Math.hypot(vx,vf),pivot=Math.abs(twist)/Math.max(.00001,h);
    const moving=linear>.035||pivot>.18;
    speed=damp(speed,linear,18,h);
    energy=damp(energy,moving?1:0,moving?12:7,h);
    gait.run=damp(gait.run,smooth(1.76,2.83,speed),12,h);
    if(moving){idle=0;settling=-1}else idle+=h;
    const run=gait.run, duty=mix(.606,.426,run);
    // Keep ~0.6-0.8 m between walk contacts; pivot steps are short and brisk.
    const hz=clamp(.65+.37*speed+.102*Math.min(4.5,pivot),.65,1.96);
    if(moving||idle<.11)phase=(phase+h*hz)%1;
    // Initiate a shorter pivot/recovery step before the next planted boot
    // would be dragged across the midline. Preserve alternating support.
    if(moving){
      for(let i=0;i<2;i++){
        const f=feet[i],q=(phase+i*.5)%1,nearEnd=q>.23&&q<duty;
        if(!f.swing&&nearEnd&&(f.side*f.x<.065||f.side*f.x>.226||f.z>.376||Math.abs(angle(f.yaw-toeOut(f.side)))>.30)){
          phase=(phase+Math.min(duty-q,h*hz*1.35))%1;break;
        }
      }
    }
    const spread=.108+.015*run,reachT=.5*duty/hz;
    for(let i=0;i<feet.length;i++){
      const f=feet[i],q=(phase+i*.5)%1,sd=f.side;let swing,progress,ease,high;
      const rest=!moving&&idle>=.11;
      if(rest){
        // Finish a turn, then recover the less comfortable foot first. Never
        // drag both boots into an idle pose while they are carrying weight.
        if(settling<0){
          const cost=a=>Math.hypot(a.x-neutralX(a.side),a.z-neutralZ(a.side))+Math.abs(angle(a.yaw-toeOut(a.side)))*.07+a.lift;
          const a=cost(feet[0]),b=cost(feet[1]);
          if(Math.max(a,b)>.028){settling=a>b?0:1;feet[settling].restU=0;liftOff(feet[settling])}
        }
        swing=settling===i;
        if(!swing){f.lift=damp(f.lift,0,20,h);f.air=0;f.swing=false;f.stance=true;f.pitch=damp(f.pitch,0,16,h);continue}
        f.restU=Math.min(1,f.restU+h/.23);progress=f.restU;high=.042;
      }else{
        swing=q>=duty;progress=clamp((q-duty)/(1-duty));high=mix(.085,.213,run);
      }
      if(swing){
        if(!f.swing)liftOff(f);
        const t=progress,u=t*t*(3-2*t),bell=sin(PI*t);
        // Predict the spot where this side's hip will carry the planted leg.
        const future=rest?0:(1-t)*(1-duty)/hz+reachT;
        const toZ=rest?neutralZ(sd):clamp(-vf*future,-.43,.34);
        const toX=rest?neutralX(sd):sd*clamp(spread+sd*vx*future,.064,.238);
        f.x=mix(f.take.x,toX,u)+sd*.019*bell*bell;
        f.z=mix(f.take.z,toZ,u);
        f.yaw=angle(f.take.yaw+angle(toeOut(sd)-f.take.yaw)*u);
        f.lift=mix(f.take.lift,0,u)+high*bell*bell;
        f.air=bell*bell;
        f.pitch=mix(f.take.pitch,rest?0:.115+.072*run,u)-(.29+.27*run)*bell*bell;
        if(rest&&t>=1){f.swing=false;f.stance=true;settling=-1;f.lift=0;f.air=0;}
      }else{
        if(f.swing){f.swing=false;gait.step++}
        f.stance=true;f.lift=0;f.air=0;
        f.pitch=mix(.115+.072*run,0,smooth(0,.23,q/duty))-(.27+.32*run)*smooth(.47,1,q/duty);
      }
      // A planted shoe may pivot at the ball but must not cross the body
      // or twist an entire half-turn while the pelvis is changing heading.
      f.x=sd*clamp(sd*f.x,.039,.266);
      f.z=clamp(f.z,-.423,.421);
      f.yaw=toeOut(sd)+clamp(angle(f.yaw-toeOut(sd)),-.42,.42);
      f.q=q;
    }
    const spreadZ=clamp((feet[0].z-feet[1].z)/.6,-1,1);
    const support=feet[0].stance===feet[1].stance?0:feet[0].stance?feet[0].side:feet[1].side;
    weight=damp(weight,energy*support,16,h);
    for(const f of feet)f.load=clamp(.5+.5*weight*f.side);
    gait.effort=energy;
    gait.sway=(.028-.011*run)*weight;
    gait.travel=damp(gait.travel,spreadZ*energy,24,h);
    gait.turn=damp(gait.turn,spreadZ*(.068+.050*run)*energy,22,h);
    // Compression at mid-stance, then extension into the run's flight phase.
    gait.bob=damp(gait.bob,energy*(run*(.012-.038*cos(4*PI*(phase-.22)))+(1-run)*(.014-.036*spreadZ*spreadZ)),31,h);
  }
  function update(dt,stride,terrain){
    age+=dt;
    const rotation=root.rotation.y;
    motion.subVectors(root.position,origin);
    const cy=cos(rotation),sy=sin(rotation),lateral=cy*motion.x-sy*motion.z,forward=-sy*motion.x-cy*motion.z;
    const d=Math.hypot(lateral,forward),jump=initial||dt<=0||terrain?.rebase||d>.06+4.5*dt;
    if(jump){
      phase=.08;settling=-1;speed=energy=gait.run=0;idle=.2;weight=0;
      // No plant from a previous view/position is valid on re-entry. This also
      // handles a first-person pivot about a stationary root without a position jump.
      gait.travel=gait.sway=gait.turn=gait.bob=gait.effort=0;
      for(const f of feet){f.x=neutralX(f.side);f.z=neutralZ(f.side);f.yaw=toeOut(f.side);f.lift=f.air=f.pitch=f.grade=f.bank=0;f.load=.5;f.tread=null;f.swing=false;f.stance=true}
    }else{
      const pieces=Math.max(1,Math.ceil(dt*100)),h=dt/pieces;
      // A seated root moves relative to its seat while the feet take
      // deliberate support steps, not an ordinary locomotion cycle.
      const resting=!!terrain?.seat;
      const twist=resting?0:angle(yaw-rotation)/pieces;
      for(let i=0;i<pieces;i++)tick(h,resting?0:lateral/dt,resting?0:forward/dt,twist);
    }
    const [left,right]=feet;
    const stairs=terrain?.stairs;
    const target=stairs&&Number.isFinite(stairs.u)&&stairs.tread>.1&&stairs.count>0?
      smooth(-1.94,-.54,stairs.u)*smooth(stairs.count+1.93,stairs.count+.04,stairs.u):0;
    // Walk.camera drops the dedicated stair frame when the body pivots away
    // from the flight. Match the new pose over a few steps, not one frame.
    // While it is absent, carry the previous stair supports in world space
    // so the feet do not rotate rigidly with the turning pelvis.
    stairBlend=jump?target:stairBlend+clamp(target-stairBlend,-dt/.24,dt/.24);
    const k=stairBlend;
    if(target){
      for(const f of feet)stairFoot(f,stairs,terrain?.ground,dt,idle);
    }else{
      left.tread=right.tread=null;
      if(k){
        const twist=angle(yaw-rotation),c=cos(twist),s=sin(twist),dy=root.position.y-origin.y;
        for(const f of feet){
          const x=f.stairX;
          // Recover a stance if the carried support would cross the body
          // centreline before the ordinary pivot step takes its load.
          f.stairX=f.side*clamp(f.side*(x*c+f.stairZ*s-lateral),.039,.266);
          f.stairZ=-x*s+f.stairZ*c+forward;
          f.stairY-=dy;f.stairYaw=angle(f.stairYaw+twist);
        }
      }
    }
    yaw=rotation;origin.copy(root.position);initial=false;
    // When the promenade gait and the first stair have opposite phase,
    // the lower of the two shoes is always planted through the blend.
    const shared=k>0&&k<1?Math.min(mix(left.lift,left.stairLift,k),mix(right.lift,right.stairLift,k)):0;
    const turnBlend=4*k*(1-k)*clamp(Math.abs(k-target)*8);
    for(const f of feet)contactPose(f,terrain,dt,k,shared,turnBlend);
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
