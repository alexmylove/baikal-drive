import * as T from 'three';
import {smooth} from './route.js';
const UP=new T.Vector3(0,1,0);
const vertex=`
 varying vec4 roadUV;
 uniform mat4 reflectedVP;
`;
const fragment=`
 varying vec4 roadUV;
 uniform sampler2D reflected;
 uniform float wetness,sheen,seconds;
`;
export function wetRoad(shader,params){
 Object.assign(shader.uniforms,params);
 shader.vertexShader=vertex+shader.vertexShader.replace('#include <project_vertex>',`
  #include <project_vertex>
  roadUV=reflectedVP*modelMatrix*vec4(transformed,1.);
 `);
 shader.fragmentShader=fragment+shader.fragmentShader
 .replace('#include <color_fragment>',`
  #include <color_fragment>
  vec2 seed=vMapUv*vec2(.73,.285);
  float patches=texture2D(map,seed).g;
  float pooled=smoothstep(.22,.44,patches+.23*wetness+.17*second.b);
  diffuseColor.rgb*=1.-wetness*(.37+.17*pooled);
 `)
 .replace('#include <metalnessmap_fragment>',`
  roughnessFactor=mix(roughnessFactor,.218-.151*pooled,wetness);
  #include <metalnessmap_fragment>
 `)
 .replace('#include <opaque_fragment>',`
  if(sheen>.0005&&roadUV.w>.08){
   vec3 surf=normalize(vViewPosition);
   vec2 tc=roadUV.xy/roadUV.w;
   float f=pow(clamp(1.0-dot(surf,normal),.0,1.),3.);
   vec2 serration=vec2(patches-second.r,roughnessFactor-.10);
   float rng=texture2D(map,vMapUv*3.1+vec2(.27*seconds,0.)).g;
   float flick=(rng-patches)*.0034;
   vec2 delta=(serration*.06+vec2(flick,-flick))*(1.71-pooled);
   tc+=vec2(.35,1.)*delta;
   float a=smoothstep(.006,.078,min(min(tc.x,1.-tc.x),min(tc.y,1.-tc.y)));
   float r=0.0035+abs(rng-.29)*.019;
   vec3 reflectance=texture2D(reflected,tc).rgb*.42;
   reflectance+=texture2D(reflected,tc+vec2(r*.17,r)).rgb*.29;
   reflectance+=texture2D(reflected,tc-vec2(r*.12,r)).rgb*.29;
   float intensity=sheen*a*mix(.093,.5,pooled)*(.56+.77*f);
   outgoingLight=mix(outgoingLight,min(reflectance,vec3(3.21)),intensity);
  }
  #include <opaque_fragment>
 `)
}
export const wetUniforms=()=>({reflectedVP:{value:new T.Matrix4()},reflected:{value:null},wetness:{value:0},sheen:{value:0},seconds:{value:0}});
// A low-resolution oblique mirror, tangent to the grade below the car.
// The clip plane excludes buried geometry and the road must not sample itself.
export class Puddles{
 constructor(compact){
  this.compact=compact;
  this.camera=new T.PerspectiveCamera();
  this.pos=new T.Vector3();this.n=new T.Vector3();this.eye=new T.Vector3();this.dir=new T.Vector3();
  this.plane=new T.Plane();this.clip=new T.Vector4();this.q=new T.Vector4();this.vp=new T.Matrix4();
  this.reset()
 }
 reset(){this.ready=false;this.age=999}
 update(stage,dt,t,wet,storm){
  const u=stage.world.mats.road.userData.puddle;
  this.params=u;this.age+=dt;
  u.seconds.value=t;u.wetness.value=wet;this.enabled=wet>.035&&!stage.sim.winter;
  if(!this.enabled){u.sheen.value=0;this.reset();return}
  u.sheen.value=this.ready?wet:0;
  this.period=stage.style==='low'||this.compact?.112:.041
 }
 draw(stage,lake=null){
  if(!this.enabled||this.age<this.period)return;
  const {renderer:r,view,sim,camera:cam,scene}=stage,p=sim.p,ground=lake?lake.position.y:p.y,eye=this.eye,n=this.n,q=this.q,clip=this.clip;
  const m=this.camera,t=this.params;
  if(!this.rt){
   const w=this.compact||stage.style==='low'?320:576;
   this.rt=new T.WebGLRenderTarget(w,Math.round(w*.605),{type:r.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true});
   this.rt.texture.name=lake?'Отражение берега':'Мокрый асфальт'
  }
  const pitch=lake?0:Math.tan(p.slope);
  n.set(-p.fx*pitch,1,-p.fz*pitch).normalize();
  this.pos.set(sim.car.x,ground-(lake?.063:.024),sim.car.z);
  eye.subVectors(cam.position,this.pos);
  if(eye.dot(n)<.07)return;
  m.position.copy(eye.reflect(n)).add(this.pos);
  m.up.copy(UP).applyQuaternion(cam.quaternion).reflect(n);
  m.lookAt(this.dir.set(0,0,-1).applyQuaternion(cam.quaternion).reflect(n).add(m.position));
  m.near=cam.near;m.far=cam.far;m.updateMatrixWorld();
  const projection=m.projectionMatrix.copy(cam.projectionMatrix);
  this.vp.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(projection).multiply(m.matrixWorldInverse);
  t.reflectedVP.value.copy(this.vp);
  const a=projection.elements,plane=this.plane.setFromNormalAndCoplanarPoint(n,this.pos).applyMatrix4(m.matrixWorldInverse);
  clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
  q.set((Math.sign(clip.x)+a[8])/a[0],(Math.sign(clip.y)+a[9])/a[5],-1,(1+a[10])/a[14]);
  clip.multiplyScalar(2/clip.dot(q));
  a[2]=clip.x;a[6]=clip.y;a[10]=clip.z+1;a[14]=clip.w;
  m.projectionMatrixInverse.copy(projection).invert();
  const old=r.getRenderTarget(),shadows=r.shadowMap.autoUpdate,jet=stage.jet.root,vis=jet.visible;
  const particles=stage.weather.particles;
  const drops=particles.visible,road=stage.world.mats.road;
  const roadVisible=road.visible;
  try{
   if(lake)lake.visible=false;
   else road.visible=false;
   particles.visible=false;
   jet.visible=false;r.shadowMap.autoUpdate=false;
   t.reflected.value=null;t.sheen.value=0;
   r.setRenderTarget(this.rt);r.render(scene,m)
  }finally{
   r.setRenderTarget(old);r.shadowMap.autoUpdate=shadows;jet.visible=vis;particles.visible=drops;
   if(lake)lake.visible=true;
   road.visible=roadVisible;t.reflected.value=this.rt.texture;t.sheen.value=t.wetness.value;
  }
  this.age=0;this.ready=true
 }
}
