import * as T from 'three';
// Authored Corolla source: node31 amber front; node15 upper mirror lenses;
// node14 outer clear rear lenses. Inner clear reverse-light and fog lenses stay fixed.
// This mask is built only once per decoded source primitive; every original
// triangle, UV, normal and index is shared. No extra light, draw or per-frame allocation.
const masks=new WeakMap();
function signalGeometry(g,name){
 if(masks.has(g))return masks.get(g);
 const p=g.attributes.position,index=g.index;if(!p||!index)return null;
 const parents=new Int32Array(p.count),lookup=new Map();
 for(let i=0;i<p.count;i++){
  const key=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x/1e-5)).join('/');
  if(!lookup.has(key))lookup.set(key,i);parents[i]=lookup.get(key)
 }
 const find=i=>{while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i]}return i};
 for(let i=0;i<index.count;i+=3){const a=find(index.getX(i));parents[find(index.getX(i+1))]=a;parents[find(index.getX(i+2))]=a}
 const boxes=new Map();
 for(let i=0;i<index.count;i++){
  const j=index.getX(i),r=find(j);let b=boxes.get(r);
  if(!b)boxes.set(r,b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]);
  const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
  b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.min(b[2],z);
  b[3]=Math.max(b[3],x);b[4]=Math.max(b[4],y);b[5]=Math.max(b[5],z)
 }
 const selections=new Map();
 for(const [r,b] of boxes){
  const side=b[3]<0?-1:b[0]>0?1:0,inner=Math.min(Math.abs(b[0]),Math.abs(b[3]));
  if(side&&(name==='Material.014'&&inner>.41&&b[2]<-1.98&&b[5]<-1.98||
    name==='Lens'&&inner>.90&&b[1]>.94&&b[2]>-.76&&b[5]<-.61||
    name==='ReverseLens'&&inner>.58&&b[1]>.83&&b[2]>1.70&&b[5]<2.00))selections.set(r,side)
 }
 if(!selections.size){masks.set(g,null);return null}
 const a=new Float32Array(p.count);
 for(let i=0;i<p.count;i++)a[i]=selections.get(find(i))||0;
 const copy=new T.BufferGeometry();copy.setIndex(index);
 for(const [name,value] of Object.entries(g.attributes))copy.setAttribute(name,value);
 for(const group of g.groups)copy.addGroup(group.start,group.count,group.materialIndex);
 copy.setDrawRange(g.drawRange.start,g.drawRange.count);
 copy.boundingBox=g.boundingBox;copy.boundingSphere=g.boundingSphere;
 copy.setAttribute('corollaSide',new T.BufferAttribute(a,1));
 masks.set(g,copy);g.addEventListener('dispose',()=>{copy.dispose();masks.delete(g)});return copy
}
export function corollaSignal(n,turn){
 const name=n.material.name;if(!['Material.014','Lens','ReverseLens'].includes(name))return;
 const g=signalGeometry(n.geometry,name);if(!g)return;
 n.geometry=g;const m=n.material.clone();n.material=m;
 m.name='CorollaSignal/'+name;
 m.onBeforeCompile=shader=>{
  shader.uniforms.corollaTurn=turn;
  shader.vertexShader='attribute float corollaSide; varying float vCorollaSide;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCorollaSide=corollaSide;');
  shader.fragmentShader='uniform float corollaTurn; varying float vCorollaSide;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    float corollaFlash=step(.5,vCorollaSide*corollaTurn);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.28,.006),corollaFlash*.8);
    totalEmissiveRadiance+=vec3(1.,.22,.012)*corollaFlash*1.65;`)
 };
 m.customProgramCacheKey=()=>'corolla-source-signal-r1';
}
