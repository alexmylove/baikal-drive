// Partizanskaya. Plan from OpenStreetMap contributors (ODbL 1.0).
// Local lake.json ways 302910882–4. The number of steps, widths, vertical
// profile and railing design are estimates, not dimensions from a survey.
import {ShapeUtils,Vector2} from 'three';
import {axis,at,normal,Batch,boardTexture,roadSign} from './mesh.js';
import {rng} from './route.js';
import {landTone} from './land-tone.js';
import {uphill,villageRoad} from './port-road.js';
import {birch as drawTree,bush} from './verge.js';
import {insideBuilding} from './geo/occupied.js';
import {portSetback} from './port-cliff.js';
import {shoreRest,bench,pit} from './shore-rest.js';
import {lakeInformation} from './lake-information.js';
import {villagePoint,hillAt} from './port-road.js';
import {portPlots} from './geo/port-plots.js';

const start=[23089.73,34316.87],bottom=[23095.11,34357.39];
const run=Math.hypot(bottom[0]-start[0],bottom[1]-start[1]);
const direction=Math.atan2(bottom[0]-start[0],start[1]-bottom[1]);
// The last 14 m are shingle, not extra concrete stairs. Stop on the
// dry side of the surveyed bank in both seasons.
const waterLine=axis(start[0],0,start[1],direction);
export const stairLength=run;
export function stairPosition(p){
 const x=p.x-start[0],z=p.z-start[1];
 return {along:x*waterLine.fx+z*waterLine.fz,side:x*waterLine.rx+z*waterLine.rz}
}
export function stairPoint(r,m){
 const [x,,z]=at(waterLine,0,0,m),p=r.past(x,z,72525);
 return {x,z,s:p.s,h:r.surface(x,z,undefined,p.s).height}
}
export function nearCastle(door,p){
 return !!door&&door.s>72490&&door.s<72518&&door.d< -232&&door.d> -274&&
  p.s>72482&&p.s<72572&&p.d< -220&&p.d> -298
}
export function onCastleStairs(p){
 if(p.s<72505||p.s>72545)return false;
 const {along,side}=stairPosition(p);
 return along>=0&&along<=run&&Math.abs(side)<.84
}
const links=[[[23087.2,34306.01],start],[[23060.69,34337.76],[23078.91,34341.66],bottom]];
// The road continues beyond the goal. These follow OSM 59933172 and
// 590763256. The saved village road, goal and navigation indices stay put.
links.push([[23082.97,34322.87],[23087.2,34306.01],[23095.47,34288.34],[23100.39,34277.8]],
 [[23103.86,34324.74],[23104.99,34316.27],[23104.2,34306.1],[23102.15,34298.58],[23098.42,34292.43],[23095.47,34288.34]]);
const coastal=[bottom,[23101.25,34365.65],[23129.6,34367.22],[23143.92,34358.76],
  [23151.7,34360.93],[23160.45,34358.17],[23172.03,34351.89],[23181.47,34352.08],[23186.59,34351.49]];
const beachSpans=coastal.slice(1).map(([x,z],i)=>{
 const [a,c]=coastal[i],u=x-a,v=z-c;
 return {a,c,u,v,scale:1/(u*u+v*v)}
});
const margins=links.flatMap(path=>path.slice(1).map(([x,z],i)=>{
 const [a,c]=path[i],u=x-a,v=z-c;
 return {a,c,u,v,scale:1/(u*u+v*v)}
}));
const newPlots=new Set([302910881,326525339,326525340,326525342,589280854]);
const parcels=portPlots.filter(p=>newPlots.has(p[0])).map(p=>{
 const x=[],z=[];
 for(let i=0;i<p[3].length;i+=2){x.push(p[3][i]);z.push(p[3][i+1])}
 return [Math.min(...x)-1.5,Math.min(...z)-1.5,Math.max(...x)+1.5,Math.max(...z)+1.5]
});

// Keep the existing random sequence by drawing suppressed crowns to the
// empty batch in the caller, including removal of each matching trunk.
export function portClearing(p){
 // A transverse offset can overestimate dry setback on the diagonal terminal
 // shore. Keep the low shingle strip (<1.8 m to the OSM bank) treeless.
 // Measured offending seed x23188.20 z34364.75: dry perpendicular 1.29 m,
 // continuous ground 0.17 m / rendered ground 0.04 m above the water plane.
 if(p.s>=72322&&portSetback(p.s,p.d,p.bank)<1.8)return true;
 // Only keep the explicitly reconstructed beach path passable. The
 // caller consumes the same seed for excluded trees; adjacent lots retain theirs.
 if(p.x>=23091&&p.x<=23191&&p.z>=34345&&p.z<=34372){
  for(const e of beachSpans){
   const u=p.x-e.a,v=p.z-e.c,t=Math.max(0,Math.min(1,(u*e.u+v*e.v)*e.scale));
   if((u-t*e.u)**2+(v-t*e.v)**2<10.24)return true
  }
 }
 if(p.x<23052||p.x>23136||p.z<34208||p.z>34374)return false;
 const a=p.x-start[0],d=p.z-start[1];
 if(d> -3&&d<57.8&&Math.abs(a-.13277*d)<4.4)return true;
 for(const [x,z,u,v] of parcels)if(p.x>=x&&p.x<=u&&p.z>=z&&p.z<=v)return true;
 for(const e of margins){
  const u=p.x-e.a,v=p.z-e.c,t=Math.max(0,Math.min(1,(u*e.u+v*e.v)*e.scale));
  if((u-t*e.u)**2+(v-t*e.v)**2<16)return true
 }
 return false
}

