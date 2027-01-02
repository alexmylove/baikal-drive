import * as T from 'three';
import {twilightPaletteSource} from './day-cycle.js';
import {baikalIceSource,baikalMacroSource,loadBaikalIce,configureBaikalIce} from './baikal-ice.js';
import {lakeIceSigned,baikalFreezeSource} from './baikal-freeze.js';
import {flightWaterGeometry,releaseFlightHydro} from './flight-hydro.js';
import {terminalNear,terminalTexture,terminalSample,terminalCoverage,summerTerminalDepth,restoreTerminalDepth} from './terminal-water.js';
import {Puddles,wetUniforms} from './puddles.js';
import {clamp,smooth,mix} from './route.js';
const mobile=typeof document!=='undefined'&&document.documentElement.hasAttribute('data-mobile');
import {desktopTier} from './desktop-quality.js';
import {RIVER_LEVEL,LAKE_LEVEL} from './water-zones.js';
function surfaceMesh(n){const geo=new T.PlaneGeometry(2,2,n,n);geo.rotateX(-Math.PI/2);
 const a=geo.attributes.position,expand=x=>x*(36+80*x*x+3100*x**8);
 for(let i=0;i<a.count;i++){a.setX(i,expand(a.getX(i)));a.setZ(i,expand(a.getZ(i)))}return geo
}

// Gravity swell displaces the mesh. Its optical slope is evaluated per pixel:
// interpolated vertex slopes would stretch into large stripes where the mesh
// opens into the distance. The high-frequency components fade below pixel size.
const waveSource=`
 ${terminalSample}
 uniform float time;
 uniform float flow,storm;
 uniform float winterIce;
 ${baikalFreezeSource}
 uniform vec2 center;
 uniform vec2 normalBank;
 uniform float shoreSamples[25];
 varying vec3 vWorld;
 varying vec3 vWave;
 varying float vFoam;
 void swell(inout vec3 p,inout vec3 grad, vec2 q,vec2 d,float l,float a,float phase){
   float k=6.283185/l;
   float t=k*dot(q,d)-sqrt(9.81*k)*time+phase;
   float sn=sin(t),cs=cos(t);
   p.y+=sn*a;
   p.xz+=.55*a*cs*d;
   grad.xz-=cs*k*a*d;
   grad.y-=.55*a*k*sn;
 }
 void main(){
   // Keep the wave displacement in metres around the mesh origin. At Listvyanka
   // world coordinates exceed 34 km; subtracting projected world positions loses
   // more precision than the physical depth difference along the wet edge.
   vec3 anchor=modelMatrix[3].xyz;
   vec3 localPos=position;
   vec3 p=anchor+position;
   float ice=winterIce*smoothstep(-1.6,1.6,lakeIceSigned(p.xz));
   vec2 q=p.xz+flow*time*vec2(.91,.42);
   vec2 du=p.xz-center;
   float si=clamp(dot(du,vec2(normalBank.y,-normalBank.x))/7.+12.,0.,23.999);
   int sj=int(si);
   float shore=dot(du,normalBank)-mix(shoreSamples[sj],shoreSamples[sj+1],fract(si));
   float nearEye=1.-smoothstep(42.,170.,distance(p.xz,cameraPosition.xz));
   float deep=smoothstep(-1.,15.,shore);
   float anim=(1.-ice)*mix(1.,.36,flow)*(.32+.68*deep)*(1.+storm*1.6)*nearEye;
   // In the terminal shallows the existing triangulated strand controls
   // wave amplitude instead of the old straight station projection.
   if(anim>.0001&&terminalInside(p.xz)){
     float bankHeight=terminalLand(p.xz);
     anim*=smoothstep(.028,.48,-bankHeight);
   }
   vec3 g=vec3(0.,1.,0.);
   swell(localPos,g,q,vec2(.8,-.6),10.5,anim*.092,3.54);
   swell(localPos,g,q,vec2(.28,-.96),5.24,anim*.053,1.71);
   #ifndef MOBILE_WATER
   swell(localPos,g,q,vec2(-.6,.8),2.18,anim*.019,.48);
   swell(localPos,g,q,vec2(.96,-.28),1.25,anim*.011,.84);
   #endif
   p=anchor+localPos;
   vWorld=p;
   vWave=vec3(shore,deep,nearEye);
   vFoam=(1.-smoothstep(.2,3.8,abs(shore)))*(.66+.27*sin(shore*2.7+time*2.41+.196*si));
   gl_Position=projectionMatrix*(modelViewMatrix*vec4(localPos,1.));
   #ifdef MOBILE_WATER
   // Preserve the horizon beyond the short mobile clip distance.
   gl_Position.z=min(gl_Position.z,.999992*gl_Position.w);
   #endif
 }`;
const noise=`
 float hash(vec2 p){
   vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
   p3+=dot(p3,p3.yzx+33.33);
   return fract((p3.x+p3.y)*p3.z);
 }
 float n2(vec2 v){
   vec2 p=floor(v);vec2 f=fract(v);f=f*f*(3.-2.*f);
   return mix(mix(hash(p),hash(p+vec2(1.,0.)),f.x),mix(hash(p+vec2(0.,1.)),hash(p+vec2(1.,1.)),f.x),f.y);
 }`;
