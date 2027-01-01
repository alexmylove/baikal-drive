// Contacts follow the same local transform as the visible lake props.
// The builder queues fixtures on its group. TerrainContact owns their lifetime.
import {solidAt,postAt,padAt,bulbAt} from './landmarks-contact.js';
import {at} from './mesh.js';

// Roadside shop entrances on sloping terrain. The two superposed
// slabs left a high, sometimes floating riser. Sample the approach in
// world space. Give steep sites enough run for the last tread at the door.
export function tractEntrance(batch,p,x,width){
 const part=batch.contact,w=part?.world;
 let length=1.785,level,drop,count,floor;
 for(let pass=0;pass<3;pass++){
  const [u,,v]=at(p,x,0,-length-.03);
  floor=w?w.contactGround(u,v,w.route.past(u,v))-p.y:-.16;
  level=Math.max(.26,floor+.101);drop=level-floor;
  count=Math.max(1,Math.min(8,Math.ceil(drop/.175)));
  const needed=1.038+.278*(count-1);
  if(pass===2||length>=needed)break;
  length=needed
 }
 const rise=drop/count,run=Math.min(.403,(length-1.038)/Math.max(1,count-1));
 const landing=length-(count-1)*run,base=Math.min(floor-.19,-.32);
 for(let i=0;i<count;i++){
  const depth=i===0?landing+.04:run;
  const z=i===0?landing*.5-.02:landing+(i-.5)*run;
  const w=width+(i?.56:0),top=level-i*rise;
  batch.box(p,x,base,-z,w,top-base,depth,0x777e81);
  part?.stepTop(batch);
  // A low skirt stops side entry underneath a raised landing. The last
  // riser is deliberately clear for tyres and a pedestrian climbing up.
  if(top-floor>.43)part?.box(...at(p,x,base,-z),p.h,w,depth,top-base-.25,'tract-step')
 }
}

// Match only the flat shelf from d=7 to the cut edge. Preserve the two
// triangles of each visible panel, including the changing width at the port.
export function quayPanel(b,a,c,d,e,tint,uv){
 b.slab(a,c,d,e,tint,uv,'sidewalk');
 if(!b.base)return;
 const pos=[];
 for(const p of [a,c,d,e])pos.push(p[0]+b.base.x,p[1]+b.base.y,p[2]+b.base.z);
 (b.fixtures??=[]).push(['walk',pos])
}

// Foot contact at the old pier follows only its four visible oriented
// spans. The contact hull ends one centimetre above its deck. No solid
// ground is added below the pier, over open water or to the tyre surface.
export function pierHeight(r,x,z,p,level){
 if(p.s>=71301&&p.s<=71356&&p.d<=92.2){
  let deck=null;
  r.obstacles?.(x,z,.01,o=>{
   if(o.source!=='pier-263772997'||o.kind!=='box')return;
   // Only the open spans have a floor above lake level. A swimmer
   // below them must still query the actual bed between the piles.
   if(!r.winter&&level<0&&o.minY>0)return;
   const dx=x-o.x,dz=z-o.z,c=Math.cos(o.h),s=Math.sin(o.h);
   if(Math.abs(dx*c+dz*s)<=o.wid/2&&Math.abs(dx*s-dz*c)<=o.len/2)deck=o.maxY-.01
  });
  if(deck!==null)return deck;
  // Last half-step overlaps the normal dry-bank cutoff.
  if(p.d<p.bank+.4&&Math.abs(p.s-71310.233)<.6){
   const tread=r.surface(x,z,level,p.s);
   if(!tread.offroad&&Math.abs(tread.height-1.48)<.04)return tread.height
  }
  return null
 }
 // Existing quay, ten pontoons and landing. Water, bare ground and
 // winter ice are all off-road.
 if(p.s<71812||p.s>72117.1||p.d>p.bank+22)return null;
 const surface=r.surface(x,z,level,p.s);
 return !surface.offroad&&!surface.waterDepth&&surface.height>=.48?surface.height:null
}

export function block(b,id,x,y,z,w,h,d,material){
 b.box(x,y,z,w,h,d,material);
 solidAt(b,id,w,h,d,x,y,z)
}

export function pierSteps(b,x,y,z,w,h,d,material){
 b.box(x,y,z,w,h,d,material);
 padAt(b,w,d,x,y+h,z,'tread')
}

// A single volume enclosing a whole stairway used to leave invisible
// obstructions above the steps. Sample each tread, keeping the centre open.
export function pierRail(b,x,height,foot,run,count){
 for(let i=0;i<count;i++){
  const rise=(height-foot)/count,z=(i+.5)*run/count;
  solidAt(b,'pier-rail',.082,1.04+rise,run/count+.004,x,height-(i+1)*rise-.121,z)
 }
}

export function shoreLamp(b,x,y,z,h,r){
 postAt(b,'lake-lamp',r,h,x,y,z);
 b.at(x,y,z,0,()=>bulbAt(b,h))
}
