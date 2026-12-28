import {mark} from './history-tags.js';
// OSM 1419344939 & 13045118153, both beside Gorkogo Street.
// Cross sections and sculptural details are hand authored approximations.
import {at,axis} from './mesh.js';
import {frame,ball,pin,steps,sign,band,half} from './city-parts.js';

const tau=2*Math.PI;
function lot(world,s,d){
 const p=world.route.at(s,d);
 return axis(p.x,Math.max(world.ground(p.x,p.z),world.paving(p.x,p.z))+.045,p.z,p.h-half)
}
function court(b,p,w,depth,snow,stone=true){
 // Don't bury the garden edge or lay a floating terrace on the highway.
 const h=snow?0xf0f0f3:stone?0xc7bdb0:0xc2bbb1;
 const batch=stone?b.sidewalk:b.gravel;
 batch.quad(at(p,-w/2,-.019,-depth),at(p,w/2,-.019,-depth),at(p,w/2,0),at(p,-w/2,0),h,[0,0,w/3.2,depth/3.2],[0,1,0]);
}
function shrine(world,b,g){
 const p=lot(world,70669.77,-20.806),C=b.solid,M=b.metal;
 const cream=0xf5ebd7,granite=0x9a938b,bronze=0x87602e,gold=0xe0aa33;
 const point=(r,y,a)=>at(p,r*Math.sin(a),y,-r*Math.cos(a));
 const turn=(batch,path,sides=36)=>{
  for(let i=1;i<path.length;i++){
   const [u,h]=path[i-1],[r,y,c]=path[i];
   for(let j=0;j<sides;j++){
    const a=j*tau/sides,d=(j+1)*tau/sides;
    batch.quad(point(u,h,a),point(u,h,d),point(r,y,d),point(r,y,a),c)
   }
  }
 };
 court(b,p,3.54,15.14,world.winter);
 for(const side of [-1,1]){
  C.box(p,side*1.771,-.087,-8.77,.122,.161,11.92,0xb6aea7);
  for(let j=0;j<6;j++){
   const h=world.winter?0xebecee:0x938c7c;
   C.box(p,side*2.9,-.04,-3.52-j*1.91,.236,.332,.244,h);
   if(j<5)M.rod(at(p,side*2.9,.26,-3.52-j*1.91),at(p,side*2.9,.26,-5.43-j*1.91),.035,0x444843,6)
  }
 }
 turn(C,[[2.86,-.38],[2.86,.137,granite],[2.58,.137,0xddd8cd],[2.58,.299,granite],[2.31,.299,0xe8dfce],
  [2.31,.504,granite],[0,.505,0xdedbd2]]);
 turn(C,[[1.164,.484],[1.164,3.67,cream],[0,3.67,cream]]);
 // Open rotunda, mottled stone drums and shaped capitals.
 for(let i=0;i<8;i++){
  const a=(i+.5)*tau/8,base=h=>point(1.919,h,a),j=frame(p,1.919*Math.sin(a),0,-1.919*Math.cos(a),a);
  C.box(j,0,.502,0,.614,.324,.614,0xaaa49c);
  for(let y=0;y<13;y++)C.rod(base(.82+y*.205),base(1.025+y*.205),.193,[0xb8a99b,0xc0b4a1,0xd3c2ac,0xb1aaa3][(y+i*3)%4],12,.19);
  for(const [h,r,R] of [[.785,.321,.236],[.932,.24,.21],[3.3,.21,.286],[3.433,.27,.374]])C.rod(base(h),base(h+.144),r,cream,12,R);
  C.box(j,0,3.576,0,.691,.156,.691,cream)
 }
 for(let i=0;i<8;i++){
  const q=frame(p,0,0,0,i*tau/8);
  C.box(q,0,.552,-1.127,.787,1.992,.116,bronze);
  band(C,q,0,.662,-1.19,.686,1.79,i?0x9b7854:0x492f20);
  if(!i){M.box(q,.215,1.38,-1.207,.065,.279,.05,gold);M.box(q,0,.58,-1.226,.115,1.866,.035,0x603e27)}
  else{
   M.box(q,0,1.212,-1.209,.057,.813,.037,gold);
   M.box(q,0,1.761,-1.209,.428,.059,.044,gold)
  }
 }
 turn(C,[[0,3.704],[2.193,3.704,0xbbad97],[2.42,3.93,cream],[2.42,4.059,0xe7d9c2],[2.29,4.11,cream],
  [2.29,4.432,cream],[2.49,4.58,0xdfd7c8],[2.52,4.73,cream],[1.74,4.85,cream]]);
 const profile=[[2.53,4.708],[2.51,4.796,bronze],[2.32,4.86,gold],[2.08,5.08,0xffcb50],[1.63,5.451,gold],[1.29,5.77,0xe1a833],
  [.837,6.037,0xecbc4a],[.46,6.18,0xedc15b],[.24,6.299,gold],[.154,6.55,gold]];
 turn(M,profile,48);
 for(let j=0;j<24;j++)for(let i=2;i<profile.length;i++){
  const a=j*tau/24;
  M.rod(point(profile[i-1][0],profile[i-1][1]+.014,a),point(profile[i][0],profile[i][1]+.014,a),.017,0x92611c,4)
 }
 ball(M,p,0,6.576,0,.198,gold,12);
 const cross=frame(p,0,0,0,-.416);
 for(const [x,y,z,t] of [[0,6.62,0,7.974],[-.186,7.815,.186,7.815],[-.391,7.49,.391,7.49],[-.255,7.132,.255,6.985]])
  M.rod(at(cross,x,y),at(cross,z,t),.047,0xe2b545,6);
 C.contact?.circle(p.x,p.y-.15,p.z,2.38,4.68,'rotunda');
 pin(world,g,'baikal-chapel','Часовня Байкальской иконы Божией Матери',70670,p,0,6.1,0)
}

