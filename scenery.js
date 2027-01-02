import {insideBuilding} from './geo/occupied.js';
import {woodland} from './geo/woodland.js';
import {mark,hKey} from './history-tags.js';
import {childMemorial} from './child-memorial.js';
import * as T from 'three';
import {desktopTier,desktopEco} from './desktop-quality.js';
import {axis,at,raise,Batch,polyline,clearGeometry,boardTexture,roadSign,packedTerrainNormals} from './mesh.js';
import {width,rng,clamp,mix,smooth,isTown,onCoast,FUEL,LENGTH,gasAccess} from './route.js';
import {localDetails,visualGrade} from './route-visual.js';
import {streets,setSignals} from './streets.js';
import {createLandmark} from './landmarks.js';
import {makeFuel,countryFuel} from './landmarks-fuel.js';
import {makeEmbankment} from './landmarks-walk.js';
import {sedovaVerge,sedovaPaint} from './sedova-street.js';
import {cutTerrain,cutting,piskunova} from './piskunova.js';
import {clinic,clinicPlaza} from './diagnostic-centre.js';
import {chkalova} from './chkalova.js';
import {yardPassage} from './kirov-arch.js';
import {approachMarkings} from './kirov-lanes.js';
import {plazaMarkings} from './kirov-plaza.js';
import {plazaGround} from './kirov-grade.js';
import {makeKirov,kirovIds} from './landmarks-kirov.js';
import {reservoirBed} from './landmarks-ring-level.js';
import {landTone} from './land-tone.js';
import {shoreGround,bankRidge} from './coast-level.js';
import {ringGround} from './landmarks-ring-return.js';
import {ringPost} from './city-ring.js';
import {makeRing,ringIds} from './landmarks-ring.js';
import {solnechnyNear} from './landmarks-ring-bridges.js';
import {novaDacha,novaGround,novaKiosk} from './tract-retail.js';
import {makeBoulevard,boulevardIds} from './landmarks-boulevard.js';
import {theatre,theatreIds} from './city-theatre.js';
import {otherRoad,reverseCut} from './tract-world.js';
import {lightPoints} from './night-lights.js';
import {TerrainContact} from './terrain-contact.js';
import {mountCameraPoles,updateCameraPoles} from './camera-poles.js';
import {Distant} from './distant.js';
import {divideBatch,nextStream,clipStaticRanges} from './sector-view.js';
import {fuelStops,serviceGround,serviceClearing,serviceBuildings} from './fuel-stops.js';
import {sovetskaya,sovietIds} from './city-sovetskaya.js';
import {sedova,timberIds} from './city-sedova.js';
import {dressLenina} from './city-street.js';
import {leninaIds,makeLenina,lenina13a} from './city-lenina.js';
import {outerIds,outerStreet,forecourtNoise} from './outskirts.js';
import {bayApartments,hospitalElevation,retail126,panelRowTone,panelRowEnd} from './city-bay-fronts.js';
import {bayIds,bayStreet} from './vehicle-bay.js';
import {birch as drawTree,courtyard,undergrowth,bush,clearing,nikolaRoadTree} from './verge.js';
import {makeQuay,quayIds} from './landmarks-quay.js';
import {curbReserved,streetLife,onStopPad} from './vehicle-park.js';
import {streetFile,pavingLevel,layOut,chevrons,exitNear,finishRv019Ground} from './crossings.js';
import {shoreVisual} from './landmarks-shore-level.js';
import {portTone} from './port-cliff.js';
import {portClearing,portLayer} from './port-access.js';
import {shoreDetails} from './landmarks-shore.js';
import {modelledMarketIds} from './landmarks-ring-harbour.js';
import {shorePlace} from './shore-places.js';
import {hillsideLot,villageYards} from './hillside-lots.js';
import {trilisseraPlot} from './trilissera.js';
import {tsimlyanskayaPlot,schoolGrounds} from './tsimlyanskaya.js';
import {uphill,villageRoad} from './port-road.js';
import {portPlots} from './geo/port-plots.js';
import {lakeHouse,cottageIds} from './lake-homes.js';
import {frontage31,clearCafeDoor} from './gorkogo-club31.js';
import {lakeMonuments,shoreSites,stairCorridor} from './lake-monuments.js';
import {lakeRoad} from './listvyanka.js';
import {branchNear} from './side-traffic.js';
import {underSpanPlan} from './tract-spans.js';
import {noiseScreen} from './novolisikha-screen.js';
import {nikolaApron,apronClearing} from './nikola-apron.js';
import {piers} from './lake-harbour.js';
import {shell29,shell29Lot} from './listvyanka-shell.js';
import {roadGroundSteps,roadLimits,addVerifiedRoadGround,trimTractWalk,earthSampler} from './road-ground.js';
const shoreLot=(s,d)=>d>3.9&&(s>65520&&s<65625&&d<60||s>65665&&s<65752&&d<43||s>65750&&s<65842&&d<99||s>65993&&s<66057&&d<75||s>66724&&s<66895&&d<52||s>67496&&s<67543&&d<36||s>67029&&s<67162&&d<58)
 ||d< -3&&(s>67731&&s<67826&&d> -54||s>71392&&s<71494&&d> -38||s>71708&&s<71760&&d> -32);
