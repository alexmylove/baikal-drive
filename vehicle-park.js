// Compact street furniture and service bays. Geometry is appended to the
// existing 250 m road batches. All plates, timetable graphics and road signs
// in a segment share one atlas, regardless of how many vehicles are present.
import * as T from 'three';
import {axis,at,Batch,boardTexture} from './mesh.js';
import {width,isTown,clamp,smooth,mix,rng} from './route.js';
import {desktopTier} from './desktop-quality.js';
import {stopInsets} from './city-bay-fronts.js';
import {northParking} from './lenina-north.js';
import {gateFrontage} from './quay-start.js';
import {quayWorks} from './quay-works.js';
import {parked,palette,parkingInstances} from './vehicle-lot.js';
import {emitQuayFleet} from './quay-parked.js';
import {isMazdaParkSlot,MAZDA_ID} from './mazda-spec.js';
import {readyMazda} from './fleet-runtime.js';

const PI=Math.PI,TAU=2*PI;
const grey=0x5d656d,steel=0x949da5,light=0xe7ebeb,black=0x191c21;
const edge=(s,side)=>side>0?width(s).edge:width(s).l;
// OSM amenity=parking polygons from data/strip.json, not random street
// locations. Each footprint was checked against its lot, nearby roads and
// buildings in qa/jetta/real-parking.mjs. Fields are station, signed lateral
// offset, capacity of this small row, orientation and source way id.
const bays=[
  // Estimated occupancy between service ways 585008090 and 809839812.
  // Reference is the mall footprint, not an OSM parking capacity.
  [13887.05,21,3,1,445262804,false,2.71,false],[13921.4,21,4,1,445262804,false,2.71,false],
  [13944.1,21,4,1,445262804,false,2.71,false],[13959.35,21,1,1,445262804,false,2.71,false],
  [138,-21,4,1,162096643],
  // Kirov Square. Leave both exits and the aisle between rows clear.
  [1032,16.5,2,1,120400100],[1050,15,4,1,120400100],[1080,16.5,10,1,120400100],
  [1047,26.55,5,1,120400100,false,2.61],[1079,27.35,8,1,120400100,false,2.61],
  [1097,37.5,7,1,120400100],[1119,18,6,1,120400100],
  // Three sections follow the sloping edge behind the Trud fountain.
  [2282,44,6,1,78391063],[2301,41,7,1,78391063,false],
  [2322,38,5,1,78391063,false],[2307,53,5,1,78391063,false],
  [2722,27,2,1,1412634857],
  // The mapped polygon continues under the broad stairs of the theatre.
  // Leave their landing (s=2817), the light (2810) and the side lane clear.
  [2771,-22,3,0,345147433,false],[2787,-26,4,1,345147433,false],
  [2794,-14,3,0,345147433],[2833,-16.08,4,0,345147433,false,1.148],
  [2998,-26,4,1,1412634842],
  // Keep the crossing corridors and both one-way aisles clear.
  // Align the bays in the middle of parking area 616114011, not in
  // the outgoing aisle. The count is representative, not measured.
  [3833.375,-21.6,2,1,616114011,false],[3851,-21.6,9,1,616114011],
  [4016,30,4,1,1551935613],
  [4894,18,3,0,374905317],[5027,-29,5,1,730443262],
  [7129,27,5,0,101007718],
  [7181,28,4,1,101007718],
  // Clear both service ways 369455947 and 536422459 along the retail front.
  [7202,25.95,4,1,354728686,false,2.57],[7217,25.96,3,1,354728686,false,2.57],
  [8596,-21,4,0,99309126],[8628,-22,3,0,99309126],
  [9162,-31,5,1,262232926],[9248,31,4,0,377481029]
];
const names=[
  ["Художественный музей",[1534,1592,1652]],
  ["Ленина",[2374]],
  ["Музыкальный театр",[2772,3078]],
  ["Театр кукол",[3750,3912]],
  ["Трилиссера",[4120,4202]],
  ["Диагностический центр",[4872,4950]],
  ["Волжская",[5414]],
  ["Цимлянская",[5804]],
  ["Лисиха",[6536]],
  ["м/р Байкальский",[7164]],
  ["ВСИЭП",[8458]],
  ["Гормолкомбинат",[8618,8782]],
  ["Коттеджи",[9616]],
  ["Солнечный-2",[10520]],
  ["Новая Разводная",[11386]],
  ["Дачная",[13390]],
  ["Молодежный",[14426]],
  ["Новолисиха",[15562]],
  ["Патроны",[21582]],
  ["Падь Еловая",[22730,22778]],
  ["СНТ \"Мастерок\"",[27002,27022]],
  ["Голубой залив",[27738]],
  ["Лебединка",[28918]],
  ["Бурдаковка",[35640,35682]],
  ["Бурдуковка-2",[36578,36584]],
  ["Спортбаза",[38474,38604]],
  ["Бурдугуз",[40476,40514]],
  ["Бутырки",[42788,42846]],
  ["Тальцы",[48446,48474]],
  ["Спортлагерь Ангара",[49874,49900]],
  ["Большая Речка",[55142,55202]],
  ["Дорожная",[56512,56626]],
  ["Ангарские хутора",[59586]],
  ["Прибайкальская",[63508]],
  ["Никола",[64690,64708]],
  ["Техучасток",[65682,65738]],
  ["Байкальский музей",[67740]],
  ["Политехник",[]],["пов. Патроны",[]]
];
// Three mapped covered platforms omitted by the old distance-to-main-axis filter.
// This includes both directions on the independently aligned carriageways.
// OSM node ids and shelter tags (local extract current to 2026); the dates
// below are tag timestamps, not street-photo dates. Pavilion dimensions and
// materials are neutral game approximations because no current photo confirms them.
// Two older uncovered boarding-point tags beside mapped construction (495573854)
// are deliberately omitted until the actual current access is verified.
const mappedTractStops=[
  [19386,-4485.93,-6941.6,1,'Политехник',true,11685178013], // 2024-03-02
  [19377,-4376.27,-7017.45,-1,'Политехник',true,1336462751], // 2024-03-02
  [22006,-3375.83,-4573.88,1,'пов. Патроны',true,1336462740] // 2024-03-02
];
// Exact, sheltered OSM platform towards central Irkutsk (1165106206).
// The 2026 T-19B catalogue photo confirms the curved brown shelter; the
// corresponding boarding node 14028685175 is on the traffic lane, not the canopy.
// Keep this independent of route.meta.stops and vehicle/boarding behavior.
// Centre-bound platforms. © OpenStreetMap contributors, 2026-12-25 extract.
// Coordinates, name, shelter and bench are mapped. Plain frame, materials,
// pad and connection lengths are estimates fitted to the game pavement.
const mappedPlatforms=[...mappedTractStops,
  [5429.62,-16061.6,-12565.5,-1,'Волжская',true,1165113214], // 2024-02-25
  [6398,-15223.2,-12084.93,-1,'Лисиха',true,1165089044], // 2026-06-22
  [7171.45,-14551.58,-11702.82,-1,'м/р Байкальский',true,1165089050], // 2024-02-25
  [5766.8,-15772.76,-12394.45,-1,'Цимлянская',true,1165106206]
];
const stationCache=new WeakMap();
function stations(route){
  if(stationCache.has(route))return stationCache.get(route);
  const items=[];
  for(const [key,x,z] of route.meta.stops){
    const p=route.past(x,z,key),side=p.d<width(key).c?-1:1;
    // Some nodes mark the boarding point directly on the carriageway.
    // Preserve the station and put the shelter on its safe, landward side.
    let s=p.s,offset=clamp(side*(p.d-edge(p.s,side)),2.55,14.1);
    // Fit the existing 3.126 m platform between the Taltsy kerb
    // and the first parking stripe at d=10.2. Keep the existing stop station.
    if(key===48446&&side>0)offset=1.80;
    if(key===2772)offset=4.05;                  // parallel service road
    if(key===4202)offset-=.852;                // opposite the low timber houses
    if(key===49900)s+=2.74;                    // diagonal side road
    if(key===64690)s+=4.68;                    // existing direction board
    if(key===65682)s-=2.38;                    // driveway
    const id=names.findIndex(([,keys])=>keys.includes(key));
    items.push({key,s,side,offset,id});
  }
  for(const a of items){
    const t=route.at(a.s,edge(a.s,a.side)+a.offset*a.side);
    a.pad=t;a.half=a.key===7164?4.7:a.s<11089?2.206:1.75;
  }
  stationCache.set(route,items);return items;
}
// Resolve the final world position, including the tree scatter's longitudinal
// jitter. Exclude only the platform and its paved approach, never a whole row.
export function onStopPad(route,s,x,z,standard=true){
  // The mapped platform is independent of route offset clamping. Only the
  // precise platform footprint is cleared; intact surrounding forest remains.
  for(const [m,u,v,,name,covered] of mappedPlatforms){
    if(Math.abs(s-m)>12)continue;
    if(Math.hypot(x-u,z-v)<(covered?2.75:.85))return true
  }
  if(!standard)return false;
  for(const a of stations(route)){
    if(Math.abs(s-a.s)>21)continue;
    const t=a.pad,dx=x-t.x,dz=z-t.z;
    const u=(dx*t.rx+dz*t.rz)*a.side,v=Math.abs(dx*t.fx+dz*t.fz);
    if(u<=1.62&&u>=-2.03&&v<a.half+1.24)return true;
    if(a.offset>3.9&&u< -2.03&&u> -a.offset&&v<1.46)return true
  }
  return false
}
// Leave sight lines to the boarding platforms and mapped parking rows.
export function curbReserved(route,s,side){
  return (side>0&&((s>5774&&s<5796)||(s>7226&&s<7252)))||
    (side<0&&s>7221&&s<7272)||
    stations(route).some(p=>side===p.side&&Math.abs(s-p.s)<10.3)||
    bays.some(([q,d,n,across])=>side===Math.sign(d)&&Math.abs(s-q)<n*(across?1.38:2.92)+3.6);
}

