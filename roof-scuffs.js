import * as T from 'three';
// Reuse the deformed roof triangles. The local XZ projection follows either
// body mesh and cannot drift into the passenger compartment during a roll.
export function scratches(entry,hits){
 const roof=hits.filter(h=>h.roof),count=roof.length;
 if(!count){
  const m=entry.scuffs;if(!m)return;
  m.removeFromParent();m.geometry.dispose();m.material.map.dispose();m.material.dispose();entry.scuffs=null;
  return
 }
 const l=entry.layers.find(a=>a.paint&&a.box.max.y>1.36&&!a.door);
 if(!l?.geo)return;
 let m=entry.scuffs;
 if(!m){
  const geom=new T.BufferGeometry(),pos=[],uv=[],indices=[],ids=[],map=new Map(),W=l.world;
  const index=i=>{
   if(map.has(i))return map.get(i);
   const id=ids.length;map.set(i,id);ids.push(i);
   pos.push(0,0,0);uv.push(.5+W[i*3]/1.6,.5+W[i*3+2]/2.34);return id
  };
  const src=l.geo.index.array;
  for(let i=0;i<src.length;i+=3){
   const a=src[i],b=src[i+1],c=src[i+2];
   if(Math.min(W[a*3+1],W[b*3+1],W[c*3+1])>1.3)indices.push(index(a),index(b),index(c))
  }
  geom.setIndex(indices);geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=768;
  const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,opacity:.76,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  m=entry.scuffs=new T.Mesh(geom,mat);m.userData.ids=ids;m.name='Roof abrasion';l.o.add(m)
 }
 const dst=m.geometry.attributes.position,src=l.geo.attributes.position;
 m.userData.ids.forEach((v,i)=>dst.copyAt(i,src,v));dst.needsUpdate=true;m.geometry.computeBoundingSphere();
 const ctx=m.material.map.image.getContext('2d');ctx.clearRect(0,0,512,768);
 for(const h of roof){
  ctx.save();ctx.translate(256+h.x*320,384-h.z*328);ctx.rotate(.37*Math.sign(h.x));
  for(let i=0;i<32;i++){
   const x=Math.sin(38*i)*54,y=Math.cos(47*i)*64;
   ctx.strokeStyle=i%3?'#3d4044a5':'#96999a88';ctx.lineWidth=.6+i%4*.53;
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+2,y+7+i%9);ctx.lineTo(x+4,y+12+i%7*6);ctx.stroke()
  }
  ctx.restore()
 }
 m.material.map.needsUpdate=true
}