// Mapped natural=wood relation 2793390 (OpenStreetMap/ODbL).
// Synthetic crown positions within the clipped forest, not measured individual trees.
// Source imagery: 2026 Sentinel-2 canopy; photo of the wooded cape July 2024.
// Bounded card-based trees, shared sector material, no additional draws.
const woodland=[[22950.77,34319.95,16.5,4],[22873.98,34304.25,17.7,3],[22864.42,34297.63,23.4,4],[22888.31,34306.92,23.3,4],[22944.85,34315.72,23.1,3],[22910.8,34312.13,20.4,3],[22926.8,34314.21,17.6,4],[22952.35,34315.46,15.4,5],[22855.98,34288.09,21.4,4],[22840.27,34274.04,20.9,4],[22969.36,34314.32,16.8,4],[22872.8,34297.21,25.1,4],[22936.43,34312.53,20.9,4],[22854.45,34283.3,18.3,3],[22896.25,34304.89,20.0,4],[22863.43,34289.53,20.9,3],[22959.35,34311.86,20.7,3],[22880.96,34298.24,23.5,4],[22917.96,34307.78,21.5,4],[22838.11,34265.73,26.0,4],[22911.66,34305.98,16.9,4],[22905.99,34304.41,26.0,4],[22831.48,34258.14,25.9,4],[22709.91,34121.36,17.6,4],[22679.57,34089.99,15.8,4],[22889.65,34299.04,20.3,4],[22952.93,34307.86,23.6,4],[22849.49,34272.06,19.3,4],[22929.11,34306.15,16.8,5],[22974.33,34307.71,21.2,4],[22854.05,34275.5,19.9,3],[22696.8,34104.33,18.8,3],[22809.29,34234.85,16.4,4],[22689.42,34096.38,20.9,4],[22959.88,34306.79,20.8,4],[22705.72,34112.52,25.4,4],[22719.38,34129.42,18.3,4],[22872.95,34288.53,21.0,3],[22969.45,34306.5,20.5,4],[22825.86,34248.51,20.5,5],[22864.26,34282.34,16.5,5],[22893.91,34297.47,17.8,4],[22936.89,34304.86,19.7,3],[22802.17,34227.08,19.0,4],[22881.75,34291.93,24.3,5],[22817.88,34240.65,16.0,4],[22839.32,34259.59,22.4,4],[22991.83,34305.34,22.8,5],[22941.83,34304.46,19.5,5],[22664.94,34075.2,18.8,4],[22983.13,34304.64,20.5,5],[22760.6,34177.65,18.6,5],[22737.21,34148.03,21.5,5],[22998.64,34303.88,24.0,3],[22694.5,34096.95,20.3,4],[22774.12,34193.75,25.7,4],[22848.63,34265.03,20.9,4],[22824.78,34243.77,20.2,5],[22730.06,34137.44,26.8,5],[22832.37,34250.19,23.2,5],[22679.29,34082.28,16.6,4],[22718.45,34122.13,21.1,3],[22903.17,34295.9,17.5,4],[22744.99,34154.74,20.2,4],[22790.33,34211.14,17.2,4],[22889.04,34291.05,23.6,4],[22705.5,34104.88,21.4,4],[22766.55,34180.06,19.2,3],[22670.79,34074.12,26.3,4],[22689.89,34088.54,18.8,5],[22727.36,34130.52,25.9,4],[22713.74,34113.25,22.3,4],[22757.97,34168.74,19.7,4],[22753.81,34163.41,16.3,5],[22872.01,34280.76,21.7,4],[22817.19,34233.06,17.8,3],[22847.19,34259.66,25.4,4],[23009.59,34299.94,24.3,3],[22913.29,34296.16,26.3,5],[22930.02,34298.4,26.5,5],[22798.78,34216.47,24.5,4],[22807.44,34224.08,17.0,4],[22784.85,34201.44,19.7,5],[22864.91,34274.9,22.5,3],[22920.38,34296.72,23.2,4],[22978.16,34299.68,23.1,4],[22663.96,34067.22,23.5,5],[22950.09,34298.69,23.5,4],[22703.48,34099.76,21.8,3],[23017.55,34298.8,21.8,4],[22879.74,34283.72,19.6,4],[22993.03,34298.7,21.3,4],[22966.56,34298.39,22.9,3],[22944.42,34297.42,24.5,4],[22960.12,34297.94,20.8,4],[22697.7,34092.02,24.5,4],[22737.06,34137.55,20.7,4],[22896.85,34289.45,21.3,3],[22742.91,34144.63,16.7,4],[22725.86,34123.12,20.3,4],[22833.0,34243.28,16.8,4],[22856.28,34263.86,16.0,4],[22687.99,34081.81,16.6,3],[22935.48,34295.94,16.7,4],[22813.98,34225.62,26.1,4],[22998.15,34296.59,16.7,3],[23024.96,34296.03,26.7,4],[22983.63,34296.51,19.4,4],[22757.95,34161.39,23.7,5],[22823.4,34233.05,23.1,4],[22680.48,34074.93,26.8,4],[22713.29,34105.09,20.2,3],[22870.4,34274.3,21.7,4],[22655.55,34057.25,20.1,4],[22719.89,34112.84,25.9,4],[22776.64,34184.29,23.3,4],[22902.21,34288.94,24.0,4],[22842.18,34248.93,22.7,3],[22910.52,34290.81,21.8,5],[22798.2,34209.29,17.4,3],[22846.52,34252.13,18.6,4],[22920.71,34291.62,20.9,4],[22808.82,34218.21,23.1,4],[22886.45,34281.7,25.8,4],[22752.87,34151.91,17.5,4],[22766.86,34169.26,18.4,3],[22864.75,34266.96,17.6,4],[22856.32,34258.99,23.4,4],[22785.56,34191.97,24.0,4],[22639.72,34043.13,26.6,4],[22710.68,34098.62,23.3,3],[22928.33,34291.19,24.4,4],[22938.09,34291.92,17.8,4],[22793.63,34201.17,23.7,5],[22673.18,34065.89,26.3,3],[22719.03,34106.93,19.8,4],[22943.29,34291.95,19.1,4],[22775.15,34177.34,20.3,4],[22648.48,34048.28,20.9,5],[22735.97,34127.82,16.3,4],[22949.8,34292.0,19.4,4],[22838.72,34241.76,17.8,4],[22745.9,34140.07,17.7,3],[22705.64,34092.1,21.0,4],[22625.53,34032.55,16.6,4],[22781.89,34184.51,26.3,4],[22695.17,34080.62,21.0,4],[22974.48,34291.7,16.8,4],[22664.98,34058.6,19.1,3],[22750.94,34144.73,23.5,3],[23007.29,34290.52,26.8,4],[22998.23,34290.64,26.2,5],[22657.19,34051.94,21.9,3],[22791.66,34194.86,16.6,3],[22993.93,34290.48,21.1,3],[22760.64,34155.67,25.5,3],[22678.06,34066.32,19.7,4],[22895.7,34281.69,20.4,4],[22631.07,34033.52,25.1,4],[22968.07,34290.38,18.3,3],[22824.17,34225.83,20.1,4],[22688.68,34073.35,23.7,4],[23018.13,34289.56,16.6,4],[22833.19,34233.03,26.1,5],[22904.64,34282.91,22.0,4],[23032.2,34287.92,18.7,4],[22872.68,34267.39,22.5,3],[22797.86,34200.2,23.1,4],[23024.4,34288.4,18.0,4],[22806.12,34208.11,25.1,3],[22749.9,34139.43,21.4,5],[22728.65,34112.64,20.8,4],[22645.96,34041.83,24.3,5],[22958.68,34288.61,16.8,4],[22881.53,34272.78,21.4,4],[22982.94,34288.44,25.5,4],[22710.6,34091.44,19.0,4],[22670.91,34058.64,17.8,4],[22886.6,34274.89,16.0,4],[22736.8,34121.38,17.4,4],[22776.27,34171.16,21.9,4],[22744.3,34130.51,23.6,3],[22863.36,34257.12,17.8,3],[22768.59,34160.94,19.7,3],[22838.85,34235.19,21.4,4],[22822.0,34220.12,17.2,3],[22817.45,34216.02,24.2,5],[22727.14,34108.06,24.6,3],[22782.68,34177.78,17.8,3],[22758.82,34147.7,20.6,3],[22718.56,34097.59,24.2,4],[22662.81,34051.14,22.9,4],[22918.43,34283.03,21.1,4],[22855.06,34248.16,25.2,4],[22913.32,34281.84,23.6,4],[22848.13,34241.06,17.8,3],[22766.54,34155.29,18.2,4],[22641.0,34034.52,17.5,4],[22734.47,34114.54,22.5,4],[22928.13,34283.26,17.9,3],[22706.1,34082.61,21.0,4],[22623.53,34024.3,19.0,4],[22878.44,34266.53,23.4,3],[23030.81,34283.51,21.4,5],[22696.01,34071.95,22.4,5],[22689.38,34066.99,20.3,3],[23016.78,34283.98,21.2,5],[22793.58,34186.93,23.4,3],[22950.52,34283.35,16.2,3],[22833.38,34225.26,25.7,3],[22654.35,34041.3,20.4,4],[22808.95,34203.04,16.6,4],[23010.06,34282.9,22.9,4],[22817.71,34210.28,18.7,4],[22774.57,34160.87,18.2,4],[22985.38,34282.77,24.8,4],[22904.29,34276.05,23.4,3],[22872.91,34258.92,16.3,4],[22945.12,34281.71,20.4,4],[23025.67,34281.73,19.7,4],[22646.5,34034.11,22.7,3],[22968.23,34282.2,22.5,4],[22751.37,34130.38,23.5,4],[22854.98,34242.17,22.9,3],[22743.61,34120.46,16.9,3],[22975.37,34281.99,26.3,5],[22800.43,34191.97,18.0,5],[22632.43,34024.58,16.4,5],[22682.0,34058.43,26.3,4],[22711.58,34082.87,23.3,4],[22759.27,34139.38,18.8,4],[22896.03,34271.97,24.0,4],[22993.49,34281.39,26.7,4],[22934.16,34279.91,16.4,4],[22614.29,34017.89,22.3,4],[23000.09,34280.94,17.3,4],[22705.56,34076.04,25.6,4],[22728.36,34099.34,26.7,4],[22662.49,34043.54,18.3,3],[22624.0,34019.84,26.9,4],[22847.29,34233.42,23.2,4],[22864.57,34248.41,21.1,4],[22608.64,34015.88,22.5,4],[22961.13,34279.93,17.3,4],[22824.32,34212.04,20.8,4],[22793.75,34180.04,23.1,3],[22671.14,34048.33,26.5,4],[22698.17,34067.06,18.1,4],[22831.83,34218.16,21.7,4],[22686.32,34058.52,19.5,5],[22799.75,34186.5,18.3,4],[22742.44,34113.99,21.7,4],[22785.47,34168.08,25.9,4],[22721.23,34088.34,24.5,4],[22735.99,34105.26,23.4,4],[22889.13,34265.48,25.9,4],[22894.52,34267.54,17.7,4],[22870.89,34250.96,23.3,4],[22813.94,34200.39,24.2,4],[22656.81,34036.03,21.0,3],[22841.4,34224.45,21.5,3],[22642.18,34025.5,27.0,4],[22910.64,34272.18,22.2,4],[22752.01,34123.58,21.5,4],[22769.23,34144.36,25.8,5],[23024.54,34275.88,26.8,4],[22930.09,34274.2,23.2,3],[23014.99,34275.65,24.2,3],[22719.3,34082.78,18.9,4],[22856.24,34235.19,17.8,4],[22881.64,34257.63,17.5,3],[22942.85,34274.97,23.7,4],[22919.46,34272.25,21.8,4],[22848.11,34227.46,19.4,3],[22712.01,34074.71,22.1,4],[22808.63,34191.84,26.8,3],[23010.08,34275.11,25.5,3],[22985.41,34275.37,17.9,3],[22777.12,34151.92,22.9,3],[22678.8,34048.3,23.8,3],[22950.44,34274.64,18.2,3],[22633.9,34017.79,26.7,3],[22759.58,34129.26,16.6,3],[22838.83,34218.16,19.0,3],[22960.84,34274.71,19.9,4],[22727.52,34089.07,17.6,3],[22784.98,34160.21,19.0,5],[22799.76,34178.75,26.4,4],[22736.92,34099.25,22.1,3],[22706.12,34066.65,19.7,4],[22937.11,34272.77,26.2,4],[22865.11,34240.24,26.6,3],[22903.26,34266.48,25.2,4],[22792.31,34168.13,23.9,3],[22672.09,34041.43,20.0,4],[22993.13,34273.3,25.3,3],[22970.09,34273.25,23.9,5],[22767.76,34136.69,26.7,4],[22648.04,34024.15,23.6,4],[22822.32,34201.24,20.0,3],[22638.7,34017.87,18.5,4],[22606.6,34008.27,26.4,4],[22888.08,34258.28,16.2,4],[22975.3,34272.89,22.8,3],[22999.57,34272.62,17.2,3],[22817.4,34195.78,24.1,4],[22665.74,34035.48,20.3,4],[22834.13,34210.59,25.1,4],[22686.89,34050.25,24.7,4],[22775.32,34144.53,17.6,4],[22878.82,34249.57,20.9,3],[22625.7,34010.76,24.4,4],[22751.37,34113.08,20.4,4],[22696.61,34055.98,19.5,5],[22615.93,34007.96,19.3,4],[22871.29,34241.62,21.2,5],[22655.42,34026.39,21.5,3],[22808.63,34184.06,22.1,3],[22838.2,34212.01,17.3,5],[22854.73,34226.42,19.5,4],[22912.01,34265.04,17.5,4],[22746.03,34104.14,20.3,4],[22791.86,34161.68,21.5,3],[22742.76,34099.67,25.8,3],[22759.75,34120.86,21.6,4],[22785.45,34152.75,26.4,3],[22735.75,34090.1,22.2,4],[22722.07,34075.77,25.6,4],[22680.02,34041.65,16.6,3],[22774.02,34138.03,16.8,4],[22727.86,34081.3,16.1,4],[22670.04,34034.38,16.5,3],[22864.92,34233.27,26.7,4],[22768.88,34130.84,21.3,3],[22713.9,34066.78,25.7,3],[22632.06,34009.89,18.6,4],[22831.67,34203.43,25.3,3],[22918.09,34264.79,26.3,4],[23007.47,34268.18,24.2,4],[22799.46,34168.81,25.0,4],[22598.48,34003.05,24.1,4],[22902.25,34259.76,23.7,3],[22895.06,34256.13,22.8,3],[22781.92,34145.39,24.2,3],[22849.58,34217.81,18.7,3],[22999.47,34266.92,17.1,4],[22984.17,34266.92,18.6,4],[22879.46,34243.69,21.5,3],[22977.46,34266.83,17.5,3],[22966.57,34266.85,20.4,3],[23015.53,34266.15,20.4,4],[22705.45,34056.3,20.7,3],[22928.88,34264.25,26.0,3],[22816.98,34187.26,25.6,4],[22889.79,34251.22,20.6,4],[22608.81,34001.54,23.2,5],[22943.77,34265.11,27.0,3],[22686.14,34042.07,16.9,4],[22937.71,34264.58,22.4,3],[22649.91,34016.2,18.6,5],[22752.15,34104.73,22.0,4],[22656.04,34020.14,22.5,4],[22950.13,34264.36,18.1,3],[22663.63,34024.7,26.3,4],[22863.28,34226.02,18.1,3],[22991.76,34263.94,24.1,4],[22617.73,34000.76,25.1,3],[22713.05,34058.87,26.0,5],[22798.97,34160.5,17.6,3],[22896.01,34251.59,20.0,4],[22694.3,34044.08,22.9,4],[22793.44,34152.52,26.4,3],[22647.77,34011.42,25.5,5],[22840.33,34203.26,18.8,3],[22848.38,34209.76,22.8,3],[22623.04,34000.2,21.3,3],[22911.34,34256.35,22.1,5],[22776.63,34129.32,19.0,5],[22679.4,34031.94,16.1,4],[22672.99,34027.37,20.9,4],[22832.43,34194.45,17.0,5],[22808.03,34167.88,19.8,4],[22730.11,34072.11,20.8,3],[22921.4,34257.41,20.4,4],[22791.34,34146.28,21.5,4],[22935.61,34258.93,22.0,3],[22758.8,34103.85,16.2,4],[22641.07,34004.07,26.0,4],[22889.65,34242.92,24.6,4],[22718.34,34058.1,25.3,4],[22999.25,34259.18,21.1,4],[22816.9,34176.4,22.9,3],[22960.18,34259.2,22.2,4],[22797.92,34152.25,25.8,3],[23016.35,34258.71,19.4,3],[22654.73,34011.61,26.2,4],[22785.7,34136.44,16.5,5],[22966.08,34258.81,18.4,4],[22984.16,34258.44,24.6,4],[22864.33,34218.67,21.5,4],[22602.02,33993.26,19.6,4],[22727.39,34065.28,20.4,4],[22613.94,33993.66,19.8,3],[22911.18,34251.72,23.5,5],[22711.4,34049.28,25.5,3],[22664.5,34016.04,18.9,3],[22608.78,33992.37,27.0,4],[22808.44,34161.75,25.7,4],[22872.72,34224.31,23.8,4],[22758.24,34098.05,26.6,4],[22953.8,34256.05,21.9,5],[22791.11,34139.05,16.5,4],[22847.82,34201.28,26.6,4],[22897.31,34243.93,19.6,4],[22798.69,34147.44,18.3,4],[22624.57,33993.18,20.7,4],[22705.89,34042.26,24.4,3],[22840.24,34192.45,16.9,3],[22766.42,34105.15,16.8,4],[22753.48,34088.44,20.4,5],[22671.33,34017.51,23.4,5],[22686.28,34027.23,24.1,4],[22845.99,34196.09,18.4,5],[22735.57,34067.14,26.3,4],[22774.92,34113.81,18.4,4],[22862.11,34209.73,21.0,4],[22888.36,34232.88,21.4,4],[22633.47,33993.58,16.3,4],[22925.8,34249.87,18.6,4],[22598.18,33987.7,18.8,4],[22664.73,34010.56,24.3,3],[22813.96,34161.56,23.3,4],[22726.57,34056.34,20.1,3],[22808.76,34154.3,16.8,4],[22639.05,33994.4,25.8,4],[22982.0,34251.64,21.7,4],[22872.17,34216.67,24.2,5],[22992.56,34251.35,25.9,4],[22830.37,34178.66,26.1,4],[22589.91,33986.53,16.9,3],[22753.27,34082.08,21.1,3],[22618.19,33987.11,17.3,4],[22902.23,34240.44,19.3,4],[22656.52,34002.11,22.7,4],[22855.51,34200.09,20.9,3],[22759.94,34089.62,23.5,4],[22944.81,34248.94,17.6,3],[22725.95,34051.95,19.1,4],[22998.34,34249.48,25.9,5],[22784.45,34119.82,21.3,5],[22609.28,33984.88,21.5,3],[22678.38,34016.36,16.1,5],[22823.35,34167.94,17.3,3],[22842.11,34186.35,20.3,4],[22806.54,34145.97,22.0,4],[22974.77,34248.43,19.2,5],[22694.51,34026.37,17.7,4],[22895.85,34232.11,23.8,5],[22661.9,34002.28,25.3,4],[22649.44,33994.26,19.1,4],[22567.25,33970.1,20.8,5],[22671.86,34008.88,18.4,4],[22920.27,34242.92,19.9,3],[22838.49,34180.08,17.8,4],[22822.89,34163.08,22.8,5],[22553.44,33953.12,18.0,3],[22562.09,33962.83,20.6,4],[22753.27,34074.74,25.2,3],[22574.3,33976.33,17.0,4],[22625.45,33984.04,26.1,4],[22929.25,34242.9,23.1,3],[22863.65,34200.61,25.6,3],[22719.32,34039.94,21.3,4],[22872.45,34208.03,19.5,4],[22737.7,34056.24,18.7,4],[22830.91,34169.7,23.2,5],[22933.96,34242.44,18.9,3],[22775.35,34099.53,21.2,4],[22953.51,34243.7,24.5,4],[22786.17,34112.82,23.2,3],[22543.07,33937.98,21.0,3],[22680.12,34010.58,25.2,4],[22565.82,33962.87,22.7,4],[22992.42,34242.98,20.7,4],[22792.95,34120.0,20.3,3],[22559.27,33954.73,19.5,4],[22768.27,34088.58,18.7,5],[22658.19,33994.33,25.4,3],[22702.26,34025.08,20.8,5],[22815.77,34147.37,25.8,3],[22946.14,34241.23,24.5,3],[22639.83,33984.38,19.4,3],[22758.95,34074.95,25.5,4],[22693.87,34017.57,18.2,5],[22896.89,34224.82,17.9,3],[22734.03,34048.0,21.4,5],[22906.08,34231.95,22.3,3],[22802.14,34128.15,19.7,4],[22608.27,33976.24,26.9,4],[22785.73,34107.19,21.9,4]];
function terminalWood(b,world){
 const r=world.route,old=rng(4139135),random=rng(742026),existing=[];
 // Re-create the existing S286 seed sequence, not a second render. Avoid
 // its potential trees as well as roads, beach and actual buildings.
 for(let j=0;j<620;j++){
  const p=r.at(72120+old()*503,-44-old()*317);
  if(p.s<72390&&p.d> -119||p.s>72402&&p.s<72531&&p.d< -216&&p.d> -280)continue;
  const hill=uphill(r,p);
  if(hill){const [i,t]=hill,[x,z]=villageRoad[i],[u,v]=villageRoad[i+1];if(Math.hypot(p.s-x-t*(u-x),p.d-z-t*(v-z))<11)continue}
  old();old();old();old();existing.push([p.x,p.z])
 }
 for(const [x,z,height,kind] of woodland){
  const pos=r.past(x,z),collide=insideBuilding(x,z)||portClearing(pos)||existing.some(([a,c])=>(x-a)**2+(z-c)**2<20.25);
  if(collide)continue;
  const y=world.ground(x,z,pos)-.32;
  // No waterfront/underwater trees. Card footprints remain tiny and use
  // the existing trunk contact via birch; no extra per-tree mesh.
  if(y<1.6)continue;
  // Tall, open trunks behind the last houses. Keep the existing mapped
  // grove, heights and contacts. Consume the same three crown samples,
  // then use a private seed for trunk detail and winter collars.
  if(x>22845&&x<23025&&z>=34301){
   const detail=rng(Math.round(x*100)^Math.imul(Math.round(z*100),31));
   let left=3;
   const sample=()=>left-- > 0 ? random() : detail();
   drawTree(b,[x,y,z],height,kind,sample,true,world.winter)
  }else drawTree(b,[x,y,z],height,kind,random,false,world.winter)
 }
}
// Keep the five plots and stairs in their own tight bounds. Adding them
// to the old S286 mesh would keep the entire village in the frustum
// even when the driver looks away. Share its materials and contact map.
export function portLayer(b){
 const near=Object.create(b);
 for(const k of ['solid','metal']){
  near[k]=new Batch();
  near[k].contact=b[k].contact
 }
 return {
  forPlot:id=>newPlots.has(id)?near:b,
  finish(world,g){
   // The main S286 undergrowth fades by distance to the old pier.
   // Keep the bushes at the stairs in their own frustum bounds.
   if(!world.winter)near.herb=new Batch();
   near.stairTread=world.mats.stairTread?new Batch():near.solid;
   portAccess(near,world,g);
   terminalWood(b,world);
   near.solid.emit(g,world.mats.solid,true);
   if(near.stairTread!==near.solid){
    const treads=near.stairTread.emit(g,world.mats.stairTread,true);
    if(treads)treads.name='Stair tread light field'
   }
   near.metal.emit(g,world.mats.metal,true);
   if(!world.winter)near.herb.emit(g,world.mats.herb,true)
  }
 }
}

