// Kirov Square and the Chapel of Our Lady of Kazan. See qa/landmarks/QUAY.md.
import * as T from 'three';
import {quarter} from './landmarks-quay-lod.js';
import {chapel} from './landmarks-kirov-garden.js';
import {north,approach,mainAvenue,southern} from './landmarks-kirov-park.js';
import {central,tikhvin,runningKirov} from './landmarks-kirov-water.js';
import {rooms,arcade} from './landmarks-kirov-hotel.js';
import {colliery,biology} from './landmarks-kirov-facades.js';
import {decemberTree} from './kirov-tree.js';
import {holidays} from './landmarks-kirov-winter.js';

const blocks={
  3:[[[895,-127,157,287],[[80927111,chapel],[0,north]]]],
  4:[
    [[1094,-16,142,245],[[0,approach]]],
    [[1098,-69,123,246],[[0,central],[0,mainAvenue]]],
    [[1124,-146,108,318],[[727105171,arcade],[727105172,rooms]]],
    [[997,-194,133,299],[[120399308,biology]]],
  ],
  5:[
    [[1296,-67,109,251],[[0,tikhvin],[0,southern]]],
    [[1318,-43,146,304],[[864549669,colliery]]],
  ],
};
export const kirovIds=[80927111,727105171,727105172,727105173,864549669,120399308];
export function makeKirov(route,winter=false,index=4,mats=null,world=null){
  const g=new T.Group();
  g.name='Сквер Кирова · '+index;
  for(const [focus,houses] of blocks[index]||[])g.add(quarter(route,winter,index,mats,focus,houses,world));
  if(index===4&&!winter)g.add(runningKirov(route,world));
  if(index===4&&winter)g.add(quarter(route,winter,index,mats,[1055,-71,148,306],[[0,holidays]],world));
  if(index===4&&winter){
    const tree=decemberTree(world,route);
    g.add(tree);
    g.userData.clock=tree.userData.clock;
  }
  return g;
}
