// Emergency worker-only path for browsers that reject a second WebGL context.
// Rasterizes the same captured production geometry and matrices as the normal
// photo worker. There is no canvas capture of the live game, fake plate,
// model substitution, network access or main-thread pixel readback.
import * as T from './vendor/three.module.min.js';
const wait=()=>new Promise(ok=>setTimeout(ok,0));
const area=(x,y,b,c)=>x*c-y*b;
function surface(mat,maps){
 let image=null, tex=mat.map;
 if(tex){
  if(!maps.has(tex)){
   const src=tex.image,w=src?.width,h=src?.height;
   if(w&&h){const c=new OffscreenCanvas(w,h),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(src,0,0);maps.set(tex,{w,h,a:g.getImageData(0,0,w,h).data})}
  }image=maps.get(tex)
 }
 const c=mat.color||{r:1,g:1,b:1};return {base:[c.r,c.g,c.b],image,alpha:mat.transparent?mat.opacity:1,tex}
}
export async function renderEvidence(scene,cam,w,h,stop){
 const canvas=new OffscreenCanvas(w,h),ctx=canvas.getContext('2d',{willReadFrequently:true});
 if(!ctx)throw Error('photo worker 2d unavailable');
 const pixels=ctx.createImageData(w,h),rgba=pixels.data,depth=new Float32Array(w*h).fill(Infinity);
 for(let i=0;i<rgba.length;i+=4){rgba[i]=rgba[i+1]=rgba[i+2]=204;rgba[i+3]=255}
 const materials=new Map(),maps=new Map(),world=new T.Matrix4(),mv=new T.Matrix4(),mvp=new T.Matrix4(),im=new T.Matrix4(),v=new T.Vector3(),v4=new T.Vector4();
 const objects=scene.children.filter(n=>n.isMesh),passes=[false,true];let t=performance.now(),painted=0;
 for(const transparent of passes)for(const obj of objects){
  if(stop())throw Error('cancelled');
  const g=obj.geometry,idx=g.index,attrs=g.attributes,src=attrs.position,n=src.count;
  const mats=Array.isArray(obj.material)?obj.material:[obj.material];
  if(!mats.some(m=>!!m.transparent===transparent))continue;
  const groups=Array.isArray(obj.material)?g.groups:[{start:0,count:Infinity,materialIndex:0}];
  for(let instance=0;instance<(obj.isInstancedMesh?obj.count:1);instance++){
   world.copy(obj.matrix);
   if(obj.isInstancedMesh){obj.getMatrixAt(instance,im);world.multiply(im)}
   mv.multiplyMatrices(cam.matrixWorldInverse,world);mvp.multiplyMatrices(cam.projectionMatrix,mv);
   const coords=new Float32Array(n*4);
   for(let i=0;i<n;i++){
    obj.getVertexPosition(i,v);v4.set(v.x,v.y,v.z,1).applyMatrix4(mvp);const q=i*4,iw=1/v4.w;
    coords[q]=(v4.x*iw*.5+.5)*w;coords[q+1]=(.5-v4.y*iw*.5)*h;coords[q+2]=v4.z*iw;coords[q+3]=iw
   }
   for(const group of groups){
    const material=mats[group.materialIndex];if(!material||!!material.transparent!==transparent)continue;
    if(!materials.has(material))materials.set(material,surface(material,maps));
    const {base,image,alpha,tex}=materials.get(material),uv=attrs.uv,col=material.vertexColors?attrs.color:null;
    const end=Math.min(idx?.count??n,g.drawRange.start+g.drawRange.count,group.start+group.count),start=Math.max(group.start,g.drawRange.start);
    for(let k=start;k+2<end;k+=3){
     const a=idx?idx.getX(k):k,b=idx?idx.getX(k+1):k+1,c=idx?idx.getX(k+2):k+2;
     const A=a*4,B=b*4,C=c*4,az=coords[A+2],bz=coords[B+2],cz=coords[C+2];
     // This fallback omits triangles crossing the near plane rather than
     // extrapolating across the whole image. The photographed car is beyond it.
     if(Math.min(az,bz,cz)<-1||Math.min(coords[A+3],coords[B+3],coords[C+3])<=0||Math.min(az,bz,cz)>1)continue;
     const ax=coords[A],ay=coords[A+1],bx=coords[B],by=coords[B+1],cx=coords[C],cy=coords[C+1];
     const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5)),y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
     if(x1<x0||y1<y0)continue;
     const abx=bx-ax,aby=by-ay,acx=cx-ax,acy=cy-ay,den=area(abx,aby,acx,acy);if(Math.abs(den)<.002)continue;
     // Shade the supplied mesh normals, never screen-space decoration.
     let shade=.86;
     if(attrs.normal){const normal=attrs.normal;v.set(normal.getX(a),normal.getY(a),normal.getZ(a)).transformDirection(world);shade=.67+.48*Math.max(0,(-.48*v.x+.77*v.y+.4*v.z))}
     const rr=col?(col.getX(a)+col.getX(b)+col.getX(c))/3:1,gg=col?(col.getY(a)+col.getY(b)+col.getY(c))/3:1,bb=col?(col.getZ(a)+col.getZ(b)+col.getZ(c))/3:1;
     const lr=.2126*Math.min(1,Math.max(0,base[0]*rr*shade))**(1/2.2),lg=.7152*Math.min(1,Math.max(0,base[1]*gg*shade))**(1/2.2),lb=.0722*Math.min(1,Math.max(0,base[2]*bb*shade))**(1/2.2),plain=255*(lr+lg+lb);
     const textured=image&&uv,alphaCut=material.alphaTest||0;
     for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const dx=x+.5-ax,dy=y+.5-ay,wb=area(dx,dy,acx,acy)/den,wc=area(abx,aby,dx,dy)/den,wa=1-wb-wc;
      if(Math.min(wa,wb,wc)<0)continue;
      const z=wa*az+wb*bz+wc*cz,j=y*w+x;if(z>depth[j]+.000001)continue;
      let val=plain,opacity=alpha;
      if(textured){
       const i0=wa*coords[A+3],i1=wb*coords[B+3],i2=wc*coords[C+3],d=i0+i1+i2;
       const u=(i0*uv.getX(a)+i1*uv.getX(b)+i2*uv.getX(c))/d,vv=(i0*uv.getY(a)+i1*uv.getY(b)+i2*uv.getY(c))/d;
       const tx=clampUV(u*tex.repeat.x+tex.offset.x,tex.wrapS),ty=clampUV(vv*tex.repeat.y+tex.offset.y,tex.wrapT);
       const p=(Math.min(image.h-1,Math.floor(ty*image.h))*image.w+Math.min(image.w-1,Math.floor(tx*image.w)))*4;
       val=lr*image.a[p]+lg*image.a[p+1]+lb*image.a[p+2];opacity*=image.a[p+3]/255
      }
      if(opacity<=alphaCut)continue;
      const q=j*4,k=Math.round(opacity*val+(1-opacity)*rgba[q]);rgba[q]=rgba[q+1]=rgba[q+2]=k;
      if(!transparent)depth[j]=z;painted++
     }
    }
   }
   if(performance.now()-t>12){await wait();t=performance.now();if(stop())throw Error('cancelled')}
  }
 }
 if(painted<100)throw Error('empty evidence render');
 ctx.putImageData(pixels,0,0);return canvas.transferToImageBitmap()
}
function clampUV(v,wrap){
 if(wrap===T.RepeatWrapping)return v-Math.floor(v);
 if(wrap===T.MirroredRepeatWrapping){const q=v-Math.floor(v);return Math.abs(Math.floor(v))%2?1-q:q}
 return Math.min(1,Math.max(0,v))
}
