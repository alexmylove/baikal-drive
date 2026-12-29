import {portBank,portGround} from './port-cliff.js';
import {ridge} from './geo/west-bank.js';
import {shore} from './geo/coast.js';
import {retainingProfile} from './landmarks-shore-level.js';
const mix=(a,b,t)=>a+(b-a)*t;
const ease=(x,a,b)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
const band=(x,a,b,w)=>ease(x,a-w,a)*(1-ease(x,b,b+w));

export function shoreWidth(s,original){
 if(s<=64400)return original;
 if(s>=72300)return s<72305?mix(shore[shore.length-1]*.1,portBank(s),ease(s,72300,72305)):portBank(s);
 const k=Math.min((s-64400)*.5,shore.length-1.0001),i=k|0;
 let surveyed=mix(shore[i],shore[i+1],k-i)*.1;
 // Leave room under the new east-side parking lane, walk and stone revetment.
 // OSM digitised the top of the old sea wall as the edge in several places.
 if(s>68207&&s<71194){
  const u=surveyed-10.1;
  surveyed+=.5*(Math.sqrt(u*u+.24)-u)*band(s,68255,71146,48)
 }
 const fade=ease(s,64400,64580);
 if(s<71750)return mix(original,surveyed,fade);
 const plaza=band(s,71968,72190,86);
 if(!plaza)return surveyed;
 // Raised land under the bazaar, wheel and quay.
 const sections=[[71850,23],[71965,28],[72025,36.5],[72060,36],[72119,42],[72188,47],[72300,43]];
 let j=1;while(j<sections.length-1&&sections[j][0]<s)j++;
 const [a,x]=sections[j-1],[b,y]=sections[j];
 return mix(surveyed,mix(x,y,(s-a)/(b-a)),plaza)
}

// Measured lateral widths above. Vertical relief between the road, the
// waterside streets and landing stages is interpolated from local control
// levels. Use the same height for the collision surface and the renderer.
const vampilovService=[[67487.11,54.96,5.96],[67495.27,46.52,6.0],
 [67502.15,42.27,6.25],[67511.68,37.39,6.86],[67522.74,31.36,8.05],
 [67537.07,21.86,12.80],[67546.62,16.72,15.10],[67549.99,13.97,15.32]];
