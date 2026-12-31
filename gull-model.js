// Original procedural adult gull, white body and tail, pearl-grey
// mantle, black primaries with pale mirrors. A single articulated bird:
// no model downloads, no textures, five material-batched meshes.
import * as T from 'three';
import {smooth,clamp,mix} from './route.js';
const TAU=Math.PI*2;
const palette={
 white:new T.Color(0xf4f5f2),under:new T.Color(0xdce1df),mantle:new T.Color(0x9ca9b9),
 grey:new T.Color(0xb7c2ce),silver:new T.Color(0xd3d9dc),ink:new T.Color(0x242a34),
 black:new T.Color(0x101419),tip:new T.Color(0xf3f2e8),gold:new T.Color(0xe5b34e),
 ochre:new T.Color(0xc58a37),red:new T.Color(0xb44635),eye:new T.Color(0x302a1f),
 iris:new T.Color(0xe1cc88),foot:new T.Color(0xb89c86)
};
const lerpColor=(a,b,t)=>a.clone().lerp(b,clamp(t,0,1));
const shade=(a,v)=>a.clone().multiplyScalar(v);
class Build{
 constructor(){this.pos=[];this.color=[];this.idx=[]}
 vertex(x,y,z,c){const i=this.pos.length/3;this.pos.push(x,y,z);this.color.push(c.r,c.g,c.b);return i}
 tri(a,b,c,flip){if(flip)this.idx.push(a,c,b);else this.idx.push(a,b,c)}
 rings(rows,n,point,flip=false){
  const first=this.pos.length/3;
  for(let i=0;i<rows.length;i++)for(let j=0;j<n;j++){
   const [x,y,z,c]=point(rows[i],i,j*TAU/n);this.vertex(x,y,z,c)
  }
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<n;j++){
   const a=first+i*n+j,b=first+i*n+(j+1)%n,c=a+n,d=b+n;
   this.tri(a,b,c,flip);this.tri(b,d,c,flip)
  }
  for(let j=1;j<n-1;j++){
   this.tri(first,first+j+1,first+j,flip);
   const end=first+(rows.length-1)*n;this.tri(end,end+j,end+j+1,flip)
  }
 }
 sphere(x,y,z,rx,ry,rz,c,segments=12,rings=8){
  const n=segments,rows=Array.from({length:rings+1},(_,i)=>Math.PI*(i/rings-.5));
  this.rings(rows,n,(p,i,a)=>{
   const k=Math.max(.001,Math.cos(p));
   return [x+rx*k*Math.cos(a),y+ry*k*Math.sin(a),z+rz*Math.sin(p),c]
  })
 }
 body(rows,col,segments=18){
  this.rings(rows,segments,([z,y,rx,ry],i,a)=>{const h=Math.sin(a),v=Math.cos(a);return [rx*v,y+ry*h,z,col(i,h,v)]})
 }
 wing(rows,side,col){
  this.rings(rows,16,([x,lead,trail,y,thick],i,a)=>{
   const u=(1-Math.cos(a))*.5,h=Math.sin(a);
   return [side*x,y+thick*h*(.72+.28*Math.sin(Math.PI*u)),mix(lead,trail,u),col(i,h,u)]
  },side<0)
 }
 feather(a,b,width,base,tip,mirror=0){
  const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz)||1,sx=-dz/len,sz=dx/len;
  const rows=[0,.18,.38,.58,.77,.91,1];
  this.rings(rows,6,(t,i,q)=>{
   const profile=[.32,.82,1,.98,.85,.58,.035][i],w=width*profile*.5,camber=.006*Math.sin(Math.PI*t);
   const thick=.0019+.0027*Math.sin(Math.PI*t);
   let c=lerpColor(base,tip,smooth(t,.31,.89));
   if(mirror)c=lerpColor(c,palette.tip,smooth(t,.94,.995)*mirror);
   // Subtle pale margins and a slightly differentiated upper vane.
   c=shade(c,.96+.07*Math.sin(q)+.025*Math.cos(q*2));
   return [mix(a[0],b[0],t)+sx*w*Math.cos(q),mix(a[1],b[1],t)+camber+thick*Math.sin(q),mix(a[2],b[2],t)+sz*w*Math.cos(q),c]
  },true)
 }
 finish(parent,material,name){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.color,3));
  g.setIndex(this.idx);g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,material);mesh.name=name;mesh.castShadow=false;mesh.receiveShadow=false;parent.add(mesh);return mesh
 }
}
function fuselage(group,mat){
 const b=new Build(),p=palette;
 // Long tapered breast and an oval dorsal mantle. The neck narrows
 // towards the rounder white head rather than remaining a flat wedge.
 b.body([
  [-.282,.039,.018,.024],[-.245,.046,.048,.047],[-.193,.034,.071,.061],
  [-.133,.008,.103,.08],[-.062,-.004,.113,.083],[.023,-.003,.108,.077],
  [.096,.004,.094,.061],[.157,.013,.072,.043],[.21,.021,.047,.027],
  [.257,.027,.018,.010],[.274,.027,.003,.003]
 ],(i,h)=>lerpColor(lerpColor(p.white,p.under,(1-h)*.16),p.mantle,smooth(h,.18,.85)*smooth(i,1,3)*(1-smooth(i,8,10))),22);
 b.body([
  [-.394,.067,.013,.019],[-.377,.075,.035,.038],[-.355,.079,.049,.048],
  [-.322,.081,.056,.053],[-.291,.075,.056,.052],[-.263,.059,.047,.045],
  [-.236,.047,.026,.029],[-.221,.043,.005,.009]
 ],(i,h)=>lerpColor(p.under,p.white,smooth(h,-.7,.1)),18);
 // Real tapered upper/lower bill (slightly hooked tip), a warm yellow
 // eye ring and pupil on each side, red gonys mark near the end.
 b.body([
  [-.474,.044,.002,.006],[-.466,.054,.008,.012],[-.447,.06,.015,.013],
  [-.421,.065,.020,.014],[-.391,.066,.023,.013],[-.379,.067,.017,.010]
 ],(i,h)=>lerpColor(p.ochre,p.gold,smooth(h,-.6,.8)),12);
 b.body([
  [-.469,.043,.004,.004],[-.442,.046,.013,.006],[-.418,.049,.019,.008],[-.385,.053,.019,.007],[-.377,.054,.004,.002]
 ],(i,h)=>lerpColor(p.ochre,p.gold,.38+.32*h),10);
 for(let d of [-1,1]){
  b.sphere(d*.0145,.047,-.438,.0025,.005,.0064,p.red,8,5);
  b.sphere(d*.047,.092,-.341,.0085,.013,.013,p.iris,10,7);
  b.sphere(d*.0515,.092,-.341,.007,.010,.010,p.eye,10,7);
  b.sphere(d*.0552,.093,-.342,.0036,.0072,.0072,p.black,10,6);
  b.sphere(d*.0581,.096,-.344,.0017,.0019,.0021,p.white,7,5);
  // Tucked feet under the rear body; clean profile while gliding.
  b.sphere(d*.05,-.068,.109,.016,.010,.047,p.foot,10,6)
 }
 // A white fan tail formed from separate overlapping feathers.
 for(let i=-3;i<=3;i++){
  const t=i/3;
  b.feather([t*.033,.022,.196],[t*.087,.028-.006*Math.abs(t),.332-.024*Math.abs(t)],.043,p.silver,p.white,.5)
 }
 return b.finish(group,mat,'Gull • body head bill eyes tail')
}
function wing(group,mat,d){
 const shoulder=new T.Group();shoulder.position.set(d*.077,.037,-.102);group.add(shoulder);
 const b=new Build(),p=palette;
 const mantle=(i,h)=>h<0?lerpColor(p.silver,p.white,smooth(-h,.05,.95)*.45):lerpColor(p.grey,p.mantle,.38+.14*Math.sin(i*.7));
 b.wing([
  [0,-.116,.18,0,.026],[.036,-.12,.166,.003,.027],
  [.105,-.123,.152,.008,.023],[.178,-.112,.139,.009,.017],
  [.245,-.092,.108,.007,.012],[.275,-.07,.08,.006,.009]
 ],d,mantle);
 // Rounded trailing secondaries overlap each other. Small white edges
 // distinguish the individual vane silhouettes without fake black lines.
 for(let i=0;i<10;i++){
  const u=i/9,x=.037+u*.247,lead=mix(-.045,-.011,u),trail=mix(.194,.127,u);
  b.feather([d*x,.009,lead],[d*(x+.021),-.012,trail],mix(.047,.031,u),p.grey,p.silver,.65)
 }
 const inner=b.finish(shoulder,mat,'Gull • left/right secondary wing');
 const wrist=new T.Group();wrist.position.set(d*.258,.007,-.019);shoulder.add(wrist);
 const c=new Build();
 c.wing([
  [0,-.083,.112,0,.012],[.04,-.071,.106,.004,.011],[.092,-.063,.099,.009,.010],
  [.16,-.041,.083,.012,.008],[.222,-.015,.084,.013,.006],[.267,.012,.079,.014,.004],
  [.291,.04,.067,.014,.002],[.303,.055,.058,.013,.001]
 ],d,(i,h,u)=>{
   const outer=smooth(i,3,6),dark=outer*smooth(u,.27,.87);
   return lerpColor(h>0?p.grey:p.silver,p.ink,dark*.83)
 });
 // The gull's long hand: swept primaries, each a tapered curved vane.
 // Outer flight feathers have black distal panels and cream-white mirrors.
 for(let i=0;i<9;i++){
  const u=i/8,x=.025+.215*u,rootZ=mix(.014,.036,u);
  const out=x+.105-.024*u,tipZ=.117+.10*Math.sin(Math.PI*(u*.88+.08));
  const white=i>=5?1:.13;
  c.feather([d*x,.012,rootZ],[d*out,.004+.01*u,tipZ],mix(.047,.027,u),i<3?p.grey:lerpColor(p.grey,p.ink,.32),i<3?p.silver:p.ink,white)
 }
 const outer=c.finish(wrist,mat,'Gull • left/right primary hand');
 return {shoulder,wrist,inner,outer,d}
}
export function createGull(scene){
 const group=new T.Group();group.name='Переход в чайку';group.visible=false;
 // Standard lighting follows the actual scene (golden hour/night etc.);
 // no shadow pass for this small moving foreground actor. Keep depth
 // writes: the head, body and articulated feathers correctly occlude
 // one another instead of becoming transparent through the wing.
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.83,metalness:0,
  transparent:true,opacity:0,depthWrite:true,emissive:0x10141b,emissiveIntensity:.09});
 const body=fuselage(group,mat),wings=[wing(group,mat,-1),wing(group,mat,1)];
 scene.add(group);
 const displacement=new T.Vector3(),euler=new T.Euler(0,0,0,'YXZ');
 return {group,update(t,cam,night,frame){
  group.visible=t>.48;if(!group.visible)return;
  const arrive=smooth(t,.48,6),beat=TAU*2.35*t;
  const glide=.30*smooth(Math.sin(t*.28+.64),.66,.97);
  const flap=.43*(1-smooth(t,4.6,10.5))+glide;
  for(const {shoulder,wrist,d} of wings){
   // Larger flaps just after launch, grouped strokes during the cruise,
   // distal feathers lagging the shoulder and opening slightly on lift.
   shoulder.rotation.z=d*(.032+Math.sin(beat)*flap+.024*Math.sin(t*.61));
   shoulder.rotation.y=d*(.028+.058*flap*Math.sin(beat-.4));
   shoulder.rotation.x=.026+Math.sin(beat-.6)*flap*.14;
   wrist.rotation.z=d*(.065+.39*flap*Math.sin(beat-1.08));
   wrist.rotation.y=d*(-.012+.10*flap*Math.cos(beat-.85));
  }
  // The spectator is slightly above and behind one shoulder; the bird
  // is never a billboard tied rigidly to the camera's downward pitch.
  const dist=mix(3.35,4.55,arrive),bob=Math.sin(beat-.4)*.053*flap;
  displacement.set(dist*(.125+.038*Math.sin(t*.47)),dist*(-.051+.019*Math.sin(t*.73))+bob,-dist);
  group.position.copy(displacement.applyQuaternion(cam.quaternion).add(cam.position));
  if(frame&&Number.isFinite(frame.heading)){
   const yaw=-frame.heading-.045*Math.sin(t*.38);
   euler.set(clamp((frame.bodyPitch??0)*.62,-.23,.29)+.035*flap*Math.sin(beat),yaw,clamp((frame.roll??0)*1.12,-.36,.36)+.022*Math.sin(t*.52),'YXZ');
   group.quaternion.setFromEuler(euler)
  }else{
   group.quaternion.copy(cam.quaternion);group.rotateX(.08);group.rotateY(-.08*Math.sin(t*.38))
  }
  mat.opacity=smooth(t,.48,3.8);
  mat.emissiveIntensity=.08+.15*(night||0)
 },dispose(){group.removeFromParent();group.traverse(o=>{if(o.isMesh)o.geometry.dispose()});mat.dispose()}}
}
