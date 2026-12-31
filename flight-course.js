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
 // Continuous curvature at tight street turns without cutting across the
 // whole bay. Samples remain in metres in the original coordinate frame.
 const n=7,weights=[1,4,7,10,7,4,1],p={x:0,z:0,y:0};
 for(let i=0;i<n;i++){
  const q=r.at(s+34*(i-3));for(const k of ['x','z','y'])p[k]+=q[k]*weights[i]/34
 }
 return p
}
export function createFlightCourse(route){
 const join=LAUNCH+LINK;
 const launch={x:bench.x-72,z:bench.z+92,y:52};
 function along(s){
  const q=meanRoute(route,s),a=meanRoute(route,s-35),b=meanRoute(route,s+35);
  const x=b.x-a.x,z=b.z-a.z,h=Math.hypot(x,z)||1;
  const shore=smooth(s,71050,71870),off=mix(18,245,shore)*smooth(s,63900,64900);
  const height=q.y+88+3.4*Math.sin(s*.00077);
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
   return {x:hermite(t,LAUNCH,bench.x,launch.x,0,startVX,bench.fx*.94,startAX),
    z:hermite(t,LAUNCH,bench.z,launch.z,0,startVZ,bench.fz*.94,startAZ),
    y:hermite(t,LAUNCH,eye,launch.y,0,2.4,.39,-.07),s:S}
  }
  if(t<join){
   const d=t-LAUNCH;
   return {x:hermite(d,LINK,launch.x,atJoin.x,startVX,v.x,startAX,acc.x),
    z:hermite(d,LINK,launch.z,atJoin.z,startVZ,v.z,startAZ,acc.z),
    y:hermite(d,LINK,launch.y,atJoin.y,2.4,v.y,-.07,acc.y),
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
 return {creditsAt:courseCreditsAt,frame(t,eye){
  t=Math.max(0,t);
  const p=point(t,eye),h=heading(t,eye),turn=aDelta(heading(Math.max(0,t-.3),eye),heading(t+.3,eye))/.6;
  // A small glance inland once over the open lake; tunnel-like sharp
  // turns are avoided and the visible bird remains on the travel bearing.
  const view=heading(t+Math.min(1,Math.max(0,t*.06)),eye);
  const yaw=bench.h+aDelta(bench.h,view)*blend(t/5.5);
  const vx=heading(t+.08,eye),near=point(Math.max(0,t-.11),eye),ahead=point(t+.11,eye);
  const bodyPitch=clamp(Math.atan2(ahead.y-near.y,Math.hypot(ahead.x-near.x,ahead.z-near.z)), -.26,.34);
  return {...p,yaw:yaw+.105*smooth(t,LAUNCH+9,join+5)*(1-smooth(64500-(p.s??0),0,1000)),
   pitch:.17-.465*blend(t/17)+.012*Math.sin(t*.10),
   roll:clamp(-1.25*turn,-.27,.27)*blend(t/5.8),
   lens:blend(t/9),haze:smooth(t,0,9),heading:vx,bodyPitch}
 }}
}
