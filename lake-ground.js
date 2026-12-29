// R19, BD053. One measured dry-land pavement edge on mapped lane Шторкмана
// (OSM 287000381). Do not apply a generic road-ground fill on Baikal's bank.
// The two pavement endpoints, outward normal and 2.25 m footprint were
// confirmed by real mesh/physical rays in both seasons. All road levels,
// surrounding terrain and water stay unchanged.
import {earthSampler} from './road-ground.js';
import {landTone} from './land-tone.js';
const A=[22517.335546875,12.44144771107851,33924.41484375];
const B=[22517.760546875,12.642141448821087,33921.11484375];
const nx=.9918086003190444,nz=.12773292579902099,run=2.250159312968793;
const len=Math.hypot(B[0]-A[0],B[2]-A[2]),tx=(B[0]-A[0])/len,tz=(B[2]-A[2])/len;
const cellKey=(x,z)=>Math.floor(x/12)*1e5+Math.floor(z/12);
const local=(x,z)=>{const u=x-A[0],v=z-A[2];return [u*tx+v*tz,u*nx+v*nz]};
function cells(world,part,k){
 const out=new Set(world.contacts.cells.get(k)||[]);
 const c=part.map.get(k);if(c)out.add(c);
 return out
}
function roadAt(world,part,x,z,y){
 for(const c of cells(world,part,cellKey(x,z)))for(const t of c.faces){
  if(t.type!==3||x<t.lo||x>t.hi||z<t.near||z>t.far)continue;
  const dx=x-t.x,dz=z-t.z,u=dx*t.a+dz*t.b,v=dx*t.c+dz*t.d;
  if(u>=-.00001&&v>=-.00001&&u+v<=1.00001&&Math.abs(t.y+u*t.y1+v*t.y2-y)<.085)return true
 }
 return false
}
// Reject the entire small footprint on any overlapping real paved triangle
// or a nearby physical barrier/building/pole. Include late private contacts.
function occupied(world,part){
 const clip=(poly,k,s,sign)=>{
  const out=[];for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],u=(a[k]-s)*sign,v=(b[k]-s)*sign;
   if(u>=0)out.push(a);
   if((u>=0)!==(v>=0)){const f=u/(u-v);out.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}
  }return out
 };
 const bound=[A,B,[A[0]+nx*run,A[1],A[2]+nz*run],[B[0]+nx*run,B[1],B[2]+nz*run]],seen=new Set(),objects=new Set();
 const min=(k)=>Math.min(...bound.map(q=>q[k])),max=(k)=>Math.max(...bound.map(q=>q[k]));
 for(let i=Math.floor(min(0)/12);i<=Math.floor(max(0)/12);i++)for(let j=Math.floor(min(2)/12);j<=Math.floor(max(2)/12);j++)
  for(const c of cells(world,part,i*1e5+j)){
   for(const f of c.faces){
    if(f.type<1||seen.has(f))continue;seen.add(f);
    const det=f.a*f.d-f.b*f.c;if(Math.abs(det)<1e-12)continue;
    let poly=[local(f.x,f.z),local(f.x+f.d/det,f.z-f.c/det),local(f.x-f.b/det,f.z+f.a/det)];
    poly=clip(clip(clip(clip(poly,0,.025,1),0,len-.025,-1),1,.028,1),1,run,-1);
    let area=0;for(let k=0;k<poly.length;k++){const a=poly[k],b=poly[(k+1)%poly.length];area+=a[0]*b[1]-a[1]*b[0]}
    if(Math.abs(area)*.5>.0018)return true
   }
   for(const o of c.objects){
    if(objects.has(o))continue;objects.add(o);
    const pts=[[o.x0,o.z0],[o.x0,o.z1],[o.x1,o.z0],[o.x1,o.z1]].map(([x,z])=>local(x,z));
    const u=pts.map(q=>q[0]),v=pts.map(q=>q[1]);
    if(Math.max(...u)<-.05||Math.min(...u)>len+.05||Math.max(...v)<-.05||Math.min(...v)>run+.05||
      o.maxY<Math.min(A[1],B[1])-2||o.minY>Math.max(A[1],B[1])+1)continue;
    return true
   }
  }
 return false
}
export function lakeRoadSupport(world,b,part,index){
 if(index!==286||!part||!b.gravel)return;
 const earth=earthSampler(world),r=world.route,m=b.gravel;
 // Check the three actual ROAD samples a few centimetres inside the surveyed
 // edge and stay within the dry inland rectangle, never the nearby shore.
 for(const t of [.1,.5,.9]){
  const x=A[0]+(B[0]-A[0])*t,z=A[2]+(B[2]-A[2])*t,y=A[1]+(B[1]-A[1])*t;
  if(!roadAt(world,part,x-nx*.055,z-nz*.055,y))return;
  for(const f of [0,.5*run,run]){
   const X=x+nx*f,Z=z+nz*f,p=r.past(X,Z),g=earth(X,Z);
   if(p.s<71832||p.s>71843||p.d> -69||g<3||g>y+.16||y-g>2.25)return
  }
 }
 if(occupied(world,part))return;
 const L=[A[0],A[1]-.012,A[2]],R=[B[0],B[1]-.012,B[2]];
 const toe=P=>[P[0]+nx*run,earth(P[0]+nx*run,P[2]+nz*run)-.018,P[2]+nz*run];
 const E=toe(L),F=toe(R);
 // Append to the existing granular shoulder batch (zero new draw calls).
 // Only a small fill slope. Keep naturally higher ground; no artificial
 // vertical collision wall or paved extension. Match its rendered triangles.
 const mx=(A[0]+B[0])*.5,mz=(A[2]+B[2])*.5,color=landTone(mx,mz,world.winter,0);
 const foot=P=>[P[0],Math.min(P[1]-.018,earth(P[0],P[2])-.035),P[2]];
 const D=foot(L),C=foot(R),wall=[nx,0,nz],front=(B[0]-A[0])*nz-(B[2]-A[2])*nx;
 if(front<0)m.quad(L,R,C,D,color,undefined,wall); else m.quad(L,D,C,R,color,undefined,wall);
 const dx=R[0]-L[0],dy=R[1]-L[1],dz=R[2]-L[2],ux=F[0]-L[0],uy=F[1]-L[1],uz=F[2]-L[2];
 const norm=[dy*uz-dz*uy,dz*ux-dx*uz,dx*uy-dy*ux],scale=(norm[1]<0?-1:1)/(Math.hypot(...norm)||1),n=norm.map(v=>v*scale);
 const k=m.idx.length;
 // Preserve world UV field and triangle winding. Contact is low-priority
 // FILL only, so actual paved and gravel lanes continue to win.
 const start=m.pos.length/3;
 for(const v of [L,R,F,E])m.vertex(v.map(Math.fround),n,color,v[0]/9,v[2]/9);

 if(front<0)m.idx.push(start,start+1,start+2,start,start+2,start+3);
 else m.idx.push(start,start+3,start+2,start,start+2,start+1);
 part.soilTop(m,k)
}
