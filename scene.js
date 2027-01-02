import * as T from 'three';
import {angle,clamp,smooth,mix,zone,width,LENGTH,FUEL,onTract} from './route.js';
import {makeMaterials,Daylight} from './lighting.js';
import {Scenery} from './scenery.js';
import {Water} from './water.js';
import {VoskhodTraffic} from './voskhod-traffic.js';
import {createTrafficCar,syncMazdaTrafficRoot,syncCorollaTrafficRoot} from './vehicle-traffic.js';
import {setFleetDetail,waitFirstImpreza,waitFirstDetailedFleet,canSpawnFleet,readyMazda,readyCorolla} from './fleet-runtime.js';
import {COROLLA_DONOR} from './corolla-spec.js';
import {MAZDA_DONOR} from './mazda-spec.js';
import {TramView} from './landmarks-tram-view.js';
import {Weather} from './weather.js';
import {VehicleSmoke} from './vehicle-smoke.js';
import {Walk} from './walk.js';
import {parkingLight} from './finish-marker.js';
import {scheduleSun} from './road-light.js';
import {Film} from './film.js';
import {desktopTier,desktopEco,graphicsHint,initialDesktopTier,setDesktopTier,adjustDesktop} from './desktop-quality.js';
import {VehicleFX} from './vehicle-fx.js';
import {NavigatorPhone} from './driver-phone.js';
import {createBeams} from './jetta-optics.js';
import {Dive} from './dive.js';
import {MirrorCadence} from './mirror-cadence.js';
import {createJetta} from './driver-jetta.js';

const phone=document.documentElement.hasAttribute("data-mobile");
const UP=new T.Vector3(0,1,0),aim=new T.Vector3(),eye=new T.Vector3();
const follow=(a,b,k,dt)=>mix(a,b,1-Math.exp(-dt*k));
const arc=(a,b,k,dt)=>a+angle(b-a)*(1-Math.exp(-dt*k));
const cssColor=v=>'rgb('+v.map(n=>Math.round(n)).join(' ')+')';

// Seat-relative, underdamped response. Use an analytic step so the same
// acceleration does not excite a different resonance on slow frames.
function seatResponse(view,c,dt,scale){
 const h=view.seat??={x:0,y:0,z:0,vx:0,vy:0,vz:0,up:c._dy||0};
 if(!(dt>0))return h;
 const moving=smooth(Math.abs(c.speed),.9,6.4)*scale;
 const up=c._dy||0,vertical=clamp((up-h.up)/Math.max(.009,dt),-9,9);
 h.up=up;
 const side=clamp(c.lateralAccel/7,-1,1);
 const turn=clamp((c.steer||0)*2.1+(c.yawRate||0)*.21,-1,1);
 const along=clamp(c.accel/6,-1,1);
 const decay=Math.exp(-12.4*dt),cs=Math.cos(10*dt),sn=.1*Math.sin(10*dt);
 function move(key,rate,target){
  const pos=h[key]-target,v=h[rate];
  h[key]=target+decay*(pos*cs+(v+12.4*pos)*sn);
  h[rate]=decay*(v*cs-(253.76*pos+12.4*v)*sn)
 }
 move('x','vx',(-.0048*side+.0028*turn)*moving);
 move('y','vy',-.00095*vertical*moving);
 move('z','vz',along*(along<0?.0068:.0045)*moving);
 return h
}

