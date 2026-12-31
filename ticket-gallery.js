import {clockText} from './trip-clock.js';
const rubles=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:0});
import {grayRows} from './ticket-pixels.js';
export function createCard(){
 const card=document.createElement('aside');card.className='bd-ticket';card.hidden=true;card.setAttribute('role','status');card.setAttribute('aria-live','polite');card.setAttribute('aria-atomic','true');
 const h=document.createElement('header'),photo=document.createElement('canvas'),foot=document.createElement('footer'),speed=document.createElement('strong'),where=document.createElement('small'),stamp=document.createElement('small');
 h.textContent='БАЙКАЛ • ФОТОФИКСАЦИЯ';photo.setAttribute('role','img');photo.setAttribute('aria-label','Виды автомобиля с дорожной камеры и увеличенный фрагмент переднего номера.');foot.append(speed,where,stamp);card.append(h,photo,foot);document.body.append(card);return {card,photo,speed,where,stamp}
}
export function beginPixels(raw,w,h){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d'),image=ctx.createImageData(w,h);
 return {raw,w,h,canvas,ctx,image,row:0}
}
export function pixelStep(p){
 // ~15k pixels maximum per invocation at High. Return to gameplay
 // instead of processing the entire gallery in the readback callback.
 p.row=grayRows(p.raw,p.image.data,p.w,p.h,p.row,28);
 if(p.row<p.h)return null;
 p.ctx.putImageData(p.image,0,0);return p.canvas
}
function missing(g,x,y,w,h,pending=false){
 g.fillStyle='#252525';g.fillRect(x,y,w,h);g.fillStyle='#c9c9c9';g.font=Math.min(16,w/12)+'px system-ui';g.textAlign='center';g.fillText(pending?'Кадр готовится…':'Кадр недоступен',x+w/2,y+h/2);g.textAlign='left'
}
// Keep the supplementary camera images whole and undistorted inside their
// existing cells. The black margins are deliberate; no source crop or render.
function sideFrame(g,image,x,y,w,h,pending){
 const iw=image?.width,ih=image?.height;
 if(!Number.isFinite(iw)||!Number.isFinite(ih)||iw<=0||ih<=0)return missing(g,x,y,w,h,pending);
 const scale=Math.min(w/iw,h/ih),pw=iw*scale,ph=ih*scale;
 g.drawImage(image,x+(w-pw)/2,y+(h-ph)/2,pw,ph)
}
export function display(ui,roll,event){
 const [main,a,b]=roll.photos,c=ui.photo,g=c.getContext('2d');const gap=4,[W,H]=roll.sizes[0],x=W+gap,side=roll.sizes[1][0];
 c.width=x+side;c.height=H;g.fillStyle='#202020';g.fillRect(0,0,c.width,c.height);
 if(!main&&!a&&!b){
  // One honest status while the evidence pipeline is working, rather than a
  // wall of four identical empty cells. Preserve the actual fine details.
  c.height=Math.round(W*.16);missing(g,0,0,c.width,c.height,roll.workerPending)
 }else{
 if(main)g.drawImage(main,0,0,W,H);else missing(g,0,0,W,H,roll.workerPending);
 const sh=Math.min(roll.sizes[1][1],Math.floor(c.height*.365)),last=2*(sh+gap);
 sideFrame(g,a,x,0,side,sh,roll.workerPending);
 sideFrame(g,b,x,sh+gap,side,sh,roll.workerPending);
 const plateFrame=roll.photos[roll.cropIndex??0];
 if(plateFrame&&roll.crop){const p=roll.crop,hh=c.height-last,scale=Math.min(side/p.w,hh/p.h),ww=p.w*scale,ht=p.h*scale;g.drawImage(plateFrame,p.x,p.y,p.w,p.h,x+(side-ww)/2,last+(hh-ht)/2,ww,ht)}
 else missing(g,x,last,side,c.height-last,roll.workerPending);
 }
 ui.speed.textContent=event.kph+' км/ч при ограничении '+event.posted;
 ui.where.textContent=event.site.name;ui.stamp.textContent=clockText(event.minute)+' · Штраф '+rubles.format(event.amount)+' ₽';
 ui.card.hidden=false
}
