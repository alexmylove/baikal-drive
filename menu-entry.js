// The menu plate was rendered from Jetta-Detail at 252 px/m, 1200×400.
// Source X points aft, Z points left. driver-jetta rotates it -90° about Y
// and adds .1075 m aft to put the physics origin between the axles.
const rad=Math.PI/180,frame=()=>new Promise(requestAnimationFrame);
const smooth=x=>x*x*(3-2*x);
const by=id=>document.getElementById(id);
const reduce=matchMedia('(prefers-reduced-motion: reduce)');

function sample(){
 const car=by('menuArt').querySelector('.sedan'),box=car.getBoundingClientRect();
 const canvas=by('view').getBoundingClientRect();
 const m=new DOMMatrixReadOnly(getComputedStyle(car).transform);
 const angle=Math.atan2(m.b,m.a);
 // Remove the rotation's contribution to the axis-aligned DOM bounds.
 const width=box.width/(Math.abs(Math.cos(angle))+Math.abs(Math.sin(angle))/3);
 if(!(width>0&&canvas.width&&canvas.height))return null;
 return {angle,width,height:canvas.height,contact:box.bottom-by('menuArt').getBoundingClientRect().top,
  x:2*(box.left+box.width/2-canvas.left)/canvas.width-1,
  y:1-2*(box.top+box.height/2-canvas.top)/canvas.height};
}

// Called AFTER DriverCamera.update, BEFORE visibility, lighting and rendering.
// Each call starts with the actual current chase rig. No simulation writes.
export function matchCamera(stage,plate,t){
 if(t>=1)return;
 const cam=stage.camera,root=stage.jet.root,u=smooth(t),v=1-u;
 const vec=(x,y,z)=>cam.position.clone().set(x,y,z);
 const x=vec(1,0,0),y=vec(0,1,0),z=vec(0,0,1);
 const rot=(axis,a)=>cam.quaternion.clone().setFromAxisAngle(axis,a);
 const q=root.quaternion.clone().multiply(rot(y,-98*rad))
  .multiply(rot(x,-1.8*rad)).multiply(rot(z,plate.angle));
 const centre=vec(0,189/(252*Math.cos(1.8*rad)),.1075)
  .applyQuaternion(root.quaternion).add(root.position);
 const back=z.clone().applyQuaternion(cam.quaternion);
 const targetDistance=Math.max(1,cam.position.clone().sub(centre).dot(back));
 const end=cam.position.clone().addScaledVector(back,-targetDistance);
 const distance=4*v+targetDistance*u;
 // Orbit the sprung chassis instead of lerping through the body. The camera
 // rises over the adjacent lane and settles onto the moving rig's optical axis.
 q.slerp(cam.quaternion,u).multiply(rot(x,-.205*Math.sin(Math.PI*u)));
 cam.quaternion.copy(q);
 cam.position.copy(centre).lerp(end,u).addScaledVector(z.applyQuaternion(q),distance);
 cam.updateMatrixWorld();

 // Generalised shifted lens. w(d) = 1-k + k*d/distance. At k=0 the
 // projection reproduces the exact orthographic plate. At k=1 it is the
 // stock perspective matrix divided by distance, including near/far depth.
 const k=1-v*v,a=1-k,b=k/distance;
 const n=cam.near+(2.6-cam.near)*v**4,f=cam.far;
 const sy=2*252*plate.width/(1200*plate.height)*v+u/(Math.tan(cam.fov*rad/2)*targetDistance);
 const dx=plate.x*v,dy=plate.y*v;
 const slope=(2*a+b*(f+n))/(f-n);
 cam.near=n;
 cam.projectionMatrix.set(
  sy/cam.aspect,0,-dx*b,dx*a,
  0,sy,-dy*b,dy*a,
  0,0,-slope,-(a+n*(slope+b)),
  0,0,-b,a);
 cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
}

// During shader compilation requestAnimationFrame can stall. Hand the periodic
// road textures and wheel spin to the compositor, starting at their live phase.
// The menu keeps updating all underlying transforms (including the suspension).
function carryMotion(art){
 const animations=[];
 const stop=()=>{for(const a of animations)a.cancel();animations.length=0};
 const start=()=>{
  if(!art.animate||reduce.matches||!art.classList.contains('moving'))return stop();
  const speed=3.42*art.querySelector('.sedan').offsetWidth;
  if(!speed)return stop();
  const previous=animations.splice(0);
  try{
  for(const [name,rate] of [['verge',.74],['rails',.83],['asphalt',1],['markings',1.04],['grasses',1.59]]){
   const node=art.querySelector('.'+name);
   if(!node)continue;
   const style=getComputedStyle(node),period=parseFloat(style.getPropertyValue('--period'))*innerWidth/100;
   if(!period)continue;
   const m=new DOMMatrixReadOnly(style.transform),phase=((m.e%period)+period)%period;
   const poses=[0,period].map(x=>({transform:'translate3d('+x+'px,'+m.f+'px,0)'}));
   animations.push(node.animate(poses,{duration:1000*period/(speed*rate),delay:-1000*phase/(speed*rate),iterations:Infinity}))
  }
  for(const hub of art.querySelectorAll('.hub')){
   const m=new DOMMatrixReadOnly(getComputedStyle(hub).transform),a=Math.atan2(m.b,m.a);
   animations.push(hub.animate([a,a-2*Math.PI].map(angle=>({transform:'rotate('+angle+'rad)'})),
    {duration:2000*Math.PI*83.286/(3.42*1200),iterations:Infinity}))
  }
  }finally{for(const a of previous)a.cancel()}
 };
 let frozen=false;
 const refresh=()=>{if(!frozen)start()};
 addEventListener('resize',refresh);reduce.addEventListener?.('change',refresh);
 requestAnimationFrame(refresh);
 return {
  hold(){frozen=true;for(const a of animations)a.pause()},
  end(){frozen=true;stop();removeEventListener('resize',refresh);reduce.removeEventListener?.('change',refresh)}
 }
}