export class DriverCamera{
 constructor(renderer,car,compact){
  this.renderer=renderer;this.car=car;this.mode=0;this.effects=matchMedia('(prefers-reduced-motion: reduce)').matches?.28:1;
  this.seatScale=this.effects;
  this.fade=document.getElementById('impactShade');this.main=new T.PerspectiveCamera(46,1,.115,3700);
  this.cockpit=false;this.orbit=0;this.lift=0;this.delay=0;this.back=false;this.drag=false;this.distance=this.defaultDistance=6.38;
  this.compact=compact;this.lastMirror=-10;
  this.reset();
  const sy=phone?84:compact?128:240;
  const target=(w,h)=>new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace,depthBuffer:true});
  // The old centre used .666 of a five-wide panorama. Crop that exact
  // projection at full effective texel density, then give each door its
  // own 1.515-wide view (the same effective side-mirror texel density).
  this.mirror=target(1,1);
  this.sides=[target(1,1),target(1,1)];
  this.rear=new T.PerspectiveCamera(29,5,.25,2900);
  this.sideRear=new T.PerspectiveCamera(29,1.515,.16,2900);
  this.sideCentre=new T.Vector3();
  this.resizeMirrors(sy);
  for(const [i,face] of car.mirrors.entries()){
   const m=face.material;
   m.map=(i?this.sides[i-1]:this.mirror).texture;m.toneMapped=false;m.color.setHex(0xf0f6ff);
   m.needsUpdate=true
  }
 }
 resizeMirrors(h){
  const full=5*h,centre=.666*full,side=.303*full;
  this.mirror.setSize(Math.ceil(centre),h);
  this.rear.setViewOffset(full,h,.167*full,0,centre,h);
  for(const target of this.sides)target.setSize(Math.ceil(side),h);
  this.lastMirror=-10
 }
 reset(){
  this.seat=null;
  this.arrivalFrame=0;this.yaw=null;this.pitch=0;this.sway=0;this.shock=0;this.orbit=0;this.lift=0;this.drag=false;
  this.delay=0;this.headReturn=0;this.back=false;this.lastMirror=-10;
  this.reverseLook=0;this.reverseTimer=0;this.reverseLock=false;this.reverseSide=1;
  this.zoom=0;this.long=0;this.speedMemory=0;this.lastSpeed=null;this.jolt=0;this.hitAt=-5;this.kick=0;this.chaseRate=0;this.yawLag=0;this.flash=0;
  if(this.fade)this.fade.style.opacity=0;
 }
 set(inside,passenger=false){
  this.passenger=inside&&passenger;
  this.cockpit=inside;this.car.setCockpit(inside);this.reset();
  document.body.classList.toggle('cockpit',inside)
 }
 cycle(){
  this.mode=this.cockpit?0:(this.mode+1)%5;this.set(false);
  return ['Камера сзади','Низкая камера','Дальний вид','Вид с капота','Камера у бампера'][this.mode]
 }
 move(x,y){
  this.orbit+=x*.0054;this.lift=clamp(this.lift+y*.0031,-.38,.79);
  if(this.cockpit)this.orbit=clamp(this.orbit,-2.16,2.77);
  this.delay=2.5
 }
 update(sim,dt){
  const c=sim.car,cam=this.main,jet=this.car;
  if(this.lakeView){
   // Just beyond the foot of the stairs, clear of the waterfront
   // trees. Show the real shore below the parking bays, regardless
   // of where the vehicle stopped or which way it is facing.
   cam.position.set(23094.7,5.75,34360.6);
   cam.lookAt(aim.set(23098.2,0,34393.95));
   cam.fov=cam.aspect<.9?63:cam.aspect>1.8?44:49;cam.near=.156;
   cam.updateProjectionMatrix();cam.updateMatrixWorld();return
  }
  const first=this.yaw===null;
  if(first){this.yaw=c.heading;this.pitch=c.slopePitch}
  const v=Math.abs(c.speed),wide=cam.aspect>1.55,vertical=cam.aspect<.9;
  const park=sim.arrived&&!this.cockpit,mode=this.cockpit||park||this.back?0:this.mode;
  // A hard stop from walking pace has little energy. Remember some of the
  // approach speed through the last metres, and release gently at rest.
  this.speedMemory=Math.max(v,this.speedMemory*Math.exp(-dt*1.21));
  const garage=.045+.955*smooth(this.speedMemory,1.35,12.8);
  const launch=!sim.reverse&&c.accel>0?smooth(c.throttle,.44,.94):0;
  const weight=Math.max(garage,launch),fx=this.effects;
  const loss=this.lastSpeed===null?0:this.lastSpeed-v;
  this.lastSpeed=v;
  this.zoom=follow(this.zoom,smooth(v,2,43)*fx,4.35,dt);
  this.long=follow(this.long,clamp(c.accel/5,-1.16,1)*fx*weight,c.accel<0&&garage>.45?7.4:5.6,dt);

  if(sim.hit>1.3){
   this.hitAt=sim.time;this.jolt=Math.max(this.jolt,clamp(sim.hit/11,.1,1)*fx);
   // A blackout requires BOTH actual collision impulse and abrupt speed
   // loss. Braking, ABS, steering and road bumps can never trigger it.
   if(sim.hit>6.1&&loss>2.4)this.flash=Math.max(this.flash,smooth(sim.hit,6.1,14)*smooth(loss,2.4,6.3)*.65*fx)
  }
  const age=Math.max(0,sim.time-this.hitAt);
  this.jolt*=Math.exp(-dt*5.36);this.flash*=Math.exp(-dt*3.86);
  const nod=this.jolt*Math.sin(age*20.8),shake=this.jolt*Math.sin(age*47.6);
  const aimLift=this.long*.026-nod*.12;
  if(this.fade){
   const shade=this.flash*smooth(age,0,.068);
   if(shade>.003||this.fade.style.opacity!=='0')this.fade.style.opacity=shade<.003?0:shade.toFixed(3);
  }
  this.delay-=dt;
  if(!this.drag&&this.delay<=0&&!park){
   let lookDt=dt;
   // Ease the automatic cockpit return from rest. Integrate the rate
   // over only the part of this frame after the existing look timeout.
   // Manual look, chase views and the steady return retain their rates.
   const ramp=.30;
   if(this.cockpit&&this.headReturn<ramp){
    const active=Math.min(dt,Math.max(0,-this.delay)),from=this.headReturn,to=Math.min(ramp,from+active);
    const u=from/ramp,v=to/ramp;
    lookDt=ramp*(v*v*v*(1-.5*v)-u*u*u*(1-.5*u))+Math.max(0,from+active-ramp);
    this.headReturn=to;
   }
   this.orbit=arc(this.orbit,0,4.7,lookDt);this.lift=follow(this.lift,0,5,lookDt)
  }else this.headReturn=0;
  const compose=park&&!this.drag&&this.delay<=0&&!this.back;
  this.arrivalFrame=follow(this.arrivalFrame||0,compose?1:0,2.5,dt);
  if(compose){
   // Free inspection still starts looking out over Lake Baikal.
   const relative=angle(Math.atan2(23102.08-c.x,c.z-34392.5)-c.heading);
   this.orbit=arc(this.orbit,relative,2.28,dt);
   this.lift=follow(this.lift,-.117,2.14,dt)
  }
  const opening=!mode&&!this.cockpit&&sim.p.s<38&&!this.drag&&this.delay<=0?1-smooth(sim.p.s,4,36):0;
  // A short correction while parking should never swing the camera.
  // Wait for sustained rearward travel before easing past the quarter panel.
  const reverse=sim.reverse&&c.speed< -1.32&&!park&&mode<3&&!this.cockpit;
  this.reverseTimer=reverse?this.reverseTimer+dt:0;
  if(this.reverseTimer>.22&&!this.reverseLock){
   if(this.reverseLook<.035)this.reverseSide=c.steer<-.02?-1:1;
   this.reverseLock=true
  }
  if(!sim.reverse||c.speed>.18||park||this.cockpit||mode>=3)this.reverseLock=false;
  const target=this.back||this.reverseLock?1:0;
  const speed=this.back?3.2:this.reverseLock?.91:1.04;
  this.reverseLook+=clamp(target-this.reverseLook,-speed*dt,speed*dt);
  const orbitRatio=smooth(this.reverseLook,0,1);
  const theta=this.orbit+this.reverseSide*Math.PI*orbitRatio+.229*opening*(1-orbitRatio);
  this.shock=Math.max(sim.hit*.009,this.shock*Math.exp(-dt*5.2));
  const bump=fx*Math.min(.09,this.shock)*Math.sin(sim.time*57)+shake*.054;
  this.sway=follow(this.sway,clamp(c.lateralAccel,-7,7)*garage,6,dt);
  // Critical damping on heading only. Keep the horizon and the point on
  // the chassis steady. Filter angular velocity as well as position so a
  // steering input cannot snap the camera to the new heading.
  const chase=smooth(v,.65,9.7);
  const omega=mix(18.5,9.35,chase)+smooth(v,25,48)*2.1;
  const error=angle(this.yaw-c.heading),rate=this.chaseRate+omega*error;
  const decay=Math.exp(-omega*dt);
  this.yaw=c.heading+(error+rate*dt)*decay;
  this.chaseRate=(this.chaseRate-omega*rate*dt)*decay;
  const maxLag=mix(.047,.198,chase);
  this.yawLag=maxLag*Math.tanh((this.yaw-c.heading)/maxLag)*fx;
  this.pitch=follow(this.pitch,clamp(c.bodyPitch,-.21,.21),6.4,dt);
  if(this.cockpit){
   eye.copy(jet.eye);
   if(this.passenger)eye.x*=-1;
   // As the shoulders turn, the driver leans towards the centre aisle.
   const glance=smooth(Math.abs(theta),.73,2.6);
   eye.x+=glance*(this.passenger?(theta<0?-.149:.051):(theta>0?.149:-.051));
   const consoleLook=this.passenger?0:smooth(this.lift,.19,.77)*smooth(theta,.05,.47)*(1-smooth(theta,1,1.51));
   eye.z-=glance*.036+consoleLook*.04;
   eye.x+=consoleLook*.112;
   eye.y+=consoleLook*.026;
   const seat=seatResponse(this,c,dt,this.passenger||c._flight?0:Math.min(fx,this.seatScale));
   const blend=this.passenger||c._flight?0:1-smooth(this.jolt,.012,.22);
   const sx=seat.x*blend-this.sway*.004,sy=seat.y*blend;
   const sz=Math.min(.027,this.long*.024-nod*.083)+seat.z*blend;
   // Bound only normal seat travel. Free look and impacts keep their own offsets.
   const norm=sx*sx+sy*sy+sz*sz;
   const limit=blend===1&&norm>.048*.048?.048/Math.sqrt(norm):1;
   eye.z+=sz*limit;
   eye.x+=shake*.018;
   eye.y-=Math.max(0,nod)*.044;
   // Apply head motion in the seat frame, even when the chassis is inverted.
   eye.x+=sx*limit;eye.y+=bump*.19+sy*limit;
   jet.body.localToWorld(eye);
   cam.position.copy(eye);
   jet.body.getWorldQuaternion(cam.quaternion);
   cam.rotateY(-theta*.98-clamp(c.yawRate*.057,-.083,.083));
   cam.rotateX(-.152-this.lift*.69+bump*.3+aimLift*.69+(seat.z*.42+seat.y*.10)*blend);
   cam.rotateZ(this.sway*.00117*fx+shake*.012-seat.x*.93*blend);
   cam.fov=(vertical?82:wide?68.5:72.5)+this.zoom*6.52+this.long*1.72;
   cam.near=.016;
   if(vertical)cam.rotateY(this.passenger?.138:-.138)
  }else if(mode>=3){
   const hood=mode===3;
   jet.body.localToWorld(eye.set(0,hood?1.074:.553,hood?-1.018:-2.266));
   cam.position.copy(eye);
   cam.rotation.set(c.bodyPitch-.052-this.lift*.76+aimLift*.37+bump*.16,
    -c.heading-clamp(theta,-1.42,1.42),c.bodyRoll+shake*.009,'YXZ');
   cam.fov=(vertical?78:hood?55.5:61)+this.zoom*8.74+this.long*1.44;
   cam.near=.04
  }else{
   const h=c.heading+theta+this.yawLag,dx=Math.sin(h),dz=-Math.cos(h);
   const multiplier=mode===1?.865:mode===2?1.68:1;
   const crossing=4*orbitRatio*(1-orbitRatio);
   const radius=(multiplier*this.distance+this.arrivalFrame*1.83)*(1-.105*crossing)+(vertical?3.04:0)+this.zoom*.73+this.long*.39-nod*.59;
   const a=clamp(this.lift+(mode===1?.082:mode===2?.254:.198)-this.pitch*Math.cos(theta)-opening*.049-this.zoom*.027-aimLift*.48,-.02,.88);
   const l=radius*Math.cos(a);
   const side=(wide?-.16:-.075)-this.sway*.007*fx;
   const y=c.contactBase==null?c.bodyHeight+.96:(c.contactBase+c.contactTop)*.5+.18;
   cam.position.set(c.x-dx*l-side*dz,y+Math.max(.14,radius*Math.sin(a))+bump,c.z-dz*l+side*dx);
   const q=sim.route.past(cam.position.x,cam.position.z,sim.p.s);
   cam.position.y=Math.max(cam.position.y,((q.s>71696||q.dist>12||q.s<-90)?sim.route.surface(cam.position.x,cam.position.z,c.height).height:q.y)+1.04);
   const focus=park?2.3:((mode===1?3.7:mode===2?6.2:4.7)+this.zoom*2.7)*(1-.7*crossing);
   const look=h-this.yawLag*.32;
   aim.set(c.x+Math.sin(look)*focus-side*dz,y+focus*this.pitch*Math.cos(theta)+.11+this.arrivalFrame*1.295,c.z-Math.cos(look)*focus+side*dx);
   cam.fov=(vertical?57:wide?45:49)+this.zoom*9.52+this.long*2.26+opening*4.2+this.arrivalFrame*(vertical?1:10);
   let roll=this.sway*.00055*fx+bump*.24+shake*.014;
   if(this.opening!=null){
    // Front quarter, rise above the driver's side, then ease onto the
    // actual chase rig. Blend only from the rear so the lens never cuts
    // across the body. The last sample is exactly the live camera.
    const t=this.opening,u=smooth(t,0,1),high=Math.sin(Math.PI*u)**2;
    const swing=c.heading+mix(2.64,.23,u),join=smooth(t,.54,1);
    const reach=5.47-high*.95+1.74*smooth(t,.4,.76)+Math.max(0,1.58-cam.aspect)*3.95+(vertical?1.35:0);
    eye.set(c.x-Math.sin(swing)*reach,c.bodyHeight+1.23+high*4.25+u*.88,c.z+Math.cos(swing)*reach);
    cam.position.lerp(eye,1-join);
    eye.set(c.x+Math.sin(c.heading)*.39*(1-u),c.bodyHeight+.77,c.z-Math.cos(c.heading)*.39*(1-u));
    aim.lerp(eye,1-smooth(t,.69,1));
    cam.fov=mix((vertical?60:wide?42:49)+6*high,cam.fov,join);
    roll+=.035*high*(1-join)
   }
   cam.lookAt(aim);cam.rotateZ(roll);
   cam.near=.156
  }
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 mirrors(scene,sim,gain=0,poseReady=false){
  if(!this.cockpit)return;
  // On land all multipliers refer to the original Low clock. The camera
  // is always compact on Low, including full-width desktop displays.
  const base=phone?.17:desktopEco?.14:(gain||this.compact)?.095:.052;
  if(!(this.cadence??=new MirrorCadence()).due(sim.time,base,gain||1,this.lastMirror))return;
  // Each camera is used only while its actual glass is visible. A normal
  // one-glance side view is cheaper than the old entire five-wide panorama.
  // Dive still owns its existing 330 ms fogged refresh.
  const f=this.mirrorFrustum??=new T.Frustum(),pv=this.mirrorPV??=new T.Matrix4(),cam=this.main;
  f.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  let visible=0;
  for(const [i,face] of this.car.mirrors.entries()){
   if(!face.visible||!face.parent)continue;
   // A shared Low cockpit pass has just propagated the entire door rig.
   // Standalone and underwater calls still refresh the parent chain.
   if(!poseReady)face.updateWorldMatrix(true,false);
   if(f.intersectsObject(face))visible|=1<<i
  }
  if(!visible){this.lastMirror=-10;return}
  this.lastMirror=sim.time;
  this.drawRear(scene,visible)
 }
 aimSide(index){
  const face=this.car.mirrors[index],cam=this.sideRear,side=index===1?-1:1;
  face.updateWorldMatrix(true,false);
  // Both GLBs have the same actual door hinge frame: nose -X, left +Z.
  // Use the glass position and hinge orientation, including body roll,
  // pitch, opened doors and a damaged latch. Near plane removes the
  // thickness of the surrounding glass/housing, not the rear door.
  face.geometry.boundingBox??=(()=>{face.geometry.computeBoundingBox();return face.geometry.boundingBox})();
  cam.position.copy(face.geometry.boundingBox.getCenter(this.sideCentre)).applyMatrix4(face.matrixWorld);
  face.getWorldQuaternion(cam.quaternion);
  cam.rotateY(-Math.PI*.5+side*.20);cam.rotateX(-.085);
  if(cam.far!==this.rear.far){cam.far=this.rear.far;cam.updateProjectionMatrix()}
  cam.updateMatrixWorld(true);
  return cam
 }
 drawRear(scene,visible=1){
  const jet=this.car.root,r=this.renderer;
  const hidden=this.hidden??=[];
  const previous=r.getRenderTarget(),shadows=r.shadowMap.autoUpdate;
  try{
   r.shadowMap.autoUpdate=false;
   if(visible&1){
    const cam=this.rear;
    jet.getWorldQuaternion(cam.quaternion);
    cam.position.set(0,1.35,1.86).applyMatrix4(jet.matrixWorld);
    cam.rotateY(Math.PI);cam.rotateX(-.037);
    this.car.maskGeometry(hidden);
    r.setRenderTarget(this.mirror);r.render(scene,cam);
    for(const node of hidden)node.visible=true;hidden.length=0
   }
   if(visible&6){
    this.car.maskSideGeometry(hidden);
    for(let i=1;i<=2;i++)if(visible&(1<<i)){
     const cam=this.aimSide(i);
     r.setRenderTarget(this.sides[i-1]);r.render(scene,cam)
    }
   }
  }finally{
   r.setRenderTarget(previous);r.shadowMap.autoUpdate=shadows;
   for(const node of hidden)node.visible=true;
   hidden.length=0
  }
 }
}
// The steering skin disables ordinary frustum culling for its morphs.
// All four grip poses, plus both clearance and wrist extremes, fit in
// 0.148 m from the local origin. Leave extra room for float precision.
// Test in local space so the mirrored hand uses the same bound.
function drawLowCabin(stage){
 const {scene,camera,renderer,jet}=stage;
 const q=stage.palmCull??={pv:new T.Matrix4(),clip:new T.Matrix4(),f:new T.Frustum(),
  sphere:new T.Sphere(new T.Vector3(),.17),hidden:[]};
 q.pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
 try{
  for(const part of jet.driver.hands){
   const skin=part.hand.children[0],w=skin?.morphTargetInfluences;
   if(!part.mount.visible||!part.hand.visible||!skin?.visible||skin.name!=='Skin'||skin.castShadow||
      skin.geometry.attributes.position.count!==38511||!skin.geometry.morphTargetsRelative||
      w?.length!==5||!(w[0]>=0&&w[1]>=0&&w[2]>=0&&w[0]+w[1]+w[2]<=1.000001&&
      w[3]>=0&&w[3]<=1&&Math.abs(w[4])<=1))continue;
   q.f.setFromProjectionMatrix(q.clip.multiplyMatrices(q.pv,skin.matrixWorld));
   if(!q.f.intersectsSphere(q.sphere)){q.hidden.push(skin);skin.visible=false}
  }
  renderer.render(scene,camera)
 }finally{
  for(const mesh of q.hidden)mesh.visible=true;
  q.hidden.length=0
 }
}
export class Stage{
 constructor(canvas,sim,compact=false){
  const renderer=this.renderer=new T.WebGLRenderer({canvas,antialias:!phone,stencil:false,powerPreference:'high-performance',alpha:false});
  renderer.info.autoReset=false;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  this.scene=new T.Scene();this.sim=sim;
  this.finishLight=parkingLight(this.scene,sim.route);
  this.compact=compact;this.quality=1;this.style="auto";
  this.film=phone?null:new Film(renderer);
  this.carQuality="web";this.jet=createJetta();this.scene.add(this.jet.root);
  this.phone=new NavigatorPhone(this.jet.body);
  this.fx=new VehicleFX(this.scene,this.jet,sim.route);
  this.view=new DriverCamera(renderer,this.jet,compact);this.camera=this.view.main;
  if(phone){this.camera.far=this.view.rear.far=660;this.view.rear.updateProjectionMatrix()}
  this.walk=new Walk(this);
  this.smoke=new VehicleSmoke(this.scene,this.jet,this.camera);
  this.weather=new Weather(this.scene,this.jet,compact);
  this.dive=new Dive();
  this.light=new Daylight(this.scene,renderer,compact);
  this.sea=new Water(this.scene,this.light,compact,sim.route);
  this.voskhod=new VoskhodTraffic(this.scene);
  this.others=(sim.traffic.renderCars??sim.traffic.cars).map(v=>{
   const obj=createTrafficCar(v.type,v.color,v.variantId??v.id);
   if(v.id===MAZDA_DONOR)this.mazdaDonorRoot=obj;
   if(v.id===COROLLA_DONOR){if(obj.userData.corollaTraffic)this.corollaRoot=obj;else this.corollaDonorRoot=obj;}
   this.scene.add(obj);return obj
  });
  sim.traffic.mazdaReady=readyMazda;
  sim.traffic.corollaReady=readyCorolla;
  this.winter=null;this.world=null;
  this.beam=0;this.fogs=0;
  this.projectors=createBeams(this.jet);this.headlights=this.projectors.lamps;
  this.resize();
 }
 resize(){
  const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);
  // The constructor and a resize during loading can precede graphicsHint.
  // Keep the camera ready, but size the desktop buffer only once the
  // selected profile is known. setEnvironment calls resize before prepare.
  if(!phone&&!this.envConfigured){
   this.camera.aspect=w/h;this.camera.updateProjectionMatrix();return
  }
  const max=this.compact?1470:2520;
  let dpr=Math.max(.56,Math.min(devicePixelRatio||1,max/w,(this.compact?1000:1540)/h,1.8)*this.quality);
  if(phone){
   const cap=this.style==='high'?1920:this.style==='low'?750:this.style==='medium'?1280:this.constrained?1100:1440;
   const scale=this.style==='high'?1.5:this.style==='low'?1:1.28;
   dpr=Math.min(Math.max(devicePixelRatio||1,scale),cap/Math.max(w,h),Math.sqrt(cap*cap*.52/(w*h)))*this.quality;
   if(this.renderer.domElement.width!==Math.floor(w*dpr)||this.renderer.domElement.height!==Math.floor(h*dpr))this.renderer.setDrawingBufferSize(w,h,dpr);
   this.camera.aspect=w/h;this.camera.updateProjectionMatrix();return
  }
  // Preserve a native-pixel base on weak laptops. Spend less GPU time on
  // the scene before sacrificing crispness. Antialiasing remains enabled.
  if(desktopTier){
   const cap=this.eco?1600:1920,ratio=Math.min(devicePixelRatio||1,cap/w,(cap*9/16)/h,1);
   dpr=this.eco?Math.min(ratio,Math.max(Math.min(.65,860/w),ratio*this.quality)):Math.min(cap/w,(cap*9/16)/h,Math.max(.56,ratio*this.quality));
   if(this.renderer.domElement.width!==Math.floor(w*dpr)||this.renderer.domElement.height!==Math.floor(h*dpr)||this.renderer.getPixelRatio()!==dpr)this.renderer.setDrawingBufferSize(w,h,dpr);
   this.camera.aspect=w/h;this.camera.updateProjectionMatrix();return
  }
  if(this.renderer.getPixelRatio()!==dpr)this.renderer.setPixelRatio(dpr);
  this.renderer.setSize(w,h,false);this.camera.aspect=w/h;
  this.camera.updateProjectionMatrix()
 }
 setEnvironment(mode){
  if(mode===this.style&&this.envConfigured)return;
  this.envConfigured=true;this.style=mode;this.slowDesktop=false;this.badWindows=this.goodWindows=0;
  this.jet.body.userData.foldFront=mode==='high';
  const low=mode==='low',high=mode==='high',medium=mode==='medium';
  this.quality=phone?(low?.9:1):1;
  this.stalled=this.room=0;
  if(!phone){
   this.graphicsHint=mode==='auto'?graphicsHint(this.renderer,this.compact):0;
   this.eco=mode==='auto'&&this.graphicsHint===2;
   setDesktopTier(initialDesktopTier(mode,this.compact,this.graphicsHint),this.eco);
   this.slowDesktop=desktopTier>0;this.assetsLite=desktopTier>0&&!medium;
   const h=this.eco?96:this.compact?128:240;this.view.resizeMirrors(h)
  }
  setFleetDetail(mode,this.graphicsHint);
  this.configureTrafficRange();
  if(phone){
   this.constrained=mode==='auto'&&((navigator.deviceMemory||8)<=2||(navigator.hardwareConcurrency||6)<=2);
   this.detailMaps=!low&&!this.constrained;
   this.sunTime=-10;
   this.renderer.shadowMap.enabled=this.detailMaps;
   this.renderer.shadowMap.type=T.PCFShadowMap;
   this.renderer.shadowMap.needsUpdate=this.detailMaps;
   this.light.sun.shadow.normalBias=high?.032:.045;
   this.light.sun.shadow.radius=high?1.6:1.25;
   const height=low?84:high?152:medium?104:116;
   this.view.resizeMirrors(height);
   this.camera.far=this.view.rear.far=high?840:low?660:medium?710:740;
   this.view.rear.updateProjectionMatrix();
   this.warmed=false
  }
  const sun=this.light.sun,shadow=sun.shadow;
  const pixels=phone?(high?1536:low||medium?768:1024):medium?2048:this.eco?768:desktopTier===2?1024:desktopTier===1?1536:low?1024:high?3072:this.compact?1536:3072;
  const span=phone?(high?44:34):this.eco?33:desktopTier===2?37:desktopTier===1?43:low?37:high?62:this.compact?43:62;
  if(pixels!==shadow.mapSize.x){
   if(shadow.map){shadow.map.dispose();shadow.map=null}
   shadow.mapSize.setScalar(Math.min(pixels,this.renderer.capabilities.maxTextureSize));
   Object.assign(shadow.camera,{left:-span,right:span,top:span,bottom:-span});
   shadow.camera.updateProjectionMatrix();shadow.needsUpdate=true
  }
  this.view.compact=phone||low||this.eco||(!high&&this.compact);
  if(!phone){this.pendingDesktopTargets=false;this.film.setBudget(desktopTier);this.sea.setBudget(desktopTier,mode);if(this.world)this.world.last=null}
  this.resize()
 }
 configureTrafficRange(){
  const legacy=phone?(this.style==='low'?118:this.style==='high'?240:this.style==='medium'?164:184):this.eco?121:desktopTier===2?145:desktopTier===1?220:this.style==='low'?195:this.style==='high'?450:this.compact?230:385;
  // The 34 existing physical actors and committed road sectors are the budget.
  // Double both ends even at high; a third radius would starve the near queue.
  const multiplier=2;
  this.sim.traffic.configureRange(legacy,multiplier)
 }
 desktopPerformance(fps){
  const next=adjustDesktop(this,fps);
  if(!next)return false;
  const {tier,eco,scale}=next,change=tier!==desktopTier||eco!==this.eco;
  if(change){
   setDesktopTier(tier,eco);setFleetDetail(this.style,this.graphicsHint);this.eco=eco;this.slowDesktop=tier>0;
   this.configureTrafficRange();
   // Switch existing LODs immediately. Reallocate shadows, reflection
   // meshes and materials only on the next user-initiated loading screen.
   this.assetsLite=tier>0;this.pendingDesktopTargets=true;
   this.view.compact=this.compact||eco;
   this.film.setBudget(tier,false);if(this.world)this.world.last=null
  }
  this.quality=scale;this.resize();return true
 }
 async prepare(loading=()=>{},refresh=false,keepDamage=false){
  const sim=this.sim,route=sim.route;
  if(!phone&&this.pendingDesktopTargets){
   const s=this.light.sun.shadow,tier=desktopTier,span=this.eco?33:tier===2?37:tier===1?43:62,pixels=this.eco?768:tier===2?1024:tier===1?1536:3072;
   const h=this.eco?96:this.compact?128:240;this.view.resizeMirrors(h);
   if(s.mapSize.x!==pixels){s.map?.dispose();s.map=null;s.mapSize.setScalar(Math.min(pixels,this.renderer.capabilities.maxTextureSize));
    Object.assign(s.camera,{left:-span,right:span,top:span,bottom:-span});s.camera.updateProjectionMatrix();s.needsUpdate=true}
   this.film.setBudget(tier);this.sea.setBudget(tier);this.pendingDesktopTargets=false;
  }
  // Desktop facade detail is baked into the sector meshes, independently
  // of the texture set. Rebuild only behind the loading screen.
  if(!this.world||this.winter!==sim.winter||phone&&this.loadedDetail!==this.detailMaps||
     !phone&&(this.loadedLite!==this.assetsLite||this.loadedWorldTier!==desktopTier)){
   this.warmed=false;
   this.tramView?.dispose();this.tramView=new TramView(this.scene,sim.winter);
   this.world?.dispose();this.world=null;
   const [mats]=await Promise.all([makeMaterials(sim.winter,this.detailMaps,!!this.assetsLite),this.light.set(sim.winter,false,undefined,!!this.assetsLite)]);
   this.loadedDetail=this.detailMaps;this.loadedLite=this.assetsLite;
   this.world=new Scenery(route,this.scene,mats,sim.winter);
   this.loadedWorldTier=desktopTier;
   this.winter=sim.winter
  }
  loading(.37,'Загружаем Jetta '+(this.carQuality==='detail'?'· детальная':'· лёгкая'));
  const ready=this.jet.load(this.carQuality,true).catch(e=>{
   if(this.carQuality!=='detail')throw e;
   console.warn('Детальная Jetta недоступна, загружаем лёгкую',e);
   this.carQuality='web';return this.jet.load('web',true)
  });
  // Begin physical admission only once the close representation is decoded.
  // A cold start can time out; omit the unseen first placement, not its mesh.
  if(!refresh)sim.traffic.prepareStream(sim.p,sim.time);
  const initialFleet=sim.traffic.renderCars??sim.traffic.cars;
  // The civilian Camry starts close on some dual-road resumes. Start its
  // existing first middle request before the parked rows, never another tier.
  if(!refresh&&!phone&&!desktopTier&&this.style==='high'){
   const i=initialFleet.findIndex(v=>v.active&&v.variantId===0&&v.s>sim.p.s&&v.s-sim.p.s<75);
   if(i>=0&&this.others[i].userData.fleetLoading){
    const v=initialFleet[i],d=Math.hypot(v.x-sim.car.x,v.z-sim.car.z);
    if(d>=34&&d<=68)this.others[i].userData.setDistance?.(d)
   }
  }
  await Promise.all([this.world.prepare(sim.p),ready,waitFirstImpreza(),waitFirstDetailedFleet(initialFleet,sim.p.s)]);
  sim.traffic.canSpawnFleet=canSpawnFleet;
  if(!refresh)sim.traffic.prepareFeeders(sim.p,sim.time);
  if(!refresh){
   // Loading screen only: defer unseen placement, never hide a live collider.
   for(const unseen of initialFleet)if(unseen.active&&(String(unseen.variantId??unseen.id)==='19'||Math.abs(unseen.s-sim.p.s)<270)&&!canSpawnFleet(unseen.variantId??unseen.id))unseen.active=false
  }
  // The hill's gravel is streamed after a cold resume.
  if(!refresh&&sim.p.s>71990&&sim.p.d< -12&&sim.saved().hill)sim.placeHill(sim.saved().hill);
  if(!refresh){this.view.reset();if(!keepDamage)this.jet.resetDamage?.()}
  this.fx?.reset();
  loading(.73,'Настраиваем свет');
  this.tick(.001,false);
  await new Promise(resolve=>requestAnimationFrame(resolve));
  // Let the first visible R5 meshes settle during the loading screen.
  // Never wait indefinitely for a failed or slow asset.
  const loadingCars=this.others.filter(o=>o.visible).map(o=>o.userData.firstFleet?.()).filter(Boolean);
  if(loadingCars.length){
   let timer;
   try{await Promise.race([Promise.all(loadingCars),new Promise(ok=>timer=setTimeout(ok,850))])}
   finally{clearTimeout(timer)}
  }
  let prepareMirror=false;
  if(!this.warmed){
   // Program keys include output colour space and tone mapping. Warm the
   // real main target once, including meshes initially behind the camera.
   // Restore the target before awaiting the parallel compile.
   const r=this.renderer,previous=r.getRenderTarget();
   const direct=phone||this.eco||this.style==='low'||this.compact&&this.style!=='high';
   const target=direct||!this.film?.ready?null:this.film.hdr;
   // Compile the hidden pane programs with the High scene, before the
   // first rain. Leave lower budgets and automatic selection untouched.
   if(!phone&&this.style==='high'&&r.extensions.has('KHR_parallel_shader_compile'))this.weather.glass.preparePanes();
   // Direct output uses ACES and sRGB. A mirror is a different program
   // family. Queue the actual visible exterior leaves before the normal
   // compileAsync barrier, while the loading screen is still in place.
   // Group traversal borrows leaf references only, never reparents them.
   if(!phone&&direct&&r.extensions.has('KHR_parallel_shader_compile')){
    prepareMirror=true;
    const batch=new T.Group();
    const include=o=>{
     if(!o.children.length&&(o.isMesh||o.isLine||o.isPoints||o.isSprite))batch.children.push(o)
    };
    for(const root of this.scene.children)if(root!==this.jet.root)root.traverseVisible(include);
    // The side mirrors use the same target colour space. Queue only real
    // exterior leaves to avoid new first-use paint programs in a glance.
    const hidden=[];
    this.jet.maskSideGeometry(hidden);
    try{this.jet.root.traverseVisible(include)}
    finally{for(const node of hidden)node.visible=true}
    // A bus entering behind the driver may briefly use its original
    // procedural body while the GLB loads. One existing proxy covers the
    // body, windows and instanced wheels. Do not decode or show anything.
    const bus=this.others.find(o=>o.userData.kind==='bus'&&!o.visible&&o.userData.fleetLOD==null);
    if(bus)for(const part of bus.children)part.traverseVisible(include);
    try{
     r.setRenderTarget(this.view.mirror);
     r.compile(batch,this.view.rear,this.scene)
    }finally{r.setRenderTarget(previous)}
   }
   let ready;
   if(previous!==target)r.setRenderTarget(target);
   try{ready=r.compileAsync(this.scene,this.camera)}
   finally{if(previous!==target)r.setRenderTarget(previous)}
   await ready;
   // Linking does not upload geometry and maps on first use. Prepare the
   // reverse orbit once during desktop loading, on the correct output path.
   // Only a tiny viewport is rasterised. The normal camera draws immediately
   // afterwards, before this task yields. No mirror or gameplay clocks run.
   if(!phone&&!this.view.cockpit&&!this.walk.active){
    const back=this.camera.clone(false),car=sim.car;
    back.position.x=2*car.x-back.position.x;
    back.position.z=2*car.z-back.position.z;
    back.rotateOnWorldAxis(UP,Math.PI);
    const viewport=target?target.viewport.clone():r.getViewport(new T.Vector4());
    try{
     if(target){target.viewport.set(0,0,1,1);r.setRenderTarget(target)}
     else{r.setRenderTarget(null);r.setViewport(0,0,1,1)}
     r.render(this.scene,back)
    }finally{
     if(target)target.viewport.copy(viewport);
     else r.setViewport(viewport);
     r.setRenderTarget(previous)
    }
   }
   this.warmed=true
  }
  loading(.93,'Запускаем двигатель');
  this.tick(0,true);
  // Resolve the first-use GL work on the actual rear view while loading.
  // The next real mirror pass still uses the original simulation timer.
  if(prepareMirror&&!this.view.cockpit&&!this.walk.active){
   const viewport=this.view.mirror.viewport,old=viewport.clone();
   try{viewport.set(0,0,1,1);this.view.drawRear(this.scene)}
   finally{viewport.copy(old)}
  }
  await new Promise(resolve=>requestAnimationFrame(resolve));
 }
 tick(dt,render=true){
  const sim=this.sim,c=sim.car,r=this.renderer,view=this.view,jet=this.jet,p=sim.p;
  const winter=sim.winter,walk=this.walk.active,cockpit=!walk&&view.cockpit,time=sim.time+(walk&&this.walk.finale.active?this.walk.finale.age:0);
  jet.root.position.set(c.x+c.visualDx,c.bodyHeight+.008,c.z+c.visualDz);
  jet.root.rotation.set(c.bodyPitch,-c.heading,c.bodyRoll,'YXZ');
  c.winter=winter;c.time=time;c.engine=sim.engine;c.beam=this.beam;c.fogs=this.fogs;c.lights=c.beam>0;
  if(c.roofImpact){
   jet.damage(c.roofImpact);c.roofImpact=null
  }
  if(c.lastImpact){
   let hit=c.lastImpact.body;
   if(!hit){
    const {x,z,nx,nz,speed}=c.lastImpact,dx=x-c.x,dz=z-c.z,sn=Math.sin(c.heading),cs=Math.cos(c.heading);
    hit={x:cs*dx+sn*dz,y:.58,z:-sn*dx+cs*dz,impact:speed,nx:-cs*nx-sn*nz,nz:sn*nx-cs*nz};
   }
   jet.damage?.(hit);
   this.dropped=this.smoke.impact?.(hit.impact,Math.sign(hit.x))||false;
   c.lastImpact=null
  }
  jet.update(c,sim,dt);
  this.projectors.tick(c);this.finishLight.update(sim);
  const renderCars=sim.traffic.renderCars??sim.traffic.cars;
  const {legacy,draw:drawDistance,rearDraw}=sim.traffic.range;
  // Existing decoder queue still handles just one approaching actor beyond
  // the extended display range. Keep a margin in BOTH directions.
  // Outside the previous envelope show only a committed native road sector;
  // never place a car above missing pavement simply to extend the horizon.
  const anticipate=render&&dt>0&&(phone||desktopTier>0)&&!walk&&Math.abs(c.speed)>1;
  let next=null,nearest=Infinity;
  for(let i=0;i<renderCars.length;i++){
   const car=renderCars[i],obj=car.id===MAZDA_DONOR&&car.active?syncMazdaTrafficRoot(this,car,i):car.id===COROLLA_DONOR&&car.active?syncCorollaTrafficRoot(this,car,i):this.others[i];
   const gap=car.s-p.s,stationGap=Math.abs(gap),visibleRange=gap*(sim.traffic.travelSign??1)<0?rearDraw:drawDistance;
   const spatial=car.active?Math.hypot(car.x-c.x,car.z-c.z):Infinity;
   const native=this.world?.segments.get(Math.max(0,Math.floor(car.s/250)))?.g.visible===true;
   obj.visible=car.active&&(stationGap<Math.min(legacy,visibleRange)||spatial<Math.min(legacy,visibleRange)||stationGap<visibleRange&&native);
   if(!obj.visible){
    if(car.active&&stationGap>=legacy&&obj.userData.firstFleet&&
       (anticipate&&stationGap<visibleRange+105||this.nextFleet===obj&&stationGap<visibleRange+135)){
     if(this.nextFleet===obj){next=obj;nearest=0}
     else if(stationGap<nearest){next=obj;nearest=stationGap}
    }
    if(this.nextFleet!==obj)obj.userData.releaseFleet?.();
    if(!car.active)obj.userData.setDents?.(null);
    continue
   }
   if(this.nextFleet===obj)this.nextFleet=null;
   sim.traffic.position(car);
   obj.position.set(car.x,car.y+.009,car.z);
   obj.rotation.set(car.slope+(car.pitch||0),-car.h,car.roll||0,'YXZ');
   // Visual turn-signal cadence only: one deterministic 0.8 s cycle per actor, stable across LOD.
   const signal=car.turn||0,blink=signal&&((sim.time+car.id*.137)%.8)<.4?signal:0;
   obj.userData.setLights(car.braking,this.weather.cloud>.34||winter||this.light.dusk>.4||this.light.night>.24,blink,onTract(car.s));
   obj.userData.setDistance?.(Math.hypot(car.x-c.x,car.z-c.z),c.speed);
   // Keep the posed, inexpensive fallback until the actual mesh arrives.
   // Hiding it behind the decoder used to produce an avoidable late pop-in.
   obj.userData.setDents?.(car.dents);
   obj.userData.setTravel?.(car.distance??car.dir*car.s,car);
   obj.userData.setDoor?.(car.door||0);
   obj.userData.setWire?.(sim.route,car)
  }
  if(next!==this.nextFleet){
   this.nextFleet?.userData.releaseFleet?.();
   this.nextFleet=next;this.nextLinked=false;this.nextReflected=false;
   next?.userData.setDistance(drawDistance)
  }
  this.tramView.update(sim.trams.live,c);
  const here={...p,x:c.x,y:c.height,z:c.z};
  if(walk){
   this.walk.update(dt,this.camera);
   const v=this.walk.p;
   Object.assign(here,{x:v.x,y:v.h,z:v.z,s:v.s,d:v.d,bank:v.bank})
  }else view.update(sim,dt);
  this.entryCamera?.();
  const cine=walk&&this.walk.finale.active?this.walk.finale:null;
  // Two seconds of lookahead, in metres. Only warm assets, never extend simulation.
  this.camera.userData.parkLead=walk?0:Math.min(96,2*Math.abs(c.speed||0));
  this.world.update(here,time,sim.clock?.minute,this.camera,cine?.nativeTarget);
  // Ownership must see the real committed/visible native meshes of THIS
  // frame, not the previous sector/cell mask after a stream transition.
  cine?.scenery?.refreshNative?.();
  this.phone.tick(this,dt);
  const scenic=walk&&this.walk.finale.active&&this.walk.finale.viewPoint;
  // The trip clock, pending manual time change and weather remain the
  // player's. Let the sky settle during the three breaths, even on a
  // carried puff or a genuinely empty pack. The bench cut restores it.
  const filmDusk=cine?smooth(cine.age,1.4,cine.noSmoke?7.6:cine.newCigarette?25:18):0;
  // Leaving the film restores the actual trip light over the same
  // smooth 4.8 seconds as a manual clock seek, without seeking that clock.
  // A replay can carry the rest of this visual return, never reset it.
  if(!cine&&this.shoreDuskActive){
   const from=this.light.flightDusk||0;
   this.shoreDuskReturn=from>0?{from,age:0}:null
  }
  this.shoreDuskActive=!!cine;
  const returning=this.shoreDuskReturn;
  let carryDusk=0;
  if(returning){
   returning.age=Math.min(4.8,returning.age+Math.max(0,dt));
   carryDusk=returning.from*(1-smooth(returning.age,0,4.8));
   if(returning.age>=4.8)this.shoreDuskReturn=null
  }
  const returnWeight=(1-filmDusk)*carryDusk;
  this.light.flightDuskReturn=returnWeight;
  this.light.flightDuskReturnToken=returnWeight>0?returning:null;
  this.light.flightDusk=filmDusk+returnWeight;
  this.light.update(scenic||here,dt,this.camera,sim.clock?.minute,this.world);
  this.weather.update(this,dt);
  this.light.airForView(scenic||here,this.camera,!!(cine&&cine.lift!==null));
  this.smoke.update({dt,time,cockpit:walk?this.walk.first:cockpit,winter,mirror:false});
  this.sea.update(scenic||here,time,this.camera,!!scenic);
  this.voskhod.update(dt,winter,this.camera.position);
  this.fx?.update(c,{dt,time,winter,weather:this.weather,engine:sim.engine,cockpit,roughness:sim.route.surface(c.x,c.z).roughness});
  if(!render)return;
  r.info.reset();
  if(this.dive.render(this,here,time)){
   // Underwater rendering owns a different depth buffer: do not pick landmarks through water.
   const h=this.historyGuide;if(h){h.picker.forget(r);h.press=null;h.inside=false;h.setActive(null)}return
  }
  // The initial shadow depth target is allocated by the main pass. An
  // earlier reflection with autoUpdate off binds a non-shadow placeholder.
  const reflect=!r.shadowMap.enabled||this.light.sun.shadow.map;
  if(reflect){
   this.sea.reflect(this,dt);
   // Stagger the two oblique views at the shoreline.
   if(this.sea.shimmer.age!==0||!this.weather.puddles.ready)this.weather.puddles.draw(this);
  }
  // From here through the main draw, only cameras, masks and shadow
  // scheduling change. Propagate the full pose once, before masking the
  // cabin. Each pass still selects its own LOD and frustum.
  const shared=reflect&&cockpit&&this.scene.matrixWorldAutoUpdate;
  if(shared){
   this.scene.updateMatrixWorld();
   this.scene.matrixWorldAutoUpdate=false
  }
  const direct=phone||this.eco||this.style==="low"||this.compact&&this.style!=="high";
  try{
   if(reflect&&cockpit){
    const tier=this.style==='auto'?(phone?(this.constrained||this.quality<.85?2:1):desktopTier):this.style==='low'?2:this.style==='medium'?1:0;
    view.mirrors(this.scene,sim,tier===0?3:tier===1?1.5:1,shared&&!phone&&this.style==='low')
   }
   if(!phone)scheduleSun(this,dt);
   else if(this.renderer.shadowMap.enabled){
    this.light.sun.shadow.autoUpdate=false;
    const period=this.style==='high'?.032:this.style==='medium'?.09:this.quality<.85?.12:.066;
    const refresh=!dt||time<(this.sunTime??0)||time-(this.sunTime??-1)>=period;
    if(refresh){this.light.sun.shadow.needsUpdate=true;this.sunTime=time}
   }
   if(dt>0&&Math.abs(c.speed)>1&&!walk)this.tramView.prepare(p.s,r,this.camera,this.scene,direct||!this.film.ready?null:this.film.hdr);
   if(shared&&!phone&&this.style==='low'&&jet.kind==='web'&&!this.entryCamera&&
      (view.passenger||view.back||Math.abs(view.orbit)>.45)&&jet.driver.root.visible)drawLowCabin(this);
   else if(direct)r.render(this.scene,this.camera);
   else this.film.render(r,this.scene,this.camera,this.light,c.speed,cockpit,c,jet.root,this.motion);
  }finally{if(shared)this.scene.matrixWorldAutoUpdate=true}
  this.historyGuide?.draw(r,this.camera,direct||!this.film?.ready?null:this.film.hdr.depthTexture);
  // Only the already selected incoming body needs a second program on the
  // direct desktop path. Queue the linear reflection on a separate frame.
  const reflectNext=next&&this.nextLinked&&!this.nextReflected&&direct&&cockpit&&!phone;
  if(next&&(!this.nextLinked||reflectNext)&&next.userData.fleetLOD===2){
   if(reflectNext)this.nextReflected=true;
   else this.nextLinked=true;
   const body=next.children.find(o=>o.visible&&o.name.startsWith('fleet-r4/'));
   if(body&&r.extensions.has('KHR_parallel_shader_compile')){
    const old=r.getRenderTarget(),target=reflectNext?view.mirror:direct||!this.film.ready?null:this.film.hdr;
    if(old!==target)r.setRenderTarget(target);
    try{r.compile(body,reflectNext?view.rear:this.camera,this.scene)}
    finally{if(old!==target)r.setRenderTarget(old)}
   }
  }
 }
}
