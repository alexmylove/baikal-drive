// Partizanskaya. Plan from OpenStreetMap contributors (ODbL 1.0).
// Local lake.json ways 302910882–4. The number of steps, widths, vertical
// profile and railing design are estimates, not dimensions from a survey.
import {axis,at,normal,Batch} from './mesh.js';
import {rng} from './route.js';
import {shoreRest,bench,pit} from './shore-rest.js';
import {lakeInformation} from './lake-information.js';
import {villagePoint,hillAt} from './port-road.js';
import {portPlots} from './geo/port-plots.js';

const start=[23089.73,34316.87],bottom=[23095.11,34357.39];
const run=Math.hypot(bottom[0]-start[0],bottom[1]-start[1]);
const direction=Math.atan2(bottom[0]-start[0],start[1]-bottom[1]);
// The last 14 m are shingle, not extra concrete stairs. Stop on the
// dry side of the surveyed bank in both seasons.
const waterLine=axis(start[0],0,start[1],direction);
export const stairLength=run;
export function stairPosition(p){
 const x=p.x-start[0],z=p.z-start[1];
 return {along:x*waterLine.fx+z*waterLine.fz,side:x*waterLine.rx+z*waterLine.rz}
}
export function stairPoint(r,m){
 const [x,,z]=at(waterLine,0,0,m),p=r.past(x,z,72525);
 return {x,z,s:p.s,h:r.surface(x,z,undefined,p.s).height}
}
export function nearCastle(door,p){
 return !!door&&door.s>72490&&door.s<72518&&door.d< -232&&door.d> -274&&
  p.s>72482&&p.s<72572&&p.d< -220&&p.d> -298
}
export function onCastleStairs(p){
 if(p.s<72505||p.s>72545)return false;
 const {along,side}=stairPosition(p);
 return along>=0&&along<=run&&Math.abs(side)<1.17
}
const links=[[[23087.2,34306.01],start],[[23060.69,34337.76],[23078.91,34341.66],bottom]];
// The road continues beyond the goal. These follow OSM 59933172 and
// 590763256. The saved village road, goal and navigation indices stay put.
links.push([[23082.97,34322.87],[23087.2,34306.01],[23095.47,34288.34],[23100.39,34277.8]],
 [[23103.86,34324.74],[23104.99,34316.27],[23104.2,34306.1],[23102.15,34298.58],[23098.42,34292.43],[23095.47,34288.34]]);
const margins=links.flatMap(path=>path.slice(1).map(([x,z],i)=>{
 const [a,c]=path[i],u=x-a,v=z-c;
 return {a,c,u,v,scale:1/(u*u+v*v)}
}));
const newPlots=new Set([302910881,326525339,326525340,326525342,589280854]);
const parcels=portPlots.filter(p=>newPlots.has(p[0])).map(p=>{
 const x=[],z=[];
 for(let i=0;i<p[3].length;i+=2){x.push(p[3][i]);z.push(p[3][i+1])}
 return [Math.min(...x)-1.5,Math.min(...z)-1.5,Math.max(...x)+1.5,Math.max(...z)+1.5]
});

// Keep the existing random sequence by drawing suppressed crowns to the
// empty batch in the caller, including removal of each matching trunk.
export function portClearing(p){
 if(p.x<23052||p.x>23136||p.z<34208||p.z>34374)return false;
 const a=p.x-start[0],d=p.z-start[1];
 if(d> -3&&d<57.8&&Math.abs(a-.13277*d)<4.4)return true;
 for(const [x,z,u,v] of parcels)if(p.x>=x&&p.x<=u&&p.z>=z&&p.z<=v)return true;
 for(const e of margins){
  const u=p.x-e.a,v=p.z-e.c,t=Math.max(0,Math.min(1,(u*e.u+v*e.v)*e.scale));
  if((u-t*e.u)**2+(v-t*e.v)**2<16)return true
 }
 return false
}

// Keep the five plots and stairs in their own tight bounds. Adding them
// to the old S286 mesh would keep the entire village in the frustum
// even when the driver looks away. Share its materials and contact map.
export function portLayer(b){
 const near=Object.create(b);
 for(const k of ['solid','metal']){
  near[k]=new Batch();
  near[k].contact=b[k].contact
 }
 return {
  forPlot:id=>newPlots.has(id)?near:b,
  finish(world,g){
   portAccess(near,world,g);
   near.solid.emit(g,world.mats.solid,true);
   near.metal.emit(g,world.mats.metal,true)
  }
 }
}

