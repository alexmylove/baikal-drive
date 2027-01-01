// Wheel junction to the first bend above no.125, local S286.
// Uphill metres are relative to 72000. The four lower cars still use
// the old tangent. The first four fits use the existing tiled apron. The others use
// the sampled verge heights. Dry and snow share the same supports.
// These are occupancy samples, not identities or permanent bays.
import {parkingRows} from './vehicle-park.js';
import {quayCar} from './quay-parked.js';
import {at} from './mesh.js';

const row=[
 [71984.2,-0.27,0.015,2,11,4.61898,-0.00078,-0.04421],
 [71989.8,-0.275,-0.012,3,9,4.61947,0.00067,-0.04354],
 [71995.2,-0.32,0.014,3,5,4.62199,-0.00043,-0.04017],
 [72000.55,-0.075,-0.01,2,10,4.60765,0.00059,-0.05937],
 [11.3,-4.88,0.011,4,4,4.57491,0.03558,0.01924],
 [17.45,-4.86,-3.14,3,2,4.76975,-0.04241,-0.03466],
 [23.36,-4.875,3.126,3,3,5.10745,-0.07545,-0.04155],
 [32.12,-4.92,0,1,5,5.89899,0.11986,0.05318],
 [37.37,-4.69,0.004,1,1,6.50919,0.11905,0.03782],
 [42.64,-4.67,3.14159,3,7,7.08751,-0.08449,-0.01621],
 [65.88,-4.635,3.14159,1,1,8.90367,-0.01765,-0.00647],
 [95.12,4.89,0.04,3,0,8.78983,0.02586,-0.08741],
 [100.75,4.82,0.017,1,5,8.95118,0.02676,-0.08193]
];

export function forecourt(world,b,g,road){
 // Decorative mullions are inside the two bay contacts.
 const S=b.solid,M=Object.create(b.metal,{contact:{value:null}}),snow=world.winter;
 // Use the existing local fleet batches and a single contact per car,
 // recovered from the same shade quad by TerrainContact.
 parkingRows(g,world.route,[],snow,b,world,[],[],(r,cars,w,group,palette,uv)=>{
  cars.metal=M;
  cars.quayRoofs=[];
  for(let i=0;i<row.length;i++){
   const [m,d,a,k,c,y,grade,bank]=row[i],q=road(m,d,m>71000);
   q.y=y+.004;
   quayCar(cars,[q.x,q.y,q.z],q.h+a,grade,bank,k,palette[c],i%5,uv);
   fittings(M,q,a,k,grade,bank)
  }
 });

 // Two glazed raised bays behind the existing iron fence, 2026.
 // Roof folds and timber stay in the obstacle footprint at walking height.
 const dark=0x332c2c,frame=0xdedbd0,red=snow?0xe5e9ef:0x783c32;
 for(const [m,d] of [[35.35,9.37],[39.86,9.37]]){
  const q=road(m,d);
  const p=(u,v,h)=>at(q,h,v,u);
  S.box(q,0,-.7,0,4.05,1.32,3.98,0x93654b);
  S.contact?.box(...at(q,0,-.55),q.h,4.05,3.98,2.52,'vera-bay');
  for(const s of [-1,1]){
   const A=p(s*2.08,.56,-2.16),B=p(s*.43,3.595,-2.16);
   S.quad(A,B,p(s*.43,3.595,2.167),p(s*2.08,.56,2.167),red);
   M.rod(A,B,.086,dark,5);
   M.rod(p(s*1.93,.56,-2.19),p(s*.337,3.467,-2.19),.056,frame,5);
   M.rod(p(s*1.245,.56,-2.189),p(s*1.245,1.876,-2.189),.033,frame,4)
  }
  S.quad(p(-.43,3.595,-2.16),p(.43,3.595,-2.16),p(.43,3.595,2.167),p(-.43,3.595,2.167),red);
  for(const f of [-2.143,2.146]){
   b.glass.quad(p(-2.04,.562,f),p(2.04,.562,f),p(.417,3.57,f),p(-.417,3.57,f),0x445157);
   M.rod(p(0,.61,f-.033),p(0,3.56,f-.033),.044,frame,4);
   for(const y of [.694,1.688,2.618]){
    const a=2.004-(y-.562)*.538;
    M.rod(p(-a,y,f-.033),p(a,y,f-.033),.044,frame,4)
   }
  }
 }

 // Low light-coloured service room and its dark hood on the right
 // behind the fence. No new opening in the pedestrian entrance.
 const o=road(84.3,8.5);
 S.box(o,0,-.64,0,4.1,3.08,3.2,0xdedbd1);
 S.contact?.box(...at(o,0,-.55),o.h,4.1,3.2,2.54,'vera-utility');
 S.box(o,0,2.419,0,4.36,.174,3.56,snow?0xe5e9ed:0x493932);
 M.box(o,-.192,2.584,.388,1.092,.879,1.169,0x382f2a);
 M.box(o,-.192,3.455,.388,1.27,.094,1.33,snow?frame:dark);
 for(const u of [-.29,.9])M.box(o,-2.077,.072,u,.048,2.315,.054,0x5b5048);
 for(const h of [.194,1.836])M.box(o,-2.098,h,-.224,.043,.061,.17,dark)
}

