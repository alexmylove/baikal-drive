// Lenina 48 / Karla Marksa 12. Trud Sports Palace, stadium and forecourt.
// The modern facade has a large LED screen in place of the former relief.
import {PI,TAU,sides,glass,sheet,metal,snow,glow} from './landmarks-masonry.js';
import {zinc,iron,chalk,alloy,deep,putty} from './landmarks-quay-tools.js';
import {footprints} from './landmarks-quay-paths.js';
import {spray} from './landmarks-spray.js';

const porcelain=0xd4d3cc,slate=0x5c5b5c,granite=sheet(0x48484a),shadow=0x333237;
const frame=sheet(0xbdbeb9),dark=sheet(0x3e474b),base=0xa59382;
const blue=[0x4c6069,0x557180,0x738a97,0x607a85,0x79949f,0x7d969e];

function windows(b,w){
  const n=Math.max(2,Math.round(w/2.004)),step=w/n;
  b.panel(0,4,.013,w,12.831,.018,frame);
  for(let j=0;j<n;j++){
    const x=(j+.5)*step-w*.5,shade=.807+b.random()*.154;
    for(let k=0;k<6;k++){
      const tone=k<2?0:Math.min(5,k+(b.random()<.529?0:-1));
      b.panel(x,4.051+k*2.114,.061,step-.083,2.053,0,glass(blue[tone]),shade);
    }
    b.panel(x-step*.5,4.011,.036,.088,12.802,.061,frame);
  }
  b.panel(0,3.911,.043,w,.191,.187,slate);
  b.panel(0,16.708,.031,w,.174,.151,frame);
}

function screen(b){
  b.panel(0,6.852,4.822,20.291,14.119,.42,shadow);
  b.panel(0,7.043,5.251,19.927,13.736,.039,0x121825);
  // A local, original sports graphic, without transient commercial ads.
  for(let j=0;j<4;j++){
    const y=7.322+j*.384;
    b.strip(-9.74,y+1.296,-5.921,y,5.303,.282,0,j===2?0xde5b3e:0x317abb);
    b.strip(6.221,y+10.822,9.727,y+9.534,5.303,.282,0,j===0?0xde5b3e:0x317abb);
  }
  b.sign(0,15.872,5.32,14.756,1.739,'ДВОРЕЦ СПОРТА','#c6d6e5');
  b.sign(0,10.451,5.321,16.863,5.315,'ТРУД','#f9f8f2','','Arial',.941);
  b.sign(0,9.053,5.322,12.275,1.21,'И Р К У Т С К','#ee754c');
}

function prow(b){
  // Projecting, trapezoidal white metal facade over the glass foyer.
  const shape=[[-14.668,6.275],[14.668,6.275],[31.8,16.964],[31.8,21.896],
    [-31.8,21.896],[-31.8,16.964]];
  for(let i=0;i<shape.length;i++){
    const [x,y]=shape[i],[u,v]=shape[(i+1)%shape.length];
    b.face([0,17,4.823],[x,y,4.823],[u,v,4.823],null,porcelain);
    b.face([x,y,.094],[u,v,.094],[u,v,4.823],[x,y,4.823],
      i===3&&b.winter?snow:i===1||i===5?0x9b9b95:0xbab9b1);
  }
  for(let j=-15;j<=15;j++){
    const x=j*2.029,h=6.282+Math.max(0,Math.abs(x)-14.668)*.624;
    b.panel(x,h,4.83,.03,21.854-h,0,0xb8b8b2);
  }
  for(let j=1;j<=9;j++){
    const y=6.274+j*1.602,w=Math.min(31.73,14.623+(y-6.274)*1.602);
    b.panel(0,y,4.831,w*2,.021,0,0xb8b8b2);
  }
  b.box(0,21.871,4.814,63.918,.117,.278,b.winter?snow:iron);
  b.box(0,16.883,-23.759,63.551,4.973,47.817,porcelain);
  b.box(0,21.833,-23.771,63.672,.133,47.811,b.winter?snow:frame);
  for(const s of sides)b.at(s*31.791,0,-23.733,s*PI/2,()=>{
    b.grid(47.627,17.05,4.577,.021,2.01,1.492,0xbfbeb6,.029);
    b.panel(0,16.972,-.102,47.639,.182,.208,frame);
  });
  screen(b);
}

