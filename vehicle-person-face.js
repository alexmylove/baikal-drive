// Profile loft plus local relief for the orbital rims, nose, cheeks and lips.
// The same face is used behind the windscreen and in the arrival sequence.
import * as T from 'three';
import {Batch,group,TAU,PI,smooth,mix,clamp} from './vehicle-mesh.js';

const V=T.Vector3;
const profile=[
 // Height, half width, anterior depth and posterior depth, in millimetres.
 [0,5,49,-35],[3,22,66,-16],[7,33,73,-1],[14,43,76,15],
 [24,53,74,27],[33,59,72,41],[45,63,72,48],[55,65,75,55],
 [66,67,75,67],[77,68,73,78],[89,70.5,72,88],[101,71,71,97],
 [114,69.5,70,102],[123,68.2,75,106],[135,69,76.5,106],
 [153,70,75,103],[167,71,70,99],[184,69,61,92],[196,65,52,84],
 [209,58,39,73],[219,47,26,64],[226,31,9,47],[229,12,-7,31],[230,0,-12,12]
];
function cross(y){
  let j=0;
  while(j<profile.length-2&&profile[j+1][0]<y)j++;
  const b=profile[j],c=profile[j+1],a=profile[Math.max(0,j-1)],d=profile[Math.min(profile.length-1,j+2)];
  const length=c[0]-b[0],t=clamp((y-b[0])/length),s=1-t;
  return b.map((val,i)=>mix(val,c[i],t*t*(3-2*t))+s*t*length*(
    s*(c[i]-a[i])/(c[0]-a[0])-t*(d[i]-b[i])/(d[0]-b[0])));
}
function gauss(x,y){return Math.exp(-(x*x+y*y))}
function relief(x,y){
  const u=Math.abs(x),t=clamp((y-81)/48);
  const eyelid=gauss((u-31)/16,(y-109)/10);
  const alar=gauss((u-10.2)/5.62,(y-76)/6.7);
  const tip=gauss(x/10.43,(y-82)/8.07);
  const nose=gauss(x/(10.61-2.44*t),(y-92.7)/25.1);
  const brow=gauss((u-26)/22,(y-122+Math.abs(u-23)*.163)/7);
  const cheek=gauss((u-38)/23,(y-90)/14);
  const philtrum=gauss(x/3.3,(y-65)/5.63);
  const mouth=gauss(x/25,(y-53)/13);
  const chin=gauss(x/20,(y-22.1)/12.1);
  const fold=gauss((u-.38*(77-y)-15)/2.65,(y-60)/16.5);
  return -5.3*eyelid+11.5*alar+10.11*tip+16.9*nose+4.2*brow+5.52*cheek
    -1.32*philtrum+4.8*mouth+2.6*chin-1.11*fold;
}
function frontZ(x,y){
  const [,r,a,b]=cross(y);
  const cos=Math.sqrt(Math.max(0,1-(x/r)**2));
  return (b-a)*.5-(a+b)*.5*cos-relief(x,y)*smooth(.08,.51,cos);
}
function profilePoint(a,y,r=0){
  const [,w,f,b]=cross(y),c=Math.cos(a),s=Math.sin(a);
  const x=s*w;
  const z=(b-f)*.5-(f+b)*c*.5-relief(x,y)*smooth(.08,.51,c);
  return [(x+s*r)*.001,y*.001,(z-c*r)*.001];
}
function ellipsoid(b,m,centre,radius,tint,divide=18){
  b.panel(m,divide,Math.floor(divide*.56),(u,v)=>{
    const a=TAU*u,t=(v-.5)*PI;
    return [
      centre[0]+radius[0]*Math.cos(t)*Math.sin(a),centre[1]+radius[1]*Math.sin(t),
      centre[2]-radius[2]*Math.cos(t)*Math.cos(a),.79+.21*v
    ];
  },true,tint);
}

export function neck(parent,m){
  const obj=group(parent,'Neck'),b=new Batch();
  b.panel(m.skin,39,19,(u,v)=>{
    const a=u*TAU,t=v,r=.047+.015*(1-smooth(0,.71,t))+.004*Math.cos(a*2+2*t);
    return [r*Math.sin(a),.134*t,.018-.019*t-r*Math.cos(a)-.009*Math.sin(PI*t),.478+.432*t,a,t*2];
  },true,0xb5816a);
  b.finish(obj,'Neck',false,true);return obj;
}

