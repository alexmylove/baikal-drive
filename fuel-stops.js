// All locations use station metres on the signed route, positive d right.
// Keep the exact surveyed mouths even when the approach to a pump curves.
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const mix=(x,y,t)=>x+t*(y-x);
export const FUEL=7317;
// All stations below are relative to the canopy. Use the same tangent
// arcs for the map, painted arrows and optional assistance on the apron.
// The game has three drive-through lanes between/beside four pump islands.
function ramp(a,b,y0,y1,r){
 const length=b-a,depth=Math.abs(y1-y0);
 const theta=2*Math.atan(depth/(length+Math.sqrt(length*length+depth*(depth-4*r))));
 const tangent=r*Math.sin(theta),offset=r*(1-Math.cos(theta));
 return u=>{
  const x=clamp(u-a,0,length),tail=length-x;
  const y=x<tangent?r-Math.sqrt(r*r-x*x):tail<tangent?
   depth-r+Math.sqrt(r*r-tail*tail):offset+(x-tangent)*Math.tan(theta);
  return y0+Math.sign(y1-y0)*y
 }
}
export function fuelLane(d=63){
 const outside=d>68;
 const entry=ramp(-62,outside?-9.5:-13,1.44,d,outside?8.5:10.4);
 const exit=ramp(15,92,d,1.44,16.5);
 return u=>u<0?entry(u):exit(u)
}
const middle=fuelLane();
export const fuelPath=Array.from({length:155},(_,i)=>[i-62,middle(i-62)]);

function curved(points){
 const out=[points[0]];
 for(let i=1;i<points.length;i++){
  const [s,d,r]=points[i],a=points[i-1],b=points[i+1];
  const toward=(p,l)=>{const x=p[0]-s,y=p[1]-d,f=l/Math.hypot(x,y);return [s+x*f,d+y*f]};
  const u=r?toward(a,r):[s,d],v=r?toward(b,r):u,prev=out.at(-1);
  const n=Math.ceil(Math.hypot(u[0]-prev[0],u[1]-prev[1]));
  for(let j=1;j<=n;j++)out.push([mix(prev[0],u[0],j/n),mix(prev[1],u[1],j/n)]);
  if(!r)continue;
  const count=Math.ceil(r*2.35);
  for(let j=1;j<=count;j++){
   const t=j/count,k=1-t;
   out.push([k*k*u[0]+2*t*k*s+t*t*v[0],k*k*u[1]+2*t*k*d+t*t*v[1]])
  }
 }
 return out
}