function positionLoader(){
 const rect=by('home').querySelector('.trip-options').getBoundingClientRect();
 const panel=by('loading').querySelector('.load-content');
 const width=Math.min(rect.width,innerWidth-32);
 panel.style.setProperty('--entry-width',width+'px');
 panel.style.setProperty('--entry-left',Math.max(16,Math.min(innerWidth-width-16,rect.left))+'px');
 panel.style.setProperty('--entry-top',Math.max(80,Math.min(innerHeight-80,rect.top+rect.height/2))+'px')
}
export function entryError(error){
 by('entryError')?.remove();
 const banner=document.createElement('div'),close=document.createElement('button');
 banner.id='entryError';banner.role='alert';
 const graphics=/WebGL|context/i.test(String(error));
 banner.textContent=graphics?'Не удалось включить WebGL 2. Проверь аппаратное ускорение браузера.':
  'Не удалось загрузить маршрут. Проверь соединение и повтори запуск.';
 close.type='button';close.textContent='Закрыть';close.onclick=()=>banner.remove();
 banner.append(close);by('home').append(banner)
}

export function beginEntry(onCancel){
 by('entryError')?.remove();
 const body=document.body,art=by('menuArt'),home=by('home'),tools=by('tools');
 const cancel=document.createElement('button');
 cancel.type='button';cancel.id='entryCancel';cancel.textContent='Отменить';
 cancel.onclick=onCancel;
 by('loading').querySelector('.load-content').append(cancel);
 home.inert=tools.inert=true;
 body.dataset.entry='loading';
 const motion=carryMotion(art);
 const size=new ResizeObserver(positionLoader);
 size.observe(home);size.observe(home.querySelector('.trip-options'));
 const entry={
  active:true,freeze:false,
  close(){
   if(!entry.active)return;
   entry.active=false;motion.end();size.disconnect();cancel.remove();
   home.inert=tools.inert=false;
   art.style.removeProperty('--entry-opacity');
   art.style.removeProperty('--entry-contact');
   art.style.removeProperty('--entry-road');
   delete body.dataset.entry
  },
  async reveal(stage,progress){
   await frame();
   if(!entry.active)return;
   const skip=()=>reduce.matches||!stage.motion;
   entry.freeze=true;motion.hold();
   let plate=skip()?null:sample();
   const render=t=>{
    // Scoped to this render, even on context loss, abort or exception.
    stage.entryCamera=plate&&t<1?()=>matchCamera(stage,plate,t):null;
    try{stage.tick(0)}finally{stage.entryCamera=null}
   };
   render(0);
   if(!entry.active)return;
   // Only after the first real native render is ready: limit the visual
   // cut's wall time on slow devices, without skipping loading/preparation.
   const firstFrameAt=performance.now(),cutExpired=()=>performance.now()-firstFrameAt>=6000;
   progress(1,'В путь');
   // Present a real rendered frame behind the opaque menu before dissolving.
   let last=await frame(),elapsed=0;
   if(!entry.active)return;
   body.dataset.entry='cut';
   if(!plate||skip()||cutExpired()){
    render(1);return
   }
   for(;;){
    const now=await frame();
    if(!entry.active)return;
    // At very low FPS capped frame interpolation can last many seconds.
    // Render the live stock camera, then let the original entry commit.
    if(skip()||cutExpired()){render(1);return}
    elapsed+=Math.min(64,Math.max(0,now-last));last=now;
    const opacity=1-smooth(Math.min(1,elapsed/320));
    const t=Math.max(0,Math.min(1,(elapsed-380)/1740));
    if(elapsed<420||innerWidth!==plate.viewportWidth||innerHeight!==plate.viewportHeight){
     plate=sample()||plate;
     art.style.setProperty('--entry-contact',plate.contact+'px');
     plate.viewportWidth=innerWidth;plate.viewportHeight=innerHeight
    }
    render(t);
    if(!entry.active)return;
    art.style.setProperty('--entry-opacity',opacity);
    // At grazing incidence the lower edge of the orthographic frustum
    // crosses below the asphalt. Retire only the foreground strip later.
    art.style.setProperty('--entry-road',1-smooth(Math.max(0,Math.min(1,(t-.33)/.19))));
    if(t===1)return
   }
  }
 };
 return entry
}