// OpenStreetMap way 188627222, compacted service fork before the hotel.
// Short rise beside the hotel. Only the raised soil contributes a new
// ground surface. Preserve the through lane and all route points.
function forestFork(world,g,terrain,b){
 const route=[[22994.53,34341.55],[23025.62,34317.65],[23038.78,34304.77],
  [23048.17,34295.59],[23074.48,34237.8]];
 const strip=new Batch(),winter=world.winter;
 const cuts=[-1.91,-.97,-.61,.61,.97,1.91];
 const coat=winter?[0xd9dfe2,0xc0cbd2,0xd3dadf]:[0xa39379,0xb7a388,0xad9b7e];
 let last=null,length=0;
 for(let i=1;i<route.length;i++){
  const [x,z]=route[i-1],[u,v]=route[i];
  const span=Math.hypot(u-x,v-z),dx=(u-x)/span,dz=(v-z)/span;
  const end=i===route.length-1,run=end?25:span,n=Math.ceil(run/.9);
  for(let j=last?1:0;j<=n;j++){
   const d=run*j/n,m=length+d;
   // Stop the visible tyre wear progressively in the trees. Widen
   // just the mouth and start beneath the existing gravel shoulder.
   const width=1+.22*Math.max(0,1-m/12);
   const fade=end ? .17*Math.max(0,(d-17)/8) : 0;
   const lift=.052-.13*Math.max(0,1-m/5)-fade;
   // Share the angle bisector at each bend so the inside track cannot
   // turn back across the last section.
   let nx=-dz,nz=dx;
   if(j===n&&!end){
    const [a,c]=route[i+1],len=Math.hypot(a-u,c-v);
    const ex=(a-u)/len,ez=(c-v)/len,scale=1+dx*ex+dz*ez;
    nx=(-dz-ez)/scale;nz=(dx+ex)/scale
   }
   // The unsealed spur climbs away from the coastal road. Model a
   // short rise outside the through lane, then return to the mapped
   // service court before the garage. Match each shoulder to the soil.
   const rise=m<=10||m>=49?0:2.26*Math.sin(Math.PI*(m-10)/39)**1.43;
   const row=cuts.map(side=>{
    const X=x+d*dx+side*width*nx,Z=z+d*dz+side*width*nz;
    return [X,terrain(X,Z)+lift+rise,Z]
   });
   if(last)for(let k=0;k<5;k++){
    const uv=[cuts[k]/4,(m-run/n)/4,cuts[k+1]/4,m/4];
    strip.quad(last[k],last[k+1],row[k+1],row[k],coat[Math.min(k,4-k)],uv,[0,1,0]);
    if(m>10&&m<50)b.solid.contact?.soilTop(strip,strip.idx.length-6)
   }
   if(m>9&&m<51){
    for(const k of [0,5]){
     const t=row[k],s=k?1:-1,r=k?1.38:2.72;
     const X=t[0]+s*r*nx,Z=t[2]+s*r*nz;
     row[k+6]=[X,terrain(X,Z)-.094,Z];
     if(!last?.[k+6])continue;
     const a=[last[k],last[k+6],row[k+6],t];if(!k)a.reverse();
     b.turf.quad(...a,winter?0xe0e4eb:0xbeaf86,[0,m*.31,.61,(m+1)*.31],[0,1,0]);
     b.solid.contact?.soilTop(b.turf,b.turf.idx.length-6)
    }
   }
   last=row
  }
  length+=run
 }
 // Share the gravel draw, without adding tyre or foot support to the soil.
 // OSM 953990302, second leg from 8829701288 to 8829701287. The wear
 // narrows at the existing bend and skirts the seasonal trunk colliders.
 const x=23131.64,z=34262.58,dx=23140.27-x,dz=34284.29-z,len=Math.hypot(dx,dz);
 const trail=winter?0xd5dce1:0xa29378;
 let prev;
 for(let i=0;i<=36;i++){
  const m=len*i/36;
  const bend=(at,r)=>Math.max(0,1-((m-at)/r)**2)**2;
  const shift=.27*bend(2.6,2.4)-.93*bend(9.7,4.6)-.46*bend(17.5,5.3);
  const half=(.48+.034*Math.sin(1.7*m)+.02*Math.cos(3.2*m))*
   Math.min(1,.1+m/1.1,.1+(len-m)/2.4);
  const row=[shift-half,shift+half].map(d=>{
   const X=x+(m*dx-d*dz)/len,Z=z+(m*dz+d*dx)/len;
   return [X,terrain(X,Z)+.024,Z]
  });
  if(prev)strip.quad(prev[0],prev[1],row[1],row[0],trail,[0,(m-len/36)/2.2,1,m/2.2],[0,1,0]);
  prev=row
 }
 strip.emit(g,world.mats.gravel).name='188627222'
}

