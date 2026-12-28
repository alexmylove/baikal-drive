import * as T from 'three';
import {Puddles,wetUniforms} from './puddles.js';
import {clamp,smooth,mix} from './route.js';
const mobile=typeof document!=='undefined'&&document.documentElement.hasAttribute('data-mobile');
import {desktopTier} from './desktop-quality.js';
function surfaceMesh(n){const geo=new T.PlaneGeometry(2,2,n,n);geo.rotateX(-Math.PI/2);
 const a=geo.attributes.position,expand=x=>x*(36+80*x*x+3100*x**8);
 for(let i=0;i<a.count;i++){a.setX(i,expand(a.getX(i)));a.setZ(i,expand(a.getZ(i)))}return geo
}

// Gravity swell displaces the mesh. Its optical slope is evaluated per pixel:
// interpolated vertex slopes would stretch into large stripes where the mesh
// opens into the distance. The high-frequency components fade below pixel size.
const waveSource=`
 uniform float time;
 uniform float flow,storm;
 uniform float ice;
 uniform vec2 center;
 uniform vec2 normalBank;
 uniform float shoreSamples[25];
 varying vec3 vWorld;
 varying vec3 vWave;
 varying float vFoam;
 void swell(inout vec3 p,inout vec3 grad, vec2 q,vec2 d,float l,float a,float phase){
   float k=6.283185/l;
   float t=k*dot(q,d)-sqrt(9.81*k)*time+phase;
   float sn=sin(t),cs=cos(t);
   p.y+=sn*a;
   p.xz+=.55*a*cs*d;
   grad.xz-=cs*k*a*d;
   grad.y-=.55*a*k*sn;
 }
 void main(){
   vec3 p=(modelMatrix*vec4(position,1.)).xyz;
   vec2 q=p.xz+flow*time*vec2(.91,.42);
   vec2 du=p.xz-center;
   float si=clamp(dot(du,vec2(normalBank.y,-normalBank.x))/7.+12.,0.,23.999);
   int sj=int(si);
   float shore=dot(du,normalBank)-mix(shoreSamples[sj],shoreSamples[sj+1],fract(si));
   float nearEye=1.-smoothstep(42.,170.,distance(p.xz,cameraPosition.xz));
   float deep=smoothstep(-1.,15.,shore);
   float anim=(1.-ice)*mix(1.,.36,flow)*(.32+.68*deep)*(1.+storm*1.6)*nearEye;
   vec3 g=vec3(0.,1.,0.);
   swell(p,g,q,vec2(.8,-.6),10.5,anim*.092,3.54);
   swell(p,g,q,vec2(.28,-.96),5.24,anim*.053,1.71);
   #ifndef MOBILE_WATER
   swell(p,g,q,vec2(-.6,.8),2.18,anim*.019,.48);
   swell(p,g,q,vec2(.96,-.28),1.25,anim*.011,.84);
   #endif
   vWorld=p;
   vWave=vec3(shore,deep,nearEye);
   vFoam=(1.-smoothstep(.2,3.8,abs(shore)))*(.66+.27*sin(shore*2.7+time*2.41+.196*si));
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   #ifdef MOBILE_WATER
   // Preserve the horizon beyond the short mobile clip distance.
   gl_Position.z=min(gl_Position.z,.999992*gl_Position.w);
   #endif
 }`;
const noise=`
 float hash(vec2 p){
   vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
   p3+=dot(p3,p3.yzx+33.33);
   return fract((p3.x+p3.y)*p3.z);
 }
 float n2(vec2 v){
   vec2 p=floor(v);vec2 f=fract(v);f=f*f*(3.-2.*f);
   return mix(mix(hash(p),hash(p+vec2(1.,0.)),f.x),mix(hash(p+vec2(0.,1.)),hash(p+vec2(1.,1.)),f.x),f.y);
 }`;
