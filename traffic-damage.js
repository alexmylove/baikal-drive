import {Matrix3,Matrix4,Vector3,Float32BufferAttribute} from 'three';
import {clamp,smooth} from './vehicle-mesh.js';

// Every variant shares unmodified buffers while cruising. Only the struck
// vehicle owns its deformed metal. Rebuild from its contact history at a
// change of detail, and release private buffers when that traffic slot resets.
export function prepare({x,z,impact,nx,nz},width,length){
 const ax=Math.abs(x),az=Math.abs(z),front=Math.abs(nz)>=Math.abs(nx);
 const end=az/(length*.5),flank=ax/(width*.5);
 const normal=Math.hypot(nx,nz)||1;
 nx/=normal;nz/=normal;
 // A coarse collision box may put the hit several cm past a rounded corner.
 // Clamp the working centre to the sheet instead of to the headlight lens.
 const along=clamp(x,-.45*width,.45*width),depth=clamp(z,-.487*length,.487*length);
 const heavy=length>5.99;
 const power=smooth(1.7,14,impact),large=length>5.19;
 const height=heavy?.726:width>1.83?.597:.519;
 return {x:along,z:depth,nx,nz,front,y:height,corner:end>.74&&flank>.55,
  span:.399+.325*power+(large?.095:0),high:.263+.191*power+(heavy?.082:0),
  reach:.35+.293*power,amount:(.014+.122*power)*(heavy?.561:1)*(front?1:.73),
  phase:5.82*x+7.61*z,fade:large?1.279:1.074}
}
// The contact field lives in vehicle metres, not quantized glTF vertex units.
function sampleDent(x,y,z,hits,out){
 out.set(0,0,0);let dirt=0;
 if(y<.108||y>1.29)return 0;
 for(const m of hits){
  if(y>=m.fade||Math.abs(x-m.x)>1.21||Math.abs(z-m.z)>1.21)continue;
  const transverse=(x-m.x)*m.nz-(z-m.z)*m.nx,inward=(x-m.x)*m.nx+(z-m.z)*m.nz;
  const distance=(transverse/m.span)**2+((y-m.y)/m.high)**2+(inward/m.reach)**2;
  if(distance>=1.48)continue;
  const weight=(1-smooth(.067,1.48,distance))*(1-smooth(m.fade-.23,m.fade,y));
  const fold=Math.sin(transverse*24+11*y+m.phase)*Math.cos(14*y+3.1*inward);
  const line=Math.exp(-((y-m.y+transverse*.205)**2)/.00172);
  const loss=weight*m.amount*(.822+.226*fold+.21*line);
  out.x+=m.nx*loss;out.z+=m.nz*loss;
  out.y+=weight*m.amount*((y-m.y)*.323+fold*.076-.079+(m.corner?.17:0));
  dirt=Math.max(dirt,Math.min(1,weight*(.079+line*.595+Math.abs(fold)*.139)))
 }
 if(out.lengthSq()>.173**2)out.setLength(.173);
 return dirt
}
// Move positions only inside the dent, rotating the authored normals using two
// derivatives in the tangent plane. A full normal rebuild destroys smooth/flat
// boundaries and loses almost all area-weighted faces on Int8 glTF normals.
export function damage(base,hits,localToCar=null){
 if(!hits.length)return null;
 const src=base.attributes.position,nrm=base.attributes.normal;
 const toCar=localToCar||new Matrix4(),deltaBack=new Matrix3().setFromMatrix4(toCar).invert();
 const nToCar=new Matrix3().getNormalMatrix(toCar),nToLocal=new Matrix3().setFromMatrix4(toCar).transpose();
 const q=new Vector3(),d=new Vector3(),srcP=new Vector3(),n=new Vector3(),u=new Vector3(),v=new Vector3(),t0=new Vector3(),t1=new Vector3(),d1=new Vector3(),d2=new Vector3();
 const eps=.002,dist=2*eps;
 let pos=null,normal=null,color=null;
 const float3=a=>{const b=new Float32BufferAttribute(new Float32Array(3*a.count),3);
  for(let i=0;i<a.count;i++)b.setXYZ(i,a.getX(i),a.getY(i),a.getZ(i));return b};
 const tangent=(direction,result)=>{
  sampleDent(q.x+eps*direction.x,q.y+eps*direction.y,q.z+eps*direction.z,hits,d1);
  sampleDent(q.x-eps*direction.x,q.y-eps*direction.y,q.z-eps*direction.z,hits,d2);
  return result.copy(direction).addScaledVector(d1.sub(d2),1/dist)
 };
 for(let i=0;i<src.count;i++){
  srcP.fromBufferAttribute(src,i);q.copy(srcP).applyMatrix4(toCar);
  const dirt=sampleDent(q.x,q.y,q.z,hits,d);
  if(d.lengthSq()<1e-10)continue;
  if(!pos){pos=float3(src);if(nrm)normal=float3(nrm);if(base.attributes.color)color=base.attributes.color.clone()}
  srcP.add(d.applyMatrix3(deltaBack));pos.setXYZ(i,srcP.x,srcP.y,srcP.z);
  if(normal){
   n.fromBufferAttribute(nrm,i).applyNormalMatrix(nToCar);
   if(Math.abs(n.y)<.8)u.set(0,1,0);else u.set(1,0,0);
   u.cross(n).normalize();v.crossVectors(n,u);
   tangent(u,t0);tangent(v,t1);t0.cross(t1);
   if(t0.lengthSq()>1e-8){if(t0.dot(n)<0)t0.negate();t0.applyNormalMatrix(nToLocal);normal.setXYZ(i,t0.x,t0.y,t0.z)}
  }
  if(color&&dirt>.004){
   const keep=1-dirt,scuff=.087*dirt;color.setXYZ(i,color.getX(i)*keep+scuff,color.getY(i)*keep+scuff,color.getZ(i)*keep+scuff)
  }
 }
 if(!pos)return null;
 const shape=base.clone();shape.setAttribute('position',pos);
 if(normal)shape.setAttribute('normal',normal);if(color)shape.setAttribute('color',color);
 if(!normal)shape.computeVertexNormals();
 shape.computeBoundingBox();shape.computeBoundingSphere();return shape
}
export function attachTrafficDamage(root){
 const live=root.userData,length=live.length,width=live.width;
 const skins=root.children.filter(o=>o.isMesh&&!o.isInstancedMesh&&
  (o.name==='Road vehicle'||o.name==='Троллейбус · кузов')&&!o.geometry.morphAttributes.position);
 const privateParts=new Map();let marks=null,lod=live.detail;
 function release(){
  for(const [part,{src,shape}] of privateParts){
   if(part.geometry===shape)part.geometry=src;
   shape.dispose()
  }
  privateParts.clear()
 }
 live.setDents=next=>{
  if(!next?.length)next=null;
  if(next===marks&&(!next||lod===live.detail))return;
  release();marks=next;lod=live.detail;
  if(!marks)return;
  const hits=marks.slice(-4).filter(m=>[m.x,m.z,m.nx,m.nz,m.impact].every(Number.isFinite)&&m.impact>=1.7).map(m=>prepare(m,width,length));
  if(!hits.length)return;
  for(const part of skins){
   const src=part.geometry,shape=damage(src,hits);
   if(!shape)continue;
   privateParts.set(part,{src,shape});part.geometry=shape
  }
 };
 return root
}
