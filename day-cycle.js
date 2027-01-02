import * as T from 'three';
import {monumentLight} from './night-lights.js';
import {timeOfDay} from './trip-clock.js';
import {mix,smooth} from './route.js';

// Blend two local linear HDRs in the sky dome instead of swapping the
// background at a road station. Day, twilight and moonlight are continuous.
// Distinct east and west skies, in scene-linear light. At low solar altitudes,
// aerosol scattering warms the horizon, not the whole scene. The opposite sky
// retains its cool blue/violet contrast. Shared by the actual dome and water.
export const twilightPaletteSource=
`
 vec3 twilightPalette(vec3 n,vec3 sun,float dawn){
  float h=max(0.,n.y);
  vec2 groundDir=n.xz/max(length(n.xz),.001),solar=sun.xz/max(length(sun.xz),.001);
  float facing=dot(groundDir,solar);
  float warm=smoothstep(-.34,.9,facing);
  float amber=pow(max(0.,facing),3.2);
  float zen=smoothstep(.03,.78,h);
  float airy=smoothstep(.025,.35,h);
  float after=1.-smoothstep(-.12,.025,sun.y);
  vec3 zenith=mix(vec3(.047,.088,.205),vec3(.075,.145,.29),dawn);
  vec3 blueBand=mix(vec3(.14,.155,.29),vec3(.20,.25,.40),dawn);
  vec3 opposite=mix(vec3(.28,.225,.31),vec3(.35,.29,.39),dawn);
  // A rose belt above the shadow of the earth, fading into the blue dome.
  float belt=smoothstep(.055,.142,h)*(1.-smoothstep(.19,.41,h));
  vec3 rose=mix(vec3(.49,.155,.22),vec3(.50,.26,.33),dawn);
  vec3 horizon=mix(opposite,rose,warm*.78);
  vec3 gold=mix(vec3(1.05,.34,.095),vec3(.94,.49,.21),dawn);
  gold=mix(gold,mix(vec3(.75,.225,.105),vec3(.74,.37,.22),dawn),after*.56);
  horizon=mix(horizon,gold,amber*.94);
  vec3 result=mix(horizon,blueBand,airy);
  result=mix(result,mix(rose,blueBand,warm*.33),belt*(.26+warm*.14));
  result=mix(result,zenith,zen);
  float above=smoothstep(-.08,.16,sun.y);
  result+=vec3(.36,.15,.045)*amber*pow(max(0.,dot(n,sun)),13.)*above;
  return result*mix(1.,.51,after);
 }

 // The farewell is blue-violet overhead, lavender through the belt and
 // peach in the western glow. The same color grade drives both the dome
 // and the analytical fallback of the near/far water reflections.
 vec3 farewellPalette(vec3 color,vec3 n,vec3 sun,float film){
  float band=film*(1.-smoothstep(.055,.455,n.y));
  float west=pow(max(0.,dot(n,sun)),6.);
  color*=mix(vec3(1.),mix(vec3(1.09,.79,.99),vec3(1.12,.91,.94),west),band);
  color+=mix(vec3(.185,.020,.049),vec3(.132,.059,.065),west)*band;
  return color;
 }
`;
const twilightDetail=
`
 float airHash(vec2 p){
  vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
 }
 float airNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(airHash(i),airHash(i+vec2(1.,0.)),f.x),
   mix(airHash(i+vec2(0.,1.)),airHash(i+1.),f.x),f.y);
 }
 vec3 cloudVeil(vec3 n,vec3 sun,float dawn){
  // Sparse, curved wisps on a high horizontal layer; continuous in azimuth.
  // Fade at the horizon/zenith rather than introduce a noisy texture seam.
  vec2 p=n.xz/(.29+max(.0,n.y));
  p=mat2(.91,-.41,.41,.91)*p;
  vec2 uv=p*vec2(3.9,12.7);
  float soft=airNoise(uv+vec2(23.2,51.7));
  float curl=airNoise(uv*.52+vec2(13.9,19.1));
  float wisps=airNoise(uv*vec2(1.82,1.37)+vec2(.6,curl*1.72));
  float veil=smoothstep(.58,.8,soft*.66+wisps*.34);
  veil*=smoothstep(.05,.25,n.y)*(1.-smoothstep(.59,.93,n.y));
  float facing=smoothstep(-.18,.92,dot(n,sun));
  vec3 color=mix(vec3(.027,.009,.012),mix(vec3(.22,.071,.032),vec3(.19,.102,.069),dawn),facing);
  return veil*color;
 }
`;
const shader=`
uniform sampler2D daytime,evening;
uniform vec3 sun,moon;
uniform vec3 horizon;
uniform float angleDay,angleSet,dusk,night,brightness,solar,twilightAmount,dawn,flightDusk;
${twilightPaletteSource}
${twilightDetail}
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
 if(twilightAmount>.001){
  vec3 palette=twilightPalette(n,sun,dawn);
  // Keep the existing HDR's broad irregular structure; do not copy it or
  // exaggerate its hot pixels. Wisps are purely procedural and restrained.
  float textureTone=dot(min(gold,vec3(1.8)),vec3(.2126,.7152,.0722));
  palette*=.91+.16*smoothstep(.025,.64,textureTone);
  palette+=cloudVeil(n,sun,dawn);
  // A low band of backlit rose mist. Retain the cool zenith, the
  // direct amber core and the HDR structure seen through the belt.
  palette=farewellPalette(palette,n,sun,flightDusk);
  col=mix(col,palette,twilightAmount*.93);
 }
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
 col=mix(horizon,col,mix(smoothstep(-.085,.087,n.y),smoothstep(-.075,.028,n.y),twilightAmount));
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const warm=new T.Color(0xff9a62),lunar=new T.Color(0x9ebeff),darkFog=new T.Color(0x243454),twilight=new T.Color(0xe4a395);
const neutral=new T.Color(0xe4efff),blue=new T.Color(0x95b5fe);
const eveningAir=new T.Color(0xd597a6),mixedWarm=new T.Color(),mixedHaze=new T.Color();
const morning=new T.Color(0xffb77d),eveningWarm=new T.Color(0xff9870),roseHaze=new T.Color(0xd6acaf),dawnHaze=new T.Color(0xdac6ba),twilightBlue=new T.Color(0xc5d5fd);
const byLampDistance=(a,b)=>a.d-b.d;
function campIntensity(k,d){
 const t=performance.now()*.001;
 const flicker=1+.049*Math.sin(5.2*t)+.028*Math.sin(8.7*t+.4)+.015*Math.sin(12.1*t+1.1);
 return k*34*flicker*(1-smooth(d,24,44))
}
export class DayCycle{
 constructor(light){
  this.light=light;
  const u=this.u={};
  for(const [k,v] of Object.entries({daytime:null,evening:null,sun:new T.Vector3(),moon:new T.Vector3(),
   horizon:light.skyHaze??light.scene.fog.color,angleDay:0,angleSet:0,dusk:0,night:0,brightness:1,solar:1,twilightAmount:0,dawn:0,flightDusk:0}))u[k]={value:v};
  const sky=this.dome=new T.Mesh(new T.SphereGeometry(light.mobile?380:3410,48,22),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:u,fragmentShader:shader,
   // The desktop sky (3410 m) exceeds the mirrors' 2900 m far plane.
   // Cap sky depth only. Preserve oblique lake/puddle clipping and mobile GLSL.
   vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);'+
    (light.mobile?'':'if(projectionMatrix[0][2]==0.&&projectionMatrix[1][2]==0.)gl_Position.z=min(gl_Position.z,gl_Position.w);')+'}'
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
  const sky=timeOfDay(minute,l.winter),k=u.flightDusk.value=l.flightDusk||0;
  let {az,elevation:e,day,night,sunset}=sky;
  let solar=smooth(e,-.044,.086),low=smooth(e,-.055,.43);
  let twilightAmount=(1-smooth(e,.045,l.winter?.29:.38))*smooth(e,-.158,-.047);
  const dawn=sky.hour<12?1-k:0;
  if(k){
   // Blend the two light states instead of winding the clock through
   // midday or midnight. Use the short azimuth arc in both seasons.
   const end=timeOfDay(sky.down*60-11,l.winter),turn=end.az-az;
   const shortest=Math.atan2(Math.sin(turn),Math.cos(turn)),returning=l.flightDuskReturn||0;
   // Only the departing film's carried light can accompany a moving
   // manual clock. Keep its azimuth branch continuous until that weight
   // vanishes; a fresh replay's own goal still uses the original arc.
   if(returning>0){
    // A new return starts from the actual previous film blend, including
    // an interrupted replay. Unwrap only movement since that frame.
    const token=l.flightDuskReturnToken;
    const previous=token===this.returnToken?this.returnTurn:this.lastFilmTurn;
    const change=shortest-(this.lastShortest??shortest);
    const continuous=(previous??shortest)+Math.atan2(Math.sin(change),Math.cos(change));
    this.returnToken=token;this.returnTurn=continuous;
    const offset=shortest*(k-returning)+continuous*returning;
    az+=offset;this.lastFilmTurn=offset/k
   }else{
    this.returnToken=this.returnTurn=null;this.lastFilmTurn=shortest;
    az+=shortest*k
   }
   this.lastShortest=shortest;
   e=mix(e,end.elevation,k);day=mix(day,end.day,k);
   night=mix(night,end.night,k);sunset=mix(sunset,end.sunset,k);
   solar=mix(solar,smooth(end.elevation,-.044,.086),k);
   low=mix(low,smooth(end.elevation,-.055,.43),k);
   twilightAmount=mix(twilightAmount,1,k)
  }else this.returnToken=this.returnTurn=this.lastFilmTurn=this.lastShortest=null;
  const a=Math.cos(az),z=Math.sin(az),skyLight=l.winter?.735:.8;
  const intensity=.172+.828*day;
  const tint=sunset*(1-night);
  const moon=az+Math.PI;
  u.sun.value.set(a,e,z).normalize();
  u.moon.value.set(Math.cos(moon),Math.max(.14,-e),Math.sin(moon)).normalize();
  l.night=night;l.dusk=tint;l.solar=solar;l.dayFactor=intensity;l.twilightAmount=twilightAmount;l.dawn=dawn;
  // There is no shadow direction switch while direct light is visible.
  const orbit=az+Math.PI*night;
  l.direction.set(Math.cos(orbit),Math.max(.055,Math.abs(e)),Math.sin(orbit)).normalize();
  b.sun=solar*mix(1.78,l.winter?3.73:5.27,low)+.285*night;
  const tone=k?mixedWarm.copy(eveningWarm).lerp(morning,dawn):dawn?morning:eveningWarm;
  b.sunColor.setHex(l.winter?0xffe6cf:0xffe6c6).lerp(warm,sunset).lerp(tone,twilightAmount*sunset*.64).lerp(lunar,night);
  b.hemi=(l.winter?1.26:1.04)*intensity*(1-tint*.24);
  b.sky=mix(skyLight,.73,tint)*(.124+.876*day);
  b.environment=(l.winter?.52:.4)*(.111+.889*day);
  const haze=k?mixedHaze.copy(roseHaze).lerp(dawnHaze,dawn):dawn?dawnHaze:roseHaze;
  b.fog.setHex(l.winter?0xcbd6e3:0xbacfe2).lerp(twilight,tint).lerp(haze,twilightAmount*tint*.8).lerp(darkFog,night).lerp(eveningAir,k*.84);
  l.hemi.color.copy(neutral).lerp(twilightBlue,twilightAmount*.43).lerp(blue,night);
  l.hemi.groundColor.setHex(0x948174).lerp(darkFog,night);
  l.sun.intensity=b.sun;l.sun.color.copy(b.sunColor);l.hemi.intensity=b.hemi;
  scene.fog.color.copy(b.fog);scene.environmentIntensity=b.environment;
  l.renderer.toneMappingExposure=mix(l.winter?.97:1.012,1.073,tint)+night*.162;
  this.dome.position.copy(cam.position);this.dome.visible=true;scene.background=null;
  u.brightness.value=b.sky;u.solar.value=solar;u.dusk.value=sunset;u.night.value=night;u.twilightAmount.value=twilightAmount;u.dawn.value=dawn;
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
  let campPower;
  const fire=shore?.visible&&shore.userData.campEmitter;
  if(fire){
   const d=(fire[0]-p.x)**2+(fire[2]-p.z)**2;
   if(d<48*48){const pt=pool[count]??={a:null,d:0};pt.a=fire;pt.d=d;candidates[count++]=pt}
  }
  for(let i=count;i<candidates.length;i++)pool[i].a=null;
  candidates.length=count;
  // A phone has only one physical local-light slot. The final stairs' new
  // guide lamps can otherwise evict the separate campfire inside its bedding.
  // Reserve no extra light: smoothly favour the fire only within its immediate
  // sitting/walking pocket, giving the original ranking back before the stairs.
  const campBias=list.length===1&&fire?8.5*(1-smooth(Math.hypot(fire[0]-p.x,fire[2]-p.z),6,8.2)):0;
  const rank=pt=>Math.sqrt(pt.d)-(pt.a===fire?campBias:0);
  candidates.sort(campBias?(a,b)=>rank(a)-rank(b):byLampDistance);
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
   const camp=pt.a[5]==='campfire',guide=pt.a[5]==='stair-guide';
   lamp.position.set(x,camp?y:y-.22,z);
   lamp.color.setHex(camp?0xff993e:old?0xffc583:0xffe2b9);
   // Warm falling light on pebble normals, bench and clothing; no glow decal,
   // transparent overdraw, shadow pass or separate lamp on economy devices.
   lamp.distance=camp?13.5:guide?4.8:24;lamp.decay=camp?1.86:1.72;
   const d=Math.sqrt(pt.d);
   // Include the other currently lit sources, too. The Nth smallest
   // fade is continuous when second and third place trade positions.
   const weights=this.rankWeights??=new Float32Array(list.length);
   weights.fill(1);
   for(let i=0;i<candidates.length;i++){
    if(i===j)continue;
    const other=candidates[i],gap=campBias?rank(other)-rank(pt):Math.sqrt(other.d)-d;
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
    // Low-amplitude variation around a steady bed of coals, not a strobe.
    campPower=campIntensity(k,d);
    lamp.intensity=campPower*weight
   }else lamp.intensity=k*(guide?8:old?42:148)*(1-smooth(d,19,45))*weight
  }
  monumentLight(world.poi,k);
  const m=world.mats;
  m?.road?.userData.streetField?.(world,p,k);
  const campReceiver=m?.campTurf?.userData.campReceiver;
  if(campReceiver){
   const active=list.length===1&&fire;
   const power=active?(campPower??campIntensity(k,Math.sqrt((fire[0]-p.x)**2+(fire[2]-p.z)**2))):0;
   campReceiver(active,power)
  }
  if(m)for(const v of [m.wood,m.old,m.modern])if(v?.userData.windowLight)v.userData.windowLight.value=k;
  if(m?.tree){m.tree.emissiveIntensity=1-.961*k;m.herb.emissiveIntensity=1-.942*k}
 }
}
