import * as T from 'three';
import {clamp,smooth} from './vehicle-mesh.js';

// Unfold the sides and valances outwards around the plan view. Rest-space
// UVs are copied by both the boot split and the breakaway mesh extractor.
// No extra transparent shells, ray tests or fragment loops over old impacts.
const spanX=3.76,spanZ=6.57;
function project(x,y,z,out){
 const skirt=Math.max(0,1.14-y);
 out.x=.5+(x+Math.sign(x)*skirt*smooth(.52,.84,Math.abs(x)))/spanX;
 out.y=.5+(z+Math.sign(z)*skirt*smooth(1.48,2.1,Math.abs(z)))/spanZ;
}
export function paintUV(layer){
 const p=layer.world,uv=new T.BufferAttribute(new Float32Array(p.length/3*2),2),q={};
 for(let i=0;i<p.length;i+=3){
  project(p[i],p[i+1],p[i+2],q);
  uv.setXY(i/3,q.x,q.y);
 }
 layer.geo.setAttribute('uv',uv)
}
function scrape(ctx,h,x,y,length,angle,strength){
 // Seeded torn paint, intermittent primer and fine parallel metal streaks.
 let seed=(7919+h.x*3167+h.z*5927+h.y*7121)|0;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 const count=7+Math.floor(strength*19);
 for(let i=0;i<count;i++){
  const t=(rnd()-.5)*length*.77,d=(rnd()-.5)*(.055+strength*.173);
  const a=length*(.046+rnd()**2*.63),b=(rnd()-.5)*.009;
  ctx.beginPath();ctx.moveTo(t-a*.5,d);
  ctx.lineTo(t-a*.21,d+b);ctx.lineTo(t+a*.18,d+b*.62);ctx.lineTo(t+a*.5,d+b);
  ctx.lineWidth=.002+rnd()**3*.013;
  ctx.strokeStyle=i%4?'#161c20bb':'#58616aaa';ctx.stroke();
  if(i%3===0){ctx.lineWidth=.002;ctx.strokeStyle='#c8c9c9';ctx.stroke()}
 }
 ctx.restore()
}
export function scratches(entry,hits){
 if(!hits.length){
  if(!entry.scuffs)return;
  for(const l of entry.layers)if(l.clean){
   l.o.material.dispose();l.o.material=l.clean;l.clean=null
  }
  entry.scuffs.dispose();entry.scuffs=null;return
 }
 let map=entry.scuffs;
 if(!map){
  const c=document.createElement('canvas');
  c.width=document.documentElement.hasAttribute('data-mobile')?512:768;
  c.height=c.width*1.75;
  map=entry.scuffs=new T.CanvasTexture(c);map.anisotropy=2;
 }
 const canvas=map.image,ctx=canvas.getContext('2d');
 ctx.setTransform(canvas.width/spanX,0,0,-canvas.height/spanZ,0,canvas.height);
 ctx.fillStyle='#fff';ctx.fillRect(0,0,spanX,spanZ);
 for(const h of hits){
  const p={},s=clamp((h.impact-2)/(h.roof?6.5:17)),side=Math.abs(h.nx)>.67;
  project(h.x,h.y,h.z,p);
  scrape(ctx,h,p.x*spanX,p.y*spanZ,.21+s*.54,(h.roof?1.19:side?1.52:.12)*Math.sign(h.x||1),s);
  // A hard blow wraps up the leading edge and scuffs the panel above it.
  if(!h.roof&&s>.34&&Math.abs(h.z)>1.77){
   scrape(ctx,h,h.x*.83+spanX*.5,(h.z<0?-1.91:2.12)+spanZ*.5,.56*s,.26*h.nx,s*.8)
  }
 }
 map.needsUpdate=true;
 for(const l of entry.layers)if(l.paint&&l.dirty&&!l.clean){
  l.clean=l.o.material;l.o.material=l.clean.clone();l.o.material.map=map
 }
}
