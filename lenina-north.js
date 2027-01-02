// North end of Lenina. The adjacent 2026 views show a skewed crossing,
// parallel parking, a yellow van and the last trimmed hedge of the park.
// Stock materials only. The precise bay lengths and vehicle mix are estimates.
import {at,quadRoad,roadSign,boardTexture} from './mesh.js';
import {width,rng} from './route.js';
import {directionArrow} from './city-markings.js';
import {birch,bush} from './verge.js';
import {quayCar} from './quay-parked.js';

// The office frontage is set back from the kerb. There is a pedestrian
// access in the hedge at the main flight, and another at the side corner.
export function officeFrontage(b,r,winter){
 const random=rng(87812),metal=0x535f5b;
 // The regular 34 m span is skipped at the crossing. Tie its free
 // ends to the existing signpost and the support beside the north walk.
 const a=r.at(850),u=r.at(848.24),left=width(848.24).l-.934,right=width(850).edge+.57;
 b.metal.rod(at(a,right,3.223),at(a,right,7.237),.057,0x7d817f,6);
 b.metal.rod(at(u,left,-.095),at(u,left,7.237),.095,0x7d817f,7,.065);
 const mid=at(a,0,6.99);
 b.metal.rod(at(u,left,7.15),mid,.015,0x454947,4);
 b.metal.rod(mid,at(a,right,7.15),.015,0x454947,4);
 for(const k of [-.65,.65]){
  const p=at(a,k,6.9),q=at(r.at(867),k,6.56),z=at(r.at(884),k,6.9);
  b.metal.rod(p,q,.012,0x292928,3);
  b.metal.rod(q,z,.012,0x292928,3);
  b.metal.rod(p,at(a,k,7.021),.019,metal,4);
  b.metal.rod(z,at(r.at(884),k,7.015),.019,metal,4)
 }
 for(const [a,end] of [[835.11,844.42],[846.18,864.66],[873.24,893.71]]){
  const n=Math.ceil((end-a)/1.911),step=(end-a)/n;
  for(let i=0;i<n;i++){
   const s=a+i*step,p=r.at(s,11.917),q=r.at(s+step,11.917);
   const v=r.at(s+step*.5,12.338),h=.553+.136*random();
   b.solid.box(v,0,-.298,0,.758,h+.298,step+.071,winter?0x566044:0x566639);
   b.metal.contact?.box(v.x,v.y-.288,v.z,v.h,.758,step+.012,h+.288,'quay-shrub');
   if(winter)b.snow.box(v,0,h-.049,0,.762,.084,step+.033,0xe1e7e9);
   else for(let j=0;j<5;j++)bush(b,at(v,-.192,.047,((j+.5)/5-.5)*step),h+.112,0,random,false);
   b.metal.rod(at(p,0,-.178),at(p,0,.813),.043,metal,5);
   if(i===n-1)b.metal.rod(at(q,0,-.178),at(q,0,.813),.043,metal,5);
   for(const y of [.205,.739])b.metal.rod(at(p,0,y),at(q,0,y),.027,metal,4);
   for(let j=1;j<8;j++){
    const u=r.at(s+step*j/8,11.917);
    b.metal.rod(at(u,0,.205),at(u,0,.739),.013,metal,3)
   }
  }
 }
}

// The entry markings are paint only. Do not construct an island or
// alter the original intersection geometry, priority or signal timing.
export function squareEntry(b,r,group,winter){
 const pole=r.at(902),d=width(902).edge+.57,steel=0x737b7b;
 const main=boardTexture(144,144,c=>{
  c.lineCap='butt';c.lineJoin='miter';c.beginPath();c.arc(72,72,70,0,Math.PI*2);
  c.fillStyle='#f6f6eb';c.fill();c.beginPath();c.arc(72,72,65,0,Math.PI*2);
  c.fillStyle='#1d5595';c.fill();
  c.strokeStyle=c.fillStyle='#faf9e9';c.lineWidth=11;
  c.beginPath();c.moveTo(59,121);c.lineTo(59,39);c.moveTo(59,96);c.lineTo(59,88);c.quadraticCurveTo(59,75,76,75);c.lineTo(103,75);c.stroke();
  for(const [x,y,a,z,u,v] of [[59,17,40,49,78,49],[128,75,97,56,97,94]]){
   c.beginPath();c.moveTo(x,y);c.lineTo(a,z);c.lineTo(u,v);c.closePath();c.fill()
  }
 });
 const stop=boardTexture(192,96,c=>{
  c.fillStyle='#f5f4e9';c.fillRect(0,0,192,96);
  c.strokeStyle='#191e1e';c.lineWidth=5;c.strokeRect(5,5,182,86);
  c.fillStyle='#212424';c.font='bold 62px Arial';c.textAlign='center';c.textBaseline='middle';
  c.fillText('СТОП',96,51,162)
 });
 // Reuse the zebra's signpost rather than adding a second foundation.
 b.metal.rod(at(pole,d,3.226),at(pole,d,6.91),.05,steel,6);
 b.metal.rod(at(pole,d,6.46),at(pole,4.089,6.46),.055,steel,6);
 b.metal.rod(at(pole,d,6.892),at(pole,4.382,6.46),.023,steel,4);
 b.metal.rod(at(pole,4.65,6.46),at(pole,4.65,5.755),.034,steel,5);
 roadSign(group,pole,4.65,5.863,-.081,1.04,1.04,main);
 roadSign(group,pole,d,2.284,-.085,.909,.453,stop);
 for(let i=0;i<5;i++){
  const t=905.941+.663*i,d=-5.58-.084*i;
  const a=at(r.at(t),d,.042),u=at(r.at(t-.252),d-.663,.042),v=at(r.at(t+.252),d-.663,.042);
  b.paint.tri(a,v,u,winter?0xb7b5a7:0xd9d8c8,undefined,[0,1,0])
 }
}

