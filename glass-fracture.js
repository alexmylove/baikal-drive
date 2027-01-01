import * as T from 'three';
import {rng,clamp,smooth} from './route.js';
import {paneVertex} from './windshield.js';

// A cluster of radial fissures in the glass laminate. All measures are in
// metres on the original undeformed pane. The window mechanism, opening
// door and the wipers use this same surface, but only the water is wiped.
const fragment=`
 varying vec2 plane;
 varying float level;
 uniform vec4 stampRect;
 uniform float pane;
 uniform sampler2D marks;
 void main(){
  vec2 uv=(plane-stampRect.xy)/stampRect.zw;
  if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))discard;
  vec4 tint=texture2D(marks,uv);
  if(pane>1.5)tint.a*=smoothstep(.936,.954,level);
  if(tint.a<.004)discard;
  gl_FragColor=tint;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
`;
function paint(ctx,impact,x,y,seed){
 const rand=rng(seed),power=smooth(impact,5,21);
 const delta=.08+.21*power,count=5+Math.floor(rand()*3+power*4);
 const spokes=[];
 function line(path,w,alpha){
  ctx.lineWidth=w;ctx.lineCap='round';ctx.lineJoin='round';
  ctx.save();ctx.translate(.0008,-.00089);
  ctx.strokeStyle='rgba(9,24,32,'+alpha*.72+')';ctx.stroke(path);ctx.restore();
  ctx.strokeStyle='rgba(232,249,255,'+alpha+')';ctx.stroke(path)
 }
 function branch(x,y,angle,length,steps,thickness,sub){
  const path=new Path2D();path.moveTo(x,y);
  const pts=[];
  for(let i=0;i<steps;i++){
   angle+=(rand()-.5)*.303;
   const a=angle+(rand()-.5)*.68;
   x+=Math.cos(a)*length/steps;y+=Math.sin(a)*length/steps;
   path.lineTo(x,y);pts.push([x,y]);
   if(!sub&&i>1&&i<steps-2&&rand()<.136)
    branch(x,y,angle+(rand()<.5?1:-1)*(.51+rand()*.63),length*.18,5,thickness*.64,true);
  }
  line(path,thickness,sub?.39:.49+rand()*.23);return pts
 }
 for(let i=0;i<count;i++){
  const theta=(i+rand()*.54)*Math.PI*2/count;
  const length=delta*(.25+rand()*.97);
  spokes.push(branch(x,y,theta,length,12,.00078+rand()*.00134,false))
 }
 for(let j=0;j<4;j++)for(let i=0;i<count;i++){
  if(rand()>.87-j*.128)continue;
  const a=spokes[i][j],b=spokes[(i+1)%count][j];
  const seg=new Path2D();seg.moveTo(...a);seg.quadraticCurveTo((a[0]+b[0]+x)/3,(a[1]+b[1]+y)/3,...b);
  line(seg,.00113,.4+rand()*.21)
 }
 ctx.fillStyle='#e7f2feab';
 for(let i=0;i<34;i++){
  const a=rand()*6.284,r=.011*rand()**2;
  ctx.fillRect(x+r*Math.cos(a),y+r*Math.sin(a),.0025*rand(),.0025*rand())
 }
}
function createMask(i){
 const canv=document.createElement('canvas'),side=i>=3;
 const region=i===0?[-.8,0,1.6,.9]:i===1?[-.69,0,1.38,.8]:[i<5?-.82:.188,0,1.03,.49];
 canv.width=side?1024:1792;canv.height=side?512:1024;
 const ctx=canv.getContext('2d');
 ctx.setTransform(canv.width/region[2],0,0,-canv.height/region[3],0,canv.height);
 ctx.translate(-region[0],-region[1]);
 const tex=new T.CanvasTexture(canv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 return {tex,ctx,region,marks:[]}
}
export function glassDamage(){
 const masks=new Map(),layers=new Map();let rig;
 function show(i){
  if(!rig||!masks.has(i))return;
  const mesh=rig.allGlass[i];
  let overlay=layers.get(mesh);
  const {tex,region}=masks.get(i);
  if(!overlay){
   const offset=mesh.position.clone();if(i===3||i===4)offset.add(mesh.parent.position);
   const mat=new T.ShaderMaterial({vertexShader:paneVertex,fragmentShader:fragment,
    uniforms:{pane:{value:i===0?0:i===1?1:2},units:{value:mesh.scale},offset:{value:offset},
     stampRect:{value:new T.Vector4(...region)},marks:{value:tex}},
    transparent:true,depthWrite:false,side:T.DoubleSide});
   mat.forceSinglePass=true;
   overlay=new T.Mesh(mesh.geometry,mat);overlay.name='Fissures · '+mesh.name;
   overlay.renderOrder=11;overlay.frustumCulled=false;
   overlay.morphTargetInfluences=mesh.morphTargetInfluences;
   mesh.add(overlay);layers.set(mesh,overlay)
  }
  overlay.material.uniforms.marks.value=tex;overlay.visible=true
 }
 function stamp(i,x,y,impact,replay=false){
  if(!masks.has(i))masks.set(i,createMask(i));
  const mask=masks.get(i);
  const marks=mask.marks,seed=19743+1843*i;
  // A repeat must exceed the strongest nearby crack, even before the
  // pane fills up. Keep the original first-match rule for old saves.
  let near;
  for(const m of marks)if(Math.hypot(m.x-x,m.y-y)<.156){
   if(!near||m.impact>=near.impact)near=m;
   if(replay)break;
  }
  if(marks.length>=3){
   // A fourth strike can still spread a crack on the same side pane.
   // Keep its origin and seed, never evict a distant fracture.
   if(i<3||replay||!near)return;
   if(near.impact>=21||impact<near.impact+3)return;
   near.impact=impact;
   mask.ctx.clearRect(...mask.region);
   for(const [n,m] of marks.entries())paint(mask.ctx,m.impact,m.x,m.y,seed+(n+1)*193)
  }else{
   // Saved side marks are final cracks, not chronological impacts. An
   // upgraded earlier mark must not suppress a later one on reload.
   if(near&&(!replay||i<3)&&impact<near.impact+3)return;
   marks.push({x,y,impact});
   paint(mask.ctx,impact,x,y,seed+marks.length*193)
  }
  mask.tex.needsUpdate=true;show(i)
 }
 return {
  masks,
  attach(next){rig=next;for(const i of masks.keys())show(i)},
  snapshot(){
   const list=[];
   for(const [i,mask] of masks)for(const m of mask.marks)list.push([i,m.x,m.y,m.impact]);
   return list
  },
  restore(list){
   if(!Array.isArray(list))return;
   for(const a of list.slice(0,18)){
    if(!Array.isArray(a)||a.length!==4||!a.every(Number.isFinite))continue;
    const [i,x,y,impact]=a;
    if(![0,1,3,4,5,6].includes(i)||Math.abs(x)>1||y<0||y>1||impact<5||impact>300)continue;
    stamp(i,x,y,impact,true);
   }
  },
  impact({x,z,impact,nx=0,nz=0,y=.58,ground=false}){
   if(!Number.isFinite(impact)||impact<5.4)return;
   // A low sill/valance landing is below the glass. Only transmit the
   // existing severe-impact load through the pillars in this case.
   if(ground&&y<.45&&impact<19)return;
   const side=x<0?-1:1,energy=smooth(impact,6,24);
   if(z< -1.32&&impact>7.5){
    stamp(0,side*(.455+.124*clamp(Math.abs(x),0,1)),.156+energy*.091,impact);
    if(impact>19)stamp(0,side*.4,.704,impact*.61)
   }
   if(z>1.41&&impact>8.3)stamp(1,side*.49,.14+.174*energy,impact);
   if(Math.abs(x)>.53&&Math.abs(z)<1.76&&(Math.abs(nx)>.39||Math.abs(nz)<.66)){
    const index=(side<0?3:4)+(z>.29?2:0);
    const u=index<=4?clamp(z-.1075,-.51,.04):clamp(z-.1075,.32,.79);
    stamp(index,u,.14+.083*energy,impact)
   }
  },
  reset(){
   for(const card of layers.values()){card.visible=false;card.material.uniforms.marks.value=null}
   for(const mask of masks.values())mask.tex.dispose();masks.clear()
  }
 }
}
