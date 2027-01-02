// Mazda 6 source-derived model ID only; original source measured in metres.
// Body width excludes the two mirrors (full visual span 2.0238073 m).
export const MAZDA_ID=35,MAZDA_DONOR=7;
export const MAZDA_MEASURE=Object.freeze({length:4.791388988,width:1.832230329,
 mass:1490,base:2.768654876,height:1.456293225,radius:.33295063,
 clearance:.18471038,halfTrack:.772296071,mirrorWidth:2.023807287});
export const MAZDA_DIMENSIONS=Object.freeze([MAZDA_MEASURE.length,MAZDA_MEASURE.width,
 MAZDA_MEASURE.mass,MAZDA_MEASURE.base,MAZDA_MEASURE.height,MAZDA_MEASURE.radius,MAZDA_MEASURE.clearance]);
// Conservative production-style paint choices, not claimed OEM paint codes.
export const MAZDA_COLORS=Object.freeze([0xc3c7c9,0x355d92,0xb0a4a0,0x5d2732,0x303942,0xe5e4e0]);
// Exactly two retained occupied source slots in their original row seed.
export function isMazdaParkSlot(s,way,i,kind,across,step,deep){
 return kind===3&&!!across&&step>=MAZDA_MEASURE.mirrorWidth+.32&&2*deep>=MAZDA_MEASURE.length+.32&&i===6&&
  (way===120400100&&s===1079||way===616114011&&s===3851)
}