const sheets={
  trolley:[1350,8,177,278],bus:[8,8,281,421],park:[307,8,265,265],timetable:[590,8,367,511],poster:[977,8,362,511],
  flower:[990,1027,532,125],press:[990,1165,532,150],east:[990,1330,532,62],arrival:[990,1403,532,122],
};
for(let i=0;i<names.length;i++)sheets['name'+i]=[8+(i%2)*484,540+Math.floor(i/2)*49,476,44];
for(let i=0;i<5;i++)sheets['reg'+i]=[987,540+95*i,452,90];
function labels(ctx,w,h){
  ctx.fillStyle='#efece5';ctx.fillRect(0,0,w,h);
  function paint(id,draw){
    const [x,y,a,b]=sheets[id];
    ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,a,b);ctx.clip();
    ctx.textAlign='center';ctx.textBaseline='middle';
    draw(a,b);ctx.restore();
  }
  const rect=(c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  const text=(s,x,y,sz,c,max=1500)=>{
    ctx.font='bold '+sz+'px Arial';ctx.fillStyle=c;ctx.fillText(s,x,y,max);
  };
  const navy='#084b94',milk='#f7f6f1',carbon='#15181c';
  paint('bus',(w,h)=>{
    rect(navy,0,0,w,h);rect(milk,24,24,w-48,w-48);
    rect(carbon,47,83,187,86);rect(carbon,40,136,200,30);
    for(let i=0;i<5;i++)rect(milk,55+35*i,92,28,42);
    for(let i of [85,199]){
      ctx.beginPath();ctx.arc(i,174,18,0,TAU);ctx.fillStyle=milk;ctx.fill();
      ctx.beginPath();ctx.arc(i,174,14,0,TAU);ctx.fillStyle=carbon;ctx.fill();
    }
    text('АВТОБУС',w/2,329,39,milk,w-32);
  });
  paint('trolley',(w,h)=>{
    rect(navy,0,0,w,h);rect(milk,11,11,w-22,w-22);rect(carbon,24,71,128,56);
    for(let i=0;i<4;i++)rect(milk,30+31*i,77,24,25);
    for(const x of [51,125]){
     ctx.beginPath();ctx.arc(x,128,11,0,TAU);ctx.fillStyle=carbon;ctx.fill();
     ctx.beginPath();ctx.moveTo(x,74);ctx.lineTo(x-25,35);ctx.strokeStyle=carbon;ctx.lineWidth=4;ctx.stroke()
    }
    text('ТРОЛЛЕЙБУС',w/2,189,22,milk,w-19);
    text('7',w/2,237,58,milk,w-24)
  });
  paint('park',(w,h)=>{rect(navy,0,0,w,h);text('P',w/2,148,248,milk)});
  // OSM 1165328107: electronic departure information at Teatr Kukol
  // on Baikalskaya. No made-up services or predictions on the display.
  paint('arrival',(w,h)=>{
    rect('#171d22',0,0,w,h);rect('#090f12',9,9,w-18,h-18);
    text('ТЕАТР КУКОЛ',w/2,39,43,'#f6bd4b',w-40);
    rect('#71421c',21,65,w-42,3);
    text('ПРИБЫТИЕ',137,93,29,'#faad39',225);
    text('—   МИН',386,93,30,'#faad39',213);
    for(let y=14;y<h-10;y+=5)rect('rgba(0,0,0,.25)',12,y,w-24,1.2)
  });
  paint('timetable',(w,h)=>{
    rect(milk,0,0,w,h);rect('#0d4773',0,0,w,54);text('РАСПИСАНИЕ',w/2,29,30,milk);
    text('Будни',109,81,21,carbon);text('Выходные',265,81,21,carbon);
    for(let j=0;j<17;j++){
      const y=103+j*21;
      if(j%2===0)rect('#dce5eb',5,y-2,w-10,20);
      text(String(j+6),30,y+8,15,carbon);
      for(let i=0;i<2;i++)for(let q=0;q<5;q++){
        if((i*5+q*j)%7>4)continue;
        rect('#496272',66+i*156+q*24,y+4,15,5);
      }
    }
    rect('#1b5b81',18,476,w-36,4);
    for(let i=0;i<8;i++){ctx.beginPath();ctx.arc(23+46*i,478,7,0,TAU);ctx.fill()}
  });
  paint('poster',(w,h)=>{
    const g=ctx.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#1c516f');g.addColorStop(.51,'#9ccbd4');g.addColorStop(.52,'#318ba1');g.addColorStop(1,'#143653');
    rect(g,0,0,w,h);ctx.fillStyle='#f0cca5';ctx.beginPath();ctx.arc(218,218,49,0,TAU);ctx.fill();
    for(let j=0;j<3;j++){
      ctx.fillStyle=['#687f86','#325d6f','#173f4f'][j];ctx.beginPath();ctx.moveTo(0,270+j*6);
      for(let x=0;x<=w+7;x+=7)ctx.lineTo(x,187+j*25+Math.sin(x*.019+j)*38+Math.sin(x*.079)*5);
      ctx.lineTo(w,270+6*j);ctx.closePath();ctx.fill();
    }
    const rnd=rng(529);
    for(let i=0;i<53;i++)rect('rgba(219,232,230,.38)',100+100*rnd(),297+156*rnd(),40+65*rnd(),1.7);
    text('БАЙКАЛ',w/2,81,63,milk,w-24);
  });
  names.forEach(([title],i)=>paint('name'+i,(w,h)=>{
    rect('#243652',0,0,w,h);text(title.toUpperCase(),w/2,h*.536,26,milk,w-28);
  }));
  paint('flower',(w,h)=>{
    rect('#2f2424',0,0,w,h);text('Ц В Е Т Ы',w/2,h*.536,91,milk,w-28);
  });
  paint('press',(w,h)=>{
    rect('#f1ece2',0,0,w,h);text('ПРЕССА',w/2,h*.548,112,'#633225',w-26);
  });
  paint('east',(w,h)=>{
    rect('#4d332c',0,0,w,h);text('ТРИЛИССЕРА',w/2,h*.571,40,'#f1deb3',w-23);
  });
  const plates=['К 316 РК','Е 237 ТА','Х 562 КТ','С 976 РС','Р 703 МВ'];
  plates.forEach((v,i)=>paint('reg'+i,(w,h)=>{
    rect('#16171c',0,0,w,h);rect('#e3e3da',5,5,w-10,h-10);
    text(v,162,50,73,carbon,291);rect(carbon,321,4,4,h-8);
    text(i%2?'38':'138',386,37,56,carbon,95);text('RUS',364,71,16,carbon);
    for(let j=0;j<3;j++)rect(['white','#084f98','#d12b30'][j],391,60+j*6,39,7);
  }));
}
const uv=id=>{
  const [x,y,w,h]=sheets[id];
  return [(x+1)/1536,1-(y+h-1)/1536,(x+w-1)/1536,1-(y+1)/1536];
};
let materials;
function assets(){
  if(materials)return materials;
  const atlas=boardTexture(1536,1536,labels);
  const shadow=boardTexture(96,192,(c,w,h)=>{
    const p=c.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const dx=Math.max(0,Math.abs((x+.5)/w-.5)-.228),dy=Math.max(0,Math.abs((y+.5)/h-.5)-.323);
      p.data[4*(y*w+x)+3]=218*smooth(Math.hypot(dx,dy*1.77),.242,.039);
    }
    c.putImageData(p,0,0);
  });
  const mat=params=>new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,...params});
  materials={
    paint:mat({roughness:.336,metalness:.232}),
    autoGlass:mat({roughness:.164,metalness:.319}),
    shelterGlass:mat({roughness:.206,metalness:.197,transparent:true,opacity:.414,depthWrite:false,forceSinglePass:true}),
    paper:mat({map:atlas,roughness:.54,emissiveMap:atlas,emissive:0x42474d}),
    shade:new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  };
  return materials;
}

