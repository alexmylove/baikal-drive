// Station references and evidence in docs/PANORAMAS.md. An observation
// identifies a section, not the survey chainage of its exact endpoints.
const ramp=(s,a,b)=>{const u=Math.max(0,Math.min(1,(s-a)/(b-a)));return u*u*(3-2*u)};
const pad=(s,a,b,w)=>ramp(s,a-w,a)*(1-ramp(s,b,b+w));
export function lakeParking(s){
 if(s<68226)return 0;
 if(s<71185){
  // Reserved curbside strip, necked down at two bridge decks.
  const taper=pad(s,68255,71146,29);
  return 2.45*taper*(1-.847*pad(s,69296,69309,16))*(1-.655*pad(s,70204,70211,11))
 }
 const court=pad(s,71397,71449,9),store=pad(s,71471,71538,8);
 // Last players' bay also serves as a turnout for coaches turning at the port.
 return 5.39*court+2.84*store+7.5*pad(s,71581,71675,13)
}
export const quay=s=>s>=68255&&s<71146;
export const shoulderWalk=(s,side)=>{
 if(s<64610)return null;
 if(side<0)return s<66925?.0:s<68275?1.64:s<71000?1.45:2.61;
 if(s<67024)return 0;
 if(s<67166)return .883;
 if(s<68226)return 0;
 if(s<71153)return 8.67-3.55-lakeParking(s);
 if(s<71385)return .55;
 if(s<71555)return 1.063;
 return 2.134
};
export const hotelAccess=s=>s>67023&&s<67051||s>67162&&s<67176||s>67352&&s<67363||s>67418&&s<67429||s>67543&&s<67559||s>67712&&s<67726||s>67741&&s<67766||s>71449&&s<71464;
export const bridgeDeck=s=>Math.abs(s-69303)<6||Math.abs(s-70207)<4;
// Left/right W-beams through Nikola. Gaps follow the side-road entrances.
// At Krestovka it moves to the water side of the footway.
export const lakeRails=[
 // Breaks are measured at the beam, including the flared junction mouths.
 // Keep the bracket and reflector sequence of the original continuous runs.
 [64640,64662,-1,4.76],[64672,64738,-1,4.76,0,5.8,2,16],[64765,65012,-1,4.83],[65033,65463,-1,4.87],[65478,65657,-1,4.8],
 [65697,65749,-1,4.75,0,5.8,2,6],[65759,66105,-1,4.75,0,5.8,2,37],
 [66126,66582,-1,4.76],[66598,66911,-1,4.76,0,5.8,2,236],
 [64670,64743,1,4.57],[64759,65022,1,4.57],[65038,65528,1,4.56],[65539,65663,1,4.61],[65693,66008,1,4.55],[66064,66738,1,4.54],[66748,66876,1,4.5],[66885,67022,1,4.54],
 [67177,67348,1,4.38],[67433,67542,1,4.34],[67561,67707,1,4.32],[67767,68236,1,4.25],
 [70173,70201,1,8.39,.118,2],[70213,70338,1,8.39,.118,3],
 [71053,71089,1,8.51,.118,3],[71103,71142,1,8.51,.118,3],[71150,71199,1,4.13,0,3]
];
export const lakeBreaks=[64718,65674,67730,68418,69303,70122,70207,70482,71096,71142,71304,71566];
// Intervals delimited by curb cuts, stairways, bus bays and marked crossings.
// The 300 long-stay bays are illustrative. No individual spot is surveyed.
const rows=[[68283,15],[68439,28],[68640,5],[68709,29],[68934,19],[69097,23],[69331,14],[69465,22],[69658,32],[69936,23],[70138,6],[70238,26],[70496,16],[70621,8],[70711,13],[70843,11],[70965,10]];
export const parallelBays=rows.flatMap(([start,n])=>Array.from({length:n},(_,i)=>start+(i+.5)*5.84));