const strandStoneSource=`
 vec3 strandStone(vec2 p,float px,vec3 under,float coverage){
   vec2 g=p;g.x+=.5*mod(floor(g.y),2.);
   vec2 id=floor(g),r=fract(g)-.5;
   vec2 jitter=vec2(hash(id+23.),hash(id-18.66))-.5;
   float t=hash(id.yx+37.21);
   r-=jitter*vec2(.13,.25);
   float theta=(t-.5)*1.3,co=cos(theta),si=sin(theta);
   vec2 u=vec2(co*r.x+si*r.y,co*r.y-si*r.x)
          /vec2(.36+.09*t,.19+.12*jitter.y+.09*(1.-t));
   float edge=dot(u,u),aa=clamp(px*3.8,.038,.7);
   float mask=(1.-smoothstep(1.-aa,1.+aa,edge))*coverage;
   float shade=.68+.245*sqrt(max(0.,1.-min(1.,edge)))+.105*clamp(-u.x+u.y,-1.,1.);
   vec3 tint=mix(vec3(.115,.118,.100),vec3(.39,.326,.263),t);
   tint=mix(tint,vec3(.29,.295,.278),smoothstep(.20,.46,jitter.x));
   return mix(under,tint*shade,mask);
 }
`;
const fallbackIceSource=`
 float cracks(vec2 x){
   vec2 f=fract(x),p=floor(x);
   float second=4.,first=4.;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
     vec2 e=vec2(float(i),float(j));
     vec2 d=e+.1+.8*vec2(hash(p+e),hash(p+e+61.36))-f;
     float dist=dot(d,d);
     second=min(second,max(dist,first));first=min(first,dist);
   }
   return sqrt(second)-sqrt(first);
 }
 vec3 fallbackIce(vec2 q,float d,float fres,vec3 sky){
     float local=1.-smoothstep(26.,135.,d);
     float f=n2(q*.53),snow=n2(q*.088)+f*.48+n2(q*6.7)*.18;
     float fracture=0.;
     #ifdef ICE_PRIMARY_ONLY
     fracture=(1.-smoothstep(.002,.021,abs(f-.48)))*.28*local;
     #else
     if(d<240.){
       float edge=cracks(q*.13+.027*f);
       fracture=(1.-smoothstep(.001,.017,edge))*(.21+f*.42)*(1.-smoothstep(60.,235.,d));
     }
     #endif
     vec3 sheet=mix(vec3(.018,.083,.15),sky,.35+.37*fres)+fracture;
     sheet=mix(sheet,vec3(.65,.77,.88),smoothstep(.91,1.34,snow));
     return sheet;
 }
`;
const waterSource=`
 ${terminalSample}
 varying vec3 vWorld;
 uniform vec2 center,normalBank;
 uniform float shoreSamples[25];
 varying float vFoam;
 uniform float winterIce,flow,time,skyRot,dusk,storm,cloud,night,eveningRot,twilightAmount,dawn,flightDusk;
 uniform vec3 skySun;
 ${twilightPaletteSource}
 uniform sampler2D goldTex;
 uniform vec3 sunlight;
 uniform vec3 haze;
 uniform sampler2D env;
 uniform sampler2D reflected;
 uniform mat4 reflectedVP;
 uniform float sheen;
 vec2 slopeAt(vec2 q,vec2 d,float k,float amp,float lag){
   return -d*amp*k*cos(dot(q,d)*k-sqrt(9.81*k)*time+lag);
 }
 ${noise}
 // An original, world-locked shingle detail in the *existing* terrain depth field.
 // No lake-bed mesh, new sampler or second scene render. Each staggered cell has
 // one rounded, varied stone; derivative-based attenuation keeps fine gravel still.
 ${strandStoneSource}
 ${baikalFreezeSource}
 ${baikalMacroSource}
 ${baikalIceSource}
 ${fallbackIceSource}
 void main(){
   vec3 v=cameraPosition-vWorld;
   float d=length(v);
   v/=d;
   vec2 q=vWorld.xz;
   float iceEdge=lakeIceSigned(q);
   float ice=winterIce*smoothstep(-1.6,1.6,iceEdge);
   // The nonuniform, camera-following mesh previously interpolated this optical
   // classification across large triangles. Compute it from the real fixed bank
   // and the current world-space fragment, not a sector's three vertices.
   vec2 offsetBank=q-center;
   float sampleBank=clamp(dot(offsetBank,vec2(normalBank.y,-normalBank.x))/7.+12.,0.,23.999);
   int bankIx=int(sampleBank);
   float shoreAt=dot(offsetBank,normalBank)-mix(shoreSamples[bankIx],shoreSamples[bankIx+1],fract(sampleBank));
   float bedDepth=0.,waterAlpha=1.;
   // Derivatives must be computed while all fragment lanes are still live.
   vec2 iceDx=dFdx(q),iceDy=dFdy(q);
   float footprint=max(length(iceDx),length(iceDy));
   // The camera is at the recreation shore, not merely in a terminal map tile.
   vec2 beachLocal=q-vec2(23093.35,34362.96);
   float clearShore=0.;
   if(terminalInside(q)){
     float land=terminalLand(q);
     // A thin stable wet shingle line replaces the old depth tie. The
     // water may not paint on any dry triangle, even viewed from 100m.
     if(land>=-.004)discard;
     shoreAt=max(0.,-land*2.54);
     bedDepth=max(0.,vWorld.y-land);
     clearShore=(1.-smoothstep(58.,122.,length(beachLocal)))*(1.-smoothstep(39.,96.,d))
        *smoothstep(.035,.22,cameraPosition.y)*(1.-ice)*(1.-flow);
   }
   vec2 wind=time*vec2(.4,-.23)*(1.-ice)+flow*time*vec2(.91,.42);
   vec2 uv=q+wind;
   float local=1.-smoothstep(26.,135.,d);
   float fine=1.-smoothstep(.056,.364,footprint);
   float mid=1.-smoothstep(.57,3.8,footprint);
   float k=n2(uv*vec2(1.7,4.3)),u=n2(uv.yx*vec2(1.7,5.3)-wind*1.6);
   vec2 ripples=vec2(k,u)-.5;
   #ifndef MOBILE_WATER
   if(fine>.01)ripples+=fine*vec2(n2(uv*12.7-wind*7.9)-.5,n2(uv.yx*15.3+wind*3.)-.5)*.51;
   #endif
   vec2 a=q+flow*time*vec2(.91,.42);
   float surf=(1.-ice)*mix(1.,.36,flow)*(.43+.57*smoothstep(-1.,15.,shoreAt))*(1.+storm*1.12);
   vec2 grad=slopeAt(a,vec2(.8,-.6),.5984,.092,3.54)+slopeAt(a,vec2(.28,-.96),1.1991,.053,1.71);
   #ifndef MOBILE_WATER
   grad+=mid*(slopeAt(a,vec2(-.6,.8),2.8822,.019,.48)+slopeAt(a,vec2(.96,-.28),5.02654,.011,.84));
   #endif
   // Average unresolved optical slopes rather than letting a subpixel normal
   // toggle the narrow sun highlight or choose an unrelated sky/mirror texel.
   float ripplePass=1.-smoothstep(.085,.62,footprint);
   grad+=ripples*ripplePass*(.108+.047*local+storm*.078);
   grad*=surf*(.21+.79*mid)*(1.-smoothstep(90.,509.,d));
   vec3 N=normalize(vec3(grad.x,1.,grad.y));
   vec3 r=reflect(-v,N);
   vec2 st=vec2(fract(atan(r.z,r.x)*.159154943+.5+skyRot),.5+asin(clamp(abs(r.y),0.,1.))*.318309886);
   vec3 sky=min(texture2D(env,st).rgb,vec3(2.4));
   if(dusk>.003)sky=mix(sky,min(texture2D(goldTex,vec2(fract(st.x+eveningRot),st.y)).rgb,vec3(2.4)),dusk);
   sky*=mix(.69,.46,dusk);
   if(twilightAmount>.001)sky=mix(sky,farewellPalette(twilightPalette(vec3(r.x,abs(r.y),r.z),skySun,dawn),vec3(r.x,abs(r.y),r.z),skySun,flightDusk)*.74,twilightAmount*(1.-cloud));
   sky=mix(sky,haze*(.49+.14*k),cloud*.81);
   sky=mix(mix(vec3(.091,.139,.17),sky*.72,twilightAmount*(1.-cloud)),sky,smoothstep(-.032,.13,r.y));
   float fres=.042+.82*pow(clamp(1.-dot(v,N),0.,1.),4.34);
   vec3 deep=mix(vec3(.018,.083,.115),vec3(.017,.102,.107),flow);
   deep=mix(vec3(.026,.109,.115),deep,smoothstep(.04,13.,shoreAt))*(.84+.25*n2(q*.071));
   deep*=1.-cloud*.39;
   float sp=max(dot(r,sunlight),0.);
   // A broad resolved glint survives minification. Fade the needle glint once
   // its projected footprint is subpixel instead of turning whole pixels white.
   float narrow=ripplePass*ripplePass;
   float glitter=(pow(sp,145.)*.74+pow(sp,280.)*1.7*mid+pow(sp,1550.)*3.4*narrow)*(1.-cloud)*(.15+.85*mid);
   #ifndef MOBILE_WATER
   if(sheen>.02){
    vec4 c=reflectedVP*vec4(vWorld,1.);
    if(c.w>.1){
     vec2 o=c.xy/c.w;
     float border=smoothstep(.0,.053,min(min(o.x,1.-o.x),min(o.y,1.-o.y)));
     o+=grad*vec2(.102,.144)*(.54+local);
     vec3 col=texture2D(reflected,clamp(o,.001,.999)).rgb;
     sky=mix(sky,min(col,vec3(2.1)),border*(.53+.22*local));
    }
   }
   #endif
   vec3 col=mix(deep,sky,fres*.78)+glitter*mix(vec3(1.,.87,.69),vec3(1.,.52,.23),dusk);
   if(twilightAmount>.001)col+=vec3(.83,.30,.087)*pow(max(0.,dot(r,skySun)),33.)*.15*twilightAmount*(1.-cloud)*(1.-ice)*smoothstep(-.06,.02,skySun.y);
   float scum=(1.-smoothstep(.04,2.1,abs(shoreAt+.76*(u-.5)+.192*sin(time*1.72+k))))*(.37+.63*k);
   col+=vec3(.52,.56,.57)*max(0.,scum+.33*u-.399+.113*sin(time*2.12+k*4.))*(1.-ice)*local;
   if(clearShore>.0001){
     // Snell projection on the local bottom tangent, not screen-space history.
     // Coverage can never leak onto a dry triangle. At grazing angles reflected
     // sky dominates and storm scatter progressively obscures the stones.
     vec3 ray=refract(-v,N,.7502);
     float pathLen=bedDepth/max(.635,-ray.y);
     float F=.022+.978*pow(1.-clamp(dot(v,N),0.,1.),5.);
     float Tbed=exp(-pathLen*(.305+storm*.16))*(1.-.19*storm);
     vec3 sediment=vec3(.205,.188,.150);
     if(Tbed>.03&&footprint<.145){
       vec2 bed=beachLocal+ray.xz*min(pathLen,13.);
       float fw=footprint*(1.+.27*min(3.,bedDepth));
       vec2 p=bed*vec2(9.,10.4);
       #ifndef MOBILE_WATER
       if(fw<.085)sediment=strandStone(p,fw*9.,sediment,1.-smoothstep(.024,.085,fw));
       #endif
       p=mat2(.92,.392,-.392,.92)*bed*vec2(4.7,5.6)+vec2(47.3,-32.8);
       sediment=strandStone(p,fw*5.2,sediment,(1.-smoothstep(.049,.135,fw))*.95);
     }
     sediment*=mix(vec3(1.,.985,.935),vec3(.63,.90,.93),1.-Tbed)*(1.-.43*cloud);
     vec3 basin=mix(vec3(.011,.045,.080),vec3(.014,.083,.086),Tbed)*(1.-.35*cloud);
     // Keep the existing opaque ground (including real bathymetry / shingle)
     // behind the shader. Only unresolved pebble microdetail is synthesized.
     float through=(1.-F)*Tbed;
     float realBed=.49*through;
     vec3 resolved=sediment*(through-realBed)+basin*(1.-F)*(1.-Tbed)+sky*F;
     resolved+=min(glitter,1.05)*mix(vec3(.79,.74,.58),vec3(.86,.43,.21),dusk);
     waterAlpha=1.-realBed*clearShore;
     col=mix(col,resolved,clearShore)/max(.001,waterAlpha);
   }
   col=mix(col,haze*vec3(.29,.375,.42),.72*smoothstep(56.,560.,d));
   if(winterIce>.5)col=baikalFloes(col,q,iceDx,iceDy,iceEdge);
   if(ice>.01){
     vec3 sheet=fallbackIce(q,d,fres,sky);
     sheet=baikalMacroIce(q,v,sky,iceDx,iceDy,iceEdge,sheet);
     float closeWeight=closeIceReady*(1.-smoothstep(41.,60.,length(q-closeIceCenter)))*(1.-smoothstep(18.,27.,cameraPosition.y))*(1.-smoothstep(.35,1.9,footprint));
     if(closeWeight>.001){
       vec3 detail=localBaikalIce(q,v,sky,shoreAt,bedDepth,footprint,iceDx,iceDy);
       sheet=mix(sheet,detail,closeWeight);
     }
     col=mix(col,sheet,ice);
   }
   col*=mix(vec3(1.),vec3(.037,.067,.136),night);
   float air=mix(.63*smoothstep(185.,2250.,d),smoothstep(66.,602.,d),cloud);
   if(ice>.001)air=mix(air,mix(1.-exp(-.00069*.00069*d*d),1.-exp(-.0021*.0021*d*d),cloud),ice*macroIceReady);
   col=mix(col,haze,air);
   gl_FragColor=vec4(col,waterAlpha);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`;
