// The driver's upper body, hands and walking rig share the same dimensions,
// clothing and head. All front-facing features point along the local -Z axis.
import * as T from 'three';
import {TAU,PI,clamp,smooth,mix,group,canvasMap,Batch,mat} from './vehicle-mesh.js';
import {humanMaterials} from './vehicle-skin.js';
import {onFoot} from './vehicle-person-walk.js';
import {tailored,makeCoat,makeLimb,makeWaist,shoes,solveJoint,sash} from './vehicle-person-cloth.js';
import {face,neck} from './vehicle-person-face.js';

const V=T.Vector3,Q=T.Quaternion;
const zero=new V(),close=new V(),u=new V(),v=new V(),pole=new V();
const rest=new V(-.356,.582,-.151);
const Y=new V(0,1,0),Z=new V(0,0,1);
const blend=(k,dt)=>1-Math.exp(-k*Math.max(0,dt));
const tempQ=new Q();

function ember(parent,m){
  const g=group(parent,'Cigarette'),b=new Batch();
  const heat=mat(0xffffff,.84,0,{emissive:0xff5d19,emissiveIntensity:.42});
  b.cylinder(m.rubber,[.011,0,0],'x',.00392,.022,14,0xc1894f);
  b.ring(m.alloy,[.0212,0,0],'x',.00393,.00021,16,5,0xecc675);
  const paper=group(g,'Paper');paper.position.x=.022;
  b.finish(g,'Filter');
  b.cylinder(m.rubber,[.029,0,0],'x',.00395,.058,16,0xe0ddd1);
  b.cylinder(heat,[.058,0,0],'x',.00398,.00161,16,0x542a1c);
  b.lathe(m.rubber,[0,0,0],'x',14,[[.0589,.00378],[.062,.00361],[.063,0]],false,0x716c67);
  b.finish(paper,'Cigarette');
  const end=group(paper,'Hot tip');end.position.x=.063;
  const haze=canvasMap(64,64,ctx=>{
    const grad=ctx.createRadialGradient(32,32,1,32,32,31);
    grad.addColorStop(0,'#ffffffaa');grad.addColorStop(.51,'#ffffff47');grad.addColorStop(1,'#ffffff00');
    ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
  });
  const count=21,particles=new T.BufferGeometry();
  const xyz=new T.BufferAttribute(new Float32Array(count*3),3),opacity=new T.BufferAttribute(new Float32Array(count*4),4);
  particles.setAttribute('position',xyz);particles.setAttribute('color',opacity);
  const pm=new T.PointsMaterial({vertexColors:true,size:.039,map:haze,depthWrite:false,transparent:true});
  const cloud=new T.Points(particles,pm);cloud.name='Ember smoke';cloud.frustumCulled=false;parent.add(cloud);
  function paint(value,time,remaining=1){
    const show=value>.001;
    g.visible=cloud.visible=show;
    if(!show)return;
    const glow=smooth(.74,.97,value);
    paper.scale.x=clamp(remaining,.047,1);
    heat.emissiveIntensity=.419+glow*1.72+.122*Math.sin(time*7);
    heat.emissive.setHex(0xff4312);
    u.set(.022+.063*paper.scale.x,0,0).applyQuaternion(g.quaternion).add(g.position);
    const fade=smooth(0,.29,time);
    for(let i=0;i<count;i++){
      const t=((i+time*15)%count)/count;
      const x=u.x+.031*t*Math.sin(i*2.35+13*t)+.042*t*t;
      const z=u.z+.019*t*Math.sin(16*t+4.41*i)-.045*t;
      xyz.setXYZ(i,x,u.y+.214*t,z);
      opacity.setXYZW(i,.73,.789,.852,.167*fade*(1-t)*Math.sin(PI*t));
    }
    xyz.needsUpdate=opacity.needsUpdate=true;
  }
  g.visible=cloud.visible=false;
  return {g,paint,cloud,dispose(){pm.dispose();haze.dispose();particles.dispose();heat.dispose()}};
}