export const fuelStops=[
 {s:FUEL,d:63,side:1,name:'Роснефть',entry:7255,exit:7409,osm:3604280174,service:355435452,
  path:fuelPath.map(([x,d])=>[FUEL+x,d])},
 // OSM 295808527 is one-way towards Irkutsk. Enter at the far end
 // and follow the loop back past the shop before rejoining the road.
 {s:54063,d:-97,side:-1,name:'Роснефть №66',entry:54110.9,exit:54013.1,
  osm:6581166570,shop:295808528,service:295808527,dy:3.24,tilt:0,
  shopS:54069.9,shopD:-110.5,shopWidth:13.9,shopDepth:8.7,
  pumpX:7.3,pumpD:4.2,pylon:[54095,-12],sign:[54116,-7.9],
  strips:[
   [4.35,54004.6,54021,54101,54118],[10,54007.4,54019,54103,54115],
   [33,54008,54019,54100.4,54111.8],[66,54008.1,54020,54095.8,54106.7],
   [72,54008.2,54021,54093,54105.4],[78,54008.5,54024,54088,54103.4],
   [84,54009,54032,54080,54100.3],[88,54009.8,54044,54060,54097.2],
   [90,54010.5,54051,54051,54095.8],[97,54015,54051,54051,54089.5],
   [105,54025,54051,54051,54082],[116,54058,54063,54063,54081]],
  path:curved([[54082,2.54],[54111.6,2.54,10.6],[54101,-70,8],[54086,-97,14],
   [54018,-97,10.8],[54014,-84,2],[54013,2.54,10.6],[54040,2.54]])},
 {s:63675,d:-52.27,side:-1,name:'ОМНИ №34',entry:63645.1,exit:63705.2,
  osm:775030478,shop:775030478,service:267940884,dy:1.75,tilt:8/41,
  shopS:63665.7,shopD:-63.4,shopWidth:20.3,shopDepth:8.2,
  pumpX:5.25,pumpD:3.68,pylon:[63634,-11.6],sign:[63656,-7.9],
  strips:[
   [4.35,63636.5,63654.6,63696.9,63714.6],[11,63641.2,63653.6,63699,63710.7],
   [30,63646.8,63659.3,63697,63708.9],[36,63648.5,63661.9,63695,63708],
   [41,63650,63667,63690.3,63706.8],[44,63650.6,63677,63682,63705.4],
   [45,63651,63680,63680,63704.6],[51,63652,63680,63680,63699.9],
   [58,63653,63680,63680,63688],[63,63653,63677,63677,63679],
   [70,63653,63661,63661,63672]],
  path:curved([[63622,2.54],[63644,2.54,10.4],[63661,-55,13.7],[63702,-47,13.6],
   [63705.2,2.54,10.6],[63730,2.54]])}
];
export function nearestFuel(s){
 const [a,b,c]=fuelStops;
 return s<(a.s+b.s)*.5?a:s<(b.s+c.s)*.5?b:c
}
export function serviceArea(s,d){
 if(d> -3.1)return null;
 if(s>53975&&s<54151&&d> -144)return fuelStops[1];
 if(s>63612&&s<63740&&d> -98)return fuelStops[2];
 return null
}
export function serviceLimit(s){
 return s<=53975||s>=54151?80:80+46*smooth(s,53975,54004)*(1-smooth(s,54118,54151))
}
export function pavedAt(v,s,d){
 const strips=v.strips,y=-d;
 if(y<strips[0][0]||y>strips.at(-1)[0])return false;
 let i=1;
 while(y>strips[i][0])i++;
 const a=strips[i-1],b=strips[i],t=(y-a[0])/(b[0]-a[0]);
 if(s<mix(a[1],b[1],t)||s>mix(a[4],b[4],t))return false;
 return s<=mix(a[2],b[2],t)||s>=mix(a[3],b[3],t)
}
export function serviceGrade(r,v,s,d){
 const y=r.raw(s,2);
 return mix(y,r.raw(v.s,2)+v.dy,smooth(-d,5,v===fuelStops[1]?81:40))
}
export function serviceGround(r,s,d,ground){
 const v=serviceArea(s,d);
 if(!v)return ground;
 const t=v===fuelStops[1]?smooth(s,53975,54002)*(1-smooth(s,54118,54151))*(1-smooth(-d,119,144)):
   smooth(s,63612,63632)*(1-smooth(s,63717,63740))*(1-smooth(-d,72,98));
 return mix(ground,serviceGrade(r,v,s,d)-.215,t*smooth(-d,3.1,5.6))
}
export function serviceBuildings(id){return id===295808528||id===775030478}
export function servicePose(r,v,s=v.s,d=v.d,turn=Math.atan(v.tilt)){
 const p=r.at(s,d),h=p.h+turn;
 p.y=serviceGrade(r,v,s,d);
 p.h=h;p.fx=Math.sin(h);p.fz=-Math.cos(h);p.rx=-p.fz;p.rz=p.fx;
 return p
}
export function serviceObstacles(r,v){
 const boxes=[],p=servicePose(r,v);
 const fixed=(a,x,z,len,wid,source)=>boxes.push({fixed:true,x:a.x+a.fx*x+a.rx*z,
  z:a.z+a.fz*x+a.rz*z,y:a.y,h:a.h,wid,len,source});
 for(const x of [-v.pumpX,v.pumpX])for(const d of [-v.pumpD,v.pumpD])fixed(p,x,d,3.99,1.51,'pump');
 const shop=servicePose(r,v,v.shopS,v.shopD);
 fixed(shop,0,0,v.shopWidth,v.shopDepth,v.shop);
 fixed(shop,0,v.shopDepth*.5+.52,3.45,1.04,'shop steps');
 fixed(servicePose(r,v,...v.pylon,0),0,0,1.13,3.74,'pylon');
 fixed(servicePose(r,v,...v.sign,0),0,0,.24,.24,'sign');
 return boxes
}
export function serviceClearing(s,d){
 const v=serviceArea(s,d);
 if(!v)return false;
 return v===fuelStops[1]?s>54000&&s<54121&&d> -120:s>63632&&s<63718&&d> -74
}
export function atPump(s,d){
 const v=nearestFuel(s);
 if(v.side>0)return Math.abs(s-v.s)<18&&d>=51&&d<=75.5;
 const span=v===fuelStops[1]?12:9.5,line=v.d+(s-v.s)*(v===fuelStops[1]?0:8/41);
 return Math.abs(s-v.s)<span&&Math.abs(d-line)<3.15
}

