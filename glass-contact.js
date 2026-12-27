import * as T from 'three';
import {rng,clamp,smooth,mix} from './route.js';

const U=.8951628,V=.4457393,base=.981,front=-1.0705;
const V3=T.Vector3;
const distance=p=>U*(p.y-base)-V*(p.z-front);
const span=p=>V*(p.y-base)+U*(p.z-front);
const sx=x=>Math.floor((x+.8)*20),sy=y=>Math.floor(y*20);

// Index the actual curved pane in tangent coordinates. A query returns its
// height along the normal, or NaN outside its outline. This keeps impacts
// on the same triangles across different resolutions and framerates.
function surface(rig){
 const glass=rig.allGlass[0],attr=glass.geometry.attributes.position,idx=glass.geometry.index;
 const vertices=[],grid=Array.from({length:32*19},()=>[]);
 for(let i=0;i<attr.count;i++){
  const p=new V3().fromBufferAttribute(attr,i).multiply(glass.scale).add(glass.position);
  const a=new V3(-p.z,p.y,p.x+.1075);
  vertices.push([a.x,span(a),distance(a)])
 }
 for(let i=0;i<idx.count;i+=3){
  const [a,b,c]=[0,1,2].map(j=>vertices[idx.getX(i+j)]);
  const bx=b[0]-a[0],by=b[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1],det=bx*cy-cx*by;
  if(Math.abs(det)<1e-10)continue;
  const triangle={a,b,c,bx:bx/det,by:by/det,cx:cx/det,cy:cy/det};
  const x0=sx(Math.min(a[0],b[0],c[0])),x1=sx(Math.max(a[0],b[0],c[0]));
  const y0=sy(Math.min(a[1],b[1],c[1])),y1=sy(Math.max(a[1],b[1],c[1]));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)grid[32*y+x]?.push(triangle)
 }
 return (x,y)=>{
  if(Math.abs(x)>.8||y<0||y>.9)return NaN;
  for(const {a,b,c,bx,by,cx,cy} of grid[sy(y)*32+sx(x)]){
   const dx=x-a[0],dy=y-a[1],u=dx*cy-dy*cx,v=dy*bx-dx*by;
   if(u>=-.00001&&v>=-.00001&&u+v<=1.00001)return a[2]+(b[2]-a[2])*u+(c[2]-a[2])*v
  }
  return NaN
 }
}

