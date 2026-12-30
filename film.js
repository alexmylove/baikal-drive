import * as T from 'three';
import {clamp,smooth} from './route.js';
const vertex=`
 varying vec2 coord;
 void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
const gather=`
 varying vec2 coord;
 uniform sampler2D hdr;
 uniform vec2 px;
 vec3 pick(vec2 pos){
   vec3 c=texture2D(hdr,pos).rgb;
   float peak=max(max(c.x,c.y),c.z);
   return min(vec3(5.),c*smoothstep(.57,2.52,peak));
 }
 void main(){
   vec2 offset=px*1.65;
   vec3 acc=pick(coord)*2.;
   acc+=pick(coord-offset)+pick(coord+offset);
   offset.y*=-1.;
   acc+=pick(coord-offset)+pick(coord+offset);
   gl_FragColor=vec4(acc/6.,1.);
 }
`;
const finish=`
 varying vec2 coord;
 uniform sampler2D hdr,depthMap,shine;
 uniform vec2 px,frustum,range,source;
 uniform vec3 motion;
 uniform mat4 cameraToCar;
 uniform vec4 roadPlane;
 // Coordinates follow the sprung body. The ground does not. Keep the
 // road below the tyre contact plane out of the sharp-car region even
 // when the rear suspension compresses. Feather near the tyre footprint.
 float vehicleMask(vec3 p){
   vec3 edge=abs(p-vec3(0.,.795,.12))-vec3(1.075,.827,2.4);
   float box=1.-smoothstep(-.032,.034,max(edge.x,max(edge.y,edge.z)));
   float height=dot(vec4(p,1.),roadPlane);
   return box*smoothstep(.026,.092,height);
 }
 uniform float sunZ,summer,dusk,aperture,velocity,budget;
 float viewZ(vec2 uv){
   float d=textureLod(depthMap,uv,0.).r;
   return range.x*range.y/mix(range.y,range.x,d);
 }
 vec3 reconstruct(vec2 uv,float z){
   return vec3((uv*2.-1.)*frustum,-1.)*z;
 }
 float hash(vec2 p){
   return fract(52.982*.999*fract(dot(p,vec2(.06711056,.00583715))));
 }
 // Small-scale ambient contact. Reconstruct in camera space so that the
 // sampling radius is in metres on the road and inside the car.
 float ambient(float z,float seed){
   vec3 p=reconstruct(coord,z);
   vec3 n=normalize(cross(dFdx(p),dFdy(p))+vec3(0.,0.,.000001));
   if(z>115.)return 1.;
   float radius=clamp(z*.087,.072,1.42);
   float occ=0.;
   vec2 projected=radius/(2.*frustum*z);
   vec2 dir=vec2(sin(seed*6.28),cos(seed*6.28));
   const mat2 rotor=mat2(-.73737,.67549,-.67549,-.73737);
   for(int i=0;i<12;i++){
     float m=(float(i)+.33)/12.;
     vec2 q=coord+projected*dir*(.05+.95*m*m);
     if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.)))){dir=rotor*dir;continue;}
     float sampleZ=viewZ(q);
     vec3 V=reconstruct(q,sampleZ)-p;
     float L=max(.00001,length(V));
     float normalTerm=max(0.,dot(n,V)/L-.165);
     occ+=normalTerm*(1.-smoothstep(.22,1.,L/radius))*(smoothstep(.002,.026,L/radius));
     dir=rotor*dir;
   }
   return 1.-min(.35,occ*.10)*(1.-smoothstep(42.,105.,z));
 }
 vec3 blur(vec2 center){
   vec3 c=texture2D(shine,center).rgb*2.;
   vec2 d=px*vec2(4.,0.);
   const mat2 rotor=mat2(.707,.707,-.707,.707);
   for(int i=0;i<8;i++){
     c+=texture2D(shine,center+d).rgb*.66;
     c+=texture2D(shine,center+d*3.4).rgb*.31;
     d=rotor*d;
   }
   return c*.10245;
 }
 void main(){
   float z=viewZ(coord);
   vec3 c=texture2D(hdr,coord).rgb;
   vec2 distanceFromCenter=coord-vec2(.5,.53);
   float edge=dot(distanceFromCenter,distanceFromCenter);
   float grain=hash(gl_FragCoord.xy)-.5;
   float shade=budget<.5?ambient(z,grain):1.;
   // Approximate a short shutter interval in camera space. Reconstruct in
   // metres, so a nearby pole streaks farther than a distant mountain. Reject
   // samples on the Jetta and on the far side of depth discontinuities.
   if(budget<.5&&velocity>.005&&z<180.&&z>1.3){
     vec3 P=reconstruct(coord,z);
     vec3 car=(cameraToCar*vec4(P,1.)).xyz;
     float player=vehicleMask(car);
     if(player<1.){
       vec2 pro=(coord-.5);
       float peripheral=smoothstep(.108,.43,length(pro*vec2(1.05,.95)));
       vec2 flow=-(motion.xy/(2.*frustum)+motion.z*pro)/z;
       vec2 delta=flow*(.016*velocity*peripheral);
       delta*=min(1.,.039/max(.0001,length(delta)));
       if(length(delta/px)>.72){
        vec3 trails=c;float n=1.;
        for(int j=0;j<8;j++){
          float rate=(float(j)-3.5+grain*.42)*.126;
          vec2 pos=coord+delta*rate;
          float d=viewZ(pos);
          float same=(1.-smoothstep(.085,.59,abs(d-z)/max(1.,z)))*(1.-.44*abs(rate));
          vec3 q=(cameraToCar*vec4(reconstruct(pos,d),1.)).xyz;
          same*=1.-vehicleMask(q);
          trails+=textureLod(hdr,pos,0.).rgb*same;n+=same;
        }
        c=mix(trails/n,c,player);
       }
     }
   }
   c*=shade;
   // Cooler shadows and clear high-altitude blue. HDR highlights drive the
   // soft halation pass, including reflections on the wet road.
   float lightness=dot(c,vec3(.2126,.7152,.0722));
   c*=mix(vec3(.905,.977,1.055),vec3(1.015,.996,.966),smoothstep(.078,.93,lightness));
   c=mix(vec3(lightness),c,1.086);
   if(z>2900.){
    float sky=smoothstep(.03,.81,coord.y);
    c*=mix(vec3(1.),mix(vec3(.96,.985,1.05),vec3(.75,.89,1.04),summer),sky*(1.-dusk));
   }
   if(budget<1.5){vec3 glow=budget<.5?blur(coord):texture2D(shine,coord).rgb;
    c+=glow*vec3(.178,.148,.115);}
   vec2 uv=coord-source;
   uv.x*=px.y/px.x;
   float sr=length(uv);
   // Test sky visibility at five points around the light before admitting
   // direct solar glare through leaves, posts, and the windshield frame.
   if(sunZ>.02&&sr<1.6){
    float clearSky=0.;
    for(int j=-2;j<3;j++){
     vec2 off=px*vec2(float(j),float((j+2)%2)-.5)*2.;
     clearSky+=.2*smoothstep(2200.,3300.,viewZ(source+off));
    }
    vec3 temp=mix(vec3(1.,.75,.41),vec3(1.,.52,.245),dusk);
    float hot=exp(-sr*6.3)*.153+exp(-sr*21.)*.47;
    c+=temp*hot*clearSky*sunZ;
    if(z>2900.)c+=temp*sunZ*(.53*exp(-sr*16.)+2.6*(1.-smoothstep(.007,.012,sr)));
   }
   c*=aperture*(1.-.52*edge*edge-.14*edge);
   gl_FragColor=vec4(max(c,vec3(0.)),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   float grey=dot(gl_FragColor.rgb,vec3(.27,.62,.11));
   gl_FragColor.rgb=mix(vec3(grey),gl_FragColor.rgb,1.032);
   gl_FragColor.rgb=gl_FragColor.rgb*1.012-.005+grain*.004;
 }
`;
function shader(text,uniforms){
 return new T.ShaderMaterial({vertexShader:vertex,fragmentShader:text,uniforms,depthWrite:false,depthTest:false})
}
export class Film{
 constructor(renderer){
  this.ready=renderer.extensions.has('EXT_color_buffer_float');
  if(!this.ready)return;
  this.screen=new T.Scene();this.camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  this.maxSamples=Math.min(4,renderer.capabilities.maxSamples);
  this.hdr=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:this.maxSamples,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)});
  this.glow=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
  this.u=Object.fromEntries(Object.entries({hdr:this.hdr.texture,depthMap:this.hdr.depthTexture,shine:this.glow.texture,
   px:new T.Vector2(),frustum:new T.Vector2(),source:new T.Vector2(),motion:new T.Vector3(),cameraToCar:new T.Matrix4(),roadPlane:new T.Vector4(0,0,0,1),range:new T.Vector2(),sunZ:0,velocity:0,summer:1,dusk:0,aperture:1,budget:0}).map(([k,value])=>[k,{value}]));
  this.extract=shader(gather,{hdr:this.u.hdr,px:this.u.px});this.finish=shader(finish,this.u);
  this.quad=new T.Mesh(new T.PlaneGeometry(2,2),this.finish);this.quad.frustumCulled=false;this.screen.add(this.quad);
  this.point=new T.Vector3();
  this.grade=new T.Euler();this.ground=new T.Vector3();this.inverse=new T.Quaternion()
 }
 setBudget(level,allocate=true){
  if(!this.ready)return;
  this.u.budget.value=level;if(!allocate)return;
  const samples=level?Math.min(2,this.maxSamples):this.maxSamples;
  if(this.hdr.samples!==samples){this.hdr.samples=samples;this.hdr.dispose()}
 }
 render(r,scene,cam,light,speed=0,cockpit=false,car=null,root=null,scale=1){
  if(!this.ready){r.render(scene,cam);return}
  const w=r.domElement.width,h=r.domElement.height,u=this.u;
  if(this.hdr.width!==w||this.hdr.height!==h){
   this.hdr.setSize(w,h);this.glow.setSize(Math.ceil(w/4),Math.ceil(h/4));u.px.value.set(1/w,1/h)
  }
  const f=Math.tan(cam.fov*Math.PI/360);
  u.range.value.set(cam.near,cam.far);
  u.frustum.value.set(f*cam.aspect,f);
  const a=this.point.copy(light.direction).transformDirection(cam.matrixWorldInverse);
  u.source.value.set(.5-.5*a.x/a.z/(f*cam.aspect),.5-.5*a.y/a.z/f);
  u.sunZ.value=smooth(-a.z,.4,.83)*(1-(light.overcast||0))*(light.solar??1);
  u.summer.value=+!light.winter;u.dusk.value=+light.dusk;
  u.aperture.value=cockpit?1.075:.978;
  u.velocity.value=smooth(Math.abs(speed),5,27)*scale;
  // Only motion blur reads these uniforms. Keep small positive velocities
  // for the shader's own threshold. The renderer updates the full scene
  // immediately below, so only the chassis matrix is needed here.
  if(root&&car&&u.budget.value<.5&&u.velocity.value>0){
   root.updateWorldMatrix(false,false);
   u.cameraToCar.value.copy(root.matrixWorld).invert().multiply(cam.matrixWorld);
   // Transform road normal into chassis coordinates. During a tumble
   // the tyre plane no longer describes the ground beneath the vehicle.
   if(car._flight||car.overturned)u.roadPlane.value.set(0,0,0,1);
   else{
    const n=this.ground.set(0,1,0).applyEuler(this.grade.set(car.slopePitch,-car.heading,car.slopeRoll,'YXZ'));
    const offset=(root.position.y-car.height)*n.y;
    n.applyQuaternion(this.inverse.copy(root.quaternion).invert());
    u.roadPlane.value.set(n.x,n.y,n.z,offset)
   }
   u.motion.value.set(car.vx,Math.sin(car.slopePitch)*speed,car.vz);
   const v=u.motion.value.length();
   if(v>.01)u.motion.value.transformDirection(cam.matrixWorldInverse).multiplyScalar(v)
  }
  r.setRenderTarget(this.hdr);r.render(scene,cam);
  if(this.u.budget.value<1.5){r.setRenderTarget(this.glow);this.quad.material=this.extract;r.render(this.screen,this.camera)}
  r.setRenderTarget(null);this.quad.material=this.finish;r.render(this.screen,this.camera)
 }
 dispose(){
  this.hdr?.dispose();this.glow?.dispose();this.quad?.geometry.dispose();this.extract?.dispose();this.finish?.dispose()
 }
}
