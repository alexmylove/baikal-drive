import * as T from 'three';
import {rng} from './route.js';
import {makeTufts,growTuft} from './lake-bottom.js';
import {portBank} from './port-cliff.js';
import {waterAt,MAX_WATER_LEVEL} from './water-zones.js';

// Closed tyre section and rolled can rims in the same two pooled meshes.
// Vertex tint keeps the worn tread and bare metal readable under the lake fog.
function turned(profile,segments){
 const geo=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments);
 const shades=[],color=new T.Color();
 for(let i=0;i<=segments;i++)for(const [,,c] of profile){
  color.setHex(c);shades.push(color.r,color.g,color.b)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(shades,3));
 return new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.83}))
}
function lakeLitter(){
 const tyre=turned([
  [.205,-.074,0x15191a],[.353,-.091,0x303436],[.391,-.063,0x454947],
  [.391,-.017,0x444843],[.378,-.012,0x131516],[.378,.012,0x131516],
  [.391,.017,0x434844],[.391,.063,0x454946],[.355,.092,0x363936],
  [.235,.094,0x282e2d],[.205,.074,0x252928],[.205,-.074,0x15191a]
 ],20);
 const can=turned([
  [0,-.08,0x838981],[.042,-.08,0xbec5ba],[.047,-.072,0x939c96],
  [.047,-.063,0xb65a36],[.047,.056,0xb65a36],[.039,.072,0xc0c1ae],
  [.041,.08,0xe3e6dc],[.034,.076,0xa0aaa6],[0,.076,0x828e8a]
 ],8);
 return {tyre,can}
}
function settle(mesh,floor,x,z,y,r,lift){
 const up=new T.Vector3(floor(x-r,z)-floor(x+r,z),2*r,floor(x,z-r)-floor(x,z+r)).normalize();
 mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),up);
 mesh.position.set(x,y+lift/up.y,z)
}

