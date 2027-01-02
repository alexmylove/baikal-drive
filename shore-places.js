import {axis,at,normal} from './mesh.js';
import {rng} from './route.js';
import {birch} from './verge.js';
import {sign,band} from './city-parts.js';
import {roofHip,addressPlate} from './city-parcels.js';

// Path strips run from the threshold to the verge. Wind toward the sky.
// Use the same height as the terrain vertices and existing gravel contacts.
function footpath(b,q,start,run,left,right,coat){
 const w=b.solid.contact?.world,n=Math.ceil(run/1.2);
 function point(i,side){
  const u=i/n,v=start-u*run;
  const p=at(q,side*(left+u*(right-left)),.035,v);
  if(w&&i){
   const h=w.contactGround(p[0],p[2],w.route.past(p[0],p[2]))+.054;
   p[1]+=(h-p[1])*Math.min(1,i*.41)
  }
  return p
 }
 let a=point(0,-1),c=point(0,1);
 for(let i=1;i<=n;i++){
  const u=point(i,-1),v=point(i,1);
  b.gravel.quad(a,u,v,c,coat,[(i-1)*run/n/2.6,0,i*run/n/2.6,1],[0,1,0]);
  a=u;c=v
 }
}

// Paired timber leaves seen open in the 2026 view. Keep the non-enterable
// shell closed and fit all relief inside the existing door contact.
function altanDoor(B,p,r){
 const oak=0xa46632,light=0xd89d57,shadow=0x663b20;
 B.box(p,0,.04,-r,1.33,2.15,.242,oak);
 B.box(p,0,.102,-r-.133,1.16,2.003,.056,shadow);
 const panel=(x,y)=>{
  // Recessed field, two sloping bevels and a small original lozenge.
  const ring=(w,h,z)=>[[-w,-h],[w,-h],[w,h],[-w,h]].map(([u,v])=>at(p,x+u,y+v,-r-z));
  const rim=(a,b,tint)=>{
   for(let j=0;j<4;j++){
    const k=(j+1)%4;
    B.quad(a[j],a[k],b[k],b[j],tint[j]);
   }
  };
  const a=ring(.225,.267,.185),b=ring(.201,.243,.212),c=ring(.175,.217,.193);
  rim(a,b,[0x784925,oak,light,0xb67836]);
  rim(b,c,[light,0xb67836,0x764422,oak]);
  B.quad(...c,0xa76b36);
  const points=[[0,-.158],[.117,0],[0,.158],[-.117,0]].map(([u,v])=>at(p,x+u,y+v,-r-.193));
  const peak=at(p,x,y,-r-.219);
  for(let j=0;j<4;j++){
   const u=points[j],v=points[(j+1)%4];
   B.tri(u,v,peak,[oak,light,0xc18343,0x82502c][j],undefined,normal(u,v,peak));
  }
 };
 for(const side of [-1,1]){
  const x=side*.288;
  B.box(p,x,.122,-r-.166,.554,1.96,.038,0xbd8141);
  for(let row=0;row<3;row++)panel(x,.487+row*.617);
  B.box(p,side*.066,.761,-r-.207,.044,.064,.056,0x493728);
  B.box(p,side*.066,.772,-r-.246,.036,.038,.034,0xdcb375);
 }
}

// The entry portal has two overhanging lintels with a short cove at each end.
function altanGate(B,p,x){
 const z=-6.02;
 for(const [y,w,h] of [[2.478,3.27,.196],[2.931,3.51,.226]]){
  const inner=w/2-.161;
  B.box(p,x,y,z,inner*2,h,.19,0xb17a48);
  for(const side of [-1,1]){
   const point=(u,v,d)=>at(p,x+side*(inner+u),y+v,z+d);
   const curve=[[0,0],[.009,.054],[.037,.093],[.081,.112],[.161,.112]];
   for(let i=1;i<curve.length;i++){
    const [a,b]=curve[i-1],[c,d]=curve[i];
    const [l,f,r,k]=side>0?[a,b,c,d]:[c,d,a,b];
    const A=point(l,f,-.095),C=point(r,k,-.095),D=point(r,k,.095),E=point(l,f,.095);
    const u=point(l,h,-.095),v=point(r,h,-.095),s=point(r,h,.095),t=point(l,h,.095);
    B.quad(A,C,v,u,0xb17a48);
    B.quad(D,E,t,s,0xa16a3b);
    B.quad(E,D,C,A,0x785033);
    B.quad(u,v,s,t,0xc99357);
    if(i===curve.length-1){
     if(side>0)B.quad(C,D,s,v,0x946238);
     else B.quad(E,A,u,t,0x946238);
    }
   }
  }
 }
}