// Short fittings live in the sector's existing opaque batch. The shade
// reserves the car as one body, including luggage rails and wheel trim.
function fittings(M,q,turn,style,grade,bank){
 const s=Math.sin(turn),c=Math.cos(turn),point=(x,y,z)=>at(q,c*x+s*z,y+grade*z+bank*x,c*z-s*x);
 const [L,W,,B]=style===4?[2.36,.949,2.036,1.126]:style===3?[2.31,.936,1.82,1.054]:
  style===2?[2.23,.876,1.571,.951]:[2.18,.887,1.482,.893];
 const black=0x1c2023,chrome=0x9ca5a3;
 for(const f of [-1,1]){
  const face=(x,y,off=0)=>point(x,y,f*(L+.018+off-(y-.407)*(f<0?.075:.1)/(B-.407)));
  const panel=(x1,x2,y,h,col,a)=>M.quad(face(x1,y,a),face(x2,y,a),face(x2,y+h,a),face(x1,y+h,a),col);
  panel(-W*.86,W*.86,.34,.07,black,.003);
  panel(-W*.68,W*.68,.413,.023,chrome,.005);
  if(f>0){
   panel(-.41,.41,B-.312,.183,black,.006);
   for(let j=0;j<3;j++)panel(-.391,.391,B-.294+j*.055,.015,chrome,.011)
  }else{
   panel(-.487,.487,B-.236,.034,black,.007);
   panel(-.313,.313,B-.183,.025,chrome,.009)
  }
  for(const a of [-1,1]){
   const u=a*(W-.31),col=f>0?0xcad3d6:0x9c2020;
   panel(u-a*.167,u+a*.159,B-.306,.175,col,.008);
   panel(u-a*.148,u+a*.078,B-.248,.041,0xe2dfd2,.013);
   panel(u-.101,u+.101,.452,.038,f>0?black:0x8e2821,.01);
   const p=(z,y)=>point(a*(W+.014-.023*(y-.407)/(B-.407)),y,z*f);
   M.quad(p(L-.385,B-.293),p(L-.202,B-.293),p(L-.202,B-.124),p(L-.385,B-.179),col)
  }
 }
 for(const a of [-1,1]){
  const p=(z,y)=>point(a*(W+.006-.023*(y-.407)/(B-.407)),y,z);
  M.quad(p(-1.04,.389),p(1.04,.389),p(1.04,.433),p(-1.04,.433),black);
  M.quad(p(-.299,.427),p(-.277,.427),p(-.277,B-.018),p(-.299,B-.018),0x363941);
  for(const f of [-1,1]){
   const y=style>=3?.352:.312,z=f*L*.625;
   const rim=t=>point(a*(W+.033),y+.004+Math.sin(t)*y*.201,z+Math.cos(t)*y*.201);
   for(let k=0;k<6;k++)M.tri(rim(k*1.0472),rim((k+1)*1.0472),point(a*(W+.034),y+.004,z),0x353a41)
  }
 }
}
