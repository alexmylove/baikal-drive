import * as T from 'three';

// Original, offline-generated four-channel coverage mask: narrow thermal
// fractures, internal fracture scatters, blown snow and trapped gas clusters.
// No photograph. Sampler is data, never colour-managed or cast as a surface.
export function loadBaikalIce(done,fail,small=false){
 return new T.TextureLoader().load(new URL(small?'./assets/material/baikal-ice-mask-low.png':'./assets/material/baikal-ice-mask.png',import.meta.url).href,done,undefined,fail);
}
export function configureBaikalIce(map){
 map.colorSpace=T.NoColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
 map.generateMipmaps=true;map.anisotropy=2;map.needsUpdate=true;
}
// The same macro patterns are present in the regular and film water shader.
// Derivatives are supplied before branching and keep ridges subpixel-stable;
// no independent far ice mesh or camera-centred texture.
export const baikalMacroSource=`
 uniform sampler2D closeIceMap;
 uniform float macroIceReady;
 // The optional second aligned mask exists only in desktop programs.
 // At rest every sample is exactly the original textureGrad call.
 #ifndef ICE_PRIMARY_ONLY
 uniform sampler2D iceSwitchMap;
 uniform float iceSwitchMix;
 #endif
 vec4 sampleIce(vec2 q,vec2 dx,vec2 dy){
  vec4 c=textureGrad(closeIceMap,q,dx,dy);
  #ifndef ICE_PRIMARY_ONLY
  if(iceSwitchMix>0.)c=mix(c,textureGrad(iceSwitchMap,q,dx,dy),iceSwitchMix);
  #endif
  return c;
 }
 vec3 baikalMacroIce(vec2 q,vec3 view,vec3 sky,vec2 dx,vec2 dy,float signedEdge,vec3 fallbackSheet){
  vec2 rel=q-vec2(23093.35,34362.96);
  const mat2 macroRot=mat2(.91,.414,-.414,.91);
  vec4 a=sampleIce(rel/560.,dx/560.,dy/560.);
  vec4 b=sampleIce(macroRot*rel/1760.+vec2(.31,.67),macroRot*dx/1760.,macroRot*dy/1760.);
  float F=.022+.91*pow(clamp(1.-view.y,0.,1.),4.80);
  vec3 base=mix(vec3(.022,.056,.091),vec3(.055,.122,.152),a.b*.58+b.b*.38);
  vec3 c=mix(base,sky,F*.70);
  float fracture=max(a.r*.72,b.r*.89);
  float scatter=max(a.g*.62,b.g*.76);
  c=mix(c,vec3(.23,.39,.47),scatter*.52);
  c=mix(c,vec3(.58,.68,.76),fracture);
  float snow=smoothstep(.04,.64,max(a.b*.82,b.b*.71));
  c=mix(c,vec3(.52,.63,.74),snow*.48);
  // A small ragged scatter in the thin margin, no new geometry.
  float shoreLine=1.-smoothstep(0.,2.8,abs(signedEdge));
  c=mix(c,vec3(.52,.66,.72),shoreLine*.42);
  return mix(fallbackSheet,c,macroIceReady);
 }
 // Sparse small floes on the *liquid* side of the main freeze mask. Not solid
 // collision, not a local safety claim; angular irregular geometry only.
 vec3 baikalFloes(vec3 water,vec2 q,vec2 dx,vec2 dy,float signedEdge){
  if(macroIceReady<.001||signedEdge>0.||signedEdge< -45.)return water;
  vec2 r=(q-vec2(18612.69,30950.08))/vec2(8.,6.5);
  vec2 g=mod(floor(r),1024.),f=fract(r)-.5;
  float hash=fract(sin(dot(g,vec2(19.29,71.43)))*3457.135);
  vec2 j=vec2(fract(sin(dot(g,vec2(21.3,96.2)))*1437.2),fract(sin(dot(g,vec2(73.7,33.2)))*1956.7))-.5;
  f-=j*.46;
  float rotation=hash*6.283185,ct=cos(rotation),st=sin(rotation);
  vec2 u=mat2(ct,st,-st,ct)*f;
  u.x*=.73+.72*fract(hash*97.3);
  float ridge=max(abs(u.x),max(abs(dot(u,vec2(.49,.872))),abs(dot(u,vec2(-.52,.854)))));
  vec4 tex=sampleIce(q/8.1,dx/8.1,dy/8.1);
  ridge+=tex.g*.10+.035*sin(atan(u.y,u.x)*4.3+rotation);
  float width=mix(.085,.29,hash);
  float aa=clamp(length(dx)/7.+length(dy)/7.,.015,.25);
  float floe=(1.-smoothstep(width-aa,width+aa,ridge))*
     step(.48,hash)*(1.-smoothstep(2.,45.,-signedEdge));
  return mix(water,vec3(.31,.45,.52)+tex.b*.20,clamp(floe*macroIceReady,0.,1.));
 }
`;
export const baikalIceSource=`
 uniform vec2 closeIceCenter;
 uniform float closeIceReady, closeIceBudget;
 // All coordinates are anchored to the mainland, not the camera-following
 // mesh. Neither the 34km world origin nor camera-relative mesh placement
 // changes the pattern when walking across the shore.
 vec3 localBaikalIce(vec2 q,vec3 view,vec3 sky,float shore,float depth,float footprint,vec2 dx,vec2 dy){
  vec2 rel=q-vec2(23093.35,34362.96);
  const float period=96.;
  vec2 uv=rel/64., ux=dx/64., uy=dy/64.;
  vec3 ray=refract(-view,vec3(0.,1.,0.),.7634); // n_ice=1.31
  vec2 under=ray.xz/max(.64,-ray.y);
  vec4 face=sampleIce(uv,ux,uy);
  // One plane ~40 cm below the polished surface; view-angle offset changes
  // where you see a trapped bubble or the cloudy root of a stress crack.
  const mat2 drift=mat2(.825,.565,-.565,.825);
  vec4 subs=sampleIce(drift*(rel+under*.41)/28.+vec2(.31,.17),drift*dx/28.,drift*dy/28.);
  float air=clamp((subs.a-.502)*2.02,0.,1.);
  float snowDust=face.b;
  float fineFade=1.-smoothstep(.065,.24,footprint);
  float fracture=smoothstep(.10,.74,face.r);
  float core=subs.r;
  // High/medium close-up: diagonally offset, finer cloudy scratches and
  // tiny air pockets at a separate shallower depth. Trilinear minification
  // and a footprint filter prevent thin white lines from blinking by pixels.
  if(closeIceBudget<1.5&&fineFade>.015){
   const mat2 fineRot=mat2(.428,-.904,.904,.428);
   vec4 fineTex=sampleIce(fineRot*(rel+under*.12)/9.3+vec2(.42,.79),fineRot*dx/9.3,fineRot*dy/9.3);
   snowDust=max(snowDust,fineTex.b*fineFade*.19);
   core=max(core,fineTex.r*fineFade*.30);
   fracture=max(fracture,smoothstep(.18,.70,fineTex.r)*fineFade*.39);
   air=max(air,clamp((fineTex.a-.502)*2.02,0.,1.)*fineFade*.58);
  }
  float broad=n2(rel*.065),cloudy=n2(rel*.45);
  // Cold clear ice goes dark blue over deep water. Where there is a measured
  // shallow submerged terminal triangle it takes on a brighter, more green
  // cast and shadows from the water-worn stones still read through the ice.
  float shallows=1.-smoothstep(.22,3.8,max(depth,shore*.39));
  vec3 absorption=mix(vec3(.006,.019,.036),vec3(.025,.084,.117),shallows*.68);
  absorption*=.82+.37*broad;
  if(depth>.007&&depth<1.15&&footprint<.13){
    vec2 bottom=rel+under*depth;
    vec3 pebble=strandStone(bottom*vec2(4.5,5.4),footprint*5.,vec3(.21,.22,.21),1.-smoothstep(.045,.13,footprint));
    // strandStone fades to its substrate, which still tints the ice.
    // Fade that tint too before either the pixel or depth cutoff.
    float bedWeight=smoothstep(.007,.025,depth)*(1.-smoothstep(.075,.13,footprint));
    absorption=mix(absorption,pebble*vec3(.30,.60,.71),.43*bedWeight*(1.-smoothstep(.10,1.15,depth)));
  }
  // Internal fracture scatter is dimmer and bluer than the mineral-white
  // surface stress edge, like layered Baikal cracks, not white paint.
  vec3 iceBody=mix(absorption,vec3(.10,.29,.39),face.g*.46+subs.g*.26);
  iceBody=mix(iceBody,vec3(.30,.56,.67),core*(.24+.19*cloudy));
  iceBody=mix(iceBody,vec3(.40,.58,.68),smoothstep(.10,.43,air)*.72);
  float F=.022+.91*pow(clamp(1.-view.y,0.,1.),4.80);
  vec3 glass=mix(iceBody,sky,F*.83);
  // A near-white irregular vein at the surface and powder caught on top;
  // grazing highlights reflect the existing sky, never a fake tiled sky.
  glass=mix(glass,vec3(.60,.74,.80),fracture*(.53+.25*cloudy));
  float powder=smoothstep(.04,.77,snowDust);
  glass=mix(glass,vec3(.64,.74,.81)*(.88+.12*cloudy),powder*.92);
  return glass;
 }
`;
