// A recreation spot requested for the game, not a mapped facility.
// Use the same frame for drawing, contacts, seat approach and animation.
import * as T from 'three';
import {axis,at,Batch} from './mesh.js';
import {lakeBench} from './lake-information.js';

const heading=Math.atan2(5.38,-40.52);
const shore=axis(23089.73,0,34316.87,heading);
const point=(u,v)=>{
 const [x,,z]=at(shore,u,0,v);
 return axis(x,0,z,heading)
};
export const bench=point(2.48,46.17);
export const pit=point(2.63,48.56);
const [x,,z]=at(bench,0,0,.78);
export const stand={x,z};
export function canRest(p){
 return !!p&&p.h<3.1&&Math.hypot(p.x-stand.x,p.z-stand.z)<10.6
}

export function shoreRest(b,g,terrain,winter){
 const s=b.solid;
 const q=axis(bench.x,terrain(bench.x,bench.z),bench.z,heading);
 lakeBench(b,q,winter,'castle-bench');
 // Legs reach through the local shingle grade. The boards stay level.
 for(const u of [-.706,.706])for(const v of [-.18,.18])b.metal.box(q,u,-.202,v,.076,.258,.077,0x354244);
 const f=axis(pit.x,terrain(pit.x,pit.z),pit.z,heading);
 s.contact?.circle(f.x,f.y-.12,f.z,.486,.921,'castle-fire');
 // The lit end of a fire is not a street bulb: register its actual warm source
 // in the owning streamed sector, not the distant street-light billboard list.
 // The existing 1/2/4-slot night pool lights all nearby standard materials.
 g.userData.campEmitter=[f.x,f.y+.78,f.z,false,0,'campfire'];
 const sample=(u,v,h)=>{
  const [x,,z]=at(f,u,0,v);return [x,terrain(x,z)+h,z]
 };
 for(let i=0;i<14;i++){
  const a=i*Math.PI/7,c=Math.cos(a),d=Math.sin(a),r=.422+.012*Math.cos(a*3);
  const p=sample(r*c,r*d,-.06),t=sample(r*c,r*d,.114+.028*Math.sin(a*5));
  s.rod(p,t,.113,[0x504943,0x6d675c,0x786f68,0x79695e][i%4],6,.094);
  for(let j=0;j<6;j++){
   const rim=k=>[t[0]+.094*Math.cos(k*Math.PI/3),t[1],t[2]+.094*Math.sin(k*Math.PI/3)];
   s.tri(rim(j+1),rim(j),[t[0],t[1]+.046,t[2]],i%2?0x998977:0x867767)
  }
 }
 for(let i=0;i<5;i++){
  const a=i*2.513,dx=Math.cos(a),dz=Math.sin(a);
  s.rod(sample(.321*dx,.321*dz,.078),at(f,-.093*dx,.221+i*.014,-.093*dz),
   .061,i%2?0x67402a:0x391e17,7,.044)
 }
 // Single, short range mesh, updated only when the culler submits it.
 // No loops, lights or world renderer changes are needed outside S286.
 const geo=new Batch(),tips=[];
 for(let i=0;i<14;i++){
  const a=i*2.3999,d=i<3?.043:.045+.187*(i%6)/5,u=d*Math.cos(a),v=d*Math.sin(a);
  const h=.445+.281*(1-d*4)+.069*Math.sin(a),w=.095+.033*Math.cos(a);
  const rim=(k,y,r)=>[u+r*Math.cos(k*1.256637),y,v+r*Math.sin(k*1.256637)];
  for(let k=0;k<5;k++){
   const m=rim(k,.263,w*.81),n=rim(k+1,.263,w*.81);
   geo.quad(rim(k,.036,w),rim(k+1,.036,w),n,m,i%3?0xff7018:0xffc733);
   const j=geo.pos.length/3;tips.push([j+2,u,v,h,a]);
   geo.tri(m,n,[u,h,v],i%3?0xffc231:0xffe58b);
   geo.color[(j+2)*3+1]=.047;geo.color[(j+2)*3+2]=.003
  }
 }
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
 mat.userData.local=true;
 const fire=geo.emit(g,mat,false,false);
 fire.name='Shore · coals';fire.position.set(f.x,f.y+.009,f.z);
 fire.geometry.boundingSphere.radius+=.14;
 const pos=fire.geometry.attributes.position;
 pos.setUsage(T.DynamicDrawUsage);
 fire.onBeforeRender=(renderer,scene,camera)=>{
  if(camera.position.distanceToSquared(fire.position)>64*64)return;
  const t=performance.now()*.001;
  for(const [i,x,z,h,a] of tips){
   const k=t*9.2+a;
   pos.setXYZ(i,x+.049*Math.sin(k)+.083*Math.sin(t*2.3),h*(.94+.142*Math.cos(1.59*k)+.089*Math.sin(2.1*k)),z+.043*Math.sin(k*.93))
  }
  pos.needsUpdate=true
 }
}
