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
export function* paintUVSteps(layer,sliced=false){
 const p=layer.world,uv=new T.BufferAttribute(new Float32Array(p.length/3*2),2),q={};
 for(let i=0;i<p.length;i+=3){
  if(sliced&&i%6144===0)yield;
  project(p[i],p[i+1],p[i+2],q);
  uv.setXY(i/3,q.x,q.y);
 }
 layer.geo.setAttribute('uv',uv)
}
export function paintUV(layer){for(const _ of paintUVSteps(layer)){} }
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
// The breakaway extractor clones the painted shell material. A clone
// keeps the atlas from that impact until its fragment leaves the scene.
const readers=new WeakMap();
class ShellPaint extends T.MeshPhysicalMaterial{
 clone(){
  const owner=this,atlas=this.map,part=new T.MeshPhysicalMaterial().copy(this);
  readers.set(atlas,(readers.get(atlas)||0)+1);
  function release(){
   part.removeEventListener('dispose',release);
   const left=readers.get(atlas)-1;
   readers.set(atlas,left);
   if(!left&&owner.map!==atlas)atlas.dispose()
  }
  part.addEventListener('dispose',release);
  return part
 }
}
export function scratches(entry,hits){
 if(!hits.length){
  if(!entry.scuffs)return;
  for(const l of entry.layers)if(l.clean){
   l.o.material.dispose();l.o.material=l.clean;l.clean=null
  }
  entry.scuffs.dispose();entry.scuffs=null;entry.paintedHits=null;return
 }
 let map=entry.scuffs;
 const prev=entry.paintedHits;
 const start=prev&&prev.length<=hits.length&&prev.every((h,i)=>h===hits[i])?prev.length:0;
 // Fork only on a later write while a detached bumper is still alive.
 // Its old texture is already uploaded. No copies on render ticks.
 if(!map||start<hits.length&&readers.get(map)){
  const c=document.createElement('canvas');
  c.width=document.documentElement.hasAttribute('data-mobile')?512:768;
  c.height=c.width*1.75;
  if(map&&start)c.getContext('2d').drawImage(map.image,0,0);
  map=entry.scuffs=new T.CanvasTexture(c);map.anisotropy=2;
  if(prev)for(const l of entry.layers)if(l.clean)l.o.material.map=map
 }
 // Stored contacts are replaced rather than mutated when hits merge.
 // Append only new strokes. On replacement/eviction repaint from scratch,
 // keeping a restored car identical to the car before saving.
 if(start<hits.length){
  const canvas=map.image,ctx=canvas.getContext('2d'),p={};
  ctx.setTransform(canvas.width/spanX,0,0,-canvas.height/spanZ,0,canvas.height);
  if(!start){ctx.fillStyle='#fff';ctx.fillRect(0,0,spanX,spanZ)}
  for(let i=start;i<hits.length;i++){
   const h=hits[i],s=clamp((h.impact-2)/(h.roof?6.5:17)),side=Math.abs(h.nx)>.67;
   const sign=Math.sign(h.x)||1;
   // Use the same centre as the roof depression. A roll at the A-pillar
   // used to put the streaks entirely over the unpainted windscreen.
   if(h.roof)project(h.roofX,h.y,h.roofZ,p);
   else project(h.x,h.y,h.z,p);
   scrape(ctx,h,p.x*spanX,p.y*spanZ,.21+s*.54,(h.roof?1.19:side?1.52:.12)*sign,s);
   if(h.roof||s<=.34)continue;
   if(Math.abs(h.z)>1.77){
    // Project the upper strike in the same unfolded coordinates as the
    // actual paint. Follow the crease onto the bonnet or rear deck.
    const nose=h.z<0;
    project(h.x*.77,nose?.84:1.034,nose?-1.63:2.028,p);
    scrape(ctx,h,p.x*spanX,p.y*spanZ,.54*s,.26*h.nx,s*.8);
    // Continue up the loaded shoulder. Move the second streak in the
    // unfolded atlas so its fibres do not coincide with the first.
    project(h.x*.9+sign*.063,nose?.79:1.021,nose?-1.874:2.169,p);
    scrape(ctx,h,p.x*spanX,p.y*spanZ,.49*s,(nose?1.32:-1.17)*sign,s*.77)
   }else if(side){
    // Belt-line grazes above the door skin and wheel opening.
    project(sign*.839,clamp(h.y+.182,.53,.865),h.z+.073*h.nz,p);
    scrape(ctx,h,p.x*spanX,p.y*spanZ,.42*s,1.48*sign,.56*s);
    if(Math.abs(h.z+.641)<.603&&h.impact>7){
     project(sign*.957,1.046,-.66,p);
     scrape(ctx,h,p.x*spanX,p.y*spanZ,.18*s,1.13*sign,.45*s)
    }
   }
  }
  entry.paintedHits=hits.slice();
  map.needsUpdate=true;
 }
 for(const l of entry.layers)if(l.paint&&l.dirty&&!l.clean){
  l.clean=l.o.material;
  l.o.material=l.o.name==='Frame_CandyWhite'&&l.clean.isMeshPhysicalMaterial?
   new ShellPaint().copy(l.clean):l.clean.clone();
  l.o.material.map=map
 }
}
