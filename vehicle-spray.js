// The heavy fraction of the wheel spray is simulated independently of the
// airborne wake. Each stone, snow clump or droplet has a ballistic path, a
// local road plane and its own drag, bounce and lifetime. One instanced draw.
import * as T from 'three';
import {clamp,mix,smooth} from './vehicle-mesh.js';

const count=768;
const snow=new T.Color(0xe4eff7),drop=new T.Color(0xc8d7e2),stone=new T.Color(0x9c8873);
function attribute(g,name){
  const value=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
  value.setUsage(T.DynamicDrawUsage);g.setAttribute(name,value);return value;
}
const vertexShader=`
  attribute vec4 grain;
  attribute vec4 motion;
  attribute vec4 tint;
  uniform vec3 observer;
  uniform mat4 localFromWorld;
  varying vec2 coord;
  varying vec4 pigment;
  varying float liquid;
  void main(){
    vec4 p=modelViewMatrix*vec4(grain.xyz,1.);
    vec3 local=(localFromWorld*vec4(grain.xyz,1.)).xyz;
    vec3 v=mat3(viewMatrix)*(motion.xyz-observer);
    vec2 d=v.xy-v.z*p.xy/min(-.9,p.z);
    float velocity=length(d);
    vec2 xy=normalize(d+vec2(.0001));
    float size=grain.w;
    liquid=step(.5,motion.w);
    float stretch=min(.112,velocity*mix(.00116,.00597,liquid));
    float width=size+min(.015,max(0.,-p.z)*.00138);
    vec2 right=vec2(xy.y,-xy.x);
    p.xy+=right*width*position.x+xy*(width+stretch)*position.y;
    float hull=max(max(abs(local.x)-.955,abs(local.z-.108)-2.34),local.y-1.42);
    float mask=smoothstep(.71,1.98,-p.z)*smoothstep(-.19,.027,hull);
    pigment=vec4(tint.rgb,tint.a*mask*sqrt(size/width));
    coord=2.*position.xy;
    gl_Position=projectionMatrix*p;
  }
`;
const fragmentShader=`
  varying vec2 coord;
  varying vec4 pigment;
  varying float liquid;
  void main(){
    vec2 uv=coord;
    float d=dot(uv,uv);
    float edge=1.-smoothstep(.21,.92,d);
    float alpha=pigment.a*edge;
    if(alpha<.003)discard;
    float glint=1.-smoothstep(.003,.22,dot(uv-vec2(.23,.28),uv-vec2(.23,.28)));
    vec3 rgb=pigment.rgb*(.64+.26*uv.y+.21*uv.x+glint*mix(.43,1.88,liquid));
    gl_FragColor=vec4(rgb,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
export class SprayFragments {
  constructor(scene){
    const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
    this.point=attribute(g,'grain');
    this.motion=attribute(g,'motion');
    this.tint=attribute(g,'tint');
    this.material=new T.ShaderMaterial({
      uniforms:{observer:{value:new T.Vector3()},localFromWorld:{value:new T.Matrix4()}},
      transparent:true,depthWrite:false,vertexShader,fragmentShader
    });
    this.mesh=new T.Mesh(g,this.material);
    this.mesh.name='Spray · gravel, snow and water';
    this.mesh.renderOrder=4;this.mesh.frustumCulled=false;
    this.pool=Array.from({length:count},()=>({}));
    scene.add(this.mesh);this.reset();
  }
  reset(){
    this.size=this.next=0;this.mesh.visible=false;this.mesh.geometry.instanceCount=0;
  }
  scatter(fx,e,u,kind,dt,speed,energy,sign){
    const random=fx.rnd,wet=kind==='water',frozen=kind==='snow';
    const p=this.size===count?this.pool[this.next++%count]:this.pool[this.size++];
    const power=clamp(speed/27,.12,1.37);
    const lateral=e.side*(.804+random()*(2.44+energy*1.77))*Math.sqrt(power);
    const jet=sign*(.801+random()*(1.77+4.01*power));
    const inheritance=.139+random()*(wet?.42:.479);
    const gap=e.side*(.058+random()*.065);
    const trail=sign*(.079+random()*.067);
    p.x=mix(e.previous.x,e.point.x,u)+e.rx*gap+e.bx*trail;
    p.z=mix(e.previous.z,e.point.z,u)+e.rz*gap+e.bz*trail;
    p.floor=mix(e.previous.y,e.point.y,u);
    p.y=p.floor+.026+random()*.064;
    p.dx=e.dxSlope;p.dz=e.dzSlope;
    const rise=(.562+random()**1.56*(wet?3.18:frozen?3.62:2.29))*(.65+.37*power+.31*energy);
    p.vx=fx.vx*inheritance+e.rx*lateral+e.bx*jet;
    p.vy=rise;
    p.vz=fx.vz*inheritance+e.rz*lateral+e.bz*jet;
    p.drag=wet?1.331:frozen?1.78:.49;
    p.life=.183+random()*(wet?.304:frozen?.512:.368);
    p.age=-u*dt;p.bounce=wet?0:frozen?.123:.318;
    p.radius=wet?.0081+.014*random():frozen?.013+.032*random()**2:.0094+.018*random()**2;
    p.tint=wet?drop:frozen?snow:stone;
    p.value=(.57+random()*.794)*fx.light;
    p.opacity=(.627+random()*.35)*(wet?.846:frozen?.941:.964);
    p.wet=wet?1:0;
  }
  step(fx,dt){
    const {mesh}=this;
    const uniforms=this.material.uniforms;
    uniforms.observer.value.set(fx.vx,0,fx.vz);
    uniforms.localFromWorld.value.copy(fx.car.root.matrixWorld).invert();
    for(let i=this.size-1;i>=0;i--){
      const p=this.pool[i];
      p.age+=dt;
      const t=Math.min(p.age,dt);
      const drag=1-Math.exp(-p.drag*t);
      p.vx+=drag*(fx.windX-p.vx);p.vz+=drag*(fx.windZ-p.vz);
      p.vy-=9.81*t;
      p.x+=t*p.vx;p.y+=t*p.vy;p.z+=t*p.vz;
      p.floor+=t*(p.dx*p.vx+p.dz*p.vz);
      if(p.y<=p.floor&&p.bounce&&p.vy<-.35){
        p.y=p.floor+.004;p.vy*=-p.bounce;p.vx*=.634;p.vz*=.634;
        p.bounce=0;
      }
      if(p.age>p.life||p.y<=p.floor){
        this.pool[i]=this.pool[--this.size];this.pool[this.size]=p;
      }
    }
    mesh.geometry.instanceCount=this.size;mesh.visible=!!this.size;
    if(!this.size)return;
    for(let i=0;i<this.size;i++){
      const p=this.pool[i],q=p.age/p.life;
      this.point.setXYZW(i,p.x,p.y,p.z,p.radius);
      this.motion.setXYZW(i,p.vx,p.vy,p.vz,p.wet);
      const a=p.opacity*smooth(0,.069,q)*smooth(1,.486,q);
      this.tint.setXYZW(i,p.tint.r*p.value,p.tint.g*p.value,p.tint.b*p.value,a);
    }
    this.point.needsUpdate=this.motion.needsUpdate=this.tint.needsUpdate=true;
  }
}