function trafficBoard(b,base,x,y,z,w,h,id){
  b.metal.box(base,x,y,z,w+.041,h+.041,.06,0x73777b);
  const a=at(base,x-w/2,y+.02,z-.034),q=at(base,x+w/2,y+.02,z-.034);
  const top=([x,y,z])=>[x,y+h,z];
  b.paper.quad(a,q,top(q),top(a),0xffffff,uv(id));
}
function facingRoad(b,p,x,y,z,w,h,id){
  b.paper.quad(at(p,x,y,z+w/2),at(p,x,y,z-w/2),at(p,x,y+h,z-w/2),at(p,x,y+h,z+w/2),0xffffff,uv(id));
}
// Match the actual draw axes, including left-hand stops and sloped bays.
// The camera-facing opening, canopy overhang and boarding pad stay clear.
function stopBody(b,p,x,y,z,w,h,d,id){
  b.metal.contact?.box(...at(p,x,y,z),p.h,w,d,h,id)
}
function bin(b,p,x,z){
  stopBody(b,p,x,.012,z,.349,.826,.345,'bus-bin');
  const k=0x293d48;
  b.metal.box(p,x,.012,z,.349,.639,.345,k);
  b.solid.box(p,x,.659,z,.328,.017,.319,black);
  b.metal.box(p,x+.131,.643,z,.065,.166,.345,k);
  b.metal.box(p,x+.015,.79,z,.362,.048,.383,k);
  for(let i=0;i<5;i++)b.metal.box(p,x-.18,.073,z+(i-2)*.059,.024,.493,.033,0x4c5a62);
}
// The central block and most of Baikalskaya use different generations of
// bus shelters. Individual profiles come from the panorama notes in QA.
const roundStops=[3912,4120,4202,4872,4950,5804,6536,7164];
function canopy(b,p,depth,half,frame,dark,winter,bayPark){
  const count=10,z=half+.224,R=depth+.27;
  const roof=(j,t,dy=0)=>{
    const x=2*j/count-1;
    return at(p,-.046+x*R,2.389+.578*Math.sqrt(1-.957*x*x)+dy,t);
  };
  const top=winter?b.snow:b.metal;
  const tint=winter?0xe5eaee:bayPark?0xb5a487:dark?0x65483c:0x9ca5a5;
  for(let i=0;i<count;i++){
    top.quad(roof(i,-z),roof(i+1,-z),roof(i+1,z),roof(i,z),tint);
    for(let n=0;n<=(half>4?4:2);n++){
      const section=z*(n/(half>4?2:1)-1);
      b.metal.rod(roof(i,section,-.034),roof(i+1,section,-.034),.043,frame,5);
    }
  }
  for(const k of [-1,1]){
    b.metal.box(p,-.046+k*R,2.362,0,.071,.157,z*2+.064,frame);
    b.metal.box(p,-.046,2.337,k*z,2*R,.125,.061,frame);
    b.metal.box(p,-.046+k*.615,2.383,0,.051,.451,.055,frame);
  }
  // Baykalsky microdistrict, outbound beside Tsvetnoy Park. The two
  // June 2026 views show dark fan ribs and a triangulated leading edge.
  // These flat steel ties live entirely above the existing head rail.
  if(bayPark){
    const tie=(a,c,dx,dy,dz)=>{
      const shift=(q,k)=>[q[0]+k*(p.rx*dx+p.fx*dz),q[1]+k*dy,q[2]+k*(p.rz*dx+p.fz*dz)];
      b.metal.quad(shift(a,-1),shift(c,-1),shift(c,1),shift(a,1),frame);
    };
    for(const i of [2,8]){
      // Purlins join the five transverse ribs below the curved cover.
      tie(roof(i,-z,-.067),roof(i,z,-.067),0,.027,0);
      tie(roof(i,-z,-.052),roof(i,z,-.052),.026,0,0);
    }
    for(let n=0;n<=4;n++){
      const t=z*(n/2-1),centre=at(p,-.046,n===0||n===4?2.457:2.429,t);
      if(n>0&&n<4)tie(at(p,-.046-R,2.429,t),at(p,-.046+R,2.429,t),0,.026,0);
      for(const j of [1,3,7,9]){
        const end=roof(j,t,-.047);
        tie(centre,end,.024,0,0);
        tie(centre,end,0,0,.018);
      }
      if(n===4)continue;
      // Four short triangular bays per roof module on the road side.
      for(let j=0;j<4;j++){
        const u=t+j*z/8;
        const foot=at(p,-.046-R,2.434,u),tip=roof(2,u+z/16,-.065);
        const next=at(p,-.046-R,2.434,u+z/8);
        tie(foot,tip,0,.031,0);
        tie(tip,next,0,.031,0);
      }
    }
  }
  b.metal.box(p,-.046,2.907,0,.055,.061,z*2+.083,frame);
}

function kiosk(b,p,z,key,winter){
  const florist=key===5414,orange=key===6536,closed=key===3912;
  const wall=orange?0xe8e5de:florist?0x44332f:0x564038;
  const rim=orange?0xeb6724:florist?0x271f1e:0x392623;
  const span=florist?5.34:3.17,u=span*.5,front=florist?.724:-.826;
  stopBody(b,p,front+1.253,.011,z,2.644,2.64,span+.114,'bus-kiosk');
  if(florist)stopBody(b,p,front-.174,.398,z,.345,.083,span-.275,'bus-shelf');
  else if(!closed)stopBody(b,p,front-.176,.818,z,.374,.076,span-.31,'bus-shelf');
  b.solid.box(p,front+1.23,-.843,z,2.81,.909,span+.326,0x64605b);
  b.paint.box(p,front+1.284,.046,z,2.568,2.604,span,wall);
  b.solid.box(p,front+1.253,.011,z,2.644,.217,span+.114,rim);
  for(let k of [-1,1]){
    b.metal.box(p,front-.022,.152,z+k*(u-.047),.129,2.393,.136,rim);
    b.metal.box(p,front+2.434,.176,z+k*(u-.031),.151,2.376,.116,rim);
  }
  const sill=florist?.382:.872,W=span-.423;
  b.autoGlass.box(p,front-.028,sill,z,.071,2.121-sill,W,closed?0xb7b8b2:0x233541);
  for(let j=0;j<=(florist?4:2);j++){
    const t=z-W*.5+W*j/(florist?4:2);
    b.metal.box(p,front-.087,sill-.069,t,.058,2.22-sill,.066,rim);
  }
  for(let h of [sill-.033,2.079])b.metal.box(p,front-.085,h,z,.064,.073,W+.041,rim);
  if(closed){
    for(let k=0;k<12;k++)b.metal.box(p,front-.068,sill+.114+k*.092,z,.016,.018,W-.033,0x797777);
  }else if(florist){
    const flowers=[0xc34c70,0xe99d9d,0xf5c96a,0xe9ddd5,0xa35392];
    const r=rng(7742);
    for(let j=0;j<15&&!winter;j++){
      const q=z-W*.458+j*.314;
      b.solid.box(p,front-.204,.471,q,.223,.261,.24,0x49322a);
      b.solid.rod(at(p,front-.205,.646,q),at(p,front-.205,.857,q),.067,0x536e3c,5,.145);
      b.paint.rod(at(p,front-.2,.82,q),at(p,front-.2,.942+.087*r(),q),.152,flowers[j%5],7,.096);
    }
    b.metal.box(p,front-.174,.398,z,.345,.083,W+.148,rim);
  }else{
    b.solid.box(p,front-.176,.818,z,.374,.076,W+.113,0xc0ad95);
    // Small colourful papers behind the security grill.
    for(let n=0;n<5;n++){
      b.solid.box(p,front-.092,1.012,z-.941+.443*n,.036,.332,.291,[0x9a3232,0xd3c081,0x586783,0xb44e45,0xaca98e][n]);
      b.solid.box(p,front-.112,1.248,z-.941+.443*n,.004,.058,.263,0xd4cbb9);
    }
    for(let n=0;n<13;n++)b.metal.box(p,front-.119,.898,z-W*.463+n*W*.077,.017,1.154,.017,0x323234);
  }
  b.metal.box(p,front+1.145,2.207,z,2.909,.514,span+.152,rim);
  b.metal.box(p,front+1.114,2.711,z,3.126,.095,span+.302,orange?light:0x493733);
  if(winter)b.snow.box(p,front+1.114,2.804,z,3.134,.099,span+.31,0xecf1f6);
  if(florist)facingRoad(b,p,front-.315,2.228,z,2.81,.47,'flower');
  else if(!closed)facingRoad(b,p,front-.315,2.261,z,1.883,.417,'press');
}