// Two angular DEM profiles (GLO-30 / GLO-90). 720 samples at .5 degrees,
// RGBA8: elevation angle, projected distance, peak AMSL height and ridge relief.
// Derived for the finish camp 51.841651N,104.885022E with standard refraction.
// 5760 bytes of data, no raster photography, no external requests.
// Full data credits and disclaimer in credits.txt.
const horizonData="/wQds/8EHr3/BB6z/wQeov8EH43/BB9z/wQeWP8EHlT/BB5o/wUehf8FH6j/BSCz/wUgpf8FIJX/BSCP/wUhh/8FInL/BSJU/wUiL/8FIRz/BSEh/wUhM/8FIUL/BSBF/wUgQ/8FID//BR84/wYhMf8GJC//BiQ0/wYkS/8GJHD/ByWO/wcmoP8HJ7T/Bye+/wcpv/8HKsX/Byq5/wcrof8HK4z/Bytv/wcrWP8HKlr/BiJl/wQZi/8EGsL/BBvW/wQc1/8EHLv/BBya/wQdpv8FHsH/BR/c/wUf1f8FIKj/BSCT/wUgl/8FIqr/BSLc/wUj8v8FJen/BSbh/wUn1P8FKdf/Bi/r/wYw+/8GMf3/BjL4/wYz8P8GNPH/BjTx/wY17f8GNuv/Bjfj/wY41/8GOL//BjmO/wY5Wv8GOEj/BjM6/wQoOf8EKC3/BCgG/wUpAP8GLwD/BjEk/wc4Vf8HOHv/Bzp2/wc6av8HOU7/Bzc7/wc2MP8HNST/BzUV/wc0C/8HMhT/BzEv/wYvXf8GL4z/Bi6a/wYuhf8GLmf/Bi5L/wYtSv8GLUv/Bi1L/wYsPv8GKzL/BitA/wYqU/8GKmb/Bihh/wYoYP8GKUv/BilB/wYoM/8GKCL/BicQ/wYmAP8GJQD/BiQA/wYiAP8GIQD/BiAA/wYeAPsGHAD2BhwA6wYaANwGGADOBhcAwgYVALYGEwCqBhIAnQYQAIwGDgB7BgwAawYJAFwGBwBOBgUAQAYEADEFAgAoBQEAIg0APiINAGUiDQB/Ig0AgCINAIAiDQCAIg0AgCINAIAiDQCAIg0AgCINAIAiDQCAIg0AgCINAIAiDQCAIg0AgCINAIAiDQCAIg0AgCINAIAiDQCAIg0AgCINAIAiDQCAIg0AgCINAIAiDQCAIg0AgCINAIAiDQCAIg0AgCINAIAiDQCCIg0AhCJwJoQj2k6QI+pTlCbuZZEn7WyQJ+tohCfnZX0n5WN2J+RhfCXiVncm52B2JedbeiTkVnEj6FR5IuVNhSPiUIcl4VmOJeJZiiblXoIm0U+DJu9ngSbzao4m8mqPKb1QiSq7T4Youkp2KLtIdCezQHonsz+EJ7RBgSm6S4Enu0aBJ8VNhijrbJUq9ICTLPSMjyzyiIkrnkGHLKJIky6lUZcwplmRMadbjjGqXoQyrWSEMaVcizKiW5Mzq2ibNqpymTisepY4rnuOOaBxiDqTaI86mG2UO5VwlT6XeY8/nIGFPpJzez2Lan89iWiLP4xwj0CNdo1BinSDQIhwej+IbnU/h2x3Po1wdT6QcnI9kXBwPJFtaDqRaWw4hVdvOJNkdTiJWpE4iFmaPX5dnj+McKA/jXOTP31klUF7ZqdEe23ASYKCuE+BkpNOgZF5SISEb0eEgHdLhIuwTHiBvFR4lLNVeJfFV3icrF14q6VeeLCuXnmvk2J4uZVheLaMY3e6cmF4tXRfeLBrXnmxel95sntge7Z/Xnuzel52q3xdhcF9X4PDbF1wn3dacZdtW2+ZZ1pqjm9XaohoVmqFb1ZvjHZWd5l1VYy1aVOMsHBRjalpU46xd1CTrpZRlriTVpXFnFeVyZBXlsh9VZjIeFWZyYBWmcqGV5nNiFeYzI1Xk8aJWYm7l1mNw5tcldmTXpTdlV2Q1YRejtSEXZXbjV+U4IVhlOWKX4/ZhWCHzIRgi9WEYorXfGCDxoRfhMOFYYXMh2OH1YdiiNR4YYfOZl+DxFVdf7dOWICrVFWAo3RVgaSYWozFll6Z5Y1ajcd7WH+pXVl9qWFWeZtkU3qUZlJ+loBTiq2RVpbHnleYzpdZmdWEWJrVgFed1XRXjLx2VnqegFZ6nX5XeZ5wV3mdbVOLq4NSm8GDWJzWhVid2HtUncxeUZOyYFCJoXRQiaKIUYeiilOOsIVSlryLUpW3jlSTvJZWksKbWJPHiFiPw4ZWjLeYWIy8il2LzYtbjceLWYu+ZFqIvmRXiLRkVImuWlKGpF5RhJ5fT4uhbE2Mm3dOh5eCT4ecjVCHnZFQhJl+UoGabE+DlWNLgopdSYCCcEqNk4ZLmKeDTYqZaEqPl1NEoZlLQamYUkCyoWlAs55xP7KacD26nnk9poeVPohrtUSIe8BKiI7HTIuXtE+Ln5hQiKCRUIqheFCZt3JNqMN4TZuwfU6NoYJPmrh8TqfEeEybrm5MkaF3S5ShgUyXpntNmKt2S5uqcUmfqHFIoal+SaOujUult41Mpr2PS6e8jk2qxYpOq8yRT6nKhFCpznJOpcJxS6e7cEupvXxMo7eJTaK7h02nw31Npb9wS6W4cEmuvnBKq7xsSam2b0emqmVGsrReRL28cEG7r31DuLGCRc3XjUTh7n9E3Ol0Q9jbfkLY2H9Er62GRLW1jkTW4IpGtrqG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";
// The reverse-route film is a high, travelling view: use static mapped open water
// rather than dragging the near car's 224x224 displaced square and stale mirror
// through the Angara valley. Small wavelets are analytically attenuated when
// their projected wavelength approaches a pixel; no white-pixel specular spikes.
const cineWaterVertex=`
 varying vec3 vFilmWater;
 void main(){
  vFilmWater=position;
  // Match Three's standard eye-space path, but explicitly remove the world
  // origin before projection. Long hydro triangles no longer magnify cancellation.
  vec3 relativeEye=mat3(viewMatrix)*(position-cameraPosition);
  gl_Position=projectionMatrix*vec4(relativeEye,1.);
 }`;
