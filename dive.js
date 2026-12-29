import * as T from 'three';
import {rng} from './route.js';
import {makeTufts,growTuft} from './lake-bottom.js';

// Small local tile only while submerged. All objects placed in world coordinates
// on the same triangles the suspension samples. Litter is illustrative.
export class Dive {
 clearTile(){
  if(!this.group)return;
  this.group.removeFromParent();
  this.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()});
  this.group=null;this.tyres=[]
 }
 clear(){
  this.nearTyre=false;
  if(this.submergedView){this.submergedView.lastMirror=-10;this.submergedView=null}
  this.clearTile();
  if(!this.target)return;
  this.pass.geometry.dispose();this.pass.material.dispose();this.target.dispose();
  this.target=this.screen=this.flat=this.pass=this.world=null
 }
 scatter(stage,x,z){
  const world=stage.world,g=this.group,rand=rng(Math.floor(x/20)*31+Math.floor(z/20));
  const transform=new T.Object3D();
  const floor=(x,z)=>world.contacts.earth(x,z,world.route.past(x,z));
  this.x=x;this.z=z;
  const n=world.mobile?430:860;
  const stones=new T.InstancedMesh(new T.IcosahedronGeometry(),new T.MeshStandardMaterial({roughness:.92}),n);
  const algae=makeTufts(100);
  stones.count=0;
  for(let i=0;i<n;i++){
   const u=x+rand()*44-22,v=z+rand()*44-22,h=floor(u,v),r=.068+.54*rand()**3;
   transform.position.set(u,h-.022,v);transform.rotation.set(rand()*.57,rand()*6.28,rand()*.41);
   transform.scale.set(r,r*.62,r*(.58+rand()));transform.updateMatrix();
   const hue=.06+rand()*.12,sat=.07+rand()*.18,lum=.23+rand()*.26;
   const seed=i<100?rand():Math.abs(Math.sin(u*23.17+v*9.51));
   if(h>-.09)continue;
   const j=stones.count++;
   stones.setMatrixAt(j,transform.matrix);
   stones.setColorAt(j,new T.Color().setHSL(hue,sat,lum));
   growTuft(algae,transform,u,h,v,r,seed)
  }
  g.add(stones,algae);
  this.tyres=[];
  for(const s of [68494,69337,70147,71103,71365,71647,71841,72064]){
   const a=world.route.at(s),p=world.route.at(s,a.bank+11);
   if(Math.hypot(x-p.x,z-p.z)>32)continue;
   const h=floor(p.x,p.z);
   const tyre=new T.Mesh(new T.TorusGeometry(.298,.095,9,30),new T.MeshStandardMaterial({color:0x222322}));
   tyre.position.set(p.x,h+.073,p.z);tyre.rotation.x=1.48;
   g.add(tyre);this.tyres.push(tyre);
   const can=new T.Mesh(new T.CylinderGeometry(.047,.046,.16,8),new T.MeshStandardMaterial({color:0xb88658}));
   can.position.set(p.x+.54,floor(p.x+.54,p.z)+.037,p.z);can.rotation.z=1.57;g.add(can)
  }
 }
 render(stage,p,time){
  const {scene,camera,renderer:r,world}=stage,{x,y,z}=camera.position;
  // The driver can be on the bank while the orbit (or walking) camera is
  // over the lake, and vice versa. The dry road path skips all queries.
  if(y>=-.035){this.clear();return false}
  const eye=world.route.past(x,z);
  if(eye.s<64420||(world.winter&&eye.s>=67889)||
     eye.d<(eye.s>=72300?eye.bank-25:Math.max(4,eye.bank-25))||
     world.contacts.earth(x,z,eye)>=-.035){this.clear();return false}
  if(this.world&&world!==this.world)this.clear();
  if(this.group&&Math.hypot(x-this.x,z-this.z)>13)this.clearTile();
  if(!this.group){
   this.world=world;this.group=new T.Group();scene.add(this.group);
   this.scatter(stage,x,z)
  }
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
  this.target.setSize(Math.floor(w*k),Math.floor(h*k));
  const u=this.pass.material.uniforms;u.t.value=time;u.depth.value=Math.min(1,-y*2);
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
