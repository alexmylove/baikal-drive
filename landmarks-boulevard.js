// Lenina between Karla Marksa and Sedova, Irkutsk.
import * as THREE from 'three';
import {quarter} from './landmarks-quay-lod.js';
import {monument,aviators} from './landmarks-boulevard-bronze.js';
import {palace,terraces,pool,runningFountain} from './landmarks-boulevard-trud.js';
import {kiosk,clubhouse,school15} from './landmarks-boulevard-school.js';
import {curve,mintBlock,oldAlmaz,almazWing} from './landmarks-boulevard-houses.js';
import {allee} from './landmarks-square.js';

const blocks={
  8:[
    [[2044,20,184,317],[[null,monument]]],
    [[2094,67,109,265],[[109086063,curve],[109086064,mintBlock]]],
    [[2127,21,136,283],[[null,allee]]],
    [[2232,25,109,245],[[null,aviators]]],
    [[2220,64,96,226],[[109086065,oldAlmaz],[385975797,almazWing]]],
  ],
  9:[
    [[2307,86,151,341],[[691960888,palace],[691960886,terraces],[null,pool]]],
    [[2344,25,103,251],[[656136256,kiosk],[781229779,clubhouse]]],
    [[2414,47,114,288],[[1051272544,school15]]],
  ],
};
export const boulevardIds=Object.values(blocks).flatMap(rows=>rows.flatMap(([,houses])=>houses.map(([id])=>id).filter(Boolean)));

export function makeBoulevard(route,winter=false,i=8,mats=null,steps=null){
  const g=new THREE.Group();
  g.name='Бульвар и стадион «Труд»';
  // Each quarter has its own deterministic generator, materials and LODs.
  // On a streaming job the caller owns the group before the first yield.
  const append=build=>{if(steps)steps.push(()=>g.add(build()));else g.add(build())};
  for(const [focus,houses] of blocks[i]||[])append(()=>quarter(route,winter,i,mats,focus,houses));
  if(i===9&&!winter)append(()=>runningFountain(route));
  return g;
}
