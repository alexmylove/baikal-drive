import * as T from 'three';
import {desktopTier} from './desktop-quality.js';
import {smooth} from './route.js';
import {playerShadow} from './player-shadow.js';

const players=new WeakSet();
export function bindPlayerShadow(renderer,scene,sun){
 return playerShadow(renderer,scene,sun,scene.children.find(o=>players.has(o)))
}

// A sun depth map follows the camera. Blend its PCF result to unshadowed
// daylight over the outer 12%, instead of clipping the projected rectangle.
// The pinned Three.js build divides by w before the return. Leave spot,
// point, VSM and basic depth lookups untouched.
const end='return mix( 1.0, shadow, shadowIntensity );';
const source=T.ShaderChunk.shadowmap_pars_fragment;
const pcf=source.indexOf('float getShadow( sampler2DShadow');
const at=source.indexOf(end,pcf);
if(pcf>=0&&at>pcf&&!source.includes('sunBorder')){
 T.ShaderChunk.shadowmap_pars_fragment=source.slice(0,at)+`
  vec2 sunBorder = min(shadowCoord.xy, 1.0-shadowCoord.xy);
  float mask = shadowCoord.w == 1.0 ? smoothstep(.003,.12,min(sunBorder.x,sunBorder.y)) : 1.0;
  return mix(1.0, shadow, shadowIntensity * mask);`+source.slice(at+end.length)
}

// The contact patch is a ground receiver. Cancel the body's rotation and
// vertical travel, then fit the road plane through the four tyre samples.
export function groundContact(root,shade){
 players.add(root);
 const slope=new T.Quaternion(),inverse=new T.Quaternion(),e=new T.Euler();
 const flat=new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,0));
 shade.material=shade.material.clone();
 return c=>{
  const height=c.heave||0;
  shade.visible=!c.overturned&&height<.41;
  if(!shade.visible)return;
  inverse.copy(root.quaternion).invert();
  slope.setFromEuler(e.set(c.slopePitch,-c.heading,c.slopeRoll,'YXZ'));
  shade.quaternion.copy(inverse).multiply(slope).multiply(flat);
  shade.position.set(0,.018-height,0).applyQuaternion(inverse);
  shade.material.opacity=.67*(1-smooth(height,.026,.41))*(1-smooth(Math.abs(c.roll),.28,1.14))
 }
}

// At an intersection a stopped driver can still see moving NPC shadows.
// Spend another High world-depth pass only when a visible nearby car has
// moved roughly a shadow texel since the last pass. Cheaper profiles and
// walking keep their existing budgets.
function movingNearCaster(stage,c,gap,s){
 if(desktopTier!==0||stage.compact||stage.walk?.active||gap<=0||stage.style!=='high'&&stage.style!=='auto')return false;
 const traffic=stage.sim.traffic,cars=traffic?.renderCars??traffic?.cars,objects=stage.others;
 if(!cars||!objects)return false;
 const texel=.75*(s.camera.right-s.camera.left)/s.mapSize.x,limit=texel*texel;
 for(let i=0;i<cars.length;i++){
  const v=cars[i];if(!v.active||!objects[i]?.visible)continue;
  const dx=v.x-c.x,dz=v.z-c.z;if(dx*dx+dz*dz>42*42)continue;
  const speed=v.speed||0,vx=v.vx||0,vz=v.vz||0;
  if(Math.max(speed*speed,vx*vx+vz*vz)*gap*gap>limit)return true
 }
 return false
}

// Keep the cached world texture and its shadow matrix together.
export function scheduleSun(stage,dt){
 const sun=stage.light.sun,s=sun.shadow,c=stage.sim.car,sky=stage.weather;
 const t=stage.sim.time;
 s.radius=2.45+1.6*sky.cloud;
 s.intensity=.93-.35*sky.cloud;
 s.autoUpdate=false;
 const gap=t-(stage.sunTime??-100);
 const moved=Math.abs(c.x-stage.sunX)+Math.abs(c.z-stage.sunZ)>.026;
 const budget=stage.style==='low'||stage.style==='auto'&&(stage.compact||stage.slowDesktop);
 if(budget&&s.map&&dt>0&&gap>=0&&gap<(stage.eco?.21:desktopTier===2?.14:desktopTier===1?.095:stage.slowDesktop?1/15:1/24)&&Math.hypot(c.x-stage.sunX,c.z-stage.sunZ)<(desktopTier===2?4.8:3.3))return;
 // Only when the Jetta has its own layer. Keep the high preset and the
 // fallback renderer on their original schedule for other moving casters.
 if(!budget&&desktopTier===1&&stage.light.playerShadow&&s.map&&dt>0&&
    gap>=0&&gap<.031&&Math.hypot(c.x-stage.sunX,c.z-stage.sunZ)<2)return;
 if(!s.map||dt===0||gap<0||moved||Math.abs(c.speed)>1||Math.abs(c.roll)>.05||
    Math.abs(c.heave)>.02||Math.abs(c.yawRate)>.03||gap>=(sky.cloud>.75?.045:.031)||
    !budget&&movingNearCaster(stage,c,gap,s)){
  s.needsUpdate=true;stage.sunTime=t;stage.sunX=c.x;stage.sunZ=c.z
 }
}
