const get=id=>document.getElementById(id);

// Keep the credit beside the bottom-aligned speedometer, never above it
// when the desktop has room. On touch screens use the available HUD gaps.
// Measure only after layout changes, not on the render loop.
export function installAuthorLinks(){
 const bar=get('authorLinks'),meter=document.querySelector('.meter');
 const obstacles=[...document.querySelectorAll(
  '#tools,.destination,#map-box,.meter,#lampReadout,#keyCard,#jump,#recoveryHints,#routeAction,#note,#subtitle,'+
  '.steer-pad,.pedal-pad,#footTitle,#footDrive,#footBar,#footRest,#footMove,#arrivalText,#arrivalButtons,#returnEnd'
 )];
 let frame=0;
 function arrange(){
  frame=0;
  if(!bar.offsetWidth)return;
  const edge=getComputedStyle(bar),pad=k=>12+(parseFloat(edge.getPropertyValue('--safe-'+k))||0);
  const W=document.body.clientWidth,w=bar.offsetWidth,h=bar.offsetHeight,l=pad('l'),r=W-pad('r')-w;
  const top=pad('t'),bottom=document.body.clientHeight-pad('b')-h;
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
  if(best){bar.style.left=best[0]+'px';bar.style.top=best[1]+'px'}
 }
 const schedule=()=>{frame||=requestAnimationFrame(arrange)};
 if(typeof ResizeObserver==='function'){
  const observer=new ResizeObserver(schedule);
  for(const node of [document.body,bar,...obstacles])observer.observe(node)
 }
 const mode=new MutationObserver(schedule);
 mode.observe(document.body,{attributes:true,attributeFilter:['class','data-state','data-shore']});
 mode.observe(get('dash'),{attributes:true,attributeFilter:['hidden']});
 addEventListener('resize',schedule);schedule()
}

export function bindFilm(film,change){
 const dialog=get('shoreFilm'),pause=get('shorePause'),skip=get('shoreSkip'),back=get('shoreReturn');
 const titles=get('shoreCredits'),actions=get('shoreActions');
 const show=()=>{dialog.showModal();dialog.focus({preventScroll:true})}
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
 dialog.oncancel=e=>{e.preventDefault();film.stop()};
 dialog.onkeydown=e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  // Focused buttons already activate on keyup, including touch keyboards.
  if(e.code==='Space'&&e.target.tagName==='BUTTON'){e.stopPropagation();return}
  if(e.code==='Escape'||e.code==='Space'&&e.target!==skip&&e.target!==back){
   e.preventDefault();e.stopPropagation();
   if(!e.repeat){
    if(e.code==='Escape')film.stop();
    else toggle()
   }
  }
 };
 let lastMist,lastDusk;
 film.onFrame=(mist,dusk)=>{
  const m=mist.toFixed(3),d=dusk.toFixed(3);
  if(lastMist!==m){lastMist=m;dialog.style.setProperty('--mist',m)}
  if(lastDusk!==d){lastDusk=d;dialog.style.setProperty('--dusk',d)}
 };
 film.onChange=event=>{
  if(event==='begin'){
   document.body.dataset.shore='film';
   if('pointerLockElement' in document)document.addEventListener('mousemove',lockedLook);
   actions.hidden=false;titles.hidden=true;
   film.onFrame(0,0);show()
  }
  if(event==='credits'){
   titles.hidden=false; // Continue the flight; pause and skip remain available, focus stays put.
  }
  if(event==='end'){
   if('pointerLockElement' in document)document.removeEventListener('mousemove',lockedLook);
   dialog.close();delete document.body.dataset.shore;
   get('view').focus({preventScroll:true})
  }
  pause.textContent=film.paused?'Продолжить':'Пауза';
  dialog.classList.toggle('paused',film.paused);
  change(event)
 }
}
