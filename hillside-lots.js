// Gorkogo uphill, mapped plots from the existing ODbL layer. A vernacular
// reconstruction. House numbers follow the OSM tags. Plate designs are illustrative. See the private ledger.
// Left-hand lots use the number of storeys in the extract; no invented school.
import {at,axis} from './mesh.js';
import {band} from './city-parts.js';
import {villagePoint,hillAt} from './port-road.js';
import {rng} from './route.js';
const white=0xe3ded0,iron=0x455056,slate=0x707a7e,oak=0x735038,ink=0x292b2c;
const snow=0xe4e9ef;
const styles={
 // Partizanskaya. OSM contours, schematic cladding and pitches.
 302910881:[0,0x9b5947,0xe2dfcc,0x536e80,3.54,false],
 326525339:[0,0x92745f,0x889390,0x765947,2.77,true],
 326525340:[0,0x94684e,0xadd0d0,0x663f33,3.27,false],
 326525342:[2,0xb7aa86,0x4c6066,0x57616a,3.37,true],
 589280854:[0,0x936348,0xe2ceb6,0x6a3833,2.95,true],
 // Street edge, cladding, trim, roofing, eaves, gable faces street.
 590763252:[1,0x987853,0xc3dfd1,0x5d696e,2.83,false],
 326525341:[0,0x806454,0xd7d3b9,0x536e71,2.67,false],
 287000355:[0,0x936445,0xb9d0cf,0x72685d,3.07,true],
 287000356:[0,0xb3a17a,0x416c70,0x873e35,2.82,false],
 287000357:[0,0xc7af93,0xebe3cf,0x4e6869,15.44,false],
 287000358:[0,0x8c654b,0xd4c89d,0x606d68,3.25,false],
 287000359:[0,0xbb9667,0xe7ece3,0x86463e,3.18,false],
 287000360:[0,0x9bafad,0xf5e1ba,0x63737a,3.16,false],
 311546280:[2,0x78604e,0xc8c7b1,0x797873,3.31,false],
 287000361:[0,0x8d7867,0xabbfb2,0x884335,3.12,true],
 287000362:[0,0xb59262,0xebdfd0,0x456263,3.14,false],
 287000374:[2,0x917e6d,0x624935,0x646462,3.49,true],
 287000353:[4,0x698cab,0xebe6db,0x7b8486,3.87,false]
};
const mean=ps=>ps.reduce(([x,z],[a,b])=>[x+a/ps.length,z+b/ps.length],[0,0]);
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function frame(a,c,y,mid){
 const x=(a[0]+c[0])*.5,z=(a[1]+c[1])*.5;
 let h=Math.atan2(c[1]-a[1],c[0]-a[0]);
 if((mid[0]-x)*Math.sin(h)-(mid[1]-z)*Math.cos(h)<0)h+=Math.PI;
 return axis(x,y,z,h)
}
function roof(b,q,w,d,h,lift,c,winter,ends,boards,contactId=0){
 const S=b.solid;
 w=w*.5+.339;d=d*.5+.338;
 const side=(s,x,t)=>at(q,x,h+lift*(1-Math.abs(t)/d),s*t);
 for(const s of [-1,1]){
  // Normals face up on both sides of the pitched roof.
  const e0=side(s,-s*w,d),e1=side(s,s*w,d),r1=side(s,s*w,0),r0=side(s,-s*w,0);
  S.quad(r0,r1,e1,e0,winter?snow:c,undefined,[q.fx*s*.33,.944,q.fz*s*.33]);
  S.quad(e0,e1,r1,r0,0x514a3d);
  S.box(q,0,h-.104,s*d,2*w,.148,.101,c);
  if(!winter&&boards){
   const n=Math.ceil(w*1.54);
   for(let j=1;j<n;j++)S.rod(at(q,w*(2*j/n-1),h+.018,s*d),at(q,w*(2*j/n-1),h+lift+.018,0),.014,c,4)
  }
  const v=(t,y)=>at(q,s*(w-.308),h+y,t);
  const A=v(-d,0),B=v(d,0),C=v(0,lift);
  S.tri(A,B,C,ends);S.tri(B,A,C,ends);
  // One mapped building: the actual vertical triangle, not a bounding wall.
  // Thin strips follow the actual slope at each short interval midpoint;
  // collision travel has an existing 0.095m base clearance. Roof top is separate.
  if(contactId&&S.contact){
   for(const [edge,peak] of [[A,C],[B,C]]){
    const dx=peak[0]-edge[0],dz=peak[2]-edge[2],rise=peak[1]-edge[1];
    const n=Math.ceil(Math.hypot(dx,dz)/.42);
    for(let j=0;j<n;j++){
     const u=j/n,v=(j+1)/n,h=rise*(u+v)*.5+.06;
     if(h<.045)continue;
     const a=[edge[0]+dx*u,edge[1],edge[2]+dz*u],b=[edge[0]+dx*v,edge[1],edge[2]+dz*v];
     S.contact.edge(a,b,.034,h,contactId)
    }
   }
  }
  for(const z of [-d,d])S.rod(v(z,0),v(0,lift),.063,c,4);
  if(lift>1.4)S.box(q,s*(w-.307),h+.25,0,.042,.477,.612,ink);
 }
 S.box(q,0,h+lift-.05,0,w*2,.153,.14,c)
}
// Only the backs shielded from the local routes. Keep the two end walls
// on the return bend and the flank toward the path by the stairs intact.
// The five-storey block still reads as occupied from distant viewpoints.
const backWall={287000357:2,302910881:1};
function sash(S,p,x,h,w,l,c,full,seed,back=false){
 const base=seed%3===1?0x4a5b63:seed%5===0?0x43525a:0x33464f;
 if(back){
  band(S,p,x,h,-.048,w+.165,l+.151,c);
  band(S,p,x,h+.086,-.063,w,l-.027,base);
  // Preserve contacts of original inset frames, including rare narrow bays.
  S.contact?.column(p,x,h,-.056,w+.165,l+.151,.109);
  if(full)for(const k of [-1,1])S.contact?.column(p,x+k*(w*.5+.045),h+.05,-.116,.077,l+.015,.063);
  return
 }
 S.box(p,x,h,-.056,w+.165,l+.151,.109,c);
 // Flush glazing and muntins have no visible back face. Leave the deep
 // casing, the sill and lintel volumetric on oblique views.
 band(S,p,x,h+.086,-.135,w,l-.027,base);
 band(S,p,x,h+.073,-.156,.05,l-.021,c);
 if(!full)return;
 band(S,p,x,h+l*.711,-.159,w,.052,c);
 band(S,p,x,h+l*.754,-.141,w-.094,l*.183,0x6e8492);
 if(seed%3===0){
  const a=x-w*.5+.034;
  S.tri(at(p,a,h+.111,-.149),at(p,a+w*.299,h+.111,-.149),at(p,a,h+l*.635,-.149),0x8e9290,undefined,[-p.fx,0,-p.fz])
 }
 S.box(p,x,h+l+.063,-.083,w+.322,.114,.194,c);
 S.box(p,x,h-.04,-.116,w+.287,.081,.217,c);
 if(seed%4===0)band(S,p,x-w*.294,h+.125,-.151,w*.31,l*.843,0x98a4a7);
 for(let j of [-1,1])S.box(p,x+j*(w*.5+.045),h+.05,-.116,.077,l+.015,.063,c)
}
function vestibule(S,p,x,n,compact){
 if(compact){
  S.box(p,x,.33,-.067,1.284,2.29,.194,oak);
  S.box(p,x,.52,-.164,1.02,1.983,.025,0x434544);
  S.box(p,x,2.643,-.6,1.965,.124,1.287,slate);
  for(let i=0;i<3;i++){S.box(p,x,-.56,-.368-i*.329,1.854,.963-i*.118,.338,slate);S.contact?.stepTop(S)}
  return
 }
 const wide=n?3.72:2.34;
 S.box(p,x,-1,-.73,wide,3.72,1.53,n?0x62839d:0x86694c);
 const [X,Y,Z]=at(p,x,-1,-.73);
 S.contact?.box(X,Y,Z,p.h,wide,1.53,3.72,'village-entry');
 S.box(p,x,.43,-1.54,1.067,2.175,.084,n?0xc7c6ba:0x463c32);
 S.box(p,x+.373,1.43,-1.6,.163,.042,.044,iron);
 if(n)for(const a of [-1,1])sash(S,p,x+a*1.18,1.061,.776,1.22,white,true,1);
 for(let i=0;i<3;i++){
  const depth=-1.637-i*.298,top=.439-i*.141;
  S.box(p,x,-.86,depth,wide-.1,.86+top,.304,slate);
  S.contact?.stepTop(S);
 }
}

