import * as T from 'three';
import {clamp,mix,smooth} from './route.js';

// A reusable mask maps every point on the curved windshield to the outgoing
// and returning blade times. Both the motion and the swept area come from
// the measured paths exported in Wiper_L / Wiper_R, including the flex.
let sweepAtlas;
function bladeAtlas(rig){
 if(sweepAtlas)return sweepAtlas;
 const width=928,height=512,rgba=new Uint8Array(width*height*4);
 const clip=rig.animations.find(v=>v.name==='Wipers');
 for(const [side,key] of ['Wiper_L','Wiper_R'].entries()){
  const {trace,maxRad}=rig.get(key).userData;
  const track=clip.tracks.find(t=>t.name===key+'.quaternion');
  const angles=Array.from(track.times,(_,i)=>2*Math.acos(clamp(track.values[4*i+3],-1,1))/maxRad);
  function timeFor(v,returning){
   for(let i=1;i<angles.length;i++){
    const a=angles[i-1],b=angles[i];
    if(returning?b<a&&a>=v&&v>=b:a<b&&a<=v&&v<=b)
     return mix(track.times[i-1],track.times[i],(v-a)/(b-a))/clip.duration
   }
   return v>.92?.465:returning?.98:0
  }
  function point(i,j){
   const t=i/(trace.length-1);
   return [(trace[i][2*j]/1600+.5)*width,trace[i][2*j+1]*height/900,timeFor(t,false),timeFor(t,true)]
  }
  function tri(a,b,c){
   const det=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
   if(Math.abs(det)<.01)return;
   const l=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),r=Math.min(width-1,Math.ceil(Math.max(a[0],b[0],c[0])));
   const lo=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),hi=Math.min(height-1,Math.ceil(Math.max(a[1],b[1],c[1])));
   // Each blade step is a long, thin triangle. Bound the candidate pixels
   // per row using the same tolerance as the exact pixel-centre test below.
   const left=[],right=[];
   function edge(dx,dy,limit){
    if(Math.abs(dx)<1e-10)return; // Nearly horizontal. Keep the wider bounds.
    (dx>0?left:right).push({x:a[0]-.5+limit/dx,slope:-dy/dx})
   }
   edge((c[1]-a[1])/det,(a[0]-c[0])/det,-.001); // u
   edge((a[1]-b[1])/det,(b[0]-a[0])/det,-.001); // v
   edge((b[1]-c[1])/det,(c[0]-b[0])/det,-1.001); // -(u+v)
   for(let y=lo;y<=hi;y++){
    const row=y+.5-a[1];
    let start=l,end=r;
    for(const e of left)start=Math.max(start,e.x+row*e.slope);
    for(const e of right)end=Math.min(end,e.x+row*e.slope);
    // Round outwards. Preserve edge ownership and interpolation order.
    for(let x=Math.floor(start),last=Math.ceil(end);x<=last;x++){
     const u=((x+.5-a[0])*(c[1]-a[1])-(y+.5-a[1])*(c[0]-a[0]))/det;
     const v=((y+.5-a[1])*(b[0]-a[0])-(x+.5-a[0])*(b[1]-a[1]))/det;
     if(u<-.001||v<-.001||u+v>1.001)continue;
     for(let k=0;k<2;k++)rgba[(y*width+x)*4+2*side+k]=1+Math.round(253*((1-u-v)*a[2+k]+u*b[2+k]+v*c[2+k]))
    }
   }
  }
  for(let i=1;i<trace.length;i++){
   const a=point(i-1,0),b=point(i-1,1),c=point(i,1),d=point(i,0);
   tri(a,b,c);tri(a,c,d)
  }
 }
 const tex=new T.DataTexture(rgba,width,height,T.RGBAFormat);
 tex.needsUpdate=true;sweepAtlas=tex;return tex
}
export const paneVertex=`
 #include <common>
 #include <morphtarget_pars_vertex>
 varying vec2 plane;
 varying float level;
 uniform vec3 offset,units;
 uniform float pane;
 void main(){
  #include <morphinstance_vertex>
  #include <begin_vertex>
  #include <morphtarget_vertex>
  vec3 rest=position*units+offset;
  vec3 moving=transformed*units+offset;
  level=moving.y;
  if(pane<.5)plane=vec2(-rest.z,dot(rest.xy-vec2(-1.178,.981),vec2(.8951628,.4457393)));
  else if(pane<1.5)plane=vec2(-rest.z,(-rest.x+1.763)*.927+(rest.y-1.063)*.372);
  else plane=vec2(rest.x,(rest.y-.92)*1.06);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);
 }`;