let plantingData;
const noTreeMesh={quad(){},rod(){},box(){}};
const consumeTree={tree:noTreeMesh,trunk:noTreeMesh,solid:noTreeMesh,snow:noTreeMesh};
function cinemaCourt(x,z){
 if(x< -16399||x> -16305||z< -13024||z> -12922)return false;
 const a=x+16361.48,c=z+12972.94,u=.36206*a+.93215*c,v=.93215*a-.36206*c;
 return u> -44.27&&u<21.16&&v> -15.71&&v<4||u>=21.16&&u<42.8&&v> -15.71&&v<31.59||u>38&&u<58&&Math.abs(v+10.94+.95*(u-48.4))<2.75
}
const cutRootSamples=new WeakMap();
function tree(b,p,h,idx,rnd,near,winter){
 if(p[0]>19585&&p[0]<19860&&p[2]>31468&&p[2]<31594){
  const world=b.metal.contact?.world;
  if(world){
   const q=world.route.past(p[0],p[2],68100);
   if(q.s>67984&&q.s<68264&&q.d< -8&&q.d> -21){
    // Existing four-metre ground triangles, with identical root height
    // independent of tile load order; do not move the tree horizontally.
    let sample=cutRootSamples.get(world);
    if(!sample){sample=earthSampler(world);cutRootSamples.set(world,sample)}
    p=[p[0],sample(p[0],p[2]),p[2]]
   }
  }
 }
 // Two procedural summer trunks on the existing m35580.9 residential asphalt.
 // Preserve the neighboring trees and the original random stream.
 if(!winter&&((Math.abs(p[0]-1978.196748)<.01&&Math.abs(p[2]-5888.257328)<.01)||(Math.abs(p[0]-2039.231648)<.01&&Math.abs(p[2]-5842.008447)<.01)))return drawTree(consumeTree,p,h,idx,rnd,near,winter,true);
 if(clearCafeDoor(p[0],p[2])||shell29Lot(p[0],p[2])||nikolaRoadTree(p[0],p[2]))return drawTree(consumeTree,p,h,idx,rnd,near,winter);
 // Three procedural summer roots block the existing m60626.5 paved branch.
 // Geometry and contacts are omitted together; the original seed is consumed.
 if(!winter&&((Math.abs(p[0]-16785.413952)<.01&&Math.abs(p[2]-25092.611541)<.01)||(Math.abs(p[0]-16790.842253)<.01&&Math.abs(p[2]-25088.192337)<.01)||(Math.abs(p[0]-16800.241417)<.01&&Math.abs(p[2]-25078.546245)<.01)))return drawTree(consumeTree,p,h,idx,rnd,near,winter,true);
 // Keep seeded positions everywhere else identical; omit geometry AND its collider.
 if((Math.abs(p[0]+17923.22)<.42&&Math.abs(p[2]+13997.71)<.41)||(Math.abs(p[0]+18322.10)<.37&&Math.abs(p[2]+14922.00)<.38)||stairCorridor(p[0],p[2])||cinemaCourt(p[0],p[2])||sedovaVerge(p[0],p[2])||cutting(p[0],p[2])||clinicPlaza(p[0],p[2])||underSpanPlan(p[0],p[2],2.7)||insideBuilding(p[0],p[2]))return drawTree(consumeTree,p,h,idx,rnd,near,winter);
 b.metal.contact?.circle(p[0],p[1]-.25,p[2],clamp(.015*h,.065,.37),h+.35,'tree');
 // Timiryazev, geo/planting.json [10][1]. Keep the existing crown
 // orientation and colour samples. Isolate extra trunk draws from the stand.
 if(!near&&p[0]===-17912.3&&p[2]===-14065.2&&idx===0&&h===10.4){
  const local=rng(264131);
  let samples=0;
  return drawTree(b,p,h,idx,()=>samples++<3?rnd():local(),true,winter,true)
 }
 drawTree(b,p,h,idx,rnd,near,winter,true)
}
async function planting(){
 return plantingData??=(fetch(new URL('geo/planting.json',import.meta.url)).then(r=>r.json()));
}
function plantStands(world,i,b,list,from=0,to=list?.length??0,rnd=rng(i*61+991)){
 const r=world.route;
 for(let idx=from;idx<to;idx++){
  const [x,z,height,kind,d]=list[idx];
  const p=r.past(x,z),w=width(p.s),gap=d<0?w.l-d:d-w.edge;
  if(shoreLot(p.s,d))continue;
  // Do not seed trees or hidden trunk contacts inside the fenced worksite.
  // Consume the same foliage stream so later positions remain deterministic.
  if(i===2&&p.s>637&&p.s<731.2&&p.d>11&&p.d<40&&kind<6){
   drawTree(consumeTree,[x,p.y,z],height,kind,rnd,Math.abs(d)<31,world.winter);continue
  }
  if(x>-18431&&x<-18258&&z>-15504&&z<-15466)continue;
  if(gap<3.6&&curbReserved(r,p.s,Math.sign(d)))continue;
  const y=world.ground(x,z,p);
  if(p.s>7360&&p.s<8360&&reservoirBed(x,z,y)<-.42)continue;
  if(kind<6){
   const detail=Math.abs(d)<31;
   tree(b,[x,y,z],height,kind,rnd,detail,world.winter);
   if(detail&&gap<4.2){
    const base=axis(x,p.y+.121,z,p.h);
    b.solid.box(base,0,-.042,0,1.14,.046,1.14,world.winter?0xc1cfdb:0x433e37);
    for(const k of [-.54,.54])b.metal.box(base,k,0,0,.043,.018,1.14,0x64635a);
    for(const k of [-.54,.54])b.metal.box(base,0,0,k,1.13,.018,.043,0x64635a)
   }
  }else if(!world.winter)bush(b,[x,y+.12,z],height,kind-3,rnd,true);
  else tree(b,[x,y,z],height*1.14,4,rnd,false,true)
 }
}
const mid=(a,b,t=.5)=>a.map((v,i)=>mix(v,b[i],t));
const palette=[0x675e55,0x69705d,0x535b61,0x6a453b,0x734b42,0x545e68,0x5d706a];
const front=[0xe8ecf1,0xe3dbce,0xeee7d9,0xf5eddf,0xe8eeff,0xd4e5e0,0xfffcf6];
const skip=new Set([...ringIds,...timberIds,...sovietIds,...kirovIds,...leninaIds,...outerIds,...boulevardIds,...theatreIds,...quayIds,...bayIds,...shoreSites,...cottageIds,156753648,161547494,121410047,161547511,80238973,263772988]);
// Baikalskaya 108, facing the fountain. The mapped outline omits levels.
// Keep all four original edges. Only the wall tops follow the taller roof.
function furExchange(b,world,id,poly,y){
 const S=b.solid,H=24.6,ice=world.winter,detail=!world.mobile&&desktopTier===0;
 const stone=0x91877b,frame=0xd8d5c9,steel=0x555353;
 b.solid.contact?.house(id,poly,y-6,H+6);
 const corners=poly.map(([x,z])=>[x,y,z]),top=corners.map(a=>raise(a,H));
 S.quad(top[0],top[3],top[2],top[1],ice?0xe4eaed:0x696966);
 // Outside is on the right of the directed edge (negative local depth).
 for(let i=0;i<4;i++){
  const j=(i+3)%4,a=corners[i],v=corners[j];
  const L=Math.hypot(v[0]-a[0],v[2]-a[2]);
  const p=axis(...a,Math.atan2(v[2]-a[2],v[0]-a[0]));
  const pt=(x,h,d)=>at(p,x,h,-d);
  const panel=(x,h,w,l,d,c)=>S.quad(pt(x-w/2,h,d),pt(x+w/2,h,d),
   pt(x+w/2,h+l,d),pt(x-w/2,h+l,d),c);
  b.concrete.quad(raise(a,-6),raise(v,-6),raise(v,2.59),raise(a,2.59),0x776f66,[0,0,L/3,2.86]);
  S.quad(raise(a,2.59),raise(v,2.59),top[j],top[i],i===3?stone:0x898177);
  panel(L/2,H-1.13,L,.09,.024,0x5f5952);
  panel(L/2,H-.13,L,.13,.035,ice?0xe3e7e7:0xa79e91);
  if(i===0){
   // Short return over the adjoining low building, visible in the oblique view.
   for(let n=0;n<4;n++)for(let row=0;row<2;row++){
    const x=L*(.24+n*.17),h=12.77+row*5.16;
    panel(x,h,1.94,2.06,.026,0xbfb8aa);
    panel(x,h+2.06,1.94,1.9,.034,0x545c5e);
    panel(x,h+2.06,.082,1.9,.063,frame)
   }
  }
  if(i!==3)continue;
  // Eight bays. The two outer windows have fewer lights. The upper
  // three rows share the same axes as the ground-floor shop openings.
  const pane=[0x474748,0x555654,0x555050,0x43494d,0x4d4a49];
  const bay=[.088,.194,.316,.438,.56,.682,.804,.912];
  panel(L/2,7.08,L,.86,.045,0xd5d5cb);
  for(let n=0;n<bay.length;n++){
   const x=L*bay[n],edge=n===0||n===7,w=L*(edge?.066:.097);
   if(detail)panel(x-w*.5-.32,8.01,.052,H-9.15,.013,0x786f65);
   for(let row=0;row<4;row++){
    if(row===0&&n===1)continue;
    const h=3.23+row*5.16;
    panel(x,h,w,3.35,.027,frame);
    panel(x,h+.106,w-.205,3.12,.051,pane[(n+row*2)%pane.length]);
    panel(x,h+1.36,w,.106,.074,frame);
    const lights=edge?3:4;
    for(let j=1;j<lights;j++)panel(x+w*(j/lights-.5),h,.093,3.35,.079,frame);
    if(detail)panel(x,h-.17,w+.09,.16,.058,0x665e58)
   }
   if(n!==1)panel(x,.64,w*.82,1.24,.031,0x45474a)
  }
  const door=L*bay[1];
  panel(door,.1,6.29,7.87,.073,0x263136);
  panel(door,.19,5.42,6.71,.094,0x522628);
  for(const h of [.35,3.38])panel(door,h,4.61,2.54,.109,0x25262a);
  panel(door,.29,.138,5.83,.134,0x482f2a);
  panel(door,2.55,5.87,.51,.146,0x381f21);

  // Red rooftop letters, drawn with straight strokes in the solid batch.
  const stroke=(a,c,x,z,w,d,tone)=>{
   const u=x-a,v=z-c,f=.5*w/Math.hypot(u,v);
   const point=(l,h,s)=>pt(l+s*v*f,h-s*u*f,d);
   S.quad(point(a,c,1),point(x,z,1),point(x,z,-1),point(a,c,-1),tone)
  };
  const strokes={
   'М':['0008','0824','2448','4840'],'Е':['0008','0848','0434','0040'],
   'Х':['0048','0840'],'А':['0028','2840','1333'],'С':['0008','0848','0040'],
   'И':['0008','0048','4840'],'Б':['0008','0848','0444','4440','4000'],
   'Р':['0008','0848','4844','4404']
  };
  const title='МЕХА СИБИРИ',step=L*.031;
  panel(L*.827,H+.08,step*11,.176,-.26,steel);
  for(const k of [-4,0,4])panel(L*.827+step*k,H,.12,.12,-.26,steel);
  for(let n=0;n<title.length;n++){
   const x=L*.827+step*(n-5.4);
   for(const [a,c,u,v] of strokes[title[n]]||[]){
    stroke(x+a*.31,H+.22+c*.19,x+u*.31,H+.22+v*.19,.256,-.23,0xa22f2a)
   }
  }
  // Open antenna frame. Two intersecting elevations share the roof centre.
  const cx=L*.55,cz=-8.6;
  for(const d of [-1,1]){
   stroke(cx+1.63*d,H,cx+1.63*d,H+12.74,.16,cz,steel);
   if(detail)for(let n=0;n<3;n++){
    const h=H+n*4.1;
    stroke(cx+1.63*d,h,cx-1.63*d,h+4.1,.099,cz-.08*d,steel)
   }
   const a=pt(cx,H,cz+d*1.45),u=pt(cx,H,cz+d*1.45+.17*d);
   S.quad(a,u,raise(u,12.74),raise(a,12.74),steel)
  }
  for(const h of [H+4.27,H+9.84,H+12.53]){
   panel(cx,h,5.84,.264,cz,steel);
   const a=pt(cx,h,cz-2.42),u=pt(cx,h,cz+2.42);
   S.quad(u,a,raise(a,.264),raise(u,.264),steel)
  }
 }
}
function house(b,r,world,d,detail,g){
 const [id,levels,usage,path]=d;
 if(id===656135883)return; // Replaced once in mappedDetails, including its body.
 if(path.length<8||serviceBuildings(id)||shoreSites.has(id)||modelledMarketIds.has(id))return;
 const rnd=rng(id);
 const poly=[];
 const shop=id===139438890?r.at(5224):null;
 for(let i=0;i<path.length-2;i+=2){
  // The simplified street is 1.02 m wider than the OSM kerb here.
  // Keep the entire shop, including its collider, behind the pavement.
  poly.push([path[i]-(shop?1.84*shop.rx:0),path[i+1]-(shop?1.84*shop.rz:0)])
 }
 // The old generic log facade stood across the observed fenced yard.
 // Retain both rear corners of this OSM building, and leave all other
 // footprints alone. Recess its two road-front vertices behind the gate.
 // The rear depth is not a surveyed floor plan; the footprint remains closed.
 if(id===519206547)for(const v of poly){
  const n=r.past(v[0],v[1],68698);
  if(n.d>-13){const back=Math.min(5.4,Math.max(0,n.d+13.8));v[0]-=n.rx*back;v[1]-=n.rz*back}
 }
 let x=0,z=0;
 for(const p of poly){x+=p[0]/poly.length;z+=p[1]/poly.length}
 const point=r.past(x,z),s=point.s,dist=point.dist;
 if(Math.abs(s-FUEL)<66&&point.d>4&&point.d<95)return;
 if(s<100&&dist>100&&point.d>0)return;
 if(s>64739&&point.d>point.bank-1)return;
 const near=dist<100,old=s<3150||usage===1||s>64789;
 const area=Math.abs(T.ShapeUtils.area(poly.map(v=>new T.Vector2(...v))));
 if(area<14)return;
 // The 1952 houses on Baikalskaya 166, 168 and 170 have two
 // storeys each. Their OSM outlines omit building:levels.
 const lisikha1952=id===128489325||id===128489326||id===859716259;
 const floors=levels||(lisikha1952?2:(usage===1||usage===4||area<78)?1:usage===2?5:old?2:(s>6489&&s<65989?2:3));
 const low=usage===1||floors<=2;
 let style=s>66989?(low?5:[5,9,10,7][Math.floor(rnd()*4)]):old?(usage===1||s>2580&&low&&rnd()>.22?5:Math.floor(rnd()*5)):6+(usage===3?5:Math.floor(rnd()*5));
 if(s<210&&near&&point.d<0)style=0;
 if(s>64489||s>14489&&low||usage===1&&s>2420&&low)style=Math.floor(rnd()*6);
 const tall=style<5?4.05:style===5?3.14:3.05;
 const h=floors*(s>64489&&low?3.13:tall)+.52;
 let y=world.ground(x,z,point);
 const drop=s>64989?18:6;
 if(id===129747922&&poly.length===4)return furExchange(b,world,id,poly,y);
 if(id===80579447)return clinic(b,g,world,id,poly);
 if(s>865&&s<1025&&chkalova(b,g,world,id,poly,y,tree))return;
 if(id===129207345)return lenina13a(b,world,poly);
 if(id===105819621)return yardPassage(b,world,id,poly,y,h,g);
 if(s>4028&&s<4220&&trilisseraPlot(world,b,g,id,poly))return;
 // The kiosk builder owns its exact rectangular body and entrance contacts.
 if(id===838952470){novaKiosk(world,b,g,poly);return}
 if((id===793644856||id===907753041)&&frontage31(world,b,g,id,point,poly))return;
 // The Altan yurt builder owns the exact visible circular shell.
 if(s>68000&&id===907753043&&shorePlace(b,g,id,poly,point,y,world.winter))return;
 // This mapped cafe owns the actual one-storey walls and pitched roof.
 if(s>68000&&(id===519206520||id===519206557)&&lakeHouse(world,b,g,id,point,poly))return;
 // Gorkogo 69 school has two visible storeys; use its own geometry contacts.
 if(s>68000&&id===418577797&&lakeHouse(world,b,g,id,point,poly))return;
 // This one hillside building owns the surveyed-model wall/roof contact.
 if(s>71900&&id===287000357&&hillsideLot(b,world,id,poly))return;
 // The three mall wings own their boxes in sector 11. Four overlapping
 // survey outlines in sector 10 extended into open space behind them.
 // In Nikola the hillside cuts through the modelled roofs. Register those
 // houses once in wings(), with the same transformed plan and wall heights.
 if(id===727086191||id===727086189||id===232983995||id===232983999||
    id===255534491||id===255534492||id===255534495||id===255534488)return;
 b.solid.contact?.house(id,poly,y-drop,drop+h);
 if(s>5700&&s<5885&&tsimlyanskayaPlot(world,b,g,id,poly))return;
 if(s>71900&&hillsideLot(b,world,id,poly))return;
 if(s>68000&&shorePlace(b,g,id,poly,point,y,world.winter))return;
 if(id===445262804){novaDacha(world,b,g,poly);return}
 if(s>68000&&lakeHouse(world,b,g,id,point,poly))return;
 if(skip.has(id))return;
 const corners=poly.map(([x,z])=>[x,y,z]);
 const port=id===263772993||id===263772994;
 const tint=panelRowTone(id);
 const eave=world.winter?0xc6cdd6:port?0x285e91:palette[Math.floor(rnd()*palette.length)];
 const color=port?0xe1e3df:front[Math.floor(rnd()*front.length)];
 const wallTone=tint??color;
 const pts=poly.map(v=>new T.Vector2(...v)),faces=T.ShapeUtils.triangulateShape(pts,[]);
 // Gorkogo 89: both direct 2026 views show a low single-level street shell.
 // Keep the original h/floors for physical walls and trim contact. These
 // are conservative visual proportions, not surveyed building dimensions.
 const clubShape=id===263772992&&corners.length===4,visualH=clubShape?3.40:h,visualFloors=clubShape?1:floors;
 const top=corners.map(v=>raise(v,visualH));
 if(port){
  // Shallow cornice on the existing lakefront footprints. Keep the
  // roof silhouette legible even from a low view across the terrace.
  for(let j=0;j<top.length;j++){
   const a=top[j],v=top[(j+1)%top.length];
   const lip=([u,y,w])=>[x+(u-x)*1.071,y-.47,z+(w-z)*1.071];
   b.solid.quad(lip(a),lip(v),v,a,eave);
   b.solid.quad(raise(lip(a),-.19),raise(lip(v),-.19),lip(v),lip(a),eave)
  }
 }
 if(id===128489325&&top.length===4){
  // Actual 2026 views show a low hipped galvanized cap, not a flat top.
  // A restrained illustrative roof above the old wall top. Existing plan,
  // walls, colors, doors and physical house contact stay exactly as before;
  // no measured ridge height, chimney or dormer is inferred.
  const longFirst=Math.hypot(top[1][0]-top[0][0],top[1][2]-top[0][2])>=Math.hypot(top[2][0]-top[1][0],top[2][2]-top[1][2]);
  const [A,B,C,D]=longFirst?top:[top[1],top[2],top[3],top[0]],l=mid(A,D),r=mid(B,C);
  const length=Math.hypot(r[0]-l[0],r[2]-l[2]),width=(Math.hypot(A[0]-D[0],A[2]-D[2])+Math.hypot(B[0]-C[0],B[2]-C[2]))*.5;
  const inset=Math.min(.40,width*.5/Math.max(.01,length)),left=raise(mid(l,r,inset),2),right=raise(mid(l,r,1-inset),2);
  const gray=world.winter?0xc6cdd6:0x858b8e;
  const roofTri=(a,c,d)=>{
   const U=c.map((v,i)=>v-a[i]),V=d.map((v,i)=>v-a[i]);
   let n=[U[1]*V[2]-U[2]*V[1],U[2]*V[0]-U[0]*V[2],U[0]*V[1]-U[1]*V[0]];
   if(n[1]<0){[c,d]=[d,c];n=n.map(v=>-v)}
   const k=Math.hypot(...n)||1;
   b.solid.tri(a,c,d,gray,undefined,n.map(v=>v/k))
  };
  roofTri(A,B,right);roofTri(A,right,left);roofTri(B,C,right);
  roofTri(C,D,left);roofTri(C,left,right);roofTri(D,A,left)
 }else for(const [a,i,j] of faces)b.solid.tri(top[a],top[j],top[i],id===101186190&&!world.winter?0x828b8d:eave);
 const village=(s>64489||s>14489&&low||usage===1&&s>2420&&low);
 // 4650 m: the grey foreground block is distinct from the red courtyard block.
 const frontage=id===101122962,panels=port||frontage;
 const tiles=panels?b.modern:village?b.wood:style<6?b.old:b.modern;
 const row=panels?.5:style%6>=3?0:.5,col=panels?0:(style%3)/3;
 // A fan to the mean can span the empty courtyard of a concave plan.
 const winding=T.ShapeUtils.area(pts);
 const convex=poly.every(([x,z],i)=>{
  const [u,v]=poly[(i+1)%poly.length],[a,b]=poly[(i+2)%poly.length];
  const turn=(u-x)*(b-v)-(v-z)*(a-u);
  return turn*winding>=-.001
 });
 const rise=!convex||lisikha1952?0:port?2.36:low&&area<1140?(usage===1||s>64589?1.82+rnd()*1.23:1.04):0;
 const visualRise=clubShape?1.56:rise;
 if(id===776679515&&corners.length===4)return ringPost(world,b,corners,top,[x,y+h+rise,z],eave);
 let hasDoor=false;
 for(let j=0;j<corners.length;j++){
  const k=(j+1)%corners.length;
  const a=corners[j],v=corners[k],dx=v[0]-a[0],dz=v[2]-a[2],len=Math.hypot(dx,dz);
  if(len<.1)continue;
  const sy=y+.43,baseA=[a[0],sy,a[2]],baseV=[v[0],sy,v[2]];
  b.concrete.quad(raise(a,-(s>64989?18:6)),raise(v,-(s>64989?18:6)),baseV,baseA,0x8c827e,[0,0,len/3,1.8]);
  if(style===5||low){
   if(visualRise)b.solid.tri(top[j],top[k],[x,y+visualH+visualRise,z],eave,undefined,[.2,.96,.2])
  }
  if(id===101186190&&corners.length===12&&j===11){
   // Baikalskaya 131, the source-visible cyan civic front in actual
   // 2026 views #271–273. Two storeys and arched closed garage doors;
   // bay counts are illustrative, not survey measurements. Keep the
   // existing concave footprint, base, roof shape and perimeter contacts.
   const nx=-dz/len,nz=dx/len;
   const face=(u,Y,o=0)=>[a[0]+u*dx+nx*o,y+Y,a[2]+u*dz+nz*o];
   const band=(l,r,b0,t,c,o=0)=>b.solid.quad(face(l,b0,o),face(r,b0,o),face(r,t,o),face(l,t,o),c);
   const upper=h*.508,wall=0x65b3ce,tint=0x4ea0b8,frame=0xe0ded2,door=0x516875;
   band(0,1,.43,upper,tint);band(0,1,upper,h,wall);
   band(0,1,upper-.085,upper+.095,0xdcdfd8,.016);
   const n=4,rad=Math.min(1.86,(upper-.75)*.46),spring=upper-rad-.24,baseY=.56;
   for(let i=0;i<n;i++){
    const u=(i+.5)/n,R=rad/len,outer=(rad+.16)/len;
    // The top arch is a shallow original decorative panel, not a cut
    // through the existing wall or a new entrance collision.
    band(u-outer,u+outer,baseY,spring,frame,.025);
    band(u-R,u+R,baseY+.12,spring,door,.044);
    const center=face(u,spring,.044);
    for(let k=0;k<12;k++){
     const A=k*Math.PI/12,B=(k+1)*Math.PI/12;
     const arc=(t,r,o)=>face(u+r/len*Math.cos(t),spring+r*Math.sin(t),o);
     b.solid.quad(arc(A,rad+.16,.025),arc(B,rad+.16,.025),arc(B,rad,.025),arc(A,rad,.025),frame);
     b.solid.tri(center,arc(A,rad,.044),arc(B,rad,.044),door,undefined,[nx,0,nz])
    }
    band(u-.034/len,u+.034/len,baseY+.12,spring+.65,0x293d49,.060);
    for(let H of [baseY+.86,baseY+1.68,spring-.17])if(H<spring-.06)band(u-R,u+R,H,H+.036,0x697f88,.061)
   }
   const columns=Math.max(1,Math.round(len/3.7)),lo=upper+(h-upper)*.27,hi=upper+(h-upper)*.76;
   for(let i=0;i<columns;i++){
    const u=(i+.5)/columns,R=.89/len;
    band(u-R-.08/len,u+R+.08/len,lo-.08,hi+.09,frame,.025);
    band(u-R,u+R,lo,hi,0x3c5765,.041);
    band(u-.035/len,u+.035/len,lo,hi,frame,.055)
   }
   // Identical original cornice dimensions and collision parameters. No
   // new door/forecourt access or fence is inferred from the source views.
   if(near){
    const p=axis((a[0]+v[0])*.5,y,(a[2]+v[2])*.5,Math.atan2(dz,dx));
    b.solid.box(p,0,h-.19,0,len+.19,.27,.39,world.winter?0xf0f0ef:0x828b8d)
   }
   continue
  }
  if(id===133025389&&corners.length===12&&j>=9){
   retail126(world,b,a,v,h,j);
   continue
  }
  if(id===80579604&&corners.length===4&&j===2&&floors===4){
   // Baikalskaya 133 near the Donskaya junction. Actual 2026 views
   // #273–275 describe four storeys with an orange/white striped street
   // frontage over modest shops. The stripe/window rhythm is illustrative.
   const nx=dz/len,nz=-dx/len;
   const face=(u,Y,o=0)=>[a[0]+u*dx+nx*o,y+Y,a[2]+u*dz+nz*o];
   const band=(l,r,b0,t,c,o=0)=>b.solid.quad(face(l,b0,o),face(r,b0,o),face(r,t,o),face(l,t,o),c);
   const upper=h*.255,story=(h-upper-.29)/3,orange=0xc98752,cream=0xe6e1d4;
   band(0,1,.43,upper,0xbcbab1);band(0,1,upper,h,orange);
   const n=Math.max(1,Math.round(len/3.27));
   for(let f=0;f<3;f++){
    const Y=upper+story*f,lo=Y+story*.26,hi=Y+story*.81;
    band(0,1,Y-.075,Y+.185,cream,.018);
    for(let i=0;i<n;i++){
     const u=(i+.5)/n,R=.78/len,side=(i+.97)/n,th=.105/len;
     band(u-R-.10/len,u+R+.10/len,lo-.08,hi+.09,cream,.026);
     band(u-R,u+R,lo,hi,0x40525b,.041);
     band(u-.033/len,u+.033/len,lo,hi,cream,.053);
     if(i<n-1)band(side-th,side+th,Y+.185,Y+story-.08,cream,.019)
    }
   }
   for(let i=0;i<10;i++){
    const u=(i+.5)/10,L=u-1.72/len,R=u+1.72/len;
    band(L,R,.73,upper-.25,cream,.020);
    band(L+.09/len,R-.09/len,.95,upper-.42,0x485c60,.036);
    band(u-.04/len,u+.04/len,.95,upper-.42,0xb4bbb5,.051)
   }
   // The existing generic cornice, center doorway and threshold retain
   // exactly their earlier geometry/contact and are emitted unchanged.
   if(near){
    const p=axis((a[0]+v[0])*.5,y,(a[2]+v[2])*.5,Math.atan2(dz,dx));
    b.solid.box(p,0,h-.19,0,len+.19,.27,.39,world.winter?0xf0f0ef:eave);
    if(old&&style!==5)b.solid.box(p,0,sy-y-.06,0,len,.16,.17,0xb7af9f);
    if(len>6.7&&dist<58&&style!==5){
     const dark=usage===3?0x35414b:0x493f3b;
     b.solid.box(p,0,-.17,0,1.83,2.77,.25,0xdbd1be);
     b.solid.box(p,0,-.13,0,1.47,2.58,.29,dark);
     b.solid.box(p,0,2.53,0,2.12,.13,1.53,eave);
     b.solid.box(p,0,.03,0,1.85,.19,1.09,0x827d78);
     b.solid.box(p,.39,.87,0,.055,.31,.36,0xc0ad87);
     if(floors>=2&&len>13&&style<5)for(let k of [-.47,.47])b.solid.box(p,len*k,.46,0,.27,h-.65,.32,0xc3bbad)
    }
   }
   continue
  }
  if(id===1155710126&&corners.length===12&&j>=7&&j<=9){
   hospitalElevation(world,b,a,v,h,j===8);
   continue
  }
  if(id===80579437&&corners.length===4&&j===2&&floors===6){
   // Baikalskaya 155: actual 2026 views #283/284 show pale yellow
   // panels, gray vertical bands and irregular balcony enclosures.
   // The public housing register has five residential storeys. Preserve
   // the existing mapped six-level shell/contact height in this visual
   // scope, but give its visible frontage a five-storey rhythm.
   const nx=dz/len,nz=-dx/len;
   const face=(u,Y,o=0)=>[a[0]+u*dx+nx*o,y+Y,a[2]+u*dz+nz*o];
   const band=(l,r,b0,t,c,o=0)=>b.solid.quad(face(l,b0,o),face(r,b0,o),face(r,t,o),face(l,t,o),c);
   const p=axis((a[0]+v[0])*.5,y,(a[2]+v[2])*.5,Math.atan2(dz,dx));
   const V=Object.create(b.solid,{contact:{value:null}}),wall=0xd2c98e,grey=0x9ca5a6,trim=0xd9dcd5;
   const n=Math.max(1,Math.round(len/3.5)),story=(h-.43-.38)/5;
   band(0,1,.43,h,wall);
   for(let i=0;i<n;i++)if(i%3===1){
    const u=(i+.5)/n;
    band(u-1.11/len,u+1.11/len,.43,h-.18,grey,.016)
   }
   for(let f=0;f<5;f++){
    const Y=.43+story*f,lo=Y+story*.29,hi=Y+story*.77;
    for(let i=0;i<n;i++){
     const u=(i+.5)/n,x=(u-.5)*len,R=.83/len,mode=(i*17+f*7)%7;
     const balcony=f>0&&i%3===1&&mode!==0&&mode!==3;
     if(balcony){
      // A shallow original enclosure silhouette, above the pedestrian
      // zone; not an invented extension to the collision outline.
      const W=2.06,base=Y+.22,top=hi+.11,c=mode%2?0xa9aea9:0xc2c3b9,b=mode===2?0x687d83:trim;
      V.box(p,x,base,.095,W,top-base,.228,c);
      band(u-W*.43/len,u+W*.43/len,lo,hi,b,.226);
      for(const k of [-.54,0,.54]){
       const q=u+k/len;
       band(q-.24/len,q+.24/len,lo+.07,hi-.07,mode%2?0x435c63:0x54676b,.242)
      }
      band(u-W*.5/len,u+W*.5/len,base+.12,lo-.08,mode===4?0x848f91:0xaeb4ad,.225)
     }else{
      band(u-R-.08/len,u+R+.08/len,lo-.083,hi+.09,trim,.019);
      band(u-R,u+R,lo,hi,0x40525b,.034);
      band(u-.034/len,u+.034/len,lo,hi,trim,.050)
     }
    }
   }
   // The existing generic cornice, center doorway and threshold retain
   // their exact earlier geometry and physical contacts.
   if(near){
    b.solid.box(p,0,h-.19,0,len+.19,.27,.39,world.winter?0xf0f0ef:eave);
    if(old&&style!==5)b.solid.box(p,0,sy-y-.06,0,len,.16,.17,0xb7af9f);
    if(len>6.7&&dist<58&&style!==5){
     const dark=usage===3?0x35414b:0x493f3b;
     b.solid.box(p,0,-.17,0,1.83,2.77,.25,0xdbd1be);
     b.solid.box(p,0,-.13,0,1.47,2.58,.29,dark);
     b.solid.box(p,0,2.53,0,2.12,.13,1.53,eave);
     b.solid.box(p,0,.03,0,1.85,.19,1.09,0x827d78);
     b.solid.box(p,.39,.87,0,.055,.31,.36,0xc0ad87);
     if(floors>=2&&len>13&&style<5)for(let k of [-.47,.47])b.solid.box(p,len*k,.46,0,.27,h-.65,.32,0xc3bbad)
    }
   }
   continue
  }
  // Keep the original plinth, closed roof, lot and collision hull.
  if((id===129741541&&j===3||id===100803386&&(j===0||j===3))&&corners.length===4){
   bayApartments(world,b,id,corners[0],corners[j===0?1:3],h,id===100803386&&j===3);
   continue
  }
  // Four identical mapped 335 footprints near the Lisikha stop.
  // The actual short ends facing the main road carry two window
  // axes, not a generic shop entrance or a row of four shop bays.
  if(tint!==undefined&&corners.length===4&&len<13){
   const lane=r.at(s),dx=(a[0]+v[0])*.5-lane.x,dz=(a[2]+v[2])*.5-lane.z;
   if(Math.hypot(dx,dz)<dist-15){
    panelRowEnd(world,b,a,v,h,tint,lane,id);
    continue
   }
  }
  if(len<1.6){
    b.solid.quad(baseA,baseV,top[k],top[j],0xc6bdb2);continue
  }
  const baikal129=id===80579472&&corners.length===4&&j===3&&floors===5;
  const school93=id===263772991&&corners.length===10&&j===9&&floors===3;
  if(baikal129){
   // The long gray five-storey road facade of Baikalskaya 129, observed
   // in the 2026 forward panorama #269–271. Window rhythm is illustrative,
   // not a counted survey; the existing footprint and entrance stay put.
   const nx=dz/len,nz=-dx/len;
   const face=(u,Y,o=0)=>[a[0]+dx*u+nx*o,y+Y,a[2]+dz*u+nz*o];
   const band=(l,r,b0,t,c,o=0)=>b.solid.quad(face(l,b0,o),face(r,b0,o),face(r,t,o),face(l,t,o),c);
   const upper=3.63,story=(h-upper-.31)/4;
   band(0,1,.43,upper,0x848786);
   band(0,1,upper,h,0xa9aaa6);
   band(0,1,upper-.10,upper+.10,0x777d7d,.016);
   for(let f=0;f<4;f++){
    const z0=upper+story*f,lo=z0+story*.26,hi=z0+story*.81,columns=Math.max(1,Math.round(len/3.3));
    for(let i=0;i<columns;i++){
     const u=(i+.5)/columns,L=u-.87/len,R=u+.87/len;
     band(L,R,lo-.08,hi+.09,0x717777,.020);
     band(L+.09/len,R-.09/len,lo,hi,0x39464d,.036);
     band(u-.033/len,u+.033/len,lo,hi,0xc0c4c0,.051)
    }
   }
   const shops=8;
   for(let i=0;i<shops;i++){
    const u=(i+.5)/shops,L=u-1.82/len,R=u+1.82/len;
    // Keep the original generic center entry geometry and doorway clear.
    band(L,R,.76,3.04,0xc5c7bf,.020);
    band(L+.105/len,R-.105/len,.95,2.88,0x43575c,.035);
    band(u-.045/len,u+.045/len,.95,2.88,0xb6bbb5,.051)
   }
   const rail=Object.create(b.solid,{contact:{value:null}}),n=Math.ceil((len-.6)/3.45);
   const u0=.3/len,u1=1-u0,bar=(u,H)=>face(u,h+H,-.24),c=0x5d686c;
   for(let i=0;i<=n;i++){const u=mix(u0,u1,i/n);rail.rod(bar(u,-.055),bar(u,.89),.034,c,4)}
   for(let H of [.43,.87])rail.rod(bar(u0,H),bar(u1,H),.027,c,4)
  }else if(school93){
   // Gorkogo 93: the long street wall in two settled 2026 views is
   // pale sandy brick with thin red courses and tall white T-grid glazing.
   // Preserve the imported 3-storey shell and the existing entrance contact.
   // Reuse the game's brick map; bay counts and colours are illustrative.
   const nx=dz/len,nz=-dx/len,face=(u,Y,o=0)=>[a[0]+u*dx+nx*o,y+Y,a[2]+u*dz+nz*o],N=[nx,0,nz];
   const band=(l,m,b0,t,c,o=.018)=>b.solid.quad(face(m,b0,o),face(l,b0,o),face(l,t,o),face(m,t,o),c,undefined,N);
   const brick=(lo,hi,c)=>b.brick.quad(face(1,lo),face(0,lo),face(0,hi),face(1,hi),c,[len/2.5,lo/1.5,0,hi/1.5],N);
   const story=(h-.43)/3,wall=0xe0cba3,red=0xb47c65,white=0xe8e8e1;
   let from=.43;
   for(const H of [.43+story,.43+story*2,h-.37]){
    brick(from,H-.055,wall);brick(H-.055,H+.04,red);from=H+.04
   }
   brick(from,h,wall);
   const n=Math.max(1,Math.round(len/3.28)),wide=1.86/len,frame=.095/len;
   for(let f=0;f<3;f++)for(let k=0;k<n;k++){
    const u=(k+.5)/n,Y=.43+story*f,lo=Y+story*.245,hi=Y+story*.787,l=u-wide*.5,m=u+wide*.5;
    if(f===0&&Math.abs(u-.5)*len<4.2)continue;
    const glass=(k*7+f*3)%5===0?0x879a9d:0x627779;
    band(l,m,lo,hi,white,.024);
    band(l+frame,m-frame,lo+.09,hi-.09,glass,.037);
    for(const t of [-1,1]){
     const q=u+t*wide/6;
     band(q-.028/len,q+.028/len,lo+.09,hi-.09,white,.049)
    }
    const transom=lo+(hi-lo)*.72;
    band(l+frame,m-frame,transom-.031,transom+.031,white,.050)
   }
   // The photographed three-part entrance is schematic at the original
   // door centre; the two side panels are decorative on the existing wall.
   for(const k of [-1,1]){
    const u=.5+k*2.7/len,l=u-1.11/len,m=u+1.11/len;
    band(l,m,.48,2.43,white,.027);
    band(l+.09/len,m-.09/len,1.27,2.34,0x76898c,.041);
    band(u-.034/len,u+.034/len,1.27,2.34,white,.053)
   }
  }else{
   const num=Math.max(1,Math.round(len/(style<6?3.22:3.59))),red=near?1:0;
   let horiz=near?Math.ceil(num/3):Math.max(1,Math.ceil(num/5));
   const vert=near?Math.ceil(visualFloors/3):Math.max(1,Math.ceil(visualFloors/5));
   for(let n=0;n<horiz;n++)for(let f=0;f<vert;f++){
    const ta=n/horiz,tb=(n+1)/horiz;
    const la=mid(baseA,baseV,ta),lb=mid(baseA,baseV,tb);
    const ha=(visualH-.43)*f/vert,hb=(visualH-.43)*(f+1)/vert;
    const repeat=clamp(Math.round(num/horiz),1,3),vrep=clamp(Math.round(visualFloors/vert),1,3);
    if(frontage&&f===0&&len>13){
     // Separate shop glazing from the residential storeys, same footprint.
     tiles.quad(la,lb,raise(lb,2.95),raise(la,2.95),0xa4aeb3,[.669,.003,.997,.163],undefined,.71);
     tiles.quad(raise(la,2.95),raise(lb,2.95),raise(lb,hb),raise(la,hb),color,[col+.002,row+.003,col+repeat/9-.002,row+.164]);
     continue
    }
    tiles.quad(raise(la,ha),raise(lb,ha),raise(lb,hb),raise(la,hb),wallTone,[col+.002,row+.003,col+repeat/9-.002,row+vrep/6-.003],undefined,f===0?.78:1)
   }
  }
  if(near){
   const mx=(a[0]+v[0])*.5,mz=(a[2]+v[2])*.5;
   const p=axis(mx,y,mz,Math.atan2(dz,dx));
   b.solid.box(p,0,visualH-.19,0,len+.19,.27,.39,world.winter?0xf0f0ef:eave);
   if(old&&style!==5)b.solid.box(p,0,sy-y-.06,0,len,.16,.17,0xb7af9f);
   if(len>6.7&&dist<58&&style!==5){
    const dark=school93?0xe5e5dd:usage===3?0x35414b:0x493f3b;
    b.solid.box(p,0,-.17,0,1.83,2.77,.25,school93?0xe8e8e0:0xdbd1be);
    b.solid.box(p,0,-.13,0,1.47,2.58,.29,dark);
    b.solid.box(p,0,2.53,0,2.12,.13,1.53,school93?0x603333:eave);
    b.solid.box(p,0,.03,0,1.85,.19,1.09,0x827d78);
    b.solid.box(p,.39,.87,0,.055,.31,.36,0xc0ad87);
    if(school93){
     // The existing centre threshold, door and hood contacts stay byte
     // exact; only the observed broad maroon hood gets visual extensions.
     const V=Object.create(b.solid,{contact:{value:null}}),Q=(u,Y,o)=>at(p,u,Y,o),maroon=0x603333,W=8.6;
     for(const k of [-1,1])V.box(p,k*(W+2.12)/4,2.53,0,(W-2.12)/2,.13,1.53,maroon);
     const lowL=Q(-W/2,2.66,.765),lowR=Q(W/2,2.66,.765),highL=Q(-W/2,2.91,.02),highR=Q(W/2,2.91,.02);
     V.quad(lowR,lowL,highL,highR,world.winter?0xcbd1d3:maroon);
     V.tri(lowL,Q(-W/2,2.66,.02),highL,maroon,undefined,[-p.rx,0,-p.rz]);V.tri(lowR,highR,Q(W/2,2.66,.02),maroon,undefined,[p.rx,0,p.rz]);
     const door=(l,m,b,t,col,o)=>V.quad(Q(m,b,o),Q(l,b,o),Q(l,t,o),Q(m,t,o),col);
     door(-.62,.62,1.19,2.31,0x697f83,.172);door(-.036,.036,1.19,2.31,0xe8e8e0,.184)
    }
    if(floors>=2&&len>13&&style<5)for(let k of [-.47,.47]){
     if(clubShape){
      // Preserve the exact old generic trim collision, while the
      // visible pilaster now meets the single-level cornice.
      b.solid.contact?.column(p,len*k,.46,0,.27,h-.65,.32);
      const visual=Object.create(b.solid);visual.contact=null;
      visual.box(p,len*k,.46,0,.27,visualH-.65,.32,0xc3bbad)
     }else b.solid.box(p,len*k,.46,0,.27,h-.65,.32,0xc3bbad)
    }
   }
  }
 }
}
// Two local exclusions for procedural trees only. Keep the RNG sequence
// (and the low verge cover) so the rest of each forest stays in place.
function tractOpening(seg,x,z){
 if(seg===86){
  // One winter trunk on a paved triangle of the Patrony exit (406401484).
  return Math.abs(x+3543.452)<.05&&Math.abs(z+4807.095)<.05
 }
 if(seg!==68||x< -5707.81||x> -5638.68||z< -8864.05||z> -8781.13)return false;
 // Conservative interior of the opening on Sentinel-2, 12 Aug 2026.
 // OSM wood corners 253313264, 253313265 and the 406401455 junction.
 const ax=-5707.81,az=-8864.05,bx=-5682.96,bz=-8801.26,cx=-5638.68,cz=-8781.13;
 return (bx-ax)*(z-az)<(bz-az)*(x-ax)&&
        (cx-bx)*(z-bz)<(cz-bz)*(x-bx)&&
        (ax-cx)*(z-cz)<(az-cz)*(x-cx)
}
function scatter(b,r,world,seg,roads){
 const rnd=rng(seg*1294129+511),lo=seg*250;
 // Preserve the original RNG stream, but never register a collision
 // cylinder for a tree that was intentionally removed from the visual lot.
 const hidden=seg===63||seg===64||seg===193?consumeTree:null;
 const town=isTown(lo),step=town?7.34:5.16;
 for(let s=lo;s<Math.min(lo+250,LENGTH+33);s+=step){
  const u=s+rnd()*step;
  const w=width(u),p=r.at(u),river=onCoast(u)||p.bank<100;
  for(let sign of [-1,1]){
   if(sign===1&&(u<535||u>67089||u>FUEL-105&&u<FUEL+110))continue;
   if(u<10789)continue;
   if(sign<0&&u>64470&&shoreLot(u,-8))continue;
   if(town&&rnd()<.28&&!(u>830&&u<1340))continue;
   let k=town?4:7;
   if(u<590&&sign<0)k=2;
   for(let j=0;j<k;j++){
    const near=j<2,park=u>840&&u<1260&&sign<0;
    let dist=town?(j===0?2.45+rnd()*1.7:8+j*4+rnd()*(park?35:13)):4.4+j*j*2.7+rnd()*4.8;
    if(u>=22504&&u<64639&&j<2)dist+=1.25+1.22*Math.sin(u*.024+sign);
    if(u>=22504&&u<64639){
     if(sign>0&&Math.abs(u-56146)<15&&dist<9.5)continue;
     if(u>53889&&u<56897&&j<2)dist+=3.8
    }
    if(sign<0&&u>64620){
     if(u>68250&&u<69026||u>69170&&u<69874||u>70114)dist+=24;
     else if(u>67540&&u<67721)dist+=8;
     else dist+=1.55
    }
    const d=(sign===1?w.edge:w.l)+dist*sign;
    if(serviceClearing(u,d)||shoreLot(u,d))continue;
    if(dist<clearing(u,sign)||exitNear(u,sign,dist,3.8))continue;
    if(sign>0&&river&&d>=p.bank-2)continue;
    if(j<3&&town&&curbReserved(r,u,sign))continue;
    if(town&&j===0&&roads.some(v=>Math.abs(v-u)<11))continue;
    if(u<380&&sign<0&&(u<82||u>242))continue;
    if(u>2420&&u<2600&&Math.abs(d)<36)continue;
    if(u>70789&&town&&rnd()>.38)continue;
    const [x,,z]=at(p,d,0,j?rnd()*8:0);
    if(branchNear(r,x,z))continue;
    if(u<22590&&sign<0){
     if((otherRoad(r,x,z)?.off??1e3)<5.4)continue;
     // Open cuttings and young scrub alternate with dense pine stands.
     if(u<16634&&d>-30||u>=20100&&u<21004&&d>-89||u>21890&&d>-220)continue
    }
    const y=dist>10||u>64460?world.ground(x,z)-.35:p.y+(town?.05:-.16);
    const id=town&&u<7189?Math.floor(rnd()*3):[4,3,4,1,3,4,5,4,3,3,4][Math.floor(rnd()*11)];
    let height=town?6+rnd()*11:8+rnd()*15;
    if(!town&&j>3)height*=1.43;
    if(!town&&j<2)height*=.75+.27*rnd();
    if(dist>15&&!town&&y<-1&&river)continue;
    if(onStopPad(r,u,x,z,dist<17)||tractOpening(seg,x,z))drawTree(consumeTree,[x,y,z],height,id,rnd,near,world.winter);
    else if(seg===258&&sign>0&&apronClearing(r,x,z))drawTree(consumeTree,[x,y,z],height,id,rnd,near,world.winter);
    else if(hidden&&courtyard(u,d))drawTree(hidden,[x,y,z],height,id,rnd,near,world.winter);
    else tree(b,[x,y,z],height,id,rnd,near,world.winter)
   }
  }
 }
}
// All detailed tiles start from the same horizontal grid. Never attach the
// template to the scene: every tile owns and disposes its own attributes.
let groundGrid;
function groundMesh(world,cx,cz,size,n){
 if(!groundGrid||groundGrid.parameters.width!==size||groundGrid.parameters.widthSegments!==n){
  groundGrid=new T.PlaneGeometry(size,size,n,n).rotateX(-Math.PI/2)
 }
 const mesh=groundGrid.clone();
 const pos=mesh.attributes.position,uv=mesh.attributes.uv,colors=new T.Float32BufferAttribute(pos.count*3,3);
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i)+cx,z=pos.getZ(i)+cz;
  const p=world.route.past(x,z);
  const h=world.contactGround(x,z,p);
  pos.setXYZ(i,x,p.s>68200?shoreVisual(p,h):h,z);uv.setXY(i,x/9,z/9);
  const c=landTone(x,z,world.winter,isTown(p.s)?1-smooth(p.dist,7,23):0);
  if(p.s>72300&&h<6.7&&!world.winter)portTone(c,p.s,p.d,h);
  colors.setXYZ(i,c.r,c.g,c.b)
 }
 mesh.setAttribute('color',colors);
 if(!world.mobile&&desktopTier===2)packedTerrainNormals(mesh);
 else mesh.computeVertexNormals();
 const ground=world.distant.groundMaterial(cx,cz),camp=world.mobile?world.mats.campTurf:null,circle=camp?.userData.campCircle;
 // This is a material selection on the already emitted native terrain
 // cell. The fragment limits the floor to the actual fire/guide pocket.
 const receiver=circle&&ground===world.mats.turf&&
  Math.abs(cx-circle[0])<=size*.5+circle[2]&&Math.abs(cz-circle[1])<=size*.5+circle[2];
 const obj=new T.Mesh(mesh,receiver?camp:ground);
 obj.receiveShadow=true;return obj
}
// Check the exact native terrain under all three portions of a 250 m
// authored road sector before handing its visible ownership to the film.
// Ground tiles may load ahead independently of the asynchronous road job.
function filmSectorReady(world,i){
 for(const d of [35,125,215]){
  const p=world.route.at(Math.min(LENGTH,i*250+d));
  if(!world.cells.has(Math.floor(p.x/160)+':'+Math.floor(p.z/160)))return false
 }
 return true
}
// Babr / 3 Iyulya. Sector 8 owns this raised pavement, including its
// rounded end. Follow the existing edge without adding a second deck.
function babrMarker(r,b){
 const edge=[[-17982.143,-14054.683],[-17986.566,-14057.357],[-17987.242,-14057.583],
  [-17987.967,-14057.458],[-17988.518,-14056.982],[-17988.742,-14056.282],
  [-17988.643,-14055.607],[-17986.541,-14050.908]];
 const pos=b.sidewalk.pos,lip=[];
 for(let i=0;i<pos.length;i+=3){
  if(pos[i]<-17989||pos[i]>-17982||pos[i+2]<-14058||pos[i+2]>-14050)continue;
  const j=edge.findIndex(([x,z])=>Math.abs(pos[i]-x)<.003&&Math.abs(pos[i+2]-z)<.003);
  if(j>=0)lip[j]=pos.slice(i,i+3)
 }
 for(let i=1;i<lip.length;i++){
  const a=lip[i-1],c=lip[i];
  if(a&&c)b.solid.quad(a,raise(a,-.135),raise(c,-.135),c,0xaaa79f)
 }
 const q=r.at(2451.628,4.502),eye=r.at(2444.353,.680);
 const p=axis(q.x,q.y+.114,q.z,Math.atan2(q.x-eye.x,eye.z-q.z));
 const face=(x,y,s=-.107)=>at(p,x,y,s),white=0xf5f6ef;
 // The shaft registers one native pole contact. Thin plates stay decorative.
 b.metal.rod(at(p),at(p,0,1.99),.048,0x858d92,8);
 b.metal.box(p,0,.24,-.078,.56,1.12,.05,0x93999a);
 b.solid.quad(face(-.28,.24),face(.28,.24),face(.28,1.36),face(-.28,1.36),white);
 for(const y of [.42,.77,1.12])for(const x of [-.28,.28]){
  const v=(u,h)=>face(u,h,-.112);
  const lo=v(x,y-.16),hi=v(x,y+.005),a=v(0,y),c=v(0,y+.165);
  if(x>0)b.solid.quad(a,lo,hi,c,0xcd2920);else b.solid.quad(lo,a,c,hi,0xcd2920)
 }
 const n=[-p.fx,0,-p.fz],back=[p.fx,0,p.fz];
 const rim=(i,s,t=.39)=>face(t*Math.cos(i*Math.PI/12),1.94+t*Math.sin(i*Math.PI/12),s);
 for(let i=0;i<24;i++){
  const a=rim(i,-.105),c=rim(i+1,-.105),d=rim(i+1,-.066),e=rim(i,-.066);
  b.metal.quad(a,e,d,c,0x92999b);
  b.metal.tri(face(0,1.94,-.066),d,e,0x909597,undefined,back);
  const u=rim(i,-.105,.368),v=rim(i+1,-.105,.368);
  b.solid.quad(a,c,v,u,white,undefined,n);
  b.solid.tri(face(0,1.94,-.105),u,v,0x0755b6,undefined,n)
 }
 for(const side of [-1,1]){
  const v=(x,h)=>face(side*x,1.94+h,-.112);
  const a=v(0,.154),c=v(.06,.206),d=v(.222,-.095),e=v(.156,-.131);
  b.solid.quad(...(side<0?[a,c,d,e]:[e,d,c,a]),white,undefined,n);
  b.solid.tri(v(.254,-.224),...(side>0?[v(.254,.01),v(.056,-.109)]:[v(.056,-.109),v(.254,.01)]),white,undefined,n)
 }
}
export class Scenery{
 constructor(route,scene,mats,winter){
  this.route=route;this.mats=mats;this.scene=scene;this.winter=winter;
  this.mobile=!!globalThis.document?.documentElement?.hasAttribute?.('data-mobile');
  this.epoch=0;
  this.contacts=new TerrainContact(this);
  this.cells=new Map();this.segments=new Map();this.loading=new Map();this.parts=new Map();this.poi=new Map();
  this.group=new T.Group();scene.add(this.group);this.inactive=false;this.pending=[];
  this.distant=new Distant(this,skip);
 }
 ground(x,z,p){
  const r=this.route;p=p||r.past(x,z);
  const s=p.s,d=p.d,dist=p.dist,city=isTown(s),bank=p.bank;
  let h0=p.y-.22;
  const noise=(.68*Math.sin(x*.241+z*.073)*Math.cos(x*.054-z*.137)+.43*Math.sin(z*.197+x*.142))*forecourtNoise(s,d);
  h0+=noise*smooth(dist,city?22:8,city?62:20)*(s<10889?.177:1);
  if(d<0&&s>2485&&s<2644){
   const hill=smooth(s,2485,2522)*(1-smooth(s,2597,2644))*smooth(dist,11.3,25);
   h0+=hill*mix(4.3,3.8,smooth(dist,44,86))
  }
  if(s>9920&&s<10740){
   // The road cuts into a slope below the blocks at 422 Baykalskaya.
   const bankHeight=smooth(s,9920,10136)*(1-smooth(s,10522,10740));
   const ramp=d<0?smooth(dist,17,37):smooth(dist,12,24);
   h0+=bankHeight*ramp*(d<0?5.8:5.1)
  }
  if(s>64420){
   const bankLevel=shoreGround(p);
   if(bankLevel!==null)return bankLevel
  }
  const radius=city?20:11;
  if(gasAccess(s,d))return h0;
  if(dist<radius-1&&!(d>0&&bank<radius+5)){
   // 2026 shore-entry views: the inland rock/earth slope begins just
   // behind the sidewalk. The generic urban 19m flat return discarded
   // bankRidge here and joined its upper side with an abrupt 8–12m wall.
   // Restore the existing measured-ridge curve only within this source
   // bracket. No approach, roadway, curb, lamp or shore profile changes.
   if(s>67984&&s<68264&&d< -8){
    const sample=smooth(s,67984,67999)*(1-smooth(s,68249,68264))*smooth(-d,8,10.5);
    return mix(h0,Math.max(h0,bankRidge(s,-d,p.y,h0,noise)),sample)
   }
   return s>=10745&&s<22504&&d<0?reverseCut(r,x,z,p,h0):h0
  }
  const dem=r.terrain(x,z),rise=s>64589&&d<-13?smooth(dist,15,140)*9:0;
  let h=mix(h0,Math.max(dem+rise+noise*(s<10889?.27:1),h0-(city?7:20)),smooth(dist,radius,city?173:118));
  if(d>0&&(onCoast(s)||bank<265&&s>14989)){
    const water=s<630?-32.8:0;
    const space=s>71558?13.5:s>64689?6.7:12;
    const coast=clamp(bank,space+1,1000);
    h=mix(h0,water-2,smooth(d,Math.max(space,coast-Math.min(coast*.45,11)),coast+3));
    if(d>coast+5)h=water-3;
  }
  if(d<0&&s>64400&&s<=71664)h=bankRidge(s,-d,p.y,h,noise);
  if(d<0&&s>2488&&s<2642)h=mix(h,this.route.raw(2580,2)+3.19,smooth(dist,48,77)*(1-smooth(dist,103,145))*smooth(s,2488,2536)*(1-smooth(s,2614,2642)));
  if(d<0&&s<650)h=Math.max(h,h0-3);
  if(s<1420&&s>710&&d< -19)h=plazaGround(r,p,z,h);
  if(s>7320&&s<8070)h=ringGround(r,x,z,h);
  if(s>10610&&s<22604)h=reverseCut(r,x,z,p,h);
  if(s>13824&&s<14036&&d>9&&d<88)return novaGround(r,p,h);
  return serviceGround(r,s,d,h)
 }
 paving(x,z){return pavingLevel(this,x,z)}
 tile(ix,iz){
  const key=ix+':'+iz;
  if(this.cells.has(key))return;
  const obj=groundMesh(this,ix*160+80,iz*160+80,160,40);
  this.distant.detail(ix,iz,true);
  this.group.add(obj);this.cells.set(key,{ix,iz,obj})
 }
 newLandmark(entry){
  const [id,x,z,ang,label,s]=entry;
  if(this.poi.has(id))return;
  let g;
  try{g=createLandmark(id,this.winter)}catch(e){if(!String(e).includes('Unknown landmark'))throw e;return}
  const p=this.route.at(s);
  g.position.set(x,id==='ferris'?3.3:p.y+(id==='cross'?3.3:id==='gate'?.112:-.02),z);
  g.rotation.y=(id==='ferris'?39:ang)*Math.PI/180;this.group.add(g);
  // Fixed city landmarks have their own compact local coordinate systems.
  // Leave their full geometry and history owners intact between passes.
  if(!this.mobile&&desktopTier===2&&
     (id==='gate'||id==='epiphany'||id==='savior'||id==='government'))
   g.traverse(o=>clipStaticRanges(o,true));
  const box=new T.Box3().setFromObject(g);
  const target=new T.Vector3(x,box.max.y-(box.max.y-box.min.y)*.17,z);
  g.userData.historyId=hKey(id);this.poi.set(id,{s,g,target,label,id})
 }
 async batch(n){
  if(!this.parts.has(n)){
   const task=fetch(new URL('geo/sector-'+String(n).padStart(3,'0')+'.json'+(n===10||n===11?'?v=r109-city-sector':'') ,import.meta.url)).then(r=>{if(!r.ok)throw Error('Не загружен участок №'+n);return r.json()});
   this.parts.set(n,task);
   task.catch(()=>{if(this.parts.get(n)===task)this.parts.delete(n)})
  }
  return this.parts.get(n)
 }
 async segment(i,stream=false){
  if(i<0||i>286||this.segments.has(i))return;
  if(this.loading.has(i))return this.loading.get(i);
  const job=(async()=>{
   const [batch,extra,plants]=await Promise.all([this.batch(Math.floor(i/2)),i%2===0?streetFile(i/2):null,i<44?planting():null]);
   const stale=()=>this.inactive||(this.mobile||stream)&&Math.abs(i-this.focus)>(this.cinematic?this.cinematic.keep:(this.mobile?2:4));
   if(stale())return;
   // During a trip, split expensive, still-distant sectors between frames.
   // Commit contact geometry and render meshes together, after the last yield.
   let start=performance.now();
   const yieldFrame=async()=>{
    await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
    start=performance.now();
    if(stale()){this.drop(g);return true}
    return false
   };
   const lights=[],boats=[],g=new T.Group();
   // Large streamed groups can be off-screen for many frames. Their transforms
   // are immaterial until visible again, just as for hidden traffic.
   const update=g.updateMatrixWorld;let skipped=false;
   g.updateMatrixWorld=function(force){if(!this.visible){skipped=true;return}const refresh=force||skipped;skipped=false;return update.call(this,refresh)};
   const b=Object.fromEntries(Object.keys(this.mats).map(k=>[k,new Batch()]));
   const r=this.route,mid=i*250+125;
   const contacts=this.contacts.begin(i,b);
   const bulbs=[];Object.defineProperty(b,'bulbs',{value:bulbs});
   streets(i,r,b,g,lights,this.winter);
   const mainRoad=roadLimits(b);
   if(i<=1)g.add(makeEmbankment(r,this.winter,i,this.mats));
   if(i<=2)g.add(makeQuay(r,this.winter,i,this.mats));
   streetLife(g,r,i,this.winter,this.mats,b,this);
   const guide=chevrons(r,i,g);
   if(stream&&performance.now()-start>3&&await yieldFrame())return;
   if(extra){
    const start=i===42?[b.sidewalk.idx.length,b.solid.idx.length]:null;
    layOut(this,b,extra);
    if(i===8)babrMarker(r,b);
    if(start)trimTractWalk(b,mainRoad,start)
   }
   const mappedRoad=roadLimits(b);
   if(i===2)plazaMarkings(this,b);
   if(i===2)childMemorial(this,b,g);
   if(i===4)approachMarkings(this,b);
   if(i===18)piskunova(this,b);
   if(i===20)sedovaPaint(this,b);
   if(stream&&performance.now()-start>2.5&&await yieldFrame())return;
   if(i===Math.floor(FUEL/250))g.add(makeFuel(r,this.winter,this.mats,bulbs));
   for(const stop of fuelStops)if(stop.side<0&&Math.floor(stop.s/250)===i)
    g.add(countryFuel(r,stop,this.winter,this.mats,b.road,bulbs));
   const roads=[...r.signals,...r.crossings];
   if(i%2===0){
    if(i===286){
     const port=portLayer(b);
     for(const d of portPlots)house(port.forPlot(d[0]),r,this,d,true,g);
     port.finish(this,g);
     villageYards(b,this,tree);
     // Keep the hillside treeline off the access road and surveyed plots.
     const rand=rng(4139135);
     for(let j=0;j<620;j++){
      const p=r.at(72120+rand()*503,-44-rand()*317);
      if(p.s<72390&&p.d> -119||p.s>72402&&p.s<72531&&p.d< -216&&p.d> -280)continue;
      const hill=uphill(r,p);
      if(hill){
       const [i,t]=hill,[x,z]=villageRoad[i],[u,v]=villageRoad[i+1];
       if(Math.hypot(p.s-x-t*(u-x),p.d-z-t*(v-z))<11)continue
      }
      const base=[p.x,this.ground(p.x,p.z,p)-.32,p.z],size=8+rand()*15;
      if((p.s>=72300&&p.d>p.bank-4)||portClearing(p))drawTree(consumeTree,base,size,j%3?4:3,rand,false,this.winter);
      else tree(b,base,size,j%3?4:3,rand,false,this.winter)
     }
    }
    let n=0;for(let d of batch.b){mark(b,d[0],()=>house(b,r,this,d,true,g),g);
     if(stream&&++n%8===0&&performance.now()-start>3&&await yieldFrame())return
    }
   }
   for(const a of [b.solid,b.concrete,b.brick,b.glass])if(a)a.firstFacade=a.idx.length;
   for(const pin of r.meta.landmarks)if(Math.min(286,Math.floor(pin[5]/250))===i){
    if(stream&&performance.now()-start>3&&await yieldFrame())return;
    this.newLandmark(pin);
    const model=this.poi.get(pin[0]);
    if(model)contacts.landmark(model.g,pin[0])
   }
   if(plants){const list=plants[i]||[],rnd=rng(i*61+991);
    for(let n=0;n<list.length;n+=12){plantStands(this,i,b,list,n,Math.min(n+12,list.length),rnd);
     if(stream&&performance.now()-start>3&&await yieldFrame())return
    }
   }
   if(i===3){
    // Visible mature trunk in the short footway gap between the two
    // Lenina parking runs in the 2026 source. Root fit at m785.7.
    // Use its own deterministic seed; keep all existing tree streams.
    const p=r.at(785.67,8.272),root=[p.x,p.y+.121,p.z];
    tree(b,root,13.2,1,rng(785672026),true,this.winter);
   }
   if(i>=43)scatter(b,r,this,i,roads);
   const patch=woodland[i];
   if(patch){
    const sample=rng(i*173+7919);
    for(const [x,z,height,kind] of patch){
     const y=this.contactGround(x,z,r.past(x,z));
     tree(b,[x,y-.23,z],height,kind,sample,false,this.winter)
    }
   }
   if(stream&&performance.now()-start>2.5&&await yieldFrame())return;
   if(i===8||i===9){
    const steps=stream?[]:null;
    g.add(makeBoulevard(r,this.winter,i,this.mats,steps));
    if(steps)for(const build of steps){
     build();
     if(performance.now()-start>2.5&&await yieldFrame())return
    }
   }
   if(i>=3&&i<=5){
    const square=makeKirov(r,this.winter,i,this.mats,this);
    g.add(square);
    if(square.userData.clock)g.userData.clock=square.userData.clock;
   }
   if(i>=3&&i<=9){makeLenina(this,b,g,i);dressLenina(this,b,g,i)}
   if(i>=10&&i<=13)sedova(this,b,g,i);
   if(stream&&performance.now()-start>3&&await yieldFrame())return;
   if(i===11)theatre(this,b,g);
   if(i>=11&&i<=15)sovetskaya(this,b,g,i);
   if(stream&&performance.now()-start>3&&await yieldFrame())return;
   if(i===23)schoolGrounds(this,b,tree,rng(1333214892));
   if(i>=14&&i<31)bayStreet(this,b,g,i);
   if(i>=29&&i<=32||i>=259&&i<=273||i===281||i>=284&&i<=286)g.add(makeRing(r,this.winter,i,this.mats,this,b));
   if(i>=35&&i<=53)outerStreet(this,b,g,i);
   if(i>=258){lakeRoad(this,b,g,i);lakeMonuments(this,b,g,i)}
   if(stream&&performance.now()-start>3&&await yieldFrame())return;
   if(i>=268)shoreDetails(this,b,g,i)
   if(i>=44)undergrowth(b,r,this,i,roads);
   if(i===258)nikolaApron(this,b,contacts,g);
   if(i>=268)piers(this,b,g,i,boats);
   if(i===279)shell29(this,b);
   if(stream&&performance.now()-start>2.5&&await yieldFrame())return;
   // Index actual paving in the still-private contact sector. Yield during
   // the earth-batter pass before making render and collision live together.
   let earlySolid=null;
   if(i<=257){
    this.contacts.prepareRoads(contacts,b);
    for(const slice of roadGroundSteps(this,b,contacts,mainRoad,mappedRoad)){
     if(stream&&performance.now()-start>2.5){
      const pause=yieldFrame();
      // S8: the solid batch is complete after dressLenina. Pack its CPU
      // buffers during an existing distant road-work break. Create the
      // Mesh only at commit, preserving object order and collider timing.
      if(i===8&&!this.mobile&&!this.cinematic&&desktopTier===2&&!earlySolid&&
         this.focus===5&&performance.now()-start<5)
       earlySolid=b.solid.packGeometry();
      if(await pause){earlySolid?.dispose();return}
     }
    }
   }
   this.contacts.commit(contacts,b,g);
   // Existing speed and visual-only camera poles belong to exactly this
   // committed sector. One narrow contact shares each rendered mast pose.
   // Separate render leaves preserve the former camera cull distance even
   // on the smaller Eco sector visibility envelope.
   let cameraPoles=[];
   this.contacts.extend(contacts,()=>{
    localDetails(this,b,g,i,contacts);addVerifiedRoadGround(this,b,contacts);
    if(i===63||i===64)noiseScreen(this,b,g,i,contacts);
    cameraPoles=mountCameraPoles(r,i,contacts)
   });
   // Source-backed ground turnoff material only: contacts and batters
   // already use the original road faces, which remain physically exact.
   if(b.rv019Ground)finishRv019Ground(b,this.winter);
   for(const [kind,v] of Object.entries(b)){
    if(kind==='solid'&&earlySolid&&(earlySolid.index.count!==v.idx.length||
       earlySolid.attributes.position.array.length!==v.pos.length)){
     earlySolid.dispose();earlySolid=null
    }
    const m=v.emit(g,this.mats[kind],['lime','brick','log','solid','old','modern','tree','wood','trunk','concrete','metal'].includes(kind),true,kind==='solid'?earlySolid:null);
    if(m&&['solid','metal','tree','trunk','herb','wood','concrete','brick'].includes(kind)){
     // Keep full desktop batches intact on the wide HDR path.
     const parts=this.mobile||desktopTier?divideBatch(m):m;
     if(kind==='herb')g.userData.undergrowth=parts
    }
   }
   const shine=lightPoints(g,bulbs,r,i);
   // High shoreline detail and reduced desktop profiles retain the same
   // meshes. Restrict only fully off-camera ends of large static batches.
   // Lenina: reuse the same packed Float32 bounds loop for all eligible
   // static chunks, including the three theatre batches. No deferred draws.
   if(!this.mobile&&desktopTier===2&&(i===8||i===9))
    g.traverse(o=>clipStaticRanges(o,false,true));
   else if(!this.mobile&&(i>=258||desktopTier))g.traverse(clipStaticRanges);
   this.segments.set(i,{g,lights,boats,guide,bulbs,shine,cameraPoles});this.group.add(g,...cameraPoles)
  })();
  this.loading.set(i,job);try{await job}finally{this.loading.delete(i)}
 }
 drop(g){
  g.traverse(o=>o.dispatchEvent({type:'sector-dispose'}));
  clearGeometry(g)
 }
 list(p,stream=false){
  let x=Math.floor(p.x/160),z=Math.floor(p.z/160),i=Math.floor(clamp(p.s,0,LENGTH)/250);
  this.focus=i;
  const film=this.cinematic,small=this.mobile||desktopTier===2,
   radius=film?(small?3:4):this.mobile?2:3,
   keep=film?radius+1:this.mobile?2:4,tiles=film?(small?4:5):this.mobile?3:4;
  if(film){film.keep=keep;film.radius=radius;film.focus=i;film.anchor=p}
  const jobs=[];
  for(const [key,c] of this.cells)if(!film?.homeCells.has(key)&&(Math.abs(c.ix-x)>tiles||Math.abs(c.iz-z)>tiles)){
   this.distant.detail(c.ix,c.iz,false);clearGeometry(c.obj);this.cells.delete(key)
  }
  for(const [k,v] of this.segments)if(!film?.homeSegments.has(k)&&Math.abs(k-i)>keep){
   this.drop(v.g);for(const pole of v.cameraPoles) this.drop(pole);this.segments.delete(k);this.contacts.unload(k)
  }
  for(const k of this.parts.keys())if(!film?.homeSegments.has(k*2)&&!film?.homeSegments.has(k*2+1)&&(k*2+1<i-keep||k*2>i+keep))this.parts.delete(k);
  for(let k=i-radius;k<=i+radius;k++)if(k>=0&&k<=286&&!this.segments.has(k)){
   const {x,z}=this.route.at(k*250+125);
   jobs.push({d:film?Math.abs(k-i)*128+(k>i?62:0):Math.abs(k-i)*225,x,z,sector:true,f:()=>this.segment(k,stream)})
  }
  const cells=film&&!small?4:3;
  for(let ax=x-cells;ax<=x+cells;ax++)for(let az=z-cells;az<=z+cells;az++)if(!this.cells.has(ax+':'+az)){
   const d=Math.hypot(ax*160+80-p.x,az*160+80-p.z);
   if(d<(film?(small?535:690):((this.mobile||desktopTier)&&this.distant.data&&p.s<64220?365:540)))jobs.push({d:film?d*.75+62:d,x:ax*160+80,z:az*160+80,f:()=>this.tile(ax,az)})
  }
  for(const entry of this.route.meta.landmarks)if(Math.abs(entry[5]-p.s)<(film?1150:720)&&!this.poi.has(entry[0]))jobs.push({d:Math.abs(entry[5]-p.s),f:()=>this.newLandmark(entry)});
  for(const [id,pin] of this.poi){
   pin.g.visible=Math.abs(pin.s-p.s)<=(film?1380:970)||!!(film?.nearHome&&film.homeVisiblePoi.has(id));
   // City labels use a plain visibility marker instead of a Three.js group.
   if((this.mobile||film)&&!pin.g.visible&&pin.g.isObject3D&&!film?.homePoi.has(id)){clearGeometry(pin.g);this.poi.delete(id)}
  }
  this.distant.list(p,jobs);
  return jobs.sort((a,b)=>a.d-b.d)
 }
 contactGround(x,z,p){
  // Use the terrain vertices' own blend until their detailed tile is loaded.
  const y=this.distant.blend(x,z,p,reservoirBed(x,z,this.ground(x,z,p)));
  // Terrain cells can bridge over the curved footway joint at d=7.
  // Lower only their hidden substrate; pavement and the lake keep their levels.
  if(p.s>72001&&p.s<72030&&p.d>1.5&&p.d<12.5){
   const f=smooth(p.s,72001,72007)*(1-smooth(p.s,72024,72030))*
    smooth(p.d,1.5,4)*(1-smooth(p.d,9,12.5));
   return y-Math.max(0,y-3.235)*f
  }
  // The coarse land grid rises through the downhill spur by the wheel.
  // Cut only the dry ground beneath the road and its two flanking strips.
  if(p.s>72022&&p.s<72056&&p.d> -12.4&&p.d<0){
   const bed=4.555-1.33*smooth(p.s,72022,72058)-.035;
   const weight=smooth(p.s,72022,72030)*(1-smooth(p.s,72051,72056))*
    smooth(p.d,-12.4,-10.65)*(1-smooth(p.d,-3,0));
   return y+Math.min(0,bed-y)*weight
  }
  const grade=p.s<=68200?visualGrade(this.route,p,y):y;
  return p.s>4576&&p.s<4644?cutTerrain(x,z,p,grade):grade
 }
 async prepare(p){
  const epoch=++this.epoch;
  this.pending=[];
  this.focus=Math.floor(clamp(p.s,0,LENGTH)/250);
  await this.distant.prepare(p);
  if(this.inactive||this.epoch!==epoch)return;
  const jobs=this.list(p);
  const batch=this.mobile?2:5;
  for(let j=0;j<jobs.length;j+=batch){
   if(this.inactive||this.epoch!==epoch)return;
   await Promise.all(jobs.slice(j,j+batch).map(job=>job.f()));
   if(j%(2*batch)===0)await new Promise(ok=>setTimeout(ok,1))
  }
  if(this.inactive||this.epoch!==epoch)return;
  this.last=p;this.pending=[]
 }
 // Freeze only the existing resident home footprint for instant return.
 // The real Scenery/contact/landmark producers are reused, one fetch/build
 // job at a time; no cloned driving simulation and no all-route cache.
 update(p,t,minute=615,camera=null,flight=null){
  if(flight){
   if(!this.cinematic){
    const small=this.mobile||desktopTier===2;
    this.cinematic={home:{...p},homeCells:new Set(this.cells.keys()),homeSegments:new Set(this.segments.keys()),homePoi:new Set(this.poi.keys()),homeVisiblePoi:new Set([...this.poi].filter(([,q])=>q.g.visible).map(([id])=>id)),homeVisibleSegments:new Set([...this.segments].filter(([,q])=>q.g.visible).map(([id])=>id)),keep:small?4:5,radius:small?3:4};
    this.last=null
   }
   const f=this.cinematic;f.nearHome=Math.hypot(flight.eyeX-f.home.x,flight.eyeZ-f.home.z)<1750;f.eyeX=flight.eyeX;f.eyeZ=flight.eyeZ;f.anchor=flight;p=flight
  }else if(this.cinematic){
   // The driver/actor coordinates were never changed. Restore the exact
   // pinned meshes before normal streaming can evict distant film assets.
   for(const c of this.cells.values())c.obj.visible=true;
   this.cinematic=null;this.last=null
  }
  if(!this.last||Math.hypot(this.last.x-p.x,this.last.z-p.z)>28){
   this.pending=this.list(p,true);this.last=p
  }
  if(this.pending.length){
   // Never accumulate several unfinished procedural city sectors. Keep
   // filling terrain while the previous sector fetches or yields.
   const slot=nextStream(this.pending,this.loading.size,camera);
   if(slot>=0){
    const [job]=this.pending.splice(slot,1);
    const work=job.f();
    if(work?.catch)work.catch(e=>{
     console.warn('Scenery unavailable',e);
     setTimeout(()=>{if(!this.inactive)this.last=null},2000)
    })
   }
  }
  for(let [i,{g,lights,boats,guide,cameraPoles}] of this.segments){
   updateCameraPoles(cameraPoles,p);
   const dist=Math.abs(i*250+125-p.s);
   // Render radius only: all contact sectors and near road obstacles remain.
   // Even sectors also own the cadastral meshes for the following 250m.
   const film=this.cinematic;
   g.visible=film?(film.nearHome&&film.homeVisibleSegments.has(i)||dist<film.radius*250+185&&filmSectorReady(this,i)):
    i===31&&solnechnyNear(p.x,p.z)||i===286&&p.s>71640||dist<(desktopEco?(i%2===0?461:311):desktopTier===2?(i%2===0?505:390):desktopTier===1?(i%2===0?600:480):i%2===0?738:614);
   // Camera-only signs and vegetation use the resident world, with the
   // same profile-specific material/geometric complexity as road driving.
   if(g.userData.undergrowth)g.userData.undergrowth.visible=!desktopTier||dist<(desktopEco?167:desktopTier===2?260:355);
   if(g.visible){g.userData.clock?.(minute);guide?.(p.s,t);setSignals(lights,t);for(const {boat,h,s} of boats){
    const scale=12/boat.userData.length;
    boat.position.y=.058*Math.sin(t*1.72+s)+.025*Math.cos(t*2.47+s);
    boat.rotation.set(.013*scale*Math.sin(t*1.93+s),h,.022*scale*Math.cos(t*2.01+s),"YXZ")
   }}
  }
  if(this.cinematic){
   const f=this.cinematic,lim=(this.mobile||desktopTier===2)?780:1010;
   for(const [key,c] of this.cells){
    if(f.nearHome&&f.homeCells.has(key)){c.obj.visible=true;continue}
    const x=c.ix*160+80,z=c.iz*160+80;
    if(c.filmRoad===undefined){
     const q=this.route.past(x,z);c.filmRoad=q.dist<128?Math.min(286,Math.max(0,Math.floor(q.s/250))):-1
    }
    c.obj.visible=Math.hypot(x-p.x,z-p.z)<lim&&(c.filmRoad<0||this.segments.get(c.filmRoad)?.g.visible===true)
   }
  }
  for(let pin of this.poi.values())if(pin.g.visible)pin.g.userData.tick?.(t)
 }
 dispose(){
  this.inactive=true;this.pending=[];this.contacts.dispose();this.distant.dispose();
  for(const {g,cameraPoles} of this.segments.values()){this.drop(g);for(const pole of cameraPoles)this.drop(pole)}
  clearGeometry(this.group);Object.values(this.mats).forEach(m=>m.dispose());
  this.segments.clear();this.cells.clear();this.poi.clear();this.parts.clear()
 }
}
