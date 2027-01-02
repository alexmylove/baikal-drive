// One direct takeoff towards Baikal, followed by uninterrupted travel.
// This intentionally has no orbit over the launch point.
// Positions and the coast tangent use the existing surveyed route. At the
// very end of this finite map the film continues on a generic horizon; it
// never teleports, returns to the player, or alters the navigation state.
import {bench} from './shore-rest.js';
import {clamp,smooth,mix,LENGTH} from './route.js';
const LAUNCH=16,LINK=47,S=72050,SPEED=14;
const startVX=-11.2,startVZ=.8,startAX=-.10,startAZ=-.19;
export const courseCreditsAt=9.6;
const clamp1=x=>clamp(x,0,1);
const blend=x=>{x=clamp1(x);return x*x*x*(10+x*(6*x-15))};
const aDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
// Quintic Hermite: position, tangent, curvature match at both ends.
function hermite(t,duration,a,b,v,w,c=0,d=0){
 const u=clamp1(t/duration),A=v*duration,B=w*duration,C=c*duration*duration,D=d*duration*duration;
 const e=b-a-A-C/2,f=B-A-C,g=D-C;
 return a+u*(A+u*(C/2+u*(10*e-4*f+g/2+u*(7*f-15*e-g+u*(6*e-3*f+g/2)))))
}
function meanRoute(r,s){
 // Uniform cubic B-spline over fixed surveyed stations, C2 across knots.
 // Sampling at moving raw points could briefly change velocity when the
 // last measured line hands over to its terminal tangent at LENGTH.
 const step=68,k=Math.floor(s/step),t=s/step-k,u=1-t;
 const weights=[u*u*u/6,(4-6*t*t+3*t*t*t)/6,(1+3*t+3*t*t-3*t*t*t)/6,t*t*t/6];
 const p={x:0,z:0,y:0};
 for(let i=0;i<4;i++){
  const q=r.at((k+i-1)*step);for(const j of ['x','z','y'])p[j]+=q[j]*weights[i]
 }
 return p
}
export function createFlightCourse(route){
 const join=LAUNCH+LINK;
 const launch={x:bench.x-72,z:bench.z+92};
 // Three overlapping, always rising C2 lofts feel like successive lift
 // from the lake breeze. No descent or abrupt lift correction on takeoff.
 const seaCruise=96;
 const takeoffHeight=(t,eye)=>eye+.8*blend(t/2.5)+(31.2-eye)*blend(t/10)+33*blend((t-4)/18)+31*blend((t-17)/35);
 const shoreHeight=s=>seaCruise+3.3*blend((S-s)/1200)+4.8*blend((S-s-2200)/2600)+2.5*blend((S-s-5100)/1600);
 function along(s){
  const q=meanRoute(route,s),a=meanRoute(route,s-35),b=meanRoute(route,s+35);
  const x=b.x-a.x,z=b.z-a.z,h=Math.hypot(x,z)||1;
  const shore=smooth(s,71050,71870);
  const reach=S-s,coastFade=blend(reach/180)*(1-blend((reach-6100)/700));
  const off=(mix(18,245,shore)+7.4*Math.sin(reach*.0205)*coastFade)*smooth(s,63900,64900);
  const waterHeight=shoreHeight(s);
  // Stay gently climbing along the whole real Listvyanka shoreline.
  // Once beyond the village, preserve altitude over the higher hills
  // of the existing road rather than following the previous low floor.
  const required=q.y+90+2.6*Math.sin(s*.00077),rise=Math.max(0,required-waterHeight);
  const height=waterHeight+rise*blend(rise/8)*blend((65000-s)/1550);
  return {x:q.x-z*off/h,z:q.z+x*off/h,y:height,s}
 }
 const atJoin=along(S),prev=along(S+SPEED*.1),next=along(S-SPEED*.1);
 const v={x:(next.x-prev.x)*5,z:(next.z-prev.z)*5,y:(next.y-prev.y)*5};
 const acc={x:(next.x-2*atJoin.x+prev.x)*100,z:(next.z-2*atJoin.z+prev.z)*100,y:(next.y-2*atJoin.y+prev.y)*100};
 const endRoad=along(0),lastRoad=along(1),fx=(endRoad.x-lastRoad.x)*SPEED,fz=(endRoad.z-lastRoad.z)*SPEED;
 const len=Math.hypot(fx,fz)||SPEED;
 const endGrad=(endRoad.y-lastRoad.y)*SPEED;
 function relief(x,z){
  const raw=route.terrain(x,z),margin=route.mapMargin({x,z});
  const local=(35+18*Math.sin(x*.0009+z*.0005)+14*Math.cos(z*.0017-x*.0009))*(.8+.2*Math.cos(x*.004));
  return mix(raw,local,smooth(-margin,0,1850))
 }
 function point(t,eye){
  if(t<LAUNCH){
   // Lift from the bench toward open water; make a single continuous
   // left-hand bank into the return coast, never a circle or retrace.
   // A small forward glide carries the lens out through the smoke. The
   // offset and both of its derivatives are zero again before the join.
   const glide=.85*blend(t/2.3)*(1-blend((t-3.6)/8.6));
   return {x:hermite(t,LAUNCH,bench.x,launch.x,0,startVX,bench.fx*.94,startAX)+bench.fx*glide,
    z:hermite(t,LAUNCH,bench.z,launch.z,0,startVZ,bench.fz*.94,startAZ)+bench.fz*glide,
    y:takeoffHeight(t,eye),s:S}
  }
  if(t<join){
   const d=t-LAUNCH;
   // A restrained S-shaped drift over the open lake (under 8m from the
   // original route), with zero position/velocity/acceleration at joins.
   const sway=7.6*Math.sin((t-LAUNCH)*.265)*blend(d/7)*blend((LINK-d)/10);
   return {x:hermite(d,LINK,launch.x,atJoin.x,startVX,v.x,startAX,acc.x)-.24*sway,
    z:hermite(d,LINK,launch.z,atJoin.z,startVZ,v.z,startAZ,acc.z)+sway,
    y:takeoffHeight(t,eye),
    s:S}
  }
  const station=S-(t-join)*SPEED;
  if(station>=0)return along(station);
  // Beyond the surveyed route, keep a smooth outgoing course, not a closed
  // loop. Coarse continuous terrain comes from the same DEM while valid,
  // then gradually blends to a generic, explicitly uncharted backdrop.
  const sec=-station/SPEED,a=endRoad.x+fx*sec,b=endRoad.z+fz*sec,h=(relief(a,b)+92);
  return {x:a,z:b,y:mix(endRoad.y+endGrad*sec,h,blend(sec/55)),s:null}
 }
 function heading(t,eye){
  const a=point(Math.max(0,t-.11),eye),b=point(t+.11,eye);
  return Math.atan2(b.x-a.x,-(b.z-a.z))
 }
 function originalFrame(t,eye){
  t=Math.max(0,t);
  const p=point(t,eye),h=heading(t,eye),turn=aDelta(heading(Math.max(0,t-.3),eye),heading(t+.3,eye))/.6;
  // A small glance inland once over the open lake; tunnel-like sharp
  // turns are avoided and the visible bird remains on the travel bearing.
  const view=heading(t+Math.min(1,Math.max(0,t*.06)),eye);
  const yaw=bench.h+aDelta(bench.h,view)*blend(t/4.2);
  const vx=heading(t+.08,eye),near=point(Math.max(0,t-.11),eye),ahead=point(t+.11,eye);
  const bodyPitch=clamp(Math.atan2(ahead.y-near.y,Math.hypot(ahead.x-near.x,ahead.z-near.z)), -.26,.34);
  return {...p,yaw:yaw+.105*smooth(t,LAUNCH+9,join+5)*(1-smooth(64500-(p.s??0),0,1000)),
   pitch:.17-.326*blend(t/19)-.108*blend((t-38)/30)+.082*smooth(bodyPitch,.045,.30)+.009*Math.sin(t*.10),
   roll:clamp(-mix(1.25,3.2,1-blend((t-8)/5))*turn,-mix(.27,.44,1-blend((t-8)/5)),mix(.27,.44,1-blend((t-8)/5)))*blend(t/3.1),
   lens:blend(t/9),haze:smooth(t,0,9),heading:vx,bodyPitch}
 }
 // Isolated local cinematic experiment #4. Set false to recover the exact
 // original course frame, or revert this single block. It is not a saved UI setting.
 const lowGlidePreview=true;
 const openingAt=2.2,openingEnd=25;
 const envelope=(t,a,b,c,d)=>blend((t-a)/(b-a))*(1-blend((t-c)/(d-c)));
 function lowGlidePoint(t,eye){
  // Preserve the actual smoke-to-bird entry. Delay the vertical loft while
  // advancing gently along the existing waterward route. Both time mappings
  // are monotone and reunite with the original course with C2 continuity.
  const horizontalLead=1.15*envelope(t,openingAt,6.8,9,16);
  const verticalLag=2.8*envelope(t,openingAt,7.8,10.5,openingEnd);
  const p=point(t+horizontalLead,eye);
  return {...p,y:point(t-verticalLag,eye).y}
 }
 function lowGlideHeading(t,eye){
  const a=lowGlidePoint(Math.max(0,t-.11),eye),b=lowGlidePoint(t+.11,eye);
  return Math.atan2(b.x-a.x,-(b.z-a.z))
 }
 return {creditsAt:courseCreditsAt,frame(t,eye){
  const base=originalFrame(t,eye);
  if(!lowGlidePreview||t<=openingAt||t>=openingEnd)return base;
  const p=lowGlidePoint(t,eye),w=envelope(t,openingAt,5.1,14.4,openingEnd);
  const ahead=lowGlidePoint(t+.11,eye),behind=lowGlidePoint(Math.max(0,t-.11),eye);
  const bodyPitch=clamp(Math.atan2(ahead.y-behind.y,Math.hypot(ahead.x-behind.x,ahead.z-behind.z)),-.26,.34);
  const travel=lowGlideHeading(t+.08,eye);
  // Optical follow rather than a locked steering rig. The gull turns on its
  // current flight tangent, the lens follows a fraction of a second later.
  // This is a deterministic phase lag (no frame-rate dependent accumulator).
  const lag=.34,follow=lowGlideHeading(Math.max(0,t-lag),eye);
  const lagTurn=aDelta(lowGlideHeading(Math.max(0,t-lag-.3),eye),lowGlideHeading(Math.max(0,t-lag+.3),eye))/.6;
  const yaw=base.yaw+aDelta(base.yaw,follow)*w;
  const roll=mix(base.roll,clamp(-1.5*lagTurn,-.28,.28),w);
  // Keep the low view open to the horizon; the rising shot gradually looks
  // down on the lake and rejoins the existing long coastal film unchanged.
  const pitch=mix(base.pitch,mix(.09,-.145,blend((t-5.8)/10.5)),w);
  return {...base,...p,yaw,roll,pitch,
   bodyPitch:mix(base.bodyPitch,bodyPitch,w),heading:base.heading+aDelta(base.heading,travel)*w,
   lens:mix(base.lens,blend((t-1.2)/12),w)}
 }}
}
