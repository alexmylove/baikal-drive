// The crossing follows OSM 1408519240 and 677866910. Lane tapers are
// interpolated between mapped approaches, not a second navigation graph.
export function plazaMarkings(world,b){
 const white=world.winter?0xc1bdb1:0xeee9d9,yellow=world.winter?0xc6b98b:0xf4d876;
 function paint(x,z,u,v,width,color=white,dashed=false){
  const len=Math.hypot(u-x,v-z),dx=(u-x)/len,dz=(v-z)/len;
  function point(t,w){
   const X=x+dx*t+dz*w,Z=z+dz*t-dx*w;
   return [X,world.paving(X,Z)+.029,Z];
  }
  for(let t=0;t<len;t+=dashed?6:1.4){
   const end=Math.min(len,t+(dashed?2.45:1.4)),w=width/2;
   b.paint.quad(point(t,-w),point(end,-w),point(end,w),point(t,w),color,undefined,[0,1,0]);
  }
 }
 function zebra(x,z,u,v,n){
  for(let i=0;i<2*n;i++){
   const t=i/(2*n),q=(i+1)/(2*n);
   paint(x+t*(u-x),z+t*(v-z),x+q*(u-x),z+q*(v-z),5.2,i%2?white:yellow);
  }
 }
 zebra(-18345.08,-15495.75,-18342.1,-15470.42,25);
 zebra(-18444.88,-15504.73,-18442.59,-15492.08,13);
 for(const offset of [-6.6,-3.3,0]){
  paint(-18422,-15495.3+offset,-18349,-15483.3+offset,.135,white,true);
  paint(-18338,-15483.3+offset,-18270,-15500+offset,.135,white,true);
 }
 for(const offset of [2.35,5.7]){
  paint(-18351,-15481.2+offset,-18402,-15463.1+offset,.14,white,true);
  paint(-18336,-15481.2+offset,-18295,-15474.4+offset,.14,white,true);
  paint(-18295,-15474.4+offset,-18272,-15453+offset,.14,white,true);
 }
}
