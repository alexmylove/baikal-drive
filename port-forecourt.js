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
   cars.parkingRow=i<4?"wheel-apron":i<11?"wheel-hill-left":"wheel-hill-right";
   const [m,d,a,k,c,y,grade,bank]=row[i],q=road(m,d,m>71000);
   q.y=y+.004;
   quayCar(cars,[q.x,q.y,q.z],q.h+a,grade,bank,k,palette[c],i%5,uv);
  }
  // 2026 panorama occupancy at the right picnic turnout before the hotel.
  // Nose-in on the existing dry verge, not new permanent bays or vehicle identities.
  // Plan fits from forward/reverse views; each slope is fitted to the actual tire support.
  cars.parkingRow="picnic-turnout";
  for(const [x,y,z,h,grade,bank,style,tint] of [
   [22988.687,16.667255,34349.918,3.135482,-0.050514,-0.042488,3,0xc2c7c7],
   [22982.537,16.427289,34349.279,3.015482,-0.048759,-0.049698,1,0x87554c],
   [22976.500,16.080189,34350.500,3.135482,-0.039482,-0.047096,2,0x536e87]
  ])quayCar(cars,[x,y,z],h,grade,bank,style,tint,0,uv);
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

