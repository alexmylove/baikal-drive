// The steering shaft is expressed in the common Jetta-Web/Standard body frame.
// The hands follow the wheel at the actual contact patch, including its 8 mm
// eccentricity. During a large lock they let go and re-grip in alternation.
import * as T from 'three';
import {group,PI,clamp,smooth,mix} from './vehicle-mesh.js';
import {humanMaterials} from './vehicle-skin.js';
import {palm,wrist,fingersAt} from './vehicle-person-palm.js';

import {tailored} from './vehicle-person-cloth.js';
import {createMotorist} from './vehicle-person.js';

const V=T.Vector3;
const centre=new V(-.3577,.8296,-.4335),normal=new V(0,.46174861,.88701083);
const radius=.172,offset=.0081;
// Wheel azimuth is measured from twelve o'clock, positive to the left.
// Each grip keeps an absolute azimuth while it is closed. An exchange is
// a transfer of load, not a periodic wrap of two independent wrist angles.
function handle(side,column,shape){
  const mount=group(column,side<0?'Left hand':'Right hand');
  const hand=shape.clone();
  hand.scale.x=side;mount.add(hand);
  const home=side<0?1.147:-1.182;
  return {mount,hand,home,side,angle:home,release:null,lift:0,open:0,exchange:0,
    low:side<0?-1.693:-2.32,high:side<0?2.32:1.693,
    wrist:new V(),target:new V(),external:false};
}

function release(hand,other,direction,velocity,home=false,unwind=false,high=false){
  const over=home|| (unwind?high:direction*hand.side<0);
  const extent=over?1.556:2.201;
  const travel=extent-direction*other.angle;
  const duration=unwind?(over?.23:.246):home?.195+.093*Math.abs(hand.home-hand.angle):
    clamp(travel/Math.max(4.385,Math.abs(velocity)),over?.232:.238,over?.461:.427);
  hand.release={start:hand.angle,from:hand.angle,goal:hand.home,duration,age:0,over,home,direction,t:0,unwind,
    crossing:over&&!unwind&&!home&&Math.abs(velocity)*duration+direction*other.angle>1.044};
}