// Keep common world-space instances untouched when the lake bed window moves.
// Only retiring/new edge stones share a slot briefly; no second draw or pool.
function bedSnapshot(mesh){
 const n=mesh.count;
 return {n,m:mesh.instanceMatrix.array.slice(0,n*16),c:mesh.instanceColor?.array.slice(0,n*3),sphere:mesh.boundingSphere?.clone()};
}
function bedSwap(mesh,was){
 const next=bedSnapshot(mesh),lookup=new Map(),enter=[],pairs=[];
 const key=(a,i)=>a[i*16+12]+':'+a[i*16+14];
 for(let i=0;i<was.n;i++)lookup.set(key(was.m,i),i);
 for(let i=0;i<next.n;i++)if(!lookup.delete(key(next.m,i)))enter.push(i);
 const leave=[...lookup.values()];
 for(let j=0;j<Math.max(enter.length,leave.length);j++){
  const to=enter[j]??-1; pairs.push([to<0?next.n+j-enter.length:to,leave[j]??-1,to]);
 }
 if(!pairs.length)return null;
 mesh.count=Math.max(was.n,next.n);
 if(was.sphere&&mesh.boundingSphere)mesh.boundingSphere.union(was.sphere);
 // Slots are in ascending destination order. Upload only changed spans
 // during the reveal, not the hundreds of untouched central stones.
 const spans=[];
 for(const [slot] of pairs){
  const last=spans[spans.length-1];
  if(last&&last[0]+last[1]===slot)last[1]++;
  else spans.push([slot,1]);
 }
 return {mesh,was,next,pairs,spans};
}
function bedBlend(row,u){
 if(!row||row.u===u)return;
 const {mesh,was,next,pairs}=row,m=mesh.instanceMatrix.array,c=mesh.instanceColor?.array;
 const old=u<.5,first=row.u===undefined,paint=first||(row.u<.5)!==old;row.u=u;
 const src=old?was:next,a=Math.abs(2*u-1),k=a*a*(3-2*a);
 for(const [slot,from,to] of pairs){
  const i=old?from:to,j=i*16,d=slot*16;
  if(i<0){m.fill(0,d,d+16);m[d+15]=1;continue}
  for(let n=0;n<16;n++)m[d+n]=n<12?src.m[j+n]*k:src.m[j+n];
  if(paint&&c&&src.c)for(let n=0;n<3;n++)c[slot*3+n]=src.c[i*3+n];
 }
 // The first upload must include the complete freshly packed scatter.
 for(const attr of [mesh.instanceMatrix,...(paint&&c?[mesh.instanceColor]:[])]){
  if(first)attr.clearUpdateRanges();
  else for(const [at,n] of row.spans)attr.addUpdateRange(at*attr.itemSize,n*attr.itemSize);
  attr.needsUpdate=true;
 }
 if(u>=1){mesh.count=next.n;if(next.sphere)mesh.boundingSphere.copy(next.sphere)}
}
// Small local tile only while submerged. All objects placed in world coordinates
// on the same triangles the suspension samples. Litter is illustrative.
export class Dive {
 clearTile(){
  if(!this.group)return;
  this.group.removeFromParent();
  const geometries=new Set(),materials=new Set();
  this.group.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);if(o.isInstancedMesh)o.dispose()});
  for(const geo of geometries)geo.dispose();for(const mat of materials)mat.dispose();
  this.bedReveal=null;this.group=this.stones=this.algae=this.litter=null;this.tyres=[]
 }
 clear(){
  this.nearTyre=false;this.waterId=null;
  if(this.submergedView){this.submergedView.lastMirror=-10;this.submergedView=null}
  this.clearTile();
  if(!this.target){this.world=null;return}
  this.pass.geometry.dispose();this.pass.material.dispose();this.target.dispose();
  this.target=this.screen=this.flat=this.pass=this.world=null
 }
 scatter(stage,x,z){
  const world=stage.world,g=this.group;
  const transform=new T.Object3D();
  const floor=(x,z)=>world.contacts.earth(x,z,world.route.past(x,z));
  const cell=44/5,cx=Math.floor(x/cell),cz=Math.floor(z/cell);
  this.x=(cx+.5)*cell;this.z=(cz+.5)*cell;
  const n=world.mobile?430:860;
  // Reuse the same bounded buffers when the eye crosses a tile border.
  // Rebuilding stone geometry/material every 13m was unnecessary churn.
  if(!this.stones){
   this.stones=new T.InstancedMesh(new T.IcosahedronGeometry(),new T.MeshStandardMaterial({roughness:.92}),n);
   this.algae=makeTufts(100);
   this.stones.instanceMatrix.setUsage(T.DynamicDrawUsage);this.algae.instanceMatrix.setUsage(T.DynamicDrawUsage);
   g.add(this.stones,this.algae);this.litter=[];
  }
  const {stones,algae}=this,color=new T.Color();stones.count=0;algae.count=0;
  // Documented types of litter (IrCity, 09.07.2024); the individual points
  // are illustrative. No claim that a real tyre currently lies at a point.
  // Continue beyond the old pier, taking a perpendicular setback from the
  // diagonal OSM shoreline (rather than a transverse axis offset).
  const r=world.route;
  // At 71841 the 11 m point lies under a landing. Set that pair
  // outside the pontoons, in open water over the same section.
  const anchors=[68494,69337,70147,71103,71365,71647,71841,72064,72140].map(s=>r.at(s,r.at(s).bank+(s===71841?26:11)));
  for(const [s,meters] of [[72362,9],[72547,11],[72609,16]]){
   const bank=portBank(s),slope=(portBank(s+2)-portBank(s-2))/4;
   const normal=meters/Math.hypot(slope,1);
   anchors.push(r.at(s-slope*normal,bank+normal))
  }
  const local=anchors.filter(p=>Math.hypot(x-p.x,z-p.z)<=32&&floor(p.x,p.z)<=-.35&&floor(p.x+.54,p.z)<=-.35);
  // Keep the 44 m window anchored to the bed. Switching cameras or
  // resurfacing must not move every rock. Each of the 25 cells owns four
  // tuft slots so distant cells cannot evict plants beside the driver.
  for(let a=cx-2;a<=cx+2;a++)for(let b=cz-2;b<=cz+2;b++){
   const rand=rng(Math.imul(a,73856093)^Math.imul(b,19349663));
   const limit=algae.count+4;
   // Five columns share exactly 172 samples per row (86 on phones).
   const count=Math.floor((a+1)*n/25)-Math.floor(a*n/25);
   for(let i=0;i<count;i++){
    const u=(a+rand())*cell,v=(b+rand())*cell,h=floor(u,v);
    // Graduated gravel pockets in fixed world space. Keep the same random
    // stream and buffer sizes. Limit stone height near the eye and waterline.
    const patch=.5+.27*Math.sin(.31*u+.14*v)+.23*Math.cos(.17*u-.24*v);
    const r=.068+(.13+.41*patch)*rand()**3;
    transform.position.set(u,h-.022,v);transform.rotation.set(rand()*.57,rand()*6.28,rand()*.41);
    transform.scale.set(r,r*.62,r*(.58+rand()));transform.updateMatrix();
    // Row Y bounds vertical extent of the transformed unit icosahedron.
    const m=transform.matrix.elements,extent=Math.hypot(m[1],m[5],m[9]);
    const cap=Math.min(.38,-h);
    if(h<=-.09&&extent>cap){transform.scale.multiplyScalar(cap/extent);transform.updateMatrix()}
    const hue=.06+rand()*.12,sat=.07+rand()*.18,lum=.23+rand()*.26;
    const seed=rand();
    if(h>-.09||local.some(p=>Math.hypot(u-p.x,v-p.z)<.43+r||Math.hypot(u-p.x-.54,v-p.z)<.14+r))continue;
    const j=stones.count++;
    stones.setMatrixAt(j,transform.matrix);
    stones.setColorAt(j,color.setHSL(hue,sat,lum));
    if(algae.count<limit)growTuft(algae,transform,u,h,v,r,seed)
   }
  }
  for(const mesh of [stones,algae]){
   // A jump may interrupt a pending partial reveal. Scatter repacks every slot.
   mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.needsUpdate=true;
   if(mesh.instanceColor){mesh.instanceColor.clearUpdateRanges();mesh.instanceColor.needsUpdate=true}
   // The instances live in world coordinates and the old frustum sphere may
   // be several tiles away. The updated sphere keeps the new tile visible.
   mesh.computeBoundingSphere();
  }
  this.tyres=[];
  let used=0;
  for(const p of local){
   const h=floor(p.x,p.z),canH=floor(p.x+.54,p.z);
   // Pool the small litter meshes too; tile changes cannot force a fresh
   // allocation or retain hidden former locations in the HUD proximity list.
   let pair=this.litter[used++];
   if(!pair){
    pair=lakeLitter();this.litter.push(pair);g.add(pair.tyre,pair.can)
   }
   pair.tyre.visible=pair.can.visible=true;
   settle(pair.tyre,floor,p.x,p.z,h,.32,.073);
   settle(pair.can,floor,p.x+.54,p.z,canH,.075,.037);
   pair.can.rotateZ(Math.PI/2);
   this.tyres.push(pair.tyre)
  }
  for(let i=used;i<this.litter.length;i++)this.litter[i].tyre.visible=this.litter[i].can.visible=false;
 }
 render(stage,p,time){
  const {scene,camera,renderer:r,world}=stage,{x,y,z}=camera.position;
  // The driver can be on the bank while the orbit (or walking) camera is
  // over the lake, and vice versa. The dry road path skips all queries.
  // During actual first-person swimming, the camera can still be below
  // the surface when the fog pass releases it. Keep the same bounded bed
  // under the swimmer's gaze, including at the native +.25m float height.
  const swimming=stage.walk?.swimming&&stage.walk.first&&!world.route.winter;
  if(y>=MAX_WATER_LEVEL-.035&&!swimming||swimming&&y>.30){this.clear();return false}
  const eye=world.route.past(x,z),zone=waterAt(world.route,eye,x,z,25);
  const submerged=!!zone&&y<zone.level-.035;
  const surfaceBed=swimming&&zone?.lake&&y<=zone.level+.30;
  if(!zone||zone.frozen||!submerged&&!surfaceBed||world.contacts.earth(x,z,eye)>=zone.level-.035){this.clear();return false}
  if(this.world&&world!==this.world||this.waterId&&this.waterId!==zone.id)this.clear();
  if(!this.group){
   this.world=world;this.waterId=zone.id;this.group=new T.Group();scene.add(this.group);
   this.tyres=[];if(zone.lake)this.scatter(stage,x,z)
  }else if(zone.lake&&Math.hypot(x-this.x,z-this.z)>13){
   // A real teleport cannot see the previous window. Nearby movement keeps
   // the exact same 860/430 slots and blends only the replaced outer cells.
   if(this.bedReveal)for(const row of this.bedReveal.rows)bedBlend(row,1);
   this.bedReveal=null;
   const near=Math.hypot(x-this.x,z-this.z)<25;
   const old=near?[bedSnapshot(this.stones),bedSnapshot(this.algae)]:null;
   this.scatter(stage,x,z);
   if(old)this.bedReveal={start:time,rows:[bedSwap(this.stones,old[0]),bedSwap(this.algae,old[1])]};
  }
  if(this.bedReveal){
   const u=Math.min(1,Math.max(0,(time-this.bedReveal.start)/.96));
   for(const row of this.bedReveal.rows)bedBlend(row,u);
   if(u===1)this.bedReveal=null;
  }
  // The normal surface renderer sees the same stones. Do not allocate
  // a new framebuffer, submit another pass or emit an underwater hint.
  if(!submerged){this.nearTyre=false;return false}
  // Travelling between seabed tiles must not throw away the framebuffer
  // or recompile the full-screen material. Release them when leaving water.
  if(!this.target){
   this.target=new T.WebGLRenderTarget(1,1);
   this.screen=new T.Scene();this.flat=new T.OrthographicCamera(-1,1,1,-1,0,2);
   this.pass=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{tex:{value:this.target.texture},t:{value:0},depth:{value:0}},
    vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 coord;
    uniform sampler2D tex; uniform float t,depth;
    void main(){
     vec2 offset=vec2(sin(coord.y*36.+t*1.6),cos(coord.x*24.-t*1.18));
     vec3 col=texture2D(tex,coord+offset*.00195*depth).rgb;
     gl_FragColor=vec4(mix(col,col*vec3(.54,.91,.96)+vec3(.004,.035,.038),depth),1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`
   }));
   this.screen.add(this.pass)
  }
  this.nearTyre=this.tyres.some(o=>o.position.distanceTo(camera.position)<9);
  const w=r.domElement.width,h=r.domElement.height,k=Math.min(1,1280/w);
  const rw=Math.floor(w*k),rh=Math.floor(h*k);
  if(this.target.width!==rw||this.target.height!==rh)this.target.setSize(rw,rh);
  const u=this.pass.material.uniforms;u.t.value=time;u.depth.value=Math.min(1,(zone.level-y)*2);
  const fog=scene.fog,last=r.getRenderTarget();
  this.fog??=new T.FogExp2(0x235159,.087);
  scene.fog=this.fog;
  try{
   // This pass returns before the normal road mirrors. Refresh their
   // existing target in the same fog as the cabin, never a second target.
   const {view,sim}=stage;
   if(view.cockpit&&!stage.walk.active&&(!r.shadowMap.enabled||stage.light.sun.shadow.map)){
    if(view!==this.submergedView){view.lastMirror=-10;this.submergedView=view}
    if(sim.time-view.lastMirror>=.33)view.mirrors(scene,sim)
   }
   r.setRenderTarget(this.target);r.render(scene,camera)
  }
  finally{r.setRenderTarget(last);scene.fog=fog}
  r.render(this.screen,this.flat);return true
 }
}