function bench(b,p,z,frame,red=false,front=0){
  stopBody(b,p,front+.349,.002,z,.57,.862,2.004,'bus-bench');
  const wood=red?[0xb72d23,0xcb3b2d]:[0x986842,0xa87851];
  for(let k of [-1,1]){
    for(let x of [.102,.513])b.metal.box(p,x+front,.002,z+k*.769,.061,.434,.058,frame);
    b.metal.box(p,.315+front,.393,z+k*.769,.524,.043,.066,grey);
    b.metal.rod(at(p,.532+front,.362,z+k*.769),at(p,.636+front,.86,z+k*.769),.026,frame,5);
  }
  for(let n=0;n<5;n++)b.solid.box(p,front+.106+.096*n,.429,z,.082,.049,2.004,wood[n%2]);
  for(let n=0;n<3;n++)b.solid.box(p,front+.572+.024*n,.589+n*.095,z,.051,.081,2.004,wood[n%2]);
}
function stop(route,item,b,winter){
  const {s,side,offset,id,key}=item,town=isTown(s),city=s<11089;
  const round=roundStops.includes(key),florist=key===5414,long=key===7164;
  const d=edge(s,side)+offset*side,point=route.at(s,d);
  const y=Math.max(point.y,route.at(s-3).y,route.at(s+3).y)+(town?.139:.081);
  const p=axis(point.x,y,point.z,point.h+(side<0?PI:0));
  const taltsy=key===48474||key===48446,taltsyWest=taltsy&&side<0;
  const frame=taltsy?0x9ca5a7:long?0x33343a:round?0x57382e:city?0x34434f:0x335273;
  const roof=taltsy?0xd4d6ce:city?0x323d46:0x285892;
  const depth=city?.863:.77,half=long?4.7:city?2.206:1.75;
  // Level concrete platform, with a short paved walk to the kerb where
  // the measured shelter stands behind the main sidewalk.
  const pad=2*half+2.015;
  b.solid.box(p,-.203,-.806,0,3.126,.79,pad,0x828580);
  b.sidewalk.quad(at(p,-1.766,0,-pad/2),at(p,1.36,0,-pad/2),at(p,1.36,0,pad/2),at(p,-1.766,0,pad/2),winter?0xf9fafb:key===55202?0x888d90:0xc9c4b8,[0,0,1.2,2.4]);
  b.paint.box(p,-1.543,.008,0,.215,.009,2*half+.686,winter?0xccba81:0xd9ac43);
  if(offset>3.9){
    const walk=offset-1.752-(key===15562?4.30:town?3.42:.342);
    if(walk>.1){
      const x=-1.751-walk;
      const front=(key===15562?.118:town?.139:.084)+point.y-y;
      // A sloped apron, flush with the existing pavement at its front
      // edge. Wide city bays receive a paved landing in front of the kiosk.
      const z0=city?-pad*.5-([3912,4120,6536].includes(key)?2.72:0):-1.245;
      const z1=city?pad*.5:1.245;
      const seat=(x0,h,z)=>at(p,x0,h-.001,z);
      const a=seat(x,front,z0),q=seat(-1.747,0,z0),e=seat(-1.747,0,z1),d=seat(x,front,z1);
      // Match the sloping kerb at both ends, not just at the centre.
      if(key===15562)for(const pt of [a,d])pt[1]=route.past(pt[0],pt[2],s).y+.118;
      const down=([x,y,z])=>[x,y-.695,z];
      b.solid.quad(down(a),down(q),q,a,0x787970);
      b.solid.quad(down(e),down(d),d,e,0x787970);
      b.solid.quad(down(d),down(a),a,d,0x787970);
      b.sidewalk.quad(a,q,e,d,key===55202||key===48474?0x8c949d:0xebe6d9,[0,0,walk*.4,(z1-z0)*.4]);
    }
  }
  // Slim glazed walls, internal rails, a timber bench and a waste bin.
  if(key===3750){
    // Sovetskaya, OSM 1165328117 (2026-06-13). The open stop has a bin
    // and a sign. Keep the covered platform on Baikalskaya (3912) separate.
    bin(b,p,-.651,half+.582);
  }else if(florist){
    kiosk(b,p,0,key,winter);
    bench(b,p,.313,0x552c26,true,-.779);
    bin(b,p,-.694,half+.823);
  }else{
  const glass=taltsy?0xe4e7e4:city?0x9cbace:0xadc2c4;
  for(let k of [-1,1]){
    const z=k*half;
    for(let x of [-depth+.046,depth-.046]){
      b.metal.box(p,x,.003,z,.078,2.422,.089,frame);
      b.metal.box(p,x,.002,z,.154,.034,.139,steel);
    }
    stopBody(b,p,0,.142,z,2*depth,2.203,.049,'bus-side');
    if(taltsyWest){
      // 2026 field observation near 48450: light grey/white panels at the
      // west shelter, not a fully glazed box. Existing wall contact covers
      // the original wall plane including these panels; no extra collider.
      b.solid.box(p,0,.143,z,2*depth-.074,.973,.032,0xd3d6d3);
      b.metal.box(p,0,1.096,z,2*depth-.074,.037,.054,0xaab0ae)
    }
    const below=taltsyWest?1.132:.143;
    b.shelterGlass.quad(at(p,-depth,below,z),at(p,depth,below,z),at(p,depth,2.345,z),at(p,-depth,2.345,z),glass);
    for(let h of [.142,1.117,2.297])b.metal.box(p,0,h,z,2*depth,.041,.045,frame);
    b.paint.box(p,.012,1.407,z+.012*k,2*depth-.131,.047,.009,city?0xd4e7e9:0xeada90);

  }
  const back=depth-.048;
  stopBody(b,p,back,.129,0,.058,2.215,2*half,'bus-back');
  for(let z of [-half/3,half/3])b.metal.box(p,back,.071,z,.072,2.3,.069,frame);
  if(taltsyWest){
    b.solid.box(p,back,.14,0,.037,.975,2*half-.042,0xd9dbd5);
    b.metal.box(p,back,1.096,0,.056,.037,2*half,0xaab0ae)
  }
  const sill=taltsyWest?1.133:.14;
  b.shelterGlass.quad(at(p,back,sill,half),at(p,back,sill,-half),at(p,back,2.344,-half),at(p,back,2.344,half),glass);
  for(let h of [.129,1.108,2.294])b.metal.box(p,back,h,0,.058,.044,2*half,frame);
  if(long){
    for(let k of [-1,1]){
      b.metal.box(p,k*(depth-.047),0,0,.113,2.458,.113,frame);
      bench(b,p,k*2.166,frame);
    }
  }else bench(b,p,0,frame);
  b.solid.box(p,back-.045,.782,.682*half,.064,1.276,.836,light);
  facingRoad(b,p,back-.08,.825,.682*half,.764,1.178,'timetable');
  if(key===3912){
    // Flush with the central panel above the bench. Keep the sight line
    // to the printed schedule and the height of the opening unchanged.
    facingRoad(b,p,back-.088,1.813,0,1.395,.352,'arrival');
  }
  if(city){
    b.solid.box(p,back-.047,.318,-.69*half,.065,1.813,1.118,black);
    facingRoad(b,p,back-.085,.36,-.69*half,1.037,1.726,'poster');
  }
  bin(b,p,-.651,half+.582);
  // Shallow roof overhangs, painted front fascia, two rain gutters.
  if(round)canopy(b,p,depth,half,frame,[4120,5804,6536,7164].includes(key),winter,long);
  else{
    b.metal.box(p,-.042,2.357,0,2*depth+.542,.129,2*half+.427,roof);
    if(winter)b.snow.box(p,-.042,2.488,0,2*depth+.555,.093,2*half+.429,0xe9eff5);
    for(let k of [-1,1])b.metal.box(p,-.039,2.338,(half+.217)*k,2*depth+.552,.164,.051,frame);
  }
  const fascia=-depth-(round?.354:.291);
  b.metal.box(p,fascia,2.223,0,.078,.279,2*half+.496,frame);
  facingRoad(b,p,fascia-.047,2.234,0,city?3.411:2.942,.255,key===4120?'east':'name'+id);
  for(let k of [-1,1])b.lit.box(p,-.391,2.334,k*.822,.106,.017,1.153,0xd4d8c8);
  if([3912,4120,6536].includes(key))kiosk(b,p,-half-2.147,key,winter);
  }
  if(round)stopInsets(b,p,key,depth,half);
  const pole=-(half+.68),lampPitch=town?34:93;
  const nearLamp=Math.abs((s+side*pole)-Math.round((s+side*pole)/lampPitch)*lampPitch)<1.2;
  const x=(key===15562?3.96:1.056)-offset,z=nearLamp?-pole:pole;
  b.metal.rod(at(p,x,-.762,z),at(p,x,3.127,z),.044,steel);
  trafficBoard(b,p,x,2.185,z-.046,.651,.972,key===1534||key===1592?'trolley':'bus');
  if(key===4872||key===4950){
    // Both sides serve Diagnostichesky Tsentr by the cinema. The narrow
    // side plate remains legible along the avenue, on the existing canopy.
    const side=axis(...at(p,0,0,-half-.064),p.h);
    b.metal.box(side,0,2.212,0,2.025,.239,.062,frame);
    b.paper.quad(at(side,-.988,2.23,-.033),at(side,.988,2.23,-.033),
      at(side,.988,2.438,-.033),at(side,-.988,2.438,-.033),0xffffff,uv('name'+id));
  }
}

