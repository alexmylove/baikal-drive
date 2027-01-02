import * as T from 'three';
import {desktopTier,desktopEco} from './desktop-quality.js';
import {rng,clamp,smooth,mix} from './route.js';
import {GlassContact} from './glass-contact.js';
import {Windshield} from './windshield.js';
import {Puddles} from './puddles.js';
const mobile=typeof document!=='undefined'&&document.documentElement.hasAttribute('data-mobile');
// Existing covered passages on the route; glass and pedestrian sky can be in different ones.
const rainRoof=s=>(s>2878&&s<2886||s>2892&&s<2901||s>502&&s<510)?.1:1;
const drift=(a,b,k,dt)=>Math.abs(a-b)<.002?b:mix(a,b,1-Math.exp(-dt*k));
const U=o=>Object.fromEntries(Object.entries(o).map(([k,value])=>[k,{value}]));
const grey=new T.Color(0x9caab5),winterGrey=new T.Color(0xc3cdd5),dark=new T.Color(0x788897);
const white=new T.Color(0xdce9ff),cool=new T.Color(0xc5d7e6);
const weatherSky=`
uniform float overcast,storm,time,flash,snow,night;
uniform vec3 horizon,bolt;
varying vec3 dir;
float rand(vec2 p){
 vec3 q=fract(p.xyx*vec3(.103,.109,.097));q+=dot(q,q.yzx+19.161);
 return fract(q.z*(q.x+q.y));
}
float noise2(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(rand(i),rand(i+vec2(1.,0.)),f.x),mix(rand(i+vec2(0.,1.)),rand(i+1.),f.x),f.y);
}
float clouds(vec2 p){
 float s=0.,a=.53;
 for(int k=0;k<${mobile?3:6};k++){
  s+=a*noise2(p);p=mat2(1.7,-1.34,1.34,1.7)*p+13.23;a*=.482;
 }
 return s;
}
void main(){
 vec3 n=normalize(dir);
 float h=max(.01,n.y),edge=smoothstep(-.06,.27,h);
 vec2 p=n.xz*(1.72/(.07+h))+vec2(time*.013,-time*.0035);
 float low=clouds(p);
 float high=clouds(.46*p+vec2(0.,low*2.+time*.011));
 float v=smoothstep(.22,.91,low*.47+high*.73);
 vec3 c=mix(vec3(.067,.098,.135),vec3(.43,.48,.56),v);
 c*=mix(1.,.51,storm);
 c=mix(c,vec3(.41,.44,.47)+.28*v,.67*snow);
 c=mix(horizon,c*mix(vec3(1.),vec3(.023,.037,.081),night),edge*.96);
 if(flash>.001){
  float t=dot(n,bolt);
  c+=vec3(.57,.71,1.)*flash*(.26+2.35*pow(max(0.,t),8.))*(.36+v);
  if(t>.85&&n.y<.46&&n.y>0.){
   float crack=dot(n.xz,vec2(bolt.z,-bolt.x))+.12*(n.y-.16)+.035*(noise2(vec2(6.11,n.y*20.))-.5)+.011*(noise2(vec2(73.,n.y*123.))-.5);
   float path=exp(-abs(crack)*844.)*4.6+exp(-abs(crack)*90.)*.43;
   c+=vec3(.7,.82,1.)*path*smoothstep(.41,.98,flash)*(1.-smoothstep(.2,.44,h));
  }
 }
 gl_FragColor=vec4(c,overcast);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`;
