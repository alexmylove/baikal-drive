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
// Nikola, inland entrance of mapped OSM 516493598 (Oktyabrskaya).
// Only three measured emitted asphalt boundary fragments, all on the dry side
// of the real rail opening. Existing road/sidewalk/rail and lower shore stay.
const nikolaEntryEdges=[[[19247.6535156,15.3299057,29443.0917969],[19249.9121094,15.3265705,29440.0292969]],[[19249.9121094,15.3265705,29440.0292969],[19253.1113281,15.321701,29435.6796875]],[[19253.1113281,15.321701,29435.6796875],[19256.3359375,15.3172903,29431.3300781]]],nikolaNX=0.80456375,nikolaNZ=0.59386629,nikolaRun=1.42;
// Separate OSM 516493599 service entrance, about 62m farther along the same route.
const nikolaEntrySites=[
 {edges:nikolaEntryEdges,nx:nikolaNX,nz:nikolaNZ,run:nikolaRun,lo:65675,hi:65700},
 {edges:[[[19269.0859375,15.2505398,29509.4296875],[19264.1113281,15.2688713,29506.5800781]],[[19264.1113281,15.2688713,29506.5800781],[19259.1367188,15.2850552,29503.7304688]]],nx:0.49705588,nz:-0.86771853,run:1.42,lo:65750,hi:65770,inset:.008}
];
const nikolaMix=(a,b,t)=>a+(b-a)*t,nikolaEase=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
function nikolaEntryClear(world,part,a,b,nx,nz,run){
 const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz),tx=dx/len,tz=dz/len;
 const local=(x,z)=>{const u=x-a[0],v=z-a[2];return[u*tx+v*tz,u*nx+v*nz]};
 const clip=(poly,k,s,sign)=>{const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],u=(a[k]-s)*sign,v=(b[k]-s)*sign;if(u>=0)out.push(a);if((u>=0)!==(v>=0)){const f=u/(u-v);out.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}}return out};
 const bound=[a,b,[a[0]+nx*run,a[1],a[2]+nz*run],[b[0]+nx*run,b[1],b[2]+nz*run]],seen=new Set(),objects=new Set(),min=k=>Math.min(...bound.map(q=>q[k])),max=k=>Math.max(...bound.map(q=>q[k]));
 for(let i=Math.floor(min(0)/12);i<=Math.floor(max(0)/12);i++)for(let j=Math.floor(min(2)/12);j<=Math.floor(max(2)/12);j++)for(const c of cells(world,part,i*1e5+j)){
  for(const f of c.faces){if(f.type<1||seen.has(f))continue;seen.add(f);const det=f.a*f.d-f.b*f.c;if(Math.abs(det)<1e-12)continue;let p=[local(f.x,f.z),local(f.x+f.d/det,f.z-f.c/det),local(f.x-f.b/det,f.z+f.a/det)];p=clip(clip(clip(clip(p,0,.025,1),0,len-.025,-1),1,.028,1),1,run,-1);let area=0;for(let k=0;k<p.length;k++){const a=p[k],b=p[(k+1)%p.length];area+=a[0]*b[1]-a[1]*b[0]}if(Math.abs(area)*.5>.0018)return false}
  for(const o of c.objects){if(objects.has(o))continue;objects.add(o);const p=[[o.x0,o.z0],[o.x0,o.z1],[o.x1,o.z0],[o.x1,o.z1]].map(([x,z])=>local(x,z)),u=p.map(q=>q[0]),v=p.map(q=>q[1]);if(Math.max(...u)<-.05||Math.min(...u)>len+.05||Math.max(...v)<-.05||Math.min(...v)>run+.05||o.maxY<Math.min(a[1],b[1])-1||o.minY>Math.max(a[1],b[1])+1)continue;return false}
 }return true
}
function drawNikolaEntry(world,b,part,site){
 const {edges,nx,nz,run,lo,hi,inset=0,minGround=14.5,feather=1.50}=site,r=world.route,m=b.gravel,earth=earthSampler(world),lengths=edges.map(([a,b])=>Math.hypot(b[0]-a[0],b[2]-a[2])),total=lengths.reduce((a,b)=>a+b,0);
 // Fail closed on a changed edge, mapped paved surface, water or any barrier.
 for(const [a,b] of edges){
  if(!nikolaEntryClear(world,part,a,b,nx,nz,run))return;
  for(const f of [.12,.4,.7,.88]){const x=nikolaMix(a[0],b[0],f),z=nikolaMix(a[2],b[2],f),y=nikolaMix(a[1],b[1],f);if(!roadAt(world,part,x-nx*.055,z-nz*.055,y))return;
   for(const v of [.055,.25,.7,1.15,run]){const X=x+nx*v,Z=z+nz*v,p=r.past(X,Z),g=earth(X,Z),q=r.surface(X,Z,undefined,p.s);if(p.s<lo||p.s>hi||p.d> -4.8||q.waterDepth>.015||!q.offroad||g<minGround||g>y+.05||y-g>.38)return}
  }
 }
 let chain=0,prev;
 // Feather the two ends down to the old earth, not vertical artificial lips.
 // Inner surface of the full-height middle remains just below the asphalt.
 const row=(a,b,f,along)=>{
  const x=nikolaMix(a[0],b[0],f),z=nikolaMix(a[2],b[2],f),road=nikolaMix(a[1],b[1],f),g=earth(x,z),fade=nikolaEase(Math.min(along,total-along)/feather),lip=nikolaMix(g-.009,road-.012,fade),out=[];
  for(let k=0;k<=7;k++){const t=k/7,off=run*t-inset*(1-t),X=x+nx*off,Z=z+nz*off,base=earth(X,Z)-.009;out.push([X,base+(1-t)*(lip-(g-.009)),Z])}return out
 };
 for(const [i,[a,c]]of edges.entries()){
  const n=Math.ceil(lengths[i]/.23);
  if(!prev)prev=row(a,c,0,chain);
  for(let j=1;j<=n;j++){
   const q=row(a,c,j/n,chain+lengths[i]*j/n);
   for(let k=0;k<7;k++){
    const A=prev[k],B=prev[k+1],C=q[k+1],D=q[k],U=B.map((x,j)=>x-A[j]),V=C.map((x,j)=>x-A[j]),N=[U[1]*V[2]-U[2]*V[1],U[2]*V[0]-U[0]*V[2],U[0]*V[1]-U[1]*V[0]],scale=(N[1]<0?-1:1)/(Math.hypot(...N)||1),normal=N.map(x=>x*scale),first=m.idx.length,start=m.pos.length/3,colour=landTone((A[0]+C[0])*.5,(A[2]+C[2])*.5,world.winter,0);
    for(const P of [A,B,C,D])m.vertex(P.map(Math.fround),normal,colour,P[0]/9,P[2]/9);
    if(N[1]<0)m.idx.push(start,start+3,start+2,start,start+2,start+1);else m.idx.push(start,start+1,start+2,start,start+2,start+3);
    part.soilTop(m,first)
   }prev=q;
  }chain+=lengths[i]
 }
}
export function nikolaEntrySupport(world,b,part,index){
 if(index!==262||!part||!b.gravel?.idx.length)return;
 for(const site of nikolaEntrySites)drawNikolaEntry(world,b,part,site)
}
// Podlemorie forecourt, actual 2026 views show a dry rough open entrance.
// The sole measured outer native asphalt fragment stays unchanged; fill only its bare soil toe.
const podlemoreEntry={edges:[[[21452.537109375,2.726015329360962,32871.5234375],[21457.486328125,2.7260286808013916,32866.6484375]]],nx:0.7017447963294873,nz:0.7124284110171958,run:1.42,lo:70343.3,hi:70346,minGround:2.3,feather:1,inset:.008};
export function podlemoreEntrySupport(world,b,part,index){
 if(index!==280||!part||!b.gravel?.idx.length)return;
 drawNikolaEntry(world,b,part,podlemoreEntry)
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
