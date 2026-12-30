import * as T from 'three';
import {clockText} from './trip-clock.js';
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
export function createCard(){
 const card=document.createElement('aside');card.className='bd-ticket';card.hidden=true;card.setAttribute('role','status');card.setAttribute('aria-live','polite');card.setAttribute('aria-atomic','true');
 const h=document.createElement('header'),photo=document.createElement('canvas'),foot=document.createElement('footer'),speed=document.createElement('strong'),where=document.createElement('small'),stamp=document.createElement('small');
 h.textContent='БАЙКАЛ • ФОТОФИКСАЦИЯ';photo.setAttribute('role','img');photo.setAttribute('aria-label','Три вида автомобиля с дорожной камеры и увеличенный фрагмент переднего номера.');foot.append(speed,where,stamp);card.append(h,photo,foot);document.body.append(card);return {card,photo,speed,where,stamp}
}
function photoPixels(raw,w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d'),im=ctx.createImageData(w,h);
 // Daylight exposure is preserved; only the ticket pixels become monochrome.
 // Luma from the existing sRGB frames. RGB components are always identical.
 for(let y=0;y<h;y++)for(let x=0,from=(h-y-1)*w*4,to=y*w*4;x<w;x++,from+=4,to+=4){
  const k=(54*raw[from]+183*raw[from+1]+19*raw[from+2]+128)>>8;
  im.data[to]=im.data[to+1]=im.data[to+2]=k;im.data[to+3]=255;
 }
 ctx.putImageData(im,0,0);return c
}
// All three negatives belong to exactly one physical crossing. No player camera
// mutation, frame-history buffer, stock photo or network request is involved.
export async function shoot(stage,isCurrent,didRender){
 const r=stage.renderer,scene=stage.scene,jet=stage.jet,body=jet.root,inside=stage.view.cockpit;
 const LT=stage.light||{},sun=LT.sun,hemi=LT.hemi,dome=LT.cycle?.dome;
 body.updateWorldMatrix(true,true);
 const plate=body.getObjectByName('OwnerPlate_F'),car=body.getWorldPosition(new T.Vector3()),nose=new T.Vector3(0,0,-1).transformDirection(body.matrixWorld);
 nose.y=0;nose.normalize();
 const side=new T.Vector3(-nose.z,0,nose.x);
 const lightSnapshot={bg:scene.background,env:scene.environmentIntensity,fog:scene.fog?.color.clone(),dome:dome?.visible,hemi:hemi?.intensity,hc:hemi?.color.clone(),sun:sun?.intensity,sc:sun?.color.clone()};
 const front=stage.compact?448:640;
 const specs=[
  [front,Math.round(front*.67),7.8,1.05,2.25,28,.76],
  [Math.round(front*.52),Math.round(front*.30),13.3,-4.4,4.6,35,.58],
  [Math.round(front*.52),Math.round(front*.30),-8.3,4.6,2.7,34,.72]
 ];
 const targets=[],reads=[],old=r.getRenderTarget(),oldFace=r.getActiveCubeFace?.()||0,oldMip=r.getActiveMipmapLevel?.()||0,
 oldAuto=r.shadowMap.autoUpdate,oldNeeds=r.shadowMap.needsUpdate,oldClear=r.autoClear;
 let crop=null;
 try{
  try {
   if(inside)jet.setCockpit(false);
   r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=false;r.autoClear=true;
   // Daylight fill for readable evidence even on the night route. Reuse
   // the existing lights; don't change the solar clock or the main camera.
   if(dome)dome.visible=false;scene.background=new T.Color(0xc3d6e5);scene.environmentIntensity=Math.max(1,scene.environmentIntensity??1);scene.fog?.color.setHex(0xc5d5de);
   if(hemi){hemi.intensity=Math.max(1.42,hemi.intensity);hemi.color.setHex(0xf1f6ff)}
   if(sun){sun.intensity=Math.max(1.6,sun.intensity);sun.color.setHex(0xfff0dc)}
   for(let i=0;i<specs.length;i++){
    const [w,h,f,s,high,fov,look]=specs[i],cam=new T.PerspectiveCamera(fov,w/h,.18,310);
    cam.position.copy(car).addScaledVector(nose,f).addScaledVector(side,s);cam.position.y=car.y+high;cam.lookAt(car.x,car.y+look,car.z);cam.updateMatrixWorld(true);
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace,depthBuffer:true}),raw=new Uint8Array(w*h*4);
    targets.push(target);r.setRenderTarget(target);r.clear();r.render(scene,cam);didRender();
    if(i===0&&plate){
     plate.updateWorldMatrix(true,false);const pts=[[-.259,-.056],[-.259,.056],[.259,-.056],[.259,.056]].map(([x,y])=>new T.Vector3(x,y,0).applyMatrix4(plate.matrixWorld).project(cam));
     const xs=pts.map(p=>(p.x*.5+.5)*w),ys=pts.map(p=>(.5-p.y*.5)*h);
     const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
     const cw=(x1-x0)*1.48,ch=(y1-y0)*1.75;
     if(cw>=5&&ch>=3&&x0>=0&&x1<w&&y0>=0&&y1<h)crop={x:clamp((x0+x1-cw)/2,0,w-cw),y:clamp((y0+y1-ch)/2,0,h-ch),w:cw,h:ch};
    }
    const job=r.readRenderTargetPixelsAsync?r.readRenderTargetPixelsAsync(target,0,0,w,h,raw):r.readRenderTargetPixels(target,0,0,w,h,raw);
    reads.push(Promise.resolve(job).then(()=>({raw,w,h})));
   }
  }finally{
   r.setRenderTarget(old,oldFace,oldMip);r.shadowMap.autoUpdate=oldAuto;r.shadowMap.needsUpdate=oldNeeds;r.autoClear=oldClear;
   scene.background=lightSnapshot.bg;scene.environmentIntensity=lightSnapshot.env;if(dome)dome.visible=lightSnapshot.dome;
   if(lightSnapshot.fog)scene.fog?.color.copy(lightSnapshot.fog);if(hemi){hemi.intensity=lightSnapshot.hemi;hemi.color.copy(lightSnapshot.hc)}if(sun){sun.intensity=lightSnapshot.sun;sun.color.copy(lightSnapshot.sc)}
   if(inside)jet.setCockpit(true)
  }
  const pixels=await Promise.all(reads);return isCurrent()?{photos:pixels.map(f=>photoPixels(f.raw,f.w,f.h)),crop}:null
 }finally{for(const t of targets)t.dispose()}
}
export function display(ui,roll,event){
 const [main,a,b]=roll.photos,c=ui.photo,g=c.getContext('2d');const gap=4,x=main.width+gap,side=a.width;
 c.width=x+side;c.height=main.height;g.fillStyle='#202020';g.fillRect(0,0,c.width,c.height);g.drawImage(main,0,0);
 const sh=Math.min(a.height,Math.floor(c.height*.365)),last=2*(sh+gap);
 g.drawImage(a,x,0,side,sh);g.drawImage(b,x,sh+gap,side,sh);
 if(roll.crop){const p=roll.crop,hh=c.height-last,scale=Math.min(side/p.w,hh/p.h),ww=p.w*scale,ht=p.h*scale;g.drawImage(main,p.x,p.y,p.w,p.h,x+(side-ww)/2,last+(hh-ht)/2,ww,ht)}
 else {g.fillStyle='#e4e4e4';g.font='16px system-ui';g.fillText('Номер вне кадра',x+8,last+24)}
 ui.speed.textContent=event.kph+' км/ч при ограничении '+event.posted;
 ui.where.textContent=event.site.name;ui.stamp.textContent=clockText(event.minute)+' · Штраф 500 ₽';
 ui.card.hidden=false
}
