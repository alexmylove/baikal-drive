// The retaining wall below the footway is continuous. Only some lengths
// have a raised coping. Dimensions correspond to the 2026 street views.
export const wallInner=8.67,wallOuter=9.18;
export function isRetained(s){
  return s>=68255&&s<=71146;
}
export function hasParapet(s){
  return (s>=68274&&s<=69291&&Math.abs(s-68418)>=4&&Math.abs(s-68687)>=3)||
    (s>=69316&&s<=70014);
}
function ease(v){
  const t=Math.max(0,Math.min(1,v));
  return t*t*(3-2*t);
}
export function bermWidth(s,bank){
  return Math.max(.94,bank-wallOuter)+1.219+.413*Math.sin(s*.127)+1.883*ease((s-69994)/48);
}
export function shingleProfile(s,d,bank,y){
  const reach=bermWidth(s,bank);
  const t=Math.max(0,Math.min(1,(d-wallOuter)/reach));
  const crest=Math.max(.56,y-.584+.176*Math.cos(s*.053)+.063*Math.sin(s*.227));
  const upper=(crest*(1-t)*(.977-.316*t)+.079)*(1-ease((t-.771)/.221));
  const lower=.094+(bank-d)*(.123+.021*Math.sin(s*.097));
  const h=Math.min(.91,lower);
  return h+(upper-h)*ease((s-69994)/48)-1.21*ease((d-wallOuter-reach+.321)/.682);
}
export function retainingProfile(s,d,bank,h,y){
  if(d<5.12||d>=bank+5||!isRetained(s))return h;
  const top=Number.isFinite(y)?y-.19:h;
  const t=ease((d-wallInner)/(wallOuter-wallInner));
  if(t===0)return top;
  const lower=shingleProfile(s,d,bank,top+.19);
  const surface=top+(lower-top)*t;
  return surface+(h-surface)*ease((d-bank-3.52)/1.48);
}

// Visual terrain only. Across a rotated 4 m terrain cell the largest
// projected diagonal is 5.657 m. Cut back the obscured terrain under
// the paved road/sidewalk so its triangular faces cannot leak through
// the 51 cm wide sea wall. Physics still samples retainingProfile above.
export function shoreVisual(p,h){
  // The detailed beach is collected by terrain-contact as gravel.
  if(p.s>71666&&p.s<71815&&p.d>1.91&&p.d<p.bank+6)return Math.min(h,-.77);
  // One grid vertex under the footway at the start of the quay. Its
  // seaward triangles otherwise protrude above the first gravel row.
  const approach=p.s>68254&&p.s<68255&&p.d>7.5&&p.d<8;
  if(p.d<3.015||p.d>p.bank+6||(!approach&&!isRetained(p.s)))return h;
  return Math.min(h,(p.bank-p.d)*.102-.746);
}