// Reuse the streamed facade batch for enamel plates, including the digits.
// Geometry instead of another canvas texture, mesh or light for every lot.
const numbers={302910881:2,326525340:9,326525342:6,589280854:7,287000355:123,287000356:125,287000357:127,287000358:129,287000359:131,
 287000360:133,311546280:135,287000361:137,287000362:139};
const digitMask=[63,6,91,79,102,109,125,7,127,111];
function plate(S,p,x,h,no){
 const mark=(a,y,w,l,z,c)=>S.quad(at(p,x+a-w/2,h+y-l/2,z),at(p,x+a+w/2,h+y-l/2,z),
  at(p,x+a+w/2,h+y+l/2,z),at(p,x+a-w/2,h+y+l/2,z),c);
 mark(0,0,.756,.386,-.184,white);
 mark(0,0,.724,.357,-.188,0x285173);
 const digits=String(no);
 for(let j=0;j<digits.length;j++){
  const pos=(j-(digits.length-1)*.5)*.201,mask=digitMask[+digits[j]];
  for(let i=0;i<7;i++)if(mask&(1<<i)){
   const flat=i===0||i===3||i===6;
   const a=flat?0:i<3?.064:-.064;
   const y=flat?(i===0?.12:i===3?-.12:0):i===1||i===5?.06:-.06;
   mark(pos+a,y,flat?.136:.027,flat?.026:.122,-.193,white)
  }
 }
}

