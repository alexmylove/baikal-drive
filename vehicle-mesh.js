// Metric car geometry. A panel maps (u,v) to [x,y,z,optional AO].
// Batching before upload keeps the renderer independent of the number of trim pieces.
import * as T from 'three';

export const PI=Math.PI, TAU=2*PI;
export const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
export const mix=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export function linear(keys,x) {
  let i=2;
  while(i<keys.length-2&&x>keys[i])i+=2;
  return mix(keys[i-1],keys[i+1],clamp((x-keys[i-2])/(keys[i]-keys[i-2])));
}
export const white=0xffffff;
export function mat(color,roughness=.65,metalness=0,opts={}) {
  return new T.MeshStandardMaterial({color,roughness,metalness,vertexColors:true,...opts});
}
export function paintMat(color) {
  return new T.MeshPhysicalMaterial({
    color,vertexColors:true,metalness:.18,roughness:.29,clearcoat:1,clearcoatRoughness:.125
  });
}
export function unlit(color,opts={}) {
  return new T.MeshBasicMaterial({color,vertexColors:true,...opts});
}
export function canvasMap(w,h,draw) {
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  const g=c.getContext('2d');
  if(draw)draw(g,w,h);
  const t=new T.CanvasTexture(c);
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  return t;
}
export function pebble(scale=1,floor=0) {
  const t=canvasMap(256,256,(g,w,h)=>{
    const im=g.createImageData(w,h);
    let seed=21757;
    for(let i=0;i<im.data.length;i+=4) {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const v=floor+(seed>>>24)*(1-floor/255);
      im.data.set([v,v,v,255],i);
    }
    g.putImageData(im,0,0);
  });
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(scale,scale);
  t.colorSpace=T.NoColorSpace;
  return t;
}
export function group(parent,name='') {
  const g=new T.Group();
  g.name=name;
  if(parent)parent.add(g);
  return g;
}

const v0=new T.Vector3(),v1=new T.Vector3(),v2=new T.Vector3(),n0=new T.Vector3();
const point=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];