function stairs(b){
  b.box(0,3.545,2.913,35.944,.467,5.794,slate);
  for(let j=-3;j<=3;j++)b.box(j*5.45,-.813,4.913,.344,4.364,.406,granite);
  b.box(0,4.014,5.709,35.869,.082,.084,iron);
  b.box(0,5.031,5.709,35.867,.062,.083,iron);
  for(let j=-14;j<=14;j++)b.box(j*1.273,4.034,5.709,.055,.997,.053,dark);
  for(let j=-3;j<=3;j++){
    b.panel(j*2.456,4.043,.077,2.337,2.901,.131,deep);
    for(const s of sides)b.pane(j*2.456+s*.55,4.034,.23,1.061,2.768,
      {panes:1,lintel:.78,frame:frame,sill:false,detail:false});
  }
  for(const s of sides){
    const first=18.013,last=26.134,n=24;
    for(let i=0;i<n;i++){
      const h=4.014*(n-i)/n;
      b.box(s*(first+(i+.5)*(last-first)/n),h-.454,3.746,(last-first)/n+.012,.458,3.96,b.winter?snow:slate);
    }
    for(const z of [1.804,5.706]){
      b.strip(s*first,3.802,s*last,-.216,z,.464,.154,slate);
      b.strip(s*first,5.068,s*last,1.053,z+.066,.079,.065,iron);
      for(let j=0;j<=7;j++){
        const f=j/7;
        b.box(s*(first+(last-first)*f),3.989-f*3.989,z+.092,.062,1.097,.064,iron);
      }
    }
  }
}

export function palace(b,id){
  b.shell(id,16.884,slate,{skirt:.18,stone:granite,roof:frame,lift:-.16},(i,w,h)=>{
    if(i===1)return;
    windows(b,w);
    if(i===4){
      b.pad(0,-.139,4.928,w+.721,9.923,0xaba7a0);
      b.panel(0,0,.027,w,3.756,.044,0x454947);
      for(let j=-7;j<=7;j++){
        b.pane(j*3.342,.282,.076,2.799,2.786,{panes:3,sill:false,detail:false,frame:dark});
      }
      prow(b);
      stairs(b);
      return;
    }
    b.grid(w,.182,3.805,.009,1.575,1.226,0x535151,.024);
    const n=Math.round(w/2.292);
    for(let j=0;j<n;j++){
      const x=w*((j+.5)/n-.5);
      b.panel(x,1.022,.025,.864,1.891,.073,shadow);
      b.panel(x,1.153,.108,.697,1.608,0,glass(0x354752));
    }
  });
}

function mast(b,x,y,z,yaw){
  b.at(x,y,z,yaw,()=>{
    for(const s of sides){
      b.rod([s*2.154,0,-1.872],[s*1.466,31.227,0],.118,iron,5);
      b.rod([s*1.846,0,1.653],[s*1.466,31.227,0],.133,iron,6);
      for(let j=0;j<8;j++){
        const h=j*3.704;
        b.rod([s*(2.14-.022*h),h,-1.856+.06*h],[s*(1.839-.012*h),h+3.711,1.42-.051*h],.057,dark,5);
      }
    }
    b.panel(0,28.423,-.42,10.711,6.983,.694,dark);
    for(let i=0;i<10;i++)for(let j=0;j<6;j++){
      b.panel((i-4.5)*1.03,28.659+j*1.082,.275,.896,.947,0,glass(0x677275),.76+b.random()*.34);
    }
    for(const s of sides)b.box(0,31.802+s*3.427,-.05,11.114,.198,1.026,iron);
    b.box(0,27.865,-.328,11.321,.259,2.121,iron);
  });
}

export function terraces(b,id){
  b.shell(id,9.58,0xb8b8b2,{stone:0x737371,roof:0x888987,skirt:1.12,lift:-.128},(i,w,h)=>{
    b.panel(0,8.925,.013,w,.567,.311,0x8c8a83);
    if(i===0||i===1||i===2)return;
    if(i>=6&&i<=13){
      for(let j=0;j<9;j++)b.panel(0,8.87-.606*j,.191+j*.838,w,.596,.858,
        b.winter?snow:j%2?0x44597e:0x6a87ab);
      return;
    }
    const n=Math.round(w/2.326);
    for(let j=0;j<n;j++){
      b.panel((j+.5)*w/n-w*.5,3.016,.031,w/n-.312,5.294,.112,0x686b66);
      b.panel((j+.5)*w/n-w*.5,3.201,.151,w/n-.505,4.903,0,glass(0x47535c));
    }
    if(i===16)mast(b,1.1,2.513,-7.411,.395);
  });
}