// The gate sits between the two diagonal footpaths. Only the gap on
// the lawn gets a railing. The colonnade, entrance steps and paths stay.
export function instituteEdge(b,r,winter){
 const metal=0x303636,fin=0x505a59;
 const M=Object.assign(Object.create(b.metal),{contact:null});
 const S=Object.assign(Object.create(b.solid),{contact:null});
 const a=927.44,z=942.72,count=7,w=(z-a)/count,offset=11.582;
 for(let j=0;j<count;j++){
  const p=r.at(a+(j+.5)*w,offset);
  const local=(u,y)=>at(p,0,y,u);
  const joining=(u,y,x,h,radius=.018,c=metal)=>M.rod(local(u,y),local(x,h),radius,c,4);
  b.metal.contact?.box(p.x,p.y-.298,p.z,p.h,.294,w+.014,1.98,'institute-fence');
  S.box(p,0,-.331,0,.255,.561,w+.012,0x92867c);
  S.box(p,0,.214,0,.289,.072,w+.012,winter?0xe9eff0:0xc2b5a5);
  for(const x of j===count-1?[-w*.5,w*.5]:[-w*.5]){
   S.box(p,0,.198,x,.117,1.377,.119,metal);
   S.box(p,0,1.51,x,.166,.074,.166,fin);
   M.rod(local(x,1.584),local(x,1.693),.076,fin,5,.013)
  }
  for(const y of [.408,1.231,1.403])joining(-w*.5,y,w*.5,y,.029);
  for(let k=1;k<10;k++){
   const x=(k/10-.5)*w;
   joining(x,.411,x,1.409,.0145);
   if(k%2)M.rod(local(x,1.398),local(x,1.552),.041,metal,4,.004)
  }
  for(const k of [-1,1])for(const side of [-1,1]){
   joining(0,.808+side*.372,k*w*.31,.808,.023);
   joining(k*w*.31,.808,k*w*.39,.808+side*.134,.016,fin);
   joining(k*w*.39,.808+side*.134,k*w*.323,.808+side*.215,.016,fin)
  }
 }
 // The arrow is surface paint. Four existing lanes remain at full width.
 directionArrow(b.paint,(s,d)=>at(r.at(937.76+s),-4.95+d,.032),winter?0xadaea3:0xd9d6c6);
}