const grainVertex=`
 attribute vec4 info;
 uniform float height;
 varying vec4 style;
 void main(){
  vec4 v=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*v;
  style=info;
  float px=height*projectionMatrix[1][1]*.5*info.x/max(.01,-v.z);
  gl_PointSize=clamp(px,1.3,36.);
  style.w*=smoothstep(.19,.35,-v.z);
 }
`;
const grainFragment=`
 varying vec4 style;
 void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float r=length(p);
  float cold=style.y;
  float a=atan(p.y,p.x+.00001);
  float fuzz=cos(6.*a+style.z*2.)*.141+.055*sin(18.*a+style.z);
  float d=r+fuzz*cold;
  float alpha=1.-smoothstep(.57,1.,d);
  if(alpha<.001)discard;
  float spark=exp(-19.*dot(p-vec2(-.34,-.42),p-vec2(-.34,-.42)));
  vec3 water=mix(vec3(.016,.043,.075),vec3(.62,.77,.94),clamp(.17+.37*p.y+.45*r,0.,1.))+spark*2.7;
  vec3 snow=vec3(.874,.939,1.04)*(1.12-.33*d);
  gl_FragColor=vec4(mix(water,snow,cold),alpha*style.w*mix(.44,.94,cold));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
`;
const MAX=520;
const coord=(v,x,y,d)=>v.set(x,base+V*y+U*d,front+U*y-V*d);
const diff=new T.Matrix4(),old=new V3(),vAir=new V3(),vRel=new V3(),cross=new V3(),worldVelocity=new V3();
function swept(tex,x,y,before,after){
 if(before===after||!tex)return false;
 const {data,width:w,height:h}=tex.image;
 const i=(Math.floor(y/.9*h)*w+Math.floor((x/1.6+.5)*w))*4;
 for(let j=0;j<4;j++)if(data[i+j]){
  const t=(data[i+j]-1)/253;
  if(after>before?before<t&&t<=after:t>before||t<=after)return true
 }
 return false
}
export class GlassContact{
 constructor(body){
  this.particles=Array.from({length:MAX},()=>({p:new V3(),air:new V3(),alive:false}));
  this.birth=0;this.next=0;this.prevCycle=0;this.prev=new T.Matrix4();
  this.rand=rng(23455);this.totals={landed:0,wiped:0,melted:0,missed:0};
  const geo=new T.BufferGeometry();
  this.vertices=new T.BufferAttribute(new Float32Array(MAX*3),3).setUsage(T.DynamicDrawUsage);
  this.info=new T.BufferAttribute(new Float32Array(MAX*4),4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',this.vertices);geo.setAttribute('info',this.info);geo.setDrawRange(0,0);
  const m=new T.ShaderMaterial({vertexShader:grainVertex,fragmentShader:grainFragment,transparent:true,
   depthWrite:false,uniforms:{height:{value:0}}});
  this.mesh=new T.Points(geo,m);
  this.mesh.renderOrder=12;this.mesh.frustumCulled=false;this.mesh.visible=false;
  this.mesh.name='Осадки · контакт с лобовым';body.add(this.mesh)
 }
 update(stage,dt){
  const {jet,weather:w,sim}=stage;
  const {glass,elapsed:t,u}=w,level=u.roof.value;
  const rain=w.rain*level,snow=w.snow*level;
  const mask=glass.u.swept.value;
  const rig=jet.rig,inv=u.bodyFromWorld.value;
  if(!rig)return;
  if(rig!==this.rig){this.rig=rig;this.lookup=surface(rig)}
  diff.multiplyMatrices(inv,this.prev);
  const el=diff.elements,move=Math.hypot(el[12],el[13],el[14]);
  this.prev.copy(jet.body.matrixWorld);
  const active=rain+snow>.01;
  if(move>9||!active&&!this.mesh.visible){
   for(const g of this.particles)g.alive=false;
   this.birth=0;this.mesh.visible=false;
   return
  }
  const speed=sim.car.speed,pressure=smooth(speed,8,30);
  const e=inv.elements;
  function local(dst,v){
   return dst.set(e[0]*v.x+e[4]*v.y+e[8]*v.z,e[1]*v.x+e[5]*v.y+e[9]*v.z,e[2]*v.x+e[6]*v.y+e[10]*v.z)
  }
  const rand=this.rand;
  this.birth+=dt*(rain*(50+Math.max(0,speed)*5.3)+snow*(17+Math.max(0,speed)*3.9));
  while(this.birth>=1){
   this.birth--;
   const g=this.particles[this.next];this.next=(this.next+1)%MAX;
   const snowflake=rand()*(rain+snow)<snow;
   const a=rand(),s=.13+.63*rand();
   g.air.set(snowflake?1.31+rand()*.84:1.6+3*w.storm,snowflake?-.76-a*1.12:-7.9-2.8*a,-1.23+rand()*.69);
   local(vRel,worldVelocity.copy(g.air).sub(u.velocity.value));
   if(U*vRel.y-V*vRel.z>=-.12)continue;
   const x=(rand()-.5)*1.47,d=this.lookup(x,s);
   if(!Number.isFinite(d))continue;
   g.age=0;g.seed=a;g.size=snowflake?.005+.012*a:.003+.005*a;
   g.snow=+snowflake;g.mark=false;g.alive=true;g.melt=0;
   coord(g.p,x,s,d).addScaledVector(vRel,-(.022+rand()*.212));
  }
  let n=0;
  for(const g of this.particles){
   if(!g.alive)continue;
   let cold=g.snow,alpha=1;
   g.age+=dt;
   if(!g.mark){
    if(g.age>.64){g.alive=false;continue}
    const p=g.p;old.copy(p);p.applyMatrix4(diff);
    p.addScaledVector(local(vAir,g.air),dt);
    if(g.snow){
     p.x+=dt*.21*Math.sin(t*7+g.seed*62);p.z+=dt*.16*Math.cos(t*6+g.seed*53)
    }
    const a=distance(old),b=distance(p);
    if(b<.11&&a>b){
     // Sweep the complete segment, even when it travels further than the
     // height of the windscreen in one frame at motorway speeds.
     let hit=.011;
     for(let i=0;i<4;i++){
      cross.lerpVectors(old,p,clamp((a-hit)/(a-b),0,1));
      const d=this.lookup(cross.x,span(cross));if(!Number.isFinite(d))break;
      hit=d
     }
     if(b<=hit+.00025){
      cross.lerpVectors(old,p,clamp((a-hit)/(a-b),0,1));
      const d=this.lookup(cross.x,span(cross));
      if(!Number.isFinite(d)||a<d-.009){
       this.totals.missed++;g.alive=false;continue
      }
      this.totals.landed++;
      g.mark=true;g.x=cross.x;g.y=span(cross);g.age=0;g.v=0;
      g.life=g.snow?2.45+2.35*g.seed:1.25+1.96*g.seed
     }
    }
   }
   if(g.mark){
    const melt=smooth(g.age,.09,.65+g.seed*.8);
    if(g.snow&&!g.melt&&melt>.92){this.totals.melted++;g.melt=1}
    cold=g.snow*(1-melt);
    g.v=mix(g.v,(.203*pressure-.051)*(.3+g.seed*g.seed*1.34)*(1-cold),1-Math.exp(-7.3*dt));
    g.y+=dt*g.v;
    g.x+=dt*(.036*g.x*pressure+.007*Math.sin(g.y*47+g.seed*7))*(1-cold);
    const depth=this.lookup(g.x,g.y);
    if(g.age>=g.life||!Number.isFinite(depth)){g.alive=false;continue}
    if(swept(mask,g.x,g.y,this.prevCycle,glass.cycle)){this.totals.wiped++;g.alive=false;continue}
    coord(g.p,g.x,g.y,depth+.00063);
    alpha=1-smooth(g.age,g.life*.58,g.life)
   }
   this.vertices.setXYZ(n,g.p.x,g.p.y,g.p.z);
   this.info.setXYZW(n,g.size*(1-.39*(g.snow-cold)),cold,g.seed,alpha);
   n++
  }
  this.prevCycle=glass.cycle;
  this.mesh.material.uniforms.height.value=stage.renderer.domElement.height;
  this.vertices.needsUpdate=this.info.needsUpdate=true;
  this.mesh.geometry.setDrawRange(0,n);
  this.mesh.visible=n>0
 }
}