// Cumulative litres at these stations in a complete drive with traffic
// and 24 signals. See qa/physics/consumption.mjs. Interpolating remaining
// fuel captures city stops, gradients and the slower final kilometre.
import {HOTEL,PIER} from './port-road.js';
const stations=[0,7317,10745,16248,22504,30260,38000,47189,54070,56929,63666,66921,71654.5];
// Two engine maps, each sampled in clear summer, rain, storm, clear winter
// and snowfall. Regenerate with qa/physics/consumption.mjs --measure [--sport].
const profiles=[
 [0,0.814,1.099,1.541,1.926,2.455,2.921,3.466,3.942,4.109,4.504,4.656,4.922],
 [0,0.839,1.145,1.581,1.965,2.475,2.943,3.487,3.972,4.139,4.532,4.688,5.006],
 [0,0.813,1.097,1.534,1.92,2.461,2.922,3.466,3.943,4.136,4.526,4.705,5.032],
 [0,0.942,1.291,1.793,2.269,2.903,3.482,4.155,4.758,5.011,5.509,5.734,6.15],
 [0,0.926,1.304,1.806,2.271,2.897,3.487,4.158,4.772,4.996,5.486,5.701,6.109],
 [0,0.882,1.22,1.68,2.105,2.668,3.166,3.746,4.245,4.425,4.848,5.012,5.3],
 [0,0.895,1.214,1.688,2.106,2.674,3.196,3.878,4.45,4.657,5.084,5.274,5.623],
 [0,0.87,1.195,1.623,2.051,2.582,3.069,3.716,4.215,4.412,4.828,5.021,5.371],
 [0,1.009,1.38,1.91,2.426,3.113,3.731,4.446,5.116,5.378,5.914,6.167,6.613],
 [0,1.004,1.428,1.95,2.448,3.106,3.722,4.495,5.246,5.497,6.027,6.277,6.733]
];
export function estimateFuel(s=0,winter=false,wetness=0,snowfall=0,sport=false){
 if(s>=HOTEL-1)return 0;
 let i=1;
 while(i<stations.length-1&&s>stations[i])i++;
 const f=clamp((s-stations[i-1])/(stations[i]-stations[i-1]),0,1);
 const remaining=a=>a.at(-1)-mix(a[i-1],a[i],f);
 const j=winter?3:wetness>.74?1:0;
 const t=winter?snowfall:j?(wetness-.74)/.26:wetness/.74;
 const ix=j+(sport?5:0);
 // The old measurement ends at the pier. Final approach tested at
 // 0.138 L summer and 0.174 L winter. Allow extra for sport and weather.
 const climb=clamp((HOTEL-s)/(HOTEL-PIER),0,1)*(winter?.18:.14)*(sport?1.15:1)*(1+clamp(wetness,0,1)*.06);
 const litres=mix(remaining(profiles[ix]),remaining(profiles[ix+1]),clamp(t,0,1))+climb;
 // The displayed recommendation includes a 20% driving margin and
 // half a litre for idling. It is not a guarantee under full throttle.
 return Math.ceil(10*(litres*1.2+.5))/10
}