const fragment=`
 varying vec2 plane;
 varying float level;
 uniform vec3 glintTint;
 uniform vec2 advection;
 uniform vec2 runoff;
 uniform sampler2D swept;
 uniform float time,cycle,intensity,speed,frost,pane,seed,parked,inside,sideFlow;
 float hash(vec2 v){
  vec3 p=fract(v.xyx*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
 }
 float since(vec2 t){
  if(t.y<.002)return 1.;
  vec2 pass=fract(cycle-(t*255.-1.)/253.);
  return min(pass.x,pass.y);
 }
 // Small stationary beads grow and coalesce. A moving drop leaves a
 // narrow wet tail. Airflow displaces it towards the rear on door glass.
 vec4 bead(vec2 pt,float size,float layer,float fresh,float flow,float air){
  vec2 g=pt*size;
  float t=time*(.53+.12*intensity);
  vec2 id=floor(g);
  float rnd=hash(id+layer),k=hash(id+.84+layer);
  float age=fract(t*(.094+.52*k)+rnd*7.+layer);
  float born=step(.16+.27*(1.-intensity),k);
  float fall=smoothstep(.43,1.,age);
  vec2 center=vec2(.23+.54*rnd,.37+.45*k);
  vec2 d=fract(g)-center;
  float slide=pane<.5&&inside>.5?0.:step(.6,rnd)*fall;
  vec2 drag=pane<.5?vec2(0.,mix(.31,-.43,speed)):pane>1.5?vec2(-sideFlow*.64,.31-.23*speed):vec2(0.,.28);
  d+=drag*slide;
  d.y*=.82+.24*rnd-.14*flow;
  float r=(.047+.165*k*k+.026*flow)*smoothstep(0.,.11,age)*(1.-smoothstep(.88,1.,age));
  float eps=clamp(.65*fwidth(d.x),.014,.1);
  float presence=born*smoothstep(.045+.29*rnd,.11+.43*rnd,fresh);
  float shape=1.-smoothstep(max(.001,r-eps),r+eps,length(d));
  vec2 h=d/max(.02,r);
  float glint=exp(-19.*dot(h-vec2(-.3,.57),h-vec2(-.3,.57)));
  float sheen=exp(-9.*dot(h-vec2(.05,-.65),h-vec2(.05,-.65)));
  float edge=smoothstep(.59,.93,length(h));
  vec3 col=mix(vec3(.012,.026,.037),vec3(.65,.83,.97),clamp(.091-.32*h.y+.38*edge*(1.-1.53*inside)+sheen*.7,0.,1.));
  col+=glintTint*glint*3.4;
  col=mix(col,vec3(.85,.89,.98),frost*(1.-smoothstep(.1,.35,age))*.83);
  float film=shape*(.36+.44*glint+.13*edge+.09*flow);
  return vec4(col,film*presence);
 }
 vec4 trickles(vec2 p,float fresh,float air){
  // Advect the wet film in pane coordinates. Advection integrates air
  // speed over time, so coming to a stop never teleports existing beads.
  vec2 drift=pane<.5?advection:pane>1.5?runoff:vec2(0.,-time*.048);
  vec2 direction=pane<.5?vec2(0.,mix(-1.,1.,speed)):pane>1.5?vec2(sideFlow,-.5+.4*speed):vec2(0.,-1.);
  vec2 raw=p-drift;
  // Keep the drop centre in its own cell. Rotate its short tail in place,
  // never the entire random grid when the airflow changes direction.
  vec2 g=raw*11.;
  vec2 cell=floor(g);
  float rnd=hash(cell+seed),k=hash(cell+seed+27.1);
  vec2 at=fract(g)-vec2(.31+.38*rnd,.44+.12*k);
  vec2 axis=normalize(direction+vec2(.001,.00011));
  float y=-dot(at,axis)*1.13;
  float wobble=.029*sin(12.*y+cell.x)*smoothstep(.01,.18,y);
  float x=(dot(at,vec2(-axis.y,axis.x))-wobble)*3.25;
  float live=smoothstep(.03,.24,fresh)*smoothstep(.52,.9,k);
  float r=.057+k*.055;
  float tail=smoothstep(.03,.35,length(direction))*(1.-smoothstep(.004,.045,abs(x)))*smoothstep(-.012,.025,y)*(1.-smoothstep(.01,.56,y));
  vec2 d=vec2(x,y*2.8)/r;
  float shape=1.-smoothstep(.62,1.14,length(d));
  float glint=exp(-9.*dot(d-vec2(-.43,.35),d-vec2(-.43,.35)));
  float tone=clamp(.24-.43*d.y+.18*abs(d.x),0.,1.);
  vec3 col=mix(vec3(.31,.44,.53),mix(vec3(.019,.032,.06),vec3(.91,.97,1.),tone)+glintTint*glint*3.,shape);
  return vec4(col,max(.16*tail,shape*(.43+.4*glint))*live);
 }
 void main(){
  vec4 timing=texture2D(swept,vec2(plane.x/1.6+.5,plane.y/.9));
  float fresh=pane<.5?min(1.,min(since(timing.xy),since(timing.zw))+parked):1.;
  float air=pane>1.5?speed:0.;
  vec2 q=plane+vec2(seed,.17*seed);
  vec4 a=bead(q,36.,.24,fresh,0.,air);
  vec4 b=bead(q,78.,12.87,fresh,0.,air);
  vec4 d=a.a>b.a?a:b;
  // Actual cockpit runoff and melting grains are drawn by GlassContact.
  // Keep the fine suspended beads, but don't slide a second film over them.
  if(pane>.5||inside<.5){
   vec2 drift=pane<.5?-advection*.54:pane>1.5?-runoff*.57:vec2(0.,time*.029);
   vec4 c=bead(q+drift,23.,4.72,fresh,1.,air);if(c.a>d.a)d=c;
   vec4 e=trickles(plane,fresh,air);if(e.a>d.a)d=e;
  }else{
   // In pane metres, fine beads gather above the blade tips and by the posts.
   float fringe=max(smoothstep(.43,.64,abs(plane.x)),smoothstep(.48,.75,plane.y));
   d.a*=mix(.32,1.08,fringe);
  }
  float fog=.014+.018*fresh;
  float amount=intensity*(pane>1.5?smoothstep(.93,.947,level):1.);
  float wet=d.a*amount*(1.-frost*.48);
  gl_FragColor=vec4(mix(vec3(.32,.44,.56),d.rgb,smoothstep(.003,.084,wet)),max(fog*amount,wet)*mix(.77,1.,inside));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
// Attaching hidden shader meshes for compilation must not advance runoff
// on a dry rig, even after switching models. Only first wet use activates it.
const panes=new WeakMap(),fitted=new WeakMap();
function fit(rig,uniforms){
 if(fitted.has(rig))return fitted.get(rig);
 const list=rig.allGlass.map((mesh,i)=>{
  const offset=mesh.position.clone();
  if(i===3||i===4)offset.add(mesh.parent.position);
  const u={...uniforms,units:{value:mesh.scale},offset:{value:offset},pane:{value:i===0?0:i===1?1:2},seed:{value:i*6.79+.41}};
  const mat=new T.ShaderMaterial({vertexShader:paneVertex,fragmentShader:fragment,uniforms:u,transparent:true,side:T.DoubleSide,depthWrite:false});
  mat.forceSinglePass=true;
  const drops=new T.Mesh(mesh.geometry,mat);
  drops.morphTargetInfluences=mesh.morphTargetInfluences;
  // The GPU uses the same morphed positions as its parent pane. Three's
  // conservative geometry sphere includes the full window travel.
  drops.name='Rain / '+mesh.name;drops.renderOrder=10;
  mesh.add(drops);return drops
 });
 fitted.set(rig,list);return list
}
export class Windshield{
 constructor(jet){
  this.jet=jet;
  this.u=Object.fromEntries(['intensity','time','frost','cycle','speed','swept','parked','inside'].map(x=>[x,{value:0}]));
  this.u.advection={value:new T.Vector2()};this.u.runoff={value:new T.Vector2()};
  this.u.glintTint={value:new T.Color(1,1,1)};
  this.u.sideFlow={value:0};this.reset()
 }
 reset(){
  this.cycle=0;this.water=0;this.rest=0;
  this.u.advection.value.set(0,0);this.u.runoff.value.set(0,0);
  if(this.list)for(const card of this.list)card.visible=false;
  this.jet.wipe?.(0)
 }
 preparePanes(){
  if(!this.rig||this.list)return;
  for(const card of fit(this.rig,this.u))card.visible=false
 }
 update({dt,time,rain,snow,storm,speed,cockpit,engine}){
  const intensity=Math.max(rain,snow*.62);
  this.water=mix(this.water,intensity,1-Math.exp(-dt*(this.water>intensity?.78:4.7)));
  const mode=this.jet.wiperMode||'auto';
  const sweep=mode==='low'||mode==='high'||(mode==='auto'&&intensity>.09);
  const moving=engine&&(sweep||this.cycle>0);
  if(moving)this.cycle+=dt*(mode==='low'?.55:mode==='high'?1.26:.43+.4*rain+.35*storm);
  if(this.cycle>=1)this.cycle=sweep?this.cycle-1:0;
  this.rest=moving?0:Math.min(1,this.rest+dt*.72);
  this.jet.wipe?.(this.cycle);
  const rig=this.jet.rig;
  if(!rig)return;
  const visible=this.water>.009;
  if(this.rig!==rig){
   this.list=panes.get(rig);this.rig=rig
  }
  const u=this.u;
  if(visible&&!this.list){
   u.swept.value=bladeAtlas(rig);this.list=fit(rig,u)
   panes.set(rig,this.list)
  }
  if(!this.list)return;
  for(let i=0;i<this.list.length;i++){
   this.list[i].visible=visible&&(i<3||this.jet.state.windows[i-3]<.98||i>4)
  }
  u.time.value=time;u.cycle.value=this.cycle;u.intensity.value=this.water;u.frost.value=snow;
  u.inside.value=+cockpit;u.parked.value=this.rest;u.speed.value=smooth(speed,8,30);
  const shear=clamp(speed*Math.abs(speed)/(27*27),-.53,1.3);
  u.sideFlow.value=shear;
  const film=dt*(1-.63*snow);
  u.advection.value.y+=film*(.203*u.speed.value-.051);
  u.runoff.value.x+=film*.225*shear;
  u.runoff.value.y-=film*(.046-.036*Math.min(1,Math.abs(shear)))
 }
}
