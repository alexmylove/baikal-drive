// Plastic deformation of the built-in exterior only. Every affected panel,
// lamp, trim piece and badge samples one continuous field in rest coordinates.
// The physics solver, wheel carriers and camera never see deformed positions.
import * as T from 'three';
import { clamp,smooth } from './vehicle-mesh.js';

const sq=x=>x*x;
const contactThreshold=2.1;
const maxHits=24;
function snapshot(mesh,paint){
  const g=mesh.geometry,{position,color,normal}=g.attributes;
  return {g,position,color,normal,paint:mesh.material===paint,dirty:false,
    rest:position.array.slice(),normals:normal.array.slice(),
    shades:mesh.material===paint?color.array.slice():null};
}
function restore(layer){
  if(!layer.dirty)return;
  const {g,position,color,normal,rest,normals,shades}=layer;
  position.array.set(rest);normal.array.set(normals);
  position.needsUpdate=normal.needsUpdate=true;
  if(shades){color.array.set(shades);color.needsUpdate=true}
  g.computeBoundingSphere();layer.dirty=false;
}
function apply(layer,hits){
  const {g,position,color,rest,shades}=layer;
  let changed=false;
  for(let i=0;i<rest.length;i+=3){
    const x=rest[i],y=rest[i+1],z=rest[i+2];
    if(y>1.079||y<.113)continue;
    let dx=0,dy=0,dz=0,dark=0;
    for(const h of hits){
      const vx=x-h.x,vy=y-h.y,vz=z-h.z;
      if(Math.abs(vx)>.917||Math.abs(vy)>.61||Math.abs(vz)>.917)continue;
      const along=vx*h.nz-vz*h.nx;
      const normal=vx*h.nx+vz*h.nz;
      const u=along/h.width,v=vy/h.height;
      const q=u*u+v*v+sq(normal/.742);
      if(q>=1)continue;
      // The glass belt and the four wheel envelopes are hard limits. Keep
      // the wheel wells open even on an already crushed front quarter.
      const end=smooth(1.11,1.687,Math.abs(z));
      const cut=.846+.205*end;
      const liner=Math.hypot(Math.abs(z)-1.325,Math.max(0,y-.317));
      const panel=smooth(.116,.232,y)*smooth(cut,cut-.119,y)*
        (1-smooth(.476,.831,Math.abs(x))*smooth(.53,.326,liner));
      if(panel<=0)continue;
      const edge=sq(1-q)*(1+1.26*q);
      const groove=v+.223*u+.065*Math.sin(6*u+.37);
      const crease=Math.exp(-sq(groove/.173));
      const crown=.106*Math.exp(-sq((q-.638)/.132))*smooth(1,.74,q);
      const energy=h.depth*panel;
      const inward=energy*(edge*(.872+.219*crease+.028*Math.sin(17*u+2.6*v))-crown);
      dx-=h.nx*inward;dz-=h.nz*inward;
      dy+=energy*edge*(.051+.16*v+.054*Math.sin(6.4*u));
      dark+=panel*edge*(.143+.249*crease)*Math.min(1,h.depth/.168);
    }
    if(!dx&&!dy&&!dz)continue;
    changed=true;
    position.array[i]=x+.153*Math.tanh(dx/.153);
    position.array[i+1]=y+.059*Math.tanh(dy/.059);
    position.array[i+2]=z+.258*Math.tanh(dz/.258);
    if(shades){
      const shade=1-Math.min(.536,dark);
      color.array[i]=shades[i]*shade;color.array[i+1]=shades[i+1]*shade;color.array[i+2]=shades[i+2]*shade;
    }
  }
  if(changed){
    position.needsUpdate=true;if(shades)color.needsUpdate=true;
    g.computeVertexNormals();g.computeBoundingSphere();layer.dirty=true;
  }
}

export function deformation(body,exterior,materials,hasOverride){
  let layers=null;
  const hits=[];
  const excluded=new Set([materials.shade,materials.glass,materials.windowPillar]);
  function damage({x,y=.522,z,impact,nx=0,nz=0}={}){
    if(hasOverride()||!Number.isFinite(impact)||impact<contactThreshold||
      !Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z))return false;
    if(!layers)layers=exterior.children.filter(o=>o.isMesh&&!excluded.has(o.material))
      .map(o=>snapshot(o,materials.paint));
    body.updateMatrix();
    const inverse=body.matrix.clone().invert();
    const point=new T.Vector3(x,clamp(y,.223,.812),z).applyMatrix4(inverse);
    const outward=new T.Vector3(nx,0,nz).transformDirection(inverse);
    const shell=layers.find(o=>o.paint).rest;
    // Snap contact points from the simplified collision hull to the actual
    // stamped panel. This also handles rounded bumpers and open arches.
    let best=Infinity,index=0;
    for(let i=0;i<shell.length;i+=3){
      if(shell[i+1]>.884||shell[i+1]<.178)continue;
      const dist=sq(shell[i]-point.x)+.617*sq(shell[i+1]-point.y)+sq(shell[i+2]-point.z);
      if(dist<best){best=dist;index=i}
    }
    x=shell[index];y=shell[index+1];z=shell[index+2];
    const axis=new T.Vector3(Math.sign(x)*(Math.abs(x)/.887)**6,0,Math.sign(z)*(Math.abs(z)/2.284)**10).normalize();
    if(outward.dot(axis)>.302)axis.lerp(outward,.752);
    axis.y=0;axis.normalize();
    const strength=clamp((impact-contactThreshold)/14.3);
    const depth=.012+.269*strength**1.13;
    const h={x,y,z,nx:axis.x,nz:axis.z,depth,width:.324+.416*strength,height:.254+.296*strength};
    const same=hits.findIndex(k=>sq(k.x-x)+sq(k.y-y)+sq(k.z-z)<.048&&k.nx*h.nx+k.nz*h.nz>.7);
    if(same>=0){
      if(hits[same].depth>=depth)return false;
      hits[same]=h;
    }else{
      if(hits.length>=maxHits)return false;
      hits.push(h);
    }
    for(const layer of layers){
      restore(layer);
      apply(layer,hits);
    }
    return true;
  }
  function resetDamage(){
    if(layers)for(const layer of layers)restore(layer);
    hits.length=0;
  }
  return {damage,resetDamage};
}