// OSM 505070547 shares node 957146316 with Gorkogo (59933172).
// Continue the local street between Partizanskaya 7, 6 and 9. The map
// gives one lane but no width or surface. Match the existing approach
// at the seam and narrow before the corner of building 326525342.
function partizanskaya(gravel,terrain,snow){
 const road=links[2],first=road.at(-1);
 const path=[road.at(-2),first,[23110.92,34252.92],[23124.54,34230]];
 // OSM 953990302, first leg from the shared Gorkogo / Partizanskaya
 // junction to node 8829701288. Estimated foot wear, no new road or grading.
 {
  const [x,z]=first,dx=23131.64-x,dz=34262.58-z,len=Math.hypot(dx,dz);
  // Tuck the start beneath the junction (+.047) and fade into the bend.
  let previous;
  for(let i=0;i<=24;i++){
   const t=i/24,s=2.1+t*(len-2.1);
   const half=(.56+.042*Math.sin(s*1.3)+.024*Math.sin(s*.37))*Math.min(1,(len-s+.25)/3);
   const row=[-half,half].map(k=>{
    const X=x+(s*dx-k*dz)/len,Z=z+(s*dz+k*dx)/len;
    return [X,terrain(X,Z)+.029,Z]
   });
   if(previous)gravel.quad(previous[0],previous[1],row[1],row[0],snow?0xd5dce1:0xa29378,
     [0,(i-1)*.62,1,i*.62],[0,1,0]);
   previous=row
  }
 }
 const color=snow?0xcbd1d7:0xad9073;
 let last,chain=0;
 for(let j=1;j<path.length-1;j++){
  const [x,z]=path[j],[a,c]=path[j+1],dx=a-x,dz=c-z;
  const len=Math.hypot(dx,dz),count=Math.ceil(len/1.4);
  for(let i=last?1:0;i<=count;i++){
   const t=i/count,m=chain+t*len;
   const half=1.7+1.07*Math.max(0,1-m/10);
   // Share the incoming cross-section at each join, including the
   // original 5.54 m end of Gorkogo. Neither end moves the game goal.
   const u=i?dx:x-path[j-1][0],v=i?dz:z-path[j-1][1],n=Math.hypot(u,v);
   const row=[-half,0,half].map(k=>{
    const X=x+t*dx-v/n*k,Z=z+t*dz+u/n*k;
    return [X,terrain(X,Z)+.047,Z]
   });
   if(last)for(let k=0;k<2;k++)
    gravel.quad(last[k],last[k+1],row[k+1],row[k],color,
     [(m-len/count)/2.4,(k-1)*half,m/2.4,k*half],[0,1,0]);
   last=row
  }
  chain+=len
 }
}

// Upper Partizanskaya beyond the existing nos. 6 and 9. Plan geometry
// from lake.json, OpenStreetMap contributors (ODbL). Heights, materials
// and individual tree positions are estimates for the landward skyline.
const upperPlots=[[326525343,[[23182.41,34132.48],
 [23186.6,34121.51],
 [23194.45,34124.55],
 [23190.24,34135.51]]],
 [326525345,[[23121.54,34211.16],
 [23125.98,34204.53],
 [23131.73,34208.38],
 [23127.29,34215.01]]],
 [326525346,[[23138.23,34174.3],
 [23144.26,34165.59],
 [23148.91,34168.81],
 [23142.87,34177.53]]],
 [326525347,[[23162.65,34156.27],
 [23166.75,34148.14],
 [23173.22,34151.42],
 [23170.88,34156.05],
 [23173.56,34157.41],
 [23170.96,34162.56],
 [23167.41,34160.76],
 [23168.01,34159.27]]],
 [589280855,[[23136.87,34185.9],
 [23132.88,34191.99],
 [23137.55,34195.05],
 [23141.53,34188.96]]],
 [589280857,[[23146.87,34194.25],
 [23144.5,34197.86],
 [23149.09,34200.88],
 [23151.46,34197.28]]],
 [589282651,[[23155.95,34131.15],
 [23164.14,34135.11],
 [23159.33,34145.08],
 [23151.3,34141.19],
 [23153.42,34136.79],
 [23151.23,34135.72],
 [23153.14,34131.75],
 [23155.19,34132.74]]],
 [589282652,[[23132.97,34125.71],
 [23151.04,34133.83],
 [23153.75,34127.78],
 [23144.39,34123.57],
 [23143.68,34125.16],
 [23134.97,34121.25]]],
 [589282653,[[23148.13,34119.67],
 [23152.69,34121.6],
 [23151.32,34124.87],
 [23146.76,34122.94]]],
 [589282654,[[23169.94,34105.58],
 [23167.97,34109.61],
 [23174.04,34112.6],
 [23176.02,34108.57]]],
 [589282657,[[23164.83,34161.54],
 [23163.08,34164.72],
 [23167.28,34167.04],
 [23169.03,34163.86]]],
 [589282658,[[23154.97,34174.49],
 [23152.59,34179.3],
 [23157.23,34181.61],
 [23159.61,34176.8]]]];
const upperPines=[[23161.77,34205.43,14.0,4],
 [23125.1,34151.27,21.2,4],
 [23117.01,34163.27,12.9,3],
 [23180.69,34215.98,13.3,3],
 [23133.15,34164.06,17.2,1],
 [23175.33,34167.6,20.8,4],
 [23198.63,34156.87,18.6,3],
 [23178.02,34177.4,20.3,3],
 [23132.34,34157.78,12.9,4],
 [23204.83,34142.56,19.0,4],
 [23167.22,34193.31,15.8,4],
 [23189.37,34178.41,22.5,4],
 [23127.25,34184.89,21.0,3],
 [23176.29,34197.8,15.7,3],
 [23201.83,34167.7,13.5,4],
 [23142.63,34216.05,20.9,1],
 [23165.52,34176.46,16.4,4],
 [23143.42,34146.51,16.6,1],
 [23152.62,34216.76,19.2,4],
 [23175.58,34214.01,18.9,4],
 [23162.3,34244.07,18.7,1],
 [23167.78,34239.26,15.5,1],
 [23166.93,34186.43,22.1,4],
 [23125.93,34194.2,21.0,3],
 [23133.67,34140.43,18.7,3],
 [23168.19,34200.12,22.6,1],
 [23132.02,34234.87,20.1,4],
 [23184.39,34143.25,22.7,4],
 [23171.38,34171.48,15.4,3],
 [23146.61,34246.27,15.3,1],
 [23157.9,34190.78,19.7,3],
 [23192.32,34242.61,15.3,4],
 [23176.62,34225.14,14.3,3],
 [23126.31,34145.42,18.1,3],
 [23187.31,34154.52,21.2,4],
 [23160.23,34213.31,18.9,3],
 [23116.6,34183.81,17.5,4],
 [23181.07,34159.19,20.9,3],
 [23183.1,34209.76,22.2,4],
 [23139.15,34243.98,22.2,1],
 [23127.05,34133.37,14.3,3],
 [23129.13,34172.03,13.7,1],
 [23149.82,34224.77,17.7,3],
 [23177.67,34133.31,22.7,3],
 [23196.23,34141.95,16.7,4],
 [23165.89,34251.8,12.5,4],
 [23143.94,34222.66,20.4,3],
 [23131.71,34245.61,14.1,3],
 [23197.78,34172.24,18.9,4],
 [23157.25,34227.86,13.1,3],
 [23118.18,34154.47,18.6,4],
 [23194.53,34148.54,12.6,4],
 [23136.49,34251.37,21.6,4],
 [23150.21,34232.36,16.3,4],
 [23112.88,34218.39,14.5,4],
 [23124.99,34138.81,16.1,3],
 [23133.59,34200.07,14.4,4],
 [23110.05,34198.8,22.0,4],
 [23164.36,34219.05,20.1,3],
 [23132.37,34178.06,13.6,3],
 [23123.74,34158.75,19.6,3],
 [23184.05,34171.3,13.6,4],
 [23198.61,34186.08,14.2,1],
 [23110.81,34191.41,21.3,4],
 [23177.98,34206.47,12.9,3],
 [23147.72,34158.79,16.7,3],
 [23197.43,34164.42,20.5,3],
 [23186.28,34193.75,21.4,4],
 [23146.08,34140.77,17.6,4],
 [23155.7,34236.21,17.3,4],
 [23119.8,34195.68,16.6,4],
 [23170.15,34218.65,16.6,3],
 [23172.81,34187.74,22.3,4],
 [23180.81,34190.5,16.6,1],
 [23114.06,34211.08,17.5,4],
 [23174.47,34235.79,17.9,4],
 [23136.62,34149.36,18.2,3],
 [23170.92,34228.75,20.3,4],
 [23151.27,34150.82,18.5,3],
 [23189.43,34207.48,15.9,4],
 [23188.17,34163.28,13.1,4],
 [23116.29,34190.8,16.0,3],
 [23151.64,34248.44,15.3,3],
 [23196.02,34237.18,16.8,3],
 [23138.54,34138.09,20.6,1],
 [23120.66,34177.36,17.4,4],
 [23192.03,34158.66,21.1,4],
 [23192.13,34201.36,21.8,3],
 [23119.0,34144.65,13.0,4],
 [23176.12,34219.73,15.9,1],
 [23174.42,34142.64,19.7,3],
 [23171.35,34243.69,14.8,4],
 [23184.42,34203.05,13.4,3],
 [23165.48,34230.91,17.6,1],
 [23178.72,34230.36,19.7,4],
 [23191.12,34186.8,13.7,3],
 [23146.15,34239.32,18.9,3],
 [23111.07,34183.66,14.2,4],
 [23155.07,34205.21,14.4,4],
 [23189.41,34140.27,13.8,3],
 [23157.8,34220.92,15.2,3],
 [23166.85,34212.75,19.9,4],
 [23196.79,34179.36,19.6,4],
 [23120.78,34133.57,15.8,3],
 [23138.37,34237.76,16.3,4],
 [23126.62,34165.82,17.2,4],
 [23167.09,34224.9,17.6,4],
 [23181.94,34197.62,19.4,1],
 [23199.11,34135.05,17.8,4],
 [23172.38,34204.43,21.5,3],
 [23157.98,34124.34,15.3,4],
 [23142.19,34231.7,17.2,4]];