function portAccess(b,world,g){
 const S=b.solid,M=b.metal,snow=world.winter;
 const q=axis(start[0],17.734,start[1],direction);
 const span=run/6,going=.36,rise=.174,landing=(span-going*15)/2;
 const rail=0x465159,side=1.145;
 function slab(z,length,h,coat){
  S.box(q,0,h-1.42,z,2.38,1.42,length+.002,coat);
  S.contact?.walkQuad(S,S.idx.length-36);
  // Thin contrasting exposed edge. The top still belongs to the tread.
  S.box(q,0,h-.065,z+length/2,2.38,.056,.016,snow?0xbbc5c6:0x706b63)
 }
 function railSegment(x,z,h,u,v){
  const a=at(q,x,h,z),c=at(q,x,v,u);
  M.contact?.edge(a,c,.052,1.005,'port-stair-rail');
  for(const k of [.48,1])M.rod(at(q,x,h+k,z),at(q,x,v+k,u),k===1?.044:.025,rail,5);
  M.rod(at(q,x,h-.066,z),at(q,x,h+1.02,z),.046,rail,6)
 }
 for(let f=0;f<6;f++){
  const z=f*span,h=-f*15*rise,t=z+landing;
  const concrete=snow?0xcbd1d7:0x9a968f;
  slab(t-landing*(f?1:.5),landing*(f?2:1),h,concrete);
  for(let i=0;i<15;i++)slab(t+(i+.5)*going,going,h-(i+1)*rise,i%3===1?(snow?0xcfd4d9:0x95928e):concrete);
  for(const x of [-side,side]){
   const back=t-landing*(f?2:1);
   railSegment(x,back,h,t,h);
   for(let i=0;i<15;i+=5)
    railSegment(x,t+i*going,h-i*rise,t+(i+5)*going,h-(i+5)*rise)
  }
 }
 // The house is on a bench above the stairs. Cap the coarse terrain
 // grid under its exposed corner with a retaining face and a safety rail.
 // The cap and the stone face share their visual and physical coordinates.
 const edgeX=-4.39,top=.018;
 for(let i=0;i<9;i++){
  const z=10.8+i*2.02,u=z+2.02;
  const p=(x,z,h)=>at(q,x,h,z);
  const h=-((i+1)*.84+5.25);
  const rock=i%2?0xa9a292:0xb1a993;
  b.concrete.quad(p(edgeX,z,h),p(edgeX,u,h),p(edgeX,u,top),p(edgeX,z,top),rock,[0,0,.62,-h/3.2]);
  S.contact?.edge(p(edgeX,z,h),p(edgeX,u,h),.055,top-h,'port-retaining');
  S.quad(p(-10.31,z,top),p(edgeX,z,top),p(edgeX,u,top),p(-10.31,u,top),snow?0xd9dfe4:0x88816c);
  S.contact?.walkQuad(S);
  for(const a of [z,u])if(a===z||i===8){
   M.rod(p(edgeX,a,top),p(edgeX,a,1.08),.049,rail,5);
   S.box(q,edgeX+.033,h,a,.24,top-h,.124,0x8e897e)
  }
  for(const y of [.44,1.04])M.rod(p(edgeX,z,y),p(edgeX,u,y),.043,rail,5);
  M.contact?.edge(p(edgeX,z,top),p(edgeX,u,top),.051,1.04,'port-guard');
  S.box(q,edgeX,.017,z+1.01,.36,.11,2.02,0xc0baac)
 }
 for(const z of [10.8,28.98]){
  const h=z<11?-5.25:-13.03;
  S.box(q,-7.35,h,z,5.92,top-h,.12,0x948e80);
  S.contact?.box(...at(q,-7.35,h,z),q.h,5.92,.12,top-h,'port-retaining')
 }
 const low=-90*rise;
 slab(run-landing*.5,landing,low,snow?0xcbd1d7:0x9a968f);
 for(const x of [-side,side]){
  railSegment(x,run-landing,low,run,low);
  M.rod(at(q,x,low-.066,run),at(q,x,low+1.02,run),.046,rail,6)
 }
 // Compacted footpaths end at the two landings. Sample the 4 m terrain
 // grid used by Scenery. The same heights are used even before tile load.
 const ground=new Map();
 function terrain(x,z){
  const a=Math.floor(x/4)*4,d=Math.floor(z/4)*4,t=(x-a)/4,u=(z-d)/4;
  function vertex(X,Z){
   const key=X*100000+Z;
   if(!ground.has(key))ground.set(key,world.contactGround(X,Z,world.route.past(X,Z)));
   return ground.get(key)
  }
  return t+u<=1?vertex(a,d)*(1-t-u)+vertex(a+4,d)*t+vertex(a,d+4)*u:
   vertex(a+4,d+4)*(t+u-1)+vertex(a+4,d)*(1-u)+vertex(a,d+4)*(1-t)
 }
 // OSM 14093518662 is on the edge of the mapped one-lane street.
 // Keep its chainage and set the posts 0.59 m further onto the verge
 // to leave the full width of the game's wider road clear.
 const turn=villagePoint(world.route,...hillAt(72633.5654));
 const tx=turn.x+4.3*Math.cos(turn.h),tz=turn.z+4.3*Math.sin(turn.h);
 lakeInformation(b,tx,terrain(tx,tz),tz,turn.h,snow,14093518662);
 shingle(S,world,terrain);
 shoreRest(b,g,terrain,snow);
 const gravel=b.gravel,color=snow?0xcbd1d7:0xb19978;
 // Tie the steps to the local rock apron. The signed waterline remains
 // unchanged. There are no additional stairs beyond the surveyed ends.
 for(const [a,end,h] of [[0,-2.62,0],[run,run+3.48,low]]){
  const edge=(x,t)=>{
   const p=at(q,x*(1+.19*t),h,a+(end-a)*t);
   p[1]+=(terrain(p[0],p[2])+.044-p[1])*t;
   if(a>0)p[1]-=.082*t*t;
   return p
  };
  for(let i=0;i<8;i++){
   const k=end>a?1.19:-1.19,u=i/8,v=(i+1)/8;
   gravel.quad(edge(-k,u),edge(k,u),edge(k,v),edge(-k,v),a&&!snow?0x9fb0b4:color,[0,u,1,v],[0,1,0])
  }
 }
 for(let j=0;j<margins.length;j++){
  const {a,c,u,v}=margins[j],length=Math.hypot(u,v),count=Math.ceil(length/.55);
  const piece=(i,k)=>{
   const t=i/count,x=a+t*u-v/length*k,z=c+t*v+u/length*k;
   let y=terrain(x,z)+.047;
   if(j===0)y+=(q.y-y)*Math.max(0,1-(1-t)*length/2.5);
   if(j===2)y+=(q.y+low-y)*Math.max(0,1-(1-t)*length/3.5);
   return [x,y,z]
  };
  const wide=j>=3&&j<6,half=wide?2.77:.85;
  for(let i=0;i<count;i++)for(let k=-half;k<half-.01;k+=half)
   gravel.quad(piece(i,k),piece(i,k+half),piece(i+1,k+half),piece(i+1,k),wide&&!snow?0xad9073:color,[i*.23,k,(i+1)*.23,k+half],[0,1,0])
 }
}

