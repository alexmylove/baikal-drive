// Line 1 between the two turnouts at Lenina, Irkutsk.
// Public OSM ways 142025788 → 142025809 → 1157706869 → 142025810 → 550880905
// and 142025814 → 142025859, cut off in the side streets, in game metres XZ.
// © OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright
// The view and the traffic / physics tests consume the same centre lines.
import {clamp,smooth,mix,angle} from './route.js';
import {signalState} from './traffic.js';

export const TRAM_XZ=[
  [[-18456.26,-14656.38],[-18455.09,-14654.62],[-18454.48,-14653.91],[-18451.78,-14650.88],[-18447.54,-14647.92],[-18443.8,-14646.71],[-18442.18,-14646.51],[-18439.42,-14646.17],[-18436.22,-14646.67],[-18432.17,-14648.03],[-18400.69,-14660.2],[-18396.84,-14661.69],[-18388.13,-14665.06],[-18338.83,-14684.18],[-18333.32,-14686.43],[-18328.99,-14687.19],[-18322.51,-14685.64],[-18318.06,-14682.86],[-18317.24,-14682.34],[-18314.44,-14680.5],[-18309.75,-14675.57],[-18306.16,-14669.61],[-18231.5,-14503.19],[-18212.65,-14466.61],[-18205.58,-14453.09],[-18089.07,-14238.61],[-18076.89,-14216.19],[-18025.7,-14124.64],[-18006.22,-14090.15],[-17995.81,-14075.07],[-17983.51,-14063.37],[-17976.76,-14058.53],[-17968.79,-14054.51],[-17964.49,-14053.41],[-17959.74,-14053.37],[-17955.93,-14053.95],[-17950.67,-14055.1],[-17944.56,-14057.9],[-17938.67,-14060.42],[-17927.6,-14067.54],[-17917.56,-14073.64],[-17909.32,-14078.8],[-17860.58,-14108.59],[-17834.65,-14124.27],[-17793.37,-14151.61],[-17770.92,-14170.81]],
  [[-17771.8,-14171.93],[-17793.87,-14153.02],[-17835.3,-14127.08],[-17844.4,-14121.64],[-17862.42,-14110.87],[-17876.51,-14102.45],[-17895.34,-14090.5],[-17910.88,-14081.62],[-17911.95,-14081.07],[-17914.73,-14079.36],[-17929.29,-14070.5],[-17940.39,-14063.48],[-17945.97,-14060.53],[-17950.95,-14058.31],[-17954.34,-14057.28],[-17959.05,-14056.47],[-17962.79,-14056.13],[-17967.39,-14056.85],[-17974.65,-14060.49],[-17986.94,-14070],[-18001.56,-14087.61],[-18023.02,-14126.66],[-18074.6,-14217.49],[-18085.4,-14237.43],[-18203.84,-14455.61],[-18210.59,-14469.33],[-18227.33,-14502.1],[-18228.36,-14504.41],[-18302.53,-14671.26],[-18305.52,-14676.56],[-18309.13,-14682.05],[-18312.96,-14685.24],[-18318.22,-14688.4],[-18318.97,-14688.7],[-18323.95,-14690.69],[-18328.97,-14691.69],[-18335.93,-14690.77],[-18390.19,-14669.68],[-18398.6,-14666.39],[-18402.73,-14664.77],[-18419.26,-14658.32],[-18433.83,-14652.63],[-18436.97,-14651.97],[-18439.99,-14651.64],[-18443.14,-14651.92],[-18445.74,-14652.77],[-18448.88,-14655.16],[-18450.91,-14657.72],[-18452.77,-14660.53],[-18532.68,-14781.57]]
];
export const TRAM_SIZE=Object.freeze({
  length:15.076,width:2.60,mass:22100,base:7.35,wheelbase:1.94,radius:.35,wire:6.23
});

function measure(path){
  const u=[0];
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i],[a,b]=path[i-1];
    u.push(u[i-1]+Math.hypot(x-a,z-b));
  }
  return u;
}
const metres=TRAM_XZ.map(measure);
const stops=[
  [[13,'Горького'],[42,'Улица Ленина']],
  [[3,'Улица Ленина']]
];
export const TRAM_STOPS=stops.map((rows,i)=>rows.map(([k,name])=>({u:metres[i][k],k,name})));
// Distances here refer to the centre of the car on its own track, not road s.
// A committed turn clears the roads before the next batch of cars starts.
const junctions=[
  [[1742,metres[0][13],169,13],[2480,862.2,909.4,13.3]],
  [[2480,185.25,237.4,13.7],[1742,926.6,977.2,13.5]]
];
const crossroads=[
  [[1934,metres[0][22]-7.1],[2000,metres[0][24]+2.18],[2238,metres[0][25]-4.12]],
  [[2238,metres[1][23]+6.84],[2000,metres[1][24]-3.6],[1934,metres[1][27]+7.29]]
];