// The blanket spacing used by the wire lines misses a support at the
// side street and omits the span after the signal. Tie the two conductors
// to the existing poles and add no pole to the open junction on the left.
export function squareSpan(b,r,s){
 const p=r.at(s),M=b.metal,concrete=0xa4a09a,iron=0x57595a;
 const sleeve=Object.assign(Object.create(M),{contact:null});
 let onArm;
 if(s===986){
  for(const d of [-8.2,7.14]){
   const h=d>0?6.804:6.714;
   sleeve.rod(at(p,d,.188),at(p,d,5.866),d>0?.134:.112,concrete,8,.098);
   sleeve.rod(at(p,d,h),at(p,d,7.357),.071,iron,6);
   M.rod(at(p,d,7.29),at(p,0,7.042),.018,iron,4)
  }
  for(const d of [-.65,.65]){
   const mid=at(r.at(1003),d,6.56);
   M.rod(at(p,d,6.9),mid,.012,0x292928,3);
   M.rod(mid,at(r.at(1020),d,6.9),.012,0x292928,3)
  }
 }else{
  const side=s===1020?-1:1,base=side===1?7.52:-7.45;
  // The left edge is a continuous painted approach. Keep the span
  // supported from one side, with the extra foot clear of the driveway.
  const foot=s===918?r.at(921.49):p;
  if(s===918)M.rod(at(foot,base,-.123),at(foot,base,8.48),.148,concrete,8,.087);
  const tip=at(p,-side*1.03,7.083);
  const root=at(foot,base,7.083);
  onArm=d=>tip.map((v,i)=>v+(root[i]-v)*(d+side*1.03)/(base+side*1.03));
  M.rod(root,tip,.057,iron,6,.037);
  M.rod(at(foot,base,8.372),tip,.018,iron,4);
  M.rod(at(foot,base,6.146),onArm(side*3.48),.035,iron,5)
 }
 for(const d of [-.65,.65]){
  const hi=onArm?onArm(d):at(p,d,7.064),low=at(p,d,6.9);
  const drop=t=>hi.map((v,i)=>v+(low[i]-v)*t);
  M.rod(hi,low,.022,iron,4);
  M.rod(drop(.183),drop(.395),.067,0x5d5144,5)
 }
}

export function northZebra(b,r,winter){
 const count=21,painted=.954;
 const pt=(j,offset)=>{
  const t=(j/count-.5)*1.945+752+offset,p=r.at(t),w=width(t);
  return at(p,w.l+.139+(w.r-w.l-.278)*j/count,.032)
 };
 // Subdivide along the rise at the bend. The original crossing centre,
 // pedestrian navigation and priority rules remain at station 752.
 for(let j=0;j<count;j++){
  const col=winter?(j%2?0xb5ab87:0xb8b8b2):j%2?0xd4ac46:0xd9d8cd;
  for(let k=-2;k<2;k++){
   const a=k*.981,z=a+.981;
   b.paint.quad(pt(j,a),pt(j+painted,a),pt(j+painted,z),pt(j,z),col,undefined,[0,1,0])
  }
 }
}

export function parkEnd(b,r,winter){
 const seed=rng(73845);
 // The birch at 712.78 already has a trunk. The two gaps give access
 // to the park paths and leave the existing tree pit clear.
 for(const [a,end] of [[700.02,711.02],[714.27,724.25],[727.2,732.06]]){
  const n=Math.ceil((end-a)/1.84),step=(end-a)/n;
  for(let i=0;i<n;i++){
   const p=r.at(a+(i+.5)*step,-12.631),h=.683+.062*seed();
   b.solid.box(p,0,-.116,0,.808,h+.116,step+.026,0x59683e);
   b.metal.contact?.box(p.x,p.y-.113,p.z,p.h,.803,step,h+.113,'quay-hedge');
   if(winter)b.snow.box(p,0,h-.028,0,.857,.093,step+.041,0xe0e7e8);
   else for(let j=0;j<4;j++)bush(b,at(p,.336,.068,step*((j+.5)/4-.5)),h+.033*seed(),2,seed,false)
  }
 }
}

export function northBay(b,a,z,s,t,side,winter){
 const right=side>0;
 const institute=right&&s>=926&&t<=950;
 if(!(s>=756&&t<=780||right&&s>=786&&t<=802||institute))return false;
 const e=right?width(s).r:width(s).l,f=right?width(t).r:width(t).l;
 const outward=(x,u)=>x+side*u;
 const strip=(batch,d,g,h,k,c,uv)=>{
  const A=at(a,outward(e,d),h),B=at(a,outward(e,g),k);
  const C=at(z,outward(f,g),k),D=at(z,outward(f,d),h);
  batch.quad(...(right?[A,B,C,D]:[B,A,D,C]),c,uv,[0,1,0])
 };
 if(institute){
  // The mapped tile fan has been trimmed in crossings.js. Keep the
  // asphalt level and carry the footpath behind the recessed kerb.
  strip(b.road,0,2.573,.004,.009,winter?0xe9ebed:0xc9cad0,[0,s/6.4,.402,t/6.4]);
  strip(b.solid,2.551,2.573,-.024,.123,0x8e8d86);
  strip(b.solid,2.573,2.746,.123,.123,winter?0xdadfe2:0xb4b1ac);
  strip(b.sidewalk,2.746,4.442,.123,.119,winter?0xdbe0e6:0xd9d3ca,[0,s/3.9,.435,t/3.9])
 }else{
  // The pre-existing sidewalk triangles remain below the parking apron.
  // Keep the entire blend outside the width() boundary of the moving lanes.
  const apron=winter?0xe1e4e6:0xb7b8bf;
  strip(b.road,0,.241,.004,.142,apron,[0,s/6.4,.04,t/6.4]);
  strip(b.road,.241,2.573,.142,.142,apron,[.04,s/6.4,.402,t/6.4]);
  strip(b.solid,2.546,2.573,.12,.246,0x888781);
  strip(b.solid,2.573,2.74,.246,.246,winter?0xdadfe2:0xb4b1ac);
  strip(b.sidewalk,2.74,4.85,.238,.137,winter?0xdbe0e6:0xc2cbd1,[0,s/3.15,.689,t/3.15]);
 }
 if(s===756||right&&s===786||t===780||right&&t===802||institute&&(s===926||t===950)){
  const first=s===756||right&&s===786||institute&&s===926;
  const p=first?a:z,d=first?e:f;
  b.solid.quad(at(p,d,0),at(p,outward(d,2.575),0),at(p,outward(d,2.575),institute?.123:.142),at(p,d,institute?.121:.006),0x95948c)
 }
 return true
}