// The mapped rectangular footprint is an event stage, not a row of flats.
// The 2018 district paper describes a 2.5 m filigree heart, 7 m overall.
// The open stage, decking and colours are interpretations.
function plaza(world,b,g){
 const p=lot(world,69425.4,-16.8),B=b.solid,M=b.metal;
 const cream=world.winter?0xebeef1:0xaa9b83,iron=0x474549;
 court(b,p,37,11.31,world.winter);
 for(let i=0;i<33;i++){
  const x=i-16;
  b.concrete.box(p,x,-.32,5.08,.998,1.052,10.22,0x948f88);
  B.box(p,x,.732,5.08,1,.08,10.45,world.winter?0xd9dfe6:i%2?0x987657:0x937251)
 }
 steps(b,p,0,-.068,0-.34*5-.18,7.23,1.71,.878,5,world.winter);
 // Open trussed roof, rear windscreen and two stairs.
 B.box(p,0,1.02,9.78,30,4.56,.225,0x3e4950);
 for(let j=0;j<68;j++)B.box(p,(j-33.5)*.436,1.06,9.589,.272,4.514,.24,0x927157);
 for(const d of [1.32,9.41]){
  for(const x of [-14.45,14.45]){
   for(const a of [-.203,.203])M.rod(at(p,x+a,.81,d),at(p,x+a,6,d),.071,iron,6);
   for(let i=0;i<10;i++)M.rod(at(p,x+(i%2?.203:-.203),.84+i*.51,d),at(p,x+(i%2?-.203:.203),1.35+i*.51,d),.034,iron,5)
  }
  for(const a of [-1,1]){
   const pt=(i,h)=>at(p,a*.728*i,7.041+h-.075*i,d);
   for(const h of [0,.479])M.rod(pt(0,h),pt(20,h),.073,iron,6);
   for(let i=0;i<20;i++)M.rod(pt(i,(i%2)*.479),pt(i+1,((i+1)%2)*.479),.036,iron,5);
   if(d===1.32)M.quad(at(p,0,7.516,.955),at(p,a*15.05,5.991,.955),at(p,a*15.05,5.991,9.916),at(p,0,7.516,9.916),world.winter?0xe8ecf1:0x555f66)
  }
 }
 for(const a of [-1,1]){
  const m=frame(p,a*13.4,0,-.147);
  steps(b,m,0,-.061,-1.7,2.4,1.7,.87,5,world.winter);
  for(const x of [-1.22,1.22])M.rod(at(m,x,1.04,-1.72),at(m,x,1.829,0),.044,iron,5);
  for(const d of [0,1])B.box(p,a*(9.53-d*4.696),-.127,-4.76,.292,.59,.274,cream)
 }
 sign(g,p,0,3.257,9.39,14.78,2.14,'Л И С Т В Я Н К А','#f7eed6','','600 100px Arial');
 mark(b,'lake-heart',()=>{const q=lot(world,69410.54,-13.02);
 const h=frame(q,0,0,0,-.51),c=0x924436;
 const path=[[0,.141,0,.78],[.089,1.24,.037,.571],[-.086,2.15,0,.43],[.064,3.16,0,.4],[-.055,3.783,.02,.297],[0,4.654,0,.23]];
 B.box(h,0,-.181,0,2.245,.424,1.92,0x88847b);
 for(let j=1;j<path.length;j++){
  const [x,y,z,r]=path[j-1],[u,v,w,t]=path[j];
  B.rod(at(h,x,y,z),at(h,u,v,w),r,0x674737,12,t);
  for(let i=0;i<9;i++){
   const k=i*tau/9,a=Math.cos(k),l=Math.sin(k);
   B.rod(at(h,x+r*a,y,z+r*l),at(h,u+t*a,v,w+t*l),.057,i%2?0x916b51:0x503b30,4,.023)
  }
 }
 const heart=(t,r,z)=>at(h,r*1.253*Math.sin(t)**3,5.92+r*(13*Math.cos(t)-5*Math.cos(t*2)-2*Math.cos(t*3)-Math.cos(t*4))*.085,z);
 for(let i=0;i<64;i++){
  const a=i*tau/64,k=a+tau/64;
  for(const z of [-.16,.16]){
   for(const r of [.795,1])M.rod(heart(a,r,z),heart(k,r,z),r===1?.061:.037,c,6);
   M.rod(heart(a,i%2?.795:1,z),heart(k,i%2?1:.795,z),.014,0xc79462,4)
  }
  if(i%3===0)M.rod(heart(a,1,-.16),heart(a,1,.16),.027,c,5)
 }
 for(const a of [-1,1]){
  B.rod(at(h,0,3.127,0),at(h,.675*a,4.163,.057),.237,0x704935,8,.159);
  B.rod(at(h,.675*a,4.163,.057),at(h,.633*a,5.024,.031),.159,0x704935,7,.096)
 }
 pin(world,g,'lake-heart','Сердце',69410,q,0,7,0)},g)
}

export const shoreSites=new Set([1419344939,361826643]);
export function lakeMonuments(world,b,g,index){
 if(index===282)mark(b,'baikal-chapel',()=>shrine(world,b,g),g);
 if(index===277)plaza(world,b,g)
}