const cineWaterFragment=`
 uniform float launchMist;
 uniform float time,winterIce,flow,storm,cloud,night,dusk,skyRot,eveningRot,twilightAmount,dawn,flightDusk;
 uniform vec3 skySun;
 ${twilightPaletteSource}
 uniform sampler2D env,goldTex;
 uniform vec3 sunlight,haze;
 varying vec3 vFilmWater;
 ${terminalSample}
 uniform vec2 center,normalBank;
 uniform float shoreSamples[25];
 ${noise}
 ${strandStoneSource}
 ${baikalFreezeSource}
 ${baikalMacroSource}
 ${baikalIceSource}
 ${fallbackIceSource}
 vec2 band(vec2 p,vec2 axis,float k,float amp,float phase){
  float t=dot(p,axis)*k+phase;
  // Average out features before fewer than two screen samples cover a cycle.
  float pass=1.-smoothstep(.65,2.7,fwidth(t));
  return axis*(cos(t)*amp*pass);
 }
 void main(){
  vec3 eye=cameraPosition-vFilmWater;float dist=length(eye);vec3 v=eye/max(dist,.001);vec2 q=vFilmWater.xz;
  vec2 iceDx=dFdx(q),iceDy=dFdy(q);
  float iceEdge=lakeIceSigned(q),ice=winterIce*smoothstep(-1.6,1.6,iceEdge);
  float gust=.5+.5*sin(dot(q,vec2(.0043,.0017))-.27*time);
  vec2 slope=band(q,vec2(.8,-.6),.195,.021,-.77*time)+
             band(q,vec2(.31,.951),.472,.012,-1.15*time)+
             band(q,vec2(-.64,.768),1.25,.007,-1.59*time);
  slope*=mix(.72,1.12,gust)*(1.+.65*storm)*(1.-.86*ice)*(1.-.44*flow);
  slope*=1.-smoothstep(230.,960.,dist);
  vec3 N=normalize(vec3(slope.x,1.,slope.y)),r=reflect(-v,N);
  vec2 uv=vec2(fract(atan(r.z,r.x)*.159154943+.5+skyRot),.5+asin(clamp(abs(r.y),0.,1.))*.318309886);
  vec3 sky=min(texture2D(env,uv).rgb,vec3(1.7));if(dusk>.003)sky=mix(sky,min(texture2D(goldTex,vec2(fract(uv.x+eveningRot),uv.y)).rgb,vec3(1.7)),dusk);
  sky=mix(sky*.61,haze*.72,cloud*.81);
  if(twilightAmount>.001)sky=mix(sky,farewellPalette(twilightPalette(vec3(r.x,abs(r.y),r.z),skySun,dawn),vec3(r.x,abs(r.y),r.z),skySun,flightDusk)*.79,twilightAmount*(1.-cloud));
  float reflection=.065+.53*pow(1.-clamp(dot(v,N),0.,1.),3.8);
  vec3 deep=mix(vec3(.021,.079,.114),vec3(.023,.096,.106),flow)*(.965+.07*gust)*(1.-.31*cloud);
  float sun=pow(max(0.,dot(r,sunlight)),94.)*.56*(1.-cloud)*(1.-.6*ice)*(1.-smoothstep(290.,1120.,dist));
  vec3 col=mix(deep,sky,reflection)+sun*mix(vec3(1.,.88,.69),vec3(1.,.57,.29),dusk);
  if(twilightAmount>.001)col+=mix(vec3(.78,.28,.085),vec3(.80,.41,.169),dawn)*pow(max(0.,dot(r,skySun)),28.)*.172*twilightAmount*(1.-cloud)*(1.-ice)*smoothstep(-.06,.02,skySun.y)*(1.-smoothstep(600.,1850.,dist));
  float snow=.5+.5*sin(q.x*.0087+q.y*.0053+.9*sin(q.y*.006))*cos(q.y*.014-q.x*.007);
  if(winterIce>.5)col=baikalFloes(col,q,iceDx,iceDy,iceEdge);
  vec3 legacy=mix(vec3(.15,.23,.29),vec3(.42,.52,.62),snow*.48+.26*reflection);
  if(ice>.001){
   // Only the missing or fading atlas needs the shore fracture field.
   if(macroIceReady<1.){
    float fres=.042+.82*pow(clamp(1.-dot(v,N),0.,1.),4.34);
    legacy=fallbackIce(q,dist,fres,sky);
   }
   vec3 sheet=baikalMacroIce(q,v,sky,iceDx,iceDy,iceEdge,legacy);
   float footprint=max(length(iceDx),length(iceDy));
   float nearEye=closeIceReady*(1.-smoothstep(41.,60.,length(q-closeIceCenter)))*(1.-smoothstep(18.,27.,cameraPosition.y))*(1.-smoothstep(.35,1.9,footprint));
   if(nearEye>.001){
    vec2 qb=q-center;
    float sb=clamp(dot(qb,vec2(normalBank.y,-normalBank.x))/7.+12.,0.,23.999);
    int ix=int(sb);
    float shore=dot(qb,normalBank)-mix(shoreSamples[ix],shoreSamples[ix+1],fract(sb)),depth=0.;
    if(terminalInside(q)){
     float land=terminalLand(q);
     shore=max(0.,-land*2.54);depth=max(0.,vFilmWater.y-land);
    }
    sheet=mix(sheet,localBaikalIce(q,v,sky,shore,depth,footprint,iceDx,iceDy),nearEye);
   }
   col=mix(col,sheet,ice);
  }
  float air=mix(1.-exp(-.00069*.00069*dist*dist),1.-exp(-.0021*.0021*dist*dist),cloud);
  vec3 waterView=mix(col*mix(vec3(1.),vec3(.043,.072,.135),night),haze,air);
  if(launchMist>0.){
   // The departing beach material attenuates the far lake in two stages.
   // Preserve that response on the first flight frame, then clear it smoothly.
   vec3 shoreView=mix(col,haze*vec3(.29,.375,.42),.72*smoothstep(56.,560.,dist));
   shoreView*=mix(vec3(1.),vec3(.037,.067,.136),night);
   float shoreAir=mix(.63*smoothstep(185.,2250.,dist),smoothstep(66.,602.,dist),cloud);
   waterView=mix(waterView,mix(shoreView,haze,shoreAir),launchMist);
  }
  gl_FragColor=vec4(waterView,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
function lakeProfile(){
 const t=new T.DataTexture(Uint8Array.from(atob(horizonData),c=>c.charCodeAt(0)),720,2,T.RGBAFormat,T.UnsignedByteType);
 t.wrapS=T.RepeatWrapping;t.magFilter=t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;return t
}
// Keep the low-poly existing cylinder. On the open-lake arc a two-row profile
// supplies the outline and physical distance (rather than procedural 2km hills).
const hillSource=`
 varying vec2 ridgeUV;
 varying vec3 ridgePos;
 uniform vec3 haze;
 uniform float winter,city,dusk,night,shoreBlend,legacyOffset,legacyScale,cloud,storm;
 uniform sampler2D profile;
 ${noise}
 const vec2 referenceEye=vec2(23042.,34310.);
 const float TAU=6.28318530718;
 float bearing(vec2 v){return fract(atan(v.x,-v.y)/TAU+1.);}
 vec4 sampleProfile(vec2 v,float row){return texture2D(profile,vec2(bearing(v)+.5/720.,row));}
 vec4 decodePeak(vec2 ray,float row){
   // Two distance-aware lookups correct the angular parallax along the
   // waterfront. The data are fixed in the world, not attached to yaw.
   vec2 offset=cameraPosition.xz-referenceEye;
   vec4 m=sampleProfile(ray*56000.+offset,row);
   vec2 fromAnchor=ray*max(m.g*110000.,1700.)+offset;
   m=sampleProfile(fromAnchor,row);
   float distance0=max(m.g*110000.,1700.);
   vec2 apex=normalize(fromAnchor)*distance0;
   float range=max(length(apex-offset),750.);
   float angle=m.r*.10-.014;
   float top=(tan(angle)*distance0+2.-cameraPosition.y)/range;
   return vec4(top,range,455.+2000.*m.b,m.a);
 }
 vec3 distantColor(vec4 p,float slope,float near){
   // Height-driven continuous snowline, not a speckled texture. The smaller
   // summer caps approximate remnant high snow seen in early June; winter is
   // more extensive. Snowline is seasonal art direction, not a live snow map.
   float level=p.z-max(0.,p.x-slope)*p.y;
   float snow=smoothstep(mix(1710.,695.,winter),mix(1810.,1180.,winter),level);
   vec3 rock=mix(vec3(.033,.104,.177),vec3(.11,.18,.27),winter);
   rock*=.92+.19*p.w;
   rock=mix(rock,vec3(.16,.105,.12),dusk*.56);
   vec3 snowTone=mix(vec3(.79,.87,.94),vec3(.85,.65,.59),dusk*.63);
   vec3 base=mix(rock,snowTone,snow*(1.-night)*.90);
   float air=mix(.47,.80,smoothstep(22000.,100000.,p.y));
   air-=.045*near+.14*snow*(1.-cloud);
   air=mix(air,.985,max(cloud*.89,storm));
   float lower=1.-smoothstep(-.009,.008,slope);
   air=mix(air,.94,lower*.5);
   vec3 color=mix(base,haze,air);
   return mix(color,mix(vec3(.011,.019,.036),haze,.68),night);
 }
 void main(){
   vec3 ray= ridgePos-cameraPosition;
   vec2 dir=normalize(ray.xz);
   float slope=ray.y/max(length(ray.xz),1.);
   // The open-water Khamar-Daban arc only. Keep the inlet, inland slopes,
   // Irkutsk and the tract exactly as before. Blend at the geographic edges.
   float b=shoreBlend>.001?bearing(dir)*360.:0.;
   float useDEM=shoreBlend*smoothstep(68.,80.,b)*(1.-smoothstep(254.,268.,b));
   vec3 demColor=vec3(0.);
   float demDiff=0.;
   if(useDEM>.001){
     vec4 peak=decodePeak(dir,.25);
     demDiff=peak.x-slope;
     // Skip every generic fractal noise sample when across open water.
     if(useDEM>.999&&demDiff<0.)discard;
     vec4 front=decodePeak(dir,.75);
     float layer=smoothstep(2200.,10400.,peak.y-front.y)*(1.-smoothstep(front.x-.0026,front.x+.0012,slope))*.75;
     demColor=mix(distantColor(peak,slope,0.),distantColor(front,slope,1.),layer);
     if(useDEM>.999){
       gl_FragColor=vec4(demColor,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
       return;
     }
   }
   float a=ridgeUV.x*6.283185;
   vec2 p=vec2(cos(a),sin(a))*5.2;
   float n=n2(p)+.43*n2(p*3.)+.167*n2(p*9.)+.078*n2(p*31.)+.035*n2(p*94.);
   float f=n2(p.yx*.7)+.39*n2(p.yx*5.4)+.09*n2(p*23.)+.04*n2(p*65.);
   float farH=.088+.66*n;
   float nearH=.03+.42*f;
   float y=ridgeUV.y*1.84-.38+legacyOffset;
   float l=max(farH,nearH);
   if(mix((l+.003-y)*legacyScale,demDiff,useDEM)<0.)discard;
   vec3 h=mix(vec3(.116,.195,.235),vec3(.204,.25,.304),winter);
   h=mix(h,vec3(.205,.14,.15),dusk);
   float dust=smoothstep(.04,.77,y+.35*(n2(p*27.)-.5));
   if(y<nearH){
     h=mix(h,haze,.09+max(0.,y)*.36);
     h*=.86+.19*n2(p*169.+y*88.)+.13*n2(p*13.+y*8.)+.1*n2(p*5.-y*3.);
   }else{
     h=mix(h,haze,.38+.062*n+.13*dust);
     h+=vec3(.21,.21,.23)*dust*winter;
   }
   h*=mix(vec3(1.),vec3(.027,.051,.095),night);
   gl_FragColor=vec4(mix(h,demColor,useDEM),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`;
const uniforms=o=>Object.fromEntries(Object.entries(o).map(([k,value])=>[k,{value}]));
export class Water{
 constructor(scene,light,compact=false,route=null){
  this.route=route;this.shimmer=new Puddles(compact);
  this.light=light;
  const n=mobile?68:compact?132:224;
  const geo=surfaceMesh(n);this.baseSegments=n;this.gridSegments=n;
  const fog=light.skyHaze??scene.fog.color;
  this.u=uniforms({time:0,storm:0,cloud:0,flow:0,ice:0,env:null,night:0,goldTex:null,eveningRot:0,sunlight:light.direction,haze:fog,skyRot:0,dusk:0,twilightAmount:0,dawn:0,flightDusk:0,skySun:new T.Vector3(),center:new T.Vector2(),normalBank:new T.Vector2()});
  this.u.shoreSamples={value:new Float32Array(25)};
  this.u.launchMist={value:0};this.launchAt=null;
  this.u.terminalEnabled={value:0};this.u.terminalMask={value:null};this.u.terminalRows={value:new Float32Array(5)};
  Object.assign(this.u,wetUniforms(),{winterIce:{value:0},macroIceReady:{value:0},closeIceCenter:{value:new T.Vector2()},closeIceMap:{value:null},iceSwitchMap:{value:null},iceSwitchMix:{value:0},closeIceReady:{value:0},closeIceBudget:{value:mobile?2:compact?1:0}});
  this.iceMask=null;this.iceMaskLoaded=false;this.iceMaskLoadAt=0;this.iceMaskFailures=0;this.iceMaskRetryAt=0;
  this.iceMaskSmall=null;this.iceSwitchWanted=null;this.iceSwitchEpoch=0;this.iceSwitchTried=-1;this.iceSwitch=null;
  this.mesh=new T.Mesh(geo,new T.ShaderMaterial({defines:mobile?{MOBILE_WATER:1,ICE_PRIMARY_ONLY:1}:{},uniforms:this.u,vertexShader:waveSource,fragmentShader:waterSource,side:T.DoubleSide}));
  // A single opaque-queue draw stays depth-writing; only local wet pixels blend
  // with the actual opaque ground drawn earlier. No DoubleSide transparent pass.
  Object.assign(this.mesh.material,{blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor});
  this.nearGeo=geo;this.nearMat=this.mesh.material;this.remoteMat=null;this.remoteGeo=null;this.viewWater=false;
  this.mesh.frustumCulled=false;this.mesh.renderOrder=3;scene.add(this.mesh);
  const mountain=new T.CylinderGeometry(1990,1990,345,192,1,true);
  this.hills=new T.Mesh(mountain,new T.ShaderMaterial({side:T.BackSide,uniforms:uniforms({haze:fog,winter:0,city:0,dusk:0,night:0,shoreBlend:0,legacyOffset:0,legacyScale:.094,cloud:0,storm:0,profile:lakeProfile()}),
    vertexShader:`varying vec2 ridgeUV;varying vec3 ridgePos;void main(){ridgeUV=uv;ridgePos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(ridgePos,1.);${mobile?'gl_Position.z=.999997*gl_Position.w;':''}}`,fragmentShader:hillSource}));
  this.hills.renderOrder=4;scene.add(this.hills)
 }
 setBudget(tier,mode){
  // Only actual manual Low or High may change an already-loaded mask.
  // Auto's measured tiers, medium, and mobile never start a replacement.
  if(!mobile&&mode!==undefined){
   const wanted=mode==='high'&&tier===0?false:mode==='low'&&tier===2?true:null;
   if(wanted!==this.iceSwitchWanted){this.iceSwitchWanted=wanted;this.iceSwitchEpoch++}
  }
  this.u.closeIceBudget.value=mobile?2:tier;
  if(mobile)return;const n=tier===2?76:tier===1?112:this.baseSegments;
  if(n===this.gridSegments)return;this.nearGeo.dispose();this.nearGeo=surfaceMesh(n);if(!this.viewWater)this.mesh.geometry=this.nearGeo;this.gridSegments=n
 }
 finishIceSwitch(commit){
  const q=this.iceSwitch,u=this.u;
  this.iceSwitch=null;u.iceSwitchMix.value=0;u.iceSwitchMap.value=null;
  if(commit){
   const previous=this.iceMask;
   this.iceMask=u.closeIceMap.value=q.texture;this.iceMaskSmall=q.small;
   previous?.dispose();
  }else q.texture?.dispose();
 }
 advanceIceSwitch(want,t){
  if(mobile)return;
  const u=this.u,q=this.iceSwitch;
  if(q?.ready){
   const goal=this.iceSwitchWanted===q.small;
   if(!want)this.finishIceSwitch(goal);
   else {
    const dt=q.at===null?0:clamp(t-q.at,0,.1);q.at=t;
    q.progress=clamp(q.progress+(goal?1:-1)*dt/.8,0,1);
    u.iceSwitchMix.value=smooth(q.progress,0,1);
    if(goal&&q.progress===1)this.finishIceSwitch(true);
    else if(!goal&&q.progress===0)this.finishIceSwitch(false);
   }
  }
  if(!want){
   // A manually selected Low need not keep a full-size map outside winter
   // lake view. Nothing is visible here and no replacement is requested.
   if(this.iceSwitchWanted===true&&this.iceMaskLoaded&&this.iceMaskSmall===false&&!this.iceSwitch){
    this.iceMask.dispose();this.iceMask=null;this.iceMaskLoaded=false;this.iceMaskSmall=null;
    this.iceMaskFailures=0;this.iceMaskRetryAt=0;
    u.closeIceMap.value=null;u.closeIceReady.value=u.macroIceReady.value=0;
   }
   return;
  }
  const small=this.iceSwitchWanted;
  if(small===null||this.iceMaskSmall===small||!this.iceMaskLoaded||this.iceSwitch||this.iceSwitchTried===this.iceSwitchEpoch)return;
  // One attempt per explicit selection; a failure must never disturb the
  // already-working map or enter the original initial-load retry loop.
  this.iceSwitchTried=this.iceSwitchEpoch;
  const swap=this.iceSwitch={small,texture:null,ready:false,at:null,progress:0};
  swap.texture=loadBaikalIce(map=>{
   if(this.iceSwitch!==swap){map.dispose();return}
   if(this.iceSwitchWanted!==swap.small){this.finishIceSwitch(false);return}
   configureBaikalIce(map);swap.ready=true;
   u.iceSwitchMap.value=map;
  },()=>{
   if(this.iceSwitch===swap)this.finishIceSwitch(false);
   else swap.texture?.dispose();
  },small);
 }
 reflect(stage,dt){
  const m=this.shimmer,u=this.u,p=stage.sim.p,style=stage.style;
  const close=p.bank<132||stage.sim.arrived;
  if(this.viewWater||mobile||!this.mesh.visible||!close||u.ice.value>.97||stage.eco||style==='low'||stage.compact&&style!=='high'){
   u.sheen.value=0;m.reset();return
  }
  // With the view facing inland the reflection target is out of frame.
  const e=stage.camera.matrixWorld.elements;
  if(e[8]*p.rx+e[10]*p.rz>.7){u.sheen.value=0;m.reset();return}
  // The oblique lake pass redraws the whole shoreline. Keep its texture and
  // shader alive; on a struggling Auto desktop refresh it less often while
  // waves, lighting and the camera still advance on every rendered frame.
  m.age+=dt;m.enabled=true;m.params=this.u;m.period=desktopTier===2?.55:desktopTier===1?.32:style==='auto'&&stage.slowDesktop?.32:style==='high'||stage.sim.arrived?.069:.124;
  if(Math.abs(p.s-(m.last??-800))>38){m.reset();m.last=p.s}
  u.wetness.value=1;
  m.draw(stage,this.mesh);
  u.sheen.value=m.ready?1:0
 }
 setFlightWater(flight){
  if(flight===this.viewWater)return;
  this.viewWater=flight;
  if(flight){
   this.remoteGeo=flightWaterGeometry(T);
   this.remoteMat=new T.ShaderMaterial({defines:mobile?{ICE_PRIMARY_ONLY:1}:{},uniforms:this.u,vertexShader:cineWaterVertex,fragmentShader:cineWaterFragment,side:T.DoubleSide});
   // Authored beaches and quays own their dry pixels. Never use a slope-relative
   // depth pull on the lake: at grazing angles it puts water through dry triangles.
   this.remoteMat.polygonOffset=false;
   this.mesh.geometry=this.remoteGeo;this.mesh.material=this.remoteMat;
  }else{
   this.mesh.geometry=this.nearGeo;this.mesh.material=this.nearMat;
   this.remoteGeo.dispose();this.remoteMat.dispose();this.remoteGeo=this.remoteMat=null;releaseFlightHydro();
  }
  this.shimmer.reset();this.u.sheen.value=0;
 }
 update(p,t,camera,remote=false){
  const u=this.u,L=this.light,river=p.s<1000;
  // A winter switch restores the original encoded atlas, including its
  // exact ice depth inputs, in the same texture. Summer cells are tracked
  // only by immutable mesh identity, not retained terrain objects.
  if(L.winter&&this.terminalDepthCells){
   if(u.terminalMask.value)restoreTerminalDepth(u.terminalMask.value);this.terminalDepthCells=null
  }
  if(remote!==this.viewWater){
   this.setFlightWater(remote);
   this.launchAt=remote&&!L.winter&&p.s>71500?t:null
  }
  // Start at the actual ready-tile switch, not at a predicted course time.
  // The same clock as the gull stops advancing during a pause.
  if(remote&&this.launchAt!==null&&!L.winter)
   u.launchMist.value=1-smooth(t-this.launchAt,0,2.4);
  else u.launchMist.value=0;
  const near=remote||river||p.s>64239||(p.s>14989&&p.bank<230);
  this.mesh.visible=near;
  const scale=river?.38:p.s>64639?.77:1.04;
  const base=river?-32.8:p.s>64639?0:p.y-16;
  const lake=smooth(p.s,66921,67900);
  const shift=(camera.position.y-base)*lake;
  this.hills.scale.y=scale;
  this.hills.position.set(camera.position.x,base+scale*104+shift,camera.position.z);
  const h=this.hills.material.uniforms;
  h.shoreBlend.value=lake;h.legacyOffset.value=shift*1.84/(345*scale);
  h.legacyScale.value=345*scale/(1990*1.84);
  h.cloud.value=L.overcast||0;h.storm.value=L.storm||0;
  h.night.value=u.night.value=L.night||0;
  h.winter.value=+L.winter;h.city.value=+river;h.dusk.value=+L.dusk;
  const wantIce=L.winter&&p.s>65289;
  // Three failed requests in one visit are enough. Leaving winter or the
  // lake rearms the next visit, without canceling the backoff deadline.
  if(!wantIce&&this.iceMaskFailures>=3)this.iceMaskFailures=0;
  this.advanceIceSwitch(wantIce,t);
  if(!near)return;
  // Lazily bind only within sight of the finish peninsula. Elsewhere
  // the existing shader follows its original station projection.
  const terminal=(L.winter||!remote)&&p.s>71500&&terminalNear(camera.position)&&terminalCoverage(this.route?.contacts?.world?.cells,u.terminalRows.value);
  if(terminal&&!u.terminalMask.value){u.terminalMask.value=terminalTexture();this.terminalDepthCells=null}
  if(terminal&&!L.winter)summerTerminalDepth(u.terminalMask.value,this.route?.contacts?.world?.cells,this.terminalDepthCells??=new Map());
  u.terminalEnabled.value=+terminal;
  this.nearMat.blending=terminal&&!L.winter&&camera.position.y>.035?T.CustomBlending:T.NormalBlending;
  if(remote)this.mesh.position.set(0,0,0);else this.mesh.position.set(camera.position.x,river?RIVER_LEVEL:LAKE_LEVEL,camera.position.z);
  u.center.value.set(p.x+p.rx*(p.bank-p.d),p.z+p.rz*(p.bank-p.d));
  u.normalBank.value.set(p.rx,p.rz);
  if(this.route&&(!remote||L.winter&&camera.position.y<27)){
   const heights=u.shoreSamples.value;
   for(let j=0;j<25;j++){
    const q=this.route.at(p.s+(j-12)*7);
    heights[j]=clamp((q.x+q.rx*q.bank-u.center.value.x)*p.rx+(q.z+q.rz*q.bank-u.center.value.y)*p.rz,-58,58)
   }
  }
  u.time.value=t;u.storm.value=L.storm||0;u.cloud.value=L.overcast||0;u.env.value=L.scene.environment;
  const aux=L.cycle?.u;
  u.twilightAmount.value=L.twilightAmount||0;u.dawn.value=L.dawn||0;u.flightDusk.value=L.flightDusk||0;u.skySun.value.copy(aux?.sun.value??L.direction);
  u.skyRot.value=aux?.daytime.value?-aux.angleDay.value:L.scene.environmentRotation.y/(2*Math.PI);
  u.goldTex.value=aux?.evening.value??u.env.value;
  u.eveningRot.value=aux?aux.angleDay.value-aux.angleSet.value:0;
  u.winterIce.value=+L.winter;
  u.ice.value=L.winter?smooth(lakeIceSigned(camera.position.x,camera.position.z),-1.6,1.6):0;
  // Preload ahead of the fully frozen lake. No new resource request while
  // driving in summer. This shader never adds a mesh or a water surface.
  if(wantIce&&!this.iceMask&&this.iceMaskFailures<3&&performance.now()>=this.iceMaskRetryAt){
   const small=u.closeIceBudget.value>=2;
   this.iceMaskSmall=small;
   this.iceMask=loadBaikalIce(map=>{
    configureBaikalIce(map);u.closeIceMap.value=map;
    this.iceMaskLoaded=true;this.iceMaskLoadAt=performance.now();
   },()=>{
    // TextureLoader returns an empty Texture before its image resolves.
    // On failure release that sentinel. A later relevant frame retries;
    // no background timer, duplicate in-flight request or summer download.
    this.iceMask?.dispose();this.iceMask=null;this.iceMaskSmall=null;this.iceMaskLoaded=false;u.closeIceReady.value=0;
    this.iceMaskFailures++;this.iceMaskRetryAt=performance.now()+[8000,30000,120000][this.iceMaskFailures-1];
   },small);
  }
  u.closeIceCenter.value.set(p.x,p.z);
  u.macroIceReady.value=L.winter&&this.iceMaskLoaded?smooth(performance.now()-this.iceMaskLoadAt,0,800):0;
  u.closeIceReady.value=u.macroIceReady.value;
  u.flow.value=river?1:1-smooth(p.s,65289,67089);u.dusk.value=+L.dusk
 }
}
