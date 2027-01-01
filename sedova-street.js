// Painted lane guides follow the directed Sedova slip lanes from OSM.
// Keep scene props off the 3-lane merge and the smaller exit at the fork.
import {sideLine,directionArrow,streetFrame,crossing} from './city-markings.js';
import {ShapeUtils,Vector2} from 'three';
import {axis,at,quadRoad} from './mesh.js';
import {sedovaProfile} from './sedova-profile.js';
import {desktopTier} from './desktop-quality.js';
import {trimSedovaWalks,sedovaDecor} from './city-junction-clearance.js';
const alignments={"107839501":[[-16389.16,-12772.09],[-16380.94,-12766.06]],"107839502":[[-16346.5,-12770.16],[-16363.15,-12767.09],[-16365.95,-12766.83],[-16368.91,-12766.82],[-16372.17,-12767.12],[-16375.52,-12767.44],[-16378.22,-12767.92],[-16381.08,-12768.67],[-16389.16,-12772.09]],"137827351":[[-16346.5,-12770.16],[-16349.5,-12766.69],[-16350.57,-12764.96],[-16351.61,-12763.21],[-16352.58,-12760.19],[-16353.06,-12756.78],[-16352.98,-12753.54],[-16352.27,-12749.74],[-16351.48,-12747.5],[-16350.12,-12744.93],[-16344.86,-12736.59]],"137827855":[[-16344.86,-12736.59],[-16281.88,-12682.2]],"176910392":[[-16281.88,-12682.2],[-16290.48,-12672.8],[-16302.65,-12653.44],[-16303.48,-12652.4],[-16326.62,-12628.21],[-16407,-12532.11],[-16411.84,-12526.59]],"369253415":[[-16271.89,-12691.31],[-16280.77,-12697.9],[-16283.48,-12700.1],[-16286.73,-12703.08],[-16288.77,-12705.41],[-16291.03,-12708.45],[-16293.55,-12711.92],[-16295.85,-12715.59],[-16298.16,-12719.74],[-16300.97,-12725.17],[-16303.09,-12730.01],[-16304.99,-12734.52],[-16310.25,-12748.04],[-16314.41,-12759.42],[-16315.24,-12761.04],[-16316.19,-12762.28],[-16317.75,-12763.98],[-16319.42,-12765.66],[-16321.88,-12767.2],[-16330.43,-12771.87],[-16338.89,-12771.29],[-16343.08,-12770.7],[-16346.5,-12770.16]],"1155972208":[[-16414.91,-12790.78],[-16389.16,-12772.09]],"1157826997":[[-16380.94,-12766.06],[-16344.86,-12736.59]]};
export function sedovaVerge(x,z){
 // Keep only the pool and its mapped paved apron clear of random trunks.
 if(x> -16402&&x< -16351&&z> -12852&&z< -12792&&inPlaza(x,z))return true;
 if(x< -16406||x> -16267||z< -12790||z> -12621)return false;
 const u=x+16344.86,v=z+12736.59,t=.757*u+.654*v;
 if(t> -52&&t<87&&Math.abs(.654*u-.757*v)<6.12)return true;
 return x< -16336&&x> -16394&&z< -12732&&z> -12775||x> -16312&&x< -16280&&z>=-12684
}
export function sedovaPaint(world,b){
 junction(world,b);
 square(world,b);
 sedovaDecor(world,b);
 const color=world.winter?0xb6b09e:0xeae7db;
 const paint=(path,offset,limit,dash=true)=>sideLine(world,b.paint,path,offset,limit,color,dash);
 const a=alignments;
 const [p,q]=a[137827855],road=streetFrame(world,p,p,q);
 // Local x is along the 83.2 m outbound way. The single-lane slip
 // enters from the LEFT of the two Sedova lanes. Carry their centre
 // divider to the right of the new centreline instead of jumping 1.68 m.
 const xy=(u,d)=>{
  const [x,,z]=road(u,d);
  return [x,z]
 };
 const main=[...a[1155972208],...a[107839501].slice(1),
  xy(-22,.61),xy(-16,.69),xy(-10,1.02),xy(-5,1.45),xy(0,1.68),xy(53,1.68)];
 paint(main,0,160);
 const seam=[xy(-14,-3.13),xy(-11,-2.02),xy(-7,-1.64),xy(0,-1.68),xy(53,-1.68)];
 paint(seam,0,68);
 // Continue the solid left edge of the curved link into the straight
 // edge of 137827855. The connecting tangents share a single vertex.
 const border=[...a[137827351].slice(2,-3),xy(-14.2,-5.11),xy(-11.9,-4.03),
  xy(-9.4,-2.64),xy(-6,-1.78),xy(-2,-.94),xy(0,-.87),xy(2,-1.64),xy(6,-2.92),xy(9,-3.04),xy(42,-3.04)];
 paint(border,-1.93,90,false);
 for(const d of [-1.84,1.84]){
  // The link is one painted turn lane, with asphalt on both flanks.
  if(d<0)paint(a[369253415].slice(7,-4),d-.61,69,true);
  paint(a[107839502],d,22,false)
 }
 // Centre the three guides on the outbound leg beyond the slip merge.
 for(const d of [-3.36,0,3.36])directionArrow(b.paint,(u,w)=>road(26+u,d+w),color);
 // 13681747122 on the service exit and 13707561930 on Lopatina
 // have different bearings. The route normal is neither of these.
 // At 13681747122 the sidewalk 1495798089 bends ON the road.
 // Keep stripe edges parallel to traffic and fit each half separately.
 const [prev,node,next]=a[176910392],pt=streetFrame(world,node,prev,next,.039);
 const dx=next[0]-prev[0],dz=next[1]-prev[1];
 function slope(x,z){
  const u=x-node[0],v=z-node[1];
  return (u*dx+v*dz)/(v*dx-u*dz)
 }
 const left=slope(-16285.72,-12670.97),right=slope(-16295.01,-12676.64);
 const P=(u,d)=>pt(u+d*(d<0?left:right),d);
 for(let j=-5;j<5;j++){
  const l=j*.554+.021,h=l+.512;
  b.paint.quad(P(-1.55,l),P(-1.55,h),P(1.55,h),P(1.55,l),world.winter||j%2?color:0xd9bf6e,undefined,[0,1,0])
 }
 // Clip the two existing centre-line quads at 13707561930. Only
 // the two 107 mm end caps at the crossing node are moved.
 const v=b.paint.pos;
 for(let i=0;i<v.length;i+=12){
  for(const k of [0,6]){
   const j=i+k;
   if(Math.abs(v[j]+16306.9)>.08||Math.abs(v[j+2]+12789.1)>.08)continue;
   if(Math.abs(Math.hypot(v[j]-v[j+3],v[j+2]-v[j+5])-.107)>.004)continue;
   for(const a of [j,j+3]){
    const q=i+9-(a-i),f=1.68/Math.hypot(v[q]-v[a],v[q+2]-v[a+2]);
    if(f<1)for(let n=0;n<3;n++)v[a+n]+=(v[q+n]-v[a+n])*f
   }
  }
 }
 // 1496414192 crosses Lopatina on a straight bearing. Give crossing()
 // the normal of the footway, preserving the existing centre and width.
 crossing(world,b.paint,[-16306.9,-12789.1],[0,0],[13.50,-6.07],5.56,2.84,color)
}
// Cross sections of the island inside OSM grass way 80579420. The two
// values on the right are its Sedova boundary and a seam inside the
// paved side road. The nose ends before the joint with 137827855.
const island=[
 [5078,0,0,18.5],[5080,0,0,19.4],[5082,9.4,13.6,24.74],
 [5084,5.5,18.3,25.69],[5086,4.27,19.8,26.56],[5088,0,20.86,27.25],
 [5090,0,21.44,28.1],[5094,0,21.65,28.34],[5098,0,20.47,27.87],
 [5102,0,18.82,26.1],[5106,0,17.1,24.3],[5110,0,15.21,22.3],
 [5114,0,13.4,20.06],[5118,0,11.42,17.93],[5122,0,9.56,15.88],
 [5126,0,7.69,13.74],[5128,0,6.74,12.75],[5130,0,5.77,11.67],
 [5132,0,4.78,10.64],[5134,0,0,9.6],[5136,0,0,8.58],
 [5138,0,0,7.58],[5140,0,0,6.63],[5142,0,0,5.64]
];
function junction(world,b){
 const r=world.route,snow=world.winter,asphalt=snow?0xfefefe:0xd0d1d8;
 // Do not reroute the return traffic through the independent turn
 // lane (369253415). Join all three road surfaces at road height.
 for(let s=5072;s<5182;s+=2){
  const p=r.at(s),q=r.at(s+2),a=sedovaProfile(s),v=sedovaProfile(s+2);
  quadRoad(b.road,p,q,a.c-a.split,a.c,v.c-v.split,v.c,-.008,-.008,asphalt,[-a.split/6.4,s/6.4,0,(s+2)/6.4]);
  if(s<5096||s>=5136)continue;
  const x=a.c-.52,z=v.c-.52;
  b.metal.contact?.edge(at(p,x),at(q,z),.31,.86,'barrier');
  for(const side of [-1,1]){
   const A=x+side*.293,B=z+side*.293;
   b.metal.quad(at(p,A,.46),at(q,B,.46),at(q,B,.792),at(p,A,.792),0x9eaaa9);
   b.metal.quad(at(p,A,.792),at(q,B,.792),at(q,B-side*.17,.805),at(p,A-side*.17,.805),0xc2c6c5)
  }
  if(s%4===0)b.metal.box(p,x,0,0,.132,.78,.145,0x6a6b69)
 }
 // Replace just the two old sidewalk ribbons in this fork. The opposite
 // Sedova pavement, the building-side walk and the underpass stay intact.
 const {pos,idx}=b.sidewalk;
 // At the three-lane return, the mapped sidewalk overlaps the road
 // by up to 1.18 m. Streets already builds the continuous walk and
 // a 0.26 m kerb here. Tuck the second lip under that cap before
 // TerrainContact indexes it. Leave the outside edge and exits alone.
 for(let i=0;i<pos.length;i+=3){
  const x=pos[i],z=pos[i+2];
  if(x< -16292||x> -16270||z< -12731||z> -12695)continue;
  const p=r.past(x,z);
  if(p.s<5132||p.s>5180)continue;
  const over=p.d-sedovaProfile(p.s).l;
  if(over<.025||over>1.25)continue;
  pos[i]-=p.rx*(over+.06);
  pos[i+1]-=.018; // Below the existing walk, avoiding coplanar faces.
  pos[i+2]-=p.rz*(over+.06)
 }
 let n=0;
 for(let k=0;k<idx.length;k+=3){
  const a=idx[k]*3,c=idx[k+1]*3,d=idx[k+2]*3;
  const x=(pos[a]+pos[c]+pos[d])/3,z=(pos[a+2]+pos[c+2]+pos[d+2])/3;
  if(x> -16356&&x< -16290&&z> -12780&&z< -12705){
   const t=r.past(x,z);
   if(t.s>5078&&t.s<5138&&t.d>2&&t.d<Math.min(28.8,26.7-(t.s-5102)*.49))continue
  }
  idx[n++]=idx[k];idx[n++]=idx[k+1];idx[n++]=idx[k+2]
 }
 idx.length=n;
 trimSedovaWalks(r,b.sidewalk);
 const edges=([s,L,R,F])=>{
  const w=sedovaProfile(s),p=r.at(s),l=R?L||w.edge:w.edge,u=R||l;
  const rim=Math.min(1.32,(u-l)*.50);
  return {s,p,E:w.edge,l,u,F,i:l+rim,j:u-rim}
 };
 for(let k=1;k<island.length;k++){
  const a=edges(island[k-1]),v=edges(island[k]);
  const strip=(layer,L,U,level,color)=>{
   if(a[U]-a[L]<.001&&v[U]-v[L]<.001)return;
   quadRoad(layer,a.p,v.p,a[L],a[U],v[L],v[U],level,level,color,[0,a.s/3.9,Math.max(.3,(a[U]-a[L]+v[U]-v[L])*.128),v.s/3.9])
  };
  strip(b.road,'E','l',-.008,asphalt);
  strip(b.road,'u','F',-.008,asphalt);
  const tile=snow?0xe0e2e5:0xdedcda;
  strip(b.sidewalk,'l','i',.118,tile);
  strip(b.sidewalk,'j','u',.118,tile);
  strip(snow?b.snow:b.turf,'i','j',.117,snow?0xd8e2e8:0x9fae76);
  for(const key of ['l','u']){
   if(a.l===a.u&&v.l===v.u||key==='l'&&a.s>=5088&&v.s<=5126)continue;
   const A=a[key],B=v[key];
   b.solid.quad(at(a.p,A,-.09),at(v.p,B,-.09),at(v.p,B,.119),at(a.p,A,.119),0xa6a6a0);
   quadRoad(b.solid,a.p,v.p,A-.089,A+.089,B-.089,B+.089,.124,.124,snow?0xe4e6ea:0xbcbab3)
  }
 }
}

