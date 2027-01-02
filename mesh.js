import {tagGeometry} from './history-tags.js';
import * as T from 'three';
import {clamp} from './route.js';
const rgb=new T.Color(),up=[0,1,0];
let lastHex=NaN;
// Read mutable colours on every face, reuse the last numeric sRGB conversion.
function linearColor(c){
 return typeof c==='number'?(c===lastHex?rgb:(lastHex=c,rgb.setHex(c))):c
}
const rodStart=new T.Vector3(),rodEnd=new T.Vector3(),rodDir=new T.Vector3(),rodX=new T.Vector3(),rodZ=new T.Vector3(),rodV=new T.Vector3(),rodUp=new T.Vector3(0,1,0),rodRight=new T.Vector3(1,0,0),rings=new Map();
// quad copies coordinates into the batch synchronously. Keep only the
// previous and current edge of a rod, alongside the existing vector scratch.
const rodNear=[[0,0,0],[0,0,0]],rodFar=[[0,0,0],[0,0,0]],rodUV=[0,0,1,1];
export const at=(p,d=0,h=0,s=0)=>[p.x+p.rx*d+p.fx*s,p.y+h,p.z+p.rz*d+p.fz*s];
export const raise=([x,y,z],h)=>[x,y+h,z];
export const axis=(x,y,z,h=0)=>({x,y,z,rx:Math.cos(h),rz:Math.sin(h),fx:Math.sin(h),fz:-Math.cos(h),h});
export function normal(a,b,c){
 const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2];
 const A=v*z-w*y,B=w*x-u*z,C=u*y-v*x,l=Math.hypot(A,B,C)||1;
 return [A/l,B/l,C/l]
}
// Both static writers emit packed Float32 triples. Use exactly Three's
// box midpoint and farthest squared distance, including unindexed vertices.
// No approximation: the sphere also decides which sector batches can split.
export function boundBatch(g){
 const p=g.attributes.position,a=p.array;
 if(!p.isBufferAttribute||p.itemSize!==3||p.normalized||!(a instanceof Float32Array)||
    g.morphAttributes.position||a.length<384||a.length%3)return g.computeBoundingSphere();
 let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
 for(let i=0;i<a.length;i+=3){
  const x=a[i],y=a[i+1],z=a[i+2];
  x0=Math.min(x0,x);y0=Math.min(y0,y);z0=Math.min(z0,z);
  x1=Math.max(x1,x);y1=Math.max(y1,y);z1=Math.max(z1,z)
 }
 const cx=(x0+x1)*.5,cy=(y0+y1)*.5,cz=(z0+z1)*.5;
 let d=0;
 for(let i=0;i<a.length;i+=3){
  const x=cx-a[i],y=cy-a[i+1],z=cz-a[i+2];
  d=Math.max(d,x*x+y*y+z*z)
 }
 if(!Number.isFinite(d))return g.computeBoundingSphere();
 const sphere=g.boundingSphere??=new T.Sphere();
 sphere.center.set(cx,cy,cz);sphere.radius=Math.sqrt(d)
}
// Near tiles and coarse regions have packed indexed Float32 triples, with a
// preallocated normal attribute. Match r183's area-weighted accumulation and
// Float32 rounding in index order; all three additions must read old values
// before any writes (including degenerate triangles with repeated indices).
export function packedTerrainNormals(g){
 const {position:p,normal:n}=g.attributes,ix=g.index;
 const a=p?.array,v=n?.array,index=ix?.array;
 if(!p?.isBufferAttribute||!n?.isBufferAttribute||!ix?.isBufferAttribute||
    p.itemSize!==3||n.itemSize!==3||ix.itemSize!==1||p.normalized||n.normalized||ix.normalized||
    !(a instanceof Float32Array)||!(v instanceof Float32Array)||
    !(index instanceof Uint16Array||index instanceof Uint32Array)||
    a.length!==v.length||a.buffer===v.buffer||a.length%3||index.length%3)
  return g.computeVertexNormals();
 v.fill(0);
 for(let i=0;i<index.length;i+=3){
  const j=index[i]*3,k=index[i+1]*3,l=index[i+2]*3;
  const x=a[l]-a[k],y=a[l+1]-a[k+1],z=a[l+2]-a[k+2];
  const u=a[j]-a[k],w=a[j+1]-a[k+1],t=a[j+2]-a[k+2];
  const X=y*t-z*w,Y=z*u-x*t,Z=x*w-y*u;
  const jx=v[j]+X,jy=v[j+1]+Y,jz=v[j+2]+Z;
  const kx=v[k]+X,ky=v[k+1]+Y,kz=v[k+2]+Z;
  const lx=v[l]+X,ly=v[l+1]+Y,lz=v[l+2]+Z;
  v[j]=jx;v[j+1]=jy;v[j+2]=jz;
  v[k]=kx;v[k+1]=ky;v[k+2]=kz;
  v[l]=lx;v[l+1]=ly;v[l+2]=lz;
 }
 for(let i=0;i<v.length;i+=3){
  const x=v[i],y=v[i+1],z=v[i+2],k=1/(Math.sqrt(x*x+y*y+z*z)||1);
  v[i]=x*k;v[i+1]=y*k;v[i+2]=z*k
 }
 n.needsUpdate=true
}
export class Batch{
 constructor(){this.pos=[];this.idx=[];this.nor=[];this.uv=[];this.color=[]}
 vertex(p,n,c,u,v,level=1){
  this.pos.push(p[0],p[1],p[2]);this.nor.push(n[0],n[1],n[2]);this.uv.push(u,v);
  const color=linearColor(c);
  this.color.push(color.r*level,color.g*level,color.b*level)
 }
 quad(a,b,c,d,col=0xffffff,uv=[0,0,1,1],n=null,shade=1){
  const k=this.pos.length/3,nn=n||normal(a,b,c);
  // Append each attribute once per face. Only the first edge is shaded.
  const {r,g,b:blue}=linearColor(col),sr=r*shade,sg=g*shade,sb=blue*shade;
  this.pos.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2],d[0],d[1],d[2]);
  this.nor.push(nn[0],nn[1],nn[2],nn[0],nn[1],nn[2],nn[0],nn[1],nn[2],nn[0],nn[1],nn[2]);
  this.uv.push(uv[0],uv[1],uv[2],uv[1],uv[2],uv[3],uv[0],uv[3]);
  this.color.push(sr,sg,sb,sr,sg,sb,r,g,blue,r,g,blue);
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
  const from=rodStart.fromArray(a),to=rodEnd.fromArray(b),dir=rodDir.subVectors(to,from).normalize();
  const x=rodX.crossVectors(dir,Math.abs(dir.y)>.96?rodRight:rodUp).normalize();
  const z=rodZ.crossVectors(dir,x).normalize();
  let ring=rings.get(sides);
  if(!ring){ring=[];for(let i=0;i<=sides;i++){const k=i*Math.PI*2/sides;ring.push(Math.cos(k),Math.sin(k))}rings.set(sides,ring)}
  for(let i=0;i<=sides;i++){
   const v=rodV.copy(x).multiplyScalar(ring[2*i]).addScaledVector(z,ring[2*i+1]);
   const k=i&1,near=rodNear[k],far=rodFar[k];
   near[0]=from.x+v.x*r;near[1]=from.y+v.y*r;near[2]=from.z+v.z*r;
   far[0]=to.x+v.x*rt;far[1]=to.y+v.y*rt;far[2]=to.z+v.z*rt;
   if(i)this.quad(rodNear[1-k],near,far,rodFar[1-k],col,rodUV);
  }
 }
 packGeometry(){
  const g=new T.BufferGeometry();
  for(let [k,d,size] of [['position',this.pos,3],['normal',this.nor,3],['uv',this.uv,2],['color',this.color,3]])g.setAttribute(k,new T.Float32BufferAttribute(d,size));
  g.setIndex(this.idx);tagGeometry(g,this);boundBatch(g);
  return g
 }
 emit(target,material,cast=false,receive=true,prepared=null){
  if(!this.idx.length)return;
  const g=prepared??this.packGeometry();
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