export function shoreGround(p){
 const {d,s,bank,y}=p;
 // Altan sits below street level. Let the yard fall away from the
 // sidewalk. Depth and side slopes are local estimates, not DEM samples.
 if(s>70110&&s<70136&&d< -6&&d> -30)
  return y-.22-.945*band(s,70116,70130,6)*band(-d,12,24,6);
 if(s<64420||d<0&&s<71676)return null;
 let terminal;
 if(s>=72300){
  const grade=4.52+4.9*ease(-d,18,79)+3.6*ease(s,72035,72285)+4.65*ease(-d,101,208);
  const land=mix(mix(4.52,3.19,ease(d,0,6.1)),grade,ease(-d,0,10));
  terminal=portGround(s,d,bank,land);
  if(s>=72322)return terminal;
  if(d<0)return mix(land,terminal,ease(s,72300,72322))
 }
 const wheel=band(s,72058,72122,36);
 if(s>=71676&&d<0){
  if(s>71920){
   // Smooth climb following the 30 m DEM shelf, with no cliff at d=-94.
   const grade=4.52+4.9*ease(-d,18,79)+3.6*ease(s,72035,72285)+4.65*ease(-d,101,208);
   return mix(4.52,grade,ease(-d,0,10))-1.33*wheel*ease(d,-15,-7)
  }
  if(d< -94)return null;
  return mix(y-.22,4.52,ease(s,71676,71823))+ease(-d,52,94)*8-1.33*wheel*ease(d,-15,-7)
 }
 const asphalt=y-.19;
 const nikola=band(s,64550,64996,106);
 const service=band(s,65541,66092,59);
 const hotel=band(s,67044,67154,38);
 const viewpoint=band(s,67501,67534,13);
 const monument=band(s,66737,66886,10);
 let h=asphalt;
 if(nikola>0){
  const shoulder=Math.max(38,Math.min(128,bank-38));
  h=mix(h,mix(asphalt,3.635,ease(d,9,shoulder)),nikola)
 }
 if(service>0){
  const ramp=band(s,65679,65687,53);
  const reach=24+20*ramp;
  const yard=mix(asphalt,3.88,ease(d,7,reach));
  h=mix(h,yard,service)
 }
 if(hotel>0)h=mix(h,mix(asphalt,3.65,ease(d,5.1,24)),hotel);
 if(s>=71664){
  const extension=mix(4.52,3.19,mix(ease(d,0,6.1),1,wheel));
  h=mix(h,extension,ease(s,71664,71833))
 }
 if(d<0)return h;
 const finish=band(s,71570,71686,12);
 const flat=Math.max(6.7,13.5*finish,monument*39.4,hotel*54.5);
 // Beyond the ferry the road follows a ledge high above the lake.
 // Let the shoulder fall away after the beam, right down to the strand.
 const cliff=band(s,67600,68227,48);
 if(cliff>0){
  const u=ease(d,4.78,Math.max(9,bank-4.1));
  h=mix(h,mix(h,Math.max(.82,.148*(bank-d)),u),cliff)
 }
 const beach=2.9+1.23*Math.sin(.028*s)+1.4*Math.cos(.047*s);
 let width=Math.min(bank-flat,Math.max(4.3,Math.min(25,beach+Math.max(0,bank-8)*.45)));
 if(service>0)width=mix(width,Math.min(12.7,Math.max(3,bank-24)),service);
 if(s>71800)width=mix(width,2.88,ease(s,71800,71946));
 if(s>66630&&s<66935)width=Math.max(1.7,width);
 const gap=bank-d;
 const fraction=ease(d,bank-width,bank+1.52);
 let g=mix(h,-1.47,fraction);
 // Keep the Angarskaya terrace and the houses around Oktyabrskaya
 // above water. Expose a lower berm before the floating pontoons.
 if(service>0&&gap>0)g=mix(g,mix(.08,h,ease(gap,0,Math.max(4.3,width))),service);
 const firstPier=band(s,65543,65557,13);
 if(firstPier)g=mix(g,mix(h,1.94,ease(d,25,30.5))*(1-ease(d,31.4,34))-1.4*ease(d,32,36),firstPier);
 const secondPier=band(s,66030,66044,12);
 if(secondPier)g=mix(g,mix(h,1.98,ease(d,34,44))*(1-ease(d,bank-5,bank))-1.5*ease(d,bank,bank+2),secondPier);
 if(viewpoint>0){
  const drop=mix(y-.2,y-3.4,ease(d,17,28));
  g=mix(g,mix(drop,-1.6,ease(d,28,44)),viewpoint)
 }
 // OSM 258085447: the mapped service road lies on a dry lower terrace
 // beneath the Vampilov lookout, not beneath the lake. GLO-30 samples are
 // +4.6 to +7.4 m above water here; the old viewpoint drop erroneously
 // cuts a flooded pit across the carriageway. Raise only that corridor.
 if(s>67480&&s<67550.5&&d>10&&gap>6){
  const path=vampilovService;
  let i=1;while(i<path.length-1&&s>path[i][0])i++;
  const a=path[i-1],b=path[i],t=Math.max(0,Math.min(1,(s-a[0])/(b[0]-a[0]))),
   centre=mix(a[1],b[1],t),delta=Math.abs(d-centre)/Math.hypot(1,(b[1]-a[1])/(b[0]-a[0]));
  const k=(1-ease(delta,3.8,9.3))*ease(s,67480,67487.11)*(1-ease(s,67546.6,67550.5))*ease(gap,6,9);
  g=mix(g,mix(a[2],b[2],t),k)
 }
 if(gap< -1.52)g=mix(g,-2.36,ease(-gap,1.52,6))-
  Math.max(0,Math.min(98,-gap-6))*.139+ease(-gap,6,16)*(.19*Math.sin(s*.37)+.16*Math.sin(d*.5));
 // Cut the coarse terrain back beneath the separately meshed steps.
 if(s>71621&&s<71673&&d>8.81)
  g=mix(g,Math.min(g,-.31),band(s,71625,71669,4)*ease(d,8.81,10.16));
 // OSM 775026998 / 263775273: existing vehicle approach to Rogatka.
 // A 2026 press photo shows a dry paved apron directly beside the concrete
 // pier. Match the mapped last approach, not the future reconstruction.
 // A locally estimated gentle grade blends into the surrounding cliff;
 // the separately meshed pier takes over at the mapped shore boundary.
 if(s>67600&&s<67640&&d>37&&d<61.8){
  const centre=67621.61-.653*(d-43.56);
  const amount=(1-ease(Math.abs(s-centre),4.4,10.1))*ease(d,37,43.56)*(1-ease(d,58.75,61.8));
  const grade=mix(1.17,.805,ease(d,43.56,58.1));
  g=mix(g,Math.max(g,grade),amount)
 }
 const level=retainingProfile(s,d,bank,g,y);
 const bed=streamBed(s,d,bank,level);
 return s>=72300?mix(bed,terminal,ease(s,72300,72322)):bed
}

// Lateral GLO-30 measurements. Taper the coarse surface to street level
// rather than planting trees, roofs and the road on the same broad shelf.
const steps=[360,240,150,100,75,50,30,16];
export function bankRidge(s,d,y,h,noise){
 if(d<6||d>415)return h;
 const f=Math.max(0,Math.min((s-64400)/8,ridge.length/8-1.00001)),i=f|0;
 const stage=band(s,64600,71528,136)*(1-ease(d,265,415));
 const ledge=band(s,67573,67695,24);
 const cut=Math.max(ledge,band(s,67923,68305,44),band(s,66103,66716,61));
 const village=Math.max(band(s,65416,65986,64),band(s,66969,67512,29),band(s,67712,67894,23),band(s,68374,71564,41));
 const clearance=mix(8.7,30.54,village)-cut*2.1;
 if(d<=clearance||stage===0)return h;
 let j=0;while(j<6&&d<steps[j+1])j++;
 const sample=k=>mix(ridge[i*8+k],ridge[i*8+k+8],f-i)*.1;
 const rel=mix(sample(j+1),sample(j),Math.max(0,Math.min(1,(d-steps[j+1])/(steps[j]-steps[j+1]))));
 const climb=Math.min(.91*(d-clearance),Math.max(.01,rel-2.84));
 const ramp=ease(d,clearance,clearance+mix(12,40,village));
 let grade=climb*ramp+noise*(.371+.98*ease(d,38,132))*ramp;
 if(ledge)grade=mix(grade,Math.max(grade,4.74*ease(d,6.83,11.38)),ledge);
 return mix(h,y-.214+grade,stage)
}
export const streams=[[67833,2.77],[69303,3.54],[70207,2.78],[71096,2.88],[71786,3.04]];
export function streamBed(s,d,bank,level){
 if(s<67822||d<=5.2)return level;
 for(const [a,w] of streams){
  const gap=Math.abs(s-a);
  if(gap>w+.5)continue;
  const depth=mix(.18,-.286,ease(d,7.9,Math.max(10,bank-.34)));
  return mix(level,Math.min(level,depth),ease(d,5.2,8.35)*(1-ease(gap,w*.45,w+.5)))
 }
 return level
}