function upperPartizanskaya(b,world,terrain){
 const S=b.solid,rnd=rng(731145);
 for(const [id,poly] of upperPlots){
  const n=poly.length,x=poly[0][0],z=poly[0][1];
  const y=Math.max(...poly.map(([a,c])=>terrain(a,c)));
  const h=2.84+rnd()*.81,lift=1.46+rnd()*.91;
  const walls=[0x957257,0x846650,0xb39472,0x775949][id%4];
  const tile=world.winter?0xe2e5e6:[0x535f64,0x71463c,0x495d58,0x697372,0x76504a][id%5];
  S.contact?.house(id,poly,y-.63,h+.63);
  // Align the ridge with a long side and split both roof planes over
  // the actual footprint, including the three recessed plans.
  const sides=poly.map(([a,c],i)=>{
   const [u,v]=poly[(i+1)%n];return [u-a,v-c,Math.hypot(u-a,v-c)]
  });
  const [dx,dz,len]=sides.reduce((a,c)=>a[2]>c[2]?a:c);
  const off=([a,c])=>((c-z)*dx-(a-x)*dz)/len;
  const lo=Math.min(...poly.map(off)),hi=Math.max(...poly.map(off)),mid=(lo+hi)*.5;
  const dist=p=>off(p)-mid;
  const peak=p=>[p[0],y+h+lift*(1-Math.abs(dist(p))*2/(hi-lo)),p[1]];
  const edges=[];
  for(let i=0;i<n;i++){
   const a=poly[i],c=poly[(i+1)%n],u=dist(a),v=dist(c);
   edges.push(a);
   if(u*v<0){
    const t=u/(u-v);edges.push([a[0]+t*(c[0]-a[0]),a[1]+t*(c[1]-a[1])])
   }
  }
  for(const sign of [-1,1]){
   const half=edges.filter(p=>sign*dist(p)>=-.00001);
   for(const face of ShapeUtils.triangulateShape(half.map(([a,c])=>new Vector2(a,c)),[])){
    const [a,c,d]=face.map(i=>peak(half[i]));
    S.tri(a,d,c,tile,undefined,normal(a,d,c))
   }
  }
  const cw=ShapeUtils.isClockWise(poly.map(([a,c])=>new Vector2(a,c)));
  for(let i=0;i<edges.length;i++){
   const a=edges[i],c=edges[(i+1)%edges.length],l=cw?a:c,r=cw?c:a;
   S.quad([l[0],y-.63,l[1]],[r[0],y-.63,r[1]],peak(r),peak(l),walls)
  }
  for(let i=0;i<n;i++){
   const [a,c]=poly[i],[u,v,w]=sides[i];if(w<3.8)continue;
   const p=axis(a+u*.5,y,c+v*.5,Math.atan2(v,u)+(cw?0:Math.PI));
   const count=Math.floor(w/2.95);
   for(let j=0;j<count;j++){
    const m=w*((j+.5)/count-.5);
    for(const [r,t,col] of [[.67,-.045,0xd5c8ae],[.55,-.075,0x405465]]){
     S.quad(at(p,m-r,1.56-r,t),at(p,m+r,1.56-r,t),at(p,m+r,1.56+r,t),at(p,m-r,1.56+r,t),col)
    }
   }
  }
 }
 for(const [x,z,height,kind] of upperPines){
  drawTree(b,[x,terrain(x,z)-.13,z],height,kind,rnd,false,world.winter)
 }
}
// The retired speculative parking-rim flight and its orphan entrance are
// not a walking route. The user explicitly requested removal of that
// leftover slab/cheeks/timber slats and restoration of the apron fence.
// The separate original straight shore descent below remains untouched.
// Retain the old Walk classifier ABI as a null/empty result.
export function rimStep(){return null}
export function rimPoints(){return []}

