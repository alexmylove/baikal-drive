// Instanced parked cars share four proven silhouettes with the moving fleet.
// Coordinates and TerrainContact's actual shade footprint are intentionally unchanged.
import * as T from 'three';
import {emitParkedTraffic} from './parked-traffic.js';
import {axis,at} from './mesh.js';
import {desktopTier} from './desktop-quality.js';
import packed from './quay-shapes.js';

const dimensions=[[2.18,.887,1.482],[2.23,.876,1.571],[2.31,.936,1.82],[2.36,.949,2.036]];
const hues=new Map([[0x18202d,0x405566],[0x252327,0x53624d],[0x263645,0x51677b]]);
const geoCache=new Map(),normal=new T.Vector3(),paint=new T.Color(),matrix=new T.Matrix4();
const mobile=!!globalThis.document?.documentElement?.hasAttribute?.('data-mobile');
const material=new T.MeshStandardMaterial({color:0xffffff,roughness:.43,metalness:.21,vertexColors:true,side:T.DoubleSide});
material.onBeforeCompile=shader=>{
 shader.vertexShader='attribute float painted;\n'+shader.vertexShader.replace('#include <color_vertex>',
  '#include <color_vertex>\n#if defined( USE_INSTANCING_COLOR ) && defined( USE_COLOR )\n vColor.rgb = color * mix(vec3(1.0), instanceColor, painted);\n#endif');
};
material.customProgramCacheKey=()=> 'quay-fleet-paint-1';

let fine=null,loading=null;
export function preloadQuayDetail(){
 if(mobile||desktopTier>=2)return null;
 return loading??=import('./quay-shapes-detail.js').then(m=>fine=m.default).catch(()=>null)
}
function bytes(s){return Uint8Array.from(atob(s),x=>x.charCodeAt(0))}
function geometry(shape,tier){
 const key=shape*3+tier;if(geoCache.has(key))return geoCache.get(key);
 if(tier===0&&!fine)return geometry(shape,1);
 const [verts,faces]=tier===0?fine[shape]:packed[shape][tier],v=bytes(verts),ib=bytes(faces),count=v.length/13;
 const pos=new Float32Array(count*3),nor=new Float32Array(count*3),rgb=new Float32Array(count*3),mask=new Uint8Array(count);
 for(let i=0,o=0;i<count;i++,o+=13){
  pos.set([(v[o]+256*v[o+1])/65535-.5,(v[o+2]+256*v[o+3])/65535,(v[o+4]+256*v[o+5])/65535-.5],i*3);
  normal.set(v[o+6]/127.5-1,v[o+7]/127.5-1,v[o+8]/127.5-1).normalize().toArray(nor,i*3);
  paint.setRGB(v[o+9]/255,v[o+10]/255,v[o+11]/255,T.SRGBColorSpace).toArray(rgb,i*3);mask[i]=v[o+12]
 }
 const idx=new Uint16Array(ib.length/2);
 for(let i=0;i<idx.length;i++)idx[i]=ib[i*2]+ib[i*2+1]*256;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));
 g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('color',new T.BufferAttribute(rgb,3));
 g.setAttribute('painted',new T.BufferAttribute(mask,1,true));g.setIndex(new T.BufferAttribute(idx,1));
 g.computeBoundingSphere();geoCache.set(key,g);return g
}
// The film may reuse these already licensed, packed silhouettes without
// a new model request. The caller owns its instances/material, not the
// existing shared geometry cache.
export function quayFlightShell(shape,tier){
 const [L,W,H]=dimensions[shape];return {geometry:geometry(shape,tier),size:[2*W,H,2*L]}
}
export function quayCar(b,origin,yaw,grade,bank,style,tint,reg,uv){
 const shape=Math.max(0,Math.min(3,style-1)),[L,W,H]=dimensions[shape],base=axis(...origin,yaw);
 const P=(d,y,s)=>at(base,d,y+s*grade+d*bank,s);
 const shade=(x,z)=>P(x*W*1.49,.018,z*L*1.216);
 b.shade.quad(shade(-1,-1),shade(1,-1),shade(1,1),shade(-1,1),0xffffff);
 b.quayRoofs.push(origin[1]+H);
 b.quayFleetRows.push({origin,base,grade,bank,shape,tint:hues.get(tint)??tint,parkingRow:b.parkingRow});
}

// Temporary source-matched shell while an ordinary parked GLB is in transit.
// Uses the same 308–326 triangle shared geometry/material as the 155 static quay vehicles.
export function parkedColdInstance(shape,items,centre,length,width,height){
 const o=new T.InstancedMesh(geometry(shape,2),material,items.length);o.name='Parked · immediate shell';o.userData.keep=true;o.receiveShadow=true;
 const scl=new T.Vector3(width,height,length);
 items.forEach((v,i)=>{matrix.copy(v.matrix).scale(scl);matrix.elements[12]-=centre.x;matrix.elements[13]-=centre.y;matrix.elements[14]-=centre.z;o.setMatrixAt(i,matrix);o.setColorAt(i,paint.setHex(hues.get(v.tint)??v.tint))});
 o.computeBoundingSphere();let last=2;o.userData.parkBridgeDistance=d=>{const k=d<95?1:2;if(k!==last){last=k;o.geometry=geometry(shape,k);o.computeBoundingSphere()}};return o
}
export function emitQuayFleet(group,rows){
 if(!rows.length)return;
 const placements=rows.map(r=>{
  const [L,W,H]=dimensions[r.shape],a=r.base;
  // Same fitted world frame, including grade and crossfall, in unit shell coordinates.
  const matrix=new T.Matrix4().set(
   a.rx*2*W,0,-a.fx*2*L,a.x,
   r.bank*2*W,H,-r.grade*2*L,a.y,
   a.rz*2*W,0,-a.fz*2*L,a.z,0,0,0,1);
  return {shape:r.shape,matrix,tint:r.tint}
 });
 return emitParkedTraffic(group,placements)
}