const fallVertex=`
 attribute float seed;attribute vec2 corner;
 uniform vec2 flurry;
 uniform float time,snow,rain,storm,roof,ground;
 uniform vec3 velocity;
 uniform mat4 bodyFromWorld;
 uniform vec4 lampMask,cone;
 varying vec2 uvp;varying float alpha,flake,lit,spin;
 float beam(vec3 p,float side){
  vec3 q=p-vec3(side*.677,.71,-2.031);
  float z=-q.z;
  if(z<.01)return 0.;
  float high=cone.w;
  vec2 slope=q.xy/max(.14,z)-vec2(side*cone.z,-cone.x);
  float r=length(slope)/cone.y;
  float cutoff=1.-smoothstep(.006,.038,q.y/z-.032*smoothstep(.03,.37,slope.x/cone.y));
  // The headlamps and snow share the projected cutoff. A small fraction
  // of the light scatters above the boundary of the dipped beam.
  float gain=mix(.075+.925*cutoff,1.,high);
  return gain*(1.-smoothstep(.27,1.08,r))*(1.9+1.6*high)/(1.+.017*z*z);
 }
 float fogBeam(vec3 p,float signX){
  vec3 q=p-vec3(signX*.693,.36,-2.073);
  float z=-q.z;
  if(z<.01)return 0.;
  vec2 d=q.xy/max(.19,z)-vec2(signX*.287,-.112);
  return 1.77*(1.-smoothstep(.16,1.01,length(d*vec2(1.,4.7))))/(1.+.057*z*z);
 }
 void main(){
  flake=step(.51,seed);float amount=mix(rain,snow,flake);
  vec3 air=vec3(2.+storm*3.1,-7.2-6.1*seed,-1.8);
  if(flake>.5)air=vec3(1.38+seed*.82,-.79-seed*1.1,-.92);
  vec3 p=position+air*time;
  if(flake>.5){
   float a=time*2.7+seed*62.,b=time*2.1+seed*53.;
   p.xz+=vec2(sin(a),cos(b))*.3;
   air.xz+=vec2(.81*cos(a),-.63*sin(b));
  }
  const vec3 volume=vec3(38.,14.,38.);
  p=mod(p-cameraPosition+vec3(19.,4.,19.),volume)-vec3(19.,4.,19.);
  float d=length(p);
  vec3 local=(bodyFromWorld*vec4(cameraPosition+p,1.)).xyz;
  // No particles inside the shell, through the bonnet, or in the space
  // where smaller simulated grains actually collide with the glass.
  // Reuse a small fraction of snow quads for near powder during a slide.
  // Both banks decay independently. All centres stay outside the bonnet.
  float puff=-1.;
  if(seed>.967&&snow>.001){
   float side=seed>.9835?1.:-1.;
   float strength=side>0.?flurry.y:flurry.x;
   float t=fract(position.z+time*(1.9+.9*fract(position.x)));
   if(strength>.005+.58*fract(position.z*1.14)){
    vec3 bank=vec3(side*(.99+1.55*fract(position.y)+.43*t),
      .83+.48*t+.95*fract(position.z*2.7),-4.39+2.01*t+.61*fract(position.x));
    p+=(bank-local)*mat3(bodyFromWorld);
    local=bank;d=length(p);
    puff=strength*smoothstep(0.,.26,t)*(1.-smoothstep(.53,1.,t));
   }
  }
  float hull=max(max(abs(local.x)-.96,abs(local.z-.12)-2.36),local.y-1.51);
  float mask=smoothstep(.74,1.63,d)*(1.-smoothstep(14.,19.,d))*smoothstep(-.16,.045,hull);
  // Let the near stream continue over the bonnet. Its centre stays
  // outside the windscreen. The final centimetres use triangle contacts.
  float forward=smoothstep(1.34,2.1,-local.z)*(1.-smoothstep(3.,6.,-local.z));
  float nearSnow=flake*forward*smoothstep(.94,1.22,local.y)*(1.-smoothstep(.88,1.93,abs(local.x)));
  mask=max(mask,nearSnow*smoothstep(.71,1.17,d));
  mask*=smoothstep(-.12,.06,p.y+cameraPosition.y-ground);
  spin=seed*53.+time*(.61+seed*.71);
  lit=lampMask.x*beam(local,-1.)+lampMask.y*beam(local,1.)+lampMask.z*fogBeam(local,-1.)+lampMask.w*fogBeam(local,1.);
  vec4 v=viewMatrix*vec4(cameraPosition+p,1.);
  vec3 u=mat3(viewMatrix)*(air-velocity);
  vec2 slope=u.xy-u.z*v.xy/min(-.95,v.z);
  // corner.x follows b, corner.y follows a. Keep the quad front-facing.
  vec2 a=normalize(slope+vec2(.0001)),b=vec2(a.y,-a.x);
  float l=mix(clamp(length(slope)*.0065,.027,.31),.008+.01*seed+min(.045,length(slope)*.00168),flake);
  float w=mix(.0026+d*.00029,.004+.009*seed+d*.00061,flake);
  w*=1.+.32*nearSnow;
  l=mix(l,min(l,w*2.7),flake*forward);
  if(puff>=0.){
   w+=puff*(.014+.034*fract(position.y*3.3));
   l=mix(l,w*1.14,puff);
   mask*=.36*puff;spin=-1.;
  }
  v.xy+=a*l*corner.y+b*w*corner.x;
  uvp=corner;alpha=mask*amount*mix(.36,.79,flake)*roof;
  gl_Position=projectionMatrix*v;
 }
`;
const fallFragment=`
 varying vec2 uvp;varying float alpha,flake,lit,spin;uniform float flash;
 void main(){
  float q=dot(uvp,uvp);
  if(flake>.5&&alpha>.12&&spin>=0.){
   float a=atan(uvp.y,uvp.x+.00001)+spin;
   q*=1.+.26*cos(6.*a)+.107*sin(12.*a+spin);
  }
  float v=alpha*(1.-smoothstep(.067,1.,q));
  if(v<.002)discard;
  vec3 c=mix(vec3(.39,.5,.68),vec3(.72,.805,.92),flake)+flash*.43;
  c+=vec3(1.,.817,.58)*lit*mix(.76,1.86,flake);
  gl_FragColor=vec4(c,min(.95,v*(1.+lit*.48)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
`;
function precipitation(u,compact){
 const g=new T.BufferGeometry(),pts=[],idx=[],corner=[],values=[],r=rng(27818),n=mobile?3600:compact?7600:16500;
 for(let i=0;i<n;i++){
  const a=[r()*38,r()*14,r()*38],s=r(),k=i*4;
  for(let j=0;j<4;j++){pts.push(...a);values.push(s)}
  corner.push(-1,1,-1,-1,1,-1,1,1);idx.push(k,k+1,k+2,k,k+2,k+3)
 }
 for(let [key,data,len] of [['position',pts,3],['seed',values,1],['corner',corner,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,len));
 g.setIndex(idx);
 const o=new T.Mesh(g,new T.ShaderMaterial({vertexShader:fallVertex,fragmentShader:fallFragment,transparent:true,depthWrite:false,uniforms:u}));
 o.frustumCulled=false;o.renderOrder=5;o.name='Осадки';return o
}
export class Weather{
 constructor(scene,jet,compact){
  this.u=U({night:0,bodyFromWorld:new T.Matrix4(),lampMask:new T.Vector4(0,0,0,0),cone:new T.Vector4(),time:0,overcast:0,storm:0,snow:0,rain:0,flash:0,roof:1,ground:0,bolt:new T.Vector3(),velocity:new T.Vector3(),horizon:new T.Color()});
  this.u.flurry={value:new T.Vector2()};
  this.sky=new T.Mesh(new T.SphereGeometry(2900,38,19),new T.ShaderMaterial({uniforms:this.u,
   vertexShader:`varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);${mobile?'gl_Position.z=gl_Position.w;':''}}`,
   fragmentShader:weatherSky,side:T.BackSide,depthWrite:false,transparent:true}));
  this.sky.name='Облачность';this.sky.renderOrder=-271;this.sky.frustumCulled=false;
  this.fallRoof={value:1};
  this.particles=precipitation({...this.u,roof:this.fallRoof},compact);
  scene.add(this.sky,this.particles);
  this.glass=new Windshield(jet);this.contact=new GlassContact(jet.body);
  this.contact.mesh.material.uniforms.glintTint=this.glass.u.glintTint;
  this.puddles=new Puddles(compact);
  this.rand=rng(2525);
  this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  this.elapsed=0;this.next=Infinity;this.since=99;
  this.set('sun',true)
 }
 set(kind,instant=false){
  if(this.kind!==kind||instant){
   this.next=kind==='storm'?this.elapsed+3.1:Infinity;
   this.since=99;this.soundAt=Infinity;this.thunder=0;
  }
  this.kind=kind;
  if(instant){
   this.u.flurry.value.set(0,0);
   this.rain=kind==='rain'?.7:+(kind==='storm');
   this.snow=+(kind==='snow');this.storm=+(kind==='storm');
   this.wet=this.rain;this.cloud=+(kind!=='sun');
   this.glass.reset();this.contact.reset();this.puddles.reset()
  }
 }
 // Sample the day cycle's existing local lights once for all glass surfaces.
 moisture(L,c,dt,snow,cockpit,body){
  const tint=this.glass.u.glintTint.value,lamps=L.cycle?.lights;
  const night=L.night||0;
  tint.setRGB(.91-.34*night,.96-.25*night,1.-.08*night);
  if(lamps&&night>.001){
   const e=body.matrixWorld.elements;
   let r=0,g=0,b=0,w=0;
   for(let i=0;i<lamps.length;i++){
    const a=lamps[i];if(!a.visible||a.intensity<=0)continue;
    const d2=(a.position.x-e[12])**2+(a.position.y-e[13])**2+(a.position.z-e[14])**2;
    const k=a.intensity*Math.max(0,1-d2/(a.distance*a.distance))**2/(18+d2);
    r+=k*a.color.r;g+=k*a.color.g;b+=k*a.color.b;w+=k
   }
   const gain=1/(.37+w);
   tint.setRGB((.37*tint.r+1.86*r)*gain,(.37*tint.g+1.86*g)*gain,(.37*tint.b+1.86*b)*gain)
  }
  const bank=this.u.flurry.value,side=c.lateralSpeed||0;
  if(!cockpit||snow<.01||dt>.16){bank.set(0,0);return}
  const powder=smooth(Math.abs(c.speed),4,10)*smooth(Math.abs(side),.82,2.7);
  bank.x=drift(bank.x,side<0?powder:0,side<0?14:6,dt);
  bank.y=drift(bank.y,side>0?powder:0,side>0?14:6,dt)
 }
 update(stage,dt){
  this.elapsed+=dt;
  const {sim,light:L,camera:cam,view}=stage,{p,car:c}=sim,t=this.elapsed,u=this.u;
  this.storm=drift(this.storm,+(this.kind==='storm'),.96,dt);
  this.rain=drift(this.rain,this.kind==='rain'?.74:+(this.kind==='storm'),1.46,dt);
  this.snow=drift(this.snow,+(this.kind==='snow'),1.26,dt);
  this.cloud=drift(this.cloud,+(this.kind!=='sun'),1.01,dt);
  this.wet=drift(this.wet,this.rain,this.wet>this.rain?.119:.612,dt);
  // The sky clears for the flight only. Keep the saved weather, the
  // ground and the tyre model on the actual trip conditions.
  const air=1-(L.flightDusk||0),wet=this.wet;
  const rain=this.rain*air,snow=this.snow*air,storm=this.storm*air,cloud=this.cloud*air;
  const close=rainRoof(p.s);
  this.since+=dt;
  // Finish any visible strike, but defer the next one until the player
  // returns. No new flash during the shot or on the first frame back.
  if(stage.walk?.finale?.active)this.next+=dt;
  if(t>=this.next){
   const ang=c.heading+(this.rand()-.5)*1.62;
   u.bolt.value.set(Math.sin(ang),.126,-Math.cos(ang)).normalize();
   this.next=t+8.81+this.rand()*19.7;
   this.since=0;this.strike=.43+.53*this.rand();
   this.soundAt=t+.93+(1-this.strike)*4.08
  }
  this.thunder=0;
  if(t>=this.soundAt){this.thunder=this.strike;this.soundAt=Infinity}
  const age=this.since;
  const flash=(this.reduced?.07:1)*storm*(Math.exp(-age*8.6)+.34*Math.exp(-age*1.91));
  u.flash.value=flash;
  const base=L.baseline,scene=L.scene;
  L.overcast=cloud;L.storm=storm;
  const night=L.night??0,shade=L.dayFactor??1;
  u.night.value=night;if(L.cycle)L.cycle.u.solar.value=(L.solar??1)*(1-cloud);
  L.sun.intensity=base.sun*(1-cloud*.89)+flash*2.62;
  L.sun.color.copy(base.sunColor).lerp(white,cloud);
  L.hemi.intensity=mix(base.hemi,(1.79+snow*.14-storm*.77)*shade,cloud)+flash*1.27;
  scene.environmentIntensity=mix(base.environment,(.46-.19*storm)*shade,cloud)+flash*.17;
  scene.backgroundIntensity=mix(base.sky,.53,cloud);
  scene.fog.color.copy(base.fog).lerp(u.horizon.value.copy(grey).lerp(winterGrey,smooth(this.snow,.2,.8)),cloud*shade).lerp(dark,storm*shade).lerp(cool,Math.min(.62,flash*.47));
  scene.fog.density+=.0015*cloud+.0024*storm+.0026*snow;
  u.horizon.value.copy(scene.fog.color);
  u.time.value=t;u.snow.value=snow;u.storm.value=storm;u.rain.value=rain;
  u.overcast.value=cloud;u.roof.value=close;
  // On foot the camera can be far below the parked road (e.g. the lake).
  // Clip at the current support or open-water surface, never the lake bed.
  const foot=stage.walk?.active&&stage.walk.mode==='walk'?stage.walk.p:null;
  this.fallRoof.value=foot&&Number.isFinite(foot.s)?rainRoof(foot.s):close;
  u.ground.value=foot&&Number.isFinite(foot.h)?Math.max(foot.h,foot.waterLevel??foot.h):p.y;
  u.velocity.value.set(c.vx,Math.sin(c.slopePitch)*c.speed,c.vz);
  stage.jet.body.updateWorldMatrix(true,false);
  u.bodyFromWorld.value.copy(stage.jet.body.matrixWorld).invert();
  this.moisture(L,c,dt,snow,view.cockpit&&!stage.walk?.active,stage.jet.body);
  u.lampMask.value.copy(stage.projectors.beamMask);u.cone.value.copy(stage.projectors.cone);
  this.sky.position.copy(cam.position);this.sky.visible=cloud>.001;
  this.particles.visible=rain+snow>.01;
  // Randomized precipitation quads are independent. Limit only the visual
  // draw range; windshield drops, weather, road grip and sound stay intact.
  const precip=this.particles.geometry;
  precip.setDrawRange(0,desktopTier===2?Math.min(precip.index.count,6*(desktopEco?2100:4000)):desktopTier===1?Math.min(precip.index.count,6*7500):precip.index.count);
  sim.route.wetness=wet;sim.route.snowfall=this.snow;
  this.glass.update({dt,time:t,rain:rain*close,snow:snow*close,storm,speed:c.speed,cockpit:view.cockpit&&!stage.walk?.active,engine:sim.engine});
  const tier=mobile||stage.eco||stage.style==='low'||stage.compact&&stage.style!=='high'?2:
   stage.style==='medium'?1:desktopTier;
  this.contact.update(stage,dt,tier);
  this.puddles.update(stage,dt,t,wet,storm);
 }
}