// Partizanskaya 2, seen from the steps during the May 2025 repair.
// The stair-side return has warm masonry, pale corners and a drain.
// Keep the mapped recess and all opening/contact dimensions.
function stairFront(S,p,w,H,i){
 for(let j=0;j<29;j++){
  const y=.39+j*.103;
  band(S,p,0,y,-.023,w,.012,j%3?0xb2826b:0xc1967e)
 }
 if(i!==3)return;
 const x=w*.5-.38;
 const v=(a,h,z)=>at(p,x+a,h,z);
 // Folded faces of the vertical rainwater pipe, in the existing reveal.
 for(let j=0;j<5;j++){
  const pt=(k,h)=>v(-.072*Math.cos(k*Math.PI/5),h,-.058-.072*Math.sin(k*Math.PI/5));
  S.quad(pt(j,.37),pt(j+1,.37),pt(j+1,H-.1),pt(j,H-.1),j===3?0xbabdb4:0x858d87)
 }
 for(const y of [.63,2.88])band(S,p,x,y,-.136,.16,.044,iron)
}
export function hillsideLot(b,world,id,poly){
 const style=styles[id];if(!style)return false;
 const [front,wall,trim,tin,H,turn]=style,S=b.solid,ice=world.winter,mid=mean(poly);
 const clinic=id===287000353,flats=id===287000357,shed=id===287000374;
 const levels=flats?5:1;
 // Ground may rise > 2 m over one building. Anchor the plinth to the high side.
 const y=Math.max(...poly.map(a=>world.ground(...a)))-.065;
 // OSM 287000357: use the same high-side anchor as its actual shell,
 // with a small measured lower-eave allowance rather than a phantom
 // generic vertical wall into the open space beside the pitched roof.
 const ownsContact=id===287000357;
 if(ownsContact)S.contact?.house(id,poly,y-4,H+4+.16);
 const ctr=(i)=>frame(poly[i],poly[(i+1)%poly.length],y,mid);
 const n=poly.length;
 for(let i=0;i<n;i++){
  const p=ctr(i),w=gap(poly[i],poly[(i+1)%n]);
  const face=i===front||clinic&&i===2,detail=face||(!shed&&w<11);
  // The dry bank in port-access closes the downhill side of no.2.
  S.box(p,0,-4,.122,w+.06,H+4,.26,wall);
  S.box(p,0,-4,.034,w+.027,4.367,.178,flats?0x676059:clinic?0x658092:id===302910881?0x585453:0x756762);
  S.box(p,0,H-.169,-.007,w+.253,.173,.224,trim);
  const back=backWall[id]===i;
  if(!flats&&!shed&&(detail||clinic)){
   // Narrow joints in the cladding are shadows on the timber, not battens.
   if(id===302910881){
    if(i>=3)stairFront(S,p,w,H,i)
   }else for(let j=1;j<Math.floor((H-.36)*5.15);j++)
    if(!back)band(S,p,0,.312+j*.193,-.03,w,.018,clinic?0x47647c:0x62483b);
   for(const a of [-1,1])S.box(p,a*(w/2-.09),.31,.012,.18,H-.31,.163,trim);
  }
  if(flats&&!back)for(let j=1;j<5;j++)S.box(p,0,.11+3.04*j,-.012,w+.161,.127,.147,0xd9cbb9);
  if(shed){
   if(face)for(const k of [-1,1]){
    S.box(p,k*1.486,.079,-.057,2.934,2.83,.072,k===1?0x5f5e52:0x616659);
    S.box(p,k*1.486,.13,-.104,.059,2.811,.033,0x454239)
   }
   continue
  }
  if(i===front&&numbers[id]&&w>4.5)plate(S,p,-w/2+.661,Math.min(2.478,H-.449),numbers[id]);
  const count=Math.max(1,Math.round((w-.66)/(clinic?2.56:flats?3.23:2.79)));
  const entry=clinic&&i===front?1:face&&flats?2:face&&[287000358,287000359,311546280].includes(id)?count-2:-1;
  for(let j=0;j<count;j++){
   const x=(w-.573)*((j+.5)/count-.5);
   for(let f=0;f<levels;f++){
    if(j===entry&&f===0){
     const compact=id===287000358||id===311546280;
     vestibule(S,p,x,clinic,compact);
     if(compact)continue;
     S.box(p,x,2.643,-.862,clinic?4.272:2.721,.129,1.896,ice?snow:tin);
     if(clinic){
      S.box(p,x,2.213,-1.549,1.967,.226,.072,0x26416b);
      for(let k=-8;k<=8;k++)S.rod(at(p,x+k*.239,2.745,-1.765),at(p,x+k*.239,2.747,-.045),.018,ice?snow:0x858b8b,4)
     }
     continue
    }
    const k=id+f*13+j;
    const width=Math.min(w/count-.626,clinic?.979:flats?1.636:1.113);
    if(width<.65||clinic&&i===front&&j===0)continue;
    sash(S,p,x,(clinic?.863:.832)+3.04*f,width,clinic?1.836:flats?1.539:1.298,trim,detail&&(!flats||f<3),k,back);
    if(face&&!flats&&!clinic&&id!==302910881&&w/count>2.12){
     // Simple pierced head casings on the road side. End walls retain
     // full window reveals. Do not grow the building's collision outline.
     const timber=id%2?0x764b36:0x526c68;
     for(const a of [-1,1]){
      const u=x+a*(width*.5+.097);
      band(S,p,u,.637,-.162,.103,.267,trim);
      band(S,p,u,2.219,-.191,.088,.144,timber)
     }
     band(S,p,x,2.295,-.191,width+.188,.054,trim);
     const peak=(a,h)=>at(p,x+a,h,-.197);
     S.tri(peak(-width*.42,2.347),peak(width*.42,2.347),peak(0,2.505),trim,undefined,[-p.fx,0,-p.fz]);
     band(S,p,x,2.351,-.203,.093,.085,timber)
    }
    if(clinic&&face){
     S.box(p,x,2.788,-.088,1.226,.203,.101,0xb2c3c8);
     S.box(p,x,2.96,-.092,1.375,.069,.184,white);
    }
    if(flats&&face&&f>0&&[0,count-2].includes(j)){
     S.box(p,x,.257+f*3.04,-.446,2.618,.15,1.119,slate);
     S.box(p,x,.395+f*3.04,-.946,2.594,.844,.079,f%2?0x778c8c:0x806d63);
     for(const a of [-1,1])S.box(p,x+a*1.266,.396+f*3.04,-.464,.052,.848,.942,iron)
    }
   }
  }
 }
 if(clinic){
  // Stepped L-shaped plan. Smaller east wing meets the main roof.
  for(const [side,d,height] of [[4,15.68,2.267],[2,12.037,1.714]]){
   const p=ctr(side),[x,,z]=at(p,0,0,d*.5);
   roof(b,axis(x,y,z,p.h),gap(poly[side],poly[side+1]),d,H,height,tin,ice,wall,true)
  }
 }else{
  const p=ctr(front),q=axis(mid[0],y,mid[1],p.h+(turn?Math.PI*.5:0));
  const spans=poly.map(([x,z])=>[(x-q.x)*q.rx+(z-q.z)*q.rz,(x-q.x)*q.fx+(z-q.z)*q.fz]);
  if(id===302910881){
   // The recessed corner shifts the vertex average off the roof axis.
   const centre=i=>.5*(Math.min(...spans.map(a=>a[i]))+Math.max(...spans.map(a=>a[i])));
   const x=centre(0),z=centre(1);
   q.x+=q.rx*x+q.fx*z;q.z+=q.rz*x+q.fz*z;
   for(const a of spans){a[0]-=x;a[1]-=z}
  }
  const size=i=>2*Math.max(...spans.map(a=>Math.abs(a[i]))),w=size(0),d=size(1);
  const lift=flats?.895:Math.min(2.51,d*(shed?.166:.237));
  const roofStart=S.idx.length;
  roof(b,q,w,d,H,lift,tin,ice,wall,!shed,ownsContact?id:0);
  // Height-gated TREAD: actual existing roof triangles, no synthetic
  // flat surface or vertical extension, and no lift from ground level.
  if(ownsContact)S.contact?.triangles(S,4,roofStart,S.idx.length);
  if(!flats&&!shed){
   S.box(q,w*.277,H-.483,-.699,.388,lift+1.083,.408,0x764b39);
   S.box(q,w*.277,H+lift+.573,-.699,.534,.155,.537,iron)
  }
 }
 return true
}