// The two long sides are not parallel. Water lies level within the exact
// trapezoid, with taller kerbs where the street descends.
function fountainLevel(route){return route.at(2296.5).y+.554;}
export function pool(b){
  forecourt(b);
  const ring=footprints[43889019],y=fountainLevel(b.r)-b.base.y;
  for(let i=0;i<4;i++){
    const [x,z]=ring[i],[u,v]=ring[(i+1)%4],len=Math.hypot(u-x,v-z);
    b.at((x+u)/2-b.base.x,y,(z+v)/2-b.base.z,Math.atan2(z-v,u-x),()=>{
      b.box(0,-1.166,0,len+.178,1.303,.347,0x927c6a);
      b.box(0,.098,0,len+.241,.108,.504,b.winter?snow:sheet(0xaf9682));
      const n=Math.floor(len/1.53);
      for(let j=1;j<n;j++)b.box(len*(j/n-.5),-.937,0,.014,1.141,.51,0x6f6256);
    });
  }
  if(b.winter)b.face(...ring.map(([x,z])=>[x-b.base.x,y+.048,z-b.base.z]).reverse(),snow);
}

export function runningFountain(route){
  const middle=route.at(2296.5,20.3);
  const surface=footprints[43889019].map(([x,z])=>[x-middle.x,z-middle.z]);
  const jets=[];
  const nozzle=(t,u)=>{
    const [a,c,e,f]=surface;
    return a.map((v,i)=>(1-u)*(e[i]*(1-t)+f[i]*t)+u*(c[i]*(1-t)+v*t));
  };
  for(let j=0;j<5;j++){
    const [x,z]=nozzle(.1+j*.2,.489),h=1.647+1.79*(1-Math.abs(j-2)/2);
    for(let i=0;i<8;i++){
      const a=i*TAU/8,dx=Math.sin(a),dz=Math.cos(a);
      jets.push([x+.326*dx,z+.326*dz,h*.798,dx*.477,dz*.477,204,.571]);
      jets.push([x+.894*dx,z+.894*dz,.775,dx*1.615,dz*1.615,64,.231]);
    }
    jets.push([x,z,h,.08,.113,864,.481]);
  }
  const water=spray(surface,jets,43889);
  water.position.set(middle.x,fountainLevel(route),middle.z);
  return water;
}

function forecourt(b){
  const front=s=>9.478+.364*Math.min(1,Math.abs(s-2296)/31);
  const back=s=>42.007-.135*(s-2259);
  const point=(s,f)=>{
    const d=front(s)*(1-f)+back(s)*f;
    const p=b.point(s,d);
    p[1]-=.024+.289*Math.max(0,Math.min(1,(d-22)/16));
    return p;
  };
  for(let i=0;i<17;i++){
    const a=2257+i*4.47,c=a+4.47;
    for(let k=0;k<6;k++){
      const lo=k/6,hi=(k+1)/6;
      const pts=[point(a,hi),point(c,hi),point(c,lo),point(a,lo)];
      const tone=b.winter?snow:k===1?0xaa988a:0xb8aa9e;
      if(b.mats?.sidewalk)b.paving.quad(...pts,tone,[a/6,lo*5,c/6,hi*5]);
      else b.face(...pts,tone);
    }
  }
  for(const s of [2267.8,2325.11]){
    b.place(s,13.553,PI,()=>{
      b.turn(0,-.243,0,slate,[[0,.346],[.529,.29],[.715,.167]],8);
      b.turn(0,.435,0,iron,[[0,.127],[7.133,.096]],6);
      for(let j=0;j<4;j++)b.at(0,7.421,0,j*PI*.5,()=>{
        b.rod([0,0,0],[.806,.912,0],.039,iron,5);
        b.strip(.741,.889,1.344,1.174,-.135,.153,.251,frame);
        b.strip(.823,.807,1.319,1.046,-.093,.092,.184,0xeeefdd);
      });
    });
  }
  b.place(2329.8,20.981,PI-.077,()=>{
    b.steps(0,-.319,0,4.987,.349,3,0x897969,.372);
    for(let j=0;j<2;j++)b.box(0,-.159,.698+j*.401,4.933,.122,.311,b.winter?snow:0xccbfaf);
  });
}