function human(parent,m,driving){
  const pelvis=makeWaist(parent,m,driving);
  const chest=group(parent,'Upper body');
  const top=makeCoat(chest,m,driving);
  const collar=neck(chest,m),head=face(chest,m);
  const gear=driving?ember(parent,m):null;
  if(!driving)top.scale.y=1.119;
  collar.position.set(0,driving?.451:.49,driving?.053:.003);
  head.g.position.set(0,driving?.489:.562,driving?.033:-.021);
  if(driving)sash(chest,m);
  const limbs=[-1,1].map(side=>({
    side,hip:new V(),knee:new V(),ankle:new V(),shoulder:new V(),elbow:new V(),wrist:new V(),
    arm:makeLimb(parent,m,true,side,driving),leg:makeLimb(parent,m,false,side,driving),
    shoe:shoes(parent,m,side,driving)
  }));
  function poseBase(){
    for(const l of limbs){
      l.hip.set(.086*l.side,0,0).applyQuaternion(pelvis.quaternion).add(pelvis.position);
      l.shoulder.set(l.side*(driving?.171:.179),driving?.417:.462,driving?.037:-.008)
        .applyQuaternion(chest.quaternion).add(chest.position);
    }
  }
  function lipPoint(result){
    return result.copy(head.mouth.position).applyQuaternion(head.g.quaternion).add(head.g.position)
      .applyQuaternion(chest.quaternion).add(chest.position);
  }
  return {pelvis,chest,top,collar,head,gear,limbs,poseBase,lipPoint};
}