// Local yards and short approaches. Keep walkways clear of the 7.224 m
// roadway, its bends, doors and delivery openings. Scenery stays in S286.
export function villageYards(b,world,tree){
 const r=world.route,ice=world.winter,S=b.solid,M=b.metal,rand=rng(801931);
 const point=(m,d)=>{
  const p=villagePoint(r,...hillAt(72000+m)),x=p.x+Math.cos(p.h)*d,z=p.z+Math.sin(p.h)*d;
  return axis(x,world.ground(x,z),z,p.h);
 };
 const strip=(a,c,x,z,width,color)=>{
  const p=point(a,x),q=point(c,z),L=Math.hypot(p.x-q.x,p.z-q.z);
  const y=Math.atan2(q.x-p.x,p.z-q.z),n=Math.ceil(L/1.35);
  const pair=j=>{
   const ax=p.x+(q.x-p.x)*j/n,az=p.z+(q.z-p.z)*j/n;
   return [-1,1].map(i=>{
    const x=ax+i*.5*width*Math.cos(y),z=az+i*.5*width*Math.sin(y);
    return [x,world.ground(x,z)+.066+.075*(1-j/n),z]
   })
  };
  let v=pair(0);
  for(let j=1;j<=n;j++){
   const u=pair(j);b.gravel.quad(v[0],v[1],u[1],u[0],ice?0xd6dce2:color,[0,j*.42,.87,(j+1)*.42],[0,1,0]);v=u
  }
 };
 strip(122.6,122.6,-3.591,-11.53,2.26,0x9c9788);
 strip(236,236,-3.591,-5.08,2.12,0xafa48a);
 strip(426.7,427.9,3.591,6.87,2.8,0x968c7e);
 strip(334.72,334.72,3.591,7.13,4.79,0x9b9584);
 for(const [a,c,d,paint,h,solid] of [
  [87,108,-6.79,0x697e72,1.52,true],[129,154,-7.31,0x826149,1.16,false],
  [156.2,170.7,-6.27,0x75523b,1.39,false],[195,211,-6.27,0x9a7250,1.54,true],
  [242.1,249.8,-5.48,0x607673,1.61,true],[271,278.4,-5.51,0x734e3d,1.19,false],
  [305.6,319,-5.61,0x607a68,1.56,true],[335.8,348,-5.76,0x7a6252,1.33,false],
  [352.2,365.67,-5.99,0x5e6353,1.37,false],[382,399,-6.15,0x805d47,1.61,true],
  [268,288.56,6.273,0x717b78,1.412,true]
 ]){
  const n=Math.ceil((c-a)/2.618);
  for(let j=0;j<=n;j++){
   const t=point(a+(c-a)*j/n,d);
   S.box(t,0,-.247,0,.107,h+.334,.108,oak);
   if(j===n)break;
   const u=point(a+(c-a)*(j+1)/n,d),w=Math.hypot(u.x-t.x,u.z-t.z);
   const q=axis((t.x+u.x)/2,(t.y+u.y)/2,(t.z+u.z)/2,Math.atan2(u.z-t.z,u.x-t.x));
   S.contact?.edge(at(t),at(u),.063,h,'village-fence');
   if(solid){
    S.box(q,0,-.165,0,w,.165+h,.069,paint);
    for(let i=-2;i<=2;i++)S.box(q,i*w/5,.034,0,.028,h-.034,.098,oak);
   }else{
    for(const Y of [.237,h-.291])S.box(q,0,Y,0,w,.086,.067,oak);
    const m=Math.ceil(w/.19);
    for(let i=0;i<m;i++)S.box(q,w*((i+.5)/m-.5),-.081,.067,.138,h+.081+.043*rand(),.045,paint)
   }
   S.box(q,0,h-.054,0,w,.067,.147,ice?snow:iron)
  }
 }
 // OSM 287000392, 287000385. Short runs outside the existing gates,
 // driveways and transformer poles. Posts follow the grade, not a chord
 // spanning the entire climb. Leave the opening to 879815084 unblocked.
 const runs=[
  [[53.3,4.9],[74.1,4.48],[87.5,5],[87.8,8.7],[113,9.64]],
  [[128,6.43],[135.1,4.6],[140.1,6],[142.9,6.7]],
  [[197.7,5.6],[206,4.49],[246,4.56],[260.1,4.8]],
  [[342.8,4.8],[373.2,4.56],[382.5,4.49]]
 ];
 const fence=(run,sample=point,joinsGate=false)=>{
  let a=sample(...run[0]);
  S.box(a,0,-.28,0,.126,1.617,.126,oak);
  for(let j=1;j<run.length;j++){
   const [m,d]=run[j-1],[u,v]=run[j],n=Math.ceil(Math.hypot(m-u,d-v)/2.53);
   for(let k=1;k<=n;k++){
    const t=sample(m+(u-m)*k/n,d+(v-d)*k/n);
    if(!joinsGate||j<run.length-1||k<n)S.box(t,0,-.28,0,.126,1.617,.126,oak);
    S.contact?.edge(at(a),at(t),.062,1.246,'village-fence');
    // A pair of faces for the solid panel. Closed posts/coping on both sides.
    const A=at(a,0,-.148),B=at(t,0,-.148),C=at(t,0,1.234),D=at(a,0,1.234);
    const paint=j%2?0x796554:0x6e6056;
    S.quad(A,B,C,D,paint,undefined,null,.71);
    S.quad(B,A,D,C,paint,undefined,null,.71);
    S.rod(D,C,.059,ice?snow:0x535755,4);
    a=t
   }
  }
 };
 for(const run of runs)fence(run);
 // OSM 287000385 turns inland at 8184398465 beside the convex mirror.
 // Join the existing left post of 8184398480 in port-overlook.js,
 // leaving the mapped private driveway and the road shoulder open.
 const [gateX,,gateZ]=at(axis(22796.44,0,34279.39,-.39),-2.35);
 fence([[22766.64,34248.72],[22790.87,34271.65],[22792.38,34279.2],[gateX,gateZ]],
  (x,z)=>axis(x,world.ground(x,z),z),true);
 // Drinking-water point 14093518661, same station. Place the standpipe
 // clear of the widened road surface instead of in the right wheel track.
 const tap=point(386.711,4.59),blue=0x3b6776;
 S.box(tap,0,-.324,0,.742,.405,.79,ice?snow:slate);
 M.rod(at(tap,0,.074),at(tap,0,1.01),.132,blue,8,.112);
 M.rod(at(tap,0,.94),at(tap,0,1.063),.149,iron,8);
 M.rod(at(tap,0,.873),at(tap,-.348,.858),.046,blue,7);
 M.rod(at(tap,-.348,.858),at(tap,-.348,.771),.044,slate,6);
 M.rod(at(tap,0,1.048),at(tap,0,1.139,.43),.026,iron,6);
 M.rod(at(tap,-.135,1.139,.43),at(tap,.135,1.139,.43),.036,blue,6);
 // Keep poles along one verge so cables never cross a roof or disappear
 // into the slope. Curve the conductors gently between the supports.
 let last=null;
 for(const [m,d] of [[91,5.42],[132,5.14],[173,5.837],[211,5.45],[254,5.671],[291,5.266],[339,5.52],[381,5.448],[413,5.57]]){
  const p=point(m,d);
  M.rod(at(p,0,-.64),at(p,0,7.58),.134,0x756452,7,.087);
  M.box(p,0,7.138,0,1.583,.124,.112,iron);
  for(const k of [-1,1]){
   M.box(p,k*.666,7.251,0,.103,.173,.1,white);
   if(!last)continue;
   const line=t=>[last.x*(1-t)+p.x*t+k*.666*Math.cos(last.h*(1-t)+p.h*t),
    last.y*(1-t)+p.y*t+7.424-2.92*t*(1-t),
    last.z*(1-t)+p.z*t+k*.666*Math.sin(last.h*(1-t)+p.h*t)];
   for(let j=0;j<6;j++)M.rod(line(j/6),line((j+1)/6),.017,ink,3)
  }
  last=p
 }
 for(const [m,d,h] of [[96,-9,8],[104,-13,11],[133,-9,7],[139,-16,12],[155,-15,9],[165,-10,7],[199,-9,7],[205,-16,10],[215,-10,9],[245,-11,8],[272,-9,8],[277,-14,11],[308,-13,9],[313,-9,6],[341,-8,9],[344,-14,12],[350,-13,7],[359,-11,10],[382,-11,7],[399,-15,12],[408,13.2,8],[416,9.62,11],[437,6.68,7],[382,11,12],[377,9,9],[206,14,8],[212,10,7],[258,11,11],[265,12,7],[335,14,10]]){
  const q=point(m,d);tree(b,[q.x,q.y-.223,q.z],h,rand()<.65?1:3,rand,true,ice)
 }
}