function portAccess(b,world,g){
 const S=b.solid,M=b.metal,snow=world.winter;
 const q=axis(start[0],17.734,start[1],direction);
 const span=run/6,going=.36,rise=.174,landing=(span-going*15)/2;
 const iron=0x262b2c,side=.79;
 const H=b.stairTread??S;
 function slab(z,length,h,coat){
  S.box(q,0,h-1.42,z,1.68,1.42,length+.002,coat);
  S.contact?.walkQuad(S,S.idx.length-36);
  if(H!==S){
   // Batch.box emits its exact top quad first. Move only that existing
   // cap (four vertices/six indices), after the original contact records
   // it; the other five faces and their attributes remain in solid.
   const first=S.pos.length/3-24,at=S.idx.length-36,to=H.pos.length/3;
   for(const [key,n] of [['pos',3],['nor',3],['uv',2],['color',3]])
    H[key].push(...S[key].splice(first*n,4*n));
   H.idx.push(...S.idx.splice(at,6).map(i=>to+i-first));
   for(let i=at;i<S.idx.length;i++)S.idx[i]-=4
  }
  // In March 2026 recorded thaw left refrozen runoff down these steps.
  // Show an asymmetric frozen tread strip in winter, never an extra
  // slippery collision plane. The same overlay uses the tread material.
  if(snow){
   const edge=u=>-.39+.095*Math.sin(.53*u)+.051*Math.sin(1.38*u);
   const half=u=>.095+.052*(1+Math.cos(.71*u))+.117*(u/run);
   const a=z-length*.5+.002,c=z+length*.5-.002;
   const xy=(u,k)=>at(q,edge(u)+k*half(u),h+.009,u);
   H.quad(xy(a,-1),xy(a,1),xy(c,1),xy(c,-1),0x92a6ae,undefined,[0,1,0]);
   // A narrow broken lip gives the cascade a readable edge in oblique light.
   if(Math.cos(2.4*z)>.14)H.quad(xy(a,.48),xy(a,.68),xy(c,.61),xy(c,.39),0xc9d7dc,undefined,[0,1,0])
  }
  // Speckled nosing, worn corners. Reuse the physical cap, no step lips.
  const atTop=(x,t)=>at(q,x,h+.004,z+length*(.5-t));
  for(let i=0;i<3;i++){
   const k=Math.sin(9*z+13*i),x=-.61+.487*i+.135*k;
   H.tri(atTop(x,.004),atTop(x+.052+.027*k,.004),atTop(x+.033,.041+.029*k),snow?0xbcc5cc:0x827f77)
  }
  S.quad(at(q,-.84,h-.049,z+length/2+.003),at(q,.84,h-.049,z+length/2+.003),at(q,.84,h,z+length/2+.003),at(q,-.84,h,z+length/2+.003),snow?0xbbc5c6:0x828078)
 }
 function railSegment(x,z,h,u,v){
  const a=at(q,x,h,z),c=at(q,x,v,u);
  M.contact?.edge(a,c,.052,1.005,'port-stair-rail');
  // Single round handrail on the house side, June 2025 repair photos.
  M.rod(at(q,x,h+1,z),at(q,x,v+1,u),.041,0x45464a,8);
  M.rod(at(q,x,h-.14,z),at(q,x,h+1.02,z),.039,iron,6)
 }
 for(let f=0;f<6;f++){
  const z=f*span,h=-f*15*rise,t=z+landing;
  const concrete=snow?0xcbd1d7:0x9a968f;
  slab(t-landing*(f?1:.5),landing*(f?2:1),h,concrete);
  for(let i=0;i<15;i++)slab(t+(i+.5)*going,going,h-(i+1)*rise,i%3===1?(snow?0xcfd4d9:0x95928e):concrete);
  for(const x of [-side]){
   const back=t-landing*(f?2:1);
   railSegment(x,back,h,t,h);
   for(let i=0;i<15;i+=5)
    railSegment(x,t+i*going,h-i*rise,t+(i+5)*going,h-(i+5)*rise)
  }
 }
 const low=-90*rise;
 slab(run-landing*.5,landing,low,snow?0xcbd1d7:0x9a968f);
 for(const x of [-side]){
  railSegment(x,run-landing,low,run,low);
  M.rod(at(q,x,low-.066,run),at(q,x,low+1.02,run),.046,x<0?iron:rail,6)
 }
 // Compacted footpaths end at the two landings. Sample the 4 m terrain
 // grid used by Scenery. The same heights are used even before tile load.
 const ground=new Map();
 function terrain(x,z){
  const a=Math.floor(x/4)*4,d=Math.floor(z/4)*4,t=(x-a)/4,u=(z-d)/4;
  function vertex(X,Z){
   const key=X*100000+Z;
   if(!ground.has(key))ground.set(key,world.contactGround(X,Z,world.route.past(X,Z)));
   return ground.get(key)
  }
  return t+u<=1?vertex(a,d)*(1-t-u)+vertex(a+4,d)*t+vertex(a,d+4)*u:
   vertex(a+4,d+4)*(t+u-1)+vertex(a+4,d)*(1-u)+vertex(a,d+4)*(1-t)
 }
 // 2026 panorama at 104.885429,51.841414: water stays open south.
 // On the landward bank the planted crowns overlap around existing houses;
 // two small landscape boards sit between the verge and the turquoise roof.
 // No photo textures, duplicate footprints, new terrain or footpath cuts.
 upperPartizanskaya(b,world,terrain);
 const woods=rng(104885429);
 const picked=[];
 for(const [cx,cz,w,d,count] of [[23114,34313,19,17,21],[23122,34291,26,23,30],
  [23140,34324,29,20,23],[23147,34274,36,33,28],[23091,34249,51,28,21],
  [23056,34281,28,15,12]]){
  for(let j=0;j<count;j++){
   const x=cx+(woods()-.5)*w,z=cz+(woods()-.5)*d;
   const projected=world.route.past(x,z),p={...projected,x,z};
   if(portClearing(p)||insideBuilding(x,z)||portSetback(p.s,p.d,p.bank)<6||
     picked.some(a=>(a[0]-x)**2+(a[1]-z)**2<12.5))continue;
   // The real landing looks through a break in the foliage to the lake.
   // Preserve the hotel apron and the service way north of it.
   if(x<23089&&z>34298||x<23105&&z>34323)continue;
   const y=terrain(x,z);if(y<2)continue;
   picked.push([x,z]);const k=woods(),kind=k<.43?3:k<.79?4:k<.91?1:2;
   const nearby=x<23128&&z>34302,h=nearby?8+woods()*8:10+woods()*10;
   drawTree(b,[x,y-.14,z],h,kind,woods,nearby,snow);
   if(!snow&&nearby)bush(b,[x+.63,y-.05,z+.36],1.3+woods()*1.25,j%4,woods,false)
  }
 }
 // The 2026 direct views at 104.885659/51.841717 and 104.885613/51.841610
 // show dense head-high broadleaf growth on the landward side of this
 // short service lane. Keep the existing tree grove, public lane, stair
 // opening and lookout; only add low seasonal cards on the dry verge.
 if(!snow)for(const [x,z,height,kind] of [
  [23096.25,34299.4,2.50,3],[23095.5,34302.0,2.85,3],
  [23092.8,34305.5,2.40,3],[23093.1,34307.75,2.45,3],
  [23093.4,34310.0,2.40,4],[23094.7,34312.8,2.50,3],
  [23097.55,34303.0,2.95,3],[23097.1,34305.75,2.90,3],
  [23097.0,34308.5,2.90,3],[23097.5,34311.0,2.65,4],
  [23096.7,34313.1,2.40,3]
 ]){
  const p=world.route.past(x,z);
  if(portClearing({...p,x,z})||insideBuilding(x,z)||portSetback(p.s,p.d,p.bank)<6)continue;
  const y=terrain(x,z);if(y<2)continue;
  bush(b,[x,y-.025,z],height,kind,rng(Math.round(x*100)^Math.imul(Math.round(z*100),31)),!world.mobile)
 }
 // Partizanskaya, the verge of no.7. Four direct 2026 panorama
 // positions, including the close turned view, show one tall wooden
 // support with a diagonal timber brace and a pale lower shoe. Approximate
 // roots from the two closest bearing rays; no new wires or equipment.
 {
  const x=23088.94,z=34292.77,u=23086.98,v=34290.42;
  const h=terrain(x,z),k=terrain(u,v),height=8.43;
  // 2026 close view 104.885703,51.841778: grass around the brace foot.
  // Local seed keeps the surrounding grove and winter batches identical.
  if(!snow){
   const grass=rng(885703);
   for(const [dx,dz,size,type] of [[-.12,.04,.32,0],[.09,.12,.27,1],[.08,-.13,.34,2],[-.21,-.16,.22,1]]){
    const a=u+dx,c=v+dz;
    bush(b,[a,terrain(a,c),c],size,type,grass,false)
   }
  }
  const base=[x,h-.18,z],top=[x,h+height,z];
  const from=[u,k-.15,v],to=[x,h+5.23,z];
  const W=Object.create(S,{contact:{value:null}}),F=Object.create(M,{contact:{value:null}});
  W.rod(base,top,.108,0x64594e,7,.069);
  W.rod(from,to,.088,0x6a6259,6,.067);
  const heel=axis(x-.126,h,z-.021,.24);
  W.box(heel,0,-.19,0,.255,1.52,.184,0xb7b4a9);
  for(const a of [.46,1.17])F.rod([x,h+a,z],[x,h+a+.037,z],.126,0x564f45,7);
  S.contact?.circle(x,h-.18,z,.108,height+.18,'partizanskaya-7-mast');
  S.contact?.box(...at(heel,0,-.19),heel.h,.255,.184,1.52,'partizanskaya-7-mast-shoe');
  // Match the visible sloping brace by short height-bounded contacts,
  // not a tall hidden barrier across the verge or the lane.
  const lerp=t=>from.map((a,i)=>a+(to[i]-a)*t);
  for(let i=0;i<12;i++){
   const t=i/12,q=(i+1)/12,r=.088+(.067-.088)*t;
   S.contact?.edge(lerp(t),lerp(q),r,0,'partizanskaya-7-brace')
  }
 }
 // Flat sign faces use simple original map-like marks, not the panorama.
 for(const [x,z,a,tint] of [[23099.4,34315.5,-1.34,0x88a59c],[23100.5,34320.0,-1.19,0x8097a4]]){
  const u=axis(x,terrain(x,z),z,a);
  for(const d of [-.61,.61])M.box(u,d,-.19,0,.053,1.92,.061,0x5c635f);
  S.box(u,0,.72,0,1.37,.91,.057,0x96968b);
  S.box(u,0,.762,-.042,1.265,.82,.021,tint);
  S.box(u,0,1.45,-.061,1.18,.084,.013,0xc1cabd);
  S.box(u,-.19,.836,-.061,.73,.11,.013,0x657675)
 }
 // The 2026 view shows a rectangular cut into the asphalt. Keep the
 // surveyed stair axis, upper landing and all six flights in place.
 // Continue the asphalt only beside the opening. Nothing spans the treads.
 const lip=3.04,asphalt=snow?0xe0e5e9:0xf9f6f0;
 const west=(s)=>{
  // Match the sloping eastern edge of the hotel apron in port-overlook.
  const [x,,z]=at(q,0,0,s),slope=z<34315.28?-.001:-3.29/8.78;
  return (23087.45+(z-34315.28)*slope-x)/(q.rx-q.rz*slope)
 };
 const rim=(d,s)=>{
  const a=at(q,d,0,s);
  const target=world.contactGround(23070,34325,world.route.past(23070,34325))+.186+
   .0023*(34334-a[2])-.00031*(a[0]-23060);
  a[1]+=Math.max(0,Math.min(1,(d-.84)/(west(s)-.84)))*(target-a[1]);
  return a
 };
 const pave=(l,r,u,v)=>{
  b.road.quad(l,r,u,v,asphalt,[l[0]/5.4,l[2]/5.4,r[0]/5.4,v[2]/5.4],[0,1,0],snow?.98:1.26)
 };
 for(const [a,c] of [[-2.78,-1.7],[-1.7,0],[0,1.52],[1.52,lip]]){
  if(c<=0)pave(rim(-.84,a),rim(.84,a),rim(.84,c),rim(-.84,c));
  pave(rim(.84,a),rim(west(a),a),rim(west(c),c),rim(.84,c));
  pave(rim(-3.16,a),rim(-.84,a),rim(-.84,c),rim(-3.16,c));
 }
 for(const side of [-1,1]){
  const d=side*.937;
  S.box(q,d,-1.61,lip/2,.196,1.664,lip,0x97918a);
  S.contact?.edge(at(q,d,-1.54),at(q,d,-1.54,lip),.096,1.594,'stair-cheek');
  for(const z of [.62,1.53,2.44])S.box(q,d,-1.46,z,.206,1.467,.013,0x76746d);
  const t=side<0?-3.16:west(lip);
  const a=at(q,side*1.03,0,lip),c=rim(t,lip);
  const base=p=>[p[0],Math.min(p[1]-.02,terrain(p[0],p[2])-.36),p[2]];
  S.quad(a,c,base(c),base(a),0x897f76);
  // The shoulder is a sloping retaining face, not a railing above it.
  // Match each visible cap/bottom interval. The old maximum wall height
  // plus the higher bottom extended far above the actual apron.
  const A=base(a),C=base(c),n=Math.ceil(Math.hypot(c[0]-a[0],c[2]-a[2])/.42);
  const lerp=(p,q,t)=>p.map((x,j)=>x+(q[j]-x)*t);
  for(let i=0;i<n;i++){
   const t=i/n,u=(i+1)/n,lo=lerp(A,C,t),hi=lerp(A,C,u);
   const top=Math.max(lerp(a,c,t)[1],lerp(a,c,u)[1]);
   S.contact?.edge(lo,hi,.05,top-Math.max(lo[1],hi[1])-.05,'stair-shoulder')
  }
 }
 // Grey slats beside the opening. Keep the existing descending rail.
 const timber=0x797a74;
 for(let j=0;j<=2;j++)S.box(q,-1.012,-.11,j*lip*.5,.1,1.146,.104,timber);
 for(const h of [.146,.931])S.box(q,-1.012,h,lip/2,.103,.078,lip+.09,timber);
 for(let i=1;i<16;i++)if(i!==8)S.box(q,-1.013,.185,i*lip/16,.043,.764,.053,0x92938e);
 S.contact?.edge(at(q,-1.012),at(q,-1.012,0,lip),.058,1.02,'stair-lattice');
 const trunk=rim(-2.61,-2.16);
 drawTree(b,trunk,13.4,3,rng(885429),true,snow);
 const plaque=axis(...trunk,1.34);
 S.box(plaque,0,1.835,-.285,1.062,.598,.049,0x7d3129);
 const sign=boardTexture(384,216,(c,w,h)=>{
  c.fillStyle='#b43124';c.fillRect(0,0,w,h);
  c.lineWidth=5;c.strokeStyle='#f6ead3';c.strokeRect(8,8,w-16,h-16);
  c.fillStyle='#fff5e3';c.textAlign='center';c.font='bold 49px Arial';
  c.fillText('Сохраним',w/2,84,334);c.fillText('Байкал чистым!',w/2,155,339)
 });
 roadSign(g,plaque,0,2.134,-.316,1.054,.592,sign).name='Сохраним Байкал чистым!';
 forestFork(world,g,terrain,b);
 // Open shingle pullouts. Restrict soil to the terrestrial mesh and
 // lower the outer lip into the bank. Use the existing contact triangles.
 const stones=rng(484515);
 for(const [a,end,d] of [[472,492,9.3],[500,526,8.4],[530,555,8.15]]){
  let last;
  for(let m=a;m<=end;m++){
   const p=villagePoint(world.route,...hillAt(72000+m));
   const width=(d-3.54+.26*Math.sin(m*1.72))*Math.min(1,(m-a+.62)/5,(end-m+.54)/4);
   const v=[0,.44,.91,1].map(u=>{
    const t=3.55+width*u,x=p.x+Math.cos(p.h)*t,z=p.z+Math.sin(p.h)*t;
    return [x,terrain(x,z)+(u===1?-.039:u===0?.025:.043),z]
   });
   if(last)for(let k=0;k<3;k++){
    const G=b.gravel;
    G.quad(last[k],last[k+1],v[k+1],v[k],snow?0xd4dce4:k?0xbaac97:0xc2b39f,
     [k*.57,m*.28,(k+1)*.57,(m+1)*.28],[0,1,0])
   }
   last=v
  }
  for(const [i,t] of [.16,.34,.73,.86].entries()){
   const p=villagePoint(world.route,...hillAt(72000+a+(end-a)*t));
   const k=d+.09+stones()*.71,x=p.x+Math.cos(p.h)*k,z=p.z+Math.sin(p.h)*k;
   const y=terrain(x,z),r=.41+.32*stones(),q=axis(x,y,z,stones()*3);
   S.contact?.circle(x,y-.22,z,r,r*1.39,'pullout-rock');
   const rock=(j,top)=>{
    const a=j*Math.PI/3,u=r*(top?.59:1);
    return at(q,u*Math.cos(a)+r*.14*top,top?r*(.63+.24*Math.cos(2*a)):-.48,u*.88*Math.sin(a))
   };
   for(let j=0;j<6;j++){
    const a=rock(j,0),c=rock(j+1,0),t=rock(j+1,1),v=rock(j,1);
    S.quad(a,v,t,c,j%2?0x777371:0x827d77);
    S.tri(v,at(q,0,r*.98),t,snow?0xe4e9ec:0x8e8a82)
   }
   if(!snow&&i!==1)bush(b,[x+.83,y-.14,z+.44],.72+.35*stones(),i,stones,true)
  }
 }
 for(const [x,z,h] of [[22938,34332,18.3],[22956,34333,14.4],[22969,34330,19.1],[23011.52,34335.89,13.7]]){
  const y=terrain(x,z);drawTree(b,[x,y-.137,z],h,4,stones,true,snow)
 }
 // Final picnic verge, 2026 forward/backward views from 104.883839,
 // 104.884270 and 104.884580. Three visible coastal conifers, two paired
 // roots below the shelf and one on the upper edge. Keep existing land,
 // roads, rocks, paths and parked-vehicle slots. Dedicated per-root seed.
 for(const [x,z,h,kind,seat] of [[23007.528,34350.481,13.2,3,0],[23009.333,34358.433,18.3,3,.18],[23007.501,34359.011,18.8,3,.28]]){
  const y=world.route.surface(x,z,undefined).height;
  drawTree(b,[x,y-.025-seat,z],h,kind,rng(Math.round(x*1000)^Math.imul(Math.round(z*1000),31)),true,snow)
 }
 // The real timber A support has two roots in the earlier picnic pullout,
 // not on the road. Taper the original round timber and use banded steel
 // fittings at the common head. Its separate wires' endpoints were not
 // measured here; no speculative cable span or collision across the gap.
 {
  const feet=[[22972.042,34347.609],[22972.445,34349.659]].map(([x,z])=>[x,world.route.surface(x,z,undefined).height,z]);
  const top=[22972.283,Math.max(...feet.map(v=>v[1]))+6.32,34348.827];
  const lerp=(a,c,u)=>a.map((v,i)=>v+(c[i]-v)*u);
  const wood=[0x554b3c,0x645546],iron=0x42413e,WB=Object.create(S,{contact:{value:null}}),MB=Object.create(M,{contact:{value:null}});
  for(let i=0;i<2;i++){
   const a=feet[i],q=lerp(a,top,.157);
   S.contact?.circle(q[0],a[1]-.08,q[2],.281,2.52,'picnic-a-pole');
   WB.rod([a[0],a[1]-.22,a[2]],lerp(a,top,.985),.156,wood[i],7,.089);
   for(const u of [.16,.87,.954])MB.rod(lerp(a,top,u),lerp(a,top,u+.012),.168-.066*u,iron,6,.166-.066*u);
  }
  const cap=[top[0],top[1]+.31,top[2]];
  WB.rod(lerp(feet[0],top,.95),cap,.105,0x4b4338,7,.082);
  for(const z of [-.105,.105]){
   const p=[top[0],top[1]-.35,top[2]+z];
   MB.rod(p,[p[0],p[1]+.32,p[2]],.025,iron,5);
   WB.rod([p[0],p[1]+.16,p[2]],[p[0],p[1]+.265,p[2]],.059,0x8c8275,5,.051)
  }
  MB.rod(lerp(feet[0],top,.92),lerp(feet[1],top,.92),.047,iron,5)
 }
 // Timber information boards on the triangular verge between the paths.
 for(const [x,z,az] of [[22966.28,34334.31,2.14],[23008.84,34335.95,1.79]]){
  const p=axis(x,terrain(x,z),z,az);
  for(const d of [-.87,.87])S.box(p,d,-.38,0,.108,2.74,.117,0x64513e);
  S.box(p,0,.871,0,1.87,1.32,.118,0x5d4838);
  S.box(p,0,.948,-.078,1.73,1.16,.037,0xe2dac3);
  S.box(p,0,1.942,-.12,1.71,.155,.026,0x395955);
  S.box(p,-.38,1.037,-.102,.825,.81,.023,0x87a288);
  for(let j=0;j<7;j++)S.box(p,.39,1.75-j*.103,-.129,j%3?.551:.408,.026,.014,0x656456);
  S.box(p,0,2.214,0,2.04,.097,.424,snow?0xe2e8eb:0x655346)
 }
 // The July 2024 overlook view shows tall grass outside the steel
 // rail. Leave the walking gaps and the turning apron bare.
 if(!snow){
  const rnd=rng(326525344);
  for(let j=0;j<21;j++){
   const offset=.6+j*.86+.32*rnd(),x=23051.3+offset;
   const edge=34343.5+Math.min(offset/13.7,1)*.9-Math.max(0,offset-13.7)*.77/6.95;
   const z=edge+.91+.28*rnd(),y=terrain(x,z);
   if(y>1.8)bush(b,[x,y-.08,z],.57+.39*rnd(),j%5,rnd,false)
  }
 }
 // No secondary concrete entrance at the parking rim. The continuous
 // existing apron-edge rail is restored by port-overlook; retain the
 // separate straight staircase and all of its original banks.
 const rnd=rng(302910881);
 const floor=z=>{
  const f=Math.min(5,Math.floor(z/span)),u=z-f*span;
  return -(f*15+Math.min(15,Math.max(0,(u-landing)/going)))*rise
 };
 const bank=(d,z)=>{
  const left=d<0,k=Math.abs(d),p=at(q,d,0,z);
  const a=terrain(p[0],p[2]),base=q.y+floor(z);
  const t=Math.max(0,Math.min(1,(k-.81)/(left?4.25:2.68)));
  // High side meets the surveyed house corner (side -5.26 m).
  // Ease the bench back to the real 4 m terrain beyond the facade.
  const end=Math.min(1,Math.max(0,(z-28)/8));
  let y=base-.083+.086*Math.sin(3.43*z+1.2*d)*Math.min(1,t*5);
  if(left)y+=(Math.max(0,q.y-.19-base)*t**1.42+.32*t)*(1-end);
  else y+=t*(.82+.31*Math.sin(z*.79));
  const meet=Math.min(1,Math.max(0,(k-(left?5.4:2.38))/(left?2.9:1.9)));
  y+=((left?q.y-.17:y)-y)*Math.max(0,Math.min(1,(k-5.06)*2))*(1-end);
  const fade=Math.min(1,z/2,(run-z)/2)*(1-meet);
  p[1]=Math.max(a-.07,(a-.08)*(1-fade)+y*fade);
  return p
 };
 for(const sign of [-1,1]){
  const cuts=sign<0?[.81,1.23,1.96,3.54,5.06,5.74,8.35]:[.81,1.33,2.38,4.36];
  let prev;
  for(let j=0;j<=60;j++){
   const z=j*run/60,row=cuts.map(x=>bank(sign*x,z));
   if(prev)for(let k=1;k<row.length;k++){
    const color=snow?0xe1e6eb:k===1?0xa78a69:k===2?0xe1c999:0xf2e5bc;
    const points=[prev[k-1],prev[k],row[k],row[k-1]];
    if(sign<0)points.reverse();
    const B=k===1?b.concrete:b.turf;
    const u=cuts[k-1]/4.3,v=cuts[k]/4.3;
    B.quad(...points,color,
     [u,(sign<0?j:j-1)*.16,v,(sign<0?j-1:j)*.16],null,.82+.18*rnd());
    S.contact?.soilTop(B,B.idx.length-6)
   }
   prev=row
  }
  if(!snow)for(let j=0;j<68;j++){
   const h=.46+rnd()*(j%3?.63:1.29),d=sign*(.94+.74*h+rnd()*.36);
   const u=3.8+j*.519+rnd()*.37;
   const p=bank(d,u);p[1]-=.092;
   bush(b,p,h,j%5,rnd,j%3===0)
  }
 }
 if(!snow)for(let j=0;j<99;j++){
  const z=4.7+.297*j,d=-(2.56+1.95*rnd()),p=bank(d,z);
  p[1]-=.36;bush(b,p,1.08+rnd()*1.46,j%5,rnd,true)
 }
 // Low leaf cover along the exposed lower risers, keeping the clear
 // walking width. No overhang from the fence-side bank into the path.
 if(!snow){
  for(const sign of [-1,1])for(let j=0;j<68;j++){
   const h=.68+.48*rnd(),p=bank(sign*(1.59+.87*rnd()),18.41+.292*j);
   p[1]-=.185;bush(b,p,h,j%3===0?2:0,rnd,false)
  }
 }
 // Low shielded wayfinding lamps are a gameplay addition, not a feature
 // claimed in the daytime panorama. Keep every footing outside the 1.68 m
 // stair corridor. The segment already owns the nocturnal lamp field and
 // point-light pool; register the shades there, do not add real lights.
 for(const [d,z] of [[1.45,-.67],[-1.42,-.63],[1.23,span],[1.23,span*2],
  [1.23,span*3],[1.23,span*4+1.52],[1.23,span*5],[1.23,run-.57]]){
  const a=z<0?rim(d,z):bank(d,z);
  const x=a[0],y=a[1],v=a[2],post=axis(x,y,v,q.h);
  M.contact?.circle(x,y-.07,v,.085,.81,'partizanskaya-path-light');
  M.box(post,0,-.106,0,.135,.736,.135,0x42494a);
  S.box(post,0,.63,0,.136,.111,.136,0xe6d6b0);
  M.box(post,0,.741,0,.177,.045,.177,0x373f40);
  b.bulbs?.push([x,y+.791,v,true,.69,'stair-guide'])
 }
 // Three courses of iron rings. Shared vertices along each bay.
 const knot=(z,h=0)=>{const a=bank(-1.91,z);a[1]+=h;return a};
 const ring=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)]);
 const facing=[q.rx,0,q.rz];
 for(let i=0;i<=12;i++){
  const z=5.1+i*2.39,u=z+2.39;
  const a=knot(z),c=knot(u);
  M.rod(knot(z,-.18),knot(z,1.25),.049,iron,5);
  M.rod(knot(z,1.25),knot(z,1.38),.079,0xb5b7b2,5,.007);
  if(i===12)break;
  const pt=(t,h)=>[a[0]+t*(c[0]-a[0]),a[1]+t*(c[1]-a[1])+h,a[2]+t*(c[2]-a[2])];
  M.contact?.edge(a,c,.052,1.17,'port-guard');
  for(const h of [.11,.58,1.04])M.rod(pt(0,h),pt(1,h),.025,iron,4);
  for(let j=0;j<10;j++){
   if(j)M.rod(pt(j/10,.043),pt(j/10,1.23),.017,iron,3);
   for(const h of [.25,.71,1.12]){
    const center=pt((j+.5)/10,h),first=M.pos.length/3;
    for(const [x,y] of ring){
     const idx=M.pos.length/3,next=idx===first+14?first:idx+2;
     for(const r of [.107,.09])M.vertex([center[0]+x*r*q.fx,center[1]+y*r,center[2]+x*r*q.fz],facing,iron,0,0);
     M.idx.push(idx,next,next+1,idx,next+1,idx+1)
    }
   }
  }
 }
 for(const [d,z,h,k] of [[2.93,6,9,2],[3.32,14.5,10,3],[2.88,21.4,8,2],[-3.29,9.43,7,2],[-3.1,16.5,9.4,2],[-3.5,24.3,8.5,3],[-2.65,32,8,3],[3.72,31.8,7.3,1]]){
  const p=bank(d,z);p[1]-=.13;drawTree(b,p,h,k,rnd,true,snow)
 }
 // OSM 14093518662 is on the edge of the mapped one-lane street.
 // Keep its chainage and set the posts 0.59 m further onto the verge
 // to leave the full width of the game's wider road clear.
 const turn=villagePoint(world.route,...hillAt(72633.5654));
 const tx=turn.x+4.3*Math.cos(turn.h),tz=turn.z+4.3*Math.sin(turn.h);
 lakeInformation(b,tx,terrain(tx,tz),tz,turn.h,snow,14093518662);
 // Way 302910885 starts exactly at the foot of the stairs, then
 // follows the pebble beach east. Only the first mapped stretch is
 // shown; a footpath is not another stair flight or a raised boardwalk.
 let chainage=0,previous=null;
 for(let j=1;j<coastal.length;j++){
  const [a,c]=coastal[j-1],[x,z]=coastal[j],dx=x-a,dz=z-c,len=Math.hypot(dx,dz),n=Math.ceil(len/1.6);
  for(let i=0;i<=n;i++){
   const k=i/n,s=chainage+len*k,w=.54+.073*Math.sin(.51*s)+.06*Math.sin(.19*s);
   const v=[-1,1].map(side=>{
    const X=a+dx*k-dz/len*side*w,Z=c+dz*k+dx/len*side*w;
    return [X,terrain(X,Z)+.047,Z]
   });
   // Never paint a path across the water or connect separated dry pieces.
   if(Math.min(v[0][1],v[1][1])<.13){previous=null;continue}
   if(previous&&i)b.gravel.quad(previous[0],previous[1],v[1],v[0],snow?0xcbd1d9:0x998e7c,
    [0,(s-len/n)/2.1,1,s/2.1],[0,1,0]);
   previous=v
  }
  chainage+=len
 }
 shingle(S,world,terrain);
 shoreRest(b,g,terrain,snow);
 const gravel=b.gravel,color=snow?0xcbd1d7:0xb19978;
 // Tie the steps to the local rock apron. The signed waterline remains
 // unchanged. There are no additional stairs beyond the surveyed ends.
 {
  const a=run,end=run+3.48,h=low;
  const edge=(x,t)=>{
   const p=at(q,x*(1+.19*t),h,a+(end-a)*t);
   p[1]+=(terrain(p[0],p[2])+.044-p[1])*t;
   p[1]-=.082*t*t;
   return p
  };
  for(let i=0;i<8;i++){
   const k=.84,u=i/8,v=(i+1)/8;
   gravel.quad(edge(-k,u),edge(k,u),edge(k,v),edge(-k,v),!snow?0x9fb0b4:color,[0,u,1,v],[0,1,0])
  }
  // The lower tie used to float up to half a metre over the 4 m terrain.
  // Keep the existing walking surface and close its sides with a short
  // soil shoulder. Every upper edge is the original gravel vertex; the
  // outer seam is buried in the existing terrain, not a retaining wall.
  const soil=b.turf;
  for(const sign of [-1,1]){
   const row=t=>{
    const inner=edge(sign*.84,t),ground=terrain(inner[0],inner[2]);
    const width=.24+1.26*Math.max(0,inner[1]-ground);
    const outer=at(q,sign*(.84*(1+.19*t)+width),0,a+(end-a)*t);
    outer[1]=terrain(outer[0],outer[2])-.07;
    return [inner,outer]
   };
   let previous=row(0);
   // Close the small exposed end of the fill beside the real concrete slab.
   const [top,outer]=previous,buried=[top[0],terrain(top[0],top[2])-.07,top[2]];
   const cap=[top,buried,outer];if(sign<0)cap.reverse();
   soil.tri(...cap,landTone(top[0],top[2],snow),[top[0]/9,top[2]/9,buried[0]/9,buried[2]/9,outer[0]/9,outer[2]/9],normal(...cap));
   for(let i=1;i<=8;i++){
    const next=row(i/8),p=[previous[0],previous[1],next[1],next[0]];
    if(sign<0)p.reverse();
    const x=(p[0][0]+p[1][0]+p[2][0]+p[3][0])*.25,z=(p[0][2]+p[1][2]+p[2][2]+p[3][2])*.25;
    soil.quad(...p,landTone(x,z,snow),[p[0][0]/9,p[0][2]/9,p[2][0]/9,p[2][2]/9]);
    S.contact?.groundedLooseTop(soil,soil.idx.length-6);
    previous=next
   }
  }
 }
 for(let j=0;j<margins.length;j++){
  // The unverified clay descent under the removed bridge is no longer
  // painted onto the hillside. Native soil, clearing and collision stay.
  if(j===1||j===2)continue;
  const {a,c,u,v}=margins[j],length=Math.hypot(u,v),count=Math.ceil(length/.55);
  const piece=(i,k)=>{
   const t=i/count,x=a+t*u-v/length*k,z=c+t*v+u/length*k;
   let y=terrain(x,z)+.047;
   if(j===0)y+=(q.y-.052-y)*Math.max(0,1-(1-t)*length/3.5);
   if(j===2)y+=(q.y+low-y)*Math.max(0,1-(1-t)*length/3.5);
   return [x,y,z]
  };
  const wide=j>=3&&j<6,half=wide?2.77:.85;
  for(let i=0;i<count;i++)for(let k=-half;k<half-.01;k+=half)
   gravel.quad(piece(i,k),piece(i,k+half),piece(i+1,k+half),piece(i+1,k),wide&&!snow?0xad9073:color,[i*.23,k,(i+1)*.23,k+half],[0,1,0])
 }
 partizanskaya(gravel,terrain,snow);
}

