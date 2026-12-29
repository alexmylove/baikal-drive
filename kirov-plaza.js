// OSM contributors, ODbL. One open paved square. The split is a change
// in lane direction, not a raised triangle. Heights come from layOut.
import {sideLine} from './city-markings.js';

export function plazaMarkings(world,b){
 const white=world.winter?0xc1bdb1:0xeee9d9,yellow=world.winter?0xc6b98b:0xf4d876;
 function paint(x,z,u,v,width,color){
  const len=Math.hypot(u-x,v-z),dx=(u-x)/len,dz=(v-z)/len;
  function point(t,w){
   const X=x+dx*t+dz*w,Z=z+dz*t-dx*w;
   return [X,world.paving(X,Z)+.029,Z];
  }
  for(let t=0;t<len;t+=1.4){
   const end=Math.min(len,t+1.4),w=width/2;
   b.paint.quad(point(t,-w),point(end,-w),point(end,w),point(t,w),color,undefined,[0,1,0]);
  }
 }
 function zebra(x,z,u,v,n){
  for(let i=0;i<2*n;i++){
   const t=i/(2*n),q=(i+1)/(2*n);
   paint(x+t*(u-x),z+t*(v-z),x+q*(u-x),z+q*(v-z),5.2,i%2?white:yellow);
  }
 }
 // 1408519240 and 677866910, cropped to the paved part of each footway.
 zebra(-18344.97,-15495.17,-18341.99,-15471.38,24);
 zebra(-18444.72,-15504.32,-18442.69,-15492.46,12);
 const lanes=(path,start,end,d=0)=>sideLine(world,b.paint,path,d,end,white,true,start,.029);
 // 176912173 and 87352870 meet at a shared graph node. Carry each lane
 // divider through the fan instead of converging to the node, and leave
 // the full crossing clear. The four short arms have two lanes apiece.
 lanes([[-18262.36,-15507.04],[-18313,-15490.13],[-18329.46,-15488.18],[-18344.03,-15487.01]],5,80);
 lanes([[-18268.17,-15434.41],[-18271.26,-15448.08],[-18275.6,-15457.37],
  [-18280.87,-15463.89],[-18290.37,-15471.07],[-18304.7,-15476.72],
  [-18329.46,-15481.08],[-18343.15,-15478.35]],6,94);
 lanes([[-18344.03,-15487.01],[-18422.7,-15498.72],[-18434.61,-15499.37]],4,80);
 lanes([[-18343.15,-15478.35],[-18400.6,-15460.6],[-18409.54,-15455.78],
  [-18414.75,-15449.88],[-18417.74,-15442.35],[-18419.15,-15433.13]],4,78);
 // Chkalova 87352876. Four lanes west of the crossing. Direction tags
 // disagree on the counterflow bus lane, so no speculative turn arrows.
 const chkalova=[[-18443.69,-15498.39],[-18459.14,-15495.65],
  [-18462.19,-15494.99],[-18526.42,-15481.12]];
 for(const d of [-3.3,0,3.3])lanes(chkalova,4,80,d)
}
