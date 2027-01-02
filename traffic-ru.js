import * as T from 'three';
const mounts={"36":[[[0,0.4393584,-2.1889,-0.0955,0.0144],[0,0.7504464,2.0934,-0.2064,0.0144]],[[0,0.4393584,-2.1889,-0.0955,0.0144],[0,0.7504464,2.0934,-0.2064,0.0144]],[[0,0.4393584,-2.1889,-0.0955,0.0144],[0,0.7504464,2.0934,-0.2064,0.0144]]],"0":[[[0,0.42,-2.3481,0,0.0041],[0,0.7,2.453,0,0.0041]],[[0,0.42,-2.3481,0,0.0041],[0,0.7,2.453,0,0.0041]],[[0,0.42,-2.344,0,0],[0,0.7,2.4489,0,0]]],"1":[[[0,0.5844,-2.4242,0.08,0.0043],[0,0.8868,2.4266,0,0.0006]],[[0,0.5845,-2.4231,0.04,0.0032],[-0.0001,0.8869,2.4268,0,0.0008]],[[0,0.5845,-2.4253,0.1,0.0054],[0,0.8867,2.426,0,0]]],"2":[[[0,0.4467,-2.2264,0,0],[0,0.66,2.2082,0,0]],[[0,0.4467,-2.2264,0,0],[0,0.66,2.2082,0,0]],[[0,0.4467,-2.2264,0,0],[0,0.66,2.2082,0,0]]],"3":[[[0,0.6,-2.7014,-0.08,0.0053],[-0.34,0.9067,2.6551,0,0.002]],[[0,0.6,-2.6989,-0.02,0.0028],[-0.34,0.9067,2.6551,0,0.002]],[[0,0.6,-2.6984,-0.04,0.0024],[-0.34,0.9067,2.6532,0,0]]],"4":[[[0,0.54,-2.2078,0,0.0009],[0,0.7333,2.208,0,0.0009]],[[0,0.54,-2.2078,0,0.0009],[0,0.7333,2.208,0,0.0009]],[[0,0.54,-2.2068,0,0],[0,0.7333,2.207,0,0]]],"5":[[[0,0.5267,-3.5193,0.3,0.0028],[0,0.84,3.5654,-0.04,0.0007]],[[0,0.5267,-3.5193,0.3,0.0028],[0,0.84,3.5654,-0.04,0.0007]],[[0,0.5267,-3.519,0.3,0.0028],[0,0.84,3.5654,-0.04,0.0007]]],"6":[[[0,0.5267,-3.5193,0.3,0.0028],[0,0.84,3.5654,-0.04,0.0007]],[[0,0.5267,-3.5193,0.3,0.0028],[0,0.84,3.5654,-0.04,0.0007]],[[0,0.5267,-3.519,0.3,0.0028],[0,0.84,3.5654,-0.04,0.0007]]],"7":[[[-0.0001,0.4265,-2.3424,-0.1,0.0012],[0.0001,0.8091,2.3571,0,0]],[[-0.0001,0.4265,-2.3424,-0.1,0.0012],[-0.0001,0.8091,2.3569,0,0]],[[0,0.4264,-2.3424,-0.1,0.0013],[0,0.8092,2.3568,0,0]]],"8":[[[0,0.5333,-3.887,0,0],[0,0.5333,3.884,0,0]],[[0,0.5333,-3.887,0,0],[0,0.5333,3.884,0,0]],[[0,0.5333,-3.8829,0,0],[0,0.5333,3.88,0,0]]],"9":[[[0,0.48,-2.3703,0,0.0197],[0,0.4867,2.3802,0,0.002]],[[0,0.48,-2.3703,0,0.0197],[0,0.4867,2.3802,0,0.002]],[[0,0.48,-2.3662,0.06,0.0156],[0,0.4867,2.3782,0,0]]],"10":[[[0,0.7067,-2.6988,-0.24,0.0036],[-0.44,0.9133,2.6844,-0.02,0.0028]],[[0,0.7067,-2.6983,-0.14,0.0012],[-0.44,0.9133,2.6782,0,0.0014]],[[0,0.7067,-2.7082,0.14,0.0011],[-0.44,0.9133,2.6843,0,0.0105]]],"11":[[[0,0.5333,-3.887,0,0],[0,0.5333,3.884,0,0]],[[0,0.5333,-3.887,0,0],[0,0.5333,3.884,0,0]],[[0,0.5333,-3.885,0,0],[0,0.5333,3.882,0,0]]],"12":[[[0,0.4173,-1.7987,0,0.0003],[0,0.6911,2.1554,0,0]],[[0,0.4173,-1.7986,0,0.0003],[0,0.6911,2.1554,0,0]],[[0,0.4173,-1.7987,0,0.0003],[0,0.6911,2.1554,0,0]]],"13":[[[0,0.5896,-2.2274,0.28,0.0208],[0,0.4779,2.2157,0.12,0.0067]],[[0,0.5896,-2.2265,0.24,0.0199],[0,0.4779,2.216,0.12,0.0071]],[[0,0.5896,-2.27,0.3,0.0635],[0,0.478,2.2118,0.04,0.0028]]],"14":[[[0,0.435,-2.3389,0,0],[0,0.79,2.066,-0.28,0.0058]],[[0,0.435,-2.3387,0,0],[0,0.79,2.066,-0.28,0.0059]],[[0,0.435,-2.3475,0,0],[0,0.79,2.0728,-0.28,0.0055]]],"15":[[[0,0.64,-4.95,0,0],[0,0.76,4.931,0,0]],[[0,0.64,-4.95,0,0],[0,0.76,4.9311,0,0]],[[0,0.64,-4.9441,0,0],[0,0.76,4.925,0,0]]],"16":[[[0,0.52,-1.8739,0,0.0021],[0,0.8133,1.8068,0,0.0019]],[[0,0.52,-1.8739,0,0.0021],[0,0.8133,1.8068,0,0.0019]],[[0,0.52,-1.8719,0,0],[0,0.8133,1.8048,0,0]]],"17":[[[0,0.42,-2.3631,0,0],[0,0.7,2.4461,0,0]],[[0,0.42,-2.3631,0,0],[0,0.7,2.4461,0,0]],[[0,0.42,-2.361,0,0],[0,0.7,2.444,0,0]]],"18":[[[0,0.6,-2.7069,0,0.002],[-0.34,0.9067,2.6359,0,0.002]],[[0,0.6,-2.707,0,0.002],[-0.34,0.9067,2.6359,0,0.002]],[[0,0.6,-2.7051,0,0],[-0.34,0.9067,2.6339,0,0]]],"19":[[[0,0.56,-2.2721,0,0.0004],[0,0.8933,2.0163,-0.3,0.0055]],[[0,0.56,-2.2712,-0.02,0.0002],[0,0.8933,2.0085,-0.3,0.0033]],[[0,0.56,-2.2661,0.04,0.0051],[0,0.8933,2.0281,-0.3,0.0028]]],"20":[[[0,0.3982,-1.8916,0,0.0003],[0,0.7094,2.183,0,0]],[[0,0.3981,-1.8916,0,0.0003],[0,0.7094,2.1829,0,0]],[[-0.0001,0.3981,-1.8916,0,0.0003],[-0.0001,0.7093,2.1829,0,0]]],"21":[[[0,0.494,-2.3646,0,0],[0,1.0517,2.2519,-0.3,0.0047]],[[0,0.4939,-2.3646,0,0],[0,1.0517,2.2519,-0.3,0.0047]],[[-0.0001,0.494,-2.3626,0.04,0.0005],[-0.0001,1.0521,2.2503,-0.3,0.004]]],"22":[[[0,0.46,-2.3552,0.02,0.0012],[0,0.634,2.558,0,0]],[[0,0.46,-2.354,0,0],[0,0.634,2.558,0,0]],[[0,0.46,-2.354,0,0],[0,0.634,2.558,0,0]]],"23":[[[0,0.5953,-2.1701,0,0],[0,0.8679,2.1114,0,0]],[[0,0.5953,-2.1701,0,0],[0,0.8679,2.1114,0,0]],[[0,0.5953,-2.1701,0,0],[0,0.8679,2.1114,0,0]]],"24":[[[0,0.4496,-2.3225,0,0],[0,0.7422,2.19,0,0]],[[0,0.4496,-2.3225,0,0],[0,0.7422,2.19,0,0]],[[0,0.4496,-2.3225,0,0],[0,0.7422,2.19,0,0]]],"25":[[[0,0.4131,-2.2835,0,0],[0,0.7585,2.4015,0,0]],[[0,0.4131,-2.2835,0,0],[0,0.7585,2.4015,0,0]],[[0,0.4131,-2.2835,0,0],[0,0.7585,2.4015,0,0]]],"26":[[[0,0.4946,-2.3876,0,0],[0,0.8884,2.442,0,0]],[[0,0.4946,-2.3876,0,0],[0,0.8884,2.442,0,0]],[[0,0.4946,-2.3876,0,0],[0,0.8884,2.442,0,0]]],"27":[[[0,0.5915,-2.3381,0,0.0002],[0,0.91,2.4857,-0.02,0.0017]],[[0,0.5915,-2.338,0,0.0007],[0,0.9101,2.4838,0,0.0005]],[[0,0.6,-2.343,0,0],[0,0.9133,2.4966,0,0]]],"28":[[[0.0058,0.437,-2.2141,0,0],[0.0058,0.7629,2.2039,0.08,0.0042]],[[0.0058,0.437,-2.2141,0,0],[0.0058,0.7629,2.2039,0.08,0.0042]],[[0.0058,0.437,-2.2141,0,0],[0.0058,0.7629,2.204,0.08,0.0043]]],"29":[[[0,0.435,-2.1493,0,0],[0,0.628,2.3447,-0.2,0.012]],[[0,0.435,-2.1493,0,0],[0,0.628,2.3446,-0.2,0.0118]],[[0,0.435,-2.1493,0,0],[0,0.628,2.3446,-0.2,0.0119]]],"30":[[[0,0.494,-2.3646,0,0],[0,1.0517,2.2519,-0.3,0.0047]],[[0,0.4939,-2.3646,0,0],[0,1.0517,2.2519,-0.3,0.0047]],[[-0.0001,0.494,-2.3626,0.04,0.0005],[-0.0001,1.0521,2.2503,-0.3,0.004]]],"31":[[[0,0.4173,-1.7987,0,0.0003],[0,0.6911,2.1554,0,0]],[[0,0.4172,-1.7987,0,0.0003],[0,0.6911,2.1554,0,0]],[[-0.0001,0.4173,-1.7987,0,0.0004],[0,0.691,2.1555,0,0]]],"34":[[[0,0.48,-1.8794,0.12,0.0009],[0,0.4733,1.8711,0.02,0.0009]],[[0,0.48,-1.8794,0.12,0.0009],[0,0.4733,1.873,0.08,0.0028]],[[0,0.48,-1.8794,0.12,0.0009],[0,0.4733,1.873,0.08,0.0028]],[[0,0.48,-1.8628,0,0],[0,0.4733,1.8778,0,0]]],"s4":[[[0,0.54,-2.2069,0,0.0009],[0,0.7333,2.2069,0,0.0009]],[[0,0.54,-2.1989,-0.1,0.0055],[0,0.7333,2.1769,-0.16,0.0023]],[[0,0.54,-2.1813,-0.12,0.0095],[0,0.7333,2.1656,-0.1,0.0033]],[[0,0.54,-2.2069,0,0.0009],[0,0.7333,2.2069,0,0.0009]]],"s9":[[[0,0.48,-2.367,0.12,0.0165],[0,0.4867,2.3786,0,0.0004]],[[0,0.48,-2.3653,0.02,0.0313],[0,0.4867,2.3801,0.02,0.0453]],[[0,0.48,-2.32,-0.02,0.0018],[0,0.4867,2.3647,0.08,0.0034]],[[0,0.48,-2.3668,0.12,0.0163],[0,0.4867,2.3782,0,0]]],"s18":[[[0,0.6,-2.7091,0,0.0018],[-0.34,0.9067,2.6338,0,0.002]],[[0,0.6,-2.7062,-0.02,0.0003],[-0.34,0.9067,2.6304,0,0.0007]],[[0,0.6,-2.664,0.02,0.0186],[-0.34,0.9067,2.6434,-0.06,0.0095]],[[0,0.6,-2.7091,0,0.0018],[-0.34,0.9067,2.6338,0,0.002]]],"s21":[[[0,0.4933,-2.3541,0.04,0.0004],[0,1.0533,2.2587,-0.3,0.0035]],[[0,0.4933,-2.334,0,0.0026],[0,1.0533,2.2497,-0.3,0.0065]],[[0,0.4933,-2.2946,0,0.0023],[0,1.0533,2.2678,-0.1,0.0124]],[[0,0.4933,-2.3541,0.04,0.0004],[0,1.0533,2.2587,-0.3,0.0035]]],"s22":[[[0,0.46,-2.456,0,0],[0,0.6467,2.456,0,0]],[[0,0.46,-2.4501,0.12,0.0098],[0,0.6467,2.456,0,0]],[[0,0.46,-2.4272,-0.02,0.0013],[0,0.6467,2.3682,-0.08,0.0039]],[[0,0.46,-2.456,0,0],[0,0.6467,2.456,0,0]]],"s26":[[[0,0.4933,-2.4307,0,0],[0,0.8867,2.3989,0,0]],[[0,0.4933,-2.4049,-0.26,0.0069],[0,0.8867,2.4135,-0.1,0.0054]],[[0,0.4933,-2.358,-0.08,0.0014],[0,0.8867,2.3816,-0.1,0.0169]],[[0,0.4933,-2.4307,0,0],[0,0.8867,2.3989,0,0]]],"s27":[[[0,0.6,-2.458,0,0],[0,0.9133,2.3816,0,0.004]],[[0,0.6,-2.4578,0,0.0085],[0,0.9133,2.3648,0.02,0.0005]],[[0,0.6,-2.4469,0.3,0.0054],[0,0.9133,2.3673,-0.06,0.0005]],[[0,0.6,-2.458,0,0],[0,0.9133,2.3816,0,0]]]};
// Exact source bumper/lens surface mounts, all three Mazda RC2 LODs.
mounts['35']=[
 [[0,.518,-2.4000,-.34,.063],[0,.512,2.3555,-.24,.022]],
 [[0,.518,-2.4000,-.34,.063],[0,.512,2.3555,-.24,.022]],
 [[0,.518,-2.4000,-.34,.065],[0,.512,2.3555,-.24,.023]]
];
const sizes={"4":[1.9735352323960003,1.489139637832,4.407799670092],"9":[1.9637163050039999,1.399924927628,4.7599565147259995],"18":[2.391012520525,2.2590130438799996,5.421724307787],"21":[2.059632866886,1.7058817761839997,4.706788291002],"22":[2.1278046369552612,1.4357680678367615,4.906000137329102],"26":[2.186786413192749,1.6953983306884766,4.855499505996704],"27":[2.147956450638,1.8934212777659998,4.910000074062]};
let material,unit;
function resources(){
 if(material)return;
 // A newly visible plate may precede the shared atlas decode. Keep its
 // physical face neutral, with a dark backing, until the same atlas is ready.
 // One tiny shared texture (128 KiB RGBA); no per-actor work or extra request.
 const pixels=new Uint8Array(256*128*4);
 for(let i=0;i<pixels.length;i+=4){pixels[i]=232;pixels[i+1]=232;pixels[i+2]=225;pixels[i+3]=255}
 pixels.set([19,20,23,255]); // The backing samples atlas UV (.001,.001).
 const fallback=new T.DataTexture(pixels,256,128,T.RGBAFormat);
 fallback.colorSpace=T.SRGBColorSpace;fallback.magFilter=T.LinearFilter;fallback.minFilter=T.LinearFilter;fallback.generateMipmaps=false;fallback.needsUpdate=true;
 material=new T.MeshBasicMaterial({map:fallback,toneMapped:false});
 new T.TextureLoader().load(new URL('./traffic-ru.png',import.meta.url).href,map=>{
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;material.map=map;fallback.dispose();
 });
 material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
   #include <uv_vertex>
   vMapUv = uv.x<0.0 || instanceColor.z>0.5 ? vec2(0.001) :
    (vec2(390.,84.)*uv+instanceColor.xy)/vec2(2048.,1024.);
  `).replace('#include <color_vertex>','vColor = vec4(1.0);');
 };
 material.customProgramCacheKey=()=> 'ru-type1-r252';
 unit=new T.BoxGeometry(1,1,1);
 for(let i=0;i<24;i++)if(unit.attributes.normal.getZ(i)<.99)unit.attributes.uv.setXY(i,-1,-1);
 unit.clearGroups();
}
export function batch(parent,count){
 resources();
 const o=new T.InstancedMesh(unit,material,count*4);
 o.name='RU Type 1';o.userData.keep=true;o.count=0;o.visible=false;parent.add(o);return o
}
function finish(o){
 o.visible=o.count>0;
 if(o.visible){o.instanceMatrix.needsUpdate=o.instanceColor.needsUpdate=true;o.computeBoundingSphere()}
}
const V=T.Vector3;
export function frame([x,y,z,slope,gap,yaw=0],m,size){
 const s=Math.sign(z),p=new V(x,y,z),right=new V(s,0,yaw).normalize(),up=new V(0,1,s*slope);
 if(m){
  p.divide(size).applyMatrix4(m);
  right.transformDirection(m);up.divide(size).transformDirection(m)
 }
 const out=new V().crossVectors(right,up).normalize();
 up.crossVectors(out,right).normalize();
 return {p,right,up,out,depth:.009+gap*1.25}
}
function put(o,pair,tile,id,m,size){
 const color=new T.Color().setRGB(9+408*(tile%5),1024-93-102*Math.floor(tile/5),0);
 for(const a of pair){
  const {p,right,up,out,depth}=frame(a,m,size);
  function box(w,h,d,offset,c){
   const matrix=new T.Matrix4().makeBasis(right,up,out).scale(new V(w,h,d));
   matrix.setPosition(p.clone().addScaledVector(out,offset-d/2));
   o.setMatrixAt(o.count,matrix);o.setColorAt(o.count++,c)
  }
  box(a.length>5?.566:.534,[10,25,26,27].includes(+id)?.166:.124,depth,0,new T.Color(1,1,1));
  box(.520,.112,.002,.002,color)
 }
}
export function slot(m){
 const e=m.elements;
 let h=Math.imul(Math.round(e[12]*100),0x45d9f3b)^Math.imul(Math.round(e[14]*100),0x27d4eb2d);
 h=Math.imul(h^(h>>>16),0x7feb352d);return ((h^(h>>>15))>>>0)%50
}
export function parkedPlates(o,id,items,relative,assigned){
 o.count=0;const rows=mounts['s'+id],size=new V().fromArray(sizes[id]);
 for(let i=0;i<items.length;i++){
  const k=assigned[i];if(k<0||k===2)continue;
  put(o,rows[k],slot(items[i].matrix),id,relative[i],size)
 }
 finish(o)
}
const counters=new Map();
export function actorPlates(root,id){
 if(!mounts[id])return ()=>{};
 const serial=counters.get(id)||0;counters.set(id,serial+1);
 const tile=(+id*17+serial*23+3)%50,o=batch(root,1);
 // Cold procedural markings use only the upper UV band; side art stays intact.
 let cold=[];
 for(const n of root.children){
  if(!n.isMesh||n.isInstancedMesh||!n.material.map)continue;
  const {position:p,uv}=n.geometry.attributes;if(!uv||p.count>2500)continue;
  const points=[[],[]];
  for(let i=0;i<p.count;i++){
   const v=new V().fromBufferAttribute(p,i);
   if(uv.getY(i)>([5,6,8,11].includes(+id)?.85:.568)&&Math.abs(v.z)>1.3&&v.y<1.2)points[+(v.z>0)].push(v)
  }
  const pair=points.map((list,i)=>{
   const b=new T.Box3().setFromPoints(list),d=b.getSize(new V()),p=b.getCenter(new V());
   if(d.x<.42||d.x>.56||d.y<.10||d.y>.12)return null;
   const s=i?1:-1,lo=list.find(v=>v.x===b.min.x),hi=list.find(v=>v.x===b.max.x);
   const yaw=s*(hi.z-lo.z)/d.x,depth=list.map(v=>s*v.z-yaw*(v.x-p.x));
   return [p.x,p.y,s*(Math.max(...depth)+.003),0,Math.max(...depth)-Math.min(...depth),yaw]
  });
  if(pair.every(Boolean)){cold=pair;break}
 }
 let enabled=true,last;function set(k){if(k===last)return;last=k;o.count=0;put(o,k<0?cold:mounts[id][k],tile,id);finish(o);o.visible=enabled&&o.count>0}
 set.distance=d=>{enabled=d<95;o.visible=enabled&&o.count>0};
 set(+id===34?3:-1);return set
}
// Only replace the render index, never mutate shared decoded source arrays.
const masked=new WeakMap();
export function mask18(g,k,packed=false){
 const ranges=packed?({0:[10752,11022],3:[7884,8154]})[k]:({0:[11292,11706],1:[7512,7878]})[k];
 if(!ranges)return g;
 if(masked.has(g))return masked.get(g);
 const src=g.index.array,c=g.attributes.color;
 for(const start of ranges)for(let i=start;i<start+270;i++){
  if(new T.Color().fromBufferAttribute(c,src[i]).getHex()!==0x0d1616)return g
 }
 const copy=new T.BufferGeometry();
 for(const [key,value] of Object.entries(g.attributes))copy.setAttribute(key,value);
 copy.setIndex(new T.BufferAttribute(src.filter((_,i)=>!ranges.some(start=>i>=start&&i<start+270)),1));
 copy.boundingSphere=g.boundingSphere;copy.boundingBox=g.boundingBox;
 masked.set(g,copy);g.addEventListener('dispose',()=>copy.dispose());return copy
}




export function mazdaParkingPlate(parent,matrix){
 const o=batch(parent,1),tile=slot(matrix);let last=-2,near=false;
 function set(k,d){
  const visible=d<95;
  if(k!==last){last=k;o.count=0;put(o,mounts['35'][k],tile,35);finish(o)}
  if(visible!==near){near=visible}
  o.visible=visible&&o.count>0
 }
 return {set,dispose:()=>o.dispose()}
}
export function mintParking(parent,items,centre){
 const o=batch(parent,items.length);
 const matrices=items.map(({matrix})=>{
  const m=matrix.clone();m.setPosition(new V().setFromMatrixPosition(matrix).sub(centre));return m
 });
 let last;
 return function(k){
  if(k===last)return;last=k;o.count=0;
  if(k>=0)items.forEach((v,i)=>put(o,mounts[34][k],slot(v.matrix),34,matrices[i],new V(1,1,1)));
  finish(o);o.updateWorldMatrix(true,false)
 }
}