// Ploshchad 50 let SSSR. Pool 101122954, point 7259871436, walk 1495797974.
// Local metres, east and south. Keep the re-entrant corners by the stele.
const basin=[[1.92,24.07],[-15.12,-16.26],[-7.82,-21.91],[25.21,7.78],
 [18.8,12.22],[18.61,8.51],[14.02,12.48],[7.9,7.71],[10.44,15.31],
 [5.31,18.07],[9.21,19.02]];
const apron=[[-16.79,-27.28],[28.67,6.45],[23.07,20.19],[-3.48,31.04],
 [-21.18,-13.31],[-18.94,-20.44]];
function inside(points,x,z){
 let yes=false;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [a,b]=points[i],[c,d]=points[j];
  if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))yes=!yes
 }
 return yes
}
function inPlaza(x,z){return inside(apron,x+16380,z+12824)}
function square(world,b){
 const S=b.solid,snow=world.winter,X=-16380,Z=-12824;
 const floor=(batch,points,verts,color,voids=[])=>{
  const uv=([x,y,z])=>[(x-X)*.25,(z-Z)*.25];
  const path=ring=>ring.map(([x,z])=>new Vector2(x,z));
  for(const [i,j,k] of ShapeUtils.triangulateShape(path(points),voids.map(path))){
   const a=verts[i],c=verts[k],d=verts[j];
   batch.tri(a,c,d,color,[...uv(a),...uv(c),...uv(d)])
  }
 };
 // The paved apron blends back into the existing walk. Keep the water
 // level horizontal even where adjacent surfaces have different grades.
 const height=world.route.at(5028).y+.24;
 const positions=apron.map(([x,z])=>[X+x,world.paving(X+x,Z+z)+.086,Z+z]);
 // The kerb separates the dry apron from the pool. Without a real
 // hole, the plaza's inclined pavement also ran straight under/through the
 // level pool. Align the dry inner edge with the existing kerb lip.
 const poolEdge=basin.map(([x,z])=>[X+x,height+.135,Z+z]);
 floor(b.sidewalk,apron,positions.concat(poolEdge),snow?0xe1e5eb:0xd7c2ae,[basin]);
 const point=([x,z])=>[X+x,height,Z+z];
 floor(snow?b.snow:b.glass,basin,basin.map(point),snow?0xe5ebf0:0x536e76);
 const top=height+.19;
 for(let i=0;i<basin.length;i++){
  const [x,z]=basin[i],[u,v]=basin[(i+1)%basin.length],L=Math.hypot(u-x,v-z);
  const p=axis(X+(x+u)/2,top,Z+(z+v)/2,Math.atan2(v-z,u-x));
  S.box(p,0,-1.15,0,L+.085,1.1,.37,0xa38572);
  S.box(p,0,-.05,0,L+.115,.075,.46,snow?0xdee4e8:0xdcbb97);
  S.contact?.edge(at(p,-L*.5,-.86),at(p,L*.5,-.86),.205,.9,'fountain-rim')
 }
 // The three granite shafts stand on the dry tongue of the basin.
 const center=axis(X+13.63,height-.46,Z+16.62,-.57);
 S.contact?.circle(center.x,center.y-.35,center.z,1.33,16.3,'square-stele');
 for(let k=0;k<3;k++){
  const p=axis(center.x,center.y,center.z,center.h+k*2*Math.PI/3);
  const h=[15.75,13.42,11.48][k],g=[0x99827b,0x88716b,0xa48d82][k];
  const pt=(x,v,z)=>at(p,x,v,z);
  S.box(p,0,-.33,.57,1.19,h-1.93,1.34,g);
  // Recess lines on the street-facing stone courses only.
  for(let y=4.46;y<h-2.27;y+=1.04){
   const line=(x,z,u,v)=>S.quad(pt(x,y,z),pt(x,y+.024,z),pt(u,y+.024,v),pt(u,y,v),0x6a554e);
   line(-.595,1.251,.595,1.251);
   for(const d of [-1,1])line(d*.606,.775+d*.465,d*.606,.775-d*.465);
  }
  // From the square the skyline has one thin central point, a broad
  // shoulder and a lower bevel. Keep the three original support plans.
  const section=(w,front,back,y)=>[
   pt(-w,y,front),pt(w,y,front),pt(w,y,back),pt(-w,y,back)
  ];
  const foot=section(.595,1.24,-.1,h-2.26);
  const crown=k===0?section(.124,.247,-.008,h):
   k===1?section(.595,1.025,-.1,h):section(.284,.172,-.1,h);
  const join=(lo,hi,tone)=>{
   for(let i=0;i<4;i++){
    const j=(i+1)%4;
    S.quad(lo[j],lo[i],hi[i],hi[j],tone)
   }
  };
  // Match the granite courses below, without overlaying coplanar strips.
  const slice=y=>foot.map((a,i)=>a.map((u,j)=>u+(crown[i][j]-u)*(y-h+2.26)/2.26));
  let row=foot;
  for(let y=4.46+1.04*Math.ceil((h-2.26-4.46)/1.04);y<h-.024;y+=1.04){
   const edge=slice(y),next=slice(y+.024);
   join(row,edge,g);
   join(edge,next,0x6a554e);
   row=next
  }
  join(row,crown,g);
  S.quad(crown[0],crown[3],crown[2],crown[1],g)
 }
 // The collar alternates three light inscription panels and three dark
 // reliefs. Only model the silhouette and recesses, without lettering.
 const bottom=2.16,topY=3.56,R=2.08;
 S.rod(at(center,0,bottom),at(center,0,topY),R,0x796c63,24);
 const rim=(i,y)=>at(center,R*Math.sin(i*Math.PI/12),y,R*Math.cos(i*Math.PI/12));
 for(let i=0;i<24;i++){
  S.tri(at(center,0,topY),rim(i+1,topY),rim(i,topY),0x998a7e);
  S.tri(at(center,0,bottom),rim(i,bottom),rim(i+1,bottom),0x554841,undefined,[0,-1,0]);
 }
 for(let k=0;k<6;k++){
  const p=axis(center.x,center.y,center.z,center.h+k*Math.PI/3);
  if(k%2===0){
   S.box(p,0,2.27,2.023,1.66,1.18,.178,0xb1a296);
   S.box(p,0,2.32,2.108,1.56,1.08,.04,0x82766c);
   continue
  }
  const point=(i,r,z)=>{
   const a=i*Math.PI/6;
   // The dark angular surround steps out around a circular centre.
   if(r===.393)r/=(Math.abs(Math.cos(a))+Math.abs(Math.sin(a)));
   return at(p,r*Math.cos(a),2.86+r*Math.sin(a),z)
  };
  for(let i=0;i<12;i++){
   const ring=(r,z,u,v,c)=>S.quad(point(i,r,z),point(i,u,v),point(i+1,u,v),point(i+1,r,z),c);
   ring(.614,1.96,.586,2.124,0x342c28);
   ring(.586,2.124,.45,2.177,0x493c34);
   ring(.45,2.177,.393,2.138,0x281f1b);
   ring(.393,2.138,.254,2.192,0x50443d);
   ring(.254,2.192,.21,2.192,0x65544a);
   S.tri(point(0,0,2.223),point(i+1,.21,2.192),point(i,.21,2.192),0x392f2a,undefined,[p.fx,0,p.fz])
  }
 }
 if(snow)return;
 // Forty-eight jets, central nozzle at the mapped point. Crossed lit
 // ribbons keep the spray out of the pole collision pass.
 const jet=(x,z,h,r)=>{
  const a=[X+x,height+.008,Z+z];
  for(const [dx,dz] of [[r,0],[0,r]]){
   const p=(k,t)=>[a[0]+dx*k,a[1]+t,a[2]+dz*k];
   b.lit.quad(p(-.57,0),p(.57,0),p(1,h*.82),p(-1,h*.82),0xa9d5e8);
   b.lit.quad(p(-1,h*.82),p(1,h*.82),p(.28,h),p(-.28,h),0xe2f5f8)
  }
 };
 jet(.73,-.25,13.98,.184);
 // The installer photos show a central nozzle plus a ring of inclined
 // outlets. The outer vertical lines remain; the centre now reads as a
 // crown rather than a second ring of straight luminous poles. Arc
 // dimensions approximate a photographed operating pattern, not a survey.
 const segments=world.mobile||desktopTier>0?4:6;
 for(let i=0;i<15;i++){
  const t=i*2*Math.PI/15,dx=Math.cos(t),dz=Math.sin(t);
  const reach=2.19+.23*Math.cos(t*3),rise=2.45+.32*Math.cos(t*3);
  const vertex=(k,side)=>{
   const u=k/segments,radius=1.48+u*reach,w=.037+.043*u;
   return [X+.73+dx*radius-side*dz*w,height+.024+4*rise*u*(1-u),Z-.25+dz*radius+side*dx*w]
  };
  for(let k=0;k<segments;k++)b.lit.quad(vertex(k,-1),vertex(k,1),vertex(k+1,1),vertex(k+1,-1),
   k*2<segments?0x9cafb9:0xc2d0d5);
 }
 for(let i=0;i<16;i++){
  const t=(i+.5)/16;
  jet(-12.66+t*15.1,-15.48+t*35.26,2.82+1.27*Math.sin(t*Math.PI),.086);
  jet(-7.94+t*29.42,-18.71+t*26.51,2.82+1.27*Math.sin(t*Math.PI),.086)
 }
}