// Form the visible top of a pedestrian subway without cutting a hole
// through the streamed ground. The two retaining walls follow road grade.
function subway(b,r,s0,s1,d0,d1,winter,small=false){
  const n=small?5:Math.ceil(Math.abs(s1-s0)/2.74),steps=14;
  const R=small?1.812:2.042,frame=small?0x703931:0x69757a;
  const base=winter?0xc0c7ca:0xb4ada4;
  const shell=winter?b.snow:b.metal;
  const style=winter?0xe1e7ea:small?0xabb2b2:0xb8bfbd;
  const section=u=>{
    const v=u/n,s=mix(s0,s1,v);
    const a=r.at(s,mix(d0,d1,v));
    a.y+=.133;
    return a;
  };
  const lip=(p,v)=>at(p,R*Math.cos(v),1.496+1.605*Math.sin(v),0);
  const a=section(0),last=section(n),sgn=Math.sign(s1-s0);
  for(let j=0;j<=n;j++){
    const p=section(j),q=section(j+1);
    // Galvanised ribs and an opaque cylindrical polycarbonate roof.
    for(let i=0;i<steps;i++){
      const u=PI*i/steps,v=PI*(i+1)/steps;
      if(j<n)shell.quad(lip(p,v),lip(p,u),lip(q,u),lip(q,v),style);
      b.metal.rod(lip(p,u),lip(p,v),j===0||j===n?.062:.026,frame,5);
    }
    for(const k of [-1,1]){
      const x=k*(R-.085);
      b.metal.rod(at(p,x,.581),at(p,x,1.888),.056,frame,6);
      if(j===n)continue;
      b.solid.contact?.edge(at(p,x-.09*k,-.05),at(q,x-.09*k,-.05),.09,.77,'bus-subway');
      const A=at(p,x,.721),B=at(q,x,.721);
      b.solid.quad(at(p,x,-.643),at(q,x,-.643),B,A,base);
      b.solid.quad(A,B,at(q,x-.18*k,.721),at(p,x-.18*k,.721),0x6d7273);
      b.solid.quad(at(p,x-.18*k,.721),at(q,x-.18*k,.721),at(q,x-.18*k,.004),at(p,x-.18*k,.004),0x6d7071);
      b.metal.rod(at(p,x,1.539),at(q,x,1.539),.081,frame,5);
      b.metal.rod(at(p,x,.751),at(q,x,.751),.043,frame,6);
      b.metal.rod(at(p,x,1.126),at(q,x,1.126),.031,frame,6);
      for(let h of [.164,.648])b.solid.quad(at(p,x+.006*k,h),at(q,x+.006*k,h),at(q,x+.006*k,h+.039),at(p,x+.006*k,h+.039),0x797477);
    }
    if(j<n){
      b.solid.quad(at(p,-R,.001),at(p,R,.001),at(q,R,.001),at(q,-R,.001),0x262b30);
      for(let k of [-1,1]){
        const left=at(p,k*R,-.019),right=at(q,k*R,-.019);
        b.solid.quad(left,right,at(q,k*R,-.723),at(p,k*R,-.723),base);
      }
    }
  }
  for(const k of [-1,1]){
    const x=k*(R-.168);
    b.solid.box(a,x,-.584,0,.197,1.308,.179,base);
    b.solid.box(last,x,-.584,0,.197,1.308,.179,base);
    b.metal.rod(at(a,x-k*.131,1.136,-.087*sgn),at(a,x-k*.131,.094,2.127*sgn),.038,steel);
    b.metal.rod(at(a,x-k*.131,.027),at(a,x-k*.131,1.13),.027,steel);
  }
  stopBody(b,last,0,-.265,0,2*R-.179,.953,.134,'bus-subway-end');
  b.solid.box(last,0,-.728,0,2*R-.179,1.416,.134,base);
  const zSign=sgn<0?PI:0;
  const start=axis(a.x,a.y,a.z,a.h+zSign);
  b.solid.box(start,0,-.663,-.821,2*R+.155,.657,1.876,base);
  b.sidewalk.quad(at(start,-R-.077,0,-1.756),at(start,R+.077,0,-1.756),at(start,R+.077,0,.11),at(start,-R-.077,0,.11),winter?0xe2e8eb:0xd9d3c7,[0,0,1.59,.738]);
  b.paint.box(start,0,.007,-.541,2*R-.51,.015,.296,0xdfb842);
  for(let i=0;i<6;i++)b.solid.box(start,0,.095-i*.016,.23+i*.247,2*R-.568,.018,.214,i%2?0x42494d:0x686967);
  // One fixed down light under each end arch.
  for(const p of [a,last])b.lit.box(p,0,2.895,0,.923,.057,.134,0xeeeece);
}

function footRail(b,r,s0,s1,side,arched){
  const n=Math.ceil((s1-s0)/2.161),tint=arched?0x873831:0xa3a5a4;
  const q=(i,h)=>{const s=mix(s0,s1,i/n);return at(r.at(s,edge(s,side)+side*.639),0,h)};
  const bar=(i,h,j,k,d=.024)=>b.metal.rod(q(i,h),q(j,k),d,tint,5);
  for(let j=0;j<=n;j++){
    bar(j,-.251,j,1.148,.045);
    if(j===n)break;
    for(const y of [.329,1.092])bar(j,y,j+1,y,.032);
    if(arched){
      const curve=i=>.31+.692*Math.sin(i/8*PI);
      for(let u=0;u<8;u++)bar(j+u/8,curve(u),j+(u+1)/8,curve(u+1));
      bar(j+.5,.339,j+.5,1.068);
    }else{
      bar(j,.329,j+1,1.092);
      bar(j,1.092,j+1,.329);
    }
  }
}

