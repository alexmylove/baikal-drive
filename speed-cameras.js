import * as T from 'three';
import {width} from './route.js';
import {shoot,createCard,display} from './ticket-gallery.js';
import {sites} from './speed-camera-data.js';
import {visualOnly} from './road-camera-markers.js';
const mountedSites=[...sites,...visualOnly];
import {Gate} from './speed-camera-gate.js';

const temp=new T.Object3D(),white=new T.Color();
function installCSS(){if(document.getElementById('bd-ticket-style'))return;const el=document.createElement('link');el.id='bd-ticket-style';el.rel='stylesheet';el.href=new URL('./speed-cameras.css?v=r23-rc1',import.meta.url);document.head.append(el)}
export class SpeedCameras{
 constructor(stage){
  this.stage=stage;this.gate=new Gate(sites);this.serial=0;this.ticketed=0;this.frames=0;this.busy=false;this.lastProp=NaN;
  this.geo=new T.BoxGeometry();this.mat=new T.MeshStandardMaterial({roughness:.82,metalness:.15});this.nodes=new Map();installCSS();
  this.onLoss=()=>this.discontinuity();this.onHide=()=>{if(document.hidden)this.discontinuity()};stage.renderer.domElement.addEventListener('webglcontextlost',this.onLoss);document.addEventListener('visibilitychange',this.onHide);
 }
 discontinuity(){this.gate.clear();this.serial++;if(this.ui)this.ui.card.hidden=true;clearTimeout(this.timer)}
 // One batched mesh per physical pole, no frame work for distant poles. The actual
 // registry position may be a carriageway centre: move the prop, not the station, outside the lane.
 mount(site){
  const sim=this.stage.sim,r=sim.route,w=width(site.s),outer=w.tract?w.center-w.back/2:w.l;
  const lateral=site.d<(outer+w.r)/2?Math.min(site.d,outer-.85):Math.max(site.d,w.r+.85);
  const a=r.at(site.s,lateral),base=r.surface(a.x,a.z,undefined,site.s).height;
  return {x:a.x,y:Number.isFinite(base)?base:a.y,z:a.z,h:a.h,d:lateral}
 }
 props(s){
  if(Number.isFinite(this.lastProp)&&Math.abs(s-this.lastProp)<35)return;this.lastProp=s;
  for(const site of mountedSites){let entry=this.nodes.get(site.id);
   if(Math.abs(s-site.s)>210){if(entry)entry.visible=false;continue}
   if(entry){entry.visible=true;continue}
   const a=this.mount(site),sign=site.d<0?1:-1,m=new T.InstancedMesh(this.geo,this.mat,5);
   const cube=(i,x,y,z,sx,sy,sz,color)=>{temp.position.set(x,y,z);temp.rotation.set(0,0,0);temp.scale.set(sx,sy,sz);temp.updateMatrix();m.setMatrixAt(i,temp.matrix);m.setColorAt(i,white.setHex(color))};
   cube(0,0,2.7,0,.115,5.4,.115,0x697077);cube(1,sign*.39,5.22,0,.8,.10,.13,0x848a8f);cube(2,sign*.72,5.12,0,.36,.25,.49,0xc3c6c6);cube(3,sign*.72,5.12,.25,.26,.18,.025,0x242a2d);cube(4,sign*.72,5.12,-.25,.26,.18,.025,0x272b2c);
   m.name='BD059 · '+site.id;m.position.set(a.x,a.y,a.z);m.rotation.y=-a.h;m.computeBoundingSphere();this.stage.scene.add(m);this.nodes.set(site.id,m);
  }
 }
 tick(playing){
  const sim=this.stage.sim;this.props(sim.p.s);
  const e=this.gate.sample(sim,playing&&!this.stage.walk.active);if(!e||document.hidden)return;
  this.ticketed++;window.dispatchEvent(new CustomEvent('baikal:speed-fine',{detail:{site:e.site.id}}));if(this.busy)return;this.capture(e).catch(err=>{console.warn('Игровая камера: кадр пропущен',err?.message||err)});
 }
 async capture(ev){
  const serial=this.serial,stage=this.stage;
  if(stage.renderer.getContext().isContextLost())return;this.busy=true;
  const valid=()=>serial===this.serial&&!document.hidden&&document.body.dataset.state==='play';
  try{
   const roll=await shoot(stage,valid,()=>this.frames++);
   if(!roll||!valid())return;const ui=this.ui??=createCard();
   display(ui,roll,ev);clearTimeout(this.timer);this.timer=setTimeout(()=>{ui.card.hidden=true},8500);
  }finally{this.busy=false}
 }
 dispose(){this.discontinuity();this.stage.renderer.domElement.removeEventListener('webglcontextlost',this.onLoss);document.removeEventListener('visibilitychange',this.onHide);for(const n of this.nodes.values()){n.removeFromParent();n.dispose()}this.geo.dispose();this.mat.dispose();this.ui?.card.remove()}
}
