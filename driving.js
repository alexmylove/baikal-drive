import {angle,clamp,smooth,mix,FINISH,width} from './route.js';
import {atPump,nearestFuel,estimateFuel} from './fuel-stops.js';
import {TripClock} from './trip-clock.js';
import {CarPhysics,JETTA_ENGINES,highwayResponse} from './physics.js';
import {Traffic,boundaries,staticClear} from './traffic.js';
import {TramLine} from './landmarks-tram.js';
import {uphill,villageRoad,villagePoint,WHEEL_BAY,PIER,progress,inBay,hillAt} from './port-road.js';
import {Pilot} from './pilot.js';
import {IrkutskPilot} from './irkutsk-pilot.js';
import {waterAt,MAX_WATER_LEVEL} from './water-zones.js';

const intact=Object.freeze({severity:0,totaled:false,wheelMask:0,partMask:0});
export const STEP=1/120;
export const TANK=55;
export class Drive{
 constructor(route){
  this.clock=new TripClock();
  this.route=route;this.car=new CarPhysics();this.traffic=new Traffic(route);this.pilot=new Pilot(route);
  this.trams=new TramLine(route);this.traffic.setTrams(this.trams.live);
  this.assist=false;this.damageState=intact;
  this.start(0)
 }
 get irkutsk(){return this.automatic&&!!this._irkutsk}
 get totaled(){return this.damageState.totaled}
 setDamage(after,type){
  const before=this.damageState;
  this.damageState=after;
  this.car.wheelMask=after.wheelMask;
  this.car.crush=after.bodyDamage||0;
  if((type==='impact'||this.irkutsk)&&(after.totaled||after.wheelMask))this.automatic=false;
  if(!type||!globalThis.window||(!before.severity&&!after.severity))return;
  const lostWheels=after.wheelMask&~before.wheelMask;
  window.dispatchEvent(new CustomEvent('baikal:damage',{detail:{type,before,after,lostWheels}}));
  const award=kind=>window.dispatchEvent(new CustomEvent('baikal:damage-achievement',{detail:{kind}}));
  if(type==='impact'){
   if(lostWheels)award('wheel-detached');
   if(!before.totaled&&after.totaled)award('total')
  }
  if(type==='repair'&&before.totaled&&!after.severity)award('repaired-total')
 }
 get trafficDensity(){return this.traffic.density}
 setTrafficDensity(value){
  const previous=this.trafficDensity;
  this.traffic.setDensity(Number(value),this.p.s);
  if(!this.trafficDensity||!previous)this.resetTrams();
  return this.trafficDensity
 }
 resetTrams(){
  if(this.trafficDensity)this.trams.reset(this);
  else{
   this.trams.running=false;
   for(const v of this.trams.live)v.active=v.visible=false
  }
  this.traffic.setTrams(this.trams.live)
 }
 setSport(value){
  this.sport=!!value;this.car.engineSpec=this.sport?JETTA_ENGINES.sport:JETTA_ENGINES.tsi125
 }
 start(s=0,winter=false,resume=null,keepDamage=false){
  if(!keepDamage)this.setDamage(intact,null);
  this.setSport(resume?.sport);this.clock.reset(resume?.minute,resume?.rate,resume?.clockFade);
  this.route.winter=winter;
  this.completed=!!(resume?.hotelRoute&&resume.completed);
  this.fuel=clamp(Number.isFinite(resume?.fuel)?resume.fuel:18.5,0,TANK);
  this.time=resume?.time??0;
  this.travel=resume?.travel??0;
  this.automatic=false;this.arrived=false;this.engine=true;
  this.usedFuel=resume?.usedFuel??0;
  this.refills=resume?.refills??0;
  this.place(s,resume?.bay&&!resume.hotelRoute&&s>PIER-60&&s<=PIER+20?7.5:undefined);
  const spot=s>WHEEL_BAY?hillAt(s):resume?.hill;
  if(s>=71990&&Array.isArray(spot)&&Number.isInteger(spot[0])&&spot[0]>=0&&spot[0]<villageRoad.length-1&&Number.isFinite(spot[1]))
   this.placeHill(spot);
  if(resume?.bay&&this.completed&&this.parking)this.engine=false
  if(resume?.damage&&resume.engine===false)this.engine=false
 }
 place(s=0,d,keepTraffic=false){
  if(this.irkutsk)this.automatic=false;
  this._irkutsk=null;
  const r=this.route;
  s=clamp(s,0,WHEEL_BAY);
  const a=r.at(s,d??width(s).drive);
  r.station=s;this.car.reset(a.x,a.z,a.h);
  this.car.step(0,{winter:r.winter,brake:1},r.surface);
  this.p=r.past(a.x,a.z,s);
  if(!keepTraffic){this.traffic.reset(s);this.resetTrams()}
  this.pilot.reset();
  this.turn=0;this.reverse=false;this.reverseWait=0;this.idle=true;this.refueling=0;this.hit=0;
  this.engine=this.fuel>0;this.arrived=false;this.stopped=0;this.flooded=false;this.submerged=0;
 }
 placeHill([i,t]){
  const r=this.route,q=villagePoint(r,i,clamp(t,0,1));r.station=q.s;
  this.car.reset(q.x,q.z,q.h);this.car.step(0,{winter:r.winter,brake:1},r.surface);
  this.p=r.past(q.x,q.z,q.s);this.engine=this.fuel>0;this.reverse=this.flooded=this.automatic=false;this.submerged=0
 }
 recover(search=66){
  if(this.arrived||this.refueling)return false;
  const running=this.engine||this.flooded;
  const placed=()=>{
   this.engine=running&&this.fuel>0;
   this.setDamage(this.damageState,'recover');return true
  };
  const hill=uphill(this.route,this.p);
  if(hill&&!this.refueling){this.placeHill(hill);return placed()}
  const r=this.route,maximum=this.p.s>=PIER-12?WHEEL_BAY:PIER-24,s0=clamp(this.p.s,0,maximum);
  // Manual reset or reaching the edge of the height grid. Search for
  // a clear spot, without respawning traffic or skipping a red light.
  const vehicles=this.traffic.renderCars.concat(this.trams.live);
  for(let offset=0;offset<=search;offset+=3)for(const sign of [-1,1]){
   if(!offset&&sign===1)continue;
   const s=s0+offset*sign;
   if(s<0||s>maximum||r.signals.some(t=>Math.abs(t-s)<11||s0<t&&s>t-11))continue;
   const w=width(s),a=r.at(s,w.drive);
   if(!staticClear(r,a.x,a.z,a.h,a.y,.36))continue;
   let blocked=false;
   for(const v of vehicles){
    if(!v.active||Math.abs(v.s-s)>147)continue;
    const gap=s-v.s,side=Math.abs(v.d-width(v.s).drive);
    if(side>2.65&&!v.pass&&!v.dynamic)continue;
    const room=(v.len??15)*.5+4.81;
    const approach=v.dir*gap>0?v.speed:0;
    if(Math.abs(gap)<room+approach*.72+approach*approach/(r.winter?5.8:9.6)){
     blocked=true;break
    }
   }
   if(blocked)continue;
   this.place(s,w.drive,true);
   return placed()
  }
  return false
 }
 auto(state,irkutsk=false){
  if(this.flooded||this.car.overturned||this.arrived||this.refueling||state&&(this.fuel<=0||this.parking&&this.progress>=FINISH-2))return false;
  if(state&&irkutsk&&(this.totaled||this.damageState.wheelMask||!IrkutskPilot.canStart(this.route,this.car,this.p)))return false;
  this.pilot.reset();
  if(this.irkutsk)this.automatic=false;
  this._irkutsk=null;
  if(state){
   if(irkutsk)this._irkutsk=new IrkutskPilot(this.route,this.p,this.pilot.path);
   else if(!this.pilot.prepare(this.car,this.p))return false
  }
  this.automatic=state;this.engine=this.fuel>0;this.reverse=false;
  this.turn=0;this.idle=false;
  return true
 }
 get gas(){return atPump(this.p.s,this.p.d)}
 get nearestFuel(){return nearestFuel(this.p.s)}
 get requiredFuel(){return this.estimateFuel()}
 estimateFuel(s=this.progress,winter=this.winter){
  return estimateFuel(s,winter,this.route.wetness,this.route.snowfall,this.sport)
 }
 get progress(){return progress(this.p)}
 get parking(){return inBay(this.p)}
 // Actual planar speed, including reverse and side-slip; a stopped
 // autopilot can be parked too. The walker still needs a free supported door.
 get exitSpeed(){const c=this.car;return Math.max(Math.abs(c.speed),Math.hypot(c.vx,c.vz))*3.6}
 get canExit(){return !this.car.overturned&&!this.car._flight&&!this.flooded&&!this.refueling&&this.exitSpeed<5}
 get atPort(){return this.p.s>PIER-32||this.completed}
 park(){
  this.engine=false;this.automatic=false;this._irkutsk=null;this.pilot.reset();this.idle=true;this.arrived=true;
  this.turn=0;this.reverse=false;this.reverseWait=0;this.stopped=0;
  const c=this.car;
  c.vx=c.vz=c.speed=c.lateralSpeed=c.yawRate=c.throttle=0;c.brake=1
 }
 resumeDrive(ignite=true){
  this.arrived=false;this.idle=true;this.engine=ignite&&this.fuel>0;
  this.stopped=0;this.automatic=false;this.pilot.reset()
 }
 get stoppedAtLake(){return this.parking&&this.canExit&&Math.max(Math.abs(this.car.speed),Math.hypot(this.car.vx,this.car.vz))<.35}
 get winter(){return this.route.winter}
 saved(){
  return {hotelRoute:1,routeMetres:this.progress,hill:uphill(this.route,this.p),s:clamp(this.p.s,0,WHEEL_BAY),sport:this.sport,minute:this.clock.minute,rate:this.clock.speed,clockFade:this.clock.fade,completed:this.completed,bay:this.stoppedAtLake&&!this.engine,winter:this.winter,time:this.time,travel:this.travel,fuel:this.fuel,usedFuel:this.usedFuel,refills:this.refills}
 }
 interact(engineOnly=false){
  if(this.car.overturned)return '';
  if(Math.abs(this.car.speed)>.45)return 'stop';
  if(this.flooded)return 'water';
  if(this.refueling||this.arrived)return '';
  if(!engineOnly&&this.gas&&this.fuel<54.9){
   this.engine=false;this.automatic=false;this.idle=true;this.refueling=4;
   return 'fuel'
  }
  // The engine-only button and E agree at the final parking spot. A
  // completed player may switch off again after returning here, but merely
  // remaining seated with a stopped motor never retriggers this transition.
  if(this.stoppedAtLake&&(this.engine||!engineOnly&&!this.completed)){
   this.completed=true;
   this.park();
   return 'finish'
  }
  this.engine=this.fuel>0&&!this.engine;this.idle=true;this.automatic=false;
  return this.engine?'on':'off'
 }
 pedals(dt,keys){
  const car=this.car,p=this.p;
  let steer=keys.steer||0,throttle=keys.throttle||0,brake=keys.brake||0;
  if(this.automatic&&(throttle||brake||steer||keys.handbrake))this.auto(false);
  if(this.refueling||this.arrived||!this.engine){
   return {steer:0,throttle:0,brake:1,handbrake:1}
  }
  if(this.irkutsk){
   // Keep crossing traffic and trams. The arcade pilot checks each actual lane.
   const gap=this.traffic.side.gate(p.s,1,4.61);
   const command=this._irkutsk.drive(car,p,dt,this.traffic.renderCars,gap,0,this.traffic.trams);
   if(command)return command;
   this.auto(false);
   return {steer:0,throttle:0,brake:0,handbrake:0}
  }
  if(this.automatic){
   const {gap,speed}=this.traffic.lead(car,p,this.time);
   return this.pilot.drive(car,p,dt,gap,speed,this.traffic.renderCars)
  }
  if(throttle||brake)this.idle=false;
  if(throttle){this.reverse=false;this.reverseWait=0}
  // Reverse is a new intent from rest, never a by-product of a handbrake slide.
  if(brake&&!throttle&&!keys.handbrake&&Math.hypot(car.speed,car.lateralSpeed)<.18){
   this.reverseWait+=dt;
   if(this.reverseWait>.62)this.reverse=true
  }else if(!this.reverse)this.reverseWait=0;
  if(this.reverse&&brake&&!throttle){throttle=brake*.53;brake=0}
  // Crossing the centre on opposite lock must be at least as fast as
  // letting the rim spring back. Otherwise a quick correction feels stuck.
  // Discard any queued keyboard travel when releasing or reversing
  // at parking speed. Start the return at the actual column angle.
  if(!keys.analog&&this.turn*steer<=0&&Math.abs(car.speed)<10)
   this.turn=Math.sign(this.turn)*Math.min(Math.abs(this.turn),Math.abs(car.steer)/Math.max(.01,car.steerLimit));
  const rate=steer!==0?(keys.analog?6.2:steer*this.turn<0?6.1:2.55):4.9;
  const slew=dt*rate*(steer!==0?(keys.response??1):1)*(1+(keys.analog?.24:.205)*highwayResponse(car.speed));
  this.turn+=clamp(steer-this.turn,-slew,slew);
  let turn=this.turn;
  // With the optional assist enabled the steering wheel centres the nearest
  // lane only after the driver releases the wheel. The pedals stay manual.
  if(this.assist&&!this.reverse&&Math.abs(turn)<.09&&p.d>=width(p.s).c&&p.d<width(p.s).r+.2&&car.speed>2){
   const w=width(p.s),k=clamp(Math.round((w.drive-p.d)/(w.throughPitch??w.fw/w.n)),0,w.n-1);
   const v=Math.abs(car.speed),l=3.1+v*.78,q=width(p.s+l);
   const a=this.route.at(p.s+l,q.drive-(q.throughPitch?Math.min(k,q.n-1)*q.throughPitch:Math.min(k,q.n-1)*q.fw/q.n));
   const alpha=angle(Math.atan2(a.x-car.x,car.z-a.z)-car.heading);
   const wanted=Math.atan(2*(2.651+.0032*v*v)*Math.sin(alpha)/l);
   // At motorway speed the optional lane aid can trim a drift but
   // cannot steer a sharp bend in place of the driver. This never
   // changes manual lock, tyre grip or the separate automatic pilot.
   const cap=.74-.43*smooth(v*3.6,105,178);
   turn+=clamp(wanted/car.steerLimit,-cap,cap)*(1-smooth(Math.abs(turn),0,.09))
  }
  return {steer:turn,throttle,brake:this.idle?1:brake,handbrake:+!!keys.handbrake,reverse:this.reverse}
 }
 waterContact(dt){
  const c=this.car,base=c.contactBase??c.bodyHeight;
  // Never apply water resistance merely because a bridge crosses its map
  // footprint. The body must actually be below that body's surface level.
  if(!(base<MAX_WATER_LEVEL)){this.submerged=0;return}
  const zone=waterAt(this.route,this.p,c.x,c.z);
  const depth=zone?zone.level-base:0;
  if(!zone||zone.frozen||!(depth>0)){this.submerged=0;return}
  // Existing Listvyanka displacement and drag, now at each mapped water level.
  const fraction=smooth(depth,.015,1.27),f=c._flight;
  const resistance=Math.exp(-dt*fraction*(.76+.34*Math.hypot(c.vx,c.vz)));
  c.vx*=resistance;c.vz*=resistance;c.speed*=resistance;c.lateralSpeed*=resistance;c.yawRate*=resistance;
  const vy=f?f.vy:c._dy;
  const lift=dt*fraction*(6.3-1.42*vy*Math.abs(vy));
  if(f){f.vy+=lift;f.L.multiplyScalar(Math.exp(-dt*fraction*1.52))}
  else c._dy+=lift;
  this.submerged=depth>.59?this.submerged+dt:0;
  if(this.submerged>.22){
   this.flooded=true;this.engine=this.automatic=false;this.idle=true;this.reverse=false
  }
 }
 step(keys={},dt=STEP){
  const car=this.car,r=this.route;
  this.time+=dt;this.clock.step(dt);
  if(this.refueling>0){
   const f=Math.min(1,dt/this.refueling);
   this.fuel=mix(this.fuel,TANK,f);
   this.refueling=Math.max(0,this.refueling-dt);
   if(!this.refueling){this.fuel=TANK;this.engine=true;this.refills++}
  }
  if(this.trafficDensity)this.trams.update(dt,this);
  this.traffic.advance(dt,car,this.p,this.time);
  if(this.arrived)return;
  let controls=this.pedals(dt,keys);controls.winter=r.winter;controls.wetness=r.wetness;
  const before=car.distance;
  car.step(dt,controls,r.surface);
  if(this.irkutsk)this._irkutsk.slideStep(car,dt);
  this.travel+=car.distance-before;
  this.p=r.past(car.x,car.z,r.station);
  if(car.overturned)this.engine=this.automatic=false;
  const hit=Math.max(car.landingHit,this.traffic.collide(car,this.p),boundaries(r,car,this.p));
  if(hit>0){this.p=r.past(car.x,car.z,r.station);this.hit=Math.max(hit,this.hit)}
  // When far away, switch to the nearest mapped stretch. Avoid anchoring
  // the car to the original street while crossing a hairpin on dirt.
  if(this.p.dist>28&&(!this.checkGround||this.time>=this.checkGround)){
   const near=r.past(car.x,car.z);
   if(near.dist+1<this.p.dist)this.p=near;
   this.checkGround=this.time+.18
  }
  r.station=this.p.s;
  this.waterContact(dt);
  if(this.engine){
   // In-game litres per kWh, with idle losses, lift-off fuel cut and
   // richer mixture under boost. Integrate actual output after traction control.
   const kw=car.appliedPowerKW;
   const idle=(this.sport?.813:.74)*(1-smooth(car.rpm,1130,1560)*(1-smooth(car.throttle,.009,.057)));
   const rich=car.boost*car.throttle;
   const rate=(idle+kw*((this.sport?.364:.34)+.079*rich*rich))*(r.winter?1.115:1)/3600;
   this.fuel=Math.max(0,this.fuel-rate*dt);this.usedFuel+=rate*dt;
   if(this.fuel===0){this.engine=false;this.automatic=false}
  }
  if(this.automatic&&this.stoppedAtLake&&this.progress>FINISH-2.1){
   this.stopped+=dt;
   if(this.stopped>1.3){if(this.completed)this.auto(false);else this.interact()}
  }else this.stopped=0;
 }
}
