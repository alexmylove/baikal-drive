const get=id=>document.getElementById(id);

// Keep the credit beside the bottom-aligned speedometer, never above it
// when the desktop has room. On touch screens use the available HUD gaps.
// Measure only after layout changes, not on the render loop.
export function installAuthorLinks(){
 const bar=get('authorLinks'),meter=document.querySelector('.meter');
 const obstacles=[...document.querySelectorAll(
  '#tools,.destination,#map-box,.meter,#lampReadout,#keyCard,#jump,#recoveryHints,#routeAction,#note,#subtitle,'+
  '.steer-pad,.pedal-pad,#footTitle,#footDrive,#mobileFootPause,#footBar,#footRest,#footMove,#arrivalText,#arrivalButtons,#returnEnd'
 )];
 let frame=0;
 function arrange(){
  frame=0;
  if(!bar.offsetWidth)return;
  const edge=getComputedStyle(bar),pad=k=>12+(parseFloat(edge.getPropertyValue('--safe-'+k))||0);
  const W=document.body.clientWidth,w=bar.offsetWidth,h=bar.offsetHeight,l=pad('l'),r=W-pad('r')-w;
  const matte=get('approachMatte');
  const crop=matte&&!matte.hidden?(parseFloat(getComputedStyle(matte,'::before').height)||0):0;
  const top=crop+pad('t'),bottom=document.body.clientHeight-crop-pad('b')-h;
  const occupied=obstacles.filter(o=>o.offsetWidth&&getComputedStyle(o).visibility!=='hidden').map(o=>o.getBoundingClientRect());
  const fits=(x,y)=>x>=l&&x<=r&&y>=top&&y<=bottom&&
   !occupied.some(o=>o.right>x-6&&o.left<x+w+6&&o.bottom>y-6&&o.top<y+h+6);
  const desktop=!document.body.classList.contains('touch')&&!document.documentElement.hasAttribute('data-mobile');
  const anchor=desktop&&meter?.offsetWidth?meter.getBoundingClientRect():null;
  let best=null,score=Infinity;
  if(anchor){
   const x=Math.floor(anchor.left-w-14),y=Math.floor(Math.min(bottom,anchor.bottom-h));
   if(fits(x,y))best=[x,y];
  }
  if(!best){
   const xs=[r,...occupied.map(o=>o.left-w-10).sort((a,b)=>b-a),l,(l+r)/2];
   const ys=[bottom,...occupied.map(o=>o.top-h-9).sort((a,b)=>b-a),top,...occupied.map(o=>o.bottom+9)];
   for(const a of xs)for(const b of ys){
    const x=Math.floor(a),y=Math.floor(b);
    if(!fits(x,y))continue;
    // A lower free gap is more important than edge alignment on desktop.
    // Avoid returning to the top of the meter if a side/bottom gap exists.
    const aboveMeter=anchor&&x+w>anchor.left-6&&x<anchor.right+6&&y<anchor.bottom;
    const cost=r-x+(bottom-y)*(desktop?3:1.3)+(aboveMeter?W:0);
    if(cost<score){score=cost;best=[x,y]}
   }
  }
  bar.style.visibility=best?'visible':'hidden';
  if(best){bar.style.left=best[0]+'px';bar.style.top=best[1]+'px';
   bar.style.setProperty('--author-top',best[1]+'px');bar.style.setProperty('--author-height',h+'px')}
 }
 const schedule=()=>{frame||=requestAnimationFrame(arrange)};
 if(typeof ResizeObserver==='function'){
  const observer=new ResizeObserver(schedule);
  for(const node of [document.body,bar,...obstacles])observer.observe(node)
 }
 const mode=new MutationObserver(schedule);
 mode.observe(document.body,{attributes:true,attributeFilter:['class','data-state','data-shore','data-approach']});
 mode.observe(get('dash'),{attributes:true,attributeFilter:['hidden']});
 if(get('approachMatte'))mode.observe(get('approachMatte'),{attributes:true,attributeFilter:['hidden']});
 addEventListener('resize',schedule);schedule()
}