const waterSource=`
 varying vec3 vWorld,vWave;
 varying float vFoam;
 uniform float ice,flow,time,skyRot,dusk,storm,cloud,night,eveningRot;
 uniform sampler2D goldTex;
 uniform vec3 sunlight;
 uniform vec3 haze;
 uniform sampler2D env;
 uniform sampler2D reflected;
 uniform mat4 reflectedVP;
 uniform float sheen;
 vec2 slopeAt(vec2 q,vec2 d,float k,float amp,float lag){
   return -d*amp*k*cos(dot(q,d)*k-sqrt(9.81*k)*time+lag);
 }
 ${noise}
 float cracks(vec2 x){
   vec2 f=fract(x),p=floor(x);
   float second=4.,first=4.;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
     vec2 e=vec2(float(i),float(j));
     vec2 d=e+.1+.8*vec2(hash(p+e),hash(p+e+61.36))-f;
     float dist=dot(d,d);
     second=min(second,max(dist,first));first=min(first,dist);
   }
   return sqrt(second)-sqrt(first);
 }
 void main(){
   vec3 v=cameraPosition-vWorld;
   float d=length(v);
   v/=d;
   vec2 q=vWorld.xz;
   vec2 wind=time*vec2(.4,-.23)*(1.-ice)+flow*time*vec2(.91,.42);
   vec2 uv=q+wind;
   float local=1.-smoothstep(26.,135.,d);
   float footprint=max(length(dFdx(q)),length(dFdy(q)));
   float fine=1.-smoothstep(.056,.364,footprint);
   float mid=1.-smoothstep(.57,3.8,footprint);
   float k=n2(uv*vec2(1.7,4.3)),u=n2(uv.yx*vec2(1.7,5.3)-wind*1.6);
   vec2 ripples=vec2(k,u)-.5;
   #ifndef MOBILE_WATER
   if(fine>.01)ripples+=fine*vec2(n2(uv*12.7-wind*7.9)-.5,n2(uv.yx*15.3+wind*3.)-.5)*.51;
   #endif
   vec2 a=q+flow*time*vec2(.91,.42);
   float surf=(1.-ice)*mix(1.,.36,flow)*(.43+.57*vWave.y)*(1.+storm*1.12);
   vec2 grad=slopeAt(a,vec2(.8,-.6),.5984,.092,3.54)+slopeAt(a,vec2(.28,-.96),1.1991,.053,1.71);
   #ifndef MOBILE_WATER
   grad+=mid*(slopeAt(a,vec2(-.6,.8),2.8822,.019,.48)+slopeAt(a,vec2(.96,-.28),5.02654,.011,.84));
   #endif
   grad+=ripples*(.108+.047*local+storm*.078);
   grad*=surf*(.21+.79*mid)*(1.-smoothstep(90.,509.,d));
   vec3 N=normalize(vec3(grad.x,1.,grad.y));
   vec3 r=reflect(-v,N);
   vec2 st=vec2(fract(atan(r.z,r.x)*.159154943+.5+skyRot),.5+asin(clamp(abs(r.y),0.,1.))*.318309886);
   vec3 sky=min(texture2D(env,st).rgb,vec3(2.4));
   if(dusk>.003)sky=mix(sky,min(texture2D(goldTex,vec2(fract(st.x+eveningRot),st.y)).rgb,vec3(2.4)),dusk);
   sky*=mix(.69,.46,dusk);
   sky=mix(sky,haze*(.49+.14*k),cloud*.81);
   sky=mix(vec3(.091,.139,.17),sky,smoothstep(-.032,.13,r.y));
   float fres=.042+.82*pow(clamp(1.-dot(v,N),0.,1.),4.34);
   vec3 deep=mix(vec3(.018,.083,.115),vec3(.017,.102,.107),flow);
   deep=mix(vec3(.026,.109,.115),deep,smoothstep(.04,13.,vWave.x))*(.84+.25*n2(q*.071));
   deep*=1.-cloud*.39;
   float sp=max(dot(r,sunlight),0.);
   float glitter=(pow(sp,280.)*2.7+pow(sp,1850.)*9.)*(1.-cloud)*(.15+.85*mid);
   #ifndef MOBILE_WATER
   if(sheen>.02){
    vec4 c=reflectedVP*vec4(vWorld,1.);
    if(c.w>.1){
     vec2 o=c.xy/c.w;
     float border=smoothstep(.0,.053,min(min(o.x,1.-o.x),min(o.y,1.-o.y)));
     o+=grad*vec2(.102,.144)*(.54+local);
     vec3 col=texture2D(reflected,clamp(o,.001,.999)).rgb;
     sky=mix(sky,min(col,vec3(2.1)),border*(.53+.22*local));
    }
   }
   #endif
   vec3 col=mix(deep,sky,fres*.78)+glitter*mix(vec3(1.,.87,.69),vec3(1.,.52,.23),dusk);
   float scum=(1.-smoothstep(.04,2.1,abs(vWave.x+.76*(u-.5)+.192*sin(time*1.72+k))))*(.37+.63*k);
   col+=vec3(.52,.56,.57)*max(0.,scum+.33*u-.399+.113*sin(time*2.12+k*4.))*(1.-ice)*local;
   col=mix(col,haze*vec3(.29,.375,.42),.72*smoothstep(56.,560.,d));
   if(ice>.01){
     float f=n2(q*.53),snow=n2(q*.088)+f*.48+n2(q*6.7)*.18;
     float fracture=0.;
     #ifdef MOBILE_WATER
     fracture=(1.-smoothstep(.002,.021,abs(f-.48)))*.28*local;
     #else
     if(d<240.){
       float edge=cracks(q*.13+.027*f);
       fracture=(1.-smoothstep(.001,.017,edge))*(.21+f*.42)*(1.-smoothstep(60.,235.,d));
     }
     #endif
     vec3 sheet=mix(vec3(.018,.083,.15),sky,.35+.37*fres)+fracture;
     sheet=mix(sheet,vec3(.65,.77,.88),smoothstep(.91,1.34,snow));
     col=mix(col,sheet,ice);
   }
   col*=mix(vec3(1.),vec3(.037,.067,.136),night);
   col=mix(col,haze,mix(.63*smoothstep(185.,2250.,d),smoothstep(66.,602.,d),cloud));
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`;
// An irregular, fixed world horizon beyond the local DEM. Two ridgelines with
// atmospheric falloff, independent of the player's yaw and the water grid.
const hillSource=`
 varying vec2 ridgeUV;
 uniform vec3 haze;
 uniform float winter,city,dusk,night;
 ${noise}
 void main(){
   float a=ridgeUV.x*6.283185;
   vec2 dir=vec2(cos(a),sin(a));
   vec2 p=dir*5.2;
   float n=n2(p)+.43*n2(p*3.)+.167*n2(p*9.)+.078*n2(p*31.)+.035*n2(p*94.);
   float f=n2(p.yx*.7)+.39*n2(p.yx*5.4)+.09*n2(p*23.)+.04*n2(p*65.);
   float farH=.088+.66*n;
   float nearH=.03+.42*f;
   float y=ridgeUV.y*1.84-.38;
   float l=max(farH,nearH);
   if(y>l+.003)discard;
   vec3 h=mix(vec3(.116,.195,.235),vec3(.204,.25,.304),winter);
   h=mix(h,vec3(.205,.14,.15),dusk);
   float dust=smoothstep(.04,.77,y+.35*(n2(p*27.)-.5));
   if(y<nearH){
     h=mix(h,haze,.09+max(0.,y)*.36);
     h*=.86+.19*n2(p*169.+y*88.)+.13*n2(p*13.+y*8.)+.1*n2(p*5.-y*3.);
   }else{
     h=mix(h,haze,.38+.062*n+.13*dust);
     h+=vec3(.21,.21,.23)*dust*winter;
   }
   h*=mix(vec3(1.),vec3(.027,.051,.095),night);
   gl_FragColor=vec4(h,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`;