export function northParking(r,batches,winter,group,palette,uv,trafficBoard,bulbs,world){
 batches.quayRoofs??=[];
 const contact=batches.metal.contact,b={...batches,physical:contact};
 // Mirror brackets and window frames must not create free-standing poles.
 for(const key of ['metal','solid','concrete'])b[key]=Object.assign(Object.create(batches[key]),{contact:null});
 const cars=[
  [759.45,-1,1,6],[765.17,-1,3,2],[770.73,-1,1,7],[776.62,-1,2,1],
  [759.21,1,2,2],[765.04,1,1,1],[770.82,1,3,6],[776.71,1,1,3],
  [788.81,1,1,4],[794.04,1,2,0],[799.33,1,4,-1],
  [929.08,1,2,2],[934.84,1,1,6],[940.53,1,3,7],[946.87,1,1,0]
 ];
 for(const [i,[s,k,style,color]] of cars.entries()){
  b.parkingRow=s<780?(k<0?"north-left":"north-right"):s<900?"north-mid":"north-far";
  const w=width(s),d=(k>0?w.r:w.l)+k*(1.343+.029*(i%3));
  const p=r.at(s,d),y=p.y+(s>925?.009:.143);
  const grade=(r.at(s+1,d).y-r.at(s-1,d).y)*.5;
  quayCar(b,[p.x,y,p.z],p.h+(k<0?Math.PI:0),grade*k,0,style,color<0?0xdbac36:palette[color],i%5,uv)
 }
 // Three rows on the existing paved square. Work in the row frame so
 // that turning lane widths, plaza edges and stock road heights stay put.
 // Use the ordinary street batches for all 29 static body shells.
 const lot=rng(17429);
 for(const [ss,d,n,hole] of [[875.38,-10.699,11,2],[875.91,-22.469,11,6],[875.31,-28.173,10,8]]){
  b.parkingRow="north-square-"+ss;
  const row=r.at(ss,d);
  for(let i=0;i<n;i++){
   if(i===hole)continue;
   const z=(i+.5-n*.5)*2.75+(lot()-.5)*.084,x=(lot()-.5)*.203;
   const pos=(u,t)=>{
    const p=at(row,u,0,t);
    p[1]=world?.paving?world.paving(p[0],p[2])+.012:r.at(ss+t).y+.033;
    return p
   };
   const dir=lot()<.724?-1:1,angle=dir*Math.PI/2+(lot()-.5)*.047;
   const grade=(pos(x+1.44,z)[1]-pos(x-1.44,z)[1])/2.88;
   const bank=(pos(x,z+1)[1]-pos(x,z-1)[1])*.5;
   const kind=[1,3,2,1,1,2,3,1,4,1,2,1][Math.floor(lot()*12)];
   quayCar(b,pos(x,z),row.h+angle,dir*grade,-dir*bank,kind,palette[Math.floor(lot()*palette.length)],i%5,uv)
  }
 }
 const seed=rng(79646);
 for(const [s,d,h,kind] of [
  [755.27,-15.71,8.514,2],[764.73,-15.77,9.331,1],[772.26,-14.35,8.113,2],
  [779.38,-13.859,7.92,0],[783.47,-13.731,8.63,2],
  [760.45,12.284,7.824,2],[764.22,13.07,8.613,1],[775.03,12.697,9.618,0],
  [780.45,12.43,8.714,2],[790.34,12.941,8.551,0],[796.74,12.75,8.363,2]
 ]){
  const p=r.at(s,d);
  birch(b,[p.x,p.y-.135,p.z],h,kind,seed,true,winter)
 }
}
