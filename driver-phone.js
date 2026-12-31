import * as T from 'three';
import {RoundedBoxGeometry} from './vendor/addons/RoundedBoxGeometry.js';
import {width,upcomingTurn,zone,angle,limit,FINISH,clamp,smooth} from './route.js';
import {PORT,approach} from './port-road.js';
import {fuelStops} from './fuel-stops.js';
import {dist,km} from './maps.js';

// Metric model. The bracket clamps to the centre vents and the screen turns
// towards the driver's eye. The route and the road use one coordinate system.
const black=0x171b21;
function piece(parent,geometry,mat,x,y,z){
 const m=new T.Mesh(geometry,mat);parent.add(m);m.position.set(x,y,z);
 m.receiveShadow=true;return m
}
function box(parent,w,h,t,x,y,z,r,mat){
 return piece(parent,new RoundedBoxGeometry(w,h,t,3,r),mat,x,y,z)
}
function shape(ctx,x,y,w,h,r,fill){
 ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill()
}
function dot(ctx,x,y,s,c){
 ctx.beginPath();ctx.arc(x,y,s,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()
}
function stroke(c,a,color,w){
 c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke(a)
}
function line(ctx,x,y,str,size,max,color='#fff',align='center',weight=680){
 ctx.textAlign=align;ctx.textBaseline='middle';ctx.font=weight+' '+size+'px Arial, sans-serif';ctx.fillStyle=color;
 ctx.fillText(str,x,y,max)
}
export class NavigatorPhone{
 constructor(body){
  const mount=this.mount=new T.Group();mount.name='Телефон · крепление на дефлектор';body.add(mount);
  mount.position.set(-.011,1.008,-.46);mount.rotation.order='YXZ';
  mount.rotation.set(-.19,-.506,0,'YXZ');
  const steel=new T.MeshStandardMaterial({color:0x44484e,roughness:.27,metalness:.71});
  const rubber=new T.MeshStandardMaterial({color:black,roughness:.64,metalness:.02});
  const edge=new T.MeshStandardMaterial({color:0x0d1117,roughness:.26,metalness:.14});
  box(mount,.041,.088,.041,0,-.013,-.039,.009,rubber);
  const shaft=box(mount,.025,.113,.029,-.021,-.077,-.089,.008,steel);
  shaft.rotation.set(-.91,.37,-.43);
  const clampBox=box(mount,.054,.03,.072,-.041,-.115,-.137,.005,rubber);
  clampBox.rotation.set(.16,.51,.1);
  box(mount,.089,.177,.012,0,0,0,.0055,steel);
  box(mount,.088,.176,.009,0,0,.0025,.0044,edge);
  for(const sign of [-1,1]){
   box(mount,.014,.037,.023,sign*.044,-.016,-.001,.005,rubber);
   box(mount,.018,.012,.023,sign*.028,-.087,.001,.004,rubber);
   box(mount,.0019,.019,.004,sign*.0446,.046,0,.0007,steel);
  }
  const screen=this.screen=document.createElement('canvas');
  screen.width=384;screen.height=786;
  const tex=this.tex=new T.CanvasTexture(screen);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
  const mat=new T.MeshBasicMaterial({map:tex,toneMapped:false,color:0xffffff,alphaTest:.5});
  const w=.083,h=.169;
  this.face=piece(mount,new T.PlaneGeometry(w,h),mat,0,0,.0073);
  box(mount,.026,.0044,.001,0,.081,.0076,.00045,edge);
  this.ctx=screen.getContext('2d');this.last=-10;this.lastS=NaN;this.clock=0;
  this.ray=new T.Raycaster();this.projected=new T.Vector2();
  this.mount.visible=false
 }
 hit(x,y,cam){
  if(!this.mount.visible)return false;
  this.ray.setFromCamera(this.projected.set(x/innerWidth*2-1,-y/innerHeight*2+1),cam);
  return this.ray.intersectObject(this.face,false).length>0
 }
 tick(stage,dt){
  const {sim,view,maps}=stage,{car:c,p}=sim;
  const active=view.cockpit&&!!maps;
  this.mount.visible=active;
  if(!active)return;
  this.mount.rotation.z=-clamp(c.lateralAccel,-9,9)*.0009+(c.roll||0)*.056;
  this.mount.rotation.x=-.19-.00056*c.accel-.017*(view.shock||0)*Math.sin(sim.time*62);
  if(this.last>sim.time)this.last=-10;
  if(sim.time-this.last<.065&&Math.abs(this.lastS-p.s)<26&&this.winter===sim.winter)return;
  this.winter=sim.winter;this.lastS=p.s;this.last=sim.time;
  if(this.heading===undefined||view.delay>1||Math.abs(angle(c.heading-this.heading))>1.25)this.heading=c.heading;
  else this.heading+=angle(c.heading-this.heading)*.39;
  this.draw(maps,sim,stage.world);this.tex.needsUpdate=true
 }
 draw(maps,sim,stageWorld){
  const c=sim.car,s=sim.progress,r=sim.route,ctx=this.ctx;
  const port=sim.completed,goal=FINISH;
  const next=port?[goal,'straight','Свободная поездка']:upcomingTurn(s)||[FINISH,'straight','Хранитель Байкала'];
  const remain=Math.max(0,next[0]-s),near=remain<900,velocity=Math.round(Math.abs(c.speed)*3.6);
  const focus=near?next[1]:'straight';
  const scl=1.97-.72*smooth(Math.abs(c.speed),8,31)+.75*(1-smooth(remain,35,180));
  ctx.resetTransform();ctx.clearRect(0,0,384,786);
  ctx.save();shape(ctx,0,0,384,786,33,'#223033');ctx.clip();
  ctx.save();ctx.translate(192,522);ctx.scale(scl,scl*.8);ctx.rotate(-this.heading);ctx.translate(-c.x,-c.z);
  ctx.fillStyle='#135576';for(const path of maps.water)ctx.fill(path,'evenodd');
  for(let i=Math.floor(s/500)-1;i<=Math.floor(s/500)+1;i++){
   const block=maps.grid.get(i);
   if(!block){
    stageWorld?.parts.get(i)?.then(batch=>maps.local(batch,i)).catch(()=>{});
    continue
   }
   ctx.fillStyle='#425254';ctx.fill(block.structures);
   stroke(ctx,block.roads,'#556068',6/scl);stroke(ctx,block.major,'#788086',12/scl)
  }
  const path=new Path2D(),past=new Path2D();
  // Only the ground projection of Route.at is used by this polyline.
  // At 4 m spacing the previous tangent's far sample is the next near one.
  let far=NaN,farX,farZ;
  for(let j=-38;j<=158;j++){
   const l=s+j*4;
   if(l>goal)break;
   let x,z;
   if(l>=0&&l<=r.length&&l<PORT){
    const near=l-2,d=width(l).drive;
    const nx=near===far?farX:r.raw(near),nz=near===far?farZ:r.raw(near,1);
    far=l+2;farX=r.raw(far);farZ=r.raw(far,1);
    const ax=farX-nx,az=farZ-nz,len=Math.hypot(ax,az)||1;
    x=r.raw(l)-az/len*d;z=r.raw(l,1)+ax/len*d
   }else{
    // Keep endpoint extrapolation and the surveyed village approach.
    const a=l>=PORT?approach(r,l):r.at(l,width(l).drive);
    x=a.x;z=a.z
   }
   if(j===0)past.lineTo(x,z);
   (j<0?past:path).lineTo(x,z)
  }
  stroke(ctx,past,'#9b9ba0',23/scl);stroke(ctx,path,'#10231d',39/scl);stroke(ctx,path,'#9adb40',26/scl);
  stroke(ctx,path,'#c2ff48',13/scl);
  for(const station of fuelStops){
   if(Math.abs(station.s-s)>430)continue;
   const way=new Path2D();
   for(const [u,d] of station.path){let v=r.at(u,d);way.lineTo(v.x,v.z)}
   stroke(ctx,way,'#ffc844',10/scl);
   const p=r.at(station.s,station.d);dot(ctx,p.x,p.z,14/scl,'#ffc844')
  }
  ctx.restore();
  // Large symbols stay legible in the rendered cockpit, even on a laptop.
  const cursor=new Path2D('M192 468 L230 555 L192 540 L154 555 Z');
  stroke(ctx,cursor,'#122233',12);stroke(ctx,cursor,'#fff',8);ctx.fillStyle='#278af8';ctx.fill(cursor);
  shape(ctx,0,0,384,175,25,'#101922');
  const arrows={keepLeft:'M78 110V90Q78 81 70 73L31 34 M31 72V34H69',keepRight:'M31 110V90Q31 81 39 73L78 34 M78 72V34H40',straight:'M54 109V45 M25 75L54 44L83 75',right:'M27 109V78Q27 59 45 59H90 M65 34L91 59L65 86',left:'M85 109V78Q85 59 69 59H23 M48 34L22 59L48 86',circle:'M67 112V98A33 33 0 1 0 33 98L29 69 M22 105L29 68L58 87'};
  stroke(ctx,new Path2D(arrows[focus]||arrows.straight),'#c4ff47',14);
  const instruction=port&&remain<14?'На месте':remain<14?'Сейчас':dist(remain);
  line(ctx,125,78,instruction,59,245,'#fff','left',750);
  line(ctx,192,139,near?next[2]:zone(s),34,345,'#e1ecef');
  shape(ctx,0,647,384,139,23,'#111a22');
  line(ctx,21,690,port?'Финиш':dist(FINISH-s),45,203,'#fff','left');
  line(ctx,21,743,'Листвянка',32,210,'#cff479','left');
  line(ctx,368,698,String(velocity),68,113,'#fff','right',700);
  line(ctx,364,748,'км/ч',25,78,'#acbac9','right');
  dot(ctx,320,246,52,'#ea4739');dot(ctx,320,246,42,'#fff');
  line(ctx,320,250,String(limit(s)),50,73,'#161c20','center',800);
  shape(ctx,148,773,88,5,3,'#d4d7de');
  ctx.restore()
 }
}