export function face(parent,m){
  const g=group(parent,'Head'),b=new Batch();
  let rnd=5467032;
  const random=()=>((rnd=(Math.imul(1664525,rnd)+1013904223)>>>0)/4294967296);
  b.panel(m.skin,130,113,(u,v)=>{
    const y=v*230,a=(u-.5)*TAU,t=profilePoint(a,y),x=Math.abs(1e3*t[0]);
    const front=smooth(-.04,.38,Math.cos(a));
    const beard=smooth(63+.17*x+12*smooth(30,60,x),36+.28*x,y)*front;
    const cheek=smooth(0,1,gauss((x-37)/15,(y-78)/23))*front;
    const sockets=gauss((x-28)/21,(y-110)/15)*front;
    const nostril=gauss((x-9.4)/6,(y-73)/3)*front;
    const neck=smooth(79,24,y);
    const grain=(.235*random()-.115)*beard+.027*(random()-.5);
    const k=(.926+.074*Math.cos(a))*(1-.339*beard-.057*cheek-.322*sockets-
      .366*nostril-.12*neck-.14*smooth(119,165,y)+grain);
    return [...t,k,a*3.23+y*.0086,y*.0527-a*.734];
  },true,0xc99376);
  for(let side of [-1,1]){
    // Ear, outer helix, concha and tragus.
    const C=[side*.0697,.091,.0108];
    ellipsoid(b,m.skin,C,[.0134,.0301,.0164],0xb57961);
    ellipsoid(b,m.skin,[side*.0812,.091,.0098],[.00189,.017,.0078],0x8c5344);
    b.curve(m.skin,26,u=>{
      const a=PI*(.167+1.673*u);
      return [side*(.076+.00167*Math.cos(a)),.093+.0251*Math.sin(a),.011+.0103*Math.cos(a)+.00191*Math.sin(a)];
    },u=>.00203+.00064*Math.sin(u*PI),7,0xb47d60);
    b.curve(m.skin,13,u=>[side*.082,.075+.033*u,.0072+.0054*Math.sin(u*PI)],.00146,5,0xb9795d);
    ellipsoid(b,m.skin,[side*.0794,.086,.0008],[.0031,.0064,.0032],0xb8795e,10);
    // Nostrils sit under the alae; the alae themselves are in the loft.
    ellipsoid(b,m.skin,[side*.0097,.0732,frontZ(9.7,73.2)*.001],[.0034,.00142,.00155],0x582e26,12);
    // Eyes and eyelids. A dark lens still lets their shape show through.
    const eye=(u,v)=>{
      const x=18+u*26.4,y=108+1.1*u+(v-.41)*8.9*Math.sin(PI*u)**.776;
      return [side*x*.001,y*.001,(frontZ(x,y)-.62-2.63*Math.sin(PI*v)*Math.sin(PI*u))*.001];
    };
    b.panel(m.rubber,14,7,eye,[0,0,-1],0xb4a594);
    const iris=eye(.468,.52);
    ellipsoid(b,m.rubber,iris,[.0053,.00495,.00145],0x3a3528,12);
    ellipsoid(b,m.rubber,[iris[0],iris[1],iris[2]-.001],[.00267,.00341,.001],0x201a19,10);
    for(let k of [0,1])b.curve(m.skin,16,u=>eye(u,k),k?.00182:.00144,4,k?0x6a4537:0xab725b);
    // Short, tapered hairs across the brow.
    const eyebrow=(u,v)=>{
      const x=10.4+u*42,y=123+v*(6.85-4.1*u)*(.29+.71*Math.sin(PI*u)**.43)+4.8*Math.sin(PI*u)-3.4*u;
      return [x*side*.001,y*.001,frontZ(x,y)*.001-.00149];
    };
    b.panel(m.hair,18,4,eyebrow,[0,0,-1],0x342720);
    for(let i=0;i<38;i++){
      const d=i/40;
      b.curve(m.hair,3,u=>eyebrow(d+.047*u,u*.92+.18*random()),u=>.00053-.00033*u,3,0x44332a);
    }
  }
  // Cupid's bow, lower lip and a closed mouth seam.
  const lips=(u,v,isTop)=>{
    const x=(u-.5)*46,span=Math.sin(PI*u);
    const seam=51+.76*span+.61*Math.cos(4*PI*u);
    const h=isTop?4.12+2.09*gauss((Math.abs(x)-5)/4,0):6.429;
    const y=seam+v*(isTop?1:-1)*h*span;
    return [x*.001,y*.001,(frontZ(x,y)-.6-span*(2.18+1.63*Math.sin(v*PI)))*.001,.687+.227*v+.082*Math.sin(PI*v)];
  };
  for(let upper of [true,false])b.panel(m.skin,25,6,(u,v)=>lips(u,v,upper),[0,0,-1],upper?0x9d6050:0xc98673);
  b.curve(m.skin,28,u=>lips(u,0,true),u=>.00032+.00042*Math.sin(PI*u),5,0x4f2524);
  // A short, tapered haircut with a slightly off-centre part.
  const capPoint=(a,t,add=0)=>{
    const l=Math.abs(a),s=Math.sin(a);
    const y0=169-5*Math.sin(2*a)-18*smooth(.3,1,l)-33*smooth(.72,1.426,l)-
      58*smooth(1.507,2.422,l)-25*gauss((l-1.304)/.119,0)+5.71*gauss((a-.678)/.17,0);
    const y=mix(y0,229.9,t),fringe=smooth(1.33,.15,l)*smooth(156,187,y);
    const lift=smooth(179,230,y);
    const crease=gauss((a-.571-.6*lift)/.144,0);
    const r=(.894+4.71*smooth(0,.086,t)+6.71*fringe-3.1*crease+add)*(1-lift);
    const p=profilePoint(a,y,r+.153*Math.cos(103*a+7*t));
    p[1]+=(8.6+1.6*fringe-1.3*crease)*lift*.001;
    p[0]-=.0042*lift;
    return [...p,.626+.352*t-.166*crease,a,y*.034];
  };
  b.panel(m.hair,83,27,(u,v)=>capPoint((u-.5)*TAU,v),true,0x2d2521);
  for(let i=0;i<320;i++){
    const a=TAU*(random()-.5),t0=.68*random(),end=Math.min(.97,t0+.08+random()*.29);
    const direction=Math.abs(a)<1.17?(a<.54?-.31:.225):.08*Math.sign(a);
    const hair=0.00018+random()*.00046;
    b.curve(m.hair,6,t=>capPoint(a+direction*t,mix(t0,end,t),.39+1.41*Math.sin(PI*t)),
       t=>hair*(.12+.85*Math.sin(t*PI)),3,i%4===0?0x4c3b30:i%3===0?0x392c24:0x28211e);
  }
  // Fade along the jaw. All sideburns and stubble batch with the hair.
  for(let i=0;i<1178;i++){
    const a=(random()-.5)*2.846,l=Math.abs(a),y=8+random()*84;
    if(y>42+20*gauss((l-.226)/.079,0)+38*gauss((l-1.27)/.54,0)||l<.46&&y>=42)continue;
    const k=random()*.047;
    b.curve(m.hair,1,u=>profilePoint(a+k*u,y-u*1.69,.294),u=>.000165-.00008*u,3,i%3===0?0x534139:0x624737);
  }
  // Polarised road glasses. Lenses are separate so the rim remains opaque.
  const lenses=m.rubber.clone();
  lenses.transparent=true;lenses.depthWrite=false;lenses.opacity=.87;
  lenses.roughness=.162;lenses.metalness=.29;lenses.envMapIntensity=1.2;
  for(let side of [-1,1]){
    const lens=(u,t=1)=>{
      const a=TAU*u,s=Math.sin(a),c=Math.cos(a),round=v=>Math.sign(v)*Math.pow(Math.abs(v),.756);
      const x=35+25.95*round(c)*t,y=108+18.74*round(s)*t+2.6*(x-35)/26;
      const z=-88.2+(x-12)**2*.00897+(y-109)*.07;
      return [side*x*.001,y*.001,z*.001,.553+.411*(1.13-t*s)*.5];
    };
    b.panel(lenses,36,9,(u,t)=>lens(u,t),[0,0,-1],0x29302d);
    b.curve(m.rubber,38,u=>lens(u),u=>.00174+.00075*clamp(Math.sin(TAU*u)),6,0x1e1b19);
    const sidepiece=new T.CatmullRomCurve3([
      new V(...lens(.076)),new V(side*.063,.116,-.068),new V(side*.069,.115,-.047),
      new V(side*.073,.116,.003),new V(side*.071,.11,.027),new V(side*.073,.092,.032)
    ]);
    b.curve(m.rubber,15,u=>sidepiece.getPoint(u).toArray(),u=>.0022+.00154*(1-u),6,0x201e1e);
    b.box(m.alloy,[side*.0631,.115,-.068],[.0024,.004,.008],.00079,null,0x90867b);
  }
  b.curve(m.rubber,16,u=>[(u-.5)*.021,.111+.00314*Math.sin(u*PI),-.0887-.0052*Math.sin(u*PI)],.00206,6,0x272526);
  b.finish(g,'Face',false,true);
  const mouth=group(g,'Lips');mouth.position.set(.007,.052,-.0796);
  return {g,mouth};
}
