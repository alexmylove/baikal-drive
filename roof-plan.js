import {ShapeUtils} from 'three';
import {at,normal} from './mesh.js';

// Sample the perimeter in the wall frame, including notches between wings.
export function supported(o,p,x,v,w,l){
 const poly=o.outline;
 for(let side of [-1,1])for(let a=0;a<2;a++)for(let j=0,n=Math.ceil((a?l:w)*2);j<=n;j++){
  const [u,,z]=at(p,x+w*(a?side*.5:j/n-.5),0,v+l*(a?j/n-.5:side*.5));
  let inside=false,best=Infinity;
  for(let i=0;i<poly.length;i++){
   const A=poly[i],B=poly[(i+1)%poly.length],dx=B.x-A.x,dz=B.y-A.y;
   if((A.y>z)!==(B.y>z)&&u<A.x+(z-A.y)*dx/dz)inside=!inside;
   const t=Math.max(0,Math.min(1,((u-A.x)*dx+(z-A.y)*dz)/(dx*dx+dz*dz||1)));
   best=Math.min(best,(u-A.x-t*dx)**2+(z-A.y-t*dz)**2)
  }
  if(!inside&&best>.72**2)return false
 }
 return true
}
// Piecewise planar roof over a non-rectangular surveyed outline.
// Shared edge midpoints use identical distance fields on both triangles.
export function fitRoof(b,o,H,rise,col){
 const poly=o.outline,Y=o.y+H;
 let peak=null;
 const mid=(a,c)=>[(a[0]+c[0])/2,Y,(a[2]+c[2])/2];
 function vertex(pt){
  let h=rise;
  for(let i=0;i<poly.length;i++){
   const a=poly[i],c=poly[(i+1)%poly.length],dx=c.x-a.x,dz=c.y-a.y,x=pt[0]-a.x,z=pt[2]-a.y;
   const t=Math.min(1,Math.max(0,(x*dx+z*dz)/(dx*dx+dz*dz||1)));
   h=Math.min(h,.63*Math.hypot(x-dx*t,z-dz*t))
  }
  pt[1]=Y+h+.025;
  if(h>.65&&(!peak||peak[1]<pt[1]))peak=pt;
  return pt
 }
 function split(a,c,d,n){
  if(!n){b.solid.tri(a,c,d,col,undefined,normal(a,c,d));return}
  const ac=vertex(mid(a,c)),cd=vertex(mid(c,d)),da=vertex(mid(d,a));
  split(a,ac,da,n-1);split(ac,c,cd,n-1);split(cd,d,da,n-1);split(da,ac,cd,n-1)
 }
 const pts=poly.map(p=>[p.x,Y+.025,p.y]);
 for(const [a,c,d] of ShapeUtils.triangulateShape(poly,[]))split(pts[a],pts[d],pts[c],poly.length<12?3:2)
 for(let i=0;i<pts.length;i++){
  const a=pts[i],c=pts[(i+1)%pts.length];
  const down=p=>[p[0],Y-.012,p[2]];
  b.solid.quad(a,c,down(c),down(a),col)
 }
 return peak
}