function advance(hands,state,turn,dt){
  const delta=turn-state.turn;
  state.turn=turn;
  if(dt<=0)return;
  state.rate=mix(state.rate,delta/dt,1-Math.exp(-41*dt));
  const speed=Math.max(Math.abs(state.rate),Math.abs(delta/dt));
  state.quiet=Math.abs(delta/dt)>.157?0:state.quiet+dt;
  const direction=Math.sign(delta);
  let busy=hands.some(p=>p.exchange>.008);
  for(let i=0;i<2;i++){
    const p=hands[i],r=hands[1-i].release;
    if(p.release)continue;
    // Guard against a discontinued signal, e.g. a loaded wheel angle.
    // 11.4 rad/s is just above the physical 650°/s return.
    let step=clamp(delta,-11.4*dt,11.4*dt)*(1-p.exchange);
    if(r?.crossing&&r.t>.598&&p.side*step<0){
      // A reversal just before touchdown: support at the edge until the
      // incoming palm has landed. Peeling away now would cross wrists.
      step*=smooth(1.411,1.663,p.side*p.angle);
    }
    if(r?.unwind&&r.over&&p.side*step<0){
      step*=smooth(.1,.356,r.t);
    }
    if(r?.unwind&&!r.over&&p.side*step>0){
      const crossLimit=.107+smooth(.284,.643,r.t)*.581;
      step*=smooth(crossLimit,crossLimit-.193,p.side*p.angle);
    }
    p.angle=clamp(p.angle+step,p.low,p.high);
    p.lift=p.open=0;
  }
  for(let i=0;i<2;i++){
    const p=hands[i],r=p.release;
    if(!r)continue;
    r.age+=dt;
    const t=clamp(r.age/r.duration),other=hands[1-i];
    const s=-p.side;
    const motion=clamp(state.rate*(1-t)*r.duration,-state.limit-turn,state.limit-turn);
    const forecast=clamp(other.angle+motion,other.low,other.high)*s;
    const pred=s*other.angle;
    if(t<.612)r.crossing=!r.unwind&&!r.home&&r.over&&forecast>(r.crossing?1.384:1.552);
    if(r.crossing)state.top=i;
    const landing=r.crossing?-.053:Math.max(Math.abs(p.home),forecast+1.031);
    const endpoint=s*clamp(landing,-.452,2.302);
    if(r.over)r.goal=endpoint;else r.goal+=clamp(endpoint-r.goal,-3.04*dt,3.04*dt);
    const easing=t*t*(3-2*t);
    const goal=mix(r.from,r.goal,easing);
    const maxRate=r.over?12.867:21.33;
    p.angle+=clamp(goal-p.angle,-maxRate*dt,maxRate*dt);
    const gap=s*(p.angle-other.angle);
    const endGap=landing-forecast;
    const unsafe=gap<.704&&gap>-1.328;
    if((t>.662&&(endGap<.723&&endGap>-1.332)||t>.849&&(unsafe||Math.abs(p.angle-r.goal)>.298))){
      r.age=Math.max(.662*r.duration,r.age-1.727*dt);
      r.crossing=(r.over||r.home)&&pred>1.46;
      r.from=p.angle;
    }
    const a=r.t=clamp(r.age/r.duration);
    const depth=r.home?clamp(.19+Math.abs(r.start-r.goal)*.46,.27,1):1;
    p.lift=depth*smooth(.031,.455,a)*smooth(.969,.545,a);
    p.open=smooth(0,.127,a)*smooth(1,.873,a)*(1-.342*smooth(.68,.982,p.lift));
    if(a>=1){
      p.release=null;p.lift=p.open=0;state.last=i;
    }else busy=true;
  }
  if(busy)return;
  const crossed=hands[0].angle<hands[1].angle;
  if(crossed){
    // Once crossed, switching the upper forearm in mid-air is impossible.
    // On a reversal unwind the upper grip first; otherwise roll the lower
    // arm out beneath the hub before making the next reach.
    const high=hands[state.top].side*direction>0;
    const i=high?state.top:1-state.top;
    release(hands[i],hands[1-i],direction||1,speed,false,true,high);
    return;
  }
  if(Math.abs(delta/dt)>.258){
    for(let j=1;j<=2;j++){
      const i=(state.last+j)%2,p=hands[i],other=hands[1-i];
      const over=direction*p.side<0;
      const trigger=over?mix(1.361,1.875,smooth(.925,1.83,Math.abs(p.angle-other.angle))):1.349;
      if(p.angle*direction>=trigger){
        release(p,other,direction,speed);
        state.top=over?i:1-i;
        return;
      }
    }
  }
  if(state.quiet>.133){
    const i=Math.abs(hands[0].angle-hands[0].home)>Math.abs(hands[1].angle-hands[1].home)?0:1;
    const p=hands[i];
    if(Math.abs(p.angle-p.home)>(Math.abs(turn)<.147?.053:.509))
      release(p,hands[1-i],Math.sign(p.angle-p.home),0,true);
  }
}