export function bindFilm(film,change,approach){
 const dialog=get('shoreFilm'),pause=get('shorePause'),skip=get('shoreSkip'),back=get('shoreReturn');
 const titles=get('shoreCredits'),actions=get('shoreActions');
 const show=()=>{dialog.showModal();dialog.focus({preventScroll:true})}
 // The safe-area band is part of the actual shot. The entry cue reads this
 // only while seeking the first gull pixel, never along the long flight.
 film.frameWindow=()=>{
  const width=dialog.clientWidth||innerWidth,height=dialog.clientHeight||innerHeight;
  const matte=parseFloat(getComputedStyle(dialog,'::before').height);
  return {width,height,matte:Number.isFinite(matte)?matte:height*.116}
 };
 // The modal owns free mouse motion. A locked mouse reports relative
 // deltas to its lock target instead. Never capture, lock or unlock it here.
 dialog.onpointermove=e=>{
  if(dialog.open&&e.target===dialog&&e.pointerType==='mouse'&&!document.pointerLockElement)
   film.look(e.movementX,e.movementY)
 };
 const lockedLook=e=>{
  if(dialog.open&&document.pointerLockElement===get('view'))film.look(e.movementX,e.movementY)
 };
 // Release the top layer for the existing orientation dialog. A rotation
 // pauses playback, and only the player can resume on return to landscape.
 if(document.documentElement.hasAttribute('data-mobile')){
  const turn=get('turnPhone');
  new MutationObserver(()=>{
   if(!film.active)return;
   if(!turn.hidden&&dialog.open)dialog.close();
   else if(turn.hidden&&!dialog.open)show()
  }).observe(turn,{attributes:true,attributeFilter:['hidden']})
 }
 const toggle=()=>film.pause(!film.paused);
 pause.onclick=toggle;
 skip.onclick=back.onclick=()=>film.stop();
 dialog.oncancel=e=>{e.preventDefault();toggle()};
 dialog.onkeydown=e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  // Focused buttons already activate on keyup, including touch keyboards.
  if(e.code==='Space'&&e.target.tagName==='BUTTON'){e.stopPropagation();return}
  if(e.code==='Escape'||e.code==='Space'&&e.target!==skip&&e.target!==back){
   e.preventDefault();e.stopPropagation();
   if(!e.repeat)toggle()
  }
 };
 const mask=get('shoreCreditMask'),roll=get('shoreRoll'),signature=get('shoreSignature');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const rows=[...roll.children],rowSeconds=2.0;
 let clock=null,maskH=0,rollH=0,lastRow=-1;
 const measure=()=>{
  if(titles.hidden||mask.hidden||!dialog.open)return false;
  const h=mask.clientHeight,r=roll.offsetHeight;
  if(!h||!r)return false;
  const changed=h!==maskH||r!==rollH;maskH=h;rollH=r;return changed
 };
 const reset=(active=false)=>{
  clock=null;lastRow=-1;
  delete dialog.dataset.endcard;delete dialog.dataset.still;
  mask.hidden=false;signature.hidden=back.hidden=true;skip.hidden=false;
  for(const row of rows)row.classList.remove('current');
  roll.style.transform='';dialog.style.setProperty('--matte-off','100%')
 };
 const updateRoll=t=>{
  if(clock===null||mask.hidden)return;
  const age=Math.max(0,t-clock),p=Math.min(1,age/(rows.length*rowSeconds));
  // Use the same scene seconds as the roll. Pause freezes both together.
  if(age<1.8||signature.style.opacity!=='1'){
   const u=reduced.matches?1:Math.min(1,age/1.8);
   signature.style.opacity=String(u*u*(3-2*u));
   signature.inert=u<.3
  }
  if(p<1){
   if(reduced.matches){
    dialog.dataset.still='';const row=Math.min(rows.length-1,Math.floor(age/rowSeconds));
    if(lastRow!==row){if(lastRow>=0)rows[lastRow].classList.remove('current');rows[row].classList.add('current');lastRow=row}
   }else{
    delete dialog.dataset.still;
    if(!rollH||!maskH)measure();
    // Translate only the already measured list. No layout reads per frame.
    roll.style.transform='translate3d(0,'+(maskH-(rollH+maskH)*p).toFixed(2)+'px,0)'
   }
  }else{
   mask.hidden=true;dialog.dataset.endcard='';
  }
 };
 // A paused portrait rotation or window resize still changes the measured
 // roll window. Reproject the same film age; do not advance the credit clock.
 const sizeObserver=new ResizeObserver(()=>{if(measure()&&clock!==null)updateRoll(film.age)});
 sizeObserver.observe(mask);sizeObserver.observe(roll);
 let lastMist,lastDusk,lastMatte;
 film.onFrame=(mist,dusk)=>{
  // The film clock freezes on pause. Slide the existing pair into view
  // once, keeping the final safe insets for every control from frame zero.
  if(film.age<15||lastMatte!=='0%'){
   const t=Math.min(1,film.age/15);
   const offset=t===1?'0%':(100*(1-t*t*(3-2*t))).toFixed(4)+'%';
   if(offset!==lastMatte){lastMatte=offset;dialog.style.setProperty('--matte-off',offset)}
  }
  updateRoll(film.age);
  const m=mist.toFixed(3),d=dusk.toFixed(3);
  if(lastMist!==m){lastMist=m;dialog.style.setProperty('--mist',m)}
  if(lastDusk!==d){lastDusk=d;dialog.style.setProperty('--dusk',d)}
 };
 film.onChange=event=>{
  if(event==='begin'){
   approach?.beginFilm();reset(true);document.body.dataset.shore='film';
   if('pointerLockElement' in document)document.addEventListener('mousemove',lockedLook);
   actions.hidden=false;titles.hidden=true;
   film.onFrame(0,0);show()
  }
  if(event==='credits'){
   clock=film.age;titles.hidden=false;signature.hidden=false;back.hidden=false;
   if(document.activeElement===skip)back.focus({preventScroll:true});
   skip.hidden=true;measure();updateRoll(clock);
  }
  if(event==='end'){
   if('pointerLockElement' in document)document.removeEventListener('mousemove',lockedLook);
   dialog.close();reset();approach?.endFilm();delete document.body.dataset.shore;
   get('view').focus({preventScroll:true})
  }
  pause.textContent=film.paused?'Продолжить':'Пауза';
  dialog.classList.toggle('paused',film.paused);
  change(event)
 }
}