function height(r,x,z,p){
  // Same urban height as the materialized side streets (crossings.js).
  if(p.dist<20||!r.dem)return p.y+.028;
  const noise=.68*Math.sin(x*.241+z*.073)*Math.cos(x*.054-z*.137)+.43*Math.sin(z*.197+x*.142);
  let h0=p.y-.22+noise*smooth(p.dist,22,62)*.177;
  const {s,d,dist}=p;
  if(d<0&&s>2485&&s<2644){
    const hill=smooth(s,2485,2522)*(1-smooth(s,2597,2644))*smooth(dist,11.3,25);
    h0+=hill*mix(4.3,3.8,smooth(dist,44,86));
  }
  let ground=mix(h0,Math.max(r.terrain(x,z)+noise*.27,h0-7),smooth(p.dist,20,173));
  if(d<0&&s>2488&&s<2642)ground=mix(ground,r.raw(2580,2)+3.19,
    smooth(dist,48,77)*(1-smooth(dist,103,145))*smooth(s,2488,2536)*(1-smooth(s,2614,2642)));
  return mix(p.y+.015,ground+.132,smooth(p.dist,20,36))+.013;
}

export class TramTrack {
  constructor(r,index){
    this.index=index;
    this.xz=TRAM_XZ[index];
    this.metres=metres[index];
    this.length=this.metres.at(-1);
    // Exact XZ along each original rail segment. The altitude is sampled at
    // short intervals, like the street pavement, not extrapolated across turns.
    const n=Math.ceil(this.length/1.53);
    this.pitch=this.length/n;
    this.y=new Float32Array(n+1);
    this.road=new Float32Array(n+1);
    for(let i=0;i<=n;i++){
      const u=this.pitch*i,t=this.lookup(u);
      const x=this.xz[t.k][0]+t.t*(this.xz[t.k+1][0]-this.xz[t.k][0]);
      const z=this.xz[t.k][1]+t.t*(this.xz[t.k+1][1]-this.xz[t.k][1]);
      const p=r.past(x,z);
      this.y[i]=height(r,x,z,p);
      this.road[i]=p.s;
    }
  }
  lookup(u){
    let a=0,c=this.metres.length-1;
    while(a+1<c){
      const k=(a+c)>>1;
      if(u>this.metres[k])a=k;else c=k;
    }
    return {k:a,t:(u-this.metres[a])/(this.metres[c]-this.metres[a])};
  }
  point(u,out={}){
    const t=this.lookup(u),k=t.k;
    const a=this.xz[k],c=this.xz[k+1];
    out.x=a[0]+(c[0]-a[0])*t.t;
    out.z=a[1]+(c[1]-a[1])*t.t;
    const q=clamp(u/this.pitch,0,this.y.length-1),j=Math.min(this.y.length-2,Math.floor(q));
    out.y=mix(this.y[j],this.y[j+1],q-j);
    out.s=mix(this.road[j],this.road[j+1],q-j);
    return out;
  }
  tangent(u,n=TRAM_SIZE.wheelbase*.5){
    const a=this.point(u-n),b=this.point(u+n);
    return Math.atan2(b.x-a.x,a.z-b.z);
  }
  locate(s){
    // Resetting the player anywhere on Lenina must not reset a tram onto
    // the car. Search only the line running along the principal roadway.
    const turn=junctions[this.index];
    let best=1e8,at=0;
    for(let i=Math.ceil(turn[0][2]/this.pitch);i<turn[1][1]/this.pitch;i++){
      const d=Math.abs(this.road[i]-s);
      if(d<best){best=d;at=i*this.pitch;}
    }
    return at;
  }
}

function pose(v,r){
  const path=v.path;
  // Rigid bogie centres follow two different points on the same rail. On the
  // 20–25 m curves the arc is longer than the 7.35 m chord through the car.
  let a=TRAM_SIZE.base/2;
  const A=path.point(v.u+a,v.front),B=path.point(v.u-a,v.rear);
  for(let k=0;k<2;k++){
    const dist=Math.hypot(A.x-B.x,A.z-B.z);
    if(Math.abs(dist-TRAM_SIZE.base)<.00015)break;
    a*=TRAM_SIZE.base/dist;
    path.point(v.u+a,A);path.point(v.u-a,B);
  }
  v.x=(A.x+B.x)/2;v.z=(A.z+B.z)/2;v.y=(A.y+B.y)/2;
  v.h=Math.atan2(A.x-B.x,B.z-A.z);
  v.pitch=Math.atan2(A.y-B.y,TRAM_SIZE.base);
  v.frontAngle=angle(v.h-path.tangent(v.u+a));
  v.backAngle=angle(v.h-path.tangent(v.u-a));
  const p=r.past(v.x,v.z,(A.s+B.s)*.5);
  v.s=p.s;v.d=p.d;
  v.visible=v.active&&v.u>1&&v.u<path.length-1;
}