export function createDriverHands(body){
  const driver=group(body,'Driver'),column=group(driver,'Steering column · hands');
  column.position.copy(centre);column.rotation.x=-Math.atan2(normal.y,normal.z);
  const state={turn:0,limit:8.48,rate:0,top:0,enabled:false,seated:true,cockpit:false,quiet:0,last:0};
  const m={...humanMaterials(),...tailored()};
  const shape=palm(m),human=createMotorist(driver,m);
  const hands=[-1,1].map(side=>handle(side,column,shape));
  let jolt=0,impactSide=0,dt=1/60;
  const point=new V(),ray=new V(),carry=new V();
  const worldToColumn=column.quaternion.clone().invert();
  function grip(p,i,immediate=false){
    const {mount,hand,side,exchange}=p,turn=state.turn;
    const motion=smooth(0,.847,exchange);
    const lift=Math.max(p.lift,smooth(.002,.312,exchange));
    const open=Math.max(p.open,smooth(.002,.183,exchange));
    const r=p.release;
    const theta=mix(p.angle,p.home,motion);
    const angle=theta+side*PI*.5;
    const top=r?.over||motion>.001;
    const reach=top?lift:0,under=lift-reach;
    const near=smooth(.846,.137,Math.abs(hands[0].angle-hands[1].angle));
    const rad=radius+(.047+.016*near)*reach;
    let x=-Math.sin(theta)*rad,y=Math.cos(theta)*rad;
    if(r&&!top){
      const arc=r.goal-r.start;
      const along=smooth(.192,.808,r.t);
      const dip=Math.min(.073,Math.abs(arc)*.027);
      x=-mix(Math.sin(r.start),Math.sin(r.goal),along)*radius;
      y=mix(Math.cos(r.start),Math.cos(r.goal),along)*radius-dip*Math.sin(PI*along);
    }
    mount.position.set(-Math.sin(turn)*offset+side*.021*motion+x+Math.sin(theta)*radius,
      Math.cos(turn)*offset-.191*motion+y-Math.cos(theta)*radius,
      .001+.111*motion+(.091+.014*near)*reach+.14*under);
    mount.rotation.z=angle;
    hand.position.set(side*radius,0,0);
    const phase=theta*side;
    const cross=smooth(.81,-.512,hands[0].angle-hands[1].angle);
    const twist=smooth(-1.32,.743,phase),bottom=smooth(-1.64,-2.337,phase);
    const deviation=.314-.359*bottom-.901*smooth(-.305,1.543,phase)+.327*smooth(-1.807,-.786,phase);
    const roll=.231-.341*bottom+side*.022+.925*twist+.191*smooth(.333,1.81,phase)-(state.top===i?.441:0)*cross;
    hand.rotation.set(-.073*under,-side*(roll+.043*reach-.129*under),0,'YXZ');
    const rel=(side<0?PI:0)+angle-turn;
    const clearance=smooth(.487,.186,Math.min(
      Math.abs(Math.sin(rel)),Math.sqrt(Math.max(0,2+2*Math.sin(rel)))));
    fingersAt(hand,open,clearance,deviation);
    point.copy(wrist);point.x*=side;point.y-=deviation*.03455;point.z-=deviation*.0218;
    ray.set(point.x-.031*side,point.y,point.z-.012).normalize().applyQuaternion(hand.quaternion)
      .applyQuaternion(mount.quaternion).applyQuaternion(column.quaternion);
    point.applyQuaternion(hand.quaternion).add(hand.position).applyQuaternion(mount.quaternion).add(mount.position);
    point.applyQuaternion(column.quaternion).add(column.position);
    // Limit a free hand's speed in 3D. A steering reversal can bring
    // the landing point back through an ongoing move. While the hand
    // is in flight, shorten the step toward that new point. The rim
    // remains the exact anchor at both ends of a stroke.
    if(r&&dt>0&&exchange<=.001&&!immediate){
      carry.subVectors(p.wrist,point);
      const distance=carry.length(),budget=dt*3.153;
      if(distance>budget){
        const travel=smooth(.038,.238,lift);
        carry.multiplyScalar(Math.min(.024/distance,(1-budget/distance)*travel));
        point.add(carry);
        mount.position.add(carry.applyQuaternion(worldToColumn));
      }
    }
    p.wrist.copy(point);
    if(p.external&&exchange>.001)p.wrist.lerp(p.target,smooth(.16,.908,exchange));
    mount.visible=exchange<(p.external?.52:.999);
    human.point(i,p.wrist,dt,immediate,cross*(i===state.top?1:-1),p.external?null:ray);
  }
  function applyVisibility(){
    driver.visible=state.seated&&(!state.cockpit||state.enabled);
  }
  // VehicleSmoke supplies the actual prop wrists in vehicle coordinates.
  // This also keeps both old accessory-only hands compatible when the body
  // has been turned off. There is only one sleeve for each active wrist.
  driver.userData.hold=(left=0,right=0,targets=null)=>{
    for(let i=0;i<hands.length;i++){
      const part=hands[i];
      part.exchange=clamp(Number(i?right:left)||0);
      part.external=!!targets?.[i];
      if(part.external)part.target.copy(targets[i]);
      grip(part,i);
    }
    human.fit();
  };
  driver.userData.gestures=true;
  driver.userData.articulated=true;
  driver.userData.recoil=(q,side)=>{
    jolt=q;impactSide=side;
    column.position.copy(centre);
    driver.position.set(side*q*.008,q*.005,-q*.011);
  };
  driver.userData.smoking=(amount,remaining)=>human.smoking(amount,remaining);
  const setHands=value=>{state.enabled=!!value;applyVisibility()};
  const setSeated=value=>{state.seated=!!value;applyVisibility()};
  function update(car,seconds,cockpit=true){
    state.cockpit=!!cockpit;applyVisibility();
    dt=clamp(Number(seconds)||0,0,.1);
    const turn=-clamp((car.steer||0)*14.8,-PI*3,PI*3);
    state.limit=Math.max(Math.abs(turn),Math.min(8.484,14.8*(car.steerLimit||.573)));
    const count=Math.max(1,Math.ceil(dt*120)),from=state.turn;
    for(let i=1;i<=count;i++)advance(hands,state,mix(from,turn,i/count),dt/count);
    if(!driver.visible)return;
    human.posture(car,dt,state.cockpit,jolt,impactSide);
    for(let i=0;i<2;i++)grip(hands[i],i);
    human.fit();
  }
  update({},0,false);
  return {driver,root:driver,state,setHands,setSeated,update,hands,limbs:human.limbs,dispose:human.dispose};
}
