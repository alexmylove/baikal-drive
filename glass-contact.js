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
  triangle.hx=((b[2]-a[2])*cy-(c[2]-a[2])*by)/det;
  triangle.hy=(bx*(c[2]-a[2])-cx*(b[2]-a[2]))/det;
  const x0=sx(Math.min(a[0],b[0],c[0])),x1=sx(Math.max(a[0],b[0],c[0]));
  const y0=sy(Math.min(a[1],b[1],c[1])),y1=sy(Math.max(a[1],b[1],c[1]));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)grid[32*y+x]?.push(triangle)
 }
 return (x,y,hit)=>{
  if(Math.abs(x)>.8||y<0||y>.9)return NaN;
  for(const {a,b,c,bx,by,cx,cy,hx,hy} of grid[sy(y)*32+sx(x)]){
   const dx=x-a[0],dy=y-a[1],u=dx*cy-dy*cx,v=dy*bx-dx*by;
   if(u>=-.00001&&v>=-.00001&&u+v<=1.00001){
    if(hit){hit.hx=hx;hit.hy=hy}
    return a[2]+(b[2]-a[2])*u+(c[2]-a[2])*v
   }
  }
  return NaN
 }
}

const grainVertex=`
 attribute vec4 info,wake;
 uniform float height;
 varying vec4 style,trail;
 void main(){
  vec4 v=modelViewMatrix*vec4(position,1.);
  style=info;
  float px=height*projectionMatrix[1][1]*.5/max(.01,-v.z);
  float head=clamp(px*info.x,1.3,36.);
  vec3 d=mat3(modelViewMatrix)*wake.xyz;
  vec2 tail=(d.xy+v.xy*d.z/max(.01,-v.z))*px;
  float extent=length(tail);
  float span=min(18.,min(head*3.,extent));
  tail*=span/max(.001,extent);
  v.xy+=.5*tail/px;
  gl_Position=projectionMatrix*v;
  gl_PointSize=head+span;
  trail=vec4(tail*vec2(1.,-1.)/head,span/head,wake.w);
  style.w*=smoothstep(.19,.35,-v.z);
 }
`;
const grainFragment=`
 uniform vec3 glintTint;
 varying vec4 style,trail;
 void main(){
  vec2 p=(gl_PointCoord*2.-1.)*(1.+trail.z)+trail.xy;
  float cold=style.y,press=max(0.,trail.w-1.);
  p.y*=1.+press*.41;
  float r=length(p);
  float alpha=0.;
  if(trail.z>.12){
   vec2 axis=trail.xy/trail.z;
   float t=clamp(.5*dot(p,axis)/trail.z,0.,1.);
   float bend=trail.w*4.*t*(1.-t);
   float across=abs(dot(p,vec2(-axis.y,axis.x))-bend);
   float width=mix(.37,.08,t);
   alpha=.44*(1.-smoothstep(.03,width,across))*smoothstep(.02,.24,t)*(1.-smoothstep(.48,1.,t));
  }
  float d=r;
  if(cold>.02){
   float a=atan(p.y,p.x+.00001)+style.z*3.1;
   d+=cold*(.137*cos(6.*a)+.062*sin(12.*a+style.z*13.));
  }
  float bead=1.-smoothstep(.72,1.,d);
  if(max(bead,alpha)*style.w<.002)discard;
  float spark=exp(-19.*dot(p-vec2(-.34,-.42),p-vec2(-.34,-.42)));
  float rim=smoothstep(.57,.84,r)*(1.-smoothstep(.85,1.02,r));
  // Sky/road gradient folded over a convex water surface. No framebuffer read.
  float lens=p.y*sqrt(max(.0,1.-dot(p,p)))*1.85;
  vec3 water=mix(vec3(.016,.043,.075),vec3(.62,.77,.94),clamp(.24+.54*lens-.22*rim,0.,1.))+spark*2.7*glintTint;
  vec3 snow=vec3(.874,.939,1.04)*(1.12-.33*d);
  vec3 col=mix(water,snow,cold)+rim*(press*.85+.036);
  gl_FragColor=vec4(mix(vec3(.39,.55,.68),col,bead),max(alpha,bead)*style.w*mix(.49,.94,cold));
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
  this.cells=new Uint16Array(66*39);this.totals.joined=0;
  this.ax=this.ay=this.az=this.yaw=this.spin=this.elapsed=this.clock=0;this.initial=true;
  const geo=new T.BufferGeometry();
  this.wake=new T.BufferAttribute(new Float32Array(MAX*4),4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('wake',this.wake);
  this.vertices=new T.BufferAttribute(new Float32Array(MAX*3),3).setUsage(T.DynamicDrawUsage);
  this.info=new T.BufferAttribute(new Float32Array(MAX*4),4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',this.vertices);geo.setAttribute('info',this.info);geo.setDrawRange(0,0);
  const m=new T.ShaderMaterial({vertexShader:grainVertex,fragmentShader:grainFragment,transparent:true,
   depthWrite:false,uniforms:{height:{value:0},glintTint:{value:new T.Color(1,1,1)}}});
  this.mesh=new T.Points(geo,m);
  this.mesh.renderOrder=12;this.mesh.frustumCulled=false;this.mesh.visible=false;
  this.mesh.name='Осадки · контакт с лобовым';body.add(this.mesh)
 }
 // A new trip/season is a hard cut. Do not carry yesterday's physical
 // droplets or partly advanced integration time onto the clean windshield.
 reset(){
  for(const g of this.particles)g.alive=false;
  this.birth=this.elapsed=this.clock=0;
  this.prevCycle=0;this.initial=true;this.mesh.visible=false;
  this.mesh.geometry.setDrawRange(0,0)
 }
 // Combine thawed neighbours on a 25 mm grid. Pass one is in pane
 // coordinates, so a change of yaw cannot reshuffle the existing drops.
 join(g,index){
  const cell=66*(1+Math.floor(g.y*40))+1+Math.floor((g.x+.8)*40);
  for(let dy=-66;dy<=66;dy+=66)for(let k=cell+dy-1;k<=cell+dy+1;k++){
   const j=this.cells[k]-1;
   if(j<0)continue;
   const h=this.particles[j],dx=g.x-h.x,dy=g.y-h.y;
   if(dx*dx+dy*dy>.21*(g.width+h.width)**2)continue;
   const a=g.width**3,b=h.width**3;
   if(a+b>.015**3)continue;
   const t=a/(a+b);
   h.vx=mix(h.vx,g.vx,t);h.vy=mix(h.vy,g.vy,t);
   h.width=Math.cbrt(a+b);h.size=h.width/(1-.39*h.snow);
   h.life=Math.max(h.life,h.age+.42);
   g.alive=false;this.totals.joined++;return
  }
  this.cells[cell]=index+1
 }
 // Project apparent gravity and wind onto the two tangents of the
 // contacted triangle, including its curvature relative to the pane.
 slide(g,dt,cold){
  const ax=this.ax+g.p.z*this.spin+g.x*this.yaw2;
  const ay=this.ay,az=this.az+g.p.z*this.yaw2-g.x*this.spin;
  const normal=U*ay-V*az,slope=V*ay+U*az;
  const hx=g.hx,hy=g.hy,k=(normal-hx*ax-hy*slope)/(1+hx*hx+hy*hy);
  const x=ax+hx*k,y=slope+hy*k;
  const load=Math.sqrt(x*x+y*y),water=1-cold;
  const pin=(.52+1.6*(1-g.seed))*.006/Math.max(.003,g.width);
  const mobility=(.0075+.009*g.seed)*clamp(g.width/.006,.55,1.48)*water*water;
  const f=mobility*Math.max(0,1-pin/Math.max(.001,load));
  const tx=clamp(f*x,-.23,.23),ty=clamp(f*y,-.28,.32);
  const dx=tx-g.vx,dy=ty-g.vy;
  const beforeX=g.x,beforeY=g.y;
  g.x+=tx*dt-dx*this.relax*.11;
  g.y+=ty*dt-dy*this.relax*.11;
  g.vx+=dx*this.relax;g.vy+=dy*this.relax;
  // A slow and a fast wet trace retain the previous direction on reversal.
  g.tipX+=this.fast*(g.x-g.tipX);g.tipY+=this.fast*(g.y-g.tipY);
  g.endX+=this.slow*(beforeX-g.endX);g.endY+=this.slow*(beforeY-g.endY)
 }
 update(stage,dt,tier=0){
  const {jet,weather:w,sim}=stage;
  const {glass,elapsed:t,u}=w,level=u.roof.value;
  const rain=(u.rain?.value??w.rain)*level,snow=(u.snow?.value??w.snow)*level;
  const mask=glass.u.swept.value;
  const rig=jet.rig,inv=u.bodyFromWorld.value;
  if(!rig)return;
  if(rig!==this.rig){this.rig=rig;this.lookup=surface(rig)}
  const active=rain+snow>.01;
  if(!active&&!this.mesh.visible){
   this.prev.copy(jet.body.matrixWorld);this.prevCycle=glass.cycle;
   this.birth=this.elapsed=this.clock=0;this.initial=true;return
  }
  const cap=tier===2?168:tier===1?320:MAX,period=tier===2?1/30:tier===1?1/60:0;
  if(this.cap!==cap){
   if(this.cap>cap)for(let i=cap;i<this.cap;i++)this.particles[i].alive=false;
   this.cap=cap;this.next%=cap;this.clock=period
  }
  this.elapsed+=dt;this.clock+=dt;
  if(this.clock+1e-8<period){
   // Even between motion samples a blade must clear its track immediately.
   if(mask&&this.prevCycle!==glass.cycle){
    let dirty=false;
    for(let i=0;i<cap;i++){
     const g=this.particles[i];
     if(g.alive&&g.mark&&swept(mask,g.x,g.y,this.prevCycle,glass.cycle)){
      g.alive=false;this.info.setW(g.vertex,0);this.totals.wiped++;dirty=true
     }
    }
    if(dirty)this.info.needsUpdate=true;
    this.prevCycle=glass.cycle
   }
   return
  }
  dt=this.elapsed;this.elapsed=0;this.clock=period?clamp(this.clock-period,0,period*.95):0;
  diff.multiplyMatrices(inv,this.prev);
  const el=diff.elements,move=Math.hypot(el[12],el[13],el[14]);
  this.prev.copy(jet.body.matrixWorld);
  if(move>9||dt>.16){
   for(const g of this.particles)g.alive=false;
   this.birth=0;this.mesh.visible=false;this.prevCycle=glass.cycle;this.initial=true;
   this.mesh.geometry.setDrawRange(0,0);return
  }
  const c=sim.car,speed=c.speed,e=inv.elements;
  function local(dst,v){
   return dst.set(e[0]*v.x+e[4]*v.y+e[8]*v.z,e[1]*v.x+e[5]*v.y+e[9]*v.z,e[2]*v.x+e[6]*v.y+e[10]*v.z)
  }
  const a=clamp(c.accel||0,-12,12),b=clamp(c.lateralAccel||0,-12,12);
  const sn=Math.sin(c.heading||0),cs=Math.cos(c.heading||0),yaw=clamp(c.yawRate||0,-2,2);
  local(vRel,worldVelocity.set(-a*sn-b*cs,-9.81,a*cs-b*sn));
  local(vAir,worldVelocity.set(1.7+3*w.storm,0,-.92).sub(u.velocity.value));
  const flow=clamp(vAir.z,-14,28.5);
  const gain=this.initial?1:1-Math.exp(-dt*12);
  this.ax=mix(this.ax,vRel.x+clamp((vAir.x-.7*yaw)*Math.abs(flow)*.012,-4,4),gain);
  this.ay=mix(this.ay,vRel.y,gain);
  this.az=mix(this.az,vRel.z+.029*flow*Math.abs(flow),gain);
  this.spin=mix(this.spin,this.initial||!dt?0:clamp((yaw-this.yaw)/dt,-5,5),gain);
  this.yaw=yaw;this.yaw2=yaw*yaw;this.initial=false;
  this.fast=1-Math.exp(-dt/.066);this.slow=1-Math.exp(-dt/.174);this.relax=1-Math.exp(-dt/.11);
  this.cells.fill(0);
  const rand=this.rand;
  if(active)this.birth+=dt*(rain*(50+Math.max(0,speed)*5.3)+snow*(17+Math.max(0,speed)*3.9))*(tier===2?.51:tier===1?.79:1);
  while(this.birth>=1){
   this.birth--;
   // Prefer unused slots before retiring the oldest part of the ring.
   let slot=this.next;
   for(let j=0;j<8&&this.particles[slot].alive;j++)slot=(slot+1)%cap;
   const g=this.particles[slot];this.next=(slot+1)%cap;
   const snowflake=rand()*(rain+snow)<snow;
   const a=rand(),s=.13+.63*rand();
   vAir.set(snowflake?1.31+rand()*.84:1.6+3*w.storm,snowflake?-.76-a*1.12:-7.9-2.8*a,-1.23+rand()*.69);
   local(vRel,worldVelocity.copy(vAir).sub(u.velocity.value));
   if(U*vRel.y-V*vRel.z>=-.12)continue;
   const x=(rand()-.5)*1.47,d=this.lookup(x,s);
   if(!Number.isFinite(d))continue;
   g.air.copy(vAir);g.age=0;g.seed=a;g.size=snowflake?.005+.012*a:.003+.005*a;
   g.snow=+snowflake;g.mark=false;g.alive=true;g.melt=0;
   coord(g.p,x,s,d).addScaledVector(vRel,-(.022+rand()*.212));
  }
  let n=0;
  for(let i=0;i<cap;i++){
   const g=this.particles[i];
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
      g.mark=true;g.x=cross.x;g.y=span(cross);g.age=0;g.vx=g.vy=0;
      g.tipX=g.endX=g.x;g.tipY=g.endY=g.y;
      g.life=g.snow?2.45+2.35*g.seed:1.25+1.96*g.seed
     }
    }
   }
   if(g.mark){
    const melt=smooth(g.age,.1,.54+g.seed*.36);
    if(g.snow&&!g.melt&&melt>.92){this.totals.melted++;g.melt=1}
    cold=g.snow*(1-melt);
    g.width=g.size*(1-.39*(g.snow-cold));
    const x0=g.x,y0=g.y;
    if(g.age>0)this.slide(g,dt,cold);
    const depth=this.lookup(g.x,g.y,g);
    if(g.age>=g.life||!Number.isFinite(depth)){g.alive=false;continue}
    if(swept(mask,g.x,g.y,this.prevCycle,glass.cycle)||
      swept(mask,.5*(g.x+x0),.5*(g.y+y0),this.prevCycle,glass.cycle)){
     this.totals.wiped++;g.alive=false;continue
    }
    coord(g.p,g.x,g.y,depth+.00063);
    if(!cold)this.join(g,i);
    alpha=1-smooth(g.age,g.life*.58,g.life)
   }
   g.alpha=alpha;g.cold=cold
  }
  for(let i=0;i<cap;i++){
   const g=this.particles[i];if(!g.alive)continue;
   this.vertices.setXYZ(n,g.p.x,g.p.y,g.p.z);
   if(g.mark){
    const press=1-smooth(g.age,0,.117);
    const x=g.endX-g.x,y=g.endY-g.y;
    const bend=clamp((x*(g.tipY-g.y)-y*(g.tipX-g.x))/(Math.sqrt(x*x+y*y)*g.width+.000001),-.48,.48);
    const d=g.hx*x+g.hy*y;
    this.wake.setXYZW(n,x,V*y+U*d,U*y-V*d,press>0?1+press:bend);
    this.info.setXYZW(n,g.width*(1+.43*press),g.cold,g.seed,g.alpha)
   }else{
    this.wake.setXYZW(n,0,0,0,0);
    this.info.setXYZW(n,g.size,g.snow,g.seed,1)
   }
   g.vertex=n++
  }
  this.wake.needsUpdate=true;
  this.prevCycle=glass.cycle;
  this.mesh.material.uniforms.height.value=stage.renderer.domElement.height;
  this.vertices.needsUpdate=this.info.needsUpdate=true;
  this.mesh.geometry.setDrawRange(0,n);
  this.mesh.visible=n>0
 }
}
