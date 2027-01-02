import {sedovaProfile,easeSedova} from './sedova-profile.js';
import {PORT,centre,halfWidth,portLevel} from './port-road.js';
import {signedSpeeds,twoLaneTract,roadEdge} from './road-edge.js';
export {roadEdge};
import {lakeParking} from './lake-profile.js';
import {shoreWidth} from './coast-level.js';
import {START,END,tractProfile,onLane} from './tract.js';
import {FUEL,serviceArea,serviceGrade,pavedAt} from './fuel-stops.js';
export {FUEL,fuelLane,fuelPath} from './fuel-stops.js';
export const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
export const mix=(a,b,t)=>a+(b-a)*t;
export const mod=(a,b)=>((a%b)+b)%b;
export const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const smooth=(x,a,b)=>{let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export function rng(seed){let s=seed|0;return ()=>((s=(Math.imul(s,1664525)+1013904223)|0)>>>0)/4294967296}
export const LENGTH=71663.5;
import {HOTEL,TURN,GRAVEL} from './port-road.js';
export const FINISH=HOTEL;
export const CHAPTERS=[
 [0,'Московские ворота','Нижняя Набережная'],[861,'Сквер Кирова','Улица Ленина'],[1635,'Улица Горького','Трамваи на Ленина'],[2320,'130-й квартал','Поворот на Седова'],[2690,'Музыкальный театр','Театр им. Загурского и переход'],[3092,'Советская','Иерусалимская гора'],[3760,'МТЦ «Новый»','Поворот на Байкальскую'],[5549,'Байкальская','Городской проспект'],[7139,'АЗС «Роснефть»','Байкальская · заезд справа'],[7501,'Байкальское кольцо','Третий съезд'],[11329,'Байкальский тракт','Выезд из Иркутска'],[13242,'Молодёжный','К развязке с Дорожной'],[16248,'Раздельные дороги','Спуск по Байкальскому тракту'],[21190,'Поворот на Патроны','Последний раздельный участок'],[22306,'ДНТ «Эвард»','Возвращение встречной полосы'],[30260,'Тайга','Дорога через лес'],[47189,'Тальцы','Подъезд к музею'],[53760,'АЗС · Большая Речка','Роснефть №66 · заезд слева'],[63320,'АЗС «ОМНИ»','ОМНИ №34 · заезд слева'],[64969,'Никола','Исток Ангары'],[68509,'Листвянка','Улица Горького'],[71509,'Причал','Парковка у Байкала'],[TURN-26,'Колесо обозрения','Налево на подъём'],[GRAVEL,'Узкая дорога','Улица Горького'],[FINISH,'Хранитель Байкала','Партизанская, 1']
];
export const roads=[[0,'Нижняя Набережная'],[636,'Улица Ленина'],[2481,'Улица Седова'],[2947,'Улица 25 Октября'],[3142,'Советская улица'],[3817,'Байкальская'],[7536,'Байкальское кольцо'],[7830,'Байкальская'],[10745,'Байкальский тракт'],[56274,'Улица Лытина'],[56916,'Байкальский тракт'],[66921,'Улица Горького']];
export const turns=[[620,'left','На Ленина'],[2430,'keepLeft','Левее к Бабру'],[2480,'keepRight','Правее на Седова'],[2946,'keepLeft','Левее на 25 Октября'],[3142,'straight','На Советскую'],[3817,'right','На Байкальскую'],[5120,'straight','По Байкальской'],[7536,'circle','Третий съезд'],[7828,'right','На Байкальскую'],[10745,'straight','Байкальский тракт'],[66921,'straight','На Горького'],[TURN,'left','На подъём у колеса'],[TURN+51,'right','По улице Горького'],[GRAVEL,'straight','Прямо вдоль берега'],[FINISH,'straight','Хранитель Байкала']];
// The fork at the Babr and the turn onto Sedova are only 50 m apart.
// Both displays must change manoeuvres on the same simulation tick.
export const upcomingTurn=s=>turns.find(t=>t[0]>s-4);
// Width of each carriageway and its divider offset from the measured OSM way.
// Divided streets follow the OSM forward carriageway. Positive local offsets are to the right.
const profiles=[
 [-1000,7.2,7.2,0],[585,7.2,7.2,0],[628,6.9,6.9,0],
 [730,6.9,6.9,0],[760,6.7,3.8,0],[890,6.7,3.8,0],[912,13.2,0,-6.6],
 [1220,13.2,0,-6.6],[1250,10,0,-5],[1290,10,0,-5],[1330,6.9,6.9,0],
 [1660,6.9,6.9,0],[1700,7.2,7.2,-4.75],[1740,7.2,8.8,-4.75],[1770,7.2,8.8,-4.75],
 [1795,7.2,8.05,-4.75],[1966,7.2,8.05,-4.75],[2004,9.12,8,-5.56],[2078,9.12,8,-5.56],
 [2150,9.62,8,-5.56],[2255,9.02,8.95,-5.3],[2353,10.55,10.1,-5],[2381,10.55,10.1,-5],
 [2442,7.2,8.65,-4.13],[2453,7.2,8.65,-4.13],[2484,7.1,10.35,-1.45],[2537,6.85,9.45,-0.18],
 [2554,6.85,9.45,-0.18],[2593,7.35,7.35,0],[2890,7,7,0],[3140,6.9,6.9,0],[3560,6.9,6.9,0],[3680,9.78,6.8,-1.49],[3760,9.78,6.8,-1.49],[3800,7.21,6.81,-.19],[3880,6.8,6.8,0],[4036,6.8,6.8,0],[4100,9.68,6.8,-1.48],[4155,9.68,6.8,-1.48],[4210,6.9,6.9,0],[4584,6.9,6.9,0],[4645,6.9,9.68,1.35],[4710,6.9,9.68,1.35],[4760,6.9,6.9,0],[5000,6.9,6.9,0],[5054,6.95,6.94,-2.29],
 // Baykalskaya. OSM 796676059 keeps three forward lanes past Lisikha.
 // Add the fourth approach lane to the left, preserving the right kerb
 // at +3.25 m through both bus stops and the fuel station entrance.
 [5080,6.95,7.22,-2.9],[5150,10.4,9.98,-5.7],[5190,10.4,10.4,-5.7],[6439,10.4,10.4,-5.7],[6539,10.4,13.4,-7.15],[6669,10.4,13.4,-7.15],[6739,10.4,10.4,-7.15],[7299,10.4,10.4,-7.15],[7339,10.4,7.15,-7.15],[7419,13.55,7.15,-10.3],[7459,13.55,7.15,-10.3],
 [7529,10,0,-5],[7799,10,0,-5],[7839,5.1,0,-2.55],[7899,5.1,0,-2.55],[7954,7.2,7.2,0],[9199.99,7.2,7.2,0],[9239,7.4,7.4,-4.1],[10629,7.4,7.4,-4.1],[10769,8.2,8.2,-5.2],
 [22389,8.2,8.2,-5.2],[22504,4.35,4.35,0],[22594,3.61,3.61,0],
 [53918,3.61,3.61,0],[53975,4.35,4.35,0],[54151,4.35,4.35,0],[54209,3.61,3.61,0],
 [63555,3.61,3.61,0],[63612,4.35,4.35,0],[63740,4.35,4.35,0],[63800,3.61,3.61,0],
 [64489,3.61,3.61,0],[64889,3.9,3.9,0],[67089,3.9,3.9,0],[67489,3.55,3.55,0],[73000,3.55,3.55,0]];
// Signed distance to the ends of the central guardrails. OSM ways
// 369253530, 369253565, 369253740, 369253741, projected onto our road.
function railMargin(s){
 return Math.max(Math.min(s-5137,5592-s),Math.min(s-5639,6416-s),
                 Math.min(s-6453,6496-s),Math.min(s-6527,7447-s))
}
export const baikalRail=s=>railMargin(s)>=0||s>=9214&&s<10639;
export function width(s,shared=false){
 if(s>=5000&&s<=5182)return sedovaProfile(s);
 if(s>=PORT){
  const c=centre(s),w=halfWidth(s);
  return {c,fw:w,back:w,n:1,nb:1,l:c-w,r:c+w,edge:c+w,split:0,park:0,drive:c+w*.47,opposite:c-w*.47}
 }
 if(!shared&&s>=START&&s<END)return tractProfile(s);
 let i=1;while(i<profiles.length-1&&s>profiles[i][0])i++;
 const a=profiles[i-1],b=profiles[i],t=smooth(s,a[0],b[0]),fw=mix(a[1],b[1],t),back=mix(a[2],b[2],t),c=mix(a[3],b[3],t);
 // Keep the opposite lane continuous at gaps in the barrier. The grass
 // island widens where the opposing road curves away before the circle.
 const split=s>5127&&s<7529?
  Math.max(1.05*smooth(railMargin(s),-10,10),12*smooth(s,7417,7449)*(1-smooth(s,7503,7529))):
  smooth(s,9198,9223)*(1-smooth(s,22339,22504))*1.05;
 const park=s>68225?lakeParking(s):0;
 // Lenina at Gorkogo. Keep the lane centres and rail alignment. The
 // right kerb reaches the narrow profile only at the existing corner.
 const r=s>1670&&s<1719?Math.max(c+fw,s<=1706?
  mix(6.2,5.39,(s-1670)/36):mix(5.39,2.45,(s-1706)/13)):c+fw+ringEntryEdge(s), l=c-back-split;
 const n=s>=636&&s<2428?(s<911?2:s<1220.3?4:s<1310.9?3:s<1984?2:3):clamp(Math.round(fw/3.6),1,4);
 const nb=s>=1311&&s<2593?(s>=2479&&s<2556?3:2):Math.round(back/3.6);
 // Taltsy #1355–1371, directly observed pavement and markings.
 // The museum-side stream rejoins before the bus bay. The opposite
 // outer paved strip is NOT another simulated through lane: preserve
 // its original back, nb and opposite values. Widths are estimates.
 if(s>48164&&s<48672){
  const pitch=fw,extra=(pitch-.23*smooth(s,48388,48412))*smooth(s,48164,48218)*(1-smooth(s,48578,48640));
  const leftApron=back*smooth(s,48164,48218)*(1-smooth(s,48610,48672));
  const moving=extra*(1-smooth(s,48404,48482)),edge=r+extra;
  return {l:l-leftApron,r:edge,c,fw:fw+moving,back,n:moving>1.78?2:1,nb,split,park,edge,
   stripePitch:pitch,markedN:extra>1.78?2:1,rightOnly:extra,leftApron,leftTravelEdge:l,
   drive:c+pitch*.5+moving,opposite:c-back*.5}
 }
 // Masterok #914–948. One local climbing lane, using the existing
 // lane pitch as an estimate. Hold the centreline and westbound edge.
 if(s>26782&&s<27824){
  const extra=fw*smooth(s,26782,26806)*(1-smooth(s,27756,27824));
  return {l,r:r+extra,c,fw:fw+extra,back,n:extra>=fw*.5?2:1,nb,split,park,
   edge:r+extra,stripePitch:fw,drive:c+fw*.5+extra,opposite:c-back*.5}
 }
 // 30th Division. The outside pocket ends at the side street. Keep
 // three through lanes for the simulation and use the existing pavement.
 if(s>6304&&s<6468){
  const taper=smooth(s,6304,6340)*(1-smooth(s,6434,6468));
  const rightOnly=s<6434?2.3*taper:0,throughPitch=(fw-2.3*taper)/n;
  // Allow for the long trolley body across the taper. Full paint
  // widths are 2.60, 2.60, 2.90 and 2.30 m within the original 10.40 m.
  const stripePitch=throughPitch-.10*taper;
  return {l,r,c,fw,back,n,nb,split,park,edge:r+park,rightOnly,throughPitch,stripePitch,
   markedN:n+(rightOnly>.5?1:0),pocketBlend:taper,
   drive:mix(r-1.81,c+6.65,taper),opposite:c-split-Math.min(1.91,back*.5)}
 }
 // Target lane for guidance and incoming traffic. Interpolate through lane merges.
 const lane=f=>f-Math.min(f*.5,1.81);
 // Sovetskaya: pavement includes curb space. Interpolate the two streams
 // independently of the integer paint counts and the existing road edges.
 if(s>3124&&s<3846){
  const entry=smooth(s,3124,3164),fork=smooth(s,3694,3744);
  const single=entry*(1-fork),reverse=entry*(1-smooth(s,3798,3846));
  const pocket=fork*(1-smooth(s,3760,3800));
  const outer=l+1.81,stop=1-smooth(Math.abs(s-3749.70),5,34);
  const backLine=mix(c-back*.5,outer,stop);
  const regular=1-single-pocket;
  const drive=c+lane(fw)*regular+fw*(.5*single+.75*pocket);
  const sovietShift=Math.min(fw-3.63,3.56)*regular+fw*.5*pocket;
  // Right-turn apron before the Sovetskaya signal. Keep the two
  // through paths, painted divider and crossing endpoints independent.
  const edge=s>3776&&s<3796?(s<3790?
   mix(7.843,9.99,(s-3776)/14):mix(9.99,7.056,(s-3790)/6)):r+park;
  return {l,r,c,fw,back,n:s>=3152&&s<3708?1:2,nb:s>=3152&&s<3822?1:2,split,park,edge,
   drive,opposite:mix(c-1.91,backLine,reverse),sovietOuter:mix(outer,backLine,reverse),sovietShift}
 }
 return {l,r,c,fw,back,n,nb,split,park,edge:r+park,drive:c+mix(lane(a[1]),lane(b[1]),t),opposite:c-split-Math.min(1.91,back*.5)};
}
// Keep through lanes fixed. Ease the right kerb past the moving
// camera positions #343–345, back to the existing edge before the island.
function ringEntryEdge(s){
 if(s<=7502||s>=7538)return 0;
 return s<7512?1.13*smooth(s,7502,7512):s<7520?1.13+.59*smooth(s,7512,7520):
  s<7530?1.72-.93*smooth(s,7520,7530):.79*(1-smooth(s,7530,7538))
}
export function limit(s){
 if(s>=3690&&s<3790)return 40;
 if(s<10659)return s>7529&&s<7909?40:60;
 for(let i=signedSpeeds.length-1;i>=0;i--)if(s>=signedSpeeds[i][0])return signedSpeeds[i][1];
 return 60;
}
// Baikalskaya, approach to the crossing by Zeon. Approximate #240
// projection. The visual mesh samples this same low, piecewise-linear cap.
export const zeonHump={s:4768.535,step:.15,half:6.48,bevel:.3,levels:[.05,.045,.032,.013,0]};
// Burdakovka school, estimate from #1099. Each lane has its own cap.
export const schoolHump={s:35338.4,offset:1.805,step:.15,half:1.50,bevel:.17,levels:[.045,.040,.027,.011,0]};
function panelRise(profile,s,d){
 const {step,half,bevel,levels}=profile;
 const u=Math.abs(s-profile.s)/step,i=Math.floor(u);
 if(i>=levels.length-1||Math.abs(d)>=half)return 0;
 return Math.min(mix(levels[i],levels[i+1],u-i),levels[0]*(half-Math.abs(d))/bevel)
}
export function gradeNoise(x,z,s){
 return Math.sin(s*.43)*.0024+Math.sin(x*1.35+z*.87)*.0019+Math.sin(s*.057)*.005+Math.sin(2.26*x-1.42*z)*.0011;
}
// Through traffic keeps running lamps on for the whole tract, including Bolshaya Rechka.
export function onTract(s){return s>=10789&&s<=64639}
export function isTown(s){return !onTract(s)||(s>53889&&s<56989)}
export function onCoast(s){return s<592||s>64789}
export function fuelDepth(s){
 // Leave the covered steps (OSM 384512054) at 7229–7249 clear.
 return clamp((s-7251)*1.42,0,90)*clamp((FUEL+99-s)/66,0,1);
}
export function gasAccess(s,d){return s>7251&&s<FUEL+99&&d>=0&&d<=fuelDepth(s)+3.25}
export const fuelSigns=[[-65,8.35,'entry'],[69,26.35,'exitLeft'],[23,45,'exitLeft']];
export const fuelPylon=[-53.5,17];
// Raised grass between the approach and departure. The verge is climbable
// at low speed. All four contacts sample the same outline used by streets.
export const fuelIsland=[
 [-44,6.65,6.81],[-43.7,5.48,7.91],[-42.8,4.59,8.79],[-41.5,4.17,10.31],
 // Leave the asphalt service aisles 355435454 / 677267712 outside the grass.
 [-31,4.17,21.6],[-28,4.17,23.5],[-24,4.17,24.1],[42,4.17,20.7],
 [47,4.17,19.5],[61,4.17,9.86],[62.5,4.23,8.74],[63.42,4.75,8.03],
 [63.92,5.77,7.06],[64,6.34,6.49]
];
export function islandInset(s,d){
 const u=s-FUEL;
 if(u< -44||u>64||d<4||d>35)return -1;
 for(let i=1;i<fuelIsland.length;i++){
  const b=fuelIsland[i];
  if(u>b[0])continue;
  const a=fuelIsland[i-1],f=(u-a[0])/(b[0]-a[0]);
  return Math.min(u+44,64-u,d-mix(a[1],b[1],f),mix(a[2],b[2],f)-d)
 }
 return -1
}
export function zone(s){return roads.findLast(v=>s>=v[0])?.[1]||roads[0][1]}
// Foreground terrain samples the same 80 m bin repeatedly. Reuse only
// the ordered references to the nine immutable route-grid lists. Direct
// replacement keeps the cache strictly bounded at 64 entries per Route.
function nearGridLists(route,k){
 const grid=route.grid;
 let cache=route.nearGridLists;
 if(!cache||cache.grid!==grid||cache.size!==grid.size)
  route.nearGridLists=cache={grid,size:grid.size,slots:new Array(64)};
 const slot=k&63,stored=cache.slots[slot];
 if(stored&&stored.key===k)return stored.lists;
 const lists=[];
 for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
  const a=grid.get(k+u*10000+v);if(a)lists.push(a)
 }
 cache.slots[slot]={key:k,lists};return lists
}
// The original distant cell uses every 24th source sample. Group consecutive
// samples into conservative envelopes; this changes neither the sample set
// nor the order in which the final candidates are consumed.
const farStep=24,farBlock=farStep*16;
function routeEnvelopes(data,count){
 const boxes=[];
 for(let start=0;start<count;start+=farBlock){
  const end=Math.min(start+farBlock,count);let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
  for(let i=start;i<end;i+=farStep){
   const x=data[i*4],z=data[i*4+1];if(!Number.isFinite(x)||!Number.isFinite(z))return null;
   minX=Math.min(minX,x);minZ=Math.min(minZ,z);maxX=Math.max(maxX,x);maxZ=Math.max(maxZ,z)
  }
  boxes.push({start,end,minX,minZ,maxX,maxZ})
 }
 return boxes
}
function envelopeDistance(box,x,z){
 const dx=x<box.minX?box.minX-x:x>box.maxX?x-box.maxX:0;
 const dz=z<box.minZ?box.minZ-z:z>box.maxZ?z-box.maxZ:0;
 return dx**2+dz**2
}
function distantRouteIndices(route,b,X,Z){
 let cache=route.farEnvelopes;
 if(!cache||cache.data!==b||cache.count!==route.count)
  route.farEnvelopes=cache={data:b,count:route.count,boxes:routeEnvelopes(b,route.count)};
 const boxes=cache.boxes;
 if(!boxes?.length||!Number.isFinite(X)||!Number.isFinite(Z))return null;
 // Start with the closest envelope, then prove the minimum by checking
 // every envelope that could improve it. All tested sample distances use
 // the original arithmetic, not an approximate lower bound.
 let closest=null,minBox=Infinity;
 for(const box of boxes){const d=envelopeDistance(box,X,Z);if(d<minBox){closest=box;minBox=d}}
 if(!closest)return null;
 let min=Infinity;
 for(let i=closest.start;i<closest.end;i+=farStep){
  const d=(b[i*4]-X)**2+(b[i*4+1]-Z)**2;if(d<min)min=d
 }
 for(const box of boxes){
  if(box===closest||envelopeDistance(box,X,Z)>min)continue;
  for(let i=box.start;i<box.end;i+=farStep){
   const d=(b[i*4]-X)**2+(b[i*4+1]-Z)**2;if(d<min)min=d
  }
 }
 const m=(Math.sqrt(min)+164)**2,indices=[];
 // The old first-pass growing list, followed by final filtering, is
 // exactly the ascending set of samples within this final threshold.
 for(const box of boxes){
  if(envelopeDistance(box,X,Z)>m)continue;
  for(let i=box.start;i<box.end;i+=farStep)
   if((b[i*4]-X)**2+(b[i*4+1]-Z)**2<=m)indices.push(i)
 }
 return indices
}
// A single terrain tile projects 41 × 41 vertices. Keep the winning sample
// in local scalars instead of capturing mutable state for every projection.
function sampleDistanceSq(data,i,x,z){
 const dx=data[i*4]-x,dz=data[i*4+1]-z;
 return dx*dx+dz*dz
}
export class Route{
 static async load(){
  const [meta,bin,dem]=await Promise.all(['road.json?v=r160-crossing','road.bin','dem.bin'].map((f,i)=>fetch(new URL('geo/'+f,import.meta.url)).then(r=>{if(!r.ok)throw Error(f);return i?r.arrayBuffer():r.json()})));
  return new Route(meta,easeSedova(new Float32Array(bin)),new Int16Array(dem));
 }
 constructor(meta,data,dem){
  this.meta=meta;this.data=data;this.dem=dem;this.count=data.length>>2;this.grid=new Map();this.length=LENGTH;
  this.signals=meta.signals;this.crossings=meta.crossings.filter(s=>meta.signals.every(k=>Math.abs(k-s)>36));
  for(let i=0;i<this.count;i+=5){
   const key=Math.floor(data[i*4]/80)*10000+Math.floor(data[i*4+1]/80);
   let a=this.grid.get(key);if(!a)this.grid.set(key,a=[]);a.push(i)
  }
  this.last=0;this.station=0;this.winter=false;this.wetness=0;this.snowfall=0;this.far=new Map();
 }
 raw(s,k=0){
  const u=clamp(s*.5,0,this.count-1.001),i=Math.floor(u),a=i*4+k;
  return mix(this.data[a],this.data[a+4],u-i)
 }
 at(s,d=0){
  const x=this.raw(s),z=this.raw(s,1),y=this.raw(s,2);
  const base=clamp(s,0,LENGTH);
  const ax=this.raw(base+2)-this.raw(base-2),az=this.raw(base+2,1)-this.raw(base-2,1),len=Math.hypot(ax,az)||1;
  const fx=ax/len,fz=az/len,h=Math.atan2(fx,-fz),extra=s-clamp(s,0,LENGTH);
  return {x:x+fx*extra-fz*d,z:z+fz*extra+fx*d,y,fx,fz,rx:-fz,rz:fx,h,s,d,bank:shoreWidth(s,this.raw(s,3)),slope:Math.atan2(this.raw(base+2,2)-this.raw(base-2,2),len)}
 }
 atLane(s,dir=1,index=0){return onLane(this,s,dir,index,width)}
 past(x,z,seed){
  let j=0,best=Infinity,b=this.data;
  // Strict comparisons retain the first candidate in the original order.
  if(seed!==undefined){
    const centre=clamp(Math.round(seed*.5),0,this.count-1),end=Math.min(this.count-1,centre+12);
    for(let i=Math.max(0,centre-12);i<=end;i+=3){
     const r=sampleDistanceSq(b,i,x,z);if(r<best){best=r;j=i}
    }
  }else{
    const k=Math.floor(x/80)*10000+Math.floor(z/80);
    const lists=nearGridLists(this,k);
    for(let n=0;n<lists.length;n++){
     const a=lists[n];
     for(let t=0;t<a.length;t++){
      const i=a[t],r=sampleDistanceSq(b,i,x,z);if(r<best){best=r;j=i}
     }
    }
    if(best>6000){
     let indices=this.far.get(k);
     if(!indices){
      const X=Math.floor(x/80)*80+40,Z=Math.floor(z/80)*80+40;
      indices=distantRouteIndices(this,b,X,Z);
      if(indices===null){
       // Preserve the original path for degenerate/non-finite data.
       let min=Infinity,idx=[];
       for(let i=0;i<this.count;i+=24){
        const d=(b[i*4]-X)**2+(b[i*4+1]-Z)**2;
        if(d<min)min=d;
        if(d<=(Math.sqrt(min)+164)**2)idx.push(i)
       }
       const m=(Math.sqrt(min)+164)**2;
       indices=idx.filter(i=>(b[i*4]-X)**2+(b[i*4+1]-Z)**2<=m);
      }
      this.far.set(k,indices);
     }
     for(let t=0;t<indices.length;t++){
      const i=indices[t],r=sampleDistanceSq(b,i,x,z);if(r<best){best=r;j=i}
     }
    }
  }
  const span=seed===undefined?24:6,lo=Math.max(0,j-span),hi=Math.min(this.count-1,j+span);
  for(let i=lo;i<=hi;i++){
   const r=sampleDistanceSq(b,i,x,z);if(r<best){best=r;j=i}
  }
  let s;
  if(this.at===builtinAt&&this.raw===builtinRaw){
   // at(j*2) is used only for its four horizontal basis values here.
   // Each j is an exact integer source sample. Reuse its double-precision
   // basis in a fixed 256-slot cache; never quantize the station or position.
   let basis=this.pastBasis;
   if(!basis||basis.data!==b||basis.count!==this.count)
    this.pastBasis=basis={data:b,count:this.count,keys:new Uint32Array(256),values:new Float64Array(256*4)};
   const slot=j&255,offset=slot*4,values=basis.values;
   if(basis.keys[slot]!==j+1){
    const station=j*2,x0=this.raw(station),z0=this.raw(station,1);
    const base=clamp(station,0,LENGTH);
    const ax=this.raw(base+2)-this.raw(base-2),az=this.raw(base+2,1)-this.raw(base-2,1),len=Math.hypot(ax,az)||1;
    const fx=ax/len,fz=az/len,extra=station-clamp(station,0,LENGTH);
    // Exact at(station,0) arithmetic, including its endpoint extension.
    values[offset]=x0+fx*extra-fz*0;values[offset+1]=z0+fz*extra+fx*0;
    values[offset+2]=fx;values[offset+3]=fz;basis.keys[slot]=j+1
   }
   s=j*2+(x-values[offset])*values[offset+2]+(z-values[offset+1])*values[offset+3]
  }else{
   // Preserve callers that supply their own sampling implementation.
   const a=this.at(j*2);
   s=j*2+(x-a.x)*a.fx+(z-a.z)*a.fz
  }
  const t=this.at(s);
  t.d=(x-t.x)*t.rx+(z-t.z)*t.rz;t.dist=Math.hypot(x-t.x,z-t.z);
  return t
 }
 mapMargin(p){
  const m=this.meta.dem,x=p.x-m[0],z=p.z-m[1];
  return Math.min(x,z,(m[3]-1.01)*m[2]-x,(m[4]-1.01)*m[2]-z)
 }
 terrain(x,z){
  const [x0,z0,k,w,h]=this.meta.dem,a=clamp((x-x0)/k,0,w-1.01),b=clamp((z-z0)/k,0,h-1.01);
  const i=a|0,j=b|0,n=j*w+i,u=a-i,v=b-j,D=this.dem;
  return .1*mix(mix(D[n],D[n+1],u),mix(D[n+w],D[n+w+1],u),v)-55
 }
 surface=(x,z,referenceY,station=this.station)=>{
  const p=this.past(x,z,station??undefined),s=p.s,d=p.d,w=width(s),off=Math.max(w.l-d,d-w.edge,0),ramp=gasAccess(s,d);
  const island=ramp?islandInset(s,d):-1;
  const lip=off>0&&(twoLaneTract(s)||w.tract&&d>0&&s>=10790)?roadEdge(s,d<0?-1:1).hard:.22;
  const rd=off<lip||ramp&&island<=0,wet=.5+.5*Math.sin(s*.14+Math.cos(d*.67)),grooves=Math.pow(Math.cos((d-w.c)*1.77),2);
  const grip=rd?(this.winter?.37+.075*grooves-.05*wet-.026*this.snowfall:
     .96-.075*wet-this.wetness*(.173+.064*wet)):this.winter?.23:.58-.13*this.wetness;
  const noise=gradeNoise(x,z,s)*(this.winter?1.8:1);
  const curb=rd?0:island>0?smooth(island,0,.24)*.117:smooth(off,lip,lip+.3)*(isTown(s)&&!twoLaneTract(s)?.117:-.035);
  const base={height:(s>=PORT?portLevel(s,p.y):p.y)+noise+curb,grip,roughness:rd?(this.winter?.15:.04):.57};
  if(Math.abs(s-zeonHump.s)<.61){
   const rise=panelRise(zeonHump,s,d);
   if(rise>0)base.height=p.y+Math.max(noise,rise)
  }else if(Math.abs(s-schoolHump.s)<.61){
   const rise=panelRise(schoolHump,s,Math.abs(d)-schoolHump.offset);
   // Blend the road's millimetre noise out over the first ramp only.
   if(rise>0)base.height=p.y+rise+noise*Math.max(0,1-rise/.011)
  }
  const stop=serviceArea(s,d);
  if(stop&&pavedAt(stop,s,d))return {
   height:serviceGrade(this,stop,s,d)+noise*.31,
   grip:this.winter?.382-.026*this.snowfall:.928-.192*this.wetness,
   roughness:this.winter?.147:.06
  };
  return this.contacts?this.contacts.surface(x,z,p,w,base,referenceY):base
 }
}
// Retain the actual unmodified implementations for the projection guard.
const builtinAt=Route.prototype.at,builtinRaw=Route.prototype.raw;
