import {width,limit} from './route.js';
// Nominal *game* amount; no actual charge, repeat adjudication or official
// document. Measured speed is the same integer shown on the ticket.
export const GRACE=20;
export function nominalFine(kph,posted){
 if(!Number.isFinite(kph)||!Number.isFinite(posted)||kph<0||posted<=0)return 0;
 const excess=kph-posted;
 if(excess<=GRACE)return 0;
 if(excess<=40)return 750;
 if(excess<=60)return 1500;
 if(excess<=80)return 3000;
 return 7500
}
let fineSeq=0;
const fallbackPrefix=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
export function createFineId(){
 try{const id=globalThis.crypto?.randomUUID?.();if(id)return 'speed:'+id}catch{}
 return 'speed:'+fallbackPrefix+'-'+(++fineSeq).toString(36)
}
export class Gate {
 constructor(sites){this.zones=sites.flatMap(site=>site.dirs.map(dir=>({site,dir,s:site.s-dir*15,locked:false}))).sort((a,b)=>a.s-b.s);this.clear()}
 clear(){this.s=NaN;this.d=NaN;this.time=NaN;this.x=NaN;this.z=NaN}
 sample(sim,eligible=true){
  if(!eligible||!sim?.p||sim.arrived||sim.flooded||sim.car.overturned){this.clear();return null}
  const p=sim.p,c=sim.car,s=p.s,d=p.d,t=sim.time,v=Math.abs(c.speed),ds=s-this.s,dt=t-this.time,from=this.s,fd=this.d,dx=c.x-this.x,dz=c.z-this.z;
  this.s=s;this.d=d;this.time=t;this.x=c.x;this.z=c.z;
  if(!Number.isFinite(s+d+t+from+v+dx+dz)||dt<=0||dt>.35||Math.abs(ds)>Math.max(v*dt+2.2,3)||Math.hypot(dx,dz)>v*dt+2.5)return null;
  let hit=null;for(const z of this.zones){
   if(z.locked){if(Math.abs(s-z.s)>95)z.locked=false;continue}
   if(Math.sign(ds)!==z.dir||(from-z.s)*z.dir>=0||(s-z.s)*z.dir<0)continue;
   const w=width(z.s),a=z.dir>0?w.c:(w.tract?w.center-w.back/2:w.l),b=z.dir>0?w.r:(w.tract?w.center+w.back/2:w.c-w.split);
   const at=fd+(d-fd)*(z.s-from)/ds; if(at<a-.12||at>b+.12)continue;
   const axis=sim.route.at(z.s);
   if((dx*axis.fx+dz*axis.fz)*z.dir<Math.max(.001,Math.hypot(dx,dz)*.70))continue;
   z.locked=true; const kph=Math.round(v*3.6),posted=limit(z.s),amount=nominalFine(kph,posted);
   if(amount&&!hit)hit={site:z.site,dir:z.dir,at:z.s,kph,posted,excess:kph-posted,amount,eventId:createFineId(),minute:sim.clock.minute};
  }
  return hit
 }
}