export function createMotorist(parent,m){
  const root=group(parent,'Seated driver');
  const rig=human(root,m,true),{pelvis,chest,head,collar,limbs,gear}=rig;
  pelvis.position.copy(rest);chest.position.copy(rest);
  let lateral=0,long=0,yaw=0,age=0,brake=0,throttle=0,inside=false,sleeveDt=0;
  const shoulderGap=new V(),goal=new V(),armAxis=new V();
  const wristDirection=new V();
  // A spherical shoulder joint and a hinged elbow. The elbow is confined
  // to the intersection circle of the humerus and forearm, so dampening
  // movement never makes one bone vanish into the other.
  const upper=.282,lower=.237;
  const aim=new V(),poleDir=new V();
  function point(index,wrist,dt,init=false,cross=0,ray=null){
    const l=limbs[index],{side,shoulder,elbow}=l;
    l.wrist.copy(wrist);l.cross=cross;
    // The clavicle follows a long reach instead of extending the arm.
    const dest=limbs[index].socket??=new V();
    dest.copy(shoulder);dest.z+=.028;
    const dist=wrist.distanceTo(dest);
    const extension=smooth(.427,.561,dist);
    dest.lerp(wrist,.093*extension);
    const close=smooth(.302,.163,dist);
    dest.z+=.026*close;
    dest.y+=.022*close;
    dest.x+=side*.009*close;
    const incoming=Math.max(0,cross),low=Math.max(0,-cross);
    const away=smooth(.425,.215,dist);
    // Drop both elbows below the hands. The outer arm can rotate up and
    // out to lead an exchange while the other clears the horn pad.
    pole.set(side*(side<0?.149:.314),-1,-.101);
    pole.x+=side*(.118*away+.773*incoming);
    pole.z+=.372*away-.83*low+.247*incoming;
    if(ray){
      aim.copy(wrist).addScaledVector(ray,lower).sub(dest);
      pole.addScaledVector(aim,1.87);
    }
    if(!init&&l.solved){
      // A low-pass filter on the elbow's preferred direction allows the
      // shoulder to lag the fingers. Reproject onto the length constraint.
      poleDir.subVectors(elbow,dest).normalize();
      pole.normalize().lerp(poleDir,Math.exp(-dt*mix(14.86,23.41,smooth(.875,.633,wrist.y))));
    }
    solveJoint(dest,wrist,pole,upper,lower,goal);
    l.elbow.copy(goal);l.solved=true;
  }
  const ends=limbs.map(()=>({joint:new V(),bend:new V()}));
  const tangent=[new V(),new V()],between=new V();
  function fit(){
    // Accessory grips may refit in the same frame; spend the existing
    // pose time only once, while both wrist positions remain immediate.
    const dt=sleeveDt;sleeveDt=0;
    for(let i=0;i<2;i++)ends[i].joint.copy(limbs[i].elbow);
    // Keep the sleeve shells separated at the closest points of the
    // forearms. The wrists are hard contacts; all correction goes into
    // elbow flexion. Usually the capsules are already clear.
    for(let k=0;k<3;k++){
      const left=limbs[0],right=limbs[1];
      const d0=tangent[0].subVectors(ends[0].joint,left.wrist);
      const d1=tangent[1].subVectors(ends[1].joint,right.wrist);
      between.subVectors(left.wrist,right.wrist);
      const a=d0.lengthSq(),b=d0.dot(d1),c=d1.lengthSq(),d=d0.dot(between),e=d1.dot(between);
      const den=Math.max(.0000001,a*c-b*b);
      let u=clamp((b*e-c*d)/den);
      const v=clamp((u*b+e)/Math.max(.0001,c));
      u=clamp((b*v-d)/Math.max(.0001,a));
      between.addScaledVector(d0,u).addScaledVector(d1,-v);
      const distance=between.length();
      const push=.096+.018*(u+v)-distance;
      if(push<=0||distance<.00001)break;
      between.multiplyScalar(1/distance);
      const gain=Math.min(.078,push/Math.max(.072,u*u+v*v));
      ends[0].joint.addScaledVector(between,gain*u);
      ends[1].joint.addScaledVector(between,-gain*v);
    }
    for(let i=0;i<2;i++){
      const l=limbs[i],{joint,bend}=ends[i];
      shoulderGap.subVectors(l.socket,joint).normalize().multiplyScalar(.043);
      bend.copy(l.socket).add(shoulderGap);
      bend.x-=l.side*.016;
      l.arm.pose(bend,joint,l.wrist,dt);
      l.solvedElbow=joint;
    }
  }
  function posture(c,dt,cockpit,recoil,side){
    sleeveDt=dt;
    const q=blend(9.6,dt);
    inside=cockpit;age+=dt;
    lateral=mix(lateral,clamp((c.lateralAccel||0)*.112,-1,1),q);
    long=mix(long,clamp((c.accel||0)*.132,-1,1),q);
    yaw=mix(yaw,clamp((c.steer||0)*2.5+(c.yawRate||0)*.208,-1,1),blend(5.58,dt));
    brake=mix(brake,clamp(c.brake||0),blend(18,dt));
    throttle=mix(throttle,clamp(c.throttle||0),blend(12,dt));
    const breath=Math.sin(age*1.815)+.183*Math.cos(age*3.667);
    chest.rotation.set(.099+.042*long+.0046*breath-.129*recoil,-.093*yaw,
       .038*lateral+.042*recoil*side,'ZXY');
    chest.position.set(rest.x,rest.y+.0017*breath-.034*clamp(recoil),rest.z+.015+(inside?.028:0));
    chest.scale.z=inside?.754:1;
    head.g.visible=!cockpit;
    collar.visible=!cockpit;
    head.g.rotation.set(-.139-.086*recoil-.019*long+.012*Math.sin(age*.839),
      -.256*yaw+.018*Math.cos(age*1.267),.021*lateral,'YXZ');
    rig.poseBase();
    for(const l of limbs){
      const {hip,knee,ankle,shoe,leg}=l;
      const right=l.side===1;
      const b=smooth(.001,.237,brake);
      ankle.set(right?-.212-.113*b:-.51,right?.377+.008*b:.381,right?-.684-.026*brake:-.673);
      shoe.position.copy(ankle);
      shoe.rotation.set(right?.561-.217*throttle-.37*brake:.496,right?-.104+.261*b:.097,0,'YXZ');
      // The soles pivot against the floor mat. Adjust the reach of the leg
      // before applying brake pitch so the right toe crosses to the brake.
      knee.set(right?-.244-.014*b:-.491,.594+.005*b-.009*throttle,-.541+.011*b);
      leg.pose(hip,knee,ankle);
    }
  }
  function smoking(amount,remaining){
    if(inside||!root.visible)amount=0;
    if(amount>.001){
      rig.lipPoint(gear.g.position);
      gear.g.quaternion.setFromUnitVectors(armAxis.set(1,0,0),wristDirection.set(.338,-.159,-1).normalize())
        .premultiply(head.g.quaternion).premultiply(chest.quaternion);
    }
    gear.paint(amount,age,remaining);
  }
  function dispose(){
    for(let l of limbs){l.arm.mesh.skeleton.dispose();l.leg.mesh.skeleton.dispose()}
    gear.dispose();
  }
  return {root,limbs,head,posture,point,fit,smoking,dispose};
}

// Relaxed right hand, local wrist at zero, thumb forward. There is a 7.9 mm
// gap at the base of the index and middle fingers for the cigarette filter.
export function createWalker(){
  const root=group(null,'Driver · on foot');
  const m={...humanMaterials(),...tailored()};
  return onFoot(root,m,human(root,m,false));
}
