import {tagGeometry} from './history-tags.js';
import {boundBatch} from './mesh.js';
// Mesh writer for the street landmarks. The builders operate in metres and
// submit directly to a few indexed batches, without creating an Object3D per trim.
import * as THREE from 'three';

export const PI = Math.PI;
export const TAU = 2*PI;
export const sides = [-1,1];
export const sheet = rgb => rgb + 0x1000000;
export const metal = rgb => rgb + 0x2000000;
export const glass = rgb => rgb + 0x3000000;
export const glow  = rgb => rgb + 0x4000000;
export const bronze = rgb => rgb + 0x5000000;
export const snow = 0xe7f0fb;
export const gold = metal(0xffc04b);

const finishes = [
  {roughness:.88, metalness:0},
  {roughness:.41, metalness:.24},
  {roughness:.27, metalness:.77,envMapIntensity:1.32},
  {roughness:.24, metalness:.6, envMapIntensity:1.04},
  {roughness:.56, emissive:0xff9f58, emissiveIntensity:.68},
  {roughness:.49, metalness:.47, envMapIntensity:1.62}
];
const colors = new Map();
function linear(c) {
  let color = colors.get(c);
  if (!color) {
    color = new THREE.Color(c & 0xffffff);
    colors.set(c, color);
  }
  return color;
}

const stuccoSize=128;
let stuccoPixels;
function makeStuccoPixels() {
  // Tileable aggregate with fine and broad variations, in linear space.
  const n=stuccoSize, pixels=new Uint8Array(n*n*4);
  let seed=1273382;
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const a=TAU*x/n, b=TAU*y/n;
    const grain=(seed>>>27)-16;
    const value=230+grain+4*Math.sin(a+2*b)*Math.cos(3*a-b)+
      3*Math.sin(7*a-5*b)*Math.sin(11*a-2*b)+2*Math.cos(a+13*b);
    let at=(y*n+x)*4;
    pixels[at++]=value;
    pixels[at++]=value;
    pixels[at++]=value;
    pixels[at]=255;
  }
  return pixels;
}

function stucco() {
  // Only the deterministic pixels are shared. Each landmark still owns
  // its texture, so unloading one sector cannot dispose another's map.
  const pixels=stuccoPixels??=makeStuccoPixels();
  const tex=new THREE.DataTexture(pixels,stuccoSize,stuccoSize);
  tex.name='Lime plaster · grain';
  tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.magFilter=THREE.LinearFilter;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.generateMipmaps=true;
  tex.needsUpdate=true;
  return tex;
}

function normal(a,b,c) {
  const x=b[0]-a[0], y=b[1]-a[1], z=b[2]-a[2];
  const u=c[0]-a[0], v=c[1]-a[1], w=c[2]-a[2];
  let i=y*w-z*v, j=z*u-x*w, k=x*v-y*u;
  const length=Math.hypot(i,j,k);
  if(length<1e-8) return null;
  return [i/length,j/length,k/length];
}

