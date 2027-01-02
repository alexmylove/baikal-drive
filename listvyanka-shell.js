// Gorkogo 29Zh, Listvyanka: the roadside shell (2026 panorama).
// Endpoints estimated from the map's 30 m scale + two native-aligned views;
// independent geometry, no imagery or logos. Positive d faces the street.
import {axis,at} from './mesh.js';
const X=21185.12,Z=32588.60,H=Math.atan2(93,-114),FX=Math.sin(H),FZ=-Math.cos(H),RX=Math.cos(H),RZ=Math.sin(H);
export function shell29Lot(x,z){
 // Seasonal procedural roots in the confirmed open 2026 chalet frontage
 // or within its lower-wall plan. Other hillside/adjacent trees stay.
 if(x>21155&&x<21168&&z>32570&&z<32584&&(
  (Math.abs(x-21159.05958909627)<.04&&Math.abs(z-32573.51343952527)<.04)||
  (Math.abs(x-21161.9212732653)<.04&&Math.abs(z-32578.160309483268)<.04)||
  (Math.abs(x-21158.829620954788)<.04&&Math.abs(z-32574.502068974754)<.04)||
  (Math.abs(x-21161.284874794943)<.04&&Math.abs(z-32576.548870347262)<.04)||
  (Math.abs(x-21166.02045252132)<.04&&Math.abs(z-32582.10513269246)<.04)))return true;
 if(x<21175||x>21232||z<32575||z>32641)return false;
 const a=x-X,b=z-Z,t=a*FX+b*FZ,d=a*RX+b*RZ;
 // Remove only masked tree roots from the shell and its open street frontage.
 // Keep the hill and neighbouring gardens. The consuming caller retains its RNG.
 return t>=-1.6&&t<=56.3&&d>=-12.4&&d<=11.8-.105*Math.max(0,t)
}
export function shell29(world,b){
 const c=world.contactGround(X,Z,world.route.past(X,Z,69980)),p=axis(X,c,Z,H);
 const n=12,L=54.6,span=L/n,depth=10.4,rise=3.83,base=.40,slab=.31;
 // Use the sector's existing batches and materials without per-column collision.
 // There is no authored/certified walkable interior: one low plan is enough.
 const con=Object.create(b.concrete),S=Object.create(b.solid);
 con.contact=null;S.contact=null;
 const G=(B,d,y,t,w,h,l,col)=>B.box(p,d,y,t,w,h,l,col);
 const mid=L*.5;
 const ctr=at(p,-depth*.5,0,mid);
 b.solid.contact?.box(ctr[0],c-.14,ctr[2],H,depth,L,2.50,'gorkogo-29zh');
 const snow=world.winter,cement=0x9a9689,edge=0xa9a497,side=0x7d7a70,mortar=[0xb2afa0,0xaaa799,0xb7b4a5,0xa9a797],dark=0x534f46;
 // One cast foundation, continuous exposed floor plates, stepped flat roof.
 G(con,-depth*.5,-.32,mid,depth,.32+base,L,side);
 for(const [t0,t1,f] of [[0,L,1],[0,L,2],[span*2,L,3]]){
  const over=f===3?.06:.32,ht=base+rise*f;
  G(con,(-depth+over)*.5,ht-slab,(t0+t1)/2,depth+over,slab,t1-t0,cement);
  if(snow&&(f===2&&t0===0||f===3)){
   const end=f===2?span*2:t1;
   G(S,(-depth+over)*.5,ht,(t0+end)*.5,depth+over-.13,.055,end-t0-.10,0xc0c7ca)
  }
 }
 // The concrete ground floor and grey infill sit back inside open galleries.
 // A few bays on the arrival end are lower; there is no glass or pitched roof.
 for(let f=0;f<3;f++){
  const y=base+rise*f,first=f===2?2:0,len=L-first*span;
  G(S,-depth+.14,y,(L+first*span)*.5,.28,rise-slab,len,dark);
  for(const t of [first*span+.13,L-.13])G(con,-depth*.55,y,t,depth*.90,rise-slab,.26,side);
  for(let j=first;j<=n;j++){
   const t=Math.max(.22,Math.min(L-.22,j*span));
   G(con,f===2?-1.35:-.30,y,t,.46,rise-slab,.43,j%4?cement:edge);
   if(j===n)break;
   const tc=(j+.5)*span,face=f===0&&j<3?-.10:f===1&&j<2?-2.65:f===2?-1.50:-2.06,wall=mortar[(j+f*2)%4];
   const cut=f===0&&j<3,open=f===0&&j>=3&&j<=7||f===1&&j<2;
   if(open){
    if(j%2===0)G(S,-6.2,y,tc+span*.23,.26,rise-slab,1.31,0x898679);
    continue
   }
   const head=cut?.56:.35,hw=cut?1.18:(j%3===0?.73:.45),dw=span*.5-hw;
   G(con,face,y,tc-span*.5+dw*.5,.34,rise-slab,dw,wall);
   G(con,face,y,tc+span*.5-dw*.5,.34,rise-slab,dw,wall);
   G(con,face,y+rise-slab-head,tc,.34,head,2*hw,wall);
   if(cut)G(con,face,y,tc,.35,1.08,2*hw,wall);
  }
 }
 // Short red masonry parapet on the high volume only; low arrival roof stays bare concrete.
 G(con,-1.47,base+3*rise,(L+2*span)*.5,.30,.34,L-2*span-.24,0x935e48);
 for(const t of [2*span+.16,L-.16])G(con,-5.87,base+3*rise,t,8.75,.34,.29,0x8c5a45);
 // Original, non-lettered weathered colour patches, never copied tags. Painted bands
 // sit on the solid lower masonry (not across window openings or through empty bays).
 for(let j=0;j<14;j++){
  const t=.36+j*.88,ht=.38+.25*(.5+.5*Math.sin(j*2.7)),d=.084;
  const col=[0x6a8c91,0x6f849a,0x69969e,0x998487,0x727d80][j%5];
  S.quad(at(p,d,base+.09,t),at(p,d,base+.09,t+.64),at(p,d,base+ht,t+.73),at(p,d,base+ht+.06,t+.13),col);
 }
 chalet29A(world,b);
}
// Gorkogo 29A/1: distinct chalet immediately before the existing 29Zh shell.
// Address pin from Yandex Maps; restrained plan/roof proportions from the
// map scale and three 2026 views, not a measured survey. Original geometry.
const CHALET_X=21167.71210175779,CHALET_Z=32575.627739999578,CHALET_H=Math.atan2(24,15);
function chalet29A(world,b){
 const X=CHALET_X,Z=CHALET_Z,H=CHALET_H,W=14.1,D=10.1,e=3.12,ridge=9.82,half=W*.5+.27,t0=-D*.5,t1=D*.5;
 const route=world.route,center=route.past(X,Z,69932),base=world.contactGround(X,Z,center)-.045,p=axis(X,base,Z,H),B=Object.create(b.solid);B.contact=null;
 const Q=(u,y,v)=>at(p,u,y,v),G=(u,y,v,w,h,l,c)=>B.box(p,u,y,v,w,h,l,c),front=(u0,u1,y0,y1,v,c)=>B.quad(Q(u0,y0,v),Q(u1,y0,v),Q(u1,y1,v),Q(u0,y1,v),c);
 const wine=0x5c3027,trim=0x713b2c,wood=0xb08b46,board=0xa77b35,shadow=0x66442d,dark=0x4d3c31,brick=0x985e45,glass=0x91a1a1,snow=world.winter;
 // A single lower-wall footprint contact. No accessible interior inferred.
 b.solid.contact?.box(X,base-.12,Z,H,W,D,3.38,'gorkogo-29a1');
 G(0,-.12,0,W,.28,D,0x846e59);G(0,.15,0,W,2.96,D,wood);
 // The photographed lower red-brick garage bay, right ribbon window and fine
 // horizontal timber seams are structural-colored geometry, never photo decals.
 front(-W*.5,-.35,.20,2.59,t0-.013,brick);front(-5.65,-2.14,.20,2.07,t0-.029,wine);
 const left=-W*.5-.014;B.quad(Q(left,.15,t1),Q(left,.15,t0),Q(left,e-.03,t0),Q(left,e-.03,t1),brick);
 for(let y=.38;y<e-.10;y+=.265)B.quad(Q(left-.008,y,t1-.03),Q(left-.008,y,t0+.03),Q(left-.008,y+.017,t0+.03),Q(left-.008,y+.017,t1-.03),0x87523b);
 front(-5.75,-2.04,2.07,2.23,t0-.043,0x796c59);front(1.0,5.25,.84,2.13,t0-.023,trim);
 for(let k=0;k<4;k++){const a=1.18+k*1.0;front(a,a+.83,.95,2.02,t0-.036,k===1?0x818e8d:glass)}
 for(let y=.38;y<3.08;y+=.265){front(.02,W*.5-.03,y,y+.018,t0-.018,board);front(-W*.5+.02,-.35,y,y+.013,t0-.019,0x87523b)}
 // The side and rear are deliberately simple. The steep gable starts just
 // above the ground level, with two road-facing recessed wooden galleries.
 const F=t0-.007,inside=F+.78,L=y=>half*(ridge-y)/(ridge-e);
 const side=(sign,y0,y1,u0,u1,col)=>{const a=Q(sign*u0,y0,F),b0=Q(sign*L(y0),y0,F),c=Q(sign*L(y1),y1,F),d=Q(sign*u1,y1,F);if(sign>0)B.quad(a,b0,c,d,col);else B.quad(b0,a,d,c,col)};
 const lower0=3.14,lower1=5.21,upper0=5.49,upper1=8.08;
 for(const sign of [-1,1]){side(sign,lower0,lower1,5.31,4.52,wood);side(sign,upper0,upper1,2.66,1.30,wood)}
 front(-L(lower1),L(lower1),lower1,upper0,F,wood);
 B.tri(Q(-L(upper1),upper1,F),Q(L(upper1),upper1,F),Q(0,ridge,F),wood,undefined,[-Math.sin(H),0,Math.cos(H)]);
 const tail=t1-.006;B.tri(Q(L(e),e,tail),Q(-L(e),e,tail),Q(0,ridge,tail),wood,undefined,[Math.sin(H),0,-Math.cos(H)]);
 B.quad(Q(-5.46,lower0-.035,inside),Q(5.46,lower0-.035,inside),Q(4.70,lower1+.035,inside),Q(-4.70,lower1+.035,inside),shadow);
 B.quad(Q(-2.82,upper0-.035,inside),Q(2.82,upper0-.035,inside),Q(1.46,upper1+.035,inside),Q(-1.46,upper1+.035,inside),dark);
 // Close the actual recessed gallery jambs/soffits against the inset wall.
 // Without their depth faces, oblique rays can see sky around the windows.
 function recess(a,b,y0,y1){
  B.quad(Q(-a,y0,F),Q(-a-.04,y0,inside),Q(-b-.06,y1,inside),Q(-b,y1,F),shadow);
  B.quad(Q(a+.04,y0,inside),Q(a,y0,F),Q(b,y1,F),Q(b+.06,y1,inside),shadow);
  B.quad(Q(-b,y1,F),Q(-b-.06,y1,inside),Q(b+.06,y1,inside),Q(b,y1,F),trim);
  B.quad(Q(-a,y0,F),Q(a,y0,F),Q(a+.04,y0,inside),Q(-a-.04,y0,inside),shadow);
 }
 recess(5.31,4.52,lower0,lower1);recess(2.66,1.30,upper0,upper1);
 front(-half,half,3.06,lower0,F,wood);
 // Four visible recessed second-level front bays, timber lintel/posts and
 // the broad dark reddish balcony; source exact openings/dimensions unknown.
 for(let j=0;j<4;j++){const u=(j-1.5)*2.12;front(u-.70,u+.70,3.74,4.88,inside-.02,wine);for(const off of [-.64,.06])front(u+off,u+off+.57,3.87,4.76,inside-.035,glass)}
 for(let j=0;j<5;j++)G((j-2)*2.16,lower0,F+.055,.16,2.10,.19,wood);
 G(0,lower0,F-.23,11.38,.19,1.13,trim);for(let y of [3.36,3.61,3.86])G(0,y,F-.74,11.23,.145,.12,wine);
 for(let j=0;j<7;j++)G((j-3)*1.84,3.24,F-.75,.12,.87,.16,trim);
 // Upper gallery and an original pale diamond motif, dark cross-braced rail.
 G(0,upper0,F-.10,5.31,.15,.65,trim);G(0,upper0+.70,F-.38,5.11,.095,.105,trim);
 for(let j=0;j<5;j++)G((j-2)*1.24,upper0+.12,F-.38,.09,.69,.095,trim);
 for(let j=0;j<4;j++){const u=-2.48+j*1.24;B.rod(Q(u,upper0+.14,F-.385),Q(u+1.24,upper0+.69,F-.385),.039,trim,4);B.rod(Q(u+1.24,upper0+.14,F-.385),Q(u,upper0+.69,F-.385),.039,trim,4)}
 const V=inside-.04;B.quad(Q(-.90,6.45,V),Q(-.13,5.72,V),Q(.63,6.45,V),Q(-.13,7.23,V),0xadb5ae);B.rod(Q(-.90,6.45,V-.008),Q(.63,6.45,V-.008),.045,wine,4);B.rod(Q(-.13,5.72,V-.008),Q(-.13,7.23,V-.008),.045,wine,4);
 // Grey corrugated roof; restrained original seam rhythm, no imported pixels.
 // Keep snow and slope topology consistent for both seasons.
 const A=t0-.43,C=t1+.43;
 const roof=snow?0xbdc7cb:0x707576,seam=snow?0xb4c0c4:0x787e7f;
 function roofQuad(sign,v0,v1,dy,col){let a=Q(sign*half,e+dy,v0),b0=Q(sign*half,e+dy,v1),c=Q(0,ridge+dy,v1),d=Q(0,ridge+dy,v0);if(sign>0)B.quad(a,b0,c,d,col);else B.quad(b0,a,d,c,col)}
 for(const sign of [-1,1]){roofQuad(sign,A,C,.02,roof);for(let k=1;k<24;k++){const v=A+(C-A)*k/24;roofQuad(sign,v,v+.06,.036,seam)}
 // Solid roof depth and underside of the short gable overhangs.
 for(const [v,wall] of [[A,F],[C,tail]]){const a=Q(sign*half,e+.02,v),b0=Q(0,ridge+.02,v),c=Q(0,ridge-.14,v),d=Q(sign*half,e-.14,v);if((sign>0)===(v===A))B.quad(a,b0,c,d,trim);else B.quad(b0,a,d,c,trim);
 const aa=Q(sign*half,e-.14,wall),bb=Q(0,ridge-.14,wall);if((sign>0)===(v===A))B.quad(d,c,bb,aa,shadow);else B.quad(c,d,aa,bb,shadow);B.rod(a,b0,.078,trim,4)}
 const a=Q(sign*half,e-.14,A),b0=Q(sign*half,e-.14,C),c=Q(sign*W*.5,e-.14,C),d=Q(sign*W*.5,e-.14,A);if(sign>0)B.quad(a,b0,c,d,shadow);else B.quad(b0,a,d,c,shadow)
 }
 B.rod(Q(0,ridge+.06,A),Q(0,ridge+.06,C),.071,snow?0xaebbc0:0x6a6d6c,4);
}