// The municipal notice describes a rocky beach. The pebble clusters are
// illustrative. They share the terrain grid and solid batch, with no new
// material, collider or light. Relief stays below the height of a low kerb.
function shingle(S,world,terrain){
 const rnd=rng(302910883),winter=world.winter;
 const tones=[0x675e57,0x525b60,0x706f69,0x6a6661,0x48494a,0x8c867d,0x7d7772];
 for(let i=0;i<147;i++){
  const s=i<94?72530+rnd()*42:72541+rnd()*17;
  const shore=world.route.at(s),offset=.88+Math.pow(rnd(),i<94?1.6:.85)*14.4;
  const origin=world.route.at(s,shore.bank-offset);
  for(let j=0;j<7;j++){
   const x=origin.x+(rnd()-.5)*3.2,z=origin.z+(rnd()-.5)*3.2;
   const h=terrain(x,z),radius=.059+.204*rnd()**2;
   const angle=rnd()*6.28,ratio=.51+rnd()*.44,tone=tones[Math.floor(rnd()*tones.length)];
   if(h<.064||h>2.36||winter&&radius<.149)continue;
   if(Math.hypot(x-bench.x,z-bench.z)<1.25||Math.hypot(x-pit.x,z-pit.z)<.71)continue;
   const local=stairPosition({x,z});
   if(local.along<run+2.9&&Math.abs(local.side)<2.06)continue;
   const y=h+(winter?.17:.32)*radius,cap=[x,y,z],points=[];
   for(let k=0;k<6;k++){
    const a=angle+k*Math.PI/3,u=x+radius*Math.cos(a),v=z+radius*ratio*Math.sin(a);
    points.push([u,terrain(u,v)-.012,v])
   }
   if(points.some(p=>Math.abs(p[1]-h)>radius*.46+.019))continue;
   for(let k=0;k<6;k++){
    const a=points[(k+1)%6],b=points[k];
    S.tri(a,b,cap,winter&&k%3!==1?0xcad3d8:tone,undefined,normal(a,b,cap))
   }
  }
 }
}
