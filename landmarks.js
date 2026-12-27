import {makeGate} from './landmarks-gate.js';
import {makeCross,makeEpiphany,makeSavior} from './landmarks-churches.js';
import {makeGovernment,makeMayak} from './landmarks-civic.js';
import {makeBabr} from './landmarks-babr.js';
import {makeFerris} from './landmarks-ferris.js';
const models={
  gate:makeGate, cross:makeCross, epiphany:makeEpiphany, savior:makeSavior,
  government:makeGovernment, mayak:makeMayak, babr:makeBabr, ferris:makeFerris
};
export function createLandmark(id,winter=false){
  if (!Object.hasOwn(models,id)) throw new Error('Unknown landmark: '+id);
  const model=models[id](winter);
  // clearGeometry frees these dedicated materials on a season change.
  model.traverse(o=>{if(o.isMesh)o.material.userData.local=true;});
  return model;
}

