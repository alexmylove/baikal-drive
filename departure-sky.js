// Atmospheric preview for the departure screen. It is independent of the
// WebGL renderer. Never start the map download or a second animation loop.
export function departureSky(home){
 const layer=document.createElement('canvas'),context=layer.getContext('2d');
 layer.id='departureSky';layer.ariaHidden='true';home.prepend(layer);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const density=() => Math.min(devicePixelRatio||1,document.documentElement.hasAttribute("data-mobile")?.85:1.35);
 let tick=0,w=0,h=0,dirty=true,t=0;
 const scene={night:0,bright:0,snow:0,rain:0,storm:0};
 let target={...scene},first=true,settled=true;
 let seed=54723;
 const rnd=()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296};
 const seeds=Array.from({length:1160},()=>[rnd(),rnd(),rnd(),rnd()*6.283]);
 const clamp=x=>Math.max(0,Math.min(1,x));
 const mod=x=>x-Math.floor(x);
 const color=(rgb,alpha)=>'rgba('+rgb+','+clamp(alpha)+')';
 function set(time,weather){
  const wet=weather==='rain'||weather==='storm';
  target={night:time.night,bright:time.day*(1-time.sunset),snow:+(weather==='snow'),rain:+wet,storm:+(weather==='storm')};
  if(first||reduced.matches){Object.assign(scene,target);first=false}
  home.style.setProperty('--saturation',(1-.33*time.night-.23*target.bright-.25*Number(wet)).toFixed(3));
  home.style.setProperty('--exposure',(1.02-.29*time.night+.131*target.bright-.048*Number(wet)).toFixed(3));
  dirty=true;settled=false
 }
 function paint(){
  const {night,bright,snow,rain,storm}=scene;
  const portrait=h>=w;
  context.clearRect(0,0,w,h);
  const sky=context.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,color('130,203,255',bright*.352));
  sky.addColorStop(.31,color('154,210,251',bright*.165));
  sky.addColorStop(.53,color('182,225,249',bright*.032));
  sky.addColorStop(1,color('215,234,249',bright*.027));
  context.fillStyle=sky;context.fillRect(0,0,w,h);
  const blue=context.createLinearGradient(0,0,0,h);
  const dusk=night*(1-.27*rain),over=rain*.187+storm*.148+snow*.115;
  blue.addColorStop(0,color('3,16,43',.49*dusk+over));
  blue.addColorStop(portrait?.57:.362,color('10,29,60',.46*dusk+over*.89));
  blue.addColorStop(portrait?.76:.613,color('16,36,68',.128*dusk+over*.326));
  blue.addColorStop(1,color('8,21,42',.23*dusk+over*.55));
  context.fillStyle=blue;context.fillRect(0,0,w,h);
  const stars=night*(1-Math.max(snow,rain));
  const size=clamp(w/1230),count=clamp(w*h/1440000);
  if(stars>.018){
   for(let j=0;j<68+count*118;j++){
    const [x,y,z]=seeds[j];
    context.fillStyle=color('225,240,255',stars*(.13+.65*z*z)*(1-y*y));
    context.beginPath();context.arc(x*w,y*h*(portrait?.34:.32),.292+.692*z,0,Math.PI*2);context.fill()
   }
  }
  // Match the static plates' two projectors, including the portrait crop.
  // The lens halo and the reflection on wet asphalt fade with the sky.
  const beams=clamp(.19*(1-bright)+night*.81+rain*.34+snow*.14);
  if(beams>.016){
   const ratio=1672/941,H=portrait?h*.5:Math.max(h,w/ratio),W=H*ratio;
   const X=(w-W)*(portrait?.76:.5),Y=(h-H)*(portrait?.93:.55);
   const glow=(x,y,rx,ry,power,angle=0)=>{
    context.save();
    context.translate(X+x*W,Y+y*H);context.rotate(angle);
    context.scale(rx*H,ry*H);
    const g=context.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color('255,246,226',power*beams));
    g.addColorStop(.15,color('255,226,180',power*.56*beams));
    g.addColorStop(.5,color('255,195,132',power*.131*beams));
    g.addColorStop(1,'rgba(250,176,112,0)');
    context.fillStyle=g;context.fillRect(-1,-1,2,2);
    context.restore()
   };
   context.globalCompositeOperation='screen';
   for(const [x,y,a] of [[.402,.657,.57],[.594,.653,1],[.609,.647,.652]]){
    glow(x,y,.043,.026,.87*a,-.14);glow(x,y,.17,.091,.337*a,-.09);
    glow(x,y,.162,.0038,.295*a,-.029)
   }
   for(const [x,y,a] of [[.578,.784,.57],[.393,.77,.29]]){
    glow(x,y,.023,.023,a);
    glow(x-.015,.949,.045,.147,a*.39,-.07)
   }
   context.globalCompositeOperation='source-over'
  }
  if(rain>.012){
   context.lineCap='round';
   const cross=.197+.237*storm;
   for(let j=0;j<175+(493+storm*432)*count;j++){
    const [x,y,z]=seeds[j],a=mod(y+t*(.694+z*1.196)),dropY=a*(h+64)-32;
    const px=mod(x-cross*dropY/w)*w;
    const len=2.81+(7+storm*5)*(.6+size*.6)*z;
    context.strokeStyle=color('209,232,248',rain*(.038+z*z*.222));
    context.lineWidth=.577+z*.665;
    context.beginPath();context.moveTo(px,dropY);
    context.lineTo(px-len*cross,dropY+len);context.stroke()
   }
  }
  if(snow>.012){
   for(let j=0;j<133+count*536;j++){
    const [x,y,z,f]=seeds[j],a=mod(y+t*(.039+.117*z));
    const dx=Math.cos(t*.718+f)*19+Math.sin(t*1.147+f)*6-t*(12+23*z);
    const px=mod(x+dx/w)*w,py=a*(h+30)-15;
    const r=(.44+z**3*2.813)*(.641+.412*size);
    context.fillStyle=color('235,245,255',snow*(.26+.54*z)*(z>.965?.46:.928));
    context.beginPath();context.ellipse(px,py,r,r*1.175,.271,0,Math.PI*2);context.fill()
   }
  }
 }
 function update(){
  const now=performance.now();
  if(!dirty&&settled&&(reduced.matches||(!scene.rain&&!scene.snow)))return;
  if(now-tick<33&&!dirty)return;
  const dt=Math.min(.09,(now-tick)*.001);tick=now;
  if(!reduced.matches)t+=dt;
  const a=reduced.matches?1:1-Math.exp(-7.12*dt);
  settled=true;
  for(const key in scene){
   const delta=target[key]-scene[key];
   if(Math.abs(delta)<.001)scene[key]=target[key];
   else{settled=false;scene[key]+=delta*a}
  }
  if(dirty){
   w=innerWidth;h=innerHeight;const d=density();
   if(layer.width!==Math.round(w*d)||layer.height!==Math.round(h*d)){
    layer.width=Math.round(w*d);layer.height=Math.round(h*d);
    context.setTransform(d,0,0,d,0,0)
   }
   dirty=false
  }
  paint()
 }
 addEventListener('resize',()=>{dirty=true});
 reduced.addEventListener?.('change',()=>{dirty=true});
 return {set,update}
}
