// Нижняя Набережная, Irkutsk. Facade surveys and exceptions in qa/landmarks/QUAY.md.
import * as THREE from 'three';
import {quarter} from './landmarks-quay-lod.js';
import {seminary} from './landmarks-quay-school.js';
import {bank} from './landmarks-quay-bank.js';
import {annex,dormitory,schoolWing,institute} from './landmarks-quay-campus.js';
import {ochreHouse,surikova,sizykh,surikovaTimber22} from './landmarks-quay-residential.js';
import {additional,empire,bakery,parish} from './landmarks-quay-rear.js';
import {crossing,flame} from './landmarks-quay-crossing.js';
import {enclosure,organHall} from './landmarks-quay-church.js';

const blocks=[
  [
    [[5,-46,71,232],[[690380319,bank]]],
    [[64,-39,91,251],[[80927128,seminary]]],
    [[151,-52,108,311],[[80238963,dormitory],[80238968,schoolWing],[80927121,institute],[80927123,annex]]],
  ],
  [
    [[267,-30,127,254],[[80927148,ochreHouse]]],
    [[326,-43,95,217],[[139061493,enclosure]]],
    [[382,-172,162,454],[[121410043,organHall]]],
    [[287,-73,99,214],[[80927145,additional],[139061481,empire],
      [673246436,bakery],[121410046,bakery],[139061492,parish]]],
  ],
  [
    [[506,-2,154,330],[[null,crossing],[null,flame]]],
    [[758,45,115,287],[[80927126,surikova],[80927139,sizykh],[80927094,surikovaTimber22]]],
  ],
];

export const quayIds=blocks.flatMap(block=>block.flatMap(([,houses])=>houses.map(([id])=>id).filter(Boolean)));
export function makeQuay(route,winter=false,i=0,mats=null){
  const g=new THREE.Group();
  g.name='Нижняя Набережная · '+i;
  for(const [focus,houses] of blocks[i]||[])g.add(quarter(route,winter,i,mats,focus,houses));
  return g;
}