// The municipal notice describes a rocky beach. The pebble clusters are
// illustrative. They share the terrain grid and solid batch, with no new
// material, collider or light. Relief stays below the height of a low kerb.
function shingle(S,world,terrain){
 const rnd=rng(302910883),winter=world.winter;
 const tones=[0x675e57,0x525b60,0x706f69,0x6a6661,0x48494a,0x8c867d,0x7d7772];
 for(let i=0;i<147;i++){
  const s=i<94?72530+rnd()*42:72541+rnd()*17;
  const shore=world.route.at(s),offset=.88+Math.pow(rnd(),i<94?1.6:.85)*14.4;
  const origin=world.route.at(s,shore.bank-offset);
  for(let j=0;j<7;j++){
   const x=origin.x+(rnd()-.5)*3.2,z=origin.z+(rnd()-.5)*3.2;
   const h=terrain(x,z),radius=.059+.204*rnd()**2;
   const angle=rnd()*6.28,ratio=.51+rnd()*.44,tone=tones[Math.floor(rnd()*tones.length)];
   if(h<.064||h>2.36||winter&&radius<.149)continue;
   if(Math.hypot(x-bench.x,z-bench.z)<1.25||Math.hypot(x-pit.x,z-pit.z)<.71)continue;
   const local=stairPosition({x,z});
   if(local.along<run+2.9&&Math.abs(local.side)<2.06)continue;
   const y=h+(winter?.17:.32)*radius,cap=[x,y,z],points=[];
   for(let k=0;k<6;k++){
    const a=angle+k*Math.PI/3,u=x+radius*Math.cos(a),v=z+radius*ratio*Math.sin(a);
    points.push([u,terrain(u,v)-.012,v])
   }
   if(points.some(p=>Math.abs(p[1]-h)>radius*.46+.019))continue;
   for(let k=0;k<6;k++){
    const a=points[(k+1)%6],b=points[k];
    S.tri(a,b,cap,winter&&k%3!==1?0xcad3d8:tone,undefined,normal(a,b,cap))
   }
  }
 }
}