// Coordinate axes for discs normal to the named axis. rim angle zero is upward.
function circlePt(c,r,normal,sin,cos,d=0) {
  if(normal==='x')return point(c,d,r*cos,r*sin);
  if(normal==='y')return point(c,r*cos,d,-r*sin);
  return point(c,-r*sin,r*cos,d);
}
export class Batch {
  constructor(){this.data=new Map()}
  get(material) {
    if(!this.data.has(material))this.data.set(material,{p:[],uv:[],rgb:[],idx:[]});
    return this.data.get(material);
  }
  // Smooth panel. Use a target normal to choose winding, or true to reverse it.
  panel(m,cols,rows,fn,target=false,tint=white) {
    const {p,uv,rgb,idx}=this.get(m),c=new T.Color(tint),start=p.length/3;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/cols,v=j/rows,r=fn(u,v),k=r[3]??1;
      p.push(r[0],r[1],r[2]);uv.push(r[4]??u,r[5]??v);rgb.push(c.r*k,c.g*k,c.b*k);
    }
    let flip=target===true;
    if(Array.isArray(target)){
      const i=start+Math.floor((rows-1)/2)*(cols+1)+Math.floor((cols-1)/2);
      v0.fromArray(p,3*i);
      v1.fromArray(p,3*(i+1)).sub(v0);
      v2.fromArray(p,3*(i+cols+1)).sub(v0);
      v1.cross(v2);
      if(v1.lengthSq()<1e-20){
        // A radial patch may collapse all vertices on its first row into a pole.
        v0.fromArray(p,3*(i+cols+2));
        v1.fromArray(p,3*(i+cols+1)).sub(v0);
        v2.fromArray(p,3*(i+1)).sub(v0);
        v1.cross(v2);
      }
      flip=v1.dot(n0.fromArray(target))<0;
    }
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const a=start+j*(cols+1)+i,b=a+1,d=a+cols+1,e=d+1;
      if(flip)idx.push(a,d,b,b,d,e);else idx.push(a,b,d,b,e,d);
    }
    return this;
  }
  // Convex polygon, fan about the first vertex. For curved trim use panel().
  face(m,points,target=false,tint=white) {
    const {p,uv,rgb,idx}=this.get(m),c=new T.Color(tint),start=p.length/3;
    for(const a of points){
      let k=a[3]??1;
      p.push(a[0],a[1],a[2]);rgb.push(c.r*k,c.g*k,c.b*k);uv.push(a[4]??0,a[5]??0);
    }
    let flip=target===true;
    if(Array.isArray(target)){
      v0.fromArray(points[0]);v1.fromArray(points[1]).sub(v0);v2.fromArray(points[2]).sub(v0);
      flip=v1.cross(v2).dot(n0.fromArray(target))<0;
    }
    for(let i=1;i<points.length-1;i++){
      if(flip)idx.push(start,start+i+1,start+i);else idx.push(start,start+i,start+i+1);
    }
    return this;
  }
  // Oriented solid box; small radius rounds all edges without a bevel modifier.
  box(m,center,size,r=0,rotation=null,tint=white,steps=r<.006?1:2){
    const R=rotation?new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rotation))):null;
    const h=size.map(a=>a*.5);
    r=Math.min(r,...h);
    for(let axis=0;axis<3;axis++)for(let side of [-1,1]){
      const a=(axis+1)%3,b=(axis+2)%3;
      const coord=(t,k)=>{
        if(!r)return h[k]*(2*t-1);
        const j=(2*steps+1)*t;
        return j<=steps?-h[k]+j*r/steps:h[k]-(2*steps+1-j)*r/steps;
      };
      this.panel(m,r?steps*2+1:1,r?steps*2+1:1,(s,t)=>{
        let q=[0,0,0];q[axis]=side*h[axis];q[a]=coord(s,a);q[b]=coord(t,b);
        if(r){
          const c=q.map((v,k)=>clamp(v,r-h[k],h[k]-r));
          v0.fromArray(q).sub(v1.fromArray(c)).setLength(r).add(v1).toArray(q);
        }
        if(R)v0.fromArray(q).applyMatrix3(R).toArray(q);
        const pp=point(center,...q);
        pp.push(1,.5+.5*q[a]/h[a],.5+.5*q[b]/h[b]);return pp;
      },side<0,tint);
    }
    return this;
  }
  // Linear segments of a lathe, [offset along axis,radius,AO].
  lathe(m,c,axis,slices,profile,flip=false,tint=white) {
    return this.panel(m,slices,profile.length-1,(u,v)=>{
      const [d,r,k]=profile[Math.round((profile.length-1)*v)];
      const a=TAU*u;
      return [...circlePt(c,r,axis,Math.sin(a),Math.cos(a),d),k];
    },flip,tint);
  }
  tube(m,points,r,n=6,tint=white) {
    // Parallel transport keeps tight curves free of twisted triangles.
    const C=points.map(p=>new T.Vector3(...p)),basis=[];
    let N=new T.Vector3();
    for(let i=0;i<C.length;i++){
      const D=C[Math.min(C.length-1,i+1)].clone().sub(C[Math.max(0,i-1)]).normalize();
      if(i===0)N.set(0,Math.abs(D.y)>.9?0:1,Math.abs(D.y)>.9?1:0);
      N=N.clone().addScaledVector(D,-D.dot(N)).normalize();
      const B=new T.Vector3().crossVectors(D,N).normalize();
      basis.push([N,B]);
    }
    return this.panel(m,n,points.length-1,(u,v)=>{
      const i=Math.round(v*(points.length-1)),[N,B]=basis[i],rad=typeof r==='function'?r(v):r;
      return v0.copy(C[i]).addScaledVector(N,Math.cos(u*TAU)*rad).addScaledVector(B,Math.sin(u*TAU)*rad).toArray();
    },false,tint);
  }
  curve(m,n,fn,r,steps=6,tint=white){
    return this.tube(m,Array.from({length:n+1},(_,i)=>fn(i/n)),r,steps,tint)
  }
  disc(m,c,axis,r,sign=1,slices=32,tint=white) {
    return this.lathe(m,c,axis,slices,[[0,r],[0,0]],sign<0,tint);
  }
  cylinder(m,c,axis,r,depth,slices=16,tint=white){
    const h=depth/2;
    this.lathe(m,c,axis,slices,[[-h,r],[h,r]],false,tint);
    for(const s of [-1,1]){
      let p=[...c];p['xyz'.indexOf(axis)]+=h*s;
      this.disc(m,p,axis,r,s,slices,tint);
    }
    return this;
  }
  ring(m,c,axis,r,t,slices=32,steps=6,tint=white) {
    const profile=[];
    for(let i=0;i<=steps;i++){
      const a=TAU*i/steps;
      profile.push([t*Math.sin(a),r+t*Math.cos(a)]);
    }
    return this.lathe(m,c,axis,slices,profile,false,tint);
  }
  // Flush with one draw per material. Each batch owns its geometries.
  finish(parent,name='trim',castShadow=false,receiveShadow=true) {
    const meshes=[];
    for(const [m,{p,uv,rgb,idx}] of this.data){
      if(!idx.length)continue;
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      g.setIndex(idx);g.computeVertexNormals();
      const o=new T.Mesh(g,m);
      o.name=name;
      o.castShadow=castShadow&&!m.transparent&&!m.isMeshBasicMaterial;
      o.receiveShadow=receiveShadow&&!m.isMeshBasicMaterial;
      parent.add(o);meshes.push(o);
    }
    this.data.clear();return meshes;
  }
}
