import * as T from 'three';
import {clamp,smooth} from './vehicle-mesh.js';

export const intact=Object.freeze({severity:0,totaled:false,wheelMask:0,partMask:0});

// Body work uses closing velocity. Wheel failure is supplied only by the
// deformed arch test, never inferred from saved contact energy.
export function condition(hits,partMask,previous=intact,intrusion=0){
 let work=0;
 const wheelMask=previous.wheelMask|intrusion;
 for(const h of hits){
  // Keep the recorded contact useful for cosmetic damage, but reserve
  // structural loss for impacts which can buckle a panel. Energy absorbed
  // by a sheared upright must not also count as a direct cabin strike.
  const crush=Math.max(0,h.impact-4)**2*smooth(5,13,h.impact);
  if(h.roof){work+=crush*1.72;continue}
  const near=smooth(.46,.79,Math.abs(h.x))*
   (1-smooth(.22,.91,Math.abs(Math.abs(h.z)-1.3255)));
  work+=crush*(1-.64*near*Math.abs(h.nx));
 }
 // R21 saved severity=1 for just one wheel. Rebuild that legacy score
 // from contacts. R22 carries structural damage across contact eviction.
 const bodyDamage=Math.min(1,Math.max(previous.bodyDamage||0,work/28**2));
 const totaled=!!(wheelMask&(wheelMask-1))||bodyDamage>=1;
 const severity=totaled?1:Math.max(bodyDamage,wheelMask?.36:hits.length?.001:0);
 return Object.freeze({severity,totaled,bodyDamage,wheelMask,partMask})
}

export function brokenWheels(){
 // The spin group contains the tyre, rim and hubcap. The knuckle, links
 // and brake carrier stay on the original strut. Clones borrow GLB buffers.
 const loose=[],axis=new T.Vector3(),dq=new T.Quaternion(),normal=new T.Vector3();
 function apply(entry,state,lost=0){
  if(!entry)return;
  entry.rig.axles.forEach(({spin},i)=>{
   spin.visible=!(state.wheelMask&(1<<i));
   if(lost&(1<<i)){
    const wheel=spin.clone();wheel.visible=true;wheel.name='Loose wheel '+i;
    loose.push({wheel,i,spin,v:new T.Vector3(),omega:new T.Vector3(),age:0})
   }
  })
 }
 function reset(){
  for(const p of loose)p.wheel.removeFromParent();
  loose.length=0
 }
 function update(dt,sim,root){
  const t=clamp(dt||0,0,.1),car=sim.car;
  // The actual suspension now follows the remaining hub contact.
  for(let j=loose.length-1;j>=0;j--){
   const p=loose[j],{wheel,i,spin,v,omega}=p;
   if(!wheel.parent){
    if(!root.parent)continue;
    spin.getWorldPosition(wheel.position);spin.getWorldQuaternion(wheel.quaternion);
    const side=i%2?1:-1;
    v.set(3.47*side,2.23,i<2?-2.8:2.8).applyQuaternion(root.quaternion);
    v.x+=clamp(car.vx,-19,19)*.61;v.z+=clamp(car.vz,-19,19)*.61;
    omega.set(i<2?9:-9,side*1.23,side*3.4).applyQuaternion(root.quaternion);
    // Spin is around the authored local Z axle. Keep the existing tumble
    // and correct only its axial component, using physics.js TYRE_RADIUS.
    const tread=car._w?.[i]?.treadSpeed;
    normal.set(0,0,1).applyQuaternion(wheel.quaternion);
    p.roll=Number.isFinite(tread)?tread/.3305-omega.dot(normal):0;
    root.parent.add(wheel)
   }
   p.age+=t;
   if(p.age>7.5){wheel.removeFromParent();loose.splice(j,1);continue}
   if(p.sleep)continue;
   const n=Math.ceil(t*60);
   for(let k=0;k<n;k++){
    const step=t/n;
    v.y-=9.81*step;wheel.position.addScaledVector(v,step);
    dq.setFromAxisAngle(axis.copy(omega).normalize(),omega.length()*step);
    wheel.quaternion.premultiply(dq).normalize();
    // Local roll leaves the cylinder axis and its ground support unchanged.
    if(p.roll)wheel.rotateZ(p.roll*step);
    normal.set(0,0,1).applyQuaternion(wheel.quaternion);
    const y=normal.y,r=.328*Math.sqrt(Math.max(0,1-y*y))+.106*Math.abs(y);
    const floor=sim.route.surface(wheel.position.x,wheel.position.z,wheel.position.y).height+r;
    if(wheel.position.y<floor){
     wheel.position.y=floor;
     v.y=v.y<-.9?-v.y*.39:0;
     const drag=Math.exp(-step*(1.17+2.7*y*y));
     v.x*=drag;v.z*=drag;
     omega.multiplyScalar(drag);p.roll*=drag;
     // Gravity rotates the tilted cylinder towards its nearest sidewall.
     const tip=Math.sign(y||1)*step*10;
     omega.x-=normal.z*tip;omega.z+=normal.x*tip;
     p.sleep=p.age>1&&Math.abs(y)>.991&&v.lengthSq()<.032
    }
   }
  }
 }
 return {apply,update,reset}
}
