import * as T from 'three';
import {monumentLight} from './night-lights.js';
import {timeOfDay} from './trip-clock.js';
import {mix,smooth} from './route.js';

// Blend two local linear HDRs in the sky dome instead of swapping the
// background at a road station. Day, twilight and moonlight are continuous.
const shader=`
uniform sampler2D daytime,evening;
uniform vec3 sun,moon;
uniform vec3 horizon;
uniform float angleDay,angleSet,dusk,night,brightness,solar;
varying vec3 ray;
float hash(vec2 p){
 vec3 t=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 t+=dot(t,t.yzx+33.33);return fract((t.x+t.y)*t.z);
}
void main(){
 vec3 n=normalize(ray);
 float u=atan(n.z,n.x)*.15915494+.5;
 float h=asin(clamp(n.y,-1.,1.))*.318309886;
 vec2 uv=vec2(fract(u-angleDay),clamp(h+.5,.02,.99));
 vec3 base=texture2D(daytime,uv).rgb;
 vec3 gold=texture2D(evening,vec2(fract(u-angleSet),uv.y)).rgb;
 vec3 col=mix(base,gold,dusk)*brightness;
 float dotSun=clamp(dot(n,sun),0.,1.);
 col+=mix(vec3(1.,.901,.731),vec3(1.,.41,.15),dusk)*solar*
  (pow(dotSun,91.)*.106+pow(dotSun,770.)*.38+smoothstep(.999957,.999992,dotSun)*9.);
 if(night>.001){
  float t=clamp(n.y,0.,1.);
  vec3 dark=mix(vec3(.022,.038,.078),vec3(.001,.0035,.012),sqrt(t));
  dark+=min(base,vec3(1.7))*vec3(.005,.009,.017);
  vec2 star=vec2(u*1480.,h*740.);
  float seed=hash(floor(star));
  float point=1.-smoothstep(.02,.295,length(fract(star)-.5));
  dark+=vec3(.74,.82,1.)*pow(seed,700.)*point*.89*smoothstep(.03,.46,t);
  float lunar=max(0.,dot(n,moon));
  dark+=vec3(.6,.79,1.)*(smoothstep(.99986,.99991,lunar)*1.46+pow(lunar,322.)*.124+pow(lunar,37.)*.032);
  col=mix(col,dark,night);
 }
 col=mix(horizon,col,smoothstep(-.085,.087,n.y));
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const warm=new T.Color(0xff9a62),lunar=new T.Color(0x9ebeff),darkFog=new T.Color(0x243454),twilight=new T.Color(0xe4a395);
const neutral=new T.Color(0xe4efff),blue=new T.Color(0x95b5fe);
const byLampDistance=(a,b)=>a.d-b.d;
export class DayCycle{
 constructor(light){
  this.light=light;
  const u=this.u={};
  for(const [k,v] of Object.entries({daytime:null,evening:null,sun:new T.Vector3(),moon:new T.Vector3(),
   horizon:light.scene.fog.color,angleDay:0,angleSet:0,dusk:0,night:0,brightness:1,solar:1}))u[k]={value:v};
  const sky=this.dome=new T.Mesh(new T.SphereGeometry(light.mobile?380:3410,48,22),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:u,fragmentShader:shader,
   vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
  }));
  sky.name='Небо · суточный свет';sky.frustumCulled=false;sky.renderOrder=-2900;
  sky.visible=false;light.scene.add(sky);
  this.lights=Array.from({length:light.mobile?1:light.compact?2:4},()=>{
   const p=new T.PointLight(0xffddab,0,24,1.72);light.scene.add(p);return p
  })
 }
 set(day,set){
  const u=this.u;
  u.daytime.value=day;u.evening.value=set;this.light.scene.environment=day
 }
 frame(minute,p,cam,world){
  const l=this.light,u=this.u,scene=l.scene,b=l.baseline;
  if(!b||!cam||!Number.isFinite(minute))return;
  const {az,elevation:e,day,night,sunset}=timeOfDay(minute,l.winter);
  const a=Math.cos(az),z=Math.sin(az),skyLight=l.winter?.735:.8;
  const solar=smooth(e,-.044,.086),low=smooth(e,-.055,.43);
  const intensity=.172+.828*day;
  const tint=sunset*(1-night);
  const moon=az+Math.PI;
  u.sun.value.set(a,e,z).normalize();
  u.moon.value.set(Math.cos(moon),Math.max(.14,-e),Math.sin(moon)).normalize();
  l.night=night;l.dusk=tint;l.solar=solar;l.dayFactor=intensity;
  // There is no shadow direction switch while direct light is visible.
  const orbit=az+Math.PI*night;
  l.direction.set(Math.cos(orbit),Math.max(.055,Math.abs(e)),Math.sin(orbit)).normalize();
  b.sun=solar*mix(1.78,l.winter?3.73:5.27,low)+.285*night;
  b.sunColor.setHex(l.winter?0xffe6cf:0xffe6c6).lerp(warm,sunset).lerp(lunar,night);
  b.hemi=(l.winter?1.26:1.04)*intensity*(1-tint*.24);
  b.sky=mix(skyLight,.73,tint)*(.124+.876*day);
  b.environment=(l.winter?.52:.4)*(.111+.889*day);
  b.fog.setHex(l.winter?0xcbd6e3:0xbacfe2).lerp(twilight,tint).lerp(darkFog,night);
  l.hemi.color.copy(neutral).lerp(blue,night);
  l.hemi.groundColor.setHex(0x948174).lerp(darkFog,night);
  l.sun.intensity=b.sun;l.sun.color.copy(b.sunColor);l.hemi.intensity=b.hemi;
  scene.fog.color.copy(b.fog);scene.environmentIntensity=b.environment;
  l.renderer.toneMappingExposure=mix(l.winter?.97:1.012,1.073,tint)+night*.162;
  this.dome.position.copy(cam.position);this.dome.visible=true;scene.background=null;
  u.brightness.value=b.sky;u.solar.value=solar;u.dusk.value=sunset;u.night.value=night;
  const turn=az-u.daytime.value.userData.sun;
  u.angleDay.value=turn/(Math.PI*2);u.angleSet.value=(az-u.evening.value.userData.sun)/(Math.PI*2);
  scene.environmentRotation.y=turn;
  this.street(world,p,1-smooth(e,-.045,.16))
 }
 street(world,p,k){
  if(!world)return;
  const list=this.lights;
  // A streamed bulb list is immutable after Scenery.segment commits it.
  // Preserve its insertion order (equal-distance lights must not trade slots).
  const near=this.streetNear??={x:NaN,z:NaN,sources:[],lengths:[],bulbs:[],pool:[],sorted:[]};
  const {sources,lengths,bulbs:local,pool,sorted:candidates}=near;
  let changed=false,sourceCount=0;
  const size=this.light.renderer.domElement.height*2.85;
  for(const {bulbs,g,shine} of world.segments.values()){
   if(shine){shine.points.visible=k>.001;shine.u.intensity.value=k;shine.u.size.value=size}
   if(k<=.001||!g.visible||!bulbs?.length)continue;
   if(sources[sourceCount]!==bulbs||lengths[sourceCount]!==bulbs.length){
    sources[sourceCount]=bulbs;lengths[sourceCount]=bulbs.length;changed=true
   }
   sourceCount++
  }
  if(sources.length!==sourceCount){
   sources.length=lengths.length=sourceCount;changed=true
  }
  // Refit only when the live sector set changes or the viewer moves beyond
  // the 16 m guard. The 64 m box contains every exact 48 m light below.
  if(changed||!(Math.abs(p.x-near.x)<=16&&Math.abs(p.z-near.z)<=16)){
   local.length=0;near.x=p.x;near.z=p.z;
   for(const rows of sources)for(const a of rows){
    if(Math.abs(a[0]-p.x)<=64&&Math.abs(a[2]-p.z)<=64)local.push(a)
   }
  }
  let count=0;
  for(const a of local){
   const d=(a[0]-p.x)**2+(a[2]-p.z)**2;
   if(d<48*48){
    const pt=pool[count]??={a:null,d:0};
    pt.a=a;pt.d=d;candidates[count++]=pt
   }
  }
  // Register once via the exact fire model, so culled/unloaded shores and
  // daylight never grow the scene's point-light/shader budget.
  const shore=k>.001&&world.segments.get(286)?.g;
  const fire=shore?.visible&&shore.userData.campEmitter;
  if(fire){
   const d=(fire[0]-p.x)**2+(fire[2]-p.z)**2;
   if(d<48*48){const pt=pool[count]??={a:null,d:0};pt.a=fire;pt.d=d;candidates[count++]=pt}
  }
  for(let i=count;i<candidates.length;i++)pool[i].a=null;
  candidates.length=count;
  candidates.sort(byLampDistance);
  // A contested slot goes dark continuously at equal distance. The ground
  // field still covers both lights, even with a one-slot phone pool.
  // Along the road the closest slot may reverse in only 1.5 m. Give
  // spaced poles a longer fade, while retaining full light for a pair
  // at one cross-section. Evaluate all competitors so a change of rank
  // cannot abruptly replace the fade itself.
  for(let j=0;j<list.length;j++){
   const lamp=list[j],pt=candidates[j];
   if(!pt){lamp.intensity=0;continue}
   const [x,y,z,old]=pt.a;
   const camp=pt.a[5]==='campfire';
   lamp.position.set(x,camp?y:y-.22,z);
   lamp.color.setHex(camp?0xff993e:old?0xffc583:0xffe2b9);
   // Warm falling light on pebble normals, bench and clothing; no glow decal,
   // transparent overdraw, shadow pass or separate lamp on economy devices.
   lamp.distance=camp?13.5:24;lamp.decay=camp?1.86:1.72;
   const d=Math.sqrt(pt.d);
   // Include the other currently lit sources, too. The Nth smallest
   // fade is continuous when second and third place trade positions.
   const weights=this.rankWeights??=new Float32Array(list.length);
   weights.fill(1);
   for(let i=0;i<candidates.length;i++){
    if(i===j)continue;
    const other=candidates[i],gap=Math.sqrt(other.d)-d;
    if(gap>=22)break;
    const dx=other.a[0]-x,dz=other.a[2]-z;
    const along=Math.abs(dx*(p.fx??0)+dz*(p.fz??0));
    const span=Math.min(22,48-d,Math.max(3,along*.7));
    let value=smooth(gap,0,span);
    for(let n=0;n<weights.length;n++)if(value<weights[n]){
     const tmp=weights[n];weights[n]=value;value=tmp
    }
   }
   const weight=weights[weights.length-1];
   if(camp){
    const t=performance.now()*.001;
    // Low-amplitude variation around a steady bed of coals, not a strobe.
    const flicker=1+.049*Math.sin(5.2*t)+.028*Math.sin(8.7*t+.4)+.015*Math.sin(12.1*t+1.1);
    lamp.intensity=k*34*flicker*(1-smooth(d,24,44))*weight
   }else lamp.intensity=k*(old?42:148)*(1-smooth(d,19,45))*weight
  }
  monumentLight(world.poi,k);
  const m=world.mats;
  m?.road?.userData.streetField?.(world,p,k);
  if(m)for(const v of [m.wood,m.old,m.modern])if(v?.userData.windowLight)v.userData.windowLight.value=k;
  if(m?.tree){m.tree.emissiveIntensity=1-.961*k;m.herb.emissiveIntensity=1-.942*k}
 }
}