export class Builder {
  constructor(winter=false) {
    this.winter=winter;
    this.batches=[];
    this.sin=this.x=this.y=this.z=0;
    this.cos=1;
  }
  // All local +Z faces rotate towards +X when yaw increases.
  at(x,y,z,yaw,build) {
    const {x:ox,y:oy,z:oz,cos:c,sin:s}=this;
    this.x+=c*x+s*z; this.y+=y; this.z+=c*z-s*x;
    const ca=Math.cos(yaw), sa=Math.sin(yaw);
    this.cos=c*ca-s*sa; this.sin=s*ca+c*sa;
    build(this);
    this.x=ox; this.y=oy; this.z=oz; this.cos=c; this.sin=s;
  }
  // Local face with counterclockwise winding as seen from outside.
  face(a,b,c,d,material,shade=1,smooth=null) {
    const slot=material>>>24;
    const batch=this.batches[slot]??={positions:[], normals:[], colors:[], uv:[], indices:[]};
    const n=normal(a,b,c);
    if(!n)return;
    const color=linear(material);
    const start=batch.positions.length/3, co=this.cos,si=this.sin;
    const top=Math.abs(n[1])>.72, side=Math.abs(n[0])>Math.abs(n[2]);
    for(let i=0;i<(d?4:3);i++){
      const p=i===0?a:i===1?b:i===2?c:d;
      const N=smooth?smooth[i]:n, yy=this.y+p[1];
      batch.positions.push(this.x+co*p[0]+si*p[2], yy, this.z+co*p[2]-si*p[0]);
      batch.normals.push(co*N[0]+si*N[2],N[1],co*N[2]-si*N[0]);
      const ao=shade*(yy<1.6?.66+.34*Math.max(0,yy/1.6):1);
      batch.colors.push(ao*color.r,ao*color.g,ao*color.b);
      if(!slot)batch.uv.push((!top&&side?p[2]:p[0])*.48, (top?p[2]:p[1])*.48);
    }
    batch.indices.push(start,start+1,start+2);
    if(d)batch.indices.push(start,start+2,start+3);
  }
  // Axis-aligned block, base at y. Depth and width centred on x,z.
  box(x,y,z,w,h,d,m,shade=1) {
    if(w<=0||h<=0||d<=0)return;
    const l=x-w*.5,r=x+w*.5,b=y,t=y+h,f=z+d*.5,k=z-d*.5;
    const a=[l,b,f],u=[r,b,f],v=[r,t,f],s=[l,t,f];
    const j=[l,b,k],o=[r,b,k],p=[r,t,k],q=[l,t,k];
    this.face(a,u,v,s,m,shade);
    this.face(o,j,q,p,m,shade);
    this.face(j,a,s,q,m,shade);
    this.face(u,o,p,v,m,shade);
    this.face(s,v,p,q,m,shade);
    this.face(j,o,u,a,m,shade*.69);
  }
  // Wall details with hidden back faces. Zero thickness produces one quad.
  panel(x,y,z,w,h,d,m,shade=1) {
    if(w<=0||h<=0)return;
    const l=x-w*.5,r=x+w*.5,t=y+h,f=z+d;
    const a=[l,y,f],u=[r,y,f],v=[r,t,f],s=[l,t,f];
    this.face(a,u,v,s,m,shade);
    if(d<=0)return;
    const j=[l,y,z],o=[r,y,z],p=[r,t,z],q=[l,t,z];
    this.face(j,a,s,q,m,shade*.8);
    this.face(u,o,p,v,m,shade*.8);
    this.face(s,v,p,q,m,shade);
    this.face(j,o,u,a,m,shade*.58);
  }
  // Parallel-sided strip between two arbitrary points in a facade's XY plane.
  strip(x1,y1,x2,y2,z,w,d,m) {
    const dx=x2-x1,dy=y2-y1,dist=Math.hypot(dx,dy);
    if(dist<1e-6)return;
    const u=-dy*w/(2*dist),v=dx*w/(2*dist);
    const a=[x1-u,y1-v,z+d],b=[x2-u,y2-v,z+d],c=[x2+u,y2+v,z+d],e=[x1+u,y1+v,z+d];
    this.face(a,b,c,e,m);
    if(!d)return;
    const j=[a[0],a[1],z],k=[b[0],b[1],z],l=[c[0],c[1],z],o=[e[0],e[1],z];
    this.face(j,k,b,a,m,.66);
    this.face(e,c,l,o,m);
    this.face(a,e,o,j,m,.85);
    this.face(b,k,l,c,m,.85);
  }
  // Solid of revolution with flat facets or smooth circumferential normals.
  // Profile pairs are [local height, circumradius]. Start/end with zero radius to cap.
  turn(x,y,z,m,profile,n=12,smooth=false,zScale=1) {
    const points=[];
    for(let i=0;i<n;i++) {
      const t=TAU*(i-.5)/n;
      points.push([Math.sin(t),Math.cos(t)]);
    }
    for(let j=1;j<profile.length;j++){
      const [y0,r0]=profile[j-1], [y1,r1]=profile[j];
      if(r0===0&&r1===0)continue;
      let normals;
      if(smooth&&y1!==y0){
        normals=points.map(([s,c])=>{
          let x=s*(y1-y0),y=r0-r1,z=c*(y1-y0)/zScale;
          const mag=Math.hypot(x,y,z);
          return [x/mag,y/mag,z/mag];
        });
      }
      for(let i=0;i<n;i++){
        const next=(i+1)%n, [a,b]=points[i], [c,d]=points[next];
        const from=[x+a*r0,y+y0,z+b*r0*zScale],to=[x+c*r0,y+y0,z+d*r0*zScale];
        const up=[x+c*r1,y+y1,z+d*r1*zScale],back=[x+a*r1,y+y1,z+b*r1*zScale];
        const ns=normals?[normals[i],normals[next],normals[next],normals[i]]:null;
        if(!r0)this.face(from,up,back,null,m,1,ns&&[ns[0],ns[1],ns[3]]);
        else this.face(from,to,up,r1?back:null,m,y1===y0&&r1>r0?.62:1,ns);
      }
    }
  }
  rod(a,b,r,m,steps=6) {
    const d=new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a));
    if(d.lengthSq()<1e-10)return;
    d.normalize();
    const u=new THREE.Vector3(0,1,0);
    if(Math.abs(d.y)>.99)u.set(1,0,0);
    u.cross(d).normalize().multiplyScalar(r);
    const v=new THREE.Vector3().crossVectors(d,u);
    let p,q;
    for(let i=0;i<=steps;i++){
      const co=Math.cos(TAU*i/steps),si=Math.sin(TAU*i/steps);
      const ox=u.x*co+v.x*si,oy=u.y*co+v.y*si,oz=u.z*co+v.z*si;
      const f=[a[0]+ox,a[1]+oy,a[2]+oz],g=[b[0]+ox,b[1]+oy,b[2]+oz];
      if(i)this.face(p,f,g,q,m);
      p=f;q=g;
    }
  }
  // Extruded archivolt, upper half in the XY plane at z. Depth grows towards -Z.
  arch(x,y,z,inner,outer,depth,m,steps=16,stretch=1) {
    const sample=(r,t,d)=>[x+r*Math.cos(t),y+r*Math.sin(t)*stretch,z-d];
    for(let i=0;i<steps;i++){
      const a=i*PI/steps,b=(i+1)*PI/steps;
      const p=sample(inner,a,0),q=sample(outer,a,0),r=sample(outer,b,0),s=sample(inner,b,0);
      this.face(p,q,r,inner?s:null,m);
      if(!depth)continue;
      const u=sample(inner,a,depth),v=sample(outer,a,depth),w=sample(outer,b,depth),j=sample(inner,b,depth);
      this.face(v,w,r,q,m);
      if(inner)this.face(p,s,j,u,m,.72);
    }
  }
  // Fill the portion of a wall directly above a round-headed opening.
  vault(x,y,z,r,top,depth,m,steps=20,stretch=1) {
    const sample=(a,d)=>[x+r*Math.cos(a),y+r*Math.sin(a)*stretch,z-d];
    for(let i=0;i<steps;i++){
      const a=i*PI/steps,b=(i+1)*PI/steps;
      const p=sample(b,0),q=sample(a,0),u=sample(b,depth),v=sample(a,depth);
      this.face(p,q,[q[0],top,z],[p[0],top,z],m);
      this.face(v,u,[u[0],top,z-depth],[v[0],top,z-depth],m);
      this.face(u,v,q,p,m,.63);
    }
  }
  // Rectangular building with a low hip roof.
  roof(x,y,z,w,h,d,m,ridge=0) {
    const l=x-w/2,r=x+w/2,f=z+d/2,k=z-d/2;
    const a=[l,y,f],b=[r,y,f],c=[r,y,k],e=[l,y,k];
    const p=[x-ridge/2,y+h,z],q=[x+ridge/2,y+h,z];
    this.face(a,b,q,ridge?p:null,m);
    this.face(b,c,q,null,m);
    this.face(c,e,p,ridge?q:null,m);
    this.face(e,a,p,null,m);
    this.face(e,c,b,a,m,.6);
  }
  finish(name) {
    const root=new THREE.Group();
    root.name=name;
    this.batches.forEach((batch,i)=>{
      if(!batch.positions.length)return;
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(batch.positions,3));
      // Pack directly into the final normalized attributes. Large facades
      // otherwise need two extra JS arrays of three numbers per vertex.
      const {normals,colors}=batch;
      const normalAttr=new THREE.Int16BufferAttribute(normals.length,3,true);
      const colorAttr=new THREE.Uint8BufferAttribute(colors.length,3,true);
      for(let j=0;j<normals.length;j++)normalAttr.array[j]=Math.round(normals[j]*32767);
      for(let j=0;j<colors.length;j++)colorAttr.array[j]=Math.min(255,Math.round(colors[j]*255));
      g.setAttribute('normal',normalAttr);
      g.setAttribute('color',colorAttr);
      if(batch.uv.length)g.setAttribute('uv',new THREE.Float32BufferAttribute(batch.uv,2));
      g.setIndex(batch.indices);tagGeometry(g,batch);
      boundBatch(g);
      const material=new THREE.MeshStandardMaterial({...finishes[i],vertexColors:true});
      if(!i)material.map=stucco();
      const mesh=new THREE.Mesh(g,material);
      mesh.name=name+' · '+['stucco','sheet metal','gilding','glass','light','patina'][i];
      mesh.castShadow=i!==3&&i!==4;
      mesh.receiveShadow=true;
      root.add(mesh);
    });
    this.batches=[];
    return root;
  }
}

