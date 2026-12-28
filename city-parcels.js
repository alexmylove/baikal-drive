import {mark} from './history-tags.js';
// Vertices of footprints are ordered with the external face looking toward
// the viewer. x follows the wall, +v recedes into the room, y is elevation.
import * as T from 'three';
import {axis,at} from './mesh.js';
import {band,tint,sign} from './city-parts.js';
import {rng} from './route.js';
import {plots} from './geo/plots.js';

export function survey(world,plot){
 const [id,s,d,address,path]=plot,r=world.route,side=Math.sign(d);
 const edges=[],outline=[];
 for(let i=0;i<path.length;i+=2){
  const x=path[i],z=path[i+1],u=path[(i+2)%path.length],v=path[(i+3)%path.length];
  const p=axis((x+u)*.5,0,(z+v)*.5,Math.atan2(v-z,u-x));
  const near=r.past(p.x,p.z),l=Math.hypot(u-x,v-z);
  const alignment=side*(p.fx*near.rx+p.fz*near.rz);
  const setback=Math.abs(near.d);
  const front=alignment>.55&&setback<Math.abs(d)+2.5;
  const weight=front?Math.min(l,34)*alignment/Math.pow(setback+4,.85):0;
  edges.push({p,l,front,weight,alignment,setback,j:i/2,s:near.s});
  outline.push(new T.Vector2(x,z))
 }
 const main=edges.reduce((a,e)=>e.weight>a.weight?e:a);
 const y=Math.max(world.paving(main.p.x,main.p.z)+.105,world.ground(main.p.x,main.p.z)+.13);
 for(const e of edges)e.p.y=y;
 return {id,s,d,address,path,side,edges,main,y,outline,snow:world.winter,rnd:rng(id)}
}
export function footprint(world,b,o,h,eave){
 const {outline,y,edges,snow}=o;
 const top=outline.map(p=>[p.x,y+h,p.y]),tris=T.ShapeUtils.triangulateShape(outline,[]);
 for(let [i,j,k] of tris)b.solid.tri(top[i],top[k],top[j],snow?0xf2f6fa:eave);
 // Continue through the hill. Raise the cut stone plinth on the downhill side.
 for(const {p,l} of edges){
  band(b.concrete,p,0,-6,0,l,6.03,0x948e87,[0,0,l/2.5,2.4],.72);
  if(l>2)b.solid.box(p,0,h-.19,.005,l+.14,.21,.38,snow?0xe1e7eb:eave)
 }
}
export function storey(b,p,l,z,h,kind,color,shade=.85,offset=0,depth=0){
 const m=kind==='brick'?2.74:kind==='log'?2.88:5.11;
 const w=kind==='log'?4.72:m;
 band(b[kind],p,offset,z,depth,l,h,color,[0,z/m,l/w,(z+h)/m],shade)
}
export function roofHip(b,p,x,height,v,w,l,rise,eave,hip=1){
 const B=b.solid,W=w/2,L=l/2,r=Math.min(L*hip,W*.95),c=Math.min(W*hip,L*.95);
 const t=w>=l?0:L-c,f=w>=l?W-r:0;
 const a=at(p,x-W,height,v-L),d=at(p,x+W,height,v-L),e=at(p,x+W,height,v+L),g=at(p,x-W,height,v+L);
 const m=at(p,x-f,height+rise,v-t),n=at(p,x+f,height+rise,v+t);
 if(w>=l){
  B.quad(a,d,n,m,eave);B.quad(e,g,m,n,eave);
  B.quad(g,a,m,m,tint(eave,.92));B.quad(d,e,n,n,tint(eave,.94))
 }else{
  B.quad(a,d,m,m,eave);B.quad(e,g,n,n,eave);
  B.quad(g,a,m,n,eave);B.quad(d,e,n,m,eave)
 }
 B.rod(m,n,.068,eave,5);
 for(let [i,j] of [[a,m],[g,w>=l?m:n],[e,n],[d,w>=l?n:m]])B.rod(i,j,.052,eave,4);
 // Folded seams on the street slope of standing seam steel.
 if(w>=l)for(let k=-f+.38;k<f;k+=.85)B.rod(at(p,x+k,height,v-L),at(p,x+k,height+rise,v),.018,tint(eave,.72),3)
}
export function drain(b,p,x,H,v=-.18,c=0x8e8477){
 const a=at(p,x,.54,v),d=at(p,x,H-.31,v),e=at(p,x,H-.08,v-.18);
 b.metal.rod(a,d,.068,c,6);b.metal.rod(d,e,.068,c,6,.094);
 b.metal.rod(a,at(p,x,.27,v-.22),.068,c,6,.083);
 for(let h=.68;h<H-.35;h+=3.14)b.metal.box(p,x,h,v,.18,.06,.17,0x4e4b45)
}
export function districts(world,b,g,index,config,render){
 for(let plot of plots){
  if(Math.floor(plot[1]/250)!==index||!Object.hasOwn(config,plot[0]))continue;
  const o=survey(world,plot);
  mark(b,o.id,()=>render(world,b,g,o,config[o.id]),g)
 }
}
export function addressPlate(b,g,p,x,y,z,text){
 // Blue enamel address plate at eye level.
 b.metal.box(p,x,y-.22,z,.79,.44,.066,0xe6e1d3);
 sign(g,p,x,y,z-.038,.744,.39,text,'#faf9ed','#263e5a','700 108px Arial');
}
