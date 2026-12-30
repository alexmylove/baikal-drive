// OSM 162588295 crosses above 684320649/648. Preserve the Baikalskaya
// axis, with the two one-way outer feeders still at the traffic lights.
import {directionArrow,sideLine,streetFrame} from './city-markings.js';
import {at,axis} from './mesh.js';
import {width,smooth,mix} from './route.js';

const X=-16480.683594,Z=-13212.45117,c=.94239,s=.334516;
const along=(x,z)=>-c*(x-X)+s*(z-Z),across=(x,z)=>s*(x-X)+c*(z-Z);
const xy=(a,t)=>[X+s*a-c*t,Z+c*a+s*t];
const gap=15.25,limit=146,edge=20.34;
const near=(x,z)=>x>-16635&&x< -16326&&z> -13289&&z< -13136;
function bottom(p,t){
 const d=Math.abs(t),e=d<24?d*d/48:d-12;
 return 6.84+e*(t<0?.074:.066)+.058*(p.s-4610)*smooth(d,16,125)
}
export function cutting(x,z){
 if(!near(x,z))return false;
 const a=across(x,z),t=along(x,z);
 return Math.abs(a)<edge+.85&&Math.abs(t)<limit+1
}
export function cutTerrain(x,z,p,y){
 if(!near(x,z))return y;
 const a=Math.abs(across(x,z)),t=along(x,z);
 if(a>=edge+.75||Math.abs(t)>limit+3)return y;
 const lo=mix(bottom(p,t)-.76,y-.27,smooth(Math.abs(t),100,146));
 return mix(y,Math.min(y,lo),(1-smooth(a,18.2,edge+.75))*(1-smooth(Math.abs(t),limit-10,limit+3)))
}
export function lowerLane(x,z,p,w,y){
 if(!near(x,z)||Math.abs(across(x,z))>gap+.14||Math.abs(along(x,z))>limit+.1)return false;
 // A new car has no reference height. Use the deck inside its railings.
 return p.d<w.l-2.77||p.d>w.r+2.77||Number.isFinite(y)&&y<p.y-3
}
function segment(b,A,B,R,color,h=.1){
 const u=[A[0],A[1]+h,A[2]],v=[B[0],B[1]+h,B[2]];
 b.rod(u,v,R,color,5)
}
export function piskunova(world,b){
 const r=world.route,S=b.solid,M=b.metal,ice=world.winter;
 const grey=ice?0xced2d3:0x979b98,rail=0x697779,white=ice?0xbcb9a9:0xe1e0ce;
 function pt(a,t,h=0,top=false){
  const [x,z]=xy(a,t),p=r.past(x,z),w=width(p.s);
  const grade=world.paving(x,z);
  const y=top?grade:mix(bottom(p,t),grade,smooth(Math.abs(t),84,146));
  return [x,y+h,z]
 }
 function band(layer,l,h,u,v,rise,color,top=false){
  const P=(a,t)=>{
   if(layer!==b.paint||Math.abs(t)<=84)return pt(a,t,rise,top);
   // The flared end is a two-triangle band. Interpolate between
   // its actual outer vertices, not the higher-resolution terrain.
   const k=Math.sign(a),A=pt(k*2.78,t,rise),B=pt(k*13.22,t,rise);
   A[1]=mix(A[1],B[1],(Math.abs(a)-2.78)/10.44);
   const [x,z]=xy(a,t);
   return [x,A[1],z]
  };
  layer.quad(P(l,u),P(l,v),P(h,v),P(h,u),color,[u/6,l/6,v/6,h/6],[0,1,0])
 }
 // Upper level, on the actual lane centres. OSM 252706725 (to the
 // bridge), 162588295 (both directions) and 412376589 (from the cinema).
 // Positive travel is opposite to the mapped direction on the latter two.
 // Paint stays outside the stop and pedestrian bands at 4566 and 4644.
 function arrows(station,dir,turns){
  for(let lane=0;lane<turns.length;lane++){
   const point=(s,x)=>{
    const t=station+dir*s,w=width(t);
    const span=dir>0?w.fw:w.back;
    const d=w.c+dir*(span*(lane+.5)/turns.length+x);
    const a=r.at(t,d);
    return [a.x,a.y+.033,a.z]
   };
   const turn=turns[lane];
   directionArrow(b.paint,point,white,Math.sign(turn),turn!==2)
  }
 }
 // 0 straight, +1 straight/right, -1 left/straight, +2 right only.
 arrows(4545,1,[0,1]);
 arrows(4616,1,[-1,0]);
 arrows(4605,-1,[-1,0]);
 arrows(4666,-1,[0,0,2]);
 // Each lower carriageway is 3 x 3.48 m. Keep arrows and edge
 // paint on the cutting, never on a deck selected by map proximity.
 for(const k of [-1,1])for(const d of [4.52,8,11.48]){
  directionArrow(b.paint,(s,w)=>pt(k*(d+w),k*(33-s),.027),white)
 }
 for(let t=-limit;t<limit;t+=2){
  const u=t+2;
  band(b.sidewalk,-2.78,2.78,t,u,.11,grey);
  for(const k of [-1,1]){
   const fill=(layer,l,h,rise,color,top=false)=>band(layer,Math.min(k*l,k*h),Math.max(k*l,k*h),t,u,rise,color,top);
   fill(b.road,2.78,13.22,0,ice?0xeef1f2:0xbfc0c0);
   fill(b.sidewalk,13.22,gap,.112,grey);
   if(Math.abs(t+1)<102){
    const step=t>=-84&&t<84&&(t< -24||t>=24)?6:2;
    if(t%step===0)for(const d of [3.02,12.98])
     band(b.paint,k*d-.067,k*d+.067,t,t+step,.024,white)
   }
   if(Math.abs(t%8)<2)for(const d of [6.26,9.74])fill(b.paint,d-.067,d+.067,.023,white);
   for(const d of [2.78,13.22]){
    const l=pt(k*d,t),q=pt(k*d,u),h=pt(k*d,t,.112),z=pt(k*d,u,.112);
    // Double-sided material: emit one street-facing curb, not
    // two surfaces at identical depth with opposite normals.
    if((d===2.78?-k:k)>0)S.quad(l,q,z,h,grey);else S.quad(q,l,h,z,grey)
   }
   if(Math.abs(t+1)<10){
    // Behind the abutment the upper carriageway already has its own contact mesh.
    const a=pt(k*gap,t),q=pt(k*gap,u),h=pt(k*gap,t,.13,true),z=pt(k*gap,u,.13,true);
    if(k>0)S.quad(a,q,z,h,0x777976);else S.quad(q,a,h,z,0x777976)
   }else{
    fill(b.sidewalk,gap,edge,.106,ice?0xcbd2d6:0xbebbb5,true);
    const a=pt(k*gap,t),q=pt(k*gap,u),h=pt(k*gap,t,.124,true),z=pt(k*gap,u,.124,true);
    const tile=k<0?[q,a,h,z]:[a,q,z,h];
    b.concrete.quad(...tile,grey,[t/5,0,u/5,(z[1]-q[1])/4]);
    const foot=pt(k*(gap-.05),t,.36),tip=pt(k*(gap-.05),u,.36);
    const lip=pt(k*(gap-.05),t,-.19,true),end=pt(k*(gap-.05),u,-.19,true);
    if(Math.abs(t)<112){
     segment(M,lip,end,.076,0x525f66,0);
     segment(S,foot,tip,.065,0x62696b,0);
     if(t%6===0)M.rod(foot,lip,.039,0x696f6e,4)
    }
    if(Math.abs(t+1)<118){
     segment(M,h,z,.068,rail,.82);segment(M,h,z,.047,rail,.48);
     M.rod(h,[h[0],h[1]+.87,h[2]],.07,rail,5);
     M.contact?.edge(h,z,.082,.88,'bridge')
    }
   }
   const A=pt(k*gap,t),B=pt(k*gap,u);
   S.contact?.edge(A,B,.059,Math.max(.1,pt(k*gap,t,Math.abs(t+1)<12?-.94:.139,true)[1]-A[1]),'retaining')
  }
 }
 // Pedestrian decks, fascia, kerb rails and balustrades over the underpass.
 for(let i=4590;i<4630;i+=2){
  const a=r.at(i),q=r.at(i+2),A=width(i),B=width(i+2);
  const k1=at(a,A.l-2.8,-.92),k2=at(q,B.l-2.8,-.92),k3=at(q,B.r+2.8,-.92),k4=at(a,A.r+2.8,-.92);
  // The underside uses the two-sided solid material. A second reversed
  // copy was exactly coincident with it under the road.
  S.quad(k1,k2,k3,k4,0x5b6062);
  for(const k of [-1,1]){
   const d=k<0?A.l:A.r,e=k<0?B.l:B.r;
   const left=at(a,d+.03*k,.119),right=at(q,e+.03*k,.119);
   const U=at(a,d+2.8*k,.119),V=at(q,e+2.8*k,.119);
   b.sidewalk.quad(...(k<0?[U,left,right,V]:[left,U,V,right]),ice?0xced8dc:0xb9b5ab,[0,0,1,.66],[0,1,0]);
   const l=k<0?k1:k4,m=k<0?k2:k3;
   if(k>0)S.quad(l,m,V,U,grey);else S.quad(m,l,U,V,grey);
   for(const h of [.28,.66,1.095])segment(M,U,V,h===1.095?.062:.034,rail,h);
   for(const f of [0,.25,.5,.75]){
    const c=U.map((v,i)=>mix(v,V[i],f));
    M.rod(c,[c[0],c[1]+1.13,c[2]],f?.024:.059,rail,5)
   }
   M.contact?.edge(U,V,.061,1.14,'parapet');
   const u=at(a,d+.33*k,.113),v=at(q,e+.33*k,.113);
   segment(M,u,v,.105,0x91999e,.57);M.rod(u,[u[0],u[1]+.66,u[2]],.071,rail,5);
   M.contact?.edge(u,v,.095,.64,'rail')
  }
 }
 for(const k of [-1,1]){
  for(const d of [27,55,83,111]){
   const base=pt(0,d*k,.12),top=base.slice();top[1]+=8.47;
   M.rod(base,top,.139,rail,7,.079);
   for(const sign of [-1,1]){
    const l=pt(sign*2.73,d*k,8.98);M.rod(top,l,.045,rail);
    S.box(axis(...l,Math.atan2(c,s)),0,-.16,0,.97,.17,.32,0x45484b)
   }
  }
 }
 for(const t of [-7,0,7]){
  const [x,z]=xy(0,t),p=axis(x,bottom(r.past(x,z),t),z,Math.atan2(c,s)),H=r.past(x,z).y-p.y-.83;
  S.box(p,0,0,0,1.54,H,1.58,grey);S.box(p,0,H-.59,0,4.36,.64,1.91,grey);
  S.contact?.box(x,p.y,z,p.h,1.54,1.58,H,'pier');
  // Only the concrete cap; the route below keeps its full clearance.
  S.contact?.box(x,p.y+H-.59,z,p.h,4.36,1.91,.64,'pier-cap',0)
 }
 // OSM 135236957, 194905704, 645157815, 194905705, 645157817/818.
 // Four separate upper crossings. Stop bars precede the two inbound
 // ones only. Guide dashes end before the pedestrian stripes.
 const feeders=[
  [[-16413.41,-13262.09],[-16473.39,-13241.21],[-16489.53,-13235.59]],
  [[-16489.53,-13235.59],[-16508.62,-13229.39],[-16574.34,-13206.75],[-16620.59,-13191.3]],
  [[-16641.25,-13127.56],[-16510.43,-13173.29],[-16481.77,-13183.3],[-16470.71,-13186.5]],
  [[-16470.71,-13186.5],[-16455.06,-13192.48],[-16427.98,-13202.82],[-16421.52,-13205.29],[-16408.46,-13210.27],[-16385.94,-13218.88]]
 ];
 // Footway bearings on the four upper arms, OSM 657268546,
 // 657268544, 561523746 and 657268547. Keep stop bars square to the
 // traffic axis even when the pedestrian line is oblique.
 const walks=[
  [[-16472,-13238.04],[-16475.52,-13246.06]],
  [[-16507.02,-13224.52],[-16511.48,-13238.08]],
  [[-16478.83,-13175.75],[-16484.67,-13190.75]],
  [[-16452.6,-13186.02],[-16457.47,-13198.79]]
 ];
 for(let i=0;i<feeders.length;i++){
  const path=feeders[i],inbound=i%2===0,j=inbound?path.length-2:1;
  const [from,to]=walks[i],x=path[j+1][0]-path[j-1][0],z=path[j+1][1]-path[j-1][1];
  const a=to[0]-from[0],v=to[1]-from[1],slope=(a*x+v*z)/(v*x-a*z);
  const point=streetFrame(world,path[j],path[j-1],path[j+1],.039);
  for(let k=0;k<11;k++){
   const l=(k-5.5)*6.18/11+.021,r=(k-4.5)*6.18/11-.021;
   const P=(u,d)=>point(u+slope*d,d);
   b.paint.quad(P(-1.62,l),P(-1.62,r),P(1.62,r),P(1.62,l),ice||k%2?white:0xd9bf6e,undefined,[0,1,0])
  }
  if(inbound)b.paint.quad(point(-2.85,-3.09),point(-2.85,3.09),point(-2.48,3.09),point(-2.48,-3.09),white,undefined,[0,1,0]);
  const approach=inbound?path.slice(0,-1).reverse():path.slice(1);
  sideLine(world,b.paint,approach,0,65,white,true,4.2,.047)
 }
}
