// Metres from the Moscow Gates. Bridge endpoints and posted speed
// changes from OSM. Approaches, light spacing and shoulder sections
// interpolated from the camera stations in docs/PANORAMAS.md.
export const twoLaneTract=s=>s>=22504&&s<64639;
export const bridges=[
 [22960.68,23003.80],[26685.29,26728.78],[30565.95,30639.95],
 [36191.08,36227.13],[39624.58,39674.84],[41078.70,41099.47],
 [43078.15,43138.94],[44986.95,45023.79],[47731.40,47764.73],
 [50352.33,50377.10],[53334.21,53352.47],[56170.27,56255.26,'БОЛЬШАЯ РЕЧКА'],
 [60142.54,60167.75],[60755.68,60776.04],[61903.17,61934.60],
 [62514.55,62551.09],[63865.09,63898.20]
];
// A divider is not inferred from a speed limit or road class.
export const signedSpeeds=[[10659,90],[21989,70],[22489,90],[35181,40],[35734,60],
 [36988,90],[42598,70],[42950,90],[53890,60],[56898,90],[59667,60],[60300,90],[64569,60],[67389,40]];
export const concreteRuns=[[24568,24706],[26905,27055]];
export const turnBoards=[[31270,31462,-1],[40941,41069,-1],[48012,48245,1]];
export const beams=[
 [22922,23008,-1],[22899,23138,1],[24102,24227,1],
 [26661,26784,0],[27061,27104,1],[30500,30693,0],
 [31298,31487,-1],[36108,36273,-1],[36108,36428,1],
 [39559,39721,0],[40930,41132,-1],[41052,41132,1],
 [43046,43176,0],[44950,45058,0],[47688,47796,0],
 [47985,48265,1],[50316,50409,0],[53298,53389,0],
 [56104,56299,0],[60098,60205,0],[60721,60810,0],
 [61877,61961,0],[62496,62591,-1],[62470,62591,1],[63841,63931,0]
].map(([a,b,k])=>[a,b,k,-1.03,-.01,6.4,2]);
export const beamAt=(s,k)=>beams.some(([a,b,side])=>(!side||k===side)&&s>=a&&s<b);
export const deckAt=s=>bridges.some(([a,b])=>s>a-1&&s<b+1);
export const concreteAt=(s,k)=>k>0&&concreteRuns.some(([a,b])=>s>=a&&s<b);
const clamp=x=>Math.max(0,Math.min(x,1));
export function roadEdge(s,side=1){
 if(!twoLaneTract(s)){
  const divided=s>=10650&&s<22504;
  if(!divided)return {hard:0,loose:0,rail:false};
  if(s<22360)return {hard:.6,loose:1.88,rail:false};
  const u=clamp((s-22360)/144),ease=u*u*(3-2*u);
  const a=roadEdge(22504,side);
  return {hard:.6+(a.hard-.6)*ease,loose:1.88+(a.loose-1.88)*ease,rail:false}
 }
 const deck=deckAt(s),rail=deck||beamAt(s,side)||concreteAt(s,side);
 const broad=clamp(1-Math.abs(s-63803)/220)+clamp(1-Math.abs(s-27032)/152);
 const hard=.348+.061*Math.cos(s*.021+side)+.035*Math.sin(s*.073+side*2);
 const loose=deck?.71:rail?1.14:1.324+.21*Math.sin(s*.037+side)+.128*Math.cos(s*.103+side)+broad*.86;
 return {hard,loose,rail,deck}
}
// Approximate where a centre stripe is solid. This is purely visual.
export function centreSolid(r,s){
 if(s>62405||s<22702||s>24102&&s<24343||s>35126&&s<35821||s>53888&&s<56897)return true;
 if(bridges.some(([a,b])=>s>=a-84&&s<=b+29))return true;
 const a=r.at(s-28),q=r.at(s+58);
 return Math.abs(a.fx*q.fz-a.fz*q.fx)>.131||a.slope-q.slope>.043
}
