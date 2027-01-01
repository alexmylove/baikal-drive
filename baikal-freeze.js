// Winter gameplay presumes a fully formed Baikal ice sheet. The Angara outlet
// remains liquid west/upstream from the lake ridge near the real Shaman rock
// [mapped landmark 18612.69,30950.08]. This is a fixed artistic winter boundary,
// not a forecast of the daily ice edge or a guide to real-world safe walking.
// Shared exact parameters: both WebGL shading and actual foot collision sample.
export const ICE_RIDGE=[18612.69,30950.08],ICE_NORMAL=[.8,.6];
export function lakeIceSigned(x,z){
 const dx=x-ICE_RIDGE[0],dz=z-ICE_RIDGE[1],t=-.6*dx+.8*dz;
 return .8*dx+.6*dz-24-20*Math.sin(t*.022)-5.4*Math.sin(t*.090+1.4)-1.4*Math.sin(t*.41+.83)
}
export function lakeIceAt(x,z){return lakeIceSigned(x,z)>=2}
export const baikalFreezeSource=`
 float lakeIceSigned(vec2 q){
  vec2 d=q-vec2(18612.69,30950.08);
  float t=dot(d,vec2(-.6,.8));
  return dot(d,vec2(.8,.6))-24.-20.*sin(t*.022)-5.4*sin(t*.090+1.4)-1.4*sin(t*.41+.83);
 }
`;
