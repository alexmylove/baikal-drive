// The last survey samples end at the car park. Measured from their
// tangent, not from the car. OSM 1259118503 / 879815087 / 59933172.
export const PORT=71696, WHEEL_BAY=72043, END_SPUR=72050.1;
export const portAxis=[[PORT,0],[71744.1,.1],[71812,-2.16],[71827.3,-2.7],[71857.4,-3.7],[71997.5,-6.7],[72025.4,-4.3],[END_SPUR,-4.9]];
export const villageRoad=[[71997.5,-6.7],[72002.6,-9.6],[72004.5,-13.5],[72006.2,-50.6],[72008.7,-56],[72012.5,-58.8],[72066.3,-72.9],[72077.4,-75.9],[72106.1,-78.1],[72236.1,-74],[72278.3,-80.1],
 [72342.36,-89.23],[72360.44,-94.63],[72382.02,-104.59],[72403.03,-119.71],
 [72422.13,-136.86],[72444.79,-161.23],[72465.19,-185.65],[72485.45,-210.3],
 [72505.02,-238.61],[72509.88,-253.47],[72508.04,-265.24]];
// Local free-drive endpoint by OSM 326525344. The mapped way continues.
export function villagePoint(r,i,t){
 const [a,d]=villageRoad[i],[c,e]=villageRoad[i+1];
 const q=r.at(a+(c-a)*t,d+(e-d)*t);q.h+=Math.atan2(e-d,c-a);return q
}
export function uphill(r,p){
 if(p.s<71990||p.d>-12)return null;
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
export const halfWidth=s=>3.55+1.28*ramp((s-PORT)/99);
export const portLevel=(s,y)=>y+(4.555-y)*ramp((s-PORT)/99)-1.33*ramp((s-72022)/36);
