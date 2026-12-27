import {tracks,reservoir} from './landmarks-ring-paths.js';
// OSM node 11125190705, «Город трудовой доблести», Baikalskaya.
// The central platform is level. Its height is 2.5 m above the local ground.
// Blend to the graded walking ring without adding height a second time.
export const steleX=-14192.56,steleZ=-11482.21,steleY=11.66;
export const moundRadius=17.88;
export function ringLevel(x,z,bare){
  const rr=(x-steleX)**2+(z-steleZ)**2;
  if(rr>=moundRadius*moundRadius)return bare;
  const t=Math.max(0,(Math.sqrt(rr)-3.72)/(moundRadius-3.72));
  return Math.max(bare,steleY+(bare-steleY)*t*t*(3-2*t));
}

// The street and collision profiles are independent of this visual cut.
// Only the terrain mesh is lowered. Three mapped water rings are separated
// by two embankments and connected by short channels under the bridges.
const bridgePool=[[-13839.614,-11525.227],[-13812.211,-11525.559],
  [-13812.114,-11477.71],[-13839.196,-11476.346]];
const basins=[tracks[264623908],tracks[-1922030],bridgePool,...reservoir];
const cached=basins.map(path=>{
  const xs=path.map(p=>p[0]),zs=path.map(p=>p[1]);
  return {path,minX:Math.min(...xs)-5.3,maxX:Math.max(...xs)+5.3,
    minZ:Math.min(...zs)-5.3,maxZ:Math.max(...zs)+5.3};
});
export function reservoirBed(x,z,h){
  if(x> -12694||x< -17130||z> -8790||z< -11657)return h;
  for(const area of cached){
    if(x<area.minX||x>area.maxX||z<area.minZ||z>area.maxZ)continue;
    const ring=area.path;
    let hit=false,dist2=45;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const ax=ring[j][0],az=ring[j][1],bx=ring[i][0],bz=ring[i][1];
      const dx=bx-ax,dz=bz-az;
      if((az>z)!==(bz>z)&&x<ax+(z-az)*dx/dz)hit=!hit;
      if(x<Math.min(ax,bx)-6||x>Math.max(ax,bx)+6||z<Math.min(az,bz)-6||z>Math.max(az,bz)+6)continue;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
      dist2=Math.min(dist2,(ax+t*dx-x)**2+(az+t*dz-z)**2);
    }
    const distance=Math.sqrt(dist2);
    if(hit)return Math.min(h,-.68-Math.min(1,distance*.25));
    if(distance<5.12&&h>-.68){
      const f=distance/5.12;
      h=-.68+(h+.68)*f*f*(3-2*f);
    }
  }
  return h;
}
