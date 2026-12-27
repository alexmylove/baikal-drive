import * as T from 'three';
import {clamp} from './route.js';
const rgb=new T.Color(),up=[0,1,0];
export const at=(p,d=0,h=0,s=0)=>[p.x+p.rx*d+p.fx*s,p.y+h,p.z+p.rz*d+p.fz*s];
export const raise=([x,y,z],h)=>[x,y+h,z];
export const axis=(x,y,z,h=0)=>({x,y,z,rx:Math.cos(h),rz:Math.sin(h),fx:Math.sin(h),fz:-Math.cos(h),h});
function normal(a,b,c){
 const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2];
 const A=v*z-w*y,B=w*x-u*z,C=u*y-v*x,l=Math.hypot(A,B,C)||1;
 return [A/l,B/l,C/l]
}
export class Batch{
 constructor(){this.pos=[];this.idx=[];this.nor=[];this.uv=[];this.color=[]}
 vertex(p,n,c,u,v,level=1){
  this.pos.push(...p);this.nor.push(...n);this.uv.push(u,v);
  if(typeof c==='number')rgb.setHex(c);else rgb.copy(c);
  this.color.push(rgb.r*level,rgb.g*level,rgb.b*level)
 }
 quad(a,b,c,d,col=0xffffff,uv=[0,0,1,1],n=null,shade=1){
  const k=this.pos.length/3,nn=n||normal(a,b,c);
  this.vertex(a,nn,col,uv[0],uv[1],shade);this.vertex(b,nn,col,uv[2],uv[1],shade);
  this.vertex(c,nn,col,uv[2],uv[3]);this.vertex(d,nn,col,uv[0],uv[3]);
  this.idx.push(k,k+1,k+2,k,k+2,k+3)
 }
 tri(a,b,c,col,uv=[0,0,1,0,.5,1],n=up){
  let k=this.pos.length/3;this.vertex(a,n,col,uv[0],uv[1]);this.vertex(b,n,col,uv[2],uv[3]);this.vertex(c,n,col,uv[4],uv[5]);this.idx.push(k,k+1,k+2)
 }
 box(p,d,h,s,w,dy,l,col){
  this.contact?.column(p,d,h,s,w,dy,l);
  const corners=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>at(p,d+w*u*.5,h,s+l*v*.5));
  const top=corners.map(v=>raise(v,dy));
  this.quad(top[0],top[3],top[2],top[1],col);
  for(let i=0;i<4;i++){const j=(i+1)%4;this.quad(corners[j],corners[i],top[i],top[j],col,undefined,undefined,.8)}
  this.quad(corners[0],corners[1],corners[2],corners[3],col)
 }
 rod(a,b,r,col,sides=6,rt=r){
  this.contact?.rod(a,b,r,rt);
  const from=new T.Vector3(...a),to=new T.Vector3(...b),dir=to.clone().sub(from).normalize();
  const x=new T.Vector3().crossVectors(dir,Math.abs(dir.y)>.96?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize();
  const z=new T.Vector3().crossVectors(dir,x).normalize();
  let prev=null;
  for(let i=0;i<=sides;i++){
   const k=i*Math.PI*2/sides,v=x.clone().multiplyScalar(Math.cos(k)).addScaledVector(z,Math.sin(k));
   const a=from.clone().addScaledVector(v,r).toArray(),b=to.clone().addScaledVector(v,rt).toArray();
   if(prev)this.quad(prev[0],a,b,prev[1],col);
   prev=[a,b];
  }
 }
 emit(target,material,cast=false,receive=true){
  if(!this.idx.length)return;
  const g=new T.BufferGeometry();
  for(let [k,d,size] of [['position',this.pos,3],['normal',this.nor,3],['uv',this.uv,2],['color',this.color,3]])g.setAttribute(k,new T.Float32BufferAttribute(d,size));
  g.setIndex(this.idx);g.computeBoundingSphere();
  const mesh=new T.Mesh(g,material);mesh.castShadow=cast;mesh.receiveShadow=receive;target.add(mesh);return mesh
 }
}
export function quadRoad(batch,a,b,al,ar,bl,br,ha,hb,color,uv,n){
 // cross-section ordered left to right, then forward
 batch.quad(at(a,al,ha),at(a,ar,ha),at(b,br,hb),at(b,bl,hb),color,uv,n||[0,1,0]);
}
export function clearGeometry(group){
 group.traverse(o=>{if(o.geometry&&!o.userData.keep)o.geometry.dispose();if(o.material?.userData?.local){o.material.map?.dispose();o.material.dispose()}});
 group.removeFromParent()
}
export function boardTexture(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d');draw(ctx,w,h);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
}
export function roadSign(group,p,d,h,s,w,l,tex,yaw=0){
 const m=new T.MeshStandardMaterial({map:tex,side:T.DoubleSide,roughness:.48,emissiveMap:tex,emissive:0x555555,alphaTest:.3});
 m.userData.local=true;
 const obj=new T.Mesh(new T.PlaneGeometry(w,l),m);
 obj.position.fromArray(at(p,d,h,s));obj.rotation.y=-p.h+yaw;group.add(obj);return obj
}
export function polyline(batch,path,y,w,color){
 for(let i=2;i<path.length;i+=2){
  let x=path[i-2],z=path[i-1],dx=path[i]-x,dz=path[i+1]-z,L=Math.hypot(dx,dz);
  if(L<.05)continue;
  const ox=w*dz/(2*L),oz=-w*dx/(2*L);
  const a=y(x,z),b=y(x+dx,z+dz);
  batch.quad([x-ox,a,z-oz],[x+ox,a,z+oz],[x+dx+ox,b,z+dz+oz],[x+dx-ox,b,z+dz-oz],color,[0,0,w/4,L/4],up)
 }
}