const uniforms=o=>Object.fromEntries(Object.entries(o).map(([k,value])=>[k,{value}]));
export class Water{
 constructor(scene,light,compact=false,route=null){
  this.route=route;this.shimmer=new Puddles(compact);
  this.light=light;
  const n=mobile?68:compact?132:224;
  const geo=surfaceMesh(n);this.baseSegments=n;this.gridSegments=n;
  const fog=scene.fog.color;
  this.u=uniforms({time:0,storm:0,cloud:0,flow:0,ice:0,env:null,night:0,goldTex:null,eveningRot:0,sunlight:light.direction,haze:fog,skyRot:0,dusk:0,center:new T.Vector2(),normalBank:new T.Vector2()});
  this.u.shoreSamples={value:new Float32Array(25)};
  Object.assign(this.u,wetUniforms());
  this.mesh=new T.Mesh(geo,new T.ShaderMaterial({defines:mobile?{MOBILE_WATER:1}:{},uniforms:this.u,vertexShader:waveSource,fragmentShader:waterSource,side:T.DoubleSide}));
  this.mesh.frustumCulled=false;this.mesh.renderOrder=3;scene.add(this.mesh);
  const mountain=new T.CylinderGeometry(1990,1990,345,192,1,true);
  this.hills=new T.Mesh(mountain,new T.ShaderMaterial({side:T.BackSide,uniforms:uniforms({haze:fog,winter:0,city:0,dusk:0,night:0}),
    vertexShader:`varying vec2 ridgeUV;void main(){ridgeUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);${mobile?'gl_Position.z=.999997*gl_Position.w;':''}}`,fragmentShader:hillSource}));
  this.hills.renderOrder=4;scene.add(this.hills)
 }
 setBudget(tier){
  if(mobile)return;const n=tier===2?76:tier===1?112:this.baseSegments;
  if(n===this.gridSegments)return;this.mesh.geometry.dispose();this.mesh.geometry=surfaceMesh(n);this.gridSegments=n
 }
 reflect(stage,dt){
  const m=this.shimmer,u=this.u,p=stage.sim.p,style=stage.style;
  const close=p.bank<132||stage.sim.arrived;
  if(mobile||!this.mesh.visible||!close||u.ice.value>.97||stage.eco||style==='low'||stage.compact&&style!=='high'){
   u.sheen.value=0;m.reset();return
  }
  // With the view facing inland the reflection target is out of frame.
  const e=stage.camera.matrixWorld.elements;
  if(e[8]*p.rx+e[10]*p.rz>.7){u.sheen.value=0;m.reset();return}
  // The oblique lake pass redraws the whole shoreline. Keep its texture and
  // shader alive; on a struggling Auto desktop refresh it less often while
  // waves, lighting and the camera still advance on every rendered frame.
  m.age+=dt;m.enabled=true;m.params=this.u;m.period=desktopTier===2?.55:desktopTier===1?.32:style==='auto'&&stage.slowDesktop?.32:style==='high'||stage.sim.arrived?.069:.124;
  if(Math.abs(p.s-(m.last??-800))>38){m.reset();m.last=p.s}
  u.wetness.value=1;
  m.draw(stage,this.mesh);
  u.sheen.value=m.ready?1:0
 }
 update(p,t,camera){
  const u=this.u,L=this.light,river=p.s<1000;
  const near=river||p.s>64239||(p.s>14989&&p.bank<230);
  this.mesh.visible=near;
  const scale=river?.38:p.s>64639?.77:1.04;
  const base=river?-32.8:p.s>64639?0:p.y-16;
  this.hills.scale.y=scale;
  this.hills.position.set(camera.position.x,base+scale*104,camera.position.z);
  const h=this.hills.material.uniforms;
  h.night.value=u.night.value=L.night||0;
  h.winter.value=+L.winter;h.city.value=+river;h.dusk.value=+L.dusk;
  if(!near)return;
  this.mesh.position.set(camera.position.x,river?-32.8:0,camera.position.z);
  u.center.value.set(p.x+p.rx*(p.bank-p.d),p.z+p.rz*(p.bank-p.d));
  u.normalBank.value.set(p.rx,p.rz);
  if(this.route){
   const heights=u.shoreSamples.value;
   for(let j=0;j<25;j++){
    const q=this.route.at(p.s+(j-12)*7);
    heights[j]=clamp((q.x+q.rx*q.bank-u.center.value.x)*p.rx+(q.z+q.rz*q.bank-u.center.value.y)*p.rz,-58,58)
   }
  }
  u.time.value=t;u.storm.value=L.storm||0;u.cloud.value=L.overcast||0;u.env.value=L.scene.environment;
  const aux=L.cycle?.u;
  u.skyRot.value=aux?.daytime.value?-aux.angleDay.value:L.scene.environmentRotation.y/(2*Math.PI);
  u.goldTex.value=aux?.evening.value??u.env.value;
  u.eveningRot.value=aux?aux.angleDay.value-aux.angleSet.value:0;
  u.ice.value=L.winter?smooth(p.s,66929,67889):0;
  u.flow.value=river?1:1-smooth(p.s,65289,67089);u.dusk.value=+L.dusk
 }
}
