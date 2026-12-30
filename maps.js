import {CHAPTERS,FINISH,width,clamp,smooth,zone} from './route.js';
import {portPlots} from './geo/port-plots.js';
import {END_SPUR,PORT,approach,villageRoad} from './port-road.js';
import {fuelStops} from './fuel-stops.js';
function pump(ctx,x,y,r){
 ctx.save();ctx.translate(x,y);ctx.scale(r/12,r/12);
 point(ctx,0,0,13.4,'#10202a');point(ctx,0,0,12,'#ffd965');
 ctx.fillStyle=ctx.strokeStyle='#182a30';ctx.lineWidth=1.6;
 ctx.beginPath();ctx.roundRect(-6,-7,9,13,1.3);ctx.fill();
 ctx.fillRect(-7,5,11,1.5);
 ctx.beginPath();ctx.moveTo(2,-.5);ctx.bezierCurveTo(8,-.4,2,5,6.1,5);ctx.quadraticCurveTo(7.5,5,7.5,3);ctx.lineTo(7.5,-3);ctx.lineTo(4.5,-6);ctx.stroke();
 ctx.fillStyle='#ffd965';ctx.fillRect(-4.3,-5.2,5.6,4.1);ctx.restore()
}
const lime='#bbf400';
export const km=s=>Math.max(0,s/1000).toFixed(1).replace('.',',')+' км';
export const dist=s=>s>999?km(s):Math.max(0,Math.round(s/5)*5)+' м';
export const loadHydro=async()=>{
 const rings=await fetch(new URL('./geo/hydro.json',import.meta.url)).then(r=>r.json());
 return rings.map(group=>{
  const path=new Path2D();
  for(const a of group){
   path.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)path.lineTo(a[i],a[i+1]);
   path.closePath()
  }
  return path
 })
};
const plotted=(r,m)=>m<PORT?r.at(m):approach(r,m);
function trace(r,s0,s1,step=5,drive=false,road=false){
 const path=new Path2D();
 for(let s=s0;s<s1+step;s+=step){
  const u=Math.min(s,s1),q=u>=PORT&&!road?approach(r,u):r.at(u,drive?width(u).drive:0);
  if(s===s0)path.moveTo(q.x,q.z);else path.lineTo(q.x,q.z)
 }
 return path
}
function line(ctx,p,color,w){
 ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke(p)
}
function point(ctx,x,y,r,c){
 ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
}
export class Maps{
 constructor(route,water){
  this.r=route;this.water=water;
  this.mini=document.querySelector('#radar').getContext('2d');
  this.overview=document.querySelector('#overview').getContext('2d');
  this.street=document.querySelector('#street');this.grid=new Map();this.last=-1;
  this.hill=null
 }
 local(batch,i){
  if(this.grid.has(i))return this.grid.get(i);
  const roads=new Path2D(),structures=new Path2D(),major=new Path2D();
  const draw=(p,a)=>{p.moveTo(a[0],a[1]);for(let k=2;k<a.length;k+=2)p.lineTo(a[k],a[k+1])};
  for(let [w,t,a] of batch.r)draw(w>4.5?major:roads,a);
  for(let [id,n,t,a] of batch.b)draw(structures,a);
  if(i===143)for(const plot of portPlots)draw(structures,plot[3]);
  const result={roads,structures,major};this.grid.set(i,result);return result
 }
 radar(sim,stage){
  const ctx=this.mini,c=sim.car,p=sim.p,s=p.s;
  const radius=175+Math.min(190,Math.abs(c.speed)*5),scale=210/radius;
  ctx.resetTransform();ctx.fillStyle='#192127';ctx.fillRect(0,0,420,420);
  ctx.translate(210,249);ctx.scale(scale,scale);ctx.rotate(-c.heading);ctx.translate(-c.x,-c.z);
  ctx.fillStyle='#22465c';for(const path of this.water)ctx.fill(path,'evenodd');
  for(let j=Math.min(143,Math.floor(s/500))-1;j<=Math.min(143,Math.floor(s/500))+1;j++){
   if(j<0||j>143)continue;
   if(!this.grid.has(j)){
    if(stage.world.parts.has(j))stage.world.parts.get(j).then(b=>this.local(b,j)).catch(()=>{});
    continue
   }
   const data=this.grid.get(j);
   ctx.fillStyle='#2e373e';ctx.fill(data.structures);
   line(ctx,data.roads,'#465057',2.55/scale);line(ctx,data.major,'#555f65',5/scale)
  }
  const main=trace(this.r,s-radius*1.6,Math.min(END_SPUR,s+radius*1.62),6,true,true);
  if(s>71500)for(const [i,[u,d]] of villageRoad.entries()){const a=this.r.at(u,d);main[i?'lineTo':'moveTo'](a.x,a.z)}
  line(ctx,main,'#59636a',11/scale);line(ctx,main,'#838b92',6/scale);
  for(const station of fuelStops)if(Math.abs(s-station.s)<540){
   const driveway=new Path2D();
   for(const [u,d] of station.path){
    const a=this.r.at(u,d);driveway.lineTo(a.x,a.z)
   }
   line(ctx,driveway,'#aeb4b6',4/scale);
   const a=this.r.at(station.s,station.d);ctx.save();ctx.translate(a.x,a.z);ctx.rotate(c.heading);pump(ctx,0,0,18/scale);ctx.restore()
  }
  const m=sim.progress;
  const green=trace(this.r,Math.max(0,m-4),Math.min(m+radius*1.6,FINISH),4,true);
  line(ctx,green,'#172a20',11/scale);line(ctx,green,lime,6/scale);
  if(m>FINISH-400&&!sim.completed){
   const a=approach(this.r,FINISH);point(ctx,a.x,a.z,11/scale,lime);
   point(ctx,a.x,a.z,5.6/scale,'#212a32')
  }
  for(const v of sim.traffic.renderCars??sim.traffic.cars)if(v.active&&Math.abs(v.s-s)<radius*1.32)point(ctx,v.x,v.z,3.8/scale,'#f8f8fc9a');
  ctx.resetTransform();ctx.translate(210,249);ctx.beginPath();ctx.moveTo(0,-24);ctx.lineTo(15,14);ctx.lineTo(0,9);ctx.lineTo(-15,14);ctx.closePath();
  ctx.strokeStyle='#10171b';ctx.lineWidth=5;ctx.stroke();ctx.fillStyle='white';ctx.fill();
  this.street.textContent=zone(s)
 }
 relief(){
  if(this.hill)return this.hill;
  const [x0,z0,k,w,h]=this.r.meta.dem;
  const surface=document.createElement('canvas');surface.width=w;surface.height=h;
  const ctx=surface.getContext('2d'),img=ctx.createImageData(w,h),D=this.r.dem,pixels=img.data;
  // Write into the same Uint8ClampedArray directly. The old array literal
  // allocated four temporary values for every DEM sample on first map open.
  // Channel clamping/rounding and all terrain/color calculations stay identical.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const j=y*w+x,a=(D[j-1]||0)-(D[j+1]||0),b=(D[j-w]||0)-(D[j+w]||0);
   let level=clamp(.056*a+.062*b+(D[j]-560)*.004,-12,32);
   const p=j*4;
   pixels[p]=31+level*.58;pixels[p+1]=48+level*.95;pixels[p+2]=49+level*.88;pixels[p+3]=255
  }
  ctx.putImageData(img,0,0);
  this.hill=surface;return surface
 }
 region(s){
  return s<4670?'city':s<25500?'road':s>=64000?'lake':'forest'
 }
 chart(s=0,highlight=this.highlight??-1,region=this.area||'all',completed=false){
  this.area=region;this.highlight=highlight;this.hits=[];
  const ctx=this.overview,el=ctx.canvas;
  const scale=Math.min(2,devicePixelRatio||1.5);
  const W=el.clientWidth,H=el.clientHeight;
  if(!W||!H)return;
  el.width=W*scale;el.height=H*scale;
  ctx.scale(scale,scale);
  const [from,to]=({all:[0,FINISH],city:[0,4670],road:[4670,25500],forest:[25500,64000],lake:[64000,FINISH]})[region];
  const count=140,pts=Array.from({length:count+1},(_,i)=>plotted(this.r,from+i*(to-from)/count));
  const ax=pts.map(p=>p.x),ay=pts.map(p=>p.z),l=Math.min(...ax),r=Math.max(...ax),a=Math.min(...ay),b=Math.max(...ay);
  const pad=H>320?78:60,rangeY=Math.max(50,H-pad-51);
  const z=Math.min(rangeY/(b-a),(W-Math.min(95,W*.22))/(r-l)),X=W*.5-z*(l+r)*.5,Y=pad+rangeY*.5-z*(a+b)*.5;
  for(let button of document.querySelectorAll('#regions button'))button.setAttribute('aria-pressed',String(region===button.dataset.region));
  ctx.fillStyle='#1f3031';ctx.fillRect(0,0,W,H);
  ctx.save();ctx.translate(X,Y);ctx.scale(z,z);
  const [x0,y0,k,w,h]=this.r.meta.dem;
  ctx.drawImage(this.relief(),x0,y0,k*w,k*h);
  ctx.fillStyle='#365e74';for(const p of this.water)ctx.fill(p,'evenodd');
  if(region!=='all')for(const [i,grid] of this.grid){
   if(i*500<from-1100||i*500>to+1100)continue;
   ctx.fillStyle='#96a9a33b';ctx.fill(grid.structures);
   line(ctx,grid.roads,'#9baca335',.72/z);line(ctx,grid.major,'#a7c0ba58',1.31/z)
  }
  const route=trace(this.r,0,FINISH,region==='all'?21:8);
  line(ctx,route,'#081219ba',6/z);line(ctx,route,'#d7e2e0',3/z);
  if(s>0)line(ctx,trace(this.r,0,s,11),lime,3.6/z);
  ctx.restore();
  const at=s=>{const a=plotted(this.r,s);return [a.x*z+X,a.z*z+Y]};
  const label=(title,station,dx,dy,align='left')=>{
   const [x,y]=at(station);
   ctx.font='650 '+(H>320?14:12)+'px Manrope Variable,Arial';ctx.textAlign=align;
   ctx.fillStyle='#fff';ctx.shadowColor='#081723';ctx.shadowBlur=6;ctx.fillText(title,x+dx,y+dy);ctx.shadowBlur=0
  };
  if(region==='all'){
   label('Иркутск',0,12,-7);label('Листвянка',FINISH,-14,9,'right');
   if(H>315){
    label('Тальцы',47189,14,-4);label('Никола',64969,-16,1,'right');
    label('Б. Речка',55889,13,-2)
   }
  }
  const [cx,cy]=at(s);
  if(s>=from&&s<=to){
   point(ctx,cx,cy,14,'#b7f00051');point(ctx,cx,cy,6,'#081219');point(ctx,cx,cy,4,lime)
  }
  const numbered=region!=='all',size=H<300?9.7:12.3;
  const indexes=CHAPTERS.map((_,i)=>i).filter(i=>CHAPTERS[i][0]>=from&&CHAPTERS[i][0]<=to);
  if(indexes.includes(highlight))indexes.splice(indexes.indexOf(highlight),1),indexes.push(highlight);
  const foci=[];
  for(let i of indexes){
   const [x,y]=at(CHAPTERS[i][0]);
   const station=fuelStops.find(v=>Math.abs(v.s-CHAPTERS[i][0])<400);
   const selected=i===highlight,r=station?(numbered?size:8.6):numbered?size:selected?7:i===0||i===CHAPTERS.length-1?5:3.47;
   let dx=x,dy=y;
   if(station&&!numbered){
    dx+=i===8?18:-20;dy+=i===8?0:-7;
    ctx.strokeStyle='#ffd965';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(dx,dy);ctx.stroke()
   }
   if(numbered){
    // Put labels beside closely spaced waypoints without moving their map anchors.
    const options=[[0,0]];
    for(let d=1;d<=6;d++)for(let k=0;k<16;k++){
     const a=k*Math.PI/8;options.push([Math.cos(a)*d*size*1.23,Math.sin(a)*d*size*1.23])
    }
    const p=options.find(([u,v])=>x+u>r+2&&y+v>r+(H<240?34:49)&&x+u<W-r-2&&y+v<H-26-r&&!foci.some(q=>Math.hypot(q.x-x-u,q.y-y-v)<2*r+3));
    if(p){dx+=p[0];dy+=p[1]}
    if(dx!==x||dy!==y){
     ctx.strokeStyle='#e6eddfab';ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(dx,dy);ctx.stroke();point(ctx,x,y,2.4,'#e6eddf')
    }
   }
   foci.push({i,x:dx,y:dy,r,selected,station})
  }
  for(const a of foci){
   const {i,x,y,r,selected}=a;
   if(a.station){
    if(selected)point(ctx,x,y,r+3.1,lime);
    pump(ctx,x,y,r);
    if(numbered&&W>275&&H>238){
     ctx.font='620 12px Manrope Variable,Arial';ctx.textBaseline='middle';
     const name=a.station.name;const w=ctx.measureText(name).width+14;
     let side=x+16+w>W-7?-1:1;
     const fits=side=>!foci.some(f=>f!==a&&Math.abs(f.y-y)<23&&(f.x-x)*side>1&&(f.x-x)*side<w+31);
     if(!fits(side)&&fits(-side)&&x-side*(w+16)>4&&x-side*(w+16)<W-4)side=-side;
     const left=x+side*17-(side<0?w:0);
     if(fits(side)){
      ctx.fillStyle='#112024ed';ctx.beginPath();ctx.roundRect(left,y-11,w,22,6);ctx.fill();
      ctx.fillStyle='#ffe486';ctx.textAlign='left';ctx.fillText(name,left+7,y+.6)
     }
    }
   }else if(numbered){
    point(ctx,x,y,r+1.6,'#10202a');point(ctx,x,y,r,selected?lime:'#e9eeef');
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 '+(H<300?10:12)+'px Manrope Variable,Arial';
    ctx.fillStyle='#13242d';ctx.fillText(i+1,x,y+.55)
   }else{
    point(ctx,x,y,r+1.55,'#16242e');point(ctx,x,y,r,selected?lime:'#fff')
   }
  }
  this.hits=foci;
  document.querySelector('#mapCaption').textContent=completed?'Свободная поездка':s>=FINISH-3?'Листвянка · Хранитель Байкала':s>5?'До финиша '+dist(FINISH-s):km(FINISH)
 }
}