// Altan. OSM footprint. Front and lantern based on Voltmetro's
// 13 Sep 2026 photograph (Commons, CC BY 4.0). No image pixels used.
// The entrance depth, rear wall and step count are approximations.
function altan(b,g,poly,p,y,winter){
 const B=b.solid,q=axis(p.x+p.rx*p.d,y,p.z+p.rz*p.d,p.h-Math.PI/2);
 const n=36,cloth=0xe6e5de,rope=0x5d5650,wood=0xb17a48;
 const radius=poly.reduce((v,[x,z])=>v+Math.hypot(x-q.x,z-q.z)/poly.length,0);
 const pt=(i,r,h)=>at(q,Math.sin(i*2*Math.PI/n)*r,h,-Math.cos(i*2*Math.PI/n)*r);
 // Own the same 36-gon as the visible cloth at bumper height.
 // Do not register the obsolete OSM polygon or a taller phantom cylinder.
 const contour=Array.from({length:n},(_,i)=>{const a=pt(i,radius,0);return [a[0],a[2]]});
 B.contact?.house(907753043,contour,y-.54,3.12);
 for(let i=0;i<n;i++){
  const strip=(r,a,R,h,c)=>B.quad(pt(i,r,a),pt(i+1,r,a),pt(i+1,R,h),pt(i,R,h),c);
  strip(radius,-.54,radius,2.54,i%3===0?0xdedfdc:cloth);
  for(const h of [.37,.87,1.43,2.04])strip(radius+.022,h,radius+.022,h+.054,rope);
  strip(radius+.046,2.36,radius+.045,2.58,0xdfded9);
  const roofStrip=(r,a,R,h,c)=>{const start=B.idx.length;strip(r,a,R,h,c);B.contact?.stepTop(B,start)};
  roofStrip(radius+.045,2.58,1.04,3.83,winter?0xf1f3f5:0xc9cdcf);
  roofStrip(1.05,3.83,.72,4.14,0xa6c0c6);
  roofStrip(.73,4.14,.68,4.22,0x646560);
  if(i%3===0)B.rod(pt(i,1.06,3.82),pt(i,.735,4.16),.026,0x525450,4)
 }
 // Close the two open sleeves of the existing roof lantern. Share the
 // lower ring with the fabric and give the cap the same support as the roof.
 for(let i=0;i<n;i++){
  const band=(r,h,R,H,color)=>{
   const start=B.idx.length;
   B.quad(pt(i,r,h),pt(i+1,r,h),pt(i+1,R,H),pt(i,R,H),color);
   B.contact?.stepTop(B,start)
  };
  band(.68,4.22,.64,4.26,0xb7b9b8);
  band(.64,4.26,.37,4.26,winter?0xe4e9ef:0xa7aaa9);
  band(.37,4.26,.34,4.39,0x838981)
 }
 for(let i=0;i<n;i+=2){
  const start=B.idx.length;
  B.quad(at(q,0,4.39),pt(i,.34,4.39),pt(i+1,.34,4.39),pt(i+2,.34,4.39),winter?0xe4e9ef:0x9ca19b);
  B.contact?.stepTop(B,start)
 }
 const door=axis(q.x,y,q.z,q.h-.34);
 altanDoor(B,door,radius);
 B.contact?.box(...at(door,0,.04,-radius-.12),door.h,1.33,.293,2.15,'altan-door');
 // A low landing, stair flight and upper threshold all share tread tops.
 const top=(x,z,h,w,l,color)=>{
  B.box(q,x,-.17,z,w,h+.17,l,color);B.contact?.stepTop(B)
 };
 const plank=winter?0xd6d6d3:0x9d8b72,ox=.62;
 top(ox,-4.75,.121,3.68,2.63,plank);
 for(let i=0;i<6;i++)top(ox,-6.249-i*.368,.265+i*.144,2.55,.371,i%2||winter?plank:0x95816b);
 top(ox,-8.928,1.095,2.86,1.313,plank);
 for(const side of [-1,1]){
  const x=ox+side*1.234;
  for(let i=0;i<4;i++)B.box(q,x,.075+i*.28,-6.08-i*.722,.084,1.082,.09,wood);
  const a=at(q,x,1.136,-6.039),c=at(q,x,2.014,-8.308);
  B.rod(a,c,.059,wood,5);
  B.contact?.edge(at(q,x,.18,-6.039),at(q,x,1.01,-8.308),.055,.955,'altan-rail');
  B.box(q,ox+side*1.47,-.15,-6.002,.145,3.166,.152,wood);
  const l=side>0?3.26:4.84,mid=ox+side*(1.495+l*.5);
  for(let j=0;j<9;j++)B.box(q,mid,-.041+j*.175,-6.006,l,.165,.113,j%3===0?0x67483d:0x513b33);
  for(let j=1;j<=2;j++)B.box(q,ox+side*(1.48+l*j/2),-.238,-6.04,.138,1.838,.154,0x624638);
  B.contact?.box(...at(q,mid,-.041,-6.006),q.h,l,.113,1.568,'altan-fence')
 }
 altanGate(B,q,ox);
 sign(g,q,ox-2.37,1.123,-6.086,1.316,.362,'АЛТАН','#ffedcf','#564336');
 const a=at(q,5.19,.021,-4.14);
 birch(b,a,5.73,4,rng(907753043),true,winter);
 // Short apron to the pavement. No obstacle or invisible wall at road level.
 const apron=(z,h,x)=>at(q,ox+x,h,z);
 b.gravel.quad(apron(-9.57,1.09,-1.43),apron(-13.94,1.289,-1.51),apron(-13.94,1.289,1.51),apron(-9.57,1.09,1.43),winter?0xd1d4d8:0xb39f7e,[0,0,1.4,1.4],[0,1,0]);
 return true
}