function makeCar(r,id){
  const v={
    id:'tram-'+id,line:1,number:id===0?219:170,dir:id===0?1:-1,index:id,
    path:new TramTrack(r,id),len:TRAM_SIZE.length,wid:TRAM_SIZE.width,mass:TRAM_SIZE.mass,
    x:0,y:0,z:0,s:0,d:0,h:0,pitch:0,u:0,speed:0,active:false,visible:false,stopped:false,
    front:{},rear:{},frontAngle:0,backAngle:0,signalWait:false,blink:0,braking:false,
    accident:0,door:0,dwell:0,nextStop:0,station:'',turn:0,entry:-1,layover:0
  };
  v.onImpact=({speed=0,deltaV=0}={})=>{
    if(speed>.23||Math.abs(deltaV)>.04)v.accident=Math.max(v.accident,2.1+Math.min(7,speed*.45));
  };
  return v;
}

function phaseWindow(s,t,duration){
  return signalState(s,t)==='red'&&signalState(s,t+duration)==='red';
}
function crossingFree(sim,s){
  const p=sim?.p;
  if(p&&Math.abs(p.s-s)<12&&Math.abs(p.d)<13.4)return false;
  const cars=sim?.traffic?.cars;
  if(cars)for(const car of cars){
    if(!car.active||Math.abs(car.s-s)>9.7+car.len*.5||Math.abs(car.d)>14)continue;
    return false;
  }
  return true;
}
function obstacleGap(v,sim){
  const car=sim?.car,p=sim?.p;
  if(!car||!p||Math.abs(p.s-v.s)>64)return Infinity;
  const dx=car.x-v.x,dz=car.z-v.z;
  if(dx*dx+dz*dz>3400)return Infinity;
  const sn=Math.sin(v.h),cs=Math.cos(v.h),a=dx*sn-dz*cs,side=dx*cs+dz*sn;
  const relative=(car.heading??car.h??v.h)-v.h,lat=.975*Math.abs(Math.cos(relative))+2.343*Math.abs(Math.sin(relative));
  if(a<0||Math.abs(side)>v.wid*.5+lat+.179)return Infinity;
  return Math.max(0,a-v.len*.5-(2.343*Math.abs(Math.cos(relative))+.975*Math.abs(Math.sin(relative)))-1.4);
}

function place(v,u,speed,r){
  v.u=clamp(u,9,v.path.length-10);v.speed=speed;
  v.active=true;v.accident=0;v.dwell=0;v.door=0;v.turn=0;
  v.station='';v.entry=-1;v.signalWait=false;v.braking=false;v.blink=0;
  v.nextStop=TRAM_STOPS[v.index].filter(o=>o.u<v.u-.06).length;
  v.layover=0;
  pose(v,r);
}

