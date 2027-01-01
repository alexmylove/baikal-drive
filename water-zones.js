// Physical surface and visual water use the same world footprints and levels.
// No new water bodies, collision objects or render-time scans.
import {tracks,reservoir} from './landmarks-ring-paths.js';
import {streams} from './coast-level.js';
import {lakeIceAt} from './baikal-freeze.js';
export const RIVER_LEVEL=-32.8, RESERVOIR_LEVEL=-.174, LAKE_LEVEL=0;
export const BASIN_UPPER=-1.94,BASIN_LOWER=-34.76;
const channel=[[-13839.614,-11522.773],[-13812.211,-11522.773],[-13812.114,-11484.391],[-13839.196,-11483.029]];
export const upperWaterLoops=[...reservoir,tracks[264623908],tracks[-1922030],channel];
export const lowerWaterLoops=[[[-14219,-11460],[-15478,-12090],[-16880,-10361],[-15731,-9500]]];
export const MAX_WATER_LEVEL=.28;
export function estuarySpan(p,s){const start=s===69303?6.95:s<68200?4.37:s<71200?8.67:5.82;return {start,count:Math.max(2,Math.ceil(p.bank-start+.91))}}
export const estuaryLevel=(along,count)=>.28+(-.015-.28)*(along/count);
const mouths=new WeakMap();
function estuaryAt(route,s,x,z,winter){
 if(s<67813||s>71806||!streams.some(([a])=>Math.abs(a-s)<20))return null;
 let cached=mouths.get(route);
 if(!cached){cached=streams.map(([a,w])=>{const p=route.at(a),span=estuarySpan(p,a);return {p,w:w*.722,...span}});mouths.set(route,cached)}
 for(const q of cached){const {p,w,start,count}=q,dx=x-p.x,dz=z-p.z,u=dx*p.rx+dz*p.rz,v=dx*p.fx+dz*p.fz;
  if(u>=start&&u<=start+count&&Math.abs(v)<=w)return {id:'estuary',level:estuaryLevel(u-start,count),frozen:winter,lake:false}
 }
 return null
}
const bounds=loops=>loops.map(path=>{
 const xs=path.map(p=>p[0]),zs=path.map(p=>p[1]);return {path,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)}
});
const upper=bounds(upperWaterLoops),lower=bounds(lowerWaterLoops);
function contains(areas,x,z){
 for(const a of areas){
  if(x<a.x0||x>a.x1||z<a.z0||z>a.z1)continue;
  const r=a.path;let hit=false;
  for(let i=0,j=r.length-1;i<r.length;j=i++){
   const [ax,az]=r[j],[bx,bz]=r[i];
   if((az>z)!==(bz>z)&&x<ax+(z-az)*(bx-ax)/(bz-az))hit=!hit
  }
  if(hit)return true
 }
 return false
}
const zone=(id,level,frozen=false,lake=false)=>Object.freeze({id,level,frozen,lake});
const river=zone('angara',RIVER_LEVEL),up=zone('reservoir',RESERVOIR_LEVEL),upIce=zone('reservoir',RESERVOIR_LEVEL,true),lake=zone('lake',LAKE_LEVEL,false,true),lakeIce=zone('lake',LAKE_LEVEL,true,true),shore=zone('upper-shore',LAKE_LEVEL);
const upperBasin=zone('mapped-upper',BASIN_UPPER),upperBasinIce=zone('mapped-upper',BASIN_UPPER,true),lowerBasin=zone('mapped-lower',BASIN_LOWER);
// The old coast band is unchanged for Listvyanka; padding is the existing
// 27 m vehicle / 25 m tyres and camera bound. Actual immersion still requires
// vertical depth below the surface. The two rendered local reservoir meshes
// take priority over the much lower, coarse backing-water squares.
export function waterAt(route,p,x=p.x,z=p.z,padding=27){
 const {s,d,bank}=p,winter=route.winter;
 const estuary=estuaryAt(route,s,x,z,winter);if(estuary)return estuary;
 if(s>=64420&&d>(s>=72300?bank-padding:Math.max(4,bank-padding)))return winter&&lakeIceAt(x,z)?lakeIce:lake;
 if(contains(upper,x,z))return winter?upIce:up;
 if(contains(lower,x,z))return river;
 if(s<630&&d>Math.max(4,bank-5))return river;
 if(s>14989&&s<64420&&bank<230&&d>Math.max(4,bank-5))return shore;
 // Distant.cover() identifies actual blue basin quads by their lower-left
 // 10m mask sample (not a nearest-texel vegetation classification). The
 // animated near-plane can cover reserved foreground cells too; otherwise
 // use only the visible backing-water squares (not reserved land).
 const flag=route.contacts?.world?.distant?.waterCellAt?.(x,z)??0,type=flag&15;
 if(type!==6&&type!==7)return null;
 if(type===7&&s<1000)return river;
 if(type===6&&(s>64239||s>14989&&bank<230))return shore;
 if(flag&16)return null;
 return type===7?lowerBasin:winter?upperBasinIce:upperBasin
}
