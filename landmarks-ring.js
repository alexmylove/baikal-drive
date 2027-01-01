import {mark} from './history-tags.js';
// Baikalskaya roundabout, power station, the exit for Solnechny and the
// Listvyanka sign. Coordinates are in world metres. See qa/landmarks/RING.md.
import * as T from 'three';
import {District} from './landmarks-ring-tools.js';
import {ringPaint} from './landmarks-ring-return.js';
import {forecourt} from './tract-retail.js';
import {labour} from './landmarks-ring-stele.js';
import {solnechny,baikalBridge} from './landmarks-ring-bridges.js';
import {localWater} from './landmarks-ring-water.js';
import {museum} from './landmarks-ring-icebreaker.js';
import {dam,electricity,distantPlant} from './landmarks-ring-dam.js';
import {outerBank,skylineIds} from './landmarks-ring-skyline.js';
import {nerpinary} from './landmarks-ring-nerpinary.js';
import {entrance} from './landmarks-ring-entrance.js';
import {shamanRock,vampilov} from './landmarks-ring-vampilov.js';
import {shoreIds,shoreBuildings} from './landmarks-ring-houses.js';
import {harbourDistrict,harbourIds} from './landmarks-ring-harbour.js';
import {lodging} from './landmarks-ring-nikola.js';
import {oktyabrskaya,oktyabrskayaIds} from './landmarks-ring-oktyabrskaya.js';
import {nikolaForeshore} from './landmarks-shore.js';
import {stationIds,stationPlots} from './landmarks-ring-station.js';
export const ringIds=[192900603,589282659,267940903,...skylineIds,...shoreIds,...harbourIds,...oktyabrskayaIds,...stationIds];
const lakeNames={259:'Никола · гостиницы на Ангарской',
  260:'Никола · первый съезд',262:'Октябрьская · Техучасток',
  263:'Нижний двор у Ангары',264:'Причал на Октябрьской',
  267:'Въезд в Листвянку',268:'Шаман-камень и Легенда Байкала',
  270:'Смотровая площадка у памятника Вампилову',271:'Байкальский музей',
  281:'Кафе «Шаман»',284:'Байкальская бочка и лесничество',285:'Автостанция Листвянки',
  286:'Нерпинарий и пристани у колеса обозрения'};
export function makeRing(route,winter=false,index=30,mats=null,world=null,shared=null){
  const g=new T.Group();
  g.name=(index>=267?'Листвянка':index>=259?'Никола':'Байкальское кольцо')+' · '+index;
  if(index>=260&&index<=266&&shared&&world)nikolaForeshore(world,shared,index);
  if(index>=259&&!lakeNames[index])return g;
  const b=new District(route,winter,index,mats,world);
  b.shared=shared;
  if(world&&shared&&index>=29&&index<=31)ringPaint(world,shared,index);
  if(world&&shared&&index===29)forecourt(world,shared,g);
  if(index===29){
    // Within dam() only the two earth slopes emit turf. Exclude the
    // carriageway, slip roads, pavement, rails and the rest of the bank.
    mark({lawn:b.lawn},'dam',()=>dam(b));
    outerBank(b,false)
  }
  if(index===30){labour(b);electricity(b);g.add(localWater(winter))}
  if(index===31){solnechny(b);museum(b);outerBank(b,true)}
  if(index===32)baikalBridge(b);
  if(index===259)lodging(b);
  if(index>=260&&index<=264)oktyabrskaya(b);
  if(index===267)entrance(b,g);
  if(index===268)shamanRock(b);
  if(index===270)vampilov(b);
  if(index>=284&&index<=286)stationPlots(b,g);
  if(index===286){nerpinary(b);harbourDistrict(b)}
  if(index>=267)shoreBuildings(b);
  const district=b.finishArea(lakeNames[index]??(index===29?'Иркутская ГЭС':'Иркутск · Байкальское кольцо'));
  g.add(index===29?distantPlant(district):district);
  return g;
}