// OSM 907753043 (node 8296713717), 263772989, 326525344.
// Positions follow the imported walls. Materials and trims are illustrative.
// OSM 263772992 / Gorkogo 89. The selected 2026 direct panorama
// shows a turquoise road-facing wall, white casings/columns, a red
// triangular entry pediment and the existing plain name. The old generic
// shell is retained physically; the separately source-matched visual
// one-level cornice below is shared with the targeted scenery silhouette.
function clubEntry(b,g,poly,y,winter){
 const [x,z]=poly[0],[u,v]=poly[3],w=Math.hypot(x-u,z-v);
 const q=axis((x+u)/2,y,(z+v)/2,Math.atan2(v-z,u-x));
 const S=Object.create(b.solid);S.contact=null;
 const teal=0x70aba6,cream=0xe6e4da,trim=0xf2eee3,plinth=0x4c8984,green=0x335d59,ink=0x505c5b,red=0x873e35;
 const P=(u,y,v)=>at(q,u,y,v);
 // Replace only the road-facing palette and window rhythm. Thin skin
 // panels sit distinctly in front of the existing atlas, not coplanar
 // with it. The original wall, center door and roof remain emitted.
 band(S,q,0,.43,-.028,w-.012,2.78,teal);
 band(S,q,0,.20,-.033,w-.018,.23,plinth);
 band(S,q,0,3.06,-.051,w-.012,.15,cream);
 // Visible darker corner blocks at the northwest end. Do not invent
 // matching ornament on the obscured return.
 for(let j=0;j<7;j++)band(S,q,-w/2+.64,.47+.385*j,-.205,1.02,.335,green);
 const window=(c,shutter=false)=>{
  band(S,q,c,.83,-.066,1.93,1.79,cream);
  band(S,q,c,.97,-.081,1.66,1.51,shutter?0xd4d7cc:ink);
  if(shutter){for(let j=1;j<12;j++)band(S,q,c,.97+1.51*j/12,-.097,1.62,.023,0xb7bdb5)}
  else{
   band(S,q,c,.97,-.106,.084,1.51,trim);
   band(S,q,c,2.015,-.106,1.66,.067,trim);
   for(const k of [-1,1])band(S,q,c+k*.404,1.04,-.096,.44,.89,k<0?0x727d7b:0x788783)
  }
  S.box(q,c,.77,-.079,2.04,.10,.23,cream);
  S.box(q,c,2.59,-.085,2.06,.104,.25,trim)
 };
 window(-6.62);window(-3.98);window(5.58,true);
 // Shallow white pilaster columns flank, not block, the existing center
 // entrance. Footings project only within the model's original frontage.
 for(const c of [-2.49,2.49]){
  S.box(q,c,.10,-.105,.62,.18,.36,cream);
  S.box(q,c,.28,-.103,.46,2.70,.31,trim);
  S.box(q,c,2.98,-.105,.64,.19,.37,cream)
 }
 S.box(q,0,3.17,-.163,5.63,.19,.41,cream);
 // Simple original red gable relief: no reconstruction of ornamental art,
 // emblems, ornate letters, phone numbers, or separate organizations.
 const A=P(-2.81,3.36,-.238),B=P(2.81,3.36,-.238),C=P(0,4.59,-.238);
 S.tri(A,B,C,cream,undefined,normal(A,B,C));
 // The actual entrance gable is tied into the lower gray roof, not a
 // free standing paper triangle. Two modest cap facets end just inside
 // the existing roof plane. Same original roof tone, no new material.
 const m=poly.reduce((n,[x,z])=>n+((x-q.x)*q.fx+(z-q.z)*q.fz)/poly.length,0);
 const back=2.95,R=P(0,3.40+1.56*back/m-.012,back),roofTone=winter?0xc6cdd6:0x545e68;
 const cap=(a,b,c)=>{const n=normal(a,b,c);if(n[1]<0)S.tri(a,c,b,roofTone,undefined,normal(a,c,b));else S.tri(a,b,c,roofTone,undefined,n)};
 cap(A,C,R);cap(C,B,R);
 const a=P(-2.45,3.43,-.263),z0=P(2.45,3.43,-.263),c=P(0,4.46,-.263);
 S.tri(a,z0,c,red,undefined,normal(a,z0,c));
 S.box(q,0,2.88,-.173,4.42,.51,.22,red);
 sign(g,q,0,3.135,-.291,4.2,.43,'ДОМ КУЛЬТУРЫ','#e5c486','#873e35');
 addressPlate(b,g,q,w/2-.933,2.33,-.192,'89');
}
// Gorkogo 105. The first edge faces the lake. Use the same fitted
// rectangle as the existing lowHouse contact, with no second body.
function dreamHotel(b,g,poly,y,winter){
 const [[x,z],[u,v],[a,c],[e,f]]=poly,B=b.solid;
 const q=axis((x+u+a+e)/4,y,(z+v+c+f)/4,Math.atan2(v-z,u-x));
 const W=((u-x+a-e)*q.rx+(v-z+c-f)*q.rz)/2;
 const F=-((e-x+a-u)*q.fx+(f-z+c-v)*q.fz)/4;
 const wood=0xca884e,shade=0xa0643c,beam=0x744129,trim=0x492a24,glass=0x35454e;
 const tile=winter?0xd3dce2:0x672e28,cap=winter?0xe4eaef:0xa66535;
 const plate=(x,h,s,w,H,col)=>band(B,q,x,h,s,w,H,col);
 const tri=(a,b,c,col)=>B.tri(a,b,c,col,undefined,normal(a,b,c));
 const slope=(l,h,r,k,s,t,col)=>B.quad(at(q,l,h,s),at(q,r,k,s),at(q,r,k,t),at(q,l,h,t),col);
 const edge=(l,h,r,k,s)=>B.quad(at(q,l,h-.19,s),at(q,r,k-.19,s),at(q,r,k,s),at(q,l,h,s),trim);
 B.box(q,0,-18,0,W,19,-2*F,trim);
 B.box(q,0,1,0,W,6.51,-2*F,wood);
 for(let i=1;i<30;i++)plate(0,1+i*.215,F-.014,W,.025,shade);
 // The long ridge runs across the road-facing pair of unequal gables.
 const E=W/2+.49,H=10.98;
 for(const [s,h,t,k] of [[F-.42,7.36,0,H],[0,H,-F+.42,7.36]]){
  B.quad(at(q,-E,h,s),at(q,E,h,s),at(q,E,k,t),at(q,-E,k,t),tile)
 }
 for(const k of [-1,1]){
  const A=at(q,k*W/2,7.51,F),C=at(q,k*W/2,7.51,-F),top=at(q,k*W/2,H,0);
  tri(k>0?A:C,k>0?C:A,top,shade);
  const side=axis(...at(q,k*W/2,0,0),q.h-k*Math.PI/2);
  for(const h of [1.94,4.9])for(const j of [-6,-2,2,6]){
   band(B,side,j,h,-.027,1.82,1.49,beam);
   band(B,side,j,h+.09,-.045,1.65,1.31,glass);
   band(B,side,j,h+.08,-.068,.095,1.33,wood)
  }
 }
 function glazing(x,h,w,H,n,s=F){
  plate(x,h,s-.041,w,H,beam);
  for(let i=0;i<n;i++){
   const m=x-w/2+(i+.5)*w/n;
   plate(m,h+.095,s-.062,w/n-.133,H-.19,i%2?0x465965:glass);
   plate(m,h+.12,s-.078,w/n-.16,.11,0x68818a)
  }
 }
 function gable(x,R,peak,lip,end){
  const face=F-.22,l=x-R,r=x+R;
  const left=at(q,l,7.51,face),right=at(q,r,7.51,face),top=at(q,x,peak,face);
  tri(left,right,top,wood);
  plate(x,7.36,face,2*R,.15,wood);
  tri(at(q,r,7.51,end),at(q,l,7.51,end),at(q,x,peak,end),shade);
  for(let i=1;i*.215<peak-7.6;i++)plate(x,7.51+i*.215,face-.016,2*R*(1-(i*.215+.03)/(peak-7.51)),.027,shade);
  const L=l-.21,U=r+.21,Y=7.51-.21*(peak-7.51)/R;
  slope(L,Y,x,peak,lip,end,tile);slope(x,peak,U,Y,lip,end,tile);
  edge(L,Y,x,peak,lip);edge(x,peak,U,Y,lip);
  // Solid soffits only on the projecting section, clear of the cross roof.
  slope(x,peak-.19,L,Y-.19,lip,face,shade);slope(U,Y-.19,x,peak-.19,lip,face,shade)
 }
 gable(-3.93,2.81,12.14,F-.79,0);
 gable(3.61,4.36,15.39,F-1.94,-F);
 glazing(-6,2.02,2.29,1.29,3);
 glazing(-2.36,1.02,2.05,2.29,3);
 for(const x of [1.36,5.16])glazing(x,2.02,2.63,1.29,3);
 for(const x of [-3.94,3.66]){
  glazing(x,4.81,1,1.76,1);
  for(const k of [-1,1])glazing(x+k*1.54,4.88,1.79,1.71,2)
 }
 glazing(3.61,7.51,.98,1.97,1,F-.22);
 for(const k of [-1,1]){
  glazing(3.61+k*1.49,7.96,1.35,1.52,2,F-.22);
  glazing(-3.93+k*.82,7.67,1.35,1.48,2,F-.22);
  glazing(3.61+k*.77,11.64,.94,1.14,1,F-1.885)
 }
 sign(g,q,3.61,11.19,F-1.931,3.86,.58,'Dream of Baikal','#48241b','','700 94px Georgia');
 for(const x of [-7.91,-4.07,.82,3.61,7.59])B.box(q,x,-.56,F-1.46,.21,4.33,.22,beam);
 for(const x of [-.45,3.61,7.69])B.box(q,x,4.06,F-1.46,.17,3.1,.18,wood);
 B.box(q,3.61,10.41,F-1.06,5.34,.16,1.65,shade);
 const topLeft=at(q,.94,10.57,F-1.885),topRight=at(q,6.28,10.57,F-1.885);
 tri(topLeft,topRight,at(q,3.61,15.39,F-1.885),wood);
 B.box(q,3.61,7.45,F-1.46,.23,2.96,.24,wood);
 function balcony(l,r,h){
  const w=r-l,x=(l+r)/2;
  B.box(q,x,h-.29,F-.82,w,.29,1.68,shade);
  B.box(q,x,h+.86,F-1.52,w,.11,.17,cap);
  B.box(q,x,h+.11,F-1.52,w,.09,.12,beam);
  const n=Math.ceil(w/.238);
  for(let i=0;i<n;i++)plate(l+(i+.5)*w/n,h+.17,F-1.57,.079,.69,wood);
  for(const a of [l+.1,r-.1]){
   if(h>7||a< -1)B.box(q,a,h,F-1.53,.16,1,.17,wood);
   B.box(q,a,h+.86,F-.77,.14,.11,1.49,cap);
   B.box(q,a,h+.11,F-.77,.09,.085,1.49,beam)
  }
 }
 balcony(-W/2,7.81,4.06);balcony(-.57,7.81,7.45);
 plate(4,3.55,F-1.71,4.48,.52,0xe7d6bc);
 sign(g,q,4,3.81,F-1.75,4.29,.52,'Мечта Байкала','#5b2d22','','700 94px Georgia');
 // Raised entry with the stairs descending to the right, under the gallery.
 function tread(x,w,h){
  B.box(q,x,-.44,F-.75,w,h+.44,1.48,winter?0xbac5cd:beam);
  B.contact?.stepTop(B);
  B.contact?.box(...at(q,x,-.44,F-.75),q.h,w,1.48,h+.44,'dream-entry')
 }
 tread(-2.5,2.36,1.02);
 for(let i=0;i<6;i++)tread(-1.16+.32*i,.32,.85-i*.16);
 return true
}
// Gorkogo 103 and the counter beside the service lane. The POI
// 13042475774 lies inside way 287000340, not its neighbour 287000341.
// Keep the lowHouse rectangles. The asphalt edge is already close here,
// so all ground-floor relief is built inward from the first polygon edge.
function bridgeFront(b,g,id,poly,y,winter){
 const [[x,z],[u,v],[a,c],[e,f]]=poly,B=b.solid;
 const q=axis((x+u+a+e)/4,y,(z+v+c+f)/4,Math.atan2(v-z,u-x));
 const W=((u-x+a-e)*q.rx+(v-z+c-f)*q.rz)/2,R=W/2;
 const F=-((e-x+a-u)*q.fx+(f-z+c-v)*q.fz)/4;
 const P=(x,h,s=F)=>at(q,x,h,s);
 const plate=(x,h,w,H,col,d=.045)=>band(B,q,x,h,F+d,w,H,col);
 const tri=(a,b,c,col)=>B.tri(a,b,c,col,undefined,normal(a,b,c));
 const base=0x52483d,ice=0xe3e9eb;
 B.box(q,0,-18,0,W,18.31,-2*F,base);
 if(id===287000340){
  // Single-storey, broad dark glazing, recessed-looking door on the
  // right and a brown timber return. One plain text panel, no logo.
  const cocoa=0x4a332b,post=0x322b29,warm=0xb89877;
  B.box(q,0,.31,.07,W,2.55,-2*F-.14,warm);
  for(let i=0;i<14;i++)plate(0,.39+.167*i,W,.022,0x84644e,.12);
  plate(-1.06,.39,3.79,2.15,post,.094);
  for(let i=0;i<3;i++){
   const cx=-2.3+i*1.24;
   plate(cx,.5,1.14,1.92,[0x495659,0x36454c,0x3e505a][i],.077);
   plate(cx,1.27,1.14,1.14,[0x627078,0x52616b,0x52626c][i],.055);
   plate(cx,1.22,1.14,.069,post,.034);
   plate(cx,1.41,1.14,.058,0x738993,.031);
   plate(cx,.72,1.14,.13,0x414b50,.031)
  }
  plate(2.51,.31,1.28,2.24,post,.08);
  plate(2.51,.32,1.06,2.12,0x292e31);
  plate(2.51,1.18,.99,1.2,0x425156,.028);
  plate(2.9,.98,.054,.44,0xc3b9a1,.006);
  for(const x of [-R+.084,1.83,3.18])plate(x,.31,.15,2.53,cocoa,.02);
  for(let i=0;i<5;i++)plate(3.28+.082*i,.31,.045,2.52,cocoa,.02);
  B.box(q,0,2.79,0,W,.19,-2*F,post);
  B.box(q,0,2.56,F+.04,W,.39,.31,cocoa);
  B.box(q,0,2.98,0,W,.065,-2*F,winter?ice:0x483a33);
  B.box(q,-.3,2.95,F+.012,5.99,.48,.214,post);
  sign(g,q,-.3,3.15,F-.122,5.74,.55,'BOX BURGER','#ecd1a8','','700 104px Arial',3);
  return true
 }
 // Long weathered wooden house by the Cheremshanka crossing.
 const blue=0x4e8696,teal=0x345c6a,frame=0xe3decc;
 const wall=0x7b7767,tin=winter?ice:0xb7b7ad,hip=R-4.49;
 B.box(q,0,.31,.066,W,3.12,-2*F-.132,wall);
 for(let i=0;i<19;i++){
  const h=.32+.162*i;
  plate(0,h,W,.162,[0x756f5f,0x777365,0x817d6f,0x6b726c,0x5b716f,0x4c727b][Math.floor(i/3.2)],.11);
  plate(0,h,W,.023,0x504f46,.095)
 }
 function windowAt(p,x,s,w,i){
  const pane=(h,W,H,color,d)=>band(B,p,x,h,s+d,W,H,color);
  pane(.82,w+.16,1.95,frame,.068);
  pane(.94,w,1.71,0x414442,.049);
  pane(1.01,w-.11,1.57,[0x586565,0x878c84,0x485758,0x656058][i%4],.033);
  pane(2.12,w,.054,frame,.018);
  if(i!==4&&i!==6)pane(.95,.057,1.67,frame,.011);
  pane(2.72,w+.32,.107,0xf3ede0,.008);
  pane(.775,w+.24,.082,frame,.007)
 }
 const bays=[-14.53,-10.56,-8.24,-5.04,-.23,3.05,6.11,9.37,12.61];
 bays.forEach((x,i)=>windowAt(q,x,F,i===2?.94:1.29,i));
 for(const k of [-1,1]){
  const side=axis(...P(k*R,0,0),q.h-k*Math.PI/2);
  band(B,side,0,.32,-.006,-2*F-.3,3.1,blue);
  for(let i=0;i<4;i++)windowAt(side,-4.62+3.1*i,-.084,1.14,i)
 }
 const eave=3.46,ridge=6.28,L=R+.26,A=F-.29;
 B.box(q,0,3.28,0,W+.25,.19,-2*F+.28,teal);
 B.quad(P(-L,eave,A),P(L,eave,A),P(hip,ridge,0),P(-hip,ridge,0),tin);
 B.quad(P(-hip,ridge,0),P(hip,ridge,0),P(L,eave,-A),P(-L,eave,-A),tin);
 for(const k of [-1,1])tri(P(k*L,eave,k*A),P(k*L,eave,-k*A),P(k*hip,ridge,0),tin);
 const mid=-2.29,half=4.22,peak=6.84,s=F-.17;
 tri(P(mid-half,eave,s),P(mid+half,eave,s),P(mid,peak,s),blue);
 tri(P(mid+half,eave,0),P(mid-half,eave,0),P(mid,peak,0),blue);
 for(let i=-18;i<=18;i++)plate(mid+.22*i,eave,.056,(peak-eave)*(1-(.22*Math.abs(i)+.03)/half),teal,-.19);
 for(const k of [-1,1]){
  const side=mid+k*half,l=k<0?side:mid,r=k<0?mid:side,h=k<0?eave:peak,H=k<0?peak:eave;
  B.quad(P(l,h,A),P(r,H,A),P(r,H,0),P(l,h,0),tin);
  B.quad(P(l,h-.125,A),P(r,H-.125,A),P(r,H,A),P(l,h,A),teal)
 }
 // Round receiving dishes on the gable and over the right-hand bay.
 for(const [x,h,r,d] of [[mid-1.35,4.13,.33,-.29],[mid,5.35,.335,-.29],[mid+.73,5.15,.28,-.29],[14.68,2.74,.39,.004]]){
  const pt=i=>P(x+r*Math.sin(i*Math.PI/6),h+r*Math.cos(i*Math.PI/6),F+d);
  for(let i=0;i<12;i++)tri(P(x,h,F+d-.061),pt(i+1),pt(i),i<6?0xc4c4bb:0xdfdfd6)
 }
 return true
}
// Gorkogo 101, Priboy. The third edge faces the lake. Scenery.house
// already registered the four walls. Only the terrace projects at grade.
function priboy(b,g,poly,y,winter){
 const [[x,z],[u,v],[a,c],[e,f]]=poly,S=b.solid,M=b.metal;
 const q=axis((x+u+a+e)/4,y,(z+v+c+f)/4,Math.atan2(v-z,u-x));
 const W=((u-x+a-e)*q.rx+(v-z+c-f)*q.rz)/2,R=W*.5;
 const F=((a-u+e-x)*q.fx+(c-v+f-z)*q.fz)/4;
 const P=(d,h,s)=>at(q,d,h,s);
 const sheet=0xd6dce1,white=0xecebe4,shadow=0x9ca9b3,ink=0x203757;
 const blue=0x356b9b,snow=0xdfe7ed,iron=0x455b67,glass=0x294859;
 const panel=(d,h,w,H,col,s=F)=>band(S,q,d,h,s,w,H,col);
 const tri=(a,b,c,col)=>S.tri(a,b,c,col,undefined,normal(a,b,c));
 // Blue pitched sheet and pale end walls.
 const top=8.36,ridge=9.81,L=R+.21,A=F-.26;
 S.box(q,0,-18,0,W,19.36,-2*F,0x797667);
 S.box(q,0,1.36,0,W,7,-2*F,sheet);
 S.quad(P(-L,top,A),P(L,top,A),P(L,ridge,0),P(-L,ridge,0),winter?snow:0x175e9e);
 S.quad(P(-L,ridge,0),P(L,ridge,0),P(L,top,-A),P(-L,top,-A),winter?snow:blue);
 for(const k of [-1,1]){
  tri(P(k*R,top,k*F),P(k*R,top,-k*F),P(k*R,ridge,0),sheet);
  const side=axis(...P(k*R,0,0),q.h-k*Math.PI/2);
  for(let j=0;j<7;j++){
   const d=(j-3)*2.59;
   band(S,side,d,4.92,-.019,1.55,2.38,white);
   band(S,side,d,5.04,-.04,1.34,2.13,glass);
   band(S,side,d,6.69,-.061,1.39,.075,white);
   band(S,side,d,5.04,-.064,.07,1.67,white)
  }
 }
 S.box(q,0,8.21,F-.12,W+.38,.15,.29,blue);
 // Projecting vertical dividers and two unequal banks of windows.
 function pane(d,w,s){
  panel(d,4.91,w,2.38,white,s-.021);
  panel(d,5.02,w-.19,2.16,glass,s-.046);
  panel(d,6.71,w-.19,.47,0x50687d,s-.063);
  panel(d,6.62,w-.11,.091,white,s-.087);
  panel(d,5.01,.076,1.64,white,s-.089)
 }
 function bank(l,r,n){
  const pitch=(r-l)/n;
  for(let i=0;i<n;i++){
   const d=l+pitch*(i+.5);
   pane(d,pitch-.36,F);
   if(i){
    const t=d-pitch/2;
    S.box(q,t,4.71,F-.139,.18,2.78,.28,shadow);
    panel(t,4.77,.16,2.71,white,F-.292)
   }
  }
  panel((l+r)/2,1.52,r-l-.22,2.44,ink,F-.024);
  for(let i=0;i<n;i++){
   const d=l+pitch*(i+.5);
   panel(d,1.64,pitch-.15,2.15,i%2?0x354858:0x283e51,F-.051);
   panel(d,3.06,pitch-.15,.077,shadow,F-.071)
  }
 }
 bank(-R,-5.58,4);bank(-2.01,R,8);
 // Off-centre entrance, stepped crown and plain lettering. No logo.
 const door=-3.795;
 S.box(q,door,1.36,F-.24,3.57,8.48,.5,white);
 S.contact?.box(...P(door,1.36,F-.245),q.h,3.57,.49,8.48,'priboy-entry');
 S.box(q,door,9.84,F-.24,3.72,.107,.63,winter?snow:iron);
 panel(door,1.37,2.46,2.69,shadow,F-.51);
 panel(door,1.39,2.06,2.53,glass,F-.533);
 for(const d of [door-.92,door,door+.92])panel(d,1.39,.076,2.5,white,F-.56);
 panel(door,3.28,1.91,.083,white,F-.57);
 pane(door,2.36,F-.49);
 S.box(q,door,4.02,F-.43,3.76,.66,.51,sheet);
 sign(g,q,door,4.35,F-.716,3.31,.58,'ПРИБОЙ','#202e57','','700 99px Arial',6);
 sign(g,q,-9.41,7.85,F-.084,7.08,.46,'HOTEL • CAFE • BAR','#485466');
 sign(g,q,5.47,7.85,F-.084,13.65,.49,'ГОСТИНИЦА • КАФЕ • БАР','#485466','','700 90px Arial',4);
 const roof=winter?snow:0x523e36;
 S.box(q,4.97,4.02,F-1.11,13.55,.15,2.25,roof);
 for(const d of [-1.65,8.49,10.36])S.box(q,d,1.36,F-1.89,.12,2.66,.12,0x5d493c);
 // Stone-faced podium. Both stairs run parallel to the street.
 const edge=F-2.18;
 function slab(d,w,h,coat){
  S.box(q,d,-.29,F-1.09,w,h+.29,2.18,coat);
  S.contact?.stepTop(S);
  S.contact?.box(...P(d,-.29,F-1.09),q.h,w,2.18,h+.29,'priboy-tread')
 }
 slab(0,21,1.36,0x827d70);
 for(let i=0;i<5;i++){
  const h=.085+i*.246;
  panel(0,h,21,.021,0x625e56,edge-.014);
  for(let j=0;j<28;j++){
   const d=-10.27+.744*j+.26*(i%2);
   panel(d,h+.02,.03,.225,0x666259,edge-.017)
  }
 }
 panel(0,1.27,21,.084,winter?snow:shadow,edge-.021);
 const rail=(d,h)=>P(d,h,edge+.07);
 M.contact?.edge(rail(-10.5,1.36),rail(10.5,1.36),.047,.94,'priboy-rail');
 for(const h of [1.47,2.26])M.rod(rail(-10.5,h),rail(10.5,h),.04,blue,6);
 for(let i=0;i<=70;i++){
  const d=-10.5+.3*i,w=i%7 ? .034 : .079,tone=i%7?iron:blue;
  panel(d,1.37,w,.89,tone,edge+.031);
  S.quad(rail(d+w/2,1.37),rail(d-w/2,1.37),rail(d-w/2,2.26),rail(d+w/2,2.26),tone)
 }
 for(const k of [-1,1]){
  // The right flight meets the higher terminal sidewalk at s >= 71696.
  const count=k>0?5:7;
  for(let i=0;i<count;i++){
   const d=k*(10.66+.32*i),h=1.19-.17*i;
   slab(d,.32,h,winter?snow:0x918c82);
   M.contact?.edge(rail(d-.16,h),rail(d+.16,h),.047,.94,'priboy-rail')
  }
  M.rod(rail(k*10.5,2.26),rail(k*(10.5+.32*count),2.26-.17*count),.041,blue,6);
  for(let i=1;i<=4;i++){
   const d=k*(10.5+i*.08*count),h=1.36-.0425*count*i;
   M.rod(rail(d,h-.13),rail(d,h+.9),.03,blue,5)
  }
 }
 return true
}
export function shorePlace(b,g,id,poly,p,y,winter){
 if(id===263772993)return priboy(b,g,poly,y,winter);
 if(id===287000339||id===287000340)return bridgeFront(b,g,id,poly,y,winter);
 if(id===287000338)return dreamHotel(b,g,poly,y,winter);
 if(id===263772992){clubEntry(b,g,poly,y,winter);return false}
 if(id===907753043)return altan(b,g,poly,p,y,winter);
 if(id!==263772989&&id!==326525344)return false;
 const admin=id===263772989;
 const [x,z]=poly[admin?3:1],[u,v]=poly[admin?0:2];
 const midX=poly.reduce((n,a)=>n+a[0],0)/poly.length,midZ=poly.reduce((n,a)=>n+a[1],0)/poly.length;
 const q=axis(midX,y,midZ,Math.atan2(v-z,u-x)),B=b.solid;
 if((q.x-x)*q.fx+(q.z-z)*q.fz<0)Object.assign(q,axis(midX,y,midZ,q.h+Math.PI));
 const w=Math.hypot(u-x,v-z),d=2*Math.abs((q.x-x)*q.fx+(q.z-z)*q.fz),H=6.7;
 if(!admin)return hotel(b,g,q,w,d,winter);
 B.box(q,0,-3,0,w,H+3,d,0xd8c6a9);
 for(let side of [-1,1])for(let f=0;f<2;f++)for(let j=0,n=Math.round(w/2.5);j<n;j++){
  const a=w*((j+.5)/n-.5),h=1+f*3.23;
  if(!f&&Math.abs(a)<1.72)continue;
  // Gorkogo 87. Only the downhill face and the two ends are exposed
  // toward the street and service driveway. Preserve the original boxes
  // in the contact map when simplifying the uphill glazing.
  if(side===1){
   const rear=axis(q.x,q.y,q.z,q.h+Math.PI);
   band(B,rear,-a,h,-d/2-.037,1.5,1.81,0xe7dcd0);
   band(B,rear,-a,h+.086,-d/2-.049,1.259,1.61,0x39464b);
   for(const k of [-1,1])B.contact?.column(q,a+k*.334,h+.086,d/2,.591,1.61,.19);
   continue
  }
  B.box(q,a,h,-d/2,1.5,1.81,.16,0xe7dcd0);
  for(const k of [-1,1])B.box(q,a+k*.334,h+.086,-d/2,.591,1.61,.19,0x39464b);
  band(B,q,a,h+1.31,-d/2-.103,1.28,.053,0xe7dcd0);
  B.box(q,a,h-.072,-d/2-.046,1.72,.087,.294,winter?0xeaeef1:0x8e897d)
 }
 B.box(q,0,0,-d/2,1.71,2.41,.2,0x3c3934);
 B.box(q,0,2.47,-d/2-.65,3,.18,1.7,0x405453);
 sign(g,q,0,3.42,-d/2-.14,6.21,.69,'АДМИНИСТРАЦИЯ','#fff4d6','#264358');
 sign(g,q,0,2.973,-d/2-.15,6.21,.33,'ЛИСТВЯНСКИЙ АДМИНИСТРАТИВНЫЙ ОКРУГ','#fff4d6','#264358');
 addressPlate(b,g,q,w*.5-.61,2.26,-d/2-.129,'87');
 for(const k of [-1,1])B.box(q,k*1.22,-.15,-d/2-1.23,.135,2.7,.135,0x354447);
 for(let i=0;i<3;i++){
  // Keep the outer risers in place, with a 1 cm overlap at the joints.
  const depth=i===0 ? .71 : .35;
  B.box(q,0,-.18,-d/2-.825-i*.34+depth/2,2.47,.45-i*.092,depth,0x90897f);
  B.contact?.stepTop(B)
 }
 footpath(b,q,-d/2-.815,13.185,1.17,1.41,winter?0xe4e9ef:0xaf9e83);
 for(const side of [-1,1]){
  const p=axis(q.x,q.y,q.z,q.h+side*Math.PI/2),z=-w*.5;
  for(let i=-1;i<=1;i++)for(let f=0;f<2;f++){
   const x=i*d*.29,h=1.02+3.23*f;
   band(B,p,x,h-.07,z-.038,1.57,1.84,0xe7dcd0);
   B.box(p,x,h,z,1.39,1.68,.14,0x39464b);
   band(B,p,x,h,z-.079,.083,1.68,0xe7dcd0);
   band(B,p,x,h+1.27,z-.08,1.39,.055,0xe7dcd0);
   B.box(p,x,h-.119,z-.048,1.727,.089,.275,winter?0xeaebec:0x8d8981)
  }
  B.box(p,0,3.238,z-.023,d+.13,.17,.222,0xbba284)
 }
 roofHip(b,q,0,H,0,w+.62,d+.62,2.14,winter?0xebf0f3:0x576464);
 return true
}