// Small fixtures seen in DOOH T-18A/B and IRMB00036A/C. The
// dimensions/positions of the T-18 and gabion are estimates from the
// visible street furniture. The pillar at Colour Park is listed 1.4x3m.
// No advertising image, private registration or commercial text.
function streetBoard(b,p,w,h,depth,tall=false,winter=false){
  const tone=0x42484b,fill=0x656976;
  b.solid.box(p,0,-.11,0,w+.12,.19,depth+.13,0x767976);
  b.metal.box(p,0,.08,0,w,h-.14,depth,tone);
  for(const z of [-1,1]){
    b.solid.box(p,0,.22,z*(depth*.5+.011),w-.126,h-.392,.025,fill);
    b.solid.box(p,0,h-.51,z*(depth*.5+.026),w-.16,.232,.021,0x3c4658);
    b.solid.box(p,0,.32,z*(depth*.5+.026),w-.16,.034,.021,0x989d9e);
  }
  for(const x of [-1,1])b.metal.box(p,x*(w*.5-.032),.08,0,.063,h-.1,depth+.056,tone);
  b.solid.box(p,0,h-.064,0,w+.139,.064,depth+.123,winter?0xe1e7eb:tone);
  stopBody(b,p,0,-.02,0,w+.12,h+.04,depth+.13,tall?'colour-park-pillar':'tsimlyanskaya-board');
}
function stoneGabion(b,p,L,winter,compact){
  const W=.58,H=.69;
  // A single retaining body serves the visible wire-and-stone box.
  b.solid.box(p,0,-.43,0,W,H+.43,L,0x807d72);
  for(const side of [-1,1]){
    const x=side*(W*.5+.004),n=Math.ceil(L/(compact?.41:.25)),m=compact?2:3;
    for(let j=0;j<n;j++){
      const lo=L*(j/n-.5),hi=L*((j+1)/n-.5);
      for(let k=0;k<m;k++){
        const a=H*k/m+.018,c=H*(k+1)/m-.017;
        const tint=[0xa29d90,0x8c8981,0x696b64,0xbbb5a5,0x99978c][(j*13+k*7+(side+1)*3)%5];
        const d=(j+k)%2?.027:0;
        const v=[at(p,x,a+.015,lo+.018),at(p,x,c-.025,lo+.031+d),
          at(p,x,c,hi-.021),at(p,x,a,hi-.026)];
        if(side>0)v.reverse();
        b.solid.quad(...v,tint);
      }
    }
    const wire=0x5b625f;
    for(let j=0;j<=n;j++){
      const z=L*(j/n-.5);
      b.metal.box(p,x+side*.009,0,z,.013,H+.012,.014,wire);
    }
    for(let j=0;j<=m;j++)b.metal.box(p,x+side*.009,H*j/m,0,.014,.013,L,wire);
  }
  b.solid.box(p,0,H,0,W+.01,.034,L+.01,winter?0xd4d8da:0x8d8a80);
  stopBody(b,p,0,-.31,0,W+.02,H+.36,L,'tsimlyanskaya-gabion');
}
function stopSurroundings(r,i,b,winter,w){
  if(!w?.paving)return;
  const p=(s,d,dy)=>{
    const q=r.at(s,d);
    return axis(q.x,w.paving(q.x,q.z)+dy,q.z,q.h);
  };
  if(i===23){
    // T-18 map pin falls near the kerb, so move the already modelled
    // sign landwards to the actual existing pedestrian pad. Keep clear
    // space between its frame and the road railing at the lower edge.
    streetBoard(b,p(5789.23,8.17,.104),1.10,2.34,.15,false,winter);
    stoneGabion(b,p(5795.76,9.79,.104),4.6,winter,w.mobile||desktopTier===2);
    bench(b,p(5795.74,7.61,.104),0,0x423e37);
    bin(b,p(5798.55,8.73,.104),0,0);
  }
  if(i===28){
    // Catalogue centre 52.25505,104.33586. The mapped walkway edge
    // is sampled in the game; shift 0.23m landwards for the base.
    streetBoard(b,p(7142.34,6.90,.12),1.40,3.0,.38,true,winter);
  }
}
// Volzhskaya. OSM 1531497363/64 and 66/67 meet above the ends of
// 1531497365. Approximate covers only. Keep the streamed ground intact.
function volzhskaya(b,r,winter,nodes){
  const outer=nodes[0],end=nodes[2],yaw=Math.atan2(end[0]-outer[0],outer[1]-end[1]);
  const R=1.69,steel=0x323d46,rail=0x9ca6aa,stone=winter?0xcad3d8:0x938f86;
  const frame=(x,z)=>axis(x,r.past(x,z,5350).y+.153,z,yaw);
  const pts=[];
  for(let i=0;i<=12;i++){
    const j=i<6?0:1,t=i/6-j,a=nodes[j],c=nodes[j+1];
    pts.push(frame(mix(a[0],c[0],t),mix(a[1],c[1],t)))
  }
  const arc=(p,i,h=0,z=0)=>at(p,-(R+h)*Math.cos(i*PI/12),1.97+(1.19+h)*Math.sin(i*PI/12),z);
  const apron=(p,q)=>{
    b.sidewalk.quad(at(p,-3.47),at(p,3.47),at(q,3.47),at(q,-3.47),winter?0xe1e7eb:0xbab9b5,[0,0,2.4,1]);
    for(const k of [-3.47,3.47]){
      const a=k>0?p:q,c=k>0?q:p;
      b.solid.quad(at(a,k,-.58),at(c,k,-.58),at(c,k),at(a,k),stone)
    }
  };
  for(let j=0;j<=12;j++){
    const p=pts[j],q=pts[j+1],entry=!j||!q;
    for(let i=0;i<12;i++){
      if(q){
        const a=arc(p,i),c=arc(p,i+1),d=arc(q,i+1),e=arc(q,i);
        const snow=winter&&i>=3&&i<9;
        (snow?b.snow:b.metal).quad(a,c,d,e,snow?0xe5eaee:i%2?0x495159:0x434c54);
        b.metal.quad(arc(q,i,-.035),arc(q,i+1,-.035),arc(p,i+1,-.035),arc(p,i,-.035),0x354049)
      }
      if(entry)b.metal.rod(arc(p,i),arc(p,i+1),.072,steel,6);
      else b.metal.quad(arc(p,i,.025,-.042),arc(p,i+1,.025,-.042),arc(p,i+1,.025,.042),arc(p,i,.025,.042),steel)
    }
    for(const k of [-1,1]){
      const x=k*1.56;
      b.metal.box(p,x,.64,0,.104,1.52,.118,steel);
      if(!q)continue;
      const a=k>0?p:q,c=k>0?q:p,X=k*1.665,Y=k*1.445;
      b.solid.quad(at(a,X,-.02),at(c,X,-.02),at(c,X,.68),at(a,X,.68),stone);
      b.solid.quad(at(a,X,.68),at(c,X,.68),at(c,Y,.68),at(a,Y,.68),0x6c7072);
      b.solid.quad(at(a,Y,.68),at(c,Y,.68),at(c,Y),at(a,Y),0x605e58);
      b.solid.contact?.edge(at(p,x),at(q,x),.109,1.95,'volzhskaya-wall');
      b.metal.rod(at(p,x,1.96),at(q,x,1.96),.061,steel,5);
      b.metal.rod(at(p,x,1.09),at(q,x,1.09),.032,rail,5);
      b.metal.rod(at(p,x,.72),at(q,x,1.92),.022,steel,4);
      b.metal.rod(at(p,x,1.92),at(q,x,.72),.022,steel,4)
    }
    if(j===6){
      b.solid.box(p,0,-.02,0,2.9,.77,.18,stone);
      stopBody(b,p,0,-.02,0,2.9,.77,.18,'volzhskaya-end')
    }
    if(q)apron(p,q);
    if(!entry)continue;
    const sign=j?-1:1,far=frame(p.x-sign*p.fx*2.58,p.z-sign*p.fz*2.58);
    apron(j?p:far,j?far:p);
    const edge=-sign*3.47;
    b.solid.quad(at(far,edge,-.58),at(far,-edge,-.58),at(far,-edge),at(far,edge),stone);
    // A shallow stepped landing returns to pavement height inside.
    // No below-grade route or hole in the walking surface.
    const a=axis(p.x,p.y,p.z,yaw+(j?PI:0));
    const pt=(x,y,z)=>at(a,x,y+(j?-1:1)*z*.021,z);
    for(let i=0;i<5;i++){
      const z=(i-2)*.34,h=.078*(3-Math.abs(i-2));
      b.sidewalk.quad(pt(-1.44,h,z),pt(1.44,h,z),pt(1.44,h,z+.34),pt(-1.44,h,z+.34),i<3?stone:0x696e73);
      for(const side of [-1,1]){
        const x=side*1.44,l=side>0?z:z+.34,v=side>0?z+.34:z;
        b.solid.quad(pt(x,0,l),pt(x,0,v),pt(x,h,v),pt(x,h,l),stone)
      }
      const u=i<3?z:z+.34,k=i<3?1.44:-1.44;
      b.solid.quad(pt(-k,h-.084,u),pt(k,h-.084,u),pt(k,h,u),pt(-k,h,u),0x53595c)
    }
    for(const k of [-1,1]){
      const x=k*1.34;
      b.metal.rod(pt(x,0,-.8),pt(x,1.02,-.8),.036,rail);
      b.metal.rod(pt(x,1.02,-.8),pt(x,1.22,.19),.038,rail);
      b.metal.rod(pt(x,1.22,.19),pt(x,.83,2.46),.038,rail);
      b.metal.rod(pt(x,0,2.46),pt(x,.83,2.46),.036,rail)
    }
  }
}
function pedestrianDetail(r,i,b,winter,w){
  if(i===21){
    volzhskaya(b,r,winter,[[-16165.409,-12585.316],[-16149.899,-12575.702],[-16134.383,-12566.077]]);
    volzhskaya(b,r,winter,[[-16146.725,-12615.036],[-16130.345,-12604.999],[-16114.333,-12595.03]]);
  }
  if(i===23){
    // Tsymlyanskaya. Panoramas show a short grey cover on the footway
    // between OSM stairways 1496414222 and 1493078518.
    subway(b,r,5777.5,5792.3,11.513,11.579,winter,true);
    footRail(b,r,5769,5795,1,true);
  }
  if(i===28){
    // Tsvetnoy Park. Paired entries on the left and a single one on the
    // right match ways 384512054, 384512055 and 384512056.
    subway(b,r,7223.88,7249.455,-24.71,-24.98,winter);
    subway(b,r,7269.12,7249.69,-24.551,-24.992,winter);
    subway(b,r,7229.12,7248.68,11.711,11.538,winter);
    footRail(b,r,7201.5,7248.3,1,false);
    footRail(b,r,7219,7271.31,-1,false);
  }
  stopSurroundings(r,i,b,winter,w);
}

