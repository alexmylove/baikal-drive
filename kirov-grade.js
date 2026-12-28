import {smooth,mix} from './route.js';

// Includes the runout of the side street. Use the same estimate in
// near/far terrain, road vertices, building feet and collision queries.
export const plazaBlock=(x,z)=>x> -18530&&x< -17884&&z> -15691&&z< -15103;
export function plazaGround(r,p,z,h){
 const {d,s}=p;
 if(d>=-19||d<=-334||s<=710||s>=1420||z<=-15691||z>=-15103)return h;
 const area=smooth(z,-15691,-15539)*(1-smooth(z,-15255,-15103))*
   (1-smooth(-d,183,334))*smooth(s,710,835)*(1-smooth(s,1280,1420));
 // The coarse DEM has a false 5 m depression east of the fence.
 // Tie the junction to Lenina with an assumed 1.5 per mille drainage
 // grade. A .132 m paving layer finishes .015 m above the road datum.
 const u=smooth(-d,19,33),drain=Math.max(0,-d-25)*.0015;
 const cross=(1-smooth(Math.abs(z+15477),41,152))*smooth(-d,28,92);
 const target=mix(p.y,r.raw(944,2),cross)-.117-drain;
 return mix(h,target,u*area)
}