// Partizanskaya 1. Four principal tiers over a stone base, steep brick
// gables and open lake-facing galleries. Keep the original site polygon.
function hotel(b,g,q,w,d,winter){
 const B=b.solid,brick=0xb37251,tan=0xd08d61,beam=0x59312b,steel=0x332f30;
 const roof=winter?0xe0e3e7:0x864a38,y=12.64;
 const wing=(x,h,z,W,H,D,c)=>{
  B.box(q,x,h,z,W,H,D,c);
  if(h<1.2)B.contact?.box(...at(q,x,h,z),q.h,W,D,H,'hotel')
 };
 B.box(q,0,-4,0,w,4.54,d,0x71685f);
 B.box(q,0,.54,0,w,y-.54,d,brick);
 B.box(q,0,.45,0,w+.28,.22,d+.28,0x7b5547);
 B.box(q,0,y-.3,0,w+.37,.32,d+.37,beam);
 roofHip(b,q,0,y,0,w+.83,d+.92,3.25,roof,.55);
 function pane(p,x,h,z,W=1.42,H=1.94){
  // Dark brick stepped heads and paired lights visible from the climb.
  band(B,p,x,h-.105,z-.025,W+.26,H+.23,beam);
  band(B,p,x,h,z-.044,W,H,0x292328);
  for(const k of [-1,1])band(B,p,x+k*W*.24,h+.1,z-.069,W*.419,H-.18,k<0?0x415364:0x4e6170);
  band(B,p,x,h+H-.411,z-.082,W,.081,steel);
  band(B,p,x,h+H-.045,z-.09,W+.47,.162,0x693527);
  band(B,p,x,h+H+.113,z-.081,W+.234,.126,0x82422f);
  band(B,p,x,h+H+.194,z-.096,.238,.138,beam);
  B.box(p,x,h-.13,z-.076,W+.41,.126,.27,winter?0xe1e5e7:tan)
 }
 function gable(p,x,z,W,triangular=false){
  const a=at(p,x-W/2,y-.25,z),c=at(p,x+W/2,y-.25,z),v=at(p,x,y+2.72,z);
  B.tri(a,c,v,tan,undefined,[-p.fx,0,-p.fz]);
  for(const k of [-1,1]){
   const e=at(p,x+k*(W/2+.28),y-.32,z-.26),u=at(p,x,y+2.98,z-.26);
   const E=at(p,x+k*(W/2+.28),y-.32,z+4.3),U=at(p,x,y+2.98,z+4.3);
   if(k>0)B.quad(u,e,E,U,roof);else B.quad(e,u,U,E,roof);
   B.rod(e,u,.124,beam,5);
   if(triangular)continue;
   const l=x+(k<0?-W*.27:.14),r=x+(k<0?-.14:W*.27);
   B.quad(at(p,l,y-.12,z-.068),at(p,r,y-.12,z-.068),at(p,r,y+(k<0?1.86:.69),z-.068),at(p,l,y+(k>0?1.86:.69),z-.068),0x35424a)
  }
  if(triangular){
   // The narrow lakeward bay on the west return has one triangular
   // attic light. The broad neighbouring gable has two separate panes.
   const light=(half,base,peak,offset,color)=>B.tri(
    at(p,x-half,y+base,z-offset),at(p,x+half,y+base,z-offset),
    at(p,x,y+peak,z-offset),color,undefined,[-p.fx,0,-p.fz]);
   light(1.27,-.11,2.21,.055,beam);
   light(1.11,.025,1.98,.075,0x405866);
  }
 }
 for(let side=0;side<4;side++){
  const p=axis(q.x,q.y,q.z,q.h+side*Math.PI/2),W=side%2?d:w,z=-(side%2?w:d)/2;
  // The west return has a pair of upper lights beneath a broad gable
  // and a narrower return by the galleries. The eastern wall and the
  // far elevation are also visible from the road beyond the castle.
  const n=side===1?4:side===3?5:8;
  for(let j=0;j<n;j++)for(let f=0;f<4;f++){
   const x=W*((j+.5)/n-.5);
   if(side===1&&j===1&&!f){
    // Parking-side entrance by the garage, BaikalPost, 15 June 2026.
    // Fit the closed door under the second bay from the uphill corner.
    // Reuse the wall for contact and keep the canopy above head height.
    const face=z-.153,span=W/n-.08,oak=0x392c2b;
    band(B,p,x,.16,face,span,3.25,0x8d7564);
    band(B,p,x,.16,face-.012,1.53,2.35,0x302521);
    band(B,p,x,.187,face-.024,1.32,2.247,oak);
    band(B,p,x,.85,face-.036,1.102,1.446,0x293238);
    band(B,p,x,.954,face-.047,.068,1.347,oak);
    band(B,p,x,.32,face-.036,1.106,.412,0x4b3732);
    B.box(p,x+.506,1.008,face-.081,.049,.292,.074,0xb19973);
    // Pale downlight under a dark overhang. No dynamic light source.
    B.box(p,x,2.662,face-.44,.212,.178,.212,0xe6e0cb);
    B.box(p,x,2.838,face-.44,.273,.075,.273,steel);
    B.box(p,x,2.906,z-.718,3.27,.131,1.453,oak);
    B.box(p,x,2.879,z-1.432,3.33,.184,.074,0x302628);
    if(winter)B.box(p,x,3.035,z-.712,3.241,.048,1.35,0xe4eaec);
    for(const k of [-1,1]){
     const u=x+k*1.27;
     B.box(p,u,2.822,z-.745,.089,.086,1.355,steel);
     B.rod(at(p,u,2.38,face),at(p,u,2.855,z-1.142),.022,steel,5);
    }
    continue
   }
   if(side===1&&j===n-1&&!f){
    // Partizanskaya 1: the narrow bay beneath the triangular west gable.
    // The seller's exterior in IrCity (04 Jul 2026) shows two short cellar
    // lights in a stone plinth here, not a fourth full-height bedroom.
    // All marks are original flat faces; no extruded boxes or new surfaces.
    const S=W/n,zf=z-.142,cap=3.47,al=S*.5-.035;
    band(B,p,x,.475,zf,S-.045,cap-.475,0x927c68);
    // Irregular, locally drawn stone courses; all marks are inside this bay.
    for(let row=0;row<5;row++){
     const a=.52+row*.567,b0=a+.563;
     for(let j=0;j<5;j++){
      const seam=(k,up)=>k===0?-al:k===5?al:-al+2*al*k/5+.12*Math.sin(k*7.7+(row+up)*4.17);
      const h=(k,up)=> (up?b0:a)+((row===0&&!up||row===4&&up)?0:.075*Math.sin(k*5.2+(row+up)*8.8));
      const v=(k,up,edge)=>at(p,x+seam(k,up)+edge,h(k,up),zf-.003);
      B.quad(v(j,0,.011),v(j+1,0,-.011),v(j+1,1,-.011),v(j,1,.011),[0x97816c,0x927c68,0x988471,0x94806b][(j+row*3)%4],undefined,[-p.fx,0,-p.fz]);
     }
    }
    band(B,p,x,cap-.08,zf-.012,S-.02,.105,0x745d4c);
    const cw=S*.53,ch=.52;
    band(B,p,x,2.62,zf-.023,cw,ch,0x493c34);
    for(const k of [-1,1])band(B,p,x+k*cw*.235,2.694,zf-.035,cw*.385,.335,k===1?0x4a5559:0x434d52);
    continue
   }
   if(!side&&!f){
    if(j===3||j===4)continue;
    // Glazed stone base on the lake side. Stay inside the mapped plinth.
    const span=W/n;
    // 2026 direct road view at 104.885205,51.841396 shows the
    // terracotta rubble-stone base and short two-light cellar windows.
    // Only the confirmed bay east of the preserved entrance is changed.
    // The other observed window lies in the approximate entrance interval
    // of this simplified OSM footprint; leave that and the glazed podium
    // alone. Do not invent a projecting foundation or change collisions.
    if(j===5){
     const left=x-span*.5+.023,right=x+span*.5-.023,lo=.66,hi=3.529,face=z-.041;
     const ash=0x6d6d61,tones=[0x986951,0x9c6a51,0x8e604c,0xa77659,0x916550,0x86614f,0xa16a52,0xa47a61];
     band(B,p,x,lo,face,right-left,hi-lo,ash);
     // Original clipped irregular stone polygons, not a traced image.
     // The existing solid batch and its footprint are used unchanged.
     const random=rng(326525344^1703),sites=[];
     for(let row=0;row<8;row++)for(let col=0;col<7;col++)
      sites.push([left+(col+.18+random()*.64)*(right-left)/7,lo+(row+.18+random()*.64)*(hi-lo)/8]);
     for(let i=0;i<sites.length;i++){
      const a=sites[i];let poly=[[left,lo],[right,lo],[right,hi],[left,hi]];
      for(let j=0;j<sites.length&&poly.length;j++)if(j!==i){
       const c=sites[j],dx=c[0]-a[0],dy=c[1]-a[1],mx=(c[0]+a[0])*.5,my=(c[1]+a[1])*.5;
       const side=v=>(v[0]-mx)*dx+(v[1]-my)*dy;
       const out=[];
       for(let k=0;k<poly.length;k++){
        const u=poly[k],v=poly[(k+1)%poly.length],e=side(u),f=side(v);
        if(e<=0)out.push(u);
        if((e<=0)!==(f<=0)){const t=e/(e-f);out.push([u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t])}
       }
       poly=out
      }
      if(poly.length<3)continue;
      const center=poly.reduce((q,v)=>[q[0]+v[0]/poly.length,q[1]+v[1]/poly.length],[0,0]);
      const pt=v=>at(p,center[0]+(v[0]-center[0])*.92,center[1]+(v[1]-center[1])*.92,face-.004);
      const colour=tones[(i*13+Math.floor(random()*tones.length))%tones.length];
      for(let k=1;k+1<poly.length;k++)B.tri(pt(poly[0]),pt(poly[k]),pt(poly[k+1]),colour,undefined,[-p.fx,0,-p.fz])
     }
     band(B,p,x,lo,face-.006,right-left,.14,0x88857a);
     band(B,p,x,3.396,face-.006,right-left,.132,0x785444);
     const wx=x+.40,wy=2.49,ww=1.14,wh=.571;
     band(B,p,wx,wy-.081,face-.016,ww+.213,wh+.162,0x755742);
     band(B,p,wx,wy,face-.025,ww,wh,0x302b29);
     for(const k of [-1,1]){
      band(B,p,wx+k*.26,wy+.055,face-.035,.459,.461,k===1?0x586365:0x4b575a);
      band(B,p,wx+k*.26,wy+.277,face-.041,.459,.021,0x77746b);
      band(B,p,wx+k*.26,wy+.055,face-.041,.023,.461,0x77746b)
     }
     band(B,p,wx,wy-.096,face-.053,ww+.121,.069,0x9b8b79);
     continue
    }
    band(B,p,x,.66,z-.041,span-.043,2.869,0x665658);
    band(B,p,x,.75,z-.068,span-.273,2.625,0x332b2a);
    band(B,p,x,.837,z-.085,span-.425,2.438,0x366478);
    band(B,p,x,2.718,z-.096,span-.425,.549,0x65909d);
    band(B,p,x,.846,z-.108,.091,2.42,steel);
    continue
   }
   const inset=!side&&f>0&&(j===1||j===6);
   if(inset)band(B,p,x,.946+2.95*f,z-.014,5.13,2.646,0xe1d5b8);
   pane(p,x,.99+2.95*f,z,f===3?1.55:1.29,1.84);
  }
  for(const k of [-1,1])for(let i=0;i<21;i++)band(B,p,k*(W/2-.22),.7+i*.55,z-.045,i%2?.36:.58,.51,i%2?0xa75d3e:tan);
  if(side===1){
   gable(p,0,z-.014,7.63);
   gable(p,W*.375,z-.014,3.59,true);
   for(const k of [-1,1])band(B,p,k*W*.244,.76,z-.055,.235,11.785,0x904c36);
   // Flush vertical trim flanking that bay, visible from below the
   // headland (1baikal, 20 Oct 2026). No change to the mapped wall.
   for(const x of [W*.25,W*.486]){
    band(B,p,x,.68,z-.112,.146,11.74,beam);
    band(B,p,x-.043,.68,z-.117,.032,11.74,0xc58254);
   }
   // Partizanskaya 1, parking-side photograph published 15 Jun 2026.
   // Only the three openings below the triangular light have this trim.
   const bay=W*.375;
   for(const side of [-1,1]){
    const edge=side<0?W*.25:W*.486;
    for(let i=0;i<17;i++){
     const h=3.56+i*.506,width=i%2 ? .206 : .352;
     const x=edge-side*(.067+width/2);
     band(B,p,x,h,z-.102,width,.269,0x85472e);
     band(B,p,x,h+.046,z-.108,width,.223,i%2?0xc68057:0xd79668);
    }
   }
   for(let floor=1;floor<=3;floor++){
    const head=.99+2.95*floor+1.84,half=floor===3 ? .775 : .645;
    for(const side of [-1,1]){
     const shoulder=bay+side*(half+.123);
     band(B,p,shoulder,head-.421,z-.103,.158,.461,0x803c27);
     band(B,p,shoulder,head-.235,z-.11,.29,.349,0xa45c3d);
     band(B,p,shoulder+side*.079,head-.036,z-.121,.334,.243,0xc08058);
    }
    // Tapered centre block projects above the stepped brick lintel.
    band(B,p,bay,head+.112,z-.106,2*half+.5,.137,0xa75f3f);
    B.quad(at(p,bay-.116,head+.044,z-.132),at(p,bay+.116,head+.044,z-.132),
     at(p,bay+.175,head+.375,z-.132),at(p,bay-.175,head+.375,z-.132),0x683524);
    band(B,p,bay,head+.326,z-.137,.341,.071,0xbe7c53);
   }
  }
  if(side===3)gable(p,0,z-.014,7.24);
  if(side===0||side===2)for(const k of [-1,1])gable(p,k*W*.31,z-.014,6.34)
 }
 const z=-d/2;
 for(const k of [-1,1]){
  const x=k*w*.319;
  for(let j=1;j<=3;j++){
   const h=.74+j*2.95;
   B.box(q,x,h,z-.78,5.36,.23,1.7,tan);
   // Brick apron, light soffit and dark return rails. Keep sightlines
   // through the sides of the gallery instead of closing them with boxes.
   B.box(q,x,h+.22,z-1.52,5.21,.812,.189,0xa65839);
   B.box(q,x,h+1.032,z-1.52,5.36,.102,.286,winter?0xe7edf1:beam);
   for(const u of [-1,1]){
    B.box(q,x+u*2.445,h+.18,z-1.53,.302,.881,.302,0xead8b4);
    B.box(q,x+u*.937,h+.401,z-1.626,1.719,.461,.045,0x974930)
   }
   for(const u of [-1,1]){
    B.box(q,x+u*2.53,h+1.041,z-.765,.082,.091,1.49,steel);
    for(let v=1;v<=4;v++)B.box(q,x+u*2.53,h+.21,z-.313*v,.039,.846,.039,steel)
   }
  }
  for(const u of [-1,1])B.box(q,x+u*2.45,3.76,z-1.48,.23,8.85,.24,0xefe0bc);
  B.box(q,x,12.46,z-.88,5.71,.17,2.04,roof);
  // Return handrails replace the former flat panels. Their original
  // length (>0.88 m) means they never registered as contact columns.
 }
 wing(0,-.23,z-.11,3.65,2.89,.27,beam);
 for(const k of [-1,1]){
  band(B,q,k*.74,.31,z-.26,1.34,2.14,0x374758);
  B.box(q,k*2.24,-.18,z-2.31,.23,3.02,.23,beam);
  B.box(q,k*.17,1.09,z-.31,.07,.52,.13,0xc29856)
 }
 B.box(q,0,2.74,z-1.34,5.8,.29,2.92,beam);
 B.box(q,0,3.05,z-2.68,6.55,.83,.19,0x383b34);
 B.box(q,2.482,1.83,z-.13,.941,.52,.163,0x294962);
 sign(g,q,2.482,2.091,z-.223,.767,.413,'1','#f8f6df');
 sign(g,q,0,3.47,z-2.8,6.25,.64,'ХРАНИТЕЛЬ БАЙКАЛА','#ffe3a6');
 for(let i=0;i<3;i++){
  B.box(q,0,-.18,z-1.2-i*.57,4.14,.61-i*.103,1.31,0x82776b);
  B.contact?.stepTop(B)
 }
 for(const side of [0,1,2]){
  const p=axis(q.x,q.y,q.z,q.h+side*Math.PI/2),v=-(side%2?w:d)/2;
  for(const sign of [-1,1]){
   const x=sign*(side%2?4.69:3.1);
   B.box(p,x,3.36,v-.23,.118,.486,.42,steel);
   B.box(p,x,3.389,v-.438,.215,.267,.215,0xffdda5);
   b.bulbs?.push([...at(p,x,3.518,v-.596),true,3.518])
  }
 }
 const pad=(x,v,u,l,W,c)=>{
  const a=at(q,x,.146,v),e=at(q,u,.146,l),r=Math.atan2(e[2]-a[2],e[0]-a[0]);
  const f=axis(...a,r),L=Math.hypot(e[2]-a[2],e[0]-a[0]);
  b.gravel.quad(at(f,0,0,W/2),at(f,0,0,-W/2),at(f,L,0,-W/2),at(f,L,0,W/2),winter?0xe3e6ea:c,[0,0,L/5,W/5],[0,1,0])
 };
 pad(0,z-1,0,z-20,3.24,0xb29679);pad(-11,z-6,24,z-6,6.3,0xb9a48e);
 return true
}
