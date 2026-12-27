// Local browser time. A seasonal light curve for this driving game,
// not a solar almanac. Game time stops while a menu is open.
export const localMinute=()=>{const t=new Date();return 60*t.getHours()+t.getMinutes()+t.getSeconds()/60};
const cycle=t=>((t%1440)+1440)%1440;
export function clockText(t){
 const m=Math.floor(cycle(t)),pad=x=>String(x).padStart(2,'0');
 return pad(Math.floor(m/60))+':'+pad(m%60)
}
export function timeOfDay(t,winter=false){
 const h=cycle(t)/60,up=winter?9.1:4.85,down=winter?17.15:21.3;
 const angle=Math.PI*(h-up)/(down-up);
 // The return arc spans the actual length of this season's night.
 // Match the daylight slope at both horizons, and wrap continuously at 00:00.
 const length=down-up,dark=24-length;
 const solarAltitude=winter?.45:.952;
 const sinceDusk=(h-down+24)%24;
 const elevation=h>=up&&h<=down?Math.sin(angle)*solarAltitude:
  -Math.sin(Math.PI*sinceDusk/dark)*solarAltitude*dark/length;
 const smooth=(x,a,b)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
 const day=smooth(elevation,-.127,.162),night=1-smooth(elevation,-.144,.012);
 const sunset=(1-smooth(elevation,.045,winter?.282:.379))*(1-night);
 // Azimuth advances throughout the night as well, continuous across midnight.
 const east=winter?.592:-.45,west=Math.PI-east,nightArc=2*Math.PI+east-west;
 const az=h<up?east+(h-up)*nightArc/(24-down+up):h>down?
   west+(h-down)*nightArc/(24-down+up):east+(west-east)*angle/Math.PI;
 return {hour:h,up,down,day,night,sunset,elevation,az,period:night>.63?'Ночь':sunset>.43?h<12?'Рассвет':'Закат':h<12?'Утро':h<17?'День':'Вечер'}
}
export const speeds=[1,5,15,30,60];
const duration=4.8;
const curve=t=>{const x=Math.max(0,Math.min(1,t/duration));return x*x*(3-2*x)};
export class TripClock{
 constructor(){this.reset()}
 reset(minute=localMinute(),speed=1,fade){
  this.minute=cycle(Number.isFinite(minute)?minute:localMinute());
  this.speed=speeds.includes(+speed)?+speed:1;this.remaining=0;this.delta=0;
  if(fade&&Number.isFinite(fade.delta)&&Math.abs(fade.delta)<=720&&Number.isFinite(fade.remaining)&&fade.remaining>0&&fade.remaining<=duration){
   this.remaining=fade.remaining;this.delta=fade.delta
  }
 }
 get target(){
  return cycle(this.minute+this.delta*curve(this.remaining)+1e-8)
 }
 get fade(){
  return this.remaining>0?{delta:this.delta,remaining:this.remaining}:undefined
 }
 seek(minute){
  if(!Number.isFinite(minute))return;
  this.delta=cycle(minute-this.minute+720)-720;this.remaining=duration
 }
 step(dt){
  if(dt<=0)return;
  let jump=0;
  if(this.remaining>0){
   jump=this.delta*(curve(this.remaining)-curve(this.remaining-dt));this.remaining=Math.max(0,this.remaining-dt)
  }
  this.minute=cycle(this.minute+jump+dt*this.speed/60)
 }
}
