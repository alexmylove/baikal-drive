import {setHistoryItems} from './history-tags.js';
import {HistoryPicker} from './history-pick.js';
let catalogue,job;
// The guide is optional but an initial transient fetch failure must not silently
// remove the entire directory for a trip. A healthy request remains one fetch.
async function readHistory(retry){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),retry?2500:5000);
 try{
 const r=await fetch(new URL('heritage.json?v=r296-integrated',import.meta.url),retry?{signal:controller.signal,cache:'reload'}:{signal:controller.signal});
 if(!r.ok){const e=Error('HTTP '+r.status);e.historyNoRetry=!(r.status===408||r.status>=500);throw e}
 const data=await r.json();if(data?.version!==1||!Array.isArray(data.items))throw Error('Неизвестный каталог');
 return data.items.filter(x=>x.id&&x.title&&x.text&&Number.isFinite(x.routeM))
 }finally{clearTimeout(timer)}
}
export function loadHistory(){return job??=(async()=>{
 let rows;
 try{rows=await readHistory(false)}catch(e){
  if(e?.historyNoRetry)throw e;
  await new Promise(resolve=>setTimeout(resolve,150));rows=await readHistory(true)
 }
 catalogue=new Map(rows.map(x=>[x.id,x]));setHistoryItems(rows)
})().catch(e=>{console.warn('Исторический гид временно недоступен:',e);catalogue=new Map();setHistoryItems([]);job=null})}
function el(type,cls,text){const n=document.createElement(type);if(cls)n.className=cls;if(text)n.textContent=text;return n}
// Keep short Russian linking words with their following word in article copy.
// Do not change catalogue text, pre-existing nonbreaking spaces, captions or links.
function articleText(s){return s.replace(/(?<![\p{L}\p{N}\-−‑–—])(?:а|без|в|во|для|до|за|и|из|к|ко|на|над|не|но|о|об|обо|от|по|под|при|про|с|со|у)( +)(?=\S)/giu,m=>m.replace(/ /g,'\u00a0'))}
function url(raw,local=false){try{if(!raw)return null;const u=new URL(raw,import.meta.url);
 if(local)return u.origin===location.origin&&u.pathname.startsWith(new URL('assets/history/',import.meta.url).pathname)?u.href:null;
 return u.protocol==='https:'||u.protocol==='http:'?u.href:null
}catch{return null}}
function link(parent,label,raw){const href=url(raw);if(!href)return;const a=el('a',null,label);a.href=href;a.target='_blank';a.rel='noopener noreferrer';parent.append(a);return a}
function icon(kind){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');svg.setAttribute('viewBox',kind==='close'?'0 0 16 16':'0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');if(kind==='close'){path.setAttribute('fill','currentColor');path.setAttribute('d','M7 0h2v7h7v2H9v7H7V9H0V7h7Z')}else{path.setAttribute('d','M4 20 19 5M5 5h14v14');path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','2')}svg.setAttribute('class','history-icon icon-'+kind);svg.append(path);return svg}
const ruDate=new Intl.DateTimeFormat('ru-RU',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});
function dateLabel(raw){
 const s=String(raw||'').trim().replace(/\u00a0/g,' ');let m=s.match(/^(\d{4}-\d\d-\d\d)(?:[ T].*)?$/);
 const ru=d=>Number.isNaN(+d)?s:ruDate.format(d).replace(/\sг\.$/,'');
 if(m)return ru(new Date(m[1]+'T12:00:00Z'));if(/^\d{4}-\d\d$/.test(s))return new Intl.DateTimeFormat('ru-RU',{year:'numeric',month:'long',timeZone:'UTC'}).format(new Date(s+'-15T12:00:00Z')).replace(/\sг\.$/,'');
 if(m=s.match(/^(\d{3}0)s$/i))return m[1]+'-е годы';if(m=s.match(/^between (\d{4}) and (\d{4})$/i))return m[1]+'–'+m[2]+' годы';
 if(m=s.match(/^(\d{1,2})(?:th|st|nd|rd) century$/i)){const roman=['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX','XXI'];return (roman[+m[1]]||m[1])+' век'}
 if(m=s.match(/^before (\d{4})$/i))return 'до '+m[1]+' года';
 if(m=s.match(/^early (\d{3}0)(?:-е годы|s)$/i))return 'начало '+m[1]+'-х годов';
 if(m=s.match(/^(\d{1,2}\s+[а-яё]+\s+\d{4})\s+\(.*original upload date.*\)$/i))return m[1];
 if(m=s.match(/^(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})(?:,\s*\d{2}:\d{2}:\d{2})?(?:\s*\((original upload date)\))?$/i)){
  const months=['january','february','march','april','may','june','july','august','september','october','november','december'];return (m[4]?'Опубликовано: ':'')+ru(new Date(Date.UTC(+m[3],months.indexOf(m[2].toLowerCase()),+m[1],12)))}
 if(m=s.match(/^taken on\s+([^,]+)(?:,.*)?$/i))return ru(new Date(m[1]+' 12:00:00 GMT'));return s
}
function wikiCredit(parent,f){
 if(!f.url?.startsWith('https://wikimapia.org/'))return;
 parent.append(document.createTextNode(' · '));link(parent,'Wikimapia.org','https://wikimapia.org/')
}
function credit(f){let a=(f.author||'').trim();if(f.url?.startsWith('https://wikimapia.org/'))a=a.replace(' / Wikimapia.org','');if(!a||/unknown\s*author|author\s*unknown|неизвестн.{0,8}автор|автор.{0,8}неизвест/i.test(a))return 'Автор неизвестен';return 'Фото: '+a}
function licenseName(s){return /^public domain$/i.test(s||'')?'Общественное достояние':s||''}
function cardDOM(){
 const d=el('dialog','history-card');d.id='history-card';d.setAttribute('aria-labelledby','history-title');d.setAttribute('aria-describedby','history-text');
 const close=el('button','history-close');close.append(icon('close'),el('span',null,'Закрыть'));close.type='button';close.setAttribute('aria-label','Закрыть справку'); const actions=el('div','history-actions');actions.tabIndex=-1;actions.append(close);
 const pan=el('article','history-page'),title=el('h3','history-title'),body=el('div','history-text'),fig=el('figure','history-figure'),frame=el('div','history-photo-frame'),img=new Image(),caption=el('figcaption','history-caption'),pager=el('div','history-pager'),ref=el('a','history-photo-ref'),src=el('details','history-sources'),sum=el('summary',null,'Источники и фотографии'),list=el('ul'),prev=el('button'),next=el('button'),count=el('span');
 title.id='history-title';body.id='history-text';pan.tabIndex=0;pan.setAttribute('aria-labelledby',title.id);img.loading='lazy';img.decoding='async';prev.type=next.type='button';prev.setAttribute('aria-label','Предыдущая фотография');next.setAttribute('aria-label','Следующая фотография');
 prev.append(icon('prev'));next.append(icon('next'));pager.append(prev,count,next);src.append(sum,list);img.draggable=false;frame.append(img);fig.append(frame,pager,caption);count.setAttribute('aria-live','polite');count.setAttribute('aria-atomic','true');ref.append(el('span',null,'Фото на сайте источника'),icon('external'));ref.target='_blank';ref.rel='noopener noreferrer';ref.hidden=true;pan.append(title,body,fig,ref,src);d.append(actions,pan);document.body.append(d);
 return {d,pan,close,title,body,fig,frame,img,caption,pager,ref,src,list,prev,next,count}
}
export class HistoricalGuide{
 constructor(stage,hooks){
  this.stage=stage;this.hooks=hooks;this.canvas=stage.renderer.domElement;this.active=null;this.lastPick=-Infinity;this.inside=false;
  this.points=new Map();this.serial=0;this.picker=new HistoryPicker(stage,catalogue||new Map());this.ui=cardDOM();
  this.tip=el('div','history-tip');this.tip.hidden=true;this.tip.setAttribute('aria-hidden','true');document.body.append(this.tip);
  const c=this.canvas,u=this.ui;
  c.addEventListener('pointermove',e=>{
   const p=this.points.get(e.pointerId);
   if(p&&Math.hypot(e.clientX-p.x,e.clientY-p.y)>5){p.cancel=true;this.setActive(null);this.cancelQuery()}
   if(e.pointerType==='mouse'&&!e.buttons&&this.eligible()){this.updatePoint(e);this.inside=true}
  });
  c.addEventListener('pointerleave',e=>{this.inside=false;if(e.pointerType==='touch')return;this.setActive(null);if(!this.press&&!this.picker.query?.ticket)this.cancelQuery()});
  c.addEventListener('pointerdown',e=>{
   if(!this.eligible()||e.button!==0)return;
   this.press=null;this.updatePoint(e);this.inside=e.pointerType==='mouse';
   this.points.set(e.pointerId,{x:e.clientX,y:e.clientY,t:performance.now(),cancel:!e.isPrimary||this.points.size>0});
   if(this.points.size>1)for(const p of this.points.values())p.cancel=true;
   this.cancelQuery()
  });
  c.addEventListener('pointerup',e=>{
   const p=this.points.get(e.pointerId);this.points.delete(e.pointerId);
   if(!p||p.cancel||e.button!==0||Math.hypot(e.clientX-p.x,e.clientY-p.y)>5||performance.now()-p.t>650||!this.eligible())return;
   if(stage.view.cockpit&&stage.phone?.hit(e.clientX,e.clientY,stage.camera))return;
   this.updatePoint(e);this.press={x:e.clientX,y:e.clientY};this.inside=e.pointerType==='mouse';
   this.cancelQuery();this.lastPick=-Infinity
  });
  for(const name of ['pointercancel','lostpointercapture'])c.addEventListener(name,e=>{if(this.points.delete(e.pointerId)){this.press=null;this.cancelQuery();this.setActive(null)}});
  // A second finger on a pedal or wheel is for driving, never for opening a card.
  document.addEventListener('pointerdown',e=>{
   if(this.press||this.picker.query?.ticket){this.press=null;this.cancelQuery()}
   if(e.pointerType==='touch'&&!e.isPrimary)for(const p of this.points.values())p.cancel=true
  },true);
  let closeTouch=null;u.close.addEventListener('pointerdown',e=>{closeTouch=e.pointerType==='touch'&&e.isPrimary?{id:e.pointerId,x:e.clientX,y:e.clientY}:null});u.close.addEventListener('pointercancel',()=>{closeTouch=null});u.close.addEventListener('pointerup',e=>{const p=closeTouch;closeTouch=null;if(p?.id===e.pointerId&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<8){e.preventDefault();
    // Closing on a touch release can redirect the following compatibility click
    // to the driving HUD below the vanished dialog. Consume only this touch.
    const sameSpot=next=>Math.hypot(next.clientX-e.clientX,next.clientY-e.clientY)<12;
    // The compatibility mousedown precedes click and would move focus to the HUD.
    const guard=next=>{if(sameSpot(next)){next.preventDefault();next.stopImmediatePropagation()}};
    let timer;const clean=()=>{clearTimeout(timer);document.removeEventListener('mousedown',guard,true);document.removeEventListener('click',eat,true);document.removeEventListener('pointerdown',clean,true)};
    const eat=next=>{guard(next);clean()};
    document.addEventListener('mousedown',guard,true);
    document.addEventListener('click',eat,true);document.addEventListener('pointerdown',clean,true);timer=setTimeout(clean,550);this.close()}});u.close.addEventListener('click',()=>this.close());u.d.addEventListener('cancel',e=>{e.preventDefault();this.close()});
  u.d.addEventListener('click',e=>{if(e.target===u.d&&e.clientX>=0){const box=u.d.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)this.close()}});
  u.d.addEventListener('keydown',e=>{e.stopPropagation();if(e.code==='Escape'){e.preventDefault();this.close()}else if(!u.pager.hidden&&['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();this.photo(e.code==='ArrowRight'?1:-1)}});
  // The dialog can appear under a stationary pointer. Arm close hover only after actual mouse movement.
  u.d.addEventListener('pointermove',e=>{if(e.isTrusted&&e.pointerType!=='touch'&&(e.movementX||e.movementY)&&!u.d.hasAttribute('data-close-hover-ready'))u.d.setAttribute('data-close-hover-ready','')});
  u.prev.onclick=()=>this.photo(-1);u.next.onclick=()=>this.photo(1);
  let swipe=null;u.frame.addEventListener('pointerdown',e=>{swipe=!u.pager.hidden&&e.isPrimary&&e.pointerType!=='mouse'?{id:e.pointerId,x:e.clientX,y:e.clientY}:null});u.frame.addEventListener('pointerup',e=>{if(!swipe||swipe.id!==e.pointerId)return;const x=e.clientX-swipe.x,y=e.clientY-swipe.y;swipe=null;if(Math.abs(x)>42&&Math.abs(x)>Math.abs(y)*1.5)this.photo(x<0?1:-1)});u.frame.addEventListener('pointercancel',()=>{swipe=null});
  this.directory()
 }
 directory(){
  const map=document.querySelector('#mapPage');if(!map||!this.picker.items.size)return;
  const area=el('details','history-directory'),summary=el('summary',null,'Исторические места по пути'),list=el('div','history-directory-list');
  for(const a of [...this.picker.items.values()].sort((a,b)=>a.routeM-b.routeM)){
   const b=el('button');b.type='button';b.dataset.historyId=a.id;const title=el('span',null,a.title);if(!a.bind)title.append(el('small','history-map-only','Только на карте'));b.append(title,el('small',null,(a.routeM/1000).toLocaleString('ru-RU',{maximumFractionDigits:1})+' км'));b.onclick=()=>{this.returnButton=b;this.open(a.id,true)};list.append(b)
  }area.append(summary,list);map.append(area)
 }
 updatePoint(e){const delta=Math.hypot((this.x??e.clientX)-e.clientX,(this.y??e.clientY)-e.clientY);if(delta>3){if(!this.picker.query?.ticket)this.cancelQuery();this.setActive(null)}this.x=e.clientX;this.y=e.clientY}
 cancelQuery(){this.serial++;if(this.picker.query)this.picker.query.stale=true}
 eligible(){return ['play','walk'].includes(this.hooks.mode())&&this.hooks.available()&&!document.hidden}
 setActive(id){
  if(this.active===id)return;this.active=id;
  this.canvas.classList.toggle('history-target',!!id);
  if(id&&this.inside){this.tip.textContent='Открыть справку ↗';this.tip.hidden=false}
  else this.tip.hidden=true
 }
 modeChanged(mode){
  if(mode==='history')return;
  this.press=null;this.points.clear();this.cancelQuery();this.inside=false;this.setActive(null);
  if(this.ui.d.open){this.ui.d.close();this.entry=null}
 }
 draw(r,cam,tex){
  const pk=this.picker;pk.poll(r);if(!this.eligible()||(!this.inside&&!this.press)||this.points.size){
   if(!this.ui.d.open)this.setActive(null);return
  }
  const now=performance.now(),ticket=this.press;
  // No work on idle touch devices. Desktop checks a stationary pointer again
  // as the camera moves, not every frame or pointermove.
  if(!pk.query&&(ticket||now-this.lastPick>=120)){
   // A released click owns its coordinates through the asynchronous depth
   // check. Subsequent hover motion may neither retarget nor cancel it.
   this.lastPick=now;this.press=null;const serial=this.serial,hit=pk.hit(cam,ticket?.x??this.x,ticket?.y??this.y);
   if(!hit){this.setActive(null)}else pk.probe(r,cam,tex,hit,visible=>{
    if(serial!==this.serial||!this.eligible()||(!ticket&&!this.inside))return;
    if(!visible){this.setActive(null);return}
    this.setActive(hit.id);
    // Only the confirmed, depth-visible release can carry its actual world
    // point into the synchronous mode change. Map/hover/manual opens cannot.
    if(ticket){this.worldReadHit=hit;try{this.open(hit.id)}finally{this.worldReadHit=null}}
   })
   if(ticket&&pk.query)pk.query.ticket=true
  }
  if(this.active&&this.eligible()){
    pk.outline(r,cam,tex,this.active);this.tip.style.left=Math.max(8,Math.min(innerWidth-this.tip.offsetWidth-8,this.x+16))+'px';
    this.tip.style.top=Math.max(8,Math.min(innerHeight-this.tip.offsetHeight-8,this.y+20))+'px'
  }
 }
 open(id,fromMap=false){
  const item=this.picker.items.get(id);if(!item||(fromMap?this.hooks.mode()!=='map':(!this.eligible()||!item.bind)))return;
  this.previous=this.hooks.mode();this.entry=item;this.photoIndex=0;
  const u=this.ui;u.title.textContent=item.title;
  u.body.replaceChildren(...item.text.trim().split(/\n\s*\n/).map(s=>el('p',null,articleText(s.trim()))));u.list.replaceChildren();u.src.open=false;
  for(const s of item.sources||[]){const node=el('li');if(link(node,s.title||'Исторический источник',s.url))u.list.append(node)}
  for(const f of item.photos||[]){const node=el('li');node.append(document.createTextNode(credit(f)+'. '));link(node,f.caption||'Страница фотографии',f.url);if(f.license){node.append(document.createTextNode(' · '));if(!link(node,licenseName(f.license),f.licenseUrl))node.append(document.createTextNode(licenseName(f.license)))}wikiCredit(node,f);if(f.modification)node.append(document.createTextNode('. '+f.modification));u.list.append(node)}
  u.src.hidden=!u.list.childElementCount;
  this.setActive(null);this.inside=false;this.press=null;this.points.clear();this.cancelQuery();
  this.hooks.modeTo('history');this.photo(0);u.d.removeAttribute('data-close-hover-ready');u.d.showModal();u.pan.scrollTop=0;u.pan.focus({preventScroll:true})
 }
 photo(step){
  if(!this.entry)return;const u=this.ui,photos=(this.entry.photos||[]).filter(f=>url(f.src,true));
  u.fig.hidden=!photos.length;u.pager.hidden=photos.length<2;const ref=this.entry.photoReference,href=ref?.status==='external-reference-only'?url(ref.url):null;const duplicate=photos.some(f=>url(f.url)===href);u.ref.hidden=!href||duplicate;u.ref.firstElementChild.textContent=ref?.label||(photos.length?'Ещё фото у источника':'Фото на сайте источника');if(href){u.ref.href=href;u.ref.title=ref.title||'Перейти к оригиналу'}else u.ref.removeAttribute('href');if(!photos.length){u.img.removeAttribute('src');return}
  this.photoIndex=(this.photoIndex+step+photos.length)%photos.length;const f=photos[this.photoIndex];
  u.img.hidden=false;u.frame.setAttribute('aria-busy','true');u.img.onload=()=>u.frame.setAttribute('aria-busy','false');u.img.onerror=()=>{u.frame.setAttribute('aria-busy','false');u.img.hidden=true;u.caption.replaceChildren(el('span','history-image-name','Фотография не загрузилась.'));const by=el('span','history-credit');if(link(by,'Открыть оригинал фотографии ↗',f.url))u.caption.append(by)};
  u.img.alt=f.caption||this.entry.title;u.img.src=url(f.src,true);if(u.img.complete&&u.img.naturalWidth)u.frame.setAttribute('aria-busy','false');const desc=el('span','history-image-name',f.caption||this.entry.title),by=el('span','history-credit',[credit(f),dateLabel(f.date)].filter(Boolean).join(' · '));if(f.license){by.append(document.createTextNode(' · '));if(!link(by,licenseName(f.license),f.licenseUrl))by.append(document.createTextNode(licenseName(f.license)))}wikiCredit(by,f);if(url(f.url)){by.append(document.createTextNode(' · '));const original=link(by,'Оригинал ↗',f.url);original?.setAttribute('aria-label','Открыть оригинал фотографии: '+(f.caption||this.entry.title))}u.caption.replaceChildren(desc,by);
  u.count.textContent=(this.photoIndex+1)+' / '+photos.length;u.count.setAttribute('aria-label','Фотография '+(this.photoIndex+1)+' из '+photos.length)
 }
 close(){
  if(!this.entry)return;const mode=this.previous,u=this.ui;u.d.close();u.img.removeAttribute('src');this.entry=null;
  this.hooks.modeTo(mode);this.hooks.reset();if(mode==='map'&&this.returnButton)this.returnButton.focus({preventScroll:true});else this.canvas.focus({preventScroll:true});this.returnButton=null;
  if(document.hidden&&mode==='play')document.dispatchEvent(new Event('visibilitychange'))
 }
}