export class TramLine {
  constructor(route){
    this.r=route;
    this.live=[makeCar(route,0),makeCar(route,1)];
    this.time=0;this.running=false;
  }
  reset(sim){
    this.time=sim?.time||0;
    this.running=false;
    const s=sim?.p?.s??sim?.s??0;
    for(const v of this.live)v.active=v.visible=false;
    if(s>=1280&&s<=3130)this.enter(s);
  }
  enter(s){
    this.running=true;
    const [south,north]=this.live;
    if(s<1640){
      place(south,75.2,6.41,this.r);
      place(north,281.9,8.52,this.r);
    }else if(s<2300){
      place(south,south.path.locate(Math.min(2412,s+99)),7.69,this.r);
      if(s>2170)place(north,132.7,7.56,this.r);
      else place(north,north.path.locate(Math.min(2420,s+263)),8.06,this.r);
    }else{
      place(south,south.path.locate(Math.min(2340,s-108)),7.9,this.r);
      place(north,153.4,6.1,this.r);
    }
  }
  tick(v,dt,sim){
    if(!v.active){
      v.layover-=dt;
      // The captured centre lines converge in the remote side streets. Hold
      // the next departure off stage until the preceding car has cleared.
      const peer=this.live[1-v.index];
      if(v.layover<=0&&(!peer.active||peer.u<756))place(v,9.1,4.31,this.r);
      return;
    }
    const winter=this.r.winter;
    const service=winter?1.06:1.39,traction=winter?.909:1.185;
    const speed=v.speed,forward=Math.max(0,speed),i=v.index;
    const time=this.time;
    const next=TRAM_STOPS[i][v.nextStop];
    let limit=winter?8.43:10.18,staticGap=Infinity;
    v.signalWait=false;v.turn=0;
    if(v.u<47.72||v.u>v.path.length-153.52)limit=Math.min(limit,5.17);
    v.accident=Math.max(0,v.accident-dt);
    v.dwell=Math.max(0,v.dwell-dt);
    const opening=v.dwell>1.47&&v.accident<=0;
    v.door=clamp(v.door+dt*(opening?1.03:-.982),0,1);
    if(v.dwell<=0)v.station='';
    // Dwell events are attached only to OSM tram stops. Bus stops on
    // Lenina are intentionally absent from the rail schedule.
    if(next){
      const gap=next.u-v.u;
      if(gap<.059&&forward<.24&&v.accident<=0){
        v.dwell=6.884;v.station=next.name;v.nextStop++;
      }else if(gap<-.15)v.nextStop++;
      else staticGap=Math.min(staticGap,gap);
    }
    for(let k=0;k<2;k++){
      const [s,hold,end,clear]=junctions[i][k];
      const delta=hold-v.u;
      if(v.u>end+.76){if(v.entry===k)v.entry=-1;continue;}
      if(delta>88)continue;
      if(delta<42)v.turn=k===0?-1:1;
      const curve=i===0&&k===0?4.75:5.52;
      limit=Math.min(limit,Math.sqrt(curve*curve+2*service*Math.max(0,delta-5)));
      if(v.entry===k)continue;
      if(delta<-.18){v.entry=k;continue;}
      const arriving=time+Math.min(3.4,Math.max(0,delta)/Math.max(3,forward));
      // Cross-street signal phase. The tram first yields to cars already
      // clearing the junction. Once committed, finish the turn.
      const canPass=phaseWindow(s,arriving,clear+(winter?.55:0))&&crossingFree(sim,s);
      const stationHere=next&&Math.abs(next.u-hold)<1.9;
      if(delta<1.381&&!stationHere&&canPass&&signalState(s,time)==='red'&&v.dwell===0&&v.door===0)v.entry=k;
      else if(!canPass){
        staticGap=Math.min(staticGap,delta);
        if(delta<3)v.signalWait=true;
      }
    }
    for(const [s,u] of crossroads[i]){
      const gap=u-v.u-v.len*.5-5.7;
      if(gap<-.034||gap>98)continue;
      const state=signalState(s,time);
      const turnRed=signalState(s,time+Math.min(6,gap/Math.max(2.5,forward)))!=='green';
      if(state==='green'&&!turnRed)continue;
      if(state==='amber'&&gap<forward*forward/(2*service)-.6)continue;
      if(state==='green'&&gap<forward*forward/(2*service))continue;
      staticGap=Math.min(staticGap,gap);
      if(gap<2.57)v.signalWait=true;
    }
    if(v.dwell>0||v.door>.01)staticGap=Math.min(staticGap,0);
    const other=obstacleGap(v,sim);
    limit=Math.min(limit,Math.sqrt(2*service*Math.max(0,staticGap)),Math.sqrt(2*1.834*other));
    if(v.accident>0)limit=0;
    const decel=v.accident>0?2.54:other<forward*forward/3.669+.211?2.286:service+.21;
    const accel=v.accident>0?2.54:traction;
    const updated=clamp(limit,speed-decel*dt,speed+accel*dt);
    v.braking=updated<speed-.0001||updated<.078;
    v.blink=v.turn!==0&&time%.896<.456;
    let travel=dt*(updated+speed)*.5;
    v.speed=updated;
    // Keep an impulse from a collision, including a short recoil. Stop-line
    // snapping is sub-centimetre and only applies after service braking.
    if(v.accident<=0&&staticGap>=0&&travel>=staticGap&&updated>=0&&updated<.34){
      travel=staticGap;v.speed=0;
    }
    v.u+=travel;
    if(v.u>=v.path.length-5.1){
      v.active=v.visible=false;v.layover=29.2+19.5*i;return;
    }
    if(Math.abs(travel)>.0000001)pose(v,this.r);
    v.stopped=Math.abs(v.speed)<.04;
  }
  update(dt,sim){
    const s=sim?.p?.s??sim?.s??0;
    this.time=Number.isFinite(sim?.time)?sim.time:this.time+dt;
    if(s<1180||s>3275){
      if(this.running)for(const v of this.live)v.active=v.visible=false;
      for(const v of this.live)v.layover=0;
      this.running=false;return;
    }
    if(!this.running){
      if(s<1280||s>3130)return;
      this.enter(s);
    }
    for(const v of this.live)this.tick(v,dt,sim);
  }
}
