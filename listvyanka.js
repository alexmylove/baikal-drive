import {portJunction} from './port-junction.js';
import {desktopTier} from './desktop-quality.js';
import {mix,rng} from './route.js';
import {portShore} from './port-shore.js';
import {axis,at,quadRoad,Batch} from './mesh.js';
import {shoreGround} from './coast-level.js';
import {lakeSteps} from './lake-steps.js';
import {earthSampler as gateSoilHeight} from './road-ground.js';
import {lakeFurniture} from './lake-street.js';

import {overlook,portApproaches} from './port-overlook.js';
import {earthSampler as parkingEarthSampler} from './road-ground.js';
import {centre,halfWidth,portLevel,villageRoad,villagePoint,along,hillAt,GRAVEL,TURN,RIGHT_BEND} from './port-road.js';
// Follow the same two tyre triangles, including the small depression
// outside the sealed edges. Decorative grit has no contact or lights.
function weatheredEdge(b,first,outerA,outerB,last,k,metres,winter,rand,light,trim=null){
 // Work in metres: never join points a whole road segment apart. The
 // first 4 cm behind the asphalt are free; every mark stays on the verge.
 const w=Math.min(Math.hypot(first[0]-outerA[0],first[2]-outerA[2]),Math.hypot(last[0]-outerB[0],last[2]-outerB[2]));
 const length=Math.min(Math.hypot(first[0]-last[0],first[2]-last[2]),Math.hypot(outerA[0]-outerB[0],outerA[2]-outerB[2]));
 if(w<.18||length<.22)return;
 const side=k===6;
 const pt=(d,u)=>{
  const t=side?d/w:1-d/w,y=u/length,a=Math.max(0,t-y),c=Math.min(t,y),e=Math.max(0,y-t);
  return [0,1,2].map(j=>first[j]*(1-a-c-e)+a*outerA[j]+c*outerB[j]+e*last[j]+(j===1?.006:0))
 };
 const shoulder=winter?[0xb3b6b5,0xc0c3c0,0xcdd1cd]:[0x978977,0x948677,0x8c8173,0x9b8c79];
 const count=1+Math.floor(rand()*(winter?1.24:light?2.45:4.95));
 // Disjoint longitudinal cells. At most 60 mm across and 82 mm long:
 // two warm, slightly irregular facets read as scree, not road arrows.
 for(let j=0;j<count;j++){
  const half=Math.min(.012+.029*rand(),.22*length/count);
  const u=(j+.37+.26*rand())*length/count;
  const r=.009+.021*rand(),d=.043+r+rand()**1.5*(w-.087-r*2);
  const c=shoulder[Math.floor(rand()*shoulder.length)];
  const p=[pt(d-.74*r,u-.73*half),pt(d+.64*r,u-half),pt(d+r,u+.45*half),pt(d-.68*r,u+half)];
  const a=p[0],q=p[1],e=p[2];
  const up=(q[2]-a[2])*(e[0]-a[0])-(q[0]-a[0])*(e[2]-a[2]);
  if(up<0)p.reverse();
  // The clipped mouth's paint must not float above the through asphalt.
  // Keep the RNG sequence and all grit beyond the local height blend.
  if(trim&&p.some(q=>trim(q)<1.4))continue;
  b.paint.quad(p[0],p[1],p[2],p[3],c,undefined,[0,1,0])
 }
}
function terminal(world,b,g){
 const grit=rng(695129),light=world.mobile||desktopTier>=2;
 const r=world.route,winter=world.winter,snow=0xdadfe5;
 const grey=winter?0xfefefe:0xd0d1d8,tile=winter?snow:0xbdb6a9;
 const point=s=>{
  const d=centre(s),p=r.at(s,d),w=halfWidth(s);
  p.y=portLevel(s,p.y);p.w=w;
  return p
 };
 for(let s=71696,t;s<72050.1;s=t){
  t=Math.min(72050.1,s+2);
  const a=point(s),q=point(t),u=a.w,v=q.w;
  quadRoad(b.road,a,q,-u,u,-v,v,0,0,grey,[-u/6.4,s/6.4,u/6.4,t/6.4]);
  if(s<71980&&(s%10)<4)quadRoad(b.paint,a,q,-.06,.06,-.06,.06,.016,.016,winter?0xaaa79b:0xc9c7b9);
  for(const side of [-1,1]){
   const x=side*(u-.31),y=side*(v-.31);
   const access=side<0&&(Math.abs(s+1-71744)<5.1||Math.abs(s+1-71827)<4.1||Math.abs(s+1-71857)<5.1);
   if(!access&&(s<71980||side>0&&s<72033))quadRoad(b.paint,a,q,x-.06,x+.06,y-.06,y+.06,.017,.017,0xcccabb);
   if(s>=71812){
    // Edge of the downhill ramp meets the lower waterfront promenade.
    const ds=a.d+u,de=q.d+v;
    const h=shoreGround(r.at(s,ds))+.13,k=shoreGround(r.at(t,de))+.13;
    if(side>0&&h<a.y)b.solid.quad(at(a,u,h-a.y-.12),at(q,v,k-q.y-.12),at(q,v,.012),at(a,u,.012),0x8d8982);
    continue
   }
   if(access)continue;
   const lo=side*u,hi=side*v,span=side<0?-4.85:2.134;
   quadRoad(b.sidewalk,a,q,Math.min(lo,lo+span),Math.max(lo,lo+span),Math.min(hi,hi+span),Math.max(hi,hi+span),.12,.12,tile,[0,s/3.15,Math.abs(span)/3.15,t/3.15]);
   const tint=side<0?0xabaaa4:(s%4?0xc2c3bd:0x434847);
   b.solid.quad(at(a,lo,-.17),at(q,hi,-.17),at(q,hi,.123),at(a,lo,.123),tint);
   quadRoad(b.solid,a,q,lo-.11,lo+.11,hi-.11,hi+.11,.124,.124,tint)
  }
  if(s<71812){
   const f=u+2.01,k=v+2.01;
   if(s>=71782&&s<71790)continue;
   b.metal.contact?.edge(at(a,f,.06),at(q,k,.06),.039,1.02,"quay-rail");
   for(let h of [.49,1.02])b.metal.rod(at(a,f,h),at(q,k,h),h>.7?.032:.019,0x41494e,5);
   b.metal.rod(at(a,f,.06),at(a,f,1.06),.035,0x44484a,6)
  }
 }
 // The through route bends behind the hotels (way 59933172), while the
 // spur continues to the wheel. Subdivide by arc length for the climb.
 const tieGate=portApproaches(world,b,g);
 overlook(world,b,g);
 portJunction(world,b,g);
 // Gorkogo, 2026. Preserve the broken-surface tyre response and every
 // vertex of the contact strip. The centre has surviving asphalt, the
 // shoulders use the original earth material. No overlapping road skin.
 const worn=new Batch(),path=villageRoad;
 const parkingEarth=parkingEarthSampler(world);
 const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
 // Blend the mouth into the sealed main road with no 12cm asphalt step.
 // Farther uphill, keep the same existing terrain-following surface.
 const joinMix=m=>ease((m-TURN)/14);
 const branchY=(p,m)=>mix(portLevel(p.s,p.y),shoreGround(p)+.155,joinMix(m));
 // Only the open garden entrance on the uphill side. The hotel porch,
 // roadside railings and parked lots on either side keep their own ground.
 const vergeEarth=gateSoilHeight(world);
 const gardenShoulder=(A,C,p,q)=>{
  const soil=b.turf,a=p.chain,c=q.chain,lo=72043.6,hi=72054.0;
  const start=Math.max(a,lo),stop=Math.min(c,hi);if(stop<=start)return;
  const row=m=>{
   const f=(m-a)/(c-a),x=mix(A[0],C[0],f),z=mix(A[2],C[2],f);
   const rx=mix(p.rx,q.rx,f),rz=mix(p.rz,q.rz,f),l=Math.hypot(rx,rz)||1;
   const u=x-1.35*rx/l,v=z-1.35*rz/l,y=vergeEarth(x,z);
   const fade=ease(Math.min(m-lo,hi-m)/1.8);
   return [[x,mix(y-.008,mix(A[1],C[1],f),fade),z],[u,vergeEarth(u,v)-.008,v]]
  };
  const splits=[start,...[lo+1.8,hi-1.8].filter(m=>m>start&&m<stop),stop];
  let [P,B]=row(start);
  for(const to of splits.slice(1)){
   const [Q,D]=row(to),ix=soil.idx.length;
   soil.quad(B,P,Q,D,winter?0xd4d8da:0xa69d82,[0,a/4,.34,c/4],[0,1,0]);
   b.solid.contact?.soilTop(soil,ix);P=Q;B=D
  }
 };
 // At the turn by the wheel the hill strip starts on top of the through
 // road. Clip its *existing* triangles to the sampled inland asphalt rim
 // instead of laying a pale branch wedge across the carriageway. The
 // terminal polygon is straight in the final road's local (s,d) frame.
 const joinFrame=r.at(TURN),joinRows=[];
 const joinUV=p=>[
  TURN+(p[0]-joinFrame.x)*joinFrame.fx+(p[2]-joinFrame.z)*joinFrame.fz,
  (p[0]-joinFrame.x)*joinFrame.rx+(p[2]-joinFrame.z)*joinFrame.rz
 ];
 for(let s=71990;s<=72020;s+=2){
  const p=point(s),v=at(p,-p.w);
  joinRows.push([...joinUV(v),v[1]])
 }
 const joinEdge=s=>{
  const i=Math.max(0,Math.min(joinRows.length-2,Math.floor((s-71990)/2))),a=joinRows[i],c=joinRows[i+1],f=(s-a[0])/(c[0]-a[0]);
  return [mix(a[1],c[1],f),mix(a[2],c[2],f)]
 };
 const joinDist=p=>{const [s,d]=joinUV(p);return joinEdge(s)[0]-d};
 // The first mouth corner still meets a real raised sidewalk. Preserve its
 // original exterior branch support, then fade on the existing chord. A
 // crop must not deepen the old curb on either side of that corner.
 const joinSlices=[...joinRows];
 for(const s of [71999.05,71999.2,71999.5,71999.8,72000.15,72000.2,72005.35,72005.6,72005.8,72006.05]){
  const [d,y]=joinEdge(s);joinSlices.push([s,d,y])
 }
 joinSlices.sort((a,c)=>a[0]-c[0]);
 const clipJoin=(poly,side)=>{
  if(!poly.length)return poly;
  const out=[];let a=poly.at(-1),v=side(a);
  for(const c of poly){
   const u=side(c);
   if((v>=0)!==(u>=0)){
    const t=v/(v-u);
    out.push(a.map((x,j)=>mix(x,c[j],t)))
   }
   if(u>=0)out.push(c);
   a=c;v=u
  }
  return out
 };
 const mouthQuad=(batch,a,c,d,e,tint,uv,shade)=>{
  const corners=[a,c,d,e];
  if(corners.every(p=>joinDist(p)>=1.4))return batch.quad(a,c,d,e,tint,uv,[0,1,0],shade);
  const v=corners.map((p,i)=>[...p,[uv[0],uv[2],uv[2],uv[0]][i],[uv[1],uv[1],uv[3],uv[3]][i],i<2?shade:1,...joinUV(p)]);
  // Preserve the original quad's exact two UV/colour triangles. Break
  // just the clipped mouth at the original 2m edge chords and short
  // feather bands. The 2cm buried, 7mm recessed joint avoids a Float32
  // hairline hole or competing surface; the intact main road always wins.
  for(const indices of [[0,1,2],[0,2,3]]){
   const tri=indices.map(i=>v[i]);
   for(let i=0;i<joinSlices.length-1;i++){
    const A=joinSlices[i],B=joinSlices[i+1];
    const slope=(B[1]-A[1])/(B[0]-A[0]);
    const distance=p=>A[1]+(p[6]-A[0])*slope-p[7];
    const local=clipJoin(clipJoin(tri,p=>p[6]-A[0]),p=>B[0]-p[6]);
    if(local.length<3)continue;
    for(const [lo,hi] of [[-.02,0],[0,.35],[.35,.7],[.7,1.05],[1.05,1.4],[1.4,Infinity]]){
     let q=clipJoin(local,p=>distance(p)-lo);
     if(Number.isFinite(hi))q=clipJoin(q,p=>hi-distance(p));
     for(let k=1;k+1<q.length;k++){
      const faced=[q[0],q[k],q[k+1]],p=faced[0],u=faced[1],z=faced[2];
      if(Math.abs((u[0]-p[0])*(z[2]-p[2])-(u[2]-p[2])*(z[0]-p[0]))<1e-8)continue;
      const index=batch.pos.length/3;
      for(const P of faced){
       const edgeY=mix(A[2],B[2],(P[6]-A[0])/(B[0]-A[0]))-.007;
       const retain=lo>=0?1-ease((P[6]-71999.2)/1):0;
       // Along the existing sidewalk return, retain exterior grade up to
       // a low 45mm lip, not a deepened curb. The capped remainder blends
       // back into the original branch; the buried inside band stays low.
       const side=lo>=0?(1-ease((P[6]-72005.6)/.45)):0;
       const baseY=mix(edgeY,Math.min(P[1],edgeY+.052),side);
       const blend=mix(ease(distance(P)/1.4),1,retain);
       batch.vertex([P[0],mix(baseY,P[1],blend),P[2]],[0,1,0],tint,P[3],P[4],P[5]);
      }
      batch.idx.push(index,index+1,index+2)
     }
    }
   }
  }
 };
 const roadPaintY=(m,d)=>{
  const p=villagePoint(r,...hillAt(m)),q=axis(p.x,0,p.z,p.h),a=at(q,d),v=r.past(a[0],a[2]);return branchY(v,m)+.034
 };
 let prev=null,arc=0;
 for(let j=1;j<path.length;j++){
  const [s,d]=path[j-1],[u,v]=path[j],len=Math.hypot(u-s,v-d);
  for(let i=0,n=Math.ceil(len/2);i<=(j===path.length-1?n:n-1);i++){
   const a=mix(s,u,i/n),c=mix(d,v,i/n),p=r.at(a,c);
   const metres=along([j-1,i/n]);
   const loose=metres>GRAVEL+.001;
   const ripples=loose?(.019*Math.sin(a*1.5+c*2.9)+.013*Math.sin(a*3.1-c))*Math.min(1,(metres-GRAVEL)/16):0;
   let h=Math.atan2(v-d,u-s);
   if(!i&&j>1)h=.5*(h+Math.atan2(d-path[j-2][1],s-path[j-2][0]));
   const q=axis(p.x,branchY(p,metres)+ripples,p.z,p.h+h);
   q.chain=metres;
   // The final apron owns the entire driving surface beyond its
   // flared throat. Retire the gravel under it, including tyre contact.
   if(prev&&prev.x<23044.5){
    const l=arc+Math.hypot(q.x-prev.x,q.z-prev.z);
    const roadway=(point,right,raise)=>{
     const [x,,z]=at(point,right),project=r.past(x,z);
     const station=point.chain;const level=branchY(project,station)+(point.y-branchY(r.past(point.x,point.z),station));
     return [x,level+raise-.104*ease((x-23037)/6),z]
    };
    // Retain the full recovery width while distinguishing one compacted
    // lane and its sloping, loose shoulders. No change of saved indices.
    const inlandNarrow=wx=>ease((wx-23007.2)/4.3)*(1-ease((wx-23018.6)/4.8));
    const cuts=(m,wx)=>{
     if(!loose){
      // A one-lane residential street. Keep the 7.224 m recovery width,
      // but put asphalt only in its actual narrower visual carriageway.
      const span=m<12?mix(3.43,2.77,ease(m/12)):2.77;
      return [-3.612,-span,-span*.42,-.34,.34,span*.42,span,3.612]
     }
     const centre=.168*Math.sin(m*.095)+.093*Math.cos(m*.228);
     const span=2.24+.154*Math.sin(m*.047)+Math.max(0,Math.min(1,(m-568)/37))*.81;
     // Source 2026 reverse views show the grassy fork island along
     // the inland verge, not an extra wide paved recovery shoulder.
     // Reduce only the outermost inland cut. Keep the compact inner
     // lane, all previous stations, right cuts and road height profile.
     const inner=-span+.13*Math.sin(.23*m);
     const narrow=inlandNarrow(wx);
     const outer=mix(-3.612,Math.min(-2.45,inner-.185),narrow);
     return [outer,inner,centre-1.031,centre-.619,centre+.619,centre+1.031,span+.129*Math.cos(.217*m),3.612]
    };
    const left=cuts(arc,prev.x),right=cuts(l,q.x);
    for(let k=0;k<left.length-1;k++){
     const x=left[k],y=left[k+1],edge=k===0||k===6,track=k===2||k===4;
     const color=!loose?(edge?(winter?0xcbd6da:0xa5abb4):winter?grey:0xfff0da):winter?(edge?0xdde2e7:track?0xbcc2c8:0xe2e8ea):
      edge?0x989fab:track?0x9aa9bc:k===3?0xb5c6cf:0xaebed3;
     const depth=(i,p)=>loose&&(i===0||i===7)?-.116+(i===0?.078*inlandNarrow(p.x):0):0;
     const tile=loose&&edge?2.77:3.85;
     // Stagger the road grain over successive spans without changing
     // any of the tyre mesh cut positions or support heights.
     const shift=loose&&!edge?.112*Math.sin(l*.093)+.036*Math.sin(l*.317):.073;
     // The sealed turn has a dusty, unmarked surface. Avoid repeating
     // the shared asphalt map's strongest fissure down the centreline.
     const sealed=!loose&&!winter&&!edge;
     const uv=sealed?[.452+x/13.7,arc/5.6,.452+y/13.7,l/5.6]:
      [x/tile+shift,arc/tile,y/tile+shift,l/tile];
     const outerA=roadway(prev,y,depth(k+1,prev)),outerB=roadway(q,right[k+1],depth(k+1,q));
     const first=roadway(prev,x,depth(k,prev)),last=roadway(q,right[k],depth(k,q));
     const apron=prev.x>23007.6;
     const broken=loose&&(!edge||apron);
     // From the forecourt flare on, these same triangles show paved surfacing.
     // Keep the original height priority below the adjoining parking fans.
     if(apron&&broken)worn.apronStart??=worn.idx.length;
     const shade=winter?(track?0xcad3dc:0xe1e7ed):track?0xf5f2ee:k===3?0xfff9f1:0xeee9e2;
     // At the cafe the visible seal ends on the same pair of triangles
     // as the GRAVEL change. Both target batches use contact type 1.
     const earth=broken&&metres<=72101&&!winter;
     const gritTone=track?0xaca19a:k===3?0xb6aaa2:0xb3a99f;
     const batch=earth?b.gravel:broken?worn:edge?b.gravel:b.road;
     const tone=earth?gritTone:broken?shade:edge&&!winter?(metres<72085?0xb7bdbe:0xb6b8bf):color;
     const lightness=earth?.91+.074*Math.sin(arc*.488+k*.61):broken?(winter?.99:1.28)+.11*Math.sin(arc*.616+k*.51):
       edge&&!winter?.99+.236*Math.sin(.79*arc+k*.73)*Math.cos(.13*arc):winter||edge?1:1.55;
     if(prev.chain<TURN+20)mouthQuad(batch,first,outerA,outerB,last,tone,uv,lightness);
     else batch.quad(first,outerA,outerB,last,tone,uv,[0,1,0],lightness);
     if(broken&&!earth&&!winter&&(k===1||k===3||k===5)){
      // Barycentric points in the existing two tyre triangles.
      const hash=Math.sin(l*2.347+k*1.14+Math.cos(l*.31+k*1.507)),chip=hash<-.975;
      if(chip||hash>.59){
       const pt=(t,u,h=.009)=>first.map((v,j)=>v+(outerA[j]-v)*Math.max(0,t-u)+
        (outerB[j]-v)*Math.min(t,u)+(last[j]-v)*Math.max(0,u-t)+(j===1?h:0));
       if(chip){
        // All water glints belong to the weather-driven road shader.
        const x=.5+.233*Math.sin(l),r=.18+.104*Math.sin(arc*.731);
        const corner=j=>{
         const a=j*Math.PI/4,f=.655+.342*Math.sin((j%8)*5+l);
         return pt(x+Math.cos(a)*r*f,.5+Math.sin(a)*(.346+.084*Math.cos(l))*f)
        };
        for(let i=0;i<8;i++){
         const a=pt(x,.5),c=corner(i),d=corner(i+1);
         b.paint.tri(a,c,d,i%3===0?0x56514a:i%2?0x534e49:0x5a554b)
        }
       }else{
        const crack=(j,side)=>pt(.08+j*.131,.52+.146*Math.sin(l+j*4.4)+.109*Math.cos(j+l)+side);
        for(let j=0;j<6;j++)b.paint.quad(crack(j,0),crack(j+1,0),crack(j+1,.014),crack(j,.014),0x363434,undefined,[0,1,0])
       }
      }
     }
     if(apron&&edge&&(k===6?outerA:first)[0]<23039.8){
      // Fan out to both edges of the unmarked forecourt. The through
      // lane keeps its original coordinates and height profile.
      const lake=k===6;
      const curb=p=>{
       const x=Math.min(p[0],23039.8);
       const z=lake?(x<23014.8?34346.84:x<23028?34346.84-.74*(x-23014.8)/13.2:34346.1-1.26*(x-23028)/11.8):34333.76;
       // 2026 forward views at 104.884270 and 104.884580 show
       // the narrow through street along the grassy fork island.
       // Only the inland parking fan begins farther up; the lake rim,
       // centre strip, original road heights and service fork stay put.
       const t=lake?ease((x-23007.55)/6):ease((x-23021.8)/10.2),Z=p[2]+t*(z-p[2]);
       return [x,p[1]+t*(world.contactGround(23070,34325,r.past(23070,34325))+.186+.0023*(34334-Z)-.00031*(x-23060)-p[1]),Z]
      };
      const a=lake?outerA:first,end=lake?outerB:last;
      const c=end[0]>23039.8?a.map((p,j)=>mix(p,end[j],(23039.8-a[0])/(end[0]-a[0]))):end;
      const A=curb(a),C=curb(c);
      b.road.quad(...(lake?[a,A,C,c]:[A,a,c,C]),winter?0xe1e7eb:0xf9f4ed,[0,arc/4.5,.87,l/4.5],[0,1,0],winter?1:1.28);
      if(!lake&&C[0]>23007.6&&A[0]<23034){
       // Expose the native soil wedge instead of leaving a raised pavement
       // edge. Blend only the new inland rim to the unchanged ground.
       const toe=P=>{
        const w=.95*ease((P[0]-23007.6)/1.8)*(1-ease((P[0]-23031.6)/2.4));
        const z=P[2]-w;return [P[0],parkingEarth(P[0],z)-.008,z]
       };
       const soil=b.turf,ix=soil.idx.length;
       soil.quad(toe(A),A,C,toe(C),winter?0xd4d8da:0xa69d82,[0,arc/4.5,.4,l/4.5],[0,1,0]);
       b.solid.contact?.soilTop(soil,ix)
      }
      if(lake){
       b.solid.quad(A,C,[C[0],C[1]-.87,C[2]],[A[0],A[1]-.87,A[2]],0x625448);
       // The short unguarded mouth can be driven across. Keep the cliff
       // behind the first ribbon post and the asphalt plane untouched.
       const endX=23014.8;
       if(A[0]<endX&&C[0]>A[0]){
        const end=C[0]<=endX?C:A.map((v,j)=>mix(v,C[j],(endX-A[0])/(C[0]-A[0])));
        const toe=P=>{const z=P[2]+Math.min(1.8,Math.max(0,(endX-P[0])*3));return [P[0],parkingEarth(P[0],z)-.008,z]};
        const soil=b.turf,strip=(u,v)=>{
         const offset=soil.idx.length;
         soil.quad(u,toe(u),toe(v),v,winter?0xd5d9d8:0xa69b7f,[0,0,.46,1],[0,1,0]);
         b.solid.contact?.soilTop(soil,offset)
        };
        // Finish the last 60 cm in a wedge at the post, not a side wall.
        const knee=endX-.6;
        if(A[0]<knee&&end[0]>knee){
         const q=A.map((v,j)=>mix(v,end[j],(knee-A[0])/(end[0]-A[0])));strip(A,q);strip(q,end)
        }else strip(A,end)
       }
      }
     }
     if(k===0&&prev.chain<72054.0&&metres>72043.6)gardenShoulder(first,last,prev,q);
     if(edge&&!apron&&metres>TURN+5)
      weatheredEdge(b,first,outerA,outerB,last,k,metres,winter,grit,light,prev.chain<TURN+20?joinDist:null);
     // Only the lake-side edge by OSM gate 8184398480.
     if(k===6&&q.chain>72323&&prev.chain<72335)tieGate(outerA,outerB)
    }
    arc=l
   }
   prev=q;
  }
 }
 // Close only the measured narrow uncovered joint between the original
 // service court border and the inland approach fan. Both are on the
 // same shallow parking plane. Preserve all old asphalt/fill geometry.
 // Build after the original shoulder so the small tapered ends never
 // lower the prior soil support; leave the separate terminal gap alone.
 const seamFrom=34.025,seamTo=39.8,seamN=Math.ceil((seamTo-seamFrom)/.095);
 const seamEase=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
 const seamGround=(X,Z)=>{
  let y=parkingEarth(X,Z);
  const cell=b.solid.contact?.map.get(Math.floor(X/12)*1e5+Math.floor(Z/12));
  for(const f of cell?.faces??[]){
   if(f.type!==.5||X<f.lo||X>f.hi||Z<f.near||Z>f.far)continue;
   const dx=X-f.x,dz=Z-f.z,u=dx*f.a+dz*f.b,v=dx*f.c+dz*f.d;
   if(u>=-1e-8&&v>=-1e-8&&u+v<=1.00000001)y=Math.max(y,f.y+u*f.y1+v*f.y2)
  }return y
 };
 const seamLevel=world.contactGround(23070,34325,r.past(23070,34325))+.186;
 const seamPoint=(x,f)=>{
  const z0=33.48+(x-32.68)*(.22/7.52),z=z0+(33.76-z0)*f,X=23000+x,Z=34300+z;
  const level=seamLevel+.0023*(34-z)-.00031*(x-60),floor=Math.min(level,seamGround(X,Z)+.001);
  const blend=seamEase((x-seamFrom)/.82)*seamEase((seamTo-x)/.82);
  return [X,floor+(level-floor)*blend,Z]
 };
 const seamRow=x=>{const z0=33.48+(x-32.68)*(.22/7.52),w=33.76-z0,inner=w-.03;return [0,inner/3,inner*2/3,inner,w-.015,w].map(z=>seamPoint(x,z/w))},seamRoad=b.road;
 let seamPrev=seamRow(seamFrom);
 for(let k=1;k<=seamN;k++){
  const x=seamFrom+(seamTo-seamFrom)*k/seamN,row=seamRow(x);
  for(let j=0;j<row.length-1;j++){
   const v=[seamPrev[j],seamPrev[j+1],row[j+1],row[j]],base=seamRoad.pos.length/3;
   for(let p of v)seamRoad.vertex(p,[0,1,0],winter?0xe4e9ec:0xfff9f0,(p[0]-23000)/6.4,(p[2]-34300)/6.4,winter?.97:1.24);
   seamRoad.idx.push(base,base+1,base+2,base,base+2,base+3)
  }seamPrev=row
 }
 // Retain GRAVEL priority for the entire strip, including its buried end.
 b.solid.contact?.triangles(worn,1);
 worn.emit(g,world.mats.road).name='Gorkogo asphalt';
 // Farther uphill, keep the separate right-bend guidance.
 const chevron=m=>{
  const p=villagePoint(r,...hillAt(m)),q=axis(p.x,0,p.z,p.h);
  const shape=[[-.88,-1.09],[0,.66],[.88,-1.09],[.51,-1.09],[0,.09],[-.51,-1.09]];
  const v=shape.map(([d,s])=>{const [x,,z]=at(q,d,0,s);return [x,roadPaintY(m+s,d),z]});
  const color=0xbbf400,normal=[0,1,0];
  for(const [a,c,k] of [[0,1,5],[1,4,5],[1,2,4],[2,3,4]])b.paint.tri(v[a],v[k],v[c],color,undefined,normal)
 };
 for(const m of [RIGHT_BEND-9,RIGHT_BEND+3,GRAVEL+12,
  // Game guidance through the wooded bend and past the left uphill fork.
  72423,72468,72539,72557])chevron(m)
}
export function lakeRoad(world,b,g,i){
 if(i===286){terminal(world,b,g);lakeSteps(world,b);portShore(world,b)}
 lakeFurniture(world,b,g,i);
}