function lot(b,route,row,winter,world){
  const [s,d,n,across,way,board=true,,striped=true]=row;
  const p=route.at(s,d),random=rng(way+s),sign=Math.sign(d);
  const step=across?2.75:5.84,half=step*n*.5+.34,deep=row[6]??(across?2.91:1.55);
  const grade=Math.tan(p.slope);
  const fade=smooth(Math.abs(d),20,173);
  const baseGround=p.y-.22;
  const terrain=fade&&route.terrain?Math.max(baseGround-7,route.terrain(p.x,p.z)):baseGround;
  p.y=Math.max(p.y-.108,mix(baseGround,terrain,fade)+.055);
  const pt=(x,z,h=0)=>{
    const out=at(p,x,h+grade*z,z);
    if(world?.paving)out[1]=world.paving(out[0],out[2])+h+(way===445262804?.037:0);
    return out;
  };
  const slab=(batch,x0,x1,z0,z1,h,colour,uvs)=>{
    batch.quad(pt(x0,z0,h),pt(x1,z0,h),pt(x1,z1,h),pt(x0,z1,h),colour,uvs,[0,1,0]);
  };
  // The streamed city already supplies the mapped lot. In an isolated
  // segment preview all we have is the footprint of this row.
  if(!world?.paving){
    slab(b.road,-deep,deep,-half,half,0,winter?0xfcfdfd:0xcacdd3,[0,0,deep/3.2,half/3.2]);
    const rim=[[-deep,-half],[deep,-half],[deep,half],[-deep,half]];
    for(let i=0;i<4;i++){
      const a=rim[i],d=rim[(i+1)%4];
      b.solid.quad(pt(...a,-.774),pt(...d,-.774),pt(...d),pt(...a),0x6a6d6a);
    }
  }
  // Novy, far end of the one-way loop (operator plan, 12 Jun 2025).
  // Reserve the final bay for turning. Keep the original row frame and
  // seed so all other cars stay put and the P post follows the last stripe.
  const end=way===616114011&&s===3851?n-1:n;
  if(striped)for(let i=0;i<=end;i++){
    const z=(i-n*.5)*step;
    slab(b.solid,-deep+.197,deep-.194,z-.044,z+.044,way===120400100?.052:.012,winter?0xb7b8b0:0xc9cecb);
  }
  for(let i=0;i<end;i++){
    if(i===2&&n>=4&&random()<.58)continue;
    const z=(i+.5-n*.5)*step+(random()-.5)*.167;
    const offset=(random()-.5)*.21;
    const f=random()<.772?sign:-sign,turn=across?f*PI/2:f<0?PI:0;
    const kind=Math.floor(random()*3.21),c=palette[Math.floor(random()*palette.length)];
    const slope=clamp((pt(offset,z+1.29)[1]-pt(offset,z-1.29)[1])/2.58,-.12,.12);
    const cross=clamp((pt(offset+1.29,z)[1]-pt(offset-1.29,z)[1])/2.58,-.12,.12);
    const style=isMazdaParkSlot(s,way,i,kind,across,step,deep)&&readyMazda()?MAZDA_ID:kind;
    // The old Novy slot is 24.05–24.91 cm above actual resident terrain;
    // seat only the replacement using this measured local correction.
    const origin=pt(offset,z,.012);if(style===MAZDA_ID&&s===3851)origin[1]-=.245;
    parked(b,origin,p.h+turn+(random()-.5)*.047,
      f*(across?cross:slope),f*(across?-slope:cross),style,c,Math.floor(random()*5),uv);
  }
  if(n>2&&board&&(way!==120400100||s===1080)&&(way!==616114011||s===3851)){
    const base=axis(...pt(sign*(deep-.168),-sign*(half-.131-(n-end)*step)),p.h+(sign<0?PI:0));
    b.metal.rod(at(base,0,-.238),at(base,0,2.644),.042,steel);
    trafficBoard(b,base,0,2.104,-.055,.565,.565,'park');
  }
}

