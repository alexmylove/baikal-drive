import {boards,skin,glazing,eave,sheetMetal,pier,planks,fittings} from './port-frontage.js';
// Gorkogo uphill, mapped plots from the existing ODbL layer. A vernacular
// reconstruction. House numbers follow the OSM tags. Plate designs are illustrative. See the private ledger.
// Street elevations adjusted to the 2026 views. No invented school.
import {at,axis} from './mesh.js';
import {band} from './city-parts.js';
import {villagePoint,hillAt} from './port-road.js';
import {rng} from './route.js';
const white=0xe3ded0,iron=0x455056,slate=0x707a7e,oak=0x735038,ink=0x292b2c;
const snow=0xe4e9ef;
const styles={
 // Partizanskaya. OSM contours, schematic cladding and pitches.
 302910881:[0,0x9b5947,0xe2dfcc,0x54a1a1,3.54,false],
 326525339:[0,0x92745f,0x889390,0x765947,2.77,true],
 326525340:[0,0x94684e,0xadd0d0,0x663f33,3.27,false],
 326525342:[2,0xb7aa86,0x4c6066,0x57616a,3.37,true],
 589280854:[0,0x936348,0xe2ceb6,0x6a3833,2.95,true],
 // Street edge, cladding, trim, roofing, eaves, gable faces street.
 590763252:[1,0x6595a2,0xe3dec7,0x5d696e,2.83,false],
 326525341:[0,0x806454,0xd7d3b9,0x536e71,2.67,false],
 287000355:[0,0x5e392c,0xf0e9d8,0x72685d,3.07,true],
 287000356:[0,0xb3a17a,0x416c70,0x873e35,2.82,false],
 287000357:[0,0xa86a41,0x693e29,0x536662,9.43,false],
 287000358:[0,0x875738,0xf3ebd7,0x747c80,3.25,false],
 287000359:[0,0x604439,0x87c9df,0x696b69,3.18,false],
 287000360:[0,0xb0bc98,0xe1e6d5,0x576a58,3.16,false],
 311546280:[2,0xd3cfc1,0x65594f,0x797873,3.31,false],
 287000361:[0,0xa7b0a2,0xa0ae9e,0x47494b,3.12,true],
 287000362:[0,0x36797b,0xf4eee2,0x6a716f,3.14,false],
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
function roof(b,q,w,d,h,lift,c,winter,ends,boards,contactId=0,street=true){
 const S=b.solid;
 const roofStart=S.idx.length,soffits=winter?[]:null;
 w=w*.5+.339;d=d*.5+.338;
 const side=(s,x,t)=>at(q,x,h+lift*(1-Math.abs(t)/d),s*t);
 for(const s of [-1,1]){
  // Normals face up on both sides of the pitched roof.
  const e0=side(s,-s*w,d),e1=side(s,s*w,d),r1=side(s,s*w,0),r0=side(s,-s*w,0);
  if(winter||contactId||!boards||!street)S.quad(r0,r1,e1,e0,winter?snow:c,undefined,[q.fx*s*.33,.944,q.fz*s*.33]);
  else{
   const count=Math.ceil(w/1.26);
   for(let j=0;j<count;j++){
    const a=2*w*j/count-w,b=a+2*w/count;
    // The downstream road-facing portion of Gorkogo 131/2 carries a red-orange metal roof.
    // Keep the entire mapped roof, winter snow, and the upstream 131/1 and rear surfaces.
    const downstream=q.gorkogo1312&&s<0&&(a+b)*.5>0;
    // Metal skin has a real, minute clearance above the existing dark reverse
    // underside. Only this confirmed summer section needs it: the native
    // atlas and solid underside otherwise occupy the same plane and compete.
    const sheet=(x,t)=>{const p=side(s,x,t);if(downstream)p[1]+=.012;return p};
    // Existing 137 roof uses the original metal profile atlas in dark
    // charcoal, preserving its current roof geometry until a separate shape pass.
    // Existing mapped 287000355, direct 2026 views: the visible long
    // slope (s>0) is weathered neutral gray corrugated sheet. Retain
    // all roof planes/eaves and the unseen opposite slope's tint.
    const shade123=q.gorkogo123Roof&&s>0;
    skin(S,q.gorkogo137?4:5,sheet(a,d),sheet(b,d),sheet(b,0),sheet(a,0),downstream?0xc25e48:shade123?0x969997:c,.94)
   }
  }
  // Only 137 summer: keep the original visible skin plane intact, and tuck
  // the existing dark reverse lining 12 mm below it to avoid coplanar fight.
  if(!winter&&q.gorkogo137)for(const p of [e0,e1,r1,r0])p[1]-=.012;
  if(winter)soffits.push(S.pos.length+1);
  if((q.gorkogo135Roof||q.gorkogo123Roof||q.gorkogo127Roof)&&!winter){
   // Only the existing mapped 135/1–135/2 summer roof: the dark reverse
   // lining was coplanar with the two opaque corrugated atlas slopes.
   // Tuck the lining 12 mm below the unchanged visible skin. The ridge,
   // fascia, gable, winter snow, all other roofs and contacts are unchanged.
   const lining=p=>[p[0],p[1]-.012,p[2]];
   S.quad(lining(e0),lining(e1),lining(r1),lining(r0),0x514a3d)
  }else S.quad(e0,e1,r1,r0,0x514a3d);
  S.box(q,0,h-.104,s*d,2*w,.148,.101,c);
  if(!winter&&boards&&(contactId||!street)){
   const n=Math.ceil(w*1.54);
   for(let j=1;j<n;j++)S.rod(at(q,w*(2*j/n-1),h+.018,s*d),at(q,w*(2*j/n-1),h+lift+.018,0),.014,c,4)
  }
  const v=(t,y)=>at(q,s*(w-.308),h+y,t);
  const A=v(-d,0),B=v(d,0),C=v(0,lift);
  // The mapped 135/1 upstream gable is weathered vertically boarded gray timber.
  const upstream135=q.gorkogo135&&s<0,downstream133=q.gorkogo133&&s>0;
  const endsPaint=downstream133?0x405e6f:upstream135?0x585956:ends;
  S.tri(A,B,C,endsPaint);S.tri(B,A,C,endsPaint);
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
  if(street&&lift>1.4){
   // Vent, weatherboards and overhanging bargeboards on the gable.
   const end=(t,y,u=.032)=>at(q,s*(w-.308+u),h+y,t);
   if(upstream135){
    // Original thin vertical seam strips inside the identical triangular outline;
    // illustrative spacing, not a counted reconstruction from the photographs.
    const n=Math.max(12,Math.ceil(2*d/.335));
    for(let j=1;j<n;j++){
     const x=d*(2*j/n-1),a=x-.014,b=x+.014,top=lift*(1-Math.max(Math.abs(a),Math.abs(b))/d)-.043;
     if(top>.041)S.quad(end(a,.023),end(b,.023),end(b,top),end(a,top),j%3===0?0x40423e:0x484944)
    }
   }else for(let j=1;j<8;j++){
    const y=lift*j/8,x=(1-j/8)*d;
    S.quad(end(-x,y),end(x,y),end(x,y+.022),end(-x,y+.022),downstream133?0x3e5a69:0x554539)
   }
   for(const a of [-1,1]){
    S.quad(end(a*d,-.064,.299),end(0,lift-.062,.299),end(0,lift+.091,.299),end(a*d,.086,.299),winter?snow:downstream133?0x344f60:upstream135?0x494945:0xbdb7aa)
   }
   S.quad(end(-.367,.199),end(.367,.199),end(.367,.833),end(-.367,.833),downstream133?0x4a6978:upstream135?0x5b5b54:0xc7b99f);
   for(let j=0;j<5;j++){
    const y=.254+.105*j;
    S.quad(end(-.299,y,.051),end(.299,y,.051),end(.299,y+.077,.051),end(-.299,y+.077,.051),ink)
   }
  }else if(lift>1.4)S.box(q,s*(w-.307),h+.25,0,.042,.477,.612,ink);
 }
 S.box(q,0,h+lift-.05,0,w*2,.153,.14,c);
 // Capture the original tread triangles before any visual separation.
 if(contactId)S.contact?.triangles(S,4,roofStart,S.idx.length);
 // Both sides of the solid batch draw. Keep the snow at its original
 // height and tuck the dark lining inside the ridge cap and fascia.
 if(winter)for(const y of soffits)for(let i=y;i<y+12;i+=3)S.pos[i]-=.045
}
// Only the backs shielded from the local routes. Keep the two end walls
// on the return bend and the flank toward the path by the stairs intact.
// The gallery building still reads as occupied from distant viewpoints.
const backWall={287000357:2,302910881:1};
function sash(S,p,x,h,w,l,c,full,seed,back=false,street=true){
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
 if(street&&full)glazing(S,p,x,h+.086,w,l-.109,seed);
 band(S,p,x,h+.073,-.161,.05,l-.021,c);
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
const numbers={302910881:2,326525340:9,326525342:6,589280854:7,287000355:123,287000356:125,287000358:129,287000359:131,
 287000360:133,311546280:135,287000361:137,287000362:145};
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
 // Integrated market façade at No.125 is in the harbour batch.
 if(id===287000356)return true;
 const [front,wall,trim,tin,H,turn]=style,S=b.solid,ice=world.winter,mid=mean(poly);
 const clinic=id===287000353,flats=id===287000357,shed=id===287000374;
 const street=id>=287000353&&id<=287000362||id===311546280||shed;
 const levels=flats?3:1;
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
  // Direct 2026 views L011/L012 of mapped Gorkogo 133/2: white
  // plaster, blue-gray masonry plinth and trim on the visible front/end.
  // Existing window/stoop, roof, physical footprint and remaining walls stay.
  const plaster133=id===287000360&&(i===front||i===1);
  // The dry bank in port-access closes the downhill side of no.2.
  S.box(p,0,-4,.122,w+.06,H+4,.26,plaster133?0xd9dad4:wall);
  S.box(p,0,-4,.034,w+.027,4.367,.178,plaster133?0x4e7282:flats?0x676059:clinic?0x658092:id===302910881?0x585453:0x756762);
  S.box(p,0,H-.169,-.007,w+.253,.173,.224,plaster133?0x456676:trim);
  const back=backWall[id]===i;
  // Direct 2026 views at 104.879001 and 104.878864 look toward
  // the existing mapped long side of 287000355, edge 1. Its visible
  // upper band is dark horizontal timber. Finish only this band above
  // the unchanged casing; the lower facade is obscured by the real fence.
  // Existing surface atlas and tint, no additional contact or draw.
  if(id===287000355&&i===1)boards(S,p,1,w-.052,2.38,H-.18,-.022,wall);
  if(street&&!back&&(face||w<14||flats)){
   const finish=id===311546280?2:clinic||id===287000360||id===287000361||flats&&face?1:0;
   if(id===287000359&&i===front){
    // Gorkogo 131/1 and 131/2 share one mapped shell. Direct 2026 road views
    // show dark upstream logs and a pale sage board-clad downstream portion.
    // Match only the existing front atlas panels, preserving their exact geometry.
    const lo=.348,hi=H-.18,n=Math.max(1,Math.ceil(w/4.08)),rows=Math.max(1,Math.round((hi-lo)/2.73));
    for(let j=0;j<rows;j++){
     const y=lo+j*(hi-lo)/rows,e=lo+(j+1)*(hi-lo)/rows;
     for(let k=0;k<n;k++){
      const a=w*(k/n-.5),b=w*((k+1)/n-.5),downstream=(a+b)*.5>0;
      skin(S,downstream?1:finish,at(p,a,y,-.022),at(p,b,y,-.022),at(p,b,e,-.022),at(p,a,e,-.022),downstream?0xa4b29f:wall,j===0?.85:1,!!(k%2))
     }
    }
   }else if(id===287000361&&face){
    // Actual 2026 Gorkogo 137: pale weathered boards, vertical upper frieze
    // and diagonal boardwork on the two outer wall margins. The old facade
    // openings, shell and mapped contacts are untouched. Original illustrative
    // seam rhythm, not a counted facade reconstruction or copied texture.
    const split=2.165;
    boards(S,p,1,w,.348,split,-.022,wall);
    boards(S,p,3,w,split,H-.18,-.022,wall);
    const outer=w*.5-.19,inner=w*.379,bottom=.355,top=split-.018;
    for(const s of [-1,1]){
     const lo=s<0?-outer:inner,hi=s<0?-inner:outer,mid=(lo+hi)*.5;
     band(S,p,mid,bottom,-.034,hi-lo,top-bottom,wall);
     for(const [a,b,k] of [[lo,mid,1],[mid,hi,-1]]){
      for(let j=-4;j<14;j++){
       const start=bottom+j*.213+k*(a-mid),end=bottom+j*.213+k*(b-mid),dy=end-start;
       const t0=Math.max(0,Math.min((bottom-start)/dy,(top-.016-start)/dy));
       const t1=Math.min(1,Math.max((bottom-start)/dy,(top-.016-start)/dy));
       if(t1<=t0+.012)continue;
       const x0=a+(b-a)*t0,x1=a+(b-a)*t1,y0=start+dy*t0,y1=start+dy*t1;
       S.quad(at(p,x0,y0,-.041),at(p,x1,y1,-.041),at(p,x1,y1+.016,-.041),at(p,x0,y0+.016,-.041),j%3===0?0x849083:0x929e90)
      }
     }
    }
   }else if(id===287000362&&face){
    // Gorkogo 145: actual 2026 road view shows worn dark teal flat
    // weatherboards, not raised rounded-log courses. Keep the existing
    // casing, plinth, roof, wall planes and mapped contacts unchanged.
    boards(S,p,1,w,.348,H-.18,-.022,0x4a6b69);
   }else boards(S,p,plaster133?8:finish,w,.348,H-.18,-.022,plaster133?0xe0e0d9:wall);
   boards(S,p,7,w,-1.84,.346,-.068,plaster133?0x527686:flats?0x848078:0x9b938a,1.18);
   eave(S,p,w,H,plaster133?0x456676:trim,face&&!turn,id);
   // Exposed base of the timber cottage at the bend.
   if(id===287000355&&face){
    for(let k=-1;k<=1;k++){
     const x=k*w*.303;
     band(S,p,x,-.204,-.101,.55,.243,0x645f56);
     for(const i of [-1,0,1])band(S,p,x,-.155+i*.056,-.109,.487,.034,0x343432)
    }
   }
  }
  if(!flats&&!shed&&(detail||clinic)){
   // Narrow joints in the cladding are shadows on the timber, not battens.
   if(id===302910881){
    if(i>=3)stairFront(S,p,w,H,i)
   }else if(!street)for(let j=1;j<Math.floor((H-.36)*5.15);j++)
    if(!back)band(S,p,0,.312+j*.193,-.03,w,.018,clinic?0x47647c:0x62483b);
   for(const a of [-1,1])S.box(p,a*(w/2-.09),.31,.012,.18,H-.31,.163,trim);
  }
  if(flats&&!back)for(let j=1;j<levels;j++)S.box(p,0,.11+3.04*j,-.012,w+.161,.127,.147,0xd9cbb9);
  if(flats&&!back){
   // The log courses are in the shared surface atlas.
   if(face){
    // Timber gallery with an uninterrupted rail under the eave.
    S.box(p,0,6.11,-.61,w,.19,1.36,0x6c412d);
    S.box(p,0,8.94,-.65,w,.136,1.46,0x754631);
    for(const h of [6.45,7.23])S.box(p,0,h,-1.23,w,.081,.082,0x482f27);
    const bays=Math.ceil(w/2.45),bay=w/bays;
    // Direct 2026 views show a distinctive dark geometric railing in
    // the existing continuous timber gallery. Original illustrative
    // square-panel infill, not a counted/photo-copied ornament. Keep the
    // exact structural posts, two existing rails and all roof contacts.
    for(let j=0;j<=bays;j++)S.box(p,w*(j/bays-.5),6.23,-1.22,.13,2.77,.14,0x5e3826);
    for(let j=0;j<bays;j++){
     const u=w*((j+.5)/bays-.5),v=-1.242,c=0x493a32,k=.044;
     const bar=(x,y,W,H)=>band(S,p,x,y,v,W,H,c);
     // Outer and inner open rectangular frames, linking to the existing
     // top/bottom rails and the neighbouring timber uprights.
     for(const sign of [-1,1]){
      bar(u+sign*bay*.34,6.45,k,.79);
      bar(u+sign*bay*.20,6.59,k,.53);
      bar(u+sign*bay*.105,6.705,k,.30);
      bar(u+sign*bay*.274,6.846,bay*.137,k);
      bar(u+sign*bay*.415,6.846,bay*.145,k);
     }
     for(const y of [6.59,7.08])bar(u,y,bay*.40,k);
     for(const y of [6.705,6.961])bar(u,y,bay*.21,k);
    }
    const a=at(p,w*.32,7.69,-1.376);
    S.rod(a,at(p,w*.32,7.84,-1.53),.14,0xdecec0,12,.425);
    S.rod(at(p,w*.32,7.84,-1.53),at(p,w*.32,7.86,-1.58),.423,0xf2eee3,12,.024);
    S.box(p,-w*.22,-.86,-1.03,4.4,3.55,2.19,0x817e78);
    S.contact?.box(...at(p,-w*.22,-.86,-1.03),p.h,4.4,2.19,3.55,'gallery-annex');
    S.box(p,-w*.22,2.68,-1.04,4.64,.134,2.45,ice?snow:iron);
    band(S,p,-w*.22,.78,-2.14,2.51,1.19,ink)
   }
  }
  if(shed){
   if(face)for(const k of [-1,1]){
    S.box(p,k*1.486,.079,-.057,2.934,2.83,.072,k===1?0x5f5e52:0x616659);
    S.box(p,k*1.486,.13,-.104,.059,2.811,.033,0x454239)
   }
   continue
  }
  if(id===287000360&&face){
   // Gorkogo 133/2, sage boardwork with a low timber stoop.
   const x=w*.16;
   for(let j=0;j<3;j++){
    const length=.72-j*.21;
    S.box(p,x,-.36,-length*.5,2.91,.51+j*.128,length,ice?snow:0x896348);
    S.contact?.stepTop(S)
   }
   band(S,p,x,.41,-.162,1.24,2.23,0x564738);
   band(S,p,x,.67,-.179,1.05,1.891,0x78614e);
   S.box(p,x,2.672,-.394,2.94,.144,.86,ice?snow:tin);
   for(const a of [-1,1]){
    S.box(p,x+1.314*a,.2,-.63,.136,2.48,.126,oak);
    S.rod(at(p,x+1.31*a,.484,-.63),at(p,x+1.31*a,1.29,-.144),.052,oak,4);
    S.rod(at(p,x+1.31*a,1.29,-.63),at(p,x+1.31*a,.484,-.144),.052,oak,4)
   }
  }
  if(i===front&&numbers[id]&&w>4.5)plate(S,p,-w/2+.661,Math.min(2.478,H-.449),numbers[id]);
  const count=Math.max(1,Math.round((w-.66)/(clinic?2.56:flats?3.23:2.79)));
  const entry=clinic&&i===front?1:face&&flats?2:face&&[287000358,287000359,311546280].includes(id)?count-2:-1;
  for(let j=0;j<count;j++){
   const x=(w-.573)*((j+.5)/count-.5);
   for(let f=0;f<levels;f++){
    if(id===287000360&&face&&Math.abs(x-w*.16)<1.9)continue;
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
    sash(S,p,x,(clinic?.863:.832)+3.04*f,width,clinic?1.836:flats?1.539:1.298,trim,detail&&(!flats||f<3),k,back,street);
    if((id===287000355||id===287000359||id===287000362)&&face&&f===0){
     const peak=id===287000359?0x8ac4d2:0xecdfc6;
     for(const s of [-1,1]){
      band(S,p,x+s*.643,.673,-.169,.087,1.682,peak);
      S.tri(at(p,x+.65*s,.521,-.176),at(p,x+.556*s,.698,-.176),at(p,x+.739*s,.698,-.176),peak,undefined,[-p.fx,0,-p.fz]);
      band(S,p,x+.657*s,2.344,-.202,.144,.101,peak)
     }
     band(S,p,x,.637,-.177,1.337,.068,peak)
    }
    if(id===287000358&&face){
     for(const a of [-1,1]){
      band(S,p,x+.81*a,.825,-.169,.303,1.45,0x6f402c);
      band(S,p,x+.81*a,.95,-.186,.226,1.18,0x98603f);
      band(S,p,x+.81*a,1.51,-.196,.251,.052,0x5c3626)
     }
    }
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
     // Direct 2026 Gorkogo 12: the visible central road-facing
     // windows have shallow peaked pale carved crowns, not plain straight
     // lintels. Only existing clear bays on mapped edge 4; retain the
     // original surround, glass and contacts (illustrative crest profile).
     if(i===4&&j>=10&&j<=13){
      const crest=(u,y,v=.198)=>at(p,x+u,y,-v),n=[-p.fx,0,-p.fz];
      S.tri(crest(-.62,3.024),crest(.62,3.024),crest(0,3.184),trim,undefined,n);
      for(const s of [-1,1])S.quad(crest(s*.62,3.024,.206),crest(0,3.184,.206),crest(0,3.206,.206),crest(s*.62,3.046,.206),0xf0eee5,undefined,n)
     }
    }
    if(flats&&face&&f===1&&[0,count-2].includes(j)){
     S.box(p,x,.257+f*3.04,-.446,2.618,.15,1.119,slate);
     const y=.395+f*3.04;
     for(const a of [y,y+.79])S.box(p,x,a,-.946,2.611,.072,.113,0x5d3925);
     for(let i=-6;i<=6;i++)band(S,p,x+i*.196,y,-.985,.081,.838,0x794329);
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
  if(id===311546280)q.gorkogo135=true;
  if(id===287000360)q.gorkogo133=true;
  const spans=poly.map(([x,z])=>[(x-q.x)*q.rx+(z-q.z)*q.rz,(x-q.x)*q.fx+(z-q.z)*q.fz]);
  if(id===311546280)q.gorkogo135Roof=true;
  if(id===302910881){
   // The recessed corner shifts the vertex average off the roof axis.
   const centre=i=>.5*(Math.min(...spans.map(a=>a[i]))+Math.max(...spans.map(a=>a[i])));
   const x=centre(0),z=centre(1);
   q.x+=q.rx*x+q.fx*z;q.z+=q.rz*x+q.fz*z;
   for(const a of spans){a[0]-=x;a[1]-=z}
  }
  const size=i=>2*Math.max(...spans.map(a=>Math.abs(a[i]))),w=size(0),d=size(1);
  const lift=flats?.895:Math.min(2.51,d*(shed?.166:.237));
  if(id===287000359)q.gorkogo1312=true;
  if(id===287000361)q.gorkogo137=true;
  // Only mapped 287000355: its dark reverse lining was coplanar with
  // the existing opaque metal atlas. Apply the same 12mm inner tuck
  // as 135/1; original outer roof geometry and winter snow stay exact.
  if(id===287000355)q.gorkogo123Roof=true;
  roof(b,q,w,d,H,lift,tin,ice,id===311546280?0x554539:wall,!shed,ownsContact?id:0,street);
  if(id===311546280){
   // Direct 2026 L011/L012: the existing 135/1–135/2 shell has one
   // glazed timber dormer on the road-facing roof. The source gives
   // its qualitative shape, not surveyed dimensions. This visual-only
   // cap sits entirely within the existing roof footprint and ridge;
   // all original physical/roof/terrain registrations remain unchanged.
   const W=w*.5+.339,D=d*.5+.338,u=1.62,half=.86,F=-D*.784;
   const main=z=>H+lift*(1-Math.abs(z)/D);
   const base=main(F),eave=base+.74,peak=H+lift*.89;
   // Each rear corner is the exact intersection with the existing
   // roof plane. No floating rear panel and no duplicate planar skin.
   const E=D*((eave-H)/lift-1),R=D*((peak-H)/lift-1);
   const P=(x,y,z=F)=>at(q,u+x,y,z);
   const n=[-q.fx,0,-q.fz],timber=0x493d34,frame=0x383532;
   const front=(a,c,b,t,z,col)=>S.quad(P(a,b,z),P(c,b,z),P(c,t,z),P(a,t,z),col,undefined,n);
   front(-half,half,base,eave,F,timber);
   S.tri(P(-half,eave),P(half,eave),P(0,peak),0x55483d,undefined,n);
   S.tri(P(-half,base),P(-half,eave),P(-half,eave,E),0x584a40,undefined,[-q.rx,0,-q.rz]);
   S.tri(P(half,base),P(half,eave,E),P(half,eave),0x493c34,undefined,[q.rx,0,q.rz]);
   front(-.688,.688,base+.075,eave-.066,F-.014,frame);
   // Original dark glass atlas, two tall panes with two small transoms.
   // The reveal is purely exterior; no new window/roof collision.
   for(const [a,c] of [[-.612,-.036],[.036,.612]])for(const [b,t] of [[base+.125,base+.485],[base+.532,eave-.115]])
    skin(S,6,P(a,b,F-.028),P(c,b,F-.028),P(c,t,F-.028),P(a,t,F-.028),0x52636c,.86);
   front(-.028,.028,base+.075,eave-.066,F-.034,frame);
   front(-.648,.648,base+.485,base+.532,F-.036,frame);
   // Dark vertical timber seams in the existing triangular front.
   for(const x of [-.54,-.27,0,.27,.54]){
    const top=peak-(peak-eave)*Math.abs(x)/half-.036;
    if(top>eave+.027)front(x-.012,x+.012,eave+.014,top,F-.014,0x3f352e)
   }
   for(const s of [-1,1]){
    const A=P(s*half,eave,F-.085),B=P(0,peak,F-.085),C=P(0,peak,R),D=P(s*half,eave,E);
    const v=s<0?[A,B,C,D]:[A,D,C,B];
    if(ice)S.quad(...v,snow);
    else skin(S,5,...v,0x777971,.94);
    // Original overhanging gray fascia, no additional contact or draw.
    const low=p=>[p[0],p[1]-.064,p[2]];
    if(s<0)S.quad(A,low(A),low(B),B,0x4e4c47,undefined,n);
    else S.quad(B,low(B),low(A),A,0x4e4c47,undefined,n)
   }
  }
  if(id===287000358){
   // Actual 2026 Gorkogo 129/3: the downstream end of this existing mapped
   // timber row has a street-facing cross-gable and projecting wood balcony.
   // The neighbouring 129/2 stair, mapped shell, road, contacts and main roof
   // remain unchanged. Pitch, rail subdivision and tint are illustrative.
   const W=w*.5+.339,D=d*.5+.338,u=W*.48,half=W*.39,g=Math.min(lift*.91,2.1);
   const f=-D,face=-D+.33,back=-D+D*g/lift,bh=half*.58;
   const P=(x,y,z)=>at(q,u+x,y,z),frontN=[-q.fx,0,-q.fz],roofTint=ice?snow:tin;
   const A=P(-half,H,f),B=P(half,H,f),C=P(0,H+g,f),K=P(0,H+g,back);
   const n=Math.hypot(g,half),roofN=s=>[s*g*q.rx/n,half/n,s*g*q.rz/n];
   S.tri(A,C,K,roofTint,undefined,roofN(-1));S.tri(C,B,K,roofTint,undefined,roofN(1));
   // Narrow overhanging bargeboards and a continuous original gable skin below.
   for(const a of [-1,1]){
    const E=P(a*half,H,f-.009),R=P(0,H+g,f-.009);
    const Q=P(0,H+g-.075,f-.009),L=P(a*half,H-.075,f-.009);
    if(a<0)S.quad(L,Q,R,E,0x55453b,undefined,frontN);
    else S.quad(E,R,Q,L,0x55453b,undefined,frontN);
   }
   S.tri(P(-half,H+.003,face),P(half,H+.003,face),P(0,H+g+.003,face),0x986e58,undefined,frontN);
   const panel=(a,b,c,e,z,col)=>S.quad(P(a,c,z),P(b,c,z),P(b,e,z),P(a,e,z),col,undefined,frontN);
   for(let j=1;j<=8;j++){
    const y=H+j*g/9,a=half*(1-(y-H+.029)/g)-.035;
    if(a>.04)panel(-a,a,y,y+.021,face-.008,0x76513f)
   }
   panel(-.88,.88,H+.11,H+1.19,face-.016,0x604235);
   panel(-.72,.72,H+.195,H+1.105,face-.031,0xd3c9b9);
   for(const a of [-1,1])panel(a<0?-.64:.041,a<0?-.041:.64,H+.27,H+1.03,face-.041,0x515e61);
   // The balcony is an inaccessible upper-level exterior only. Packed
   // original triangles/quads, never new collision boxes or scene meshes.
   const box=(x,y,z,w,dy,l,col)=>{
    const bot=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>P(x+w*a*.5,y,z+l*b*.5)),
     top=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>P(x+w*a*.5,y+dy,z+l*b*.5));
    S.quad(top[0],top[3],top[2],top[1],col);
    for(let i=0;i<4;i++){const j=(i+1)%4;S.quad(bot[j],bot[i],top[i],top[j],col,undefined,undefined,.8)}
    S.quad(bot[0],bot[1],bot[2],bot[3],col)
   };
   const outer=f-.86,inner=face+.075,deckY=H-.23,topY=H-.075,railY=topY+.79,rail=0x493a31;
   box(0,deckY,(outer+inner)*.5,bh*2,topY-deckY,inner-outer,0x554234);
   for(const a of [-1,1]){
    // Small triangular support cheeks meet the existing road-facing wall.
    const x=a*bh*.71;
    const sa=P(x,deckY,outer+.11),sb=P(x,deckY,inner),sc=P(x,deckY-.47,inner);
    if(a<0)S.tri(sa,sb,sc,rail,undefined,[-q.rx,0,-q.rz]);
    else S.tri(sc,sb,sa,rail,undefined,[q.rx,0,q.rz]);
    for(const z of [outer+.055,face-.025])box(a*(bh-.047),topY,z,.086,railY-topY+.049,.086,rail);
    box(a*(bh-.034),railY,(outer+face)*.5,.075,.069,face-outer+.065,rail);
    for(let j=1;j<=4;j++){
     const z=outer+(face-outer)*j/5,x=a*(bh-.035);
     const a0=P(x,topY,z-.025),b0=P(x,topY,z+.025),c0=P(x,railY+.015,z+.025),d0=P(x,railY+.015,z-.025);
     if(a>0)S.quad(a0,b0,c0,d0,rail,undefined,[q.rx,0,q.rz]);
     else S.quad(d0,c0,b0,a0,rail,undefined,[-q.rx,0,-q.rz]);
    }
   }
   box(0,railY,outer+.046,bh*2,.078,.084,rail);
   box(0,topY+.067,outer+.046,bh*2,.059,.069,rail);
   for(let j=1;j<17;j++){
    const x=bh*2*(j/17-.5);
    panel(x-.025,x+.025,topY,railY+.018,outer+.012,rail)
   }
  }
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
 const strip=(a,c,x,z,width,color,mouthDrop=0)=>{
  const p=point(a,x),q=point(c,z),L=Math.hypot(p.x-q.x,p.z-q.z);
  const y=Math.atan2(q.x-p.x,p.z-q.z),n=Math.ceil(L/1.35);
  const pair=j=>{
   const ax=p.x+(q.x-p.x)*j/n,az=p.z+(q.z-p.z)*j/n;
   return [-1,1].map(i=>{
    const x=ax+i*.5*width*Math.cos(y),z=az+i*.5*width*Math.sin(y);
    const level=world.ground(x,z)+.066+.075*(1-j/n);
    return [x,j===0&&mouthDrop?level-mouthDrop:level,z]
   })
  };
  let v=pair(0);
  for(let j=1;j<=n;j++){
   const u=pair(j);b.gravel.quad(v[0],v[1],u[1],u[0],ice?0xd6dce2:color,[0,j*.42,.87,(j+1)*.42],[0,1,0]);v=u
  }
 };
 strip(122.6,122.6,-3.591,-11.53,2.26,0x9c9788);
 // At this one open driveway, the generic +.141 m mouth sat nearly 10 cm
 // above the same gravel carriageway rim (+.155-.116). Tie its existing
 // first section down to that source shoulder, not the road or wider yard.
 strip(236,236,-3.591,-5.08,2.12,0xafa48a,.102);
 // Keep the existing gravel apron inside the 4.30 m opening. Centre
 // it on the two set-back gate leaves in port-overlook, not the right post.
 // Existing mapped 2906663805 open entrance: tie the old raised gravel
 // strip's first row to the through-road shoulder. Preserve its plan,
 // the two set-back gate leaves, access and the rest of the yard.
 strip(425.1,425.22,3.591,6.87,2.8,0x968c7e,.096);
 // At the existing source-backed blue-gate approach, tie the generic
 // raised gravel mouth into the native through-lane shoulder. Keep the
 // separately clipped mapped gate driveway, all gate contacts and yard grade.
 strip(334.72,334.72,3.591,7.13,4.79,0x9b9584,.102);
 for(const [a,c,d,paint,h,solid] of [
  [88,108,-6.79,0x32734f,1.52,true],[129,154,-7.31,0x826149,1.16,false],
  [195,211,-6.27,0x774438,1.54,true],
  [271,278.4,-5.51,0x6a4330,1.42,true],
  [305.6,319,-5.61,0x792738,1.87,true],[335.8,348,-5.76,0x456447,1.33,true],
  [382,399,-6.15,0x536b42,1.49,false],
  [268,288.56,6.273,0x335c9a,1.65,true]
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
    const facet=(k,y,f=0)=>at(q,w*(k-.5),y+(k-.5)*(u.y-t.y),d<0?-f:f);
    if(a===305.6)S.box(q,0,-.17,0,w,.45,.136,0x99938c);
    sheetMetal(S,facet,paint,h,j,false,(a===195&&j===3)||(a===305.6&&j===2)||(a===88&&j===5)||(a===335.8&&j===2));
   }else{
    for(const Y of [.237,h-.291])S.box(q,0,Y,0,w,.086,.067,oak);
    // L004 direct 2026: only the two clearly visible inland timber panels
    // have rounded plank tops. Keep their original height/spacing/contact.
    planks(S,(x,y,f)=>at(q,x,y+x*(u.y-t.y)/w,-f),w,h,paint,rand,a===129&&j>=3&&j<=4)
   }
   S.box(q,0,h-.054,0,w,.067,.147,ice?snow:iron)
  }
 }
 // OSM 287000392, 287000385. Short runs outside the existing gates,
 // driveways and transformer poles. Posts follow the grade, not a chord
 // spanning the entire climb. Leave the opening to 879815084 unblocked.
 const runs=[
  [[87.8,8.7],[113,9.64]],
  [[128,6.43],[135.1,4.6],[140.1,6],[142.9,6.7]],
  [[142.9,6.7],[153,5.21],[172,5.13],[197.7,5.6],[206,4.49],[246,4.56],[260.1,4.8]],
  [[260.1,4.8],[268,6.273]],[[288.56,6.273],[294,5.35]],
  [[305.6,5.38],[312,5.51]],
  [[342.8,4.8],[373.2,4.56]],
  [[373.2,4.56],[382.5,4.49],[398,5.06],[410,5.62]]
 ];
 const fence=(run,sample=point,joinsGate=false,clinic=false)=>{
  const start=run[0][0],cross=start===87.8,wood=start===128,green=start===373.2||clinic;
  const height=cross?1.1:wood?1.23:clinic?1.49:1.75;
  let a=sample(...run[0]);
  if(!clinic)S.box(a,0,-.28,0,.126,height+.36,.126,oak);
  for(let j=1;j<run.length;j++){
   const [m,d]=run[j-1],[u,v]=run[j],n=Math.ceil(Math.hypot(m-u,d-v)/2.53);
   for(let k=1;k<=n;k++){
    const t=sample(m+(u-m)*k/n,d+(v-d)*k/n);
    if(!joinsGate||j<run.length-1||k<n)S.box(t,0,-.28,0,.126,height+.36,.126,oak);
    S.contact?.edge(at(a),at(t),.062,height,clinic?'clinic-287000385':'village-fence');
    const angle=Math.atan2(t.z-a.z,t.x-a.x);
    const p=(u,y,v=.01)=>{
     const x=a.x+(t.x-a.x)*u,h=a.y+(t.y-a.y)*u,z=a.z+(t.z-a.z)*u;
     return [x-v*Math.sin(angle),h+y,z+v*Math.cos(angle)]
    };
    const rect=(l,r,b,h,col,v)=>S.quad(p(l,b,v),p(r,b,v),p(r,h,v),p(l,h,v),col);
    if(cross){
     S.box(a,0,-.19,0,.35,1.49,.34,0x8b8177);
     S.box(a,0,1.27,0,.41,.09,.41,ice?snow:0xb1a699);
     pier(S,(x,h,f)=>at(a,-f,h,x),0,1.265,.35);
     skin(S,7,p(0,-.28),p(1,-.28),p(1,.32),p(0,.32),0x918679,.82);
     for(const y of [.35,1.08])rect(0,1,y,y+.075,white);
     for(const side of [-1,1]){
      const x=side<0?.08:.92;
      S.quad(p(x,.39),p(1-x,1.02),p(1-x,1.11),p(x,.48),white)
     }
    }else if(wood){
     for(const y of [.21,.92])rect(0,1,y,y+.088,oak);
     for(let i=0;i<13;i++)rect(i/13,(i+.83)/13,-.12,height,i%2?0x745240:0x855f46)
    }else{
     // Panorama 2026: Gorkogo 12 has a short galvanised end to its
     // otherwise dark horizontal fence. The shapes below are original,
     // generic paint, not a crop or reproduction of the actual tags.
     const galvanized=clinic&&a.x>22892.1&&a.x<22907&&a.z>34334;
     const paint=green?(galvanized?0xbbbbb3:0x376452):[0x3365a8,0x3e70af,0x426fac,0x3965a1][(Math.floor(m)+Math.floor(k/4))%4];
     const gate=!green&&((m===153&&k===4)||(m===206&&(k===7||k===8))||(m===342.8&&k===3));
     const top=height+.041*Math.sin((k+m)*.79);
     sheetMetal(S,(u,y,v)=>p(u,y,-v),paint,top,k,green,gate);
     if(galvanized){
      const U=x=>(x-a.x)/(t.x-a.x);
      for(const [x0,y0,rx,ry,c0,c1] of [[22895.64,.72,.69,.52,0x514842,0xa34b38],[22903.49,.73,.86,.46,0x333333,0xa94932]]){
       for(const [r,s,c,depth] of [[1,.58,c0,-.030],[.78,.40,c1,-.037]]){
        for(let i=0;i<32;i++){
         const f=(j,k)=>[x0+Math.cos(j*Math.PI/16)*rx*k,y0+Math.sin(j*Math.PI/16)*ry*k];
         const points=[f(i,r),f(i+1,r),f(i+1,s),f(i,s)];
         if(points.every(([x,y])=>U(x)>=.008&&U(x)<=.992&&y<top-.07&&y>.03))
          S.quad(...points.map(([x,y])=>p(U(x),y,depth)),c);
        }
       }
      }
      if(a.x>22896&&a.x<22902)
       S.quad(p(.09,.24,-.042),p(.18,.18,-.042),p(.85,1.26,-.042),p(.79,1.33,-.042),0x45413c);
     }
     S.rod(at(a,0,top),at(t,0,top),.023,ice?snow:iron,4)
    }
    a=t
   }
  }
 };
 for(const run of runs)fence(run);
 // Gorkogo 12, OSM 287000385. The mapped gate is too close to the
 // widened shoulder, so follow the existing game posts on either side.
 // Keep the road clear and stop at 2906663200 before the steep shore.
 // The green horizontal profile continues the last observed panel.
 const tie=point(410,5.62),pole=point(413,5.94),groundFrame=(x,z)=>axis(x,world.ground(x,z),z);
 fence([[tie.x,tie.z],[pole.x,pole.z],[22869.22,34332.296]],groundFrame,true,true);
 fence([[22873.188,34333.955],[22906.12,34341.5]],groundFrame,false,true);
 // The old standalone timber support at the lakeward fence end,
 // visible at 104.882986/51.841404 in the 2026 panorama. Keep the
 // mapped fence/gate geometry and avoid the adjacent clearing.
 const endPole=groundFrame(22906.12,34341.5);
 M.rod(at(endPole,0,-.19),at(endPole,0,6.51),.105,0x706453,7,.071);
 for(const h of [.31,.63,1.16])M.rod(at(endPole,0,h),at(endPole,0,h+.032),.112,0x4f4e47,6);
 // OSM 287000385 turns inland at 8184398465 beside the convex mirror.
 // Join the existing left post of 8184398480 in port-overlook.js,
 // leaving the mapped private driveway and the road shoulder open.
 const [gateX,,gateZ]=at(axis(22796.44,0,34279.39,-.39),-2.35);
 fence([[22766.64,34248.72],[22790.87,34271.65],[22792.38,34279.2],[gateX,gateZ]],
  (x,z)=>axis(x,world.ground(x,z),z),true);
 // Street details from the 2026 sequence. Stations identify sight lines,
 // not cadastral corners. Preserve the mapped shell and gate positions.
 const front=(m,d)=>{
  const p=point(m,d);return axis(p.x,p.y,p.z,p.h+(d<0?-1:1)*Math.PI/2)
 };
 function cottage(m,d,w,l,h,wall,trim,tin,no){
  const q=front(m,d),corners=[-1,1].flatMap(a=>[-1,1].map(s=>at(q,a*w/2,0,s*l/2)));
  const heights=corners.map(([x,,z])=>world.ground(x,z));
  q.y=Math.max(...heights)-.04;
  const plinth=q.y-Math.min(...heights)+.46;
  S.box(q,0,-plinth,0,w,h+plinth,l,wall);
  S.contact?.box(...at(q,0,-plinth),q.h,w,l,h+plinth,'gorkogo-house-'+m);
  S.box(q,0,-plinth,0,w+.12,plinth+.32,l+.14,0x726963);
  const p=axis(...at(q,0,0,-l/2),q.h);
  const source139=m===347,finish=source139?3:m===159?1:0;
  boards(S,p,finish,w,.309,h-.027,-.023,wall);
  boards(S,p,7,w,-1.81,.303,-.081,0x988b7e,1.36);
  for(const a of [-1,1]){
   const side=axis(...at(q,a*w/2),q.h-a*Math.PI/2);
   boards(S,side,finish,l,.309,h-.027,-.022,wall);
   boards(S,side,7,l,-1.81,.303,-.081,0x8c8276);
   eave(S,side,l,h,source139?0x4c513f:trim,a<0&&m<230,m);
   const v=(x,y)=>at(p,x,y,-.089);
   const c=a*w*.5;
   if(!source139)S.quad(v(c,h-.081),v(0,h+w*.254-.081),v(0,h+w*.254+.066),v(c,h+.066),trim);
   band(S,p,a*(w*.5-.088),.313,-.078,.16,h-.307,source139?0x42673c:trim)
  }

  for(const a of [-1,0,1]){
   const x=a*w*.309;
   sash(S,p,x,.86,1.02,1.27,source139?0x55493e:trim,m<220,m+a);
   if(source139){
    // 2026 direct views show closed brown horizontal shutters on the existing
    // road-facing window row. Retain the original opening, frame and contacts.
    band(S,p,x,.954,-.177,.973,1.157,0x685a4b);
    for(let j=1;j<16;j++)band(S,p,x,.954+j*1.157/16,-.181,.973,.012,0x52483d);
    band(S,p,x,2.104,-.185,1.12,.071,0x463d33)
   }
  }
  if(m===100||m===159||m===347){
   const side=axis(...at(q,-w/2),q.h+Math.PI/2);
   for(const a of [-1,1])sash(S,side,a*l*.21,.86,1.03,1.31,trim,true,m+a);

  }
  if(no)plate(S,p,w*.5-.5,2.51,no);
  if(source139){
   // Existing Gorkogo 139 cottage: source shows a hipped corrugated red cap,
   // not the old road-facing gable. Preserve exact existing eave extents,
   // maximum ridge height, lower shell, grade and contact footprint. A short
   // illustrative ridge along the old axis stays within its prior envelope.
   const W=w*.5+.338,eaveD=l*.5+.339,D=eaveD-.0015,r=Math.min(D*.26,1.05),rise=w*.254,c=ice?snow:tin;
   const P=(u,y,v)=>at(q,u,y,v),mix=(a,b,t)=>a.map((x,j)=>x+(b[j]-x)*t);
   const up=(a,b,c)=>((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]))>=0;
   const tile=(a,k,t,e)=>{
    const face=up(a,k,t)?[a,k,t,e]:[k,a,e,t];
    if(ice)S.quad(...face,c);else skin(S,5,...face,c,.94)
   };
   const tri=(a,b,d,c)=>up(a,b,d)?S.tri(a,b,d,c):S.tri(b,a,d,c);
   const under=p=>[p[0],p[1]-.018,p[2]],tone=0x514a3d;
   for(const s of [-1,1]){
    const A=P(s*W,h,-D),B=P(s*W,h,D),C=P(0,h+rise,r),E=P(0,h+rise,-r),n=Math.ceil(2*D/1.94);
    // Continuous corrugated trapezoid hip: identical shared edge vertices.
    for(let j=0;j<n;j++){
     const a=mix(A,B,j/n),b=mix(A,B,(j+1)/n),e=mix(E,C,j/n),f=mix(E,C,(j+1)/n);
     // Match the triangular hips' shared .88 row exactly, avoiding a
     // Float32 T-junction between atlas strips and their hip edges.
     const u=mix(a,e,.88),v=mix(b,f,.88);tile(a,b,v,u);tile(u,v,f,e)
    }
    S.quad(under(A),under(B),under(C),under(E),tone);
    const U=P(-W,h,s*D),V=P(W,h,s*D),R=P(0,h+rise,s*r),k=Math.ceil(2*W/1.94),t=.88;
    // Triangular hip with an original atlas strip and small nondegenerate
    // cap triangles; shared edges are exact and beneath the ridge flashing.
    for(let j=0;j<k;j++){
     const a=mix(U,V,j/k),b=mix(U,V,(j+1)/k),e=mix(a,R,t),f=mix(b,R,t);
     tile(a,b,f,e);tri(e,f,R,c)
    }
    tri(under(U),under(V),under(R),tone);
    S.box(q,s*W,h-.104,0,.101,.148,2*eaveD,tin);
    S.box(q,0,h-.104,s*(D-.0505),2*W,.148,.101,tin)
   }
   S.box(q,0,h+rise-.05,0,.14,.153,2*r+.06,tin)
  }else{
   const roofFrame=axis(q.x,q.y,q.z,q.h+Math.PI/2);
   // Existing #127 green roof, direct 2026 L002. The original metal
   // atlas and reverse lining were coplanar; tuck only the latter
   // using the proven 12mm summer separation, no hue/pitch changes.
   if(m===100)roofFrame.gorkogo127Roof=true;
   roof(b,roofFrame,l,w,h,w*.254,tin,ice,wall,true);
  }
  if(m===159){
   // Actual 2026 L007 view shows a dark external stair and metal balcony rail.
   // Preserve the timber platform, wall/window/door, existing treads and all contacts.
   const deck=0x6a4839,ironwork=0x3e4143;
   S.box(p,0,2.884,-.71,w,.136,1.46,deck);
   S.box(p,-1.92,3.015,-.09,.92,1.96,.21,deck);
   S.box(p,1.55,3.39,-.07,1.41,1.17,.16,white);
   band(S,p,1.55,3.49,-.167,1.19,.96,ink);
   for(const y of [3.15,3.84])S.box(p,1.1,y,-1.41,w-2.2,.073,.078,ironwork);
   for(let j=0;j<=15;j++)band(S,p,-1.55+j*.33,3,-1.42,.065,.87,ironwork);
   for(let i=0;i<16;i++){
    S.box(p,2.48-i*.293,.063+i*.188,-2.05,.32,.147,1.03,ironwork);
    S.contact?.stepTop(S);
    if(i%3===0)S.box(p,2.48-i*.293,.18+i*.188,-2.56,.077,.904,.079,ironwork)
   }
   for(const z of [-1.57,-2.56]){
    S.rod(at(p,2.62,.08,z),at(p,-2.11,3.04,z),.088,ironwork,4);
    S.rod(at(p,2.62,1.04,z),at(p,-2.11,4,z),.043,ironwork,4)
   }
  }
 }
 cottage(100,-11.39,7.21,6.51,3.09,0x326999,white,0x337350,127);
 cottage(159,-13.7,7.34,6.86,5.32,0xc68a7f,0xe9ddd2,slate);
 for(const [m,d] of [[247,-24],[256,-29],[266,-25]])cottage(m,d,5.82,5.56,3.25,0x5d8296,white,0xab4439);
 cottage(347,-11.87,7.6,7.21,3.37,0x397744,0xe3e4d7,0x9c3d35,139);
 cottage(333,19,6.84,7.88,3.17,0x558caa,white,slate);
 // Green canopy at the fish stall, a small bench and counter at 131.
 for(const [m,d,w] of [[116,-7.42,9.23],[215,-6.14,3.65],[288,-4.88,3.13]]){
  const q=front(m,d),depth=m===288?.55:1.04;
  S.box(q,0,-.58,0,w,1.42,depth,0x835b40);
  S.contact?.box(...at(q,0,-.58),q.h,w,depth,1.44,'stall-'+m);
  S.box(q,0,.84,0,w+.16,.094,depth+.19,ice?snow:0xb69970);
  for(let i=0;i<=4;i++)band(S,q,0,.135+i*.14,-depth*.51,w,.024,0x493122);
  for(const a of [-1,1]){
   const x=a*(w*.5-.1);
   S.box(q,x,-.41,0,.158,2.96,.148,m===288?iron:oak);
   for(const k of [-1,1])S.rod(at(q,x,1.93,0),at(q,x,2.495,k*depth*.84),.045,iron,4)
  }
  S.box(q,0,2.45,0,w+.46,.162,depth*2.35,ice?snow:m===116?0x347855:slate);
  if(m===116){
   for(let i=0;i<32;i++)band(S,q,(i-15.5)*(w+.45)/32,2.23,-1.24,(w+.45)/32,.345,i%2?white:0xb63b32);
   for(let j=0;j<7;j++)S.box(q,(j-3)*1.12,.935,0,1.02,.133,.694,0xaf492f)
  }
 }
 const bench=front(211.8,-5.51);
 S.box(bench,0,.39,0,1.78,.082,.39,oak);
 S.contact?.box(...at(bench),bench.h,1.78,.39,.47,'gorkogo-bench');
 for(const d of [-.67,.67])S.box(bench,d,-.29,0,.108,.69,.32,iron);
 // Black ironwork with pink piers and a pair of white garden arches.
 for(const [a,end,d] of [[156.2,170.7,-6.27],[173,193,-4.87],[279.1,283.6,-4.73]]){
  const n=Math.ceil((end-a)/2.69);
  for(let j=0;j<n;j++){
   const t=point(a+j*(end-a)/n,d),u=point(a+(j+1)*(end-a)/n,d);
   const p=(s,h)=>[t.x+(u.x-t.x)*s,t.y+(u.y-t.y)*s+h,t.z+(u.z-t.z)*s];
   S.contact?.edge(at(t),at(u),.067,1.39,'gorkogo-iron');
   if(a<160)S.box(t,0,-.25,0,.26,1.845,.27,0xc88e86);
   else S.box(t,0,-.28,0,.081,1.85,.075,ink);
   for(const h of [.18,1.16])S.quad(p(0,h),p(1,h),p(1,h+.064),p(0,h+.064),ink);
   for(let i=0;i<13;i++){
    const x=i/13,h=1.27+.128*Math.sin(x*Math.PI);
    S.quad(p(x,.18),p(x+.014,.18),p(x+.014,h),p(x,h),ink)
   }
  }
 }
 for(const m of [166,168]){
  const p=front(m,-8.71);
  const arc=i=>at(p,1.23*Math.cos(i*Math.PI/12),-.09+2.42*Math.sin(i*Math.PI/12));
  for(let j=0;j<12;j++)M.rod(arc(j),arc(j+1),.027,white,4)
 }
 // Turquoise double gate with a pair of nested diamonds.
 const gate=front(246,-5.48);
 S.contact?.box(...at(gate,0,-.18),gate.h,7.61,.17,1.92,'gorkogo-133');
 S.box(gate,0,-.18,0,7.61,1.91,.121,0x249c9c);
 // 2026 panorama L010: small green gabled canopy, not a flat slab.
 // Keep the existing plan, eave and maximum height; the source does
 // not measure the pitch. The gate's original contacts are unchanged.
 {
  const c=ice?snow:0x427949,pt=(d,s,h)=>at(gate,d,h,s);
  const a=pt(-2.64,.48,1.94),v=pt(2.64,.48,1.94),k=pt(-2.64,-.48,1.94),u=pt(2.64,-.48,1.94);
  const l=pt(-2.64,0,2.097),r=pt(2.64,0,2.097);
  S.contact?.column(gate,0,1.94,0,5.28,.157,.96);
  S.quad(a,l,r,v,c);S.quad(l,k,u,r,c);
  S.tri(a,k,l,c,undefined,[-gate.rx,0,-gate.rz]);
  S.tri(v,r,u,c,undefined,[gate.rx,0,gate.rz]);
  S.quad(a,v,u,k,c)
 }
 for(const d of [-2.46,0,2.46])S.box(gate,d,-.34,0,.112,2.31,.154,0x28645b);
 for(const x of [-1.21,1.21])for(const [r,t,col] of [[.72,-.083,0xf2cc72],[.515,-.092,0xc56869]]){
  const v=(a,h)=>at(gate,x+a,.929+h,t);
  S.quad(v(0,r),v(r,0),v(0,-r),v(-r,0),col)
 }
 // Wire above the low base and the arched end of the last greenhouse.
 for(let i=0;i<8;i++){
  const p=point(353+i*2.49,-5.36),u=point(353+(i+1)*2.49,-5.36);
  S.contact?.edge(at(p),at(u),.067,1.11,'gorkogo-wire');
  S.box(p,0,-.31,0,.081,1.528,.075,iron);
  for(const h of [.18,.51,.846,1.14])M.rod(at(p,0,h),at(u,0,h),.014,iron,3);
  S.quad(at(p,0,-.25),at(u,0,-.25),at(u,0,.22),at(p,0,.22),0x837c6f)
 }
 const greenhouse=front(394,-10.65);
 S.contact?.box(...at(greenhouse,0,-.24),greenhouse.h,6.71,3.21,2.35,'gorkogo-greenhouse');
 for(let i=0;i<10;i++){
  const v=(x,j)=>at(greenhouse,x,-.19+2.51*Math.sin(j*Math.PI/10),1.6*Math.cos(j*Math.PI/10));
  S.quad(v(-3.35,i),v(3.35,i),v(3.35,i+1),v(-3.35,i+1),i%2?0xa9b8ad:0xc2cec3);
  for(let k=-3;k<=3;k++)S.rod(v(k,i),v(k,i+1),.019,iron,3);
  for(const x of [-3.35,3.35])S.tri(at(greenhouse,x,-.19),v(x,i),v(x,i+1),0xb3c3b9,undefined,[Math.sign(x)*greenhouse.rx,0,Math.sign(x)*greenhouse.rz])
 }
 // Working side of the stall. The fascia, shelves and trays remain
 // inside the existing counter footprint. No new obstructions at the gate.
 const stall=front(116,-7.42);
 boards(S,stall,3,9.21,-.164,.832,-.559,0x956643,1);
 for(const d of [-2.16,0,2.16]){
  band(S,stall,d,.918,.25,.108,1.52,oak);
  S.rod(at(stall,d,1.89,.31),at(stall,d+.49,2.46,.31),.042,oak,4)
 }
 for(const s of [-1,1]){
  const P=(d,x)=>at(stall,d,2.57+.32*(1-x),x*1.287*s);
  const c=ice?snow:0x326b52;
  for(let i=0;i<5;i++){
   const a=-4.92+i*1.968;
   skin(S,5,P(a,1),P(a+1.968,1),P(a+1.968,0),P(a,0),c)
  }
  S.box(stall,0,2.486,1.28*s,9.85,.108,.089,c)
 }
 // 2026 at 104.879383/51.843421: the existing brown low stall has
 // a red/white striped roof edge on its road-facing side. Keep the
 // green roof, shape, supports and original contacts. Stripe subdivision
 // is an original illustrative pattern, not a counted facade survey.
 const stripeWidth=9.85/20;
 for(let j=0;j<20;j++)band(S,stall,(j-9.5)*stripeWidth,2.488,-1.329,
  stripeWidth,.104,j%2?0xe2ddd1:0xb54b42);
 for(let j=0;j<7;j++){
  const x=(j-3)*1.12;
  S.box(stall,x,1.061,0,.996,.016,.653,0xddd2bb);
  if(!ice)for(let k=0;k<4;k++){
   const d=x+(k-1.5)*.216;
   const v=(u,z)=>at(stall,d+u,1.092,z);
   S.quad(v(-.071,-.084),v(.011,-.244),v(.078,-.025),v(.011,.187),j%3?0x996c49:0x6a6860);
   S.tri(v(.011,.163),v(-.063,.252),v(.08,.252),0x6d5440)
  }
 }
 // Direct 2026 view at 104.879383/51.843421: the striped stall has
 // a dense split-wood backdrop behind a green diagonal lattice. Reuse
 // its existing rear counter plane, supports, roof and all contacts.
 // Original illustrative log ends and lattice, not copied imagery/counts.
 {
  const seed=rng(127116),lo=-4.14,hi=1.18,bottom=1.145,top=2.28;
  const P=(u,y,v=.46)=>at(stall,u,y,v),normal=[-stall.fx,0,-stall.fz];
  const panel=(a,b,c,e,v,col)=>S.quad(P(a,c,v),P(b,c,v),P(b,e,v),P(a,e,v),col,undefined,normal);
  panel(lo,hi,bottom,top,.511,0x44332a);
  const tones=[0x9a714c,0xa98156,0xbe925e,0x886141,0xc39c68,0x75523a,0xac845a];
  for(let row=0;row<6;row++){
   const rh=(top-bottom)/6,y=bottom+row*rh;
   let x=lo;
   while(x<hi-.035){
    const w=Math.min(hi-x,.137+seed()*.119),e=y+.016+seed()*.016,H=Math.min(top-.014,y+rh-.013-seed()*.012),v=.468-.013*seed(),c=tones[Math.floor(seed()*tones.length)];
    if(w>.075){
     const pts=[[x+.009,e+.014],[x+w*.49,e],[x+w-.009,e+.025],[x+w*.84,H],[x+w*.29,H-.01]];
     // Dark bark corners and a small rough split face; the darker seams
     // and asymmetric end shapes vary independently from street RNG.
     const middle=[x+w*(.42+.16*seed()),(e+H)*.5],A=pts.map(([u,h])=>P(u,h,v));
     for(let j=1;j<A.length-1;j++)S.tri(A[0],A[j],A[j+1],c,undefined,normal);
     if(row%2===0&&w>.155){
      const p=P(middle[0],middle[1],v-.006),q=P(x+w*.29,H-.014,v-.006),r=P(x+w*.40,H-.016,v-.006);
      S.tri(p,r,q,0x795b43,undefined,normal);
     }
    }
    x+=w+.009;
   }
  }
  // The actual green cross-battens sit in front of the stacked wood,
  // only on that rear section. Clip each thin strip to the same panel.
  const height=top-bottom,slope=.79,half=.023;
  for(const dir of [-1,1])for(let x=lo-height*slope;x<hi+height*slope;x+=.82){
   const a=x,b=x+dir*height*slope,dx=b-a;
   const t0=Math.max(0,Math.min((lo+half-a)/dx,(hi-half-a)/dx)),t1=Math.min(1,Math.max((lo+half-a)/dx,(hi-half-a)/dx));
   if(t1<=t0+.016)continue;
   const u=a+dx*t0,v=a+dx*t1,y0=bottom+height*t0,y1=bottom+height*t1,Z=dir<0?.399:.405;
   S.quad(P(u-half,y0,Z),P(u+half,y0,Z),P(v+half,y1,Z),P(v-half,y1,Z),0x526653,undefined,normal);
  }
 }
 // Planked front porch and corner posts on the pink house.
 const porch=front(159,-13.7);
 for(const d of [-3.34,3.34]){
  const foot=at(porch,d,0,-4.65);
  const y=world.ground(foot[0],foot[2]);
  const top=at(porch,d,2.99,-4.65);
  top[1]=Math.max(...[-1,1].flatMap(a=>[-1,1].map(s=>{
   const [x,,z]=at(porch,a*3.67,0,s*3.43);return world.ground(x,z)
  })))+2.86;
  S.rod([foot[0],y-.21,foot[2]],top,.085,0x684d40,5)
 }
 // Folded metal over the wicket. Keep the two diamonds and the posts.
 for(let i=0;i<20;i++){
  const x=(i-10)*.374;
  band(S,gate,x,.074,-.068,.022,1.612,0x126b6f)
 }
 for(const s of [-1,1]){
  const d=2.3*s;
  for(const h of [.285,1.432])S.box(gate,d,h,-.108,.225,.064,.043,iron);
  S.rod(at(gate,d,1.53,-.075),at(gate,d,1.975,-.41),.023,iron,4)
 }
 S.box(gate,0,1.868,-.46,5.39,.109,.063,ice?snow:0x385c4d);
 // 131, timber bench. Slatted back and legs at the existing seat.
 for(const d of [-.67,.67])S.rod(at(bench,d,.256,.133),at(bench,d,.882,.216),.029,iron,5);
 for(const y of [.53,.717])S.box(bench,0,y,.181,1.812,.136,.049,0x8c6441);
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
 // Direct 2026 views at 104.879562 and 104.879383: the gray
 // utility enclosure behind the existing timber fence opposite 129.
 // Approximate exterior only, one clear dry footprint; the neighbouring
 // mapped shell, fences, poles, roads and private openings stay unchanged.
 {
  const q=axis(22665.55,0,34133.18,.05),w=2.40,l=1.10,H=1.48;
  const heights=[-1,1].flatMap(a=>[-1,1].map(s=>{const [x,,z]=at(q,a*w/2,0,s*l/2);return world.ground(x,z)}));
  q.y=Math.max(...heights)-.02;const foot=Math.min(...heights)-q.y-.065;
  const G=Object.create(S,{contact:{value:null}}),c=0x747a7a,trim=0x676d6d;
  // One simple native solid matching the visible closed enclosure.
  S.contact?.box(q.x,q.y+foot,q.z,q.h,w,l,H+.14-foot,'gorkogo-utility-cabinet');
  G.box(q,0,foot,0,w,H-foot,l,c);
  G.box(q,0,foot,0,w+.022,.15,l+.023,0x646a67);
  // Raised weatherproof lid, shallow and slightly overhanging. The source
  // does not establish exact dimensions or any interior electrical parts.
  const P=(u,y,v)=>at(q,u,y,v),A=[[-1,1],[1,1],[1,-1],[-1,-1]];
  const e=A.map(([a,b])=>P(a*1.26,H-.012,b*.61)),t=A.map(([a,b])=>P(a*1.13,H+.14,b*.49));
  G.quad(t[0],t[3],t[2],t[1],ice?0xcbd3d9:0x9ca1a0);
  for(let i=0;i<4;i++){const j=(i+1)%4;G.quad(e[j],e[i],t[i],t[j],ice?0xa9b1b5:trim)}
  // Narrow seams and the visible external louver strips; no labels.
  for(const u of [-.38,.38])G.box(q,u,.12,.554,.018,1.29,.013,0x505555);
  for(const u of [.52,.79,1.06])for(let i=0;i<5;i++){
   const vent=(y,z,h,c)=>G.quad(P(u-.102,y,z),P(u-.102,y+h,z),P(u+.102,y+h,z),P(u+.102,y,z),c,undefined,[q.fx,0,q.fz]);
   vent(1.075+i*.047,.559,.014,0x4c5352);
   vent(1.095+i*.047,.563,.013,0x8c9491)
  }
  G.box(q,-.32,.68,.566,.041,.134,.037,trim);
 }
 // Keep poles along one verge so cables never cross a roof or disappear
 // into the slope. Curve the conductors gently between the supports.
 let last=null;
 for(const [m,d] of [[91,5.42],[132,5.14],[173,5.837],[211,5.45],[254,5.671],[291,5.266],[339,5.52],[381,5.448],[413,5.57]]){
  const p=point(m,d);
  fittings(S,p,0,7.138,.666,m!==132&&m!==291);
  M.rod(at(p,0,-.64),at(p,0,7.58),.134,m===132||m===291?0x93918a:0x756452,7,.087);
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
 // Direct2026: the one pale A-shaped concrete roadside support seen
 // from 104.879562 and 104.879383, inside the existing yard fence.
 // Original illustrative exterior only: no wire, crossbar or functional
 // electrical geometry. Keep every existing support, cable and fence.
 {
  const pos=[[22671.25,34137.95],[22670.25,34137.20],[22672.25,34138.70]],
   feet=pos.map(([x,z])=>[x,world.ground(x,z),z]),a=feet[0],
   joint=[a[0],a[1]+4.62,a[2]],top=[a[0],a[1]+7.31,a[2]],
   G=Object.create(S,{contact:{value:null}}),c0=0xa8a6a0,c1=0x9c9b96;
  const lower=p=>[p[0],p[1]-.16,p[2]],mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  G.rod(lower(a),top,.155,c0,4,.098);
  S.contact?.circle(a[0],a[1]-.16,a[2],.155,7.47,'gorkogo-a-support-upright');
  for(const p of feet.slice(1)){
   G.rod(lower(p),joint,.176,c1,4,.117);
   // Local walking-height envelope of the visibly sloped foot,
   // not an additional fence or invisible cross-road obstruction.
   const q=mix(p,joint,.17);
   S.contact?.circle(q[0],p[1]-.16,q[2],.326,2.38,'gorkogo-a-support-foot');
  }
 }
 for(const [m,d,h] of [[92,-8,8],[104,-16,11],[133,-9,7],[139,-16,12],[151,-15,9],[170,-10,7],[199,-9,7],[205,-16,10],[215,-10,9],[241,-12,8],[272,-9,8],[277,-14,11],[308,-13,9],[313,-9,6],[341,-8,9],[339,-17,12],[354,-13,7],[359,-11,10],[379,-11,7],[402,-15,12],[408,13.2,8],[416,9.62,11],[437,6.68,7],[382,11,12],[377,9,9],[206,14,8],[212,10,7],[258,11,11],[265,12,7],[335,14,10]]){
  const q=point(m,d);tree(b,[q.x,q.y-.223,q.z],h,rand()<.65?1:3,rand,true,ice)
 }
 // Previously unsurveyed 90 m between the greenhouse and the 2026 picnic
 // turnout. Preserve the existing forest and seed. Only four observed
 // mature roadside trunks are represented, not an exact census.
 const gapRandom=rng(3059926);
 for(const [m,d,h] of [[409,-8.8,15.4],[424,-8.1,17.1],[441.5,-8.8,13.8],[455.8,-8,17.6]]){
  const q=point(m,d);tree(b,[q.x,q.y-.13,q.z],h,4,gapRandom,true,ice)
 }
 const lee=point(467.5,6.1),height=12.8;
 // Iconic sparse leaning tree at the shore opening. Shift its newly
 // generated vertices only, leaving the true root/collision upright.
 const parts=['tree','trunk','solid','snow'].map(k=>[b[k],b[k]?.pos.length||0]).filter(v=>v[0]);
 tree(b,[lee.x,lee.y-.14,lee.z],height,4,gapRandom,true,ice);
 const ex=lee.rx*1.67/height,ez=lee.rz*1.67/height;
 for(const [p,start] of parts)for(let k=start;k<p.pos.length;k+=3){
  const h=Math.max(0,p.pos[k+1]-lee.y);
  p.pos[k]+=h*ex;p.pos[k+2]+=h*ez;
  if(h>0&&p.nor[k+1]!=null){
   const x=p.nor[k],y=p.nor[k+1]-ex*x-ez*p.nor[k+2],z=p.nor[k+2],n=Math.hypot(x,y,z)||1;
   p.nor[k]=x/n;p.nor[k+1]=y/n;p.nor[k+2]=z/n
  }
 }
 // Small green-and-white board visible by the same tree; no speculative
 // legible notice or reproduced graphics. Outside the drivable shelf.
 const board=point(473.2,6.83);
 for(const d of [-.61,.61])M.rod(at(board,d,-.13),at(board,d,2.1),.041,0x696b5b,5);
 S.contact?.edge(at(board,-.73,1.14),at(board,.73,1.14),.037,.85,'gorkogo-coast-board');
 S.box(board,0,1.14,0,1.51,.85,.063,0xd7d8c8);
 band(S,board,0,1.792,-.043,1.39,.128,0x5c8368);
 for(let j=0;j<4;j++)band(S,board,0,1.27+j*.11,-.043,1.25-j*.13,.035,0x878d7d);
}
