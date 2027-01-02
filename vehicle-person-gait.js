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
    // A pivot on physical steps can fade the dedicated stair frame to
    // zero, but the higher tread still exists. Unlike a continuous slope,
    // it may require more than 34 mm of upward heel/toe clearance.
    const correction=Math.max(rear,front)+lift+.0006;
    ankle.y+=terrain?.steppedGround?Math.max(-.018,correction):clamp(correction,-.018,.034);
  }
  // The actual tread may meet the shoe across a blended landing. Prevent
  // the sole from disappearing into the step while ascending.
  if(typeof at==='function'&&k){
    const floor=Number(at(ankle.x,ankle.z))||0;
    ankle.y=Math.max(ankle.y,floor+.0736);
    // A sole is longer than its ankle radius. On the real .174 m
    // castle treads the toe frequently reaches the higher slab first.
    // Project both ends onto the actual collider in every stair phase,
    // not just a blend between the two solvers.
    heelPoint.set(0,-.073,.078).applyQuaternion(shoe.quaternion).add(ankle);
    toePoint.set(0,-.065,-.19).applyQuaternion(shoe.quaternion).add(ankle);
    const clearance=Math.max(0,(Number(at(heelPoint.x,heelPoint.z))||0)-heelPoint.y,
      (Number(at(toePoint.x,toePoint.z))||0)-toePoint.y);
    ankle.y+=clearance+.0006;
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
  const previous=f.stairU;f.stairU=u;
  const rate=previous===undefined||dt<=0?0:(u-previous)/dt;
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
    // At sprint pace the physical tread clock advances faster than the
    // old walking swing cap. Follow that clock before the next footfall
    // rather than letting it snap to a new tread at the index boundary.
    const follow=rate>4.5?Math.min(8.7,rate/.811*1.08):4.68;
    f.progress+=clamp(t-f.progress,-dt*follow,dt*follow);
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
  let stairBlend=0;
  for(const f of feet){f.take={};f.goal={};f.swing=false;f.q=0;f.stance=true;f.armed=true;f.stanceAge=0;f.swingU=0}
  function liftOff(f,duration,rest){
    Object.assign(f.take,{x:f.x,z:f.z,yaw:f.yaw,pitch:f.pitch,lift:f.lift});
    f.goal.x=f.x;f.goal.z=f.z;f.goal.yaw=f.yaw;
    // The correction of a newly landed, overextended front foot can
    // leave the trailing leg behind when the trunk changes direction.
    f.walking=gait.run<.5;
    f.urgentTransfer=false;f.catchStep=false;f.sideRoom=0;
    f.take.dx=f.dx;f.take.dz=f.dz;f.reach=0;
    f.swing=true;f.stance=false;f.swingU=0;f.duration=duration;f.recover=rest;f.armed=false;
  }
  function tick(h,vx,vf,twist,plain){
    const c=cos(twist),s=sin(twist),dx=-vx*h,dz=vf*h;
    for(const f of feet){
      drift(f,c,s,dx,dz,twist);
      // Carry the lateral adjustment as a vector in the same rotating
      // frame. Translation is already in drift(), so the sum stays planted.
      const offset=f.swing?f.take:f,px=offset.dx;
      offset.dx=px*c+offset.dz*s;offset.dz=-px*s+offset.dz*c;
      if(f.swing){drift(f.take,c,s,dx,dz,twist);drift(f.goal,c,s,dx,dz,twist)}
      else f.stanceAge+=h;
    }
    const linear=Math.hypot(vx,vf),pivot=Math.abs(twist)/Math.max(.00001,h);
    const moving=linear>.035||pivot>.18;
    speed=damp(speed,linear,18,h);
    energy=damp(energy,moving?1:0,moving?12:7,h);
    gait.run=damp(gait.run,smooth(1.76,2.83,speed),12,h);
    if(moving)idle=0;else idle+=h;
    const run=gait.run,duty=mix(.606,.426,run);
    const hz=clamp(.77+.39*speed+.16*Math.min(4.7,pivot),.77,2.15);
    if(moving||idle<.11)phase=(phase+h*hz)%1;
    const rest=!moving&&idle>=.11,spread=.111+.015*run,reachT=.5*duty/hz;
    const urgency=f=>Math.max(f.side*f.x<.07?( .07-f.side*f.x)*8:0,
      (f.side*f.x-.23)*6,(Math.abs(f.z)-.275)*4,(Math.abs(angle(f.yaw-toeOut(f.side)))-.33)*3);
    for(let i=0;i<feet.length;i++){
      const f=feet[i],q=(phase+i*.5)%1;f.q=q;
      if(q<duty&&f.stanceAge>.11)f.armed=true;
    }
    // The cadence is only a request to start a step. The actual swing's
    // progress is independent of duty changes, braking and sudden pivots.
    // A step already in flight always reaches its landing before it can
    // carry weight. Lift a threatened support early instead of clamping
    // and dragging a planted shoe sideways with the pelvis.
    if(rest){
      if(!feet.some(f=>f.swing)){
        const cost=f=>Math.hypot(f.x-neutralX(f.side),f.z-neutralZ(f.side))+Math.abs(angle(f.yaw-toeOut(f.side)))*.07+f.lift;
        const f=cost(feet[0])>cost(feet[1])?feet[0]:feet[1];
        if(cost(f)>.028)liftOff(f,.23,true)
      }
    }else{
      const candidates=feet.filter(f=>!f.swing&&((f.armed&&f.q>=duty)||urgency(f)>0));
      candidates.sort((a,b)=>urgency(b)-urgency(a));
      for(const f of candidates){
        const other=feet[1-feet.indexOf(f)];
        // Walking has double support; running may have a brief flight, but
        // never force a half-finished swing into a stance to recover.
        const threatened=urgency(f)>0;
        if(other.swing&&other.swingU<(run>.5?.52:.995))continue;
        if(f.stanceAge<.08&&!threatened)continue;
        const duration=clamp((1-duty)/hz,threatened?.16:.20,.40);
        liftOff(f,threatened||pivot>1.3?Math.min(.18,duration):duration,false);
        break
      }
    }
    for(const f of feet){
      const sd=f.side,q=f.q;
      if(!f.swing){
        f.lift=0;f.air=0;f.stance=true;
        const pitch=rest?0:mix(.115+.072*run,0,smooth(0,.23,q/duty))-(.27+.32*run)*smooth(.47,1,q/duty);
        f.pitch=damp(f.pitch,pitch,22,h);
        continue
      }
      // Predict where the planted foot will be in the trunk frame at
      // touchdown. Only shorten a repeat step that would strand it across
      // the midline. Advance the same swing continuously, never snap it.
      // Decide at lift-off. An established step keeps its timing even
      // when the next bend begins while the boot is already in flight.
      const repeat=f.swingU===0&&f.walking&&!f.recover&&f.take.z<-.275&&f.stanceAge<.08;
      if((repeat||f.urgentTransfer)&&plain&&pivot>1.3&&vf>.08&&run<.5){
        const rear=feet[f===feet[0]?1:0];
        if(rear.stance&&rear.side*twist<0&&rear.z>0){
          const omega=twist/h,a=omega*((1-f.swingU)*f.duration);
          const x=rear.x+rear.dx,z=rear.z+rear.dz;
          const endX=x*cos(a)+z*sin(a)+(vf*(1-cos(a))-vx*sin(a))/omega;
          if(repeat)f.urgentTransfer=rear.side*endX<-.018;
          if(f.urgentTransfer&&rear.side*endX<0){
            const margin=rear.side*x;
            const ratio=clamp((margin-.018)/Math.max(.001,margin-rear.side*endX));
            f.duration=Math.min(f.duration,Math.max(.07,f.duration*ratio));
          }
        }
      }
      // In a sudden walking pivot, the supporting leg can sweep under
      // either hip before the other heel lands. Take a shorter catch step
      // on that side instead of dragging the planted foot with the torso.
      if(plain&&f.walking&&!f.recover&&run<.5&&pivot>1.8&&vf>.08){
        const support=feet[f===feet[0]?1:0],omega=twist/h;
        if(support.stance){
          const x=support.x+support.dx,z=support.z+support.dz;
          const margin=support.side*x,remaining=(1-f.swingU)*f.duration;
          const arc=omega*remaining;
          const next=support.side*(x*cos(arc)+z*sin(arc)+(vf*(1-cos(arc))-vx*sin(arc))/omega);
          if(next<0&&margin>next){
            const shorter=f.duration*clamp((margin-.025)/(margin-next));
            const adjusted=Math.max(.09,shorter);
            if(adjusted<f.duration){f.duration=adjusted;f.catchStep=true;}
          }
        }
      }
      const t=f.swingU=Math.min(1,f.swingU+h/f.duration),u=t*t*(3-2*t),bell=sin(PI*t);
      const settle=rest||f.recover,future=settle?0:(1-t)*f.duration+reachT;
      const toX=settle?neutralX(sd):sd*clamp(spread+sd*vx*future,.074,.228);
      const toZ=settle?neutralZ(sd):clamp(-vf*future,-.67,.46);
      // Retarget the unplanted landing point smoothly in world space; the
      // final landing stays inside the reachable side of its own hip.
      const aim=1-Math.exp(-(settle?24:17)*h);
      f.goal.x=mix(f.goal.x,toX,aim);
      // A catch step settles nearby; don't cover a full stride in half the time.
      const landZ=f.catchStep?clamp(toZ,f.take.z-.19,f.take.z+.19):toZ;
      f.goal.z=mix(f.goal.z,landZ,aim);
      f.goal.yaw=angle(f.goal.yaw+angle(toeOut(sd)-f.goal.yaw)*aim);
      const airborneX=mix(f.take.x,sd*clamp(sd*f.goal.x,.068,.235),u)+sd*.019*bell*bell;
      // Once raised, guide that boot back around its own thigh. This
      // changes the flying leg, never the planted contact in world space.
      const correction=sd*Math.max(0,.045-sd*airborneX)*smooth(0,.23,t);
      f.x=airborneX+correction;
      f.z=mix(f.take.z,clamp(f.goal.z,-.40,.38),u);
      f.yaw=angle(f.take.yaw+angle(f.goal.yaw-f.take.yaw)*u);
      // Lead a tight walking turn during the swing only. Integrate the
      // planar twist over the next 180 ms of support and aim for 6 cm
      // clearance. Limit widening to 85 mm and normal lateral speed to 0.8 m/s.
      // Inside feet can land at the minimum width just before the turn
      // unwinds. Leave room for the pelvis to pass a planted heel on the
      // next bend. Keep this allowance out of the cadence and IK solvers.
      const inside=plain&&!settle&&t>.25&&sd*twist>2.1*h&&vf>1.2;
      if(inside&&!f.walking&&run>.8){
        const room=.126-clamp(sd*f.goal.x,.068,.235);
        f.reach+=clamp(room-f.reach,0,.8*h);
      }else if(f.walking&&run<.5&&!settle&&plain&&pivot>1.8&&vf>.08&&t>.25){
        const omega=twist/h,arc=clamp(omega*.18,-1,1),cs=cos(arc),sn=sin(arc);
        const sweep=clamp(f.goal.z,-.4,.38)*sn+(vf*(1-cs)-vx*sn)/omega;
        const returning=inside&&f.duration<=.2&&sd*f.take.x>.25;
        const want=clamp((.06-sd*sweep)/cs,returning?.139:.068,.179);
        const extra=clamp(want-clamp(sd*f.goal.x,.068,.235),0,.085);
        // A straight stride can enter a braking pivot just as the heel
        // descends. Cancel the inward sweep of that long leading step
        // before touchdown. Neither the planted anchor nor cadence moves.
        const sweepBack=f.duration>.2&&t>.65&&speed-vf>.15&&sd*omega>0&&f.z<-.18
          ?Math.min(1.1,-sd*omega*f.z):0;
        f.reach+=clamp(extra-f.reach,-h*.8,h*(.8+sweepBack));
      }
      f.dx=mix(f.take.dx,sd*f.reach,u);
      f.dz=f.take.dz*(1-u);
      // A catch step shortens the forward swing. Its toe must still pass
      // *outside* the support shoe, including the longer toe at an angle.
      // Only carry this correction in the airborne foot’s local offset.
      const support=feet[f===feet[0]?1:0];
      if(plain&&!settle&&f.walking&&run<.5&&support.stance){
        const dx=f.x+f.dx-support.x-support.dx,dz=f.z+f.dz-support.z-support.dz;
        // An outer returning swing can approach the planted toe diagonally
        // even without a cadence catch step. Test the separation in the
        // support shoe's yaw frame, not just between the ankle centres.
        const c=cos(support.yaw),s=sin(support.yaw);
        const angledReturn=pivot>1.8&&sd*twist<0&&vf>.08&&f.duration<=.2&&t>.35&&f.take.z>.065&&
          Math.abs(support.yaw)>.23&&sd*(dx*c-dz*s)<.215&&Math.abs(dx*s+dz*c)<.31;
        if(f.catchStep||support.catchStep||angledReturn){
          const overlap=1-smooth(.16,.36,Math.abs(dz));
          const gap=sd*dx;
          const need=overlap*clamp(.256-gap,0,.115);
          f.sideRoom+=clamp(need-f.sideRoom,-.30*h,1.05*h);
        }
      }
      f.dx+=sd*f.sideRoom*u;
      f.lift=mix(f.take.lift,0,u)+(settle?.042:mix(.085,.213,run))*bell*bell;
      f.air=bell*bell;
      f.pitch=mix(f.take.pitch,settle?0:.115+.072*run,u)-(.29+.27*run)*bell*bell;
      if(t>=1){
        f.swing=false;f.stance=true;f.stanceAge=0;f.lift=0;f.air=0;gait.step++;
      }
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
    // The nominal stride drives cadence and reach checks. Feeding the
    // extra landing width into those checks could lift the same foot twice.
    if(!initial)for(const f of feet){f.x=f.planX;f.z=f.planZ}
    const rotation=root.rotation.y;
    motion.subVectors(root.position,origin);
    const cy=cos(rotation),sy=sin(rotation),lateral=cy*motion.x-sy*motion.z,forward=-sy*motion.x-cy*motion.z;
    const d=Math.hypot(lateral,forward),jump=initial||dt<=0||terrain?.rebase||d>.06+4.5*dt;
    if(jump){
      phase=.08;speed=energy=gait.run=0;idle=.2;weight=0;
      for(const f of feet)f.dx=f.dz=f.reach=0;
      // No plant from a previous view/position is valid on re-entry. This also
      // handles a first-person pivot about a stationary root without a position jump.
      gait.travel=gait.sway=gait.turn=gait.bob=gait.effort=0;
      for(const f of feet){f.x=neutralX(f.side);f.z=neutralZ(f.side);f.yaw=toeOut(f.side);f.lift=f.air=f.pitch=f.grade=f.bank=0;f.load=.5;f.tread=null;f.swing=false;f.stance=true;f.armed=true;f.stanceAge=0;f.swingU=0;f.recover=false}
    }else{
      const pieces=Math.max(1,Math.ceil(dt*100)),h=dt/pieces;
      // A seated root moves relative to its seat while the feet take
      // deliberate support steps, not an ordinary locomotion cycle.
      const resting=!!terrain?.seat;
      const plain=!resting&&!terrain?.swim&&!terrain?.stairs&&!terrain?.steppedGround&&!stairBlend;
      const deltaYaw=angle(rotation-yaw),twist=resting?0:-deltaYaw/pieces;
      // Each equal world displacement belongs to the intermediate root
      // frame, not the final frame. This preserves a planted contact even
      // when a moving body turns more than one gait substep in a frame.
      for(let i=0;i<pieces;i++){
        const a=rotation-deltaYaw*(pieces-1-i)/pieces,c=cos(a),s=sin(a);
        const vx=(c*motion.x-s*motion.z)/dt,vf=(-s*motion.x-c*motion.z)/dt;
        tick(h,resting?0:vx,resting?0:vf,twist,plain);
      }
    }
    for(const f of feet){
      f.planX=f.x;f.planZ=f.z;f.x+=f.dx;f.z+=f.dz;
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
      left.tread=right.tread=null;left.stairU=right.stairU=undefined;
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