function mappedTractStop(route,world,row,b,winter){
  if(!world)return;
  const [s,x,z,side,name,covered,id]=row,q=route.past(x,z,s),roundCity=id===1165106206;
  const h=q.h+(side<0?PI:0),ground=world.contactGround(x,z,q),p=axis(x,ground,z,h);
  const nameId=names.findIndex(([label])=>label===name);
  const approach=id===1165113214?5.4:id===1165089044?5.95:id===1165089050?3.25:0;
  const terrace=roundCity||approach>0;
  // A mapped boarding point is not a licence to invent a driveable lay-by.
  // Ground follows the existing DEM; only the actual shelter has a small pad.
  if(covered){
    const U=[[-.86,-1.62],[.86,-1.62],[.86,1.62],[-.86,1.62]];
    // Rest the entire boarding slab on the highest nearby terrain sample,
    // not the centre alone: this prevents grass protruding through the floor.
    let floor=ground;
    for(const u of [-.86,0,.86])for(const v of [-1.62,0,1.62]){
      const [a,,c]=at(p,u,0,v);floor=Math.max(floor,world.contactGround(a,c,route.past(a,c)));
      if(terrace)floor=Math.max(floor,world.paving(a,c)+.115);
    }
    floor+=terrace?.018:.07;
    const base=axis(x,floor,z,h),frame=roundCity?0x57382e:0x51616a,roof=0x526576;
    const top=U.map(([u,v])=>at(base,u,0,v));
    const low=top.map(([u,,v])=>[u,Math.min(floor-.12,world.contactGround(u,v,route.past(u,v))),v]);
    for(let i=0;i<4;i++){const j=(i+1)%4;b.solid.quad(low[i],low[j],top[j],top[i],0x91948e)}
    b.sidewalk.quad(top[0],top[1],top[2],top[3],winter?0xf0f0ef:0xc2c3bd,[0,0,.7,1.3],[0,1,0]);
    if(terrace){
      // A short, walkable upper-terrace connection to the mapped city shelter.
      // End elevations come from the existing paving, not a fictional staircase.
      const a=-(approach||4.25),e=-.86,w=.90,tone=winter?0xf0f0ef:0xc2c3bd;
      const pt=(u,v)=>{
        const start=at(base,a,0,v),p=at(base,u,0,v);
        const t=(u-a)/(e-a),y=world.paving(start[0],start[2])+.116;
        p[1]=y+(floor-y)*t;return p
      };
      for(let i=0;i<4;i++){
        const s=a+(e-a)*i/4,t=a+(e-a)*(i+1)/4;
        const u=pt(s,-w),v=pt(t,-w),w1=pt(t,w),w0=pt(s,w);
        b.sidewalk.quad(u,v,w1,w0,tone,[0,0,.33,.68],[0,1,0]);
        for(const [j,k] of [[u,v],[w1,w0]]){
          const foot=p=>[p[0],Math.min(p[1]-.035,world.contactGround(p[0],p[2],route.past(p[0],p[2]))),p[2]];
          b.solid.quad(foot(j),foot(k),k,j,0x91948e);
        }
      }
    }
    for(const u of [-.72,.72])for(const v of [-1.46,1.46]){
      const crown=roundCity?2.389+.578*Math.sqrt(1-.957*((u+.046)/1.02)**2)-.036:2.24;
      b.metal.rod(at(base,u,-.25,v),at(base,u,crown,v),.048,frame,5)
    }
    b.shelterGlass.quad(at(base,.73,.18,-1.46),at(base,.73,.18,1.46),at(base,.73,2.09,1.46),at(base,.73,2.09,-1.46),0xaabdc1);
    stopBody(b,base,.73,.14,0,.065,1.95,2.92,'mapped-bus-'+id);
    for(const v of [-1.46,1.46]){
      b.shelterGlass.quad(at(base,-.72,.18,v),at(base,.72,.18,v),at(base,.72,2.09,v),at(base,-.72,2.09,v),0xaabdc1);
      stopBody(b,base,0,.14,v,1.44,1.95,.065,'mapped-bus-'+id)
    }
    if(roundCity){
      // A low opaque backing beneath glass and the round, supported roof.
      // Keep the pad's roadward edge open; no invented stair/ramp/lay-by.
      b.solid.box(base,.743,.16,0,.06,1.08,2.92,0x63544c);
      canopy(b,base,.75,1.46,frame,true,winter);
      for(const u of [-.72,.72])b.metal.box(base,u,2.30,0,.063,.118,3.06,frame);
      b.metal.box(base,-.83,2.27,0,.07,.174,3.26,frame);
      facingRoad(b,base,-.872,2.28,0,2.86,.16,'name'+nameId);
      bench(b,base,0,frame,false,-.15);
    }else{
      b.metal.box(base,0,2.23,0,1.91,.121,3.35,roof);
      if(winter)b.snow.box(base,0,2.35,0,1.93,.071,3.36,0xe6e9ed);
      b.metal.box(base,-.83,2.05,0,.07,.224,3.26,frame);
      facingRoad(b,base,-.872,2.065,0,2.86,.19,'name'+nameId);
      if(approach)bench(b,base,0,frame,false,-.15);
    }
  }
  // The pole/small sign is sized as an ordinary stop, and points along the
  // relevant traffic direction. The mapped no-shelter position is exact.
  const v=covered?-2.02:0,u=covered?-.62:0,loc=at(p,u,0,v);
  loc[1]=world.contactGround(loc[0],loc[2],route.past(loc[0],loc[2],s));
  const sign=axis(...loc,h);
  b.metal.rod(at(sign,0,-.32),at(sign,0,2.84),.043,steel,6);
  trafficBoard(b,sign,0,1.94,-.045,.556,.835,'bus');
  trafficBoard(b,sign,0,1.64,-.045,.93,.184,'name'+nameId);
}

export function streetLife(group,route,segment,winter,mats,b,world=null){
  const here=s=>Math.floor(s/250)===segment;
  const stops=stations(route).filter(p=>here(p.s)),parking=bays.filter(row=>here(row[0]));
  pedestrianDetail(route,segment,b,winter,world);
  const mapped=mappedPlatforms.filter(row=>here(row[0]));
  parkingRows(group,route,parking,winter,b,world,stops,mapped,segment===0?gateFrontage:segment===2?quayWorks:segment===3?northParking:null);
}

// Occupancy is halved after every original seeded slot and paint colour is
// generated. Keep alternating *occupied* spaces, not capacity indices: a
// pre-existing empty bay must not bias density or shift any remaining car.
// Alternate rounding of odd rows within a site; row-key hash chooses the
// even-row phase and the site's first odd rounding, independent of LOD/load.
function parkingPhase(key){
  let h=2166136261;
  for(let i=0;i<key.length;i++)h=Math.imul(h^key.charCodeAt(i),16777619);
  return ((h^(h>>>16))>>>0)&1;
}
function halfParking(cars,groups){
  const n=cars.parked.length,quay=cars.quayFleetRows,shade=cars.shade;
  for(let i=0;i<quay.length;i++){
    const key="quay:"+(quay[i].parkingRow??"extra");
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(n+i);
  }
  if(!n&&!quay.length)return;
  const keep=new Uint8Array(n+quay.length);
  let odd=parkingPhase(groups.keys().next().value);
  for(const [key,slots] of groups){
    if(!slots.length)continue;
    const phase=slots.length%2?(odd^=1):parkingPhase(key);
    for(let i=phase;i<slots.length;i+=2)keep[slots[i]]=1;
  }
  // Shade quads are the *actual* parked vehicle collider footprints.
  // Keep the original attributes and each roof in matching slot order.
  // No ghost collider, shadow or plate survives for a removed car.
  for(const [attr,stride] of [["pos",12],["nor",12],["uv",8],["color",12]]){
    const src=shade[attr],dst=[];
    for(let i=0;i<keep.length;i++)if(keep[i])dst.push(...src.slice(i*stride,(i+1)*stride));
    shade[attr]=dst;
  }
  shade.idx=[];
  for(let k=0;k<shade.pos.length/3;k+=4)shade.idx.push(k,k+1,k+2,k,k+2,k+3);
  cars.parked=cars.parked.filter((_,i)=>keep[i]);
  cars.quayFleetRows=quay.filter((_,i)=>keep[n+i]);
  if(cars.quayRoofs)cars.quayRoofs=cars.quayRoofs.filter((_,i)=>keep[n+i]);
}

// rows: [station, offset, spaces, perpendicular, OSM way id, sign?].
export function parkingRows(group,route,rows,winter,b,world=null,stops=[],mapped=[],extraRow=null){
  if(!stops.length&&!rows.length&&!mapped.length&&!extraRow)return;
  const types=assets(),extra={};
  for(const name in types)extra[name]=new Batch();
  const shelter={...b,paper:extra.paper,shelterGlass:extra.shelterGlass,autoGlass:extra.autoGlass};
  for(const place of stops)stop(route,place,shelter,winter);
  for(const row of mapped)mappedTractStop(route,world,row,shelter,winter);
  const cars={...b,...extra,parked:[],quayFleetRows:[]};
  const groups=new Map();
  for(const row of rows){
    const start=cars.parked.length;
    lot(cars,route,row,winter,world);
    // Single parallel slots along the same waterfront lane form one
    // continuous parking string in this streamed sector.
    const key=row[2]===1&&!row[3]?"parallel:"+Math.round(row[1]*10)+":"+Math.floor(row[0]/250):"row:"+row[4]+":"+row[0];
    if(!groups.has(key))groups.set(key,[]);
    for(let i=start;i<cars.parked.length;i++)groups.get(key).push(i);
  }
  if(extraRow)extraRow(route,cars,winter,group,palette,uv,trafficBoard,b.bulbs,world);
  halfParking(cars,groups);
  parkingInstances(group,cars.parked);
  emitQuayFleet(group,cars.quayFleetRows);
  for(const [name,batch] of Object.entries(extra)){
    const o=batch.emit(group,types[name],name==='paint'||name==='autoGlass',name!=='shade');
    if(o){
      o.name='Street · '+name;
      if(name==='shade'){
        o.renderOrder=-2;
        if(cars.quayRoofs?.length||cars.parked.some(v=>v.roofY!==undefined))o.userData.parkedRoofY=cars.parked.map(v=>v.roofY).concat(cars.quayRoofs||[])
      }
    }
  }
}
