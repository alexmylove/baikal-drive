// The last survey samples end at the car park. Measured from their
// tangent, not from the car. OSM 1259118503 / 879815087 / 59933172.
export const PORT=71696, WHEEL_BAY=72043, END_SPUR=72050.1;
export const portAxis=[[PORT,0],[71744.1,.1],[71812,-2.16],[71827.3,-2.7],[71857.4,-3.7],[71997.5,-6.7],[72025.4,-4.3],[END_SPUR,-4.9]];
export const villageRoad=[[71997.5,-6.7],[72001.0,-10.12],[72004.5,-13.5],[72006.2,-50.6],[72008.7,-56],[72012.5,-58.8],[72066.3,-72.9],[72077.4,-75.9],[72106.1,-78.1],[72236.1,-74],[72278.3,-80.1],
 [72342.36,-89.23],[72360.44,-94.63],[72382.02,-104.59],[72403.03,-119.71],
 [72422.13,-136.86],[72444.79,-161.23],[72465.19,-185.65],[72485.45,-210.3],
 [72505.02,-238.61],[72509.88,-253.47],[72508.04,-265.24]];
// Local free-drive endpoint by OSM 326525344. The mapped way continues.
export function villagePoint(r,i,t){
 const [a,d]=villageRoad[i],[c,e]=villageRoad[i+1];
 const q=r.at(a+(c-a)*t,d+(e-d)*t);q.h+=Math.atan2(e-d,c-a);return q
}
export function uphill(r,p){
 if(p.s<71990||p.d>-12&&(p.s<71997.5||p.s>72005.4||p.d> -7.12))return null;
 let best=45*45,out=null;
 for(let i=0;i<villageRoad.length-1;i++){
  const [a,b]=villageRoad[i],[c,d]=villageRoad[i+1],x=c-a,y=d-b;
  const t=Math.max(0,Math.min(1,((p.s-a)*x+(p.d-b)*y)/(x*x+y*y)));
  const d2=(p.s-a-t*x)**2+(p.d-b-t*y)**2;
  if(d2<best){best=d2;out=[i,t]}
 }
 return out
}
const ramp=x=>{x=Math.max(0,Math.min(x,1));return x*x*(3-2*x)};
export function centre(s){
 if(s<=PORT)return 0;
 if(s>=END_SPUR)return -4.9;
 let j=1;while(s>portAxis[j][0])j++;
 const [a,d]=portAxis[j-1],[b,e]=portAxis[j];
 return d+(e-d)*(s-a)/(b-a)
}
// Service spur to Око Байкала is not the former two-lane main street.
// Taper AFTER the shared junction; the left turn retains a full open mouth.
export const halfWidth=s=>3.55+1.28*ramp((s-PORT)/99)-2.08*ramp((s-72003)/26);
export const portLevel=(s,y)=>y+(4.555-y)*ramp((s-PORT)/99)-1.33*ramp((s-72022)/36);

// Keep R10 save indices immutable. From the bend by the Ferris wheel the
// tangent coordinate s is no longer distance. The last leg even doubles
// back. Project onto the polyline in this local orthonormal (s,d) frame.
export const PIER=71654.5, TURN=villageRoad[0][0];
const chain=[TURN];
for(let i=1;i<villageRoad.length;i++){
 const [a,b]=villageRoad[i-1],[x,y]=villageRoad[i];
 chain.push(chain[i-1]+Math.hypot(x-a,y-b))
}
// The asphalt way ends by the wheel. The dirt transition on the
// one-lane branch is approximate, after the right bend. Navigation
// and the rendered contact strip use the same distance.
export const HOTEL=chain.at(-1)-6, GRAVEL=chain[5];
// Project OSM 59933172 on the SAME saved chain. This station is the
// actual right-hand bend at 22600.76/34076.74, not an arbitrary distance.
export const RIGHT_BEND=chain[4];
export function along(hill){return chain[hill[0]]+(chain[hill[0]+1]-chain[hill[0]])*hill[1]}
export function hillAt(m){
 let i=0;
 while(i<chain.length-2&&m>chain[i+1])i++;
 return [i,Math.max(0,Math.min(1,(m-chain[i])/(chain[i+1]-chain[i])))]
}
export function progress(p){
 if(p.s<TURN)return p.s;
 const hill=uphill(null,p);
 if(hill)return along(hill);
 if(p.d<-6.7&&p.s<TURN+8){
  const dx=p.s-TURN,dz=p.d+6.7;
  return TURN+Math.min(chain[1]-TURN,Math.max(0,(dx*5.1-dz*2.9)/(chain[1]-TURN)))
 }
 return Math.min(p.s,TURN)
}
export function approach(r,m){
 if(m<TURN)return r.at(m,centre(m)+halfWidth(m)*.47*(1-ramp((m-TURN+24)/21)));
 return villagePoint(r,...hillAt(m))
}
export function inBay(p){
 // Allow a manual stop on the flat apron, inside the perimeter.
 // past() returns the axis point, so recover the car's actual location.
 if(p.s>72474&&p.s<72518&&p.d< -218&&p.d> -273){
  const x=p.x+p.rx*p.d-23000,z=p.z+p.rz*p.d-34300;
  // Expanded gravel shelf, kept away from the mapped hotel footprint
  // (east face x≈23065), the edge railing and the stair corridor.
  if(x>=41.5&&x<79.3&&z>26.7&&z<40.25&&x+.64*(z-30)<78.7||
     x>67&&x<81.1&&z>12&&z<=26.7)return true
 }
 if(p.s<72498||p.d> -248)return false;
 const [i,t]=hillAt(HOTEL),[s,d]=villageRoad[i],[u,v]=villageRoad[i+1],l=chain[i+1]-chain[i];
 const x=p.s-s-t*(u-s),y=p.d-d-t*(v-d);
 return Math.abs(x*(u-s)+y*(v-d))<=l*3.8&&Math.abs(x*(v-d)-y*(u-s))<=l*1.81
}
