// First rest area on the Baikal highway. The OSM survey shows service way
// 258085796 running down the parking aisle. The village sign was opened in
// September 2026. Its exact position is estimated from the opening photos.
import {solidAt,postAt} from './landmarks-square.js';
import {PI,TAU,sides,metal,sheet,glass,snow} from './landmarks-masonry.js';
import {parkingRows} from './vehicle-park.js';
import {pole} from './landmarks-ring-bridges.js';
import {span,heading,lerp,black,salt,silver,curb} from './landmarks-ring-tools.js';
import * as T from 'three';
import {Batch} from './mesh.js';
import {mark} from './history-tags.js';

export const entrancePoint=[19173.161,30595.198];
const signS=66869.2,signD=32.9;
const ivory=0xefe9d8,iron=sheet(0x474648),earth=sheet(0x534847),white=sheet(0xf5f2e7);
const alloy=metal(0xd3d9db),blue=sheet(0x306bae),nickel=sheet(0x909897);

// Reuse the street batches so tyre contacts and rendered paving coincide.
// In the isolated QA scene there is also a self-contained rendering fallback.
export function paving(b,q,tint,uv,kind='road'){
  if(b.shared?.[kind]){
    const world=q.map(([x,y,z])=>[x+b.base.x,y+b.base.y,z+b.base.z]);
    b.shared[kind].quad(...world,tint,uv);
  }else b.slab(...q,tint,uv,kind);
}
function lakeFacet(b,side){
  // The cut, raised aluminium profile of Lake Baikal overlaps the ribs.
  const path=[
    [-.788,1.321,.027],[-.673,1.368,.096],[-.528,1.442,.159],[-.391,1.54,.21],
    [-.211,1.652,.27],[-.021,1.811,.278],[.108,1.952,.291],[.241,2.046,.273],
    [.316,2.194,.264],[.423,2.248,.327],[.485,2.391,.355],[.545,2.61,.3],
    [.651,2.799,.32],[.686,2.921,.365],[.749,3.073,.302],[.804,3.306,.254],
    [.829,3.443,.235],[.85,3.628,.211],[.881,3.872,.129],[.918,4.052,.049]];
  const points=path.map(([x,y,w],i)=>{
    const a=path[Math.max(0,i-1)],c=path[Math.min(path.length-1,i+1)],len=span(a,c);
    const u=(c[1]-a[1])/len,v=(a[0]-c[0])/len;
    return [[x-u*w*.484,y-v*w*.484,.337],[x,y,.394+(i%3)*.039],[x+u*w*.558,y+v*w*.558,.351]];
  });
  const tones=[0xababab,0xdbe0e6,0xc0c6c8,0xf2f1e7,0xb3b4b1,0xc8cacb,0x939fa1];
  for(let i=1;i<points.length;i++){
    const a=points[i-1],c=points[i];
    for(let k=0;k<2;k++){
      const n=(i*3+k*2)%7;
      b.face(a[k],a[k+1],c[k+1],null,sheet(tones[n]));
      b.face(a[k],c[k+1],c[k],null,sheet(tones[(n+3)%7]));
    }
    const back=p=>[p[0],p[1],.193];
    b.face(back(a[0]),a[0],c[0],back(c[0]),nickel);
    b.face(a[2],back(a[2]),back(c[2]),c[2],nickel);
  }
}
function villageSign(b){
  const pos=b.r.at(signS,signD),yaw=-pos.h;
  b.site(entrancePoint,yaw,()=>{
    solidAt(b,'arrival-foot',2.318,.619,1.213,0,-.496);
    solidAt(b,'arrival-crown',2.117,.236,1.002,0,.122);
    solidAt(b,'arrival-sign',1.944,6.661,.539,0,.338);
    b.box(0,-.496,0,2.318,.619,1.213,0x787777);
    b.box(0,.122,0,2.117,.236,1.002,black);
    b.box(0,.338,0,1.944,6.661,.328,iron);
    for(const s of sides)b.at(0,0,0,s===1?0:PI,()=>{
      b.panel(-.604,.349,.165,.652,6.639,.071,earth);
      b.panel(-.931,.347,.161,.044,6.646,.106,alloy);
      for(let j=0;j<10;j++){
        const x=-.261+j*.132;
        b.panel(x,.339,.166,.054,6.658,.156,j%2?salt:nickel);
        b.panel(x,.348,.318,.018,6.657,.007,alloy);
      }
      const text='ЛИСТВЯНКА';
      for(let i=0;i<text.length;i++){
        b.sign(-.634,5.741-.456*i,.228,.373,.442,text[i],'#151414','','Georgia',1.133);
        b.sign(-.65,5.753-.456*i,.243,.373,.442,text[i],'#f4f3ec','','Georgia',1.133);
      }
      lakeFacet(b,s);
    });
    b.box(0,6.994,0,1.949,.024,.661,b.winter?snow:iron);
  },pos.y+.176,true);
}
function map(b){
  // Original schematic. The road curls around the source of the Angara.
  const p=b.r.at(66865.31,37.357);
  b.site([p.x,p.z],-p.h-.431,()=>{
    for(const s of sides){
      solidAt(b,'arrival-map-upright',.069,2.746,.076,s*.913,-.531);
      b.box(s*.913,-.531,0,.069,2.746,.076,salt);
      b.box(s*.913,-.124,0,.127,.144,.143,black);
    }
    solidAt(b,'arrival-map',2.031,1.459,.114,0,.748);
    b.box(0,.748,0,2.031,1.459,.114,white);
    b.panel(0,1.146,.057,1.991,1.034,.024,0x9db697);
    b.panel(0,1.146,.083,1.992,.266,.011,0x4c879e);
    const path=[[-.963,2.177],[-.678,1.977],[-.478,1.648],[-.407,1.511],[-.173,1.471],[.147,1.482],[.421,1.414],[.934,1.401]];
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1],[u,v]=path[i];
      b.face([x,1.402,.096],[u,1.402,.096],[u,v,.096],[x,y,.096],0x508ea5);
      b.rod([x,y,.117],[u,v,.117],.009,white,4);
      b.panel(u,v+.026,.117,.037,.037,.009,i===1?0xb1322a:0x388b5a);
    }
    b.sign(.386,2.037,.122,1.177,.098,'КАРТА ЛИСТВЯНКИ','#273934','#ede5db');
    b.sign(-.405,1.249,.108,.738,.084,'ОЗЕРО БАЙКАЛ','#efefeb');
    b.sign(-.516,1.804,.133,.314,.065,'ВЫ ЗДЕСЬ','#b2292c','#f5ede1');
    for(let i=0;i<30;i++){
      const x=.497*(i%4-1.5),y=.811+.042*Math.floor(i/4);
      b.panel(x-.198,y,.064,.021,.017,.007,i%2?blue:0x9ab389);
      b.panel(x,y,.067,.256+b.random()*.103,.008,.004,0x736f6d);
    }
  },p.y+.159,true);
}
function signs(b){
  for(const [s,d,f] of [[66749.817,11.148,1],[66871.661,10.837,-1]]){
    const p=b.r.at(s,d);
    b.site([p.x,p.z],-p.h+(f===1?0:PI),()=>{
      postAt(b,'arrival-parking',.047,3.15,0,-.474);
      b.rod([0,-.474,0],[0,2.676,0],.047,nickel,7);
      b.box(0,2.032,0,.715,.717,.05,white);
      b.panel(0,2.073,.028,.647,.639,.011,blue);
      b.sign(0,2.144,.047,.459,.492,'P','#fff','','Arial',1.118);
    },p.y,true);
  }
}

function lampLine(b){
  const chain=[66752.231,66783.398,66814.613,66845.76,66875.818];
  let prev;
  for(const s of chain){
    const p=b.r.at(s,37.906),base=p.y+.213;
    const pos=b.xyz([p.x,p.z],base,true),yaw=PI*1.5-p.h;
    pole(b,...pos,yaw,7.623);
    postAt(b,'arrival-lamp',.151,7.64,...pos);
    b.shared?.bulbs?.push([p.x+2.461*Math.sin(yaw),base+7.851,p.z+2.461*Math.cos(yaw),false,7.851]);
    if(prev){
      const f=t=>prev.map((v,k)=>v*(1-t)+pos[k]*t+(k===1?6.441-2.61*t*(1-t):0));
      for(let j=0;j<7;j++)b.rod(f(j/7),f((j+1)/7),.018,black,4);
    }
    prev=pos;
  }
}
function pavement(b){
  const base=(s,d)=>b.r.at(s,d).y+.024+.055*Math.min(1,Math.max(0,(d-3.88)/10.88));
  const point=(s,d,h=0)=>{
    const p=b.r.at(s,d);
    return b.xyz([p.x,p.z],base(s,d)+h,true);
  };
  const path=(u,v,l,r,h=0,kind='road')=>{
    const n=Math.ceil((v-u)/2.421);
    for(let i=0;i<n;i++){
      const s=u+(v-u)*i/n,t=u+(v-u)*(i+1)/n;
      const road=kind==='road';
      const tint=b.winter?snow:road?0xbfbfbf:0xbdb9af;
      paving(b,[point(s,l,h),point(s,r,h),point(t,r,h),point(t,l,h)],tint,
        [l/6.4,s/6.4,r/6.4,t/6.4],kind);
    }
  };
  const lane=(u,v,d,h=.11)=>{
    const n=Math.ceil((v-u)/1.901);
    for(let i=0;i<n;i++){
      const s=u+(v-u)*i/n,t=u+(v-u)*(i+1)/n,center=b.r.at((s+t)/2,d);
      const yaw=PI/2-center.h;
      b.at(...point((s+t)/2,d),yaw,()=>{
        b.box(0,-.339,0,t-s-.016,.339+h,.229,b.winter?snow:0xd9d8d1);
      });
    }
  };
  const wall=(u,v,d,h=.107)=>{
    const n=Math.ceil((v-u)/2.142);
    for(let i=0;i<n;i++){
      const s=u+(v-u)*i/n,t=u+(v-u)*(i+1)/n;
      b.face(point(s,d,-3.891),point(t,d,-3.891),point(t,d,h),point(s,d,h),0x897e70);
    }
  };
  path(66738.241,66748.181,3.876,13.119);
  path(66875.869,66884.847,3.876,13.119);
  path(66738.241,66884.847,13.11,21.717);
  path(66742.67,66881.04,21.705,31.414);
  path(66747.131,66874.861,31.396,37.125);
  path(66747.131,66874.861,37.115,38.421,.129,'sidewalk');
  path(66868.232,66874.861,27.031,37.121,.124,'sidewalk');
  lane(66748.22,66875.796,13.224);
  lane(66747.185,66868.231,37.183,.147);
  wall(66747.141,66874.893,38.413,.134);
  wall(66742.681,66747.147,31.406,.01);
  wall(66874.849,66881.043,31.406,.01);
  for(let i=0;i<8;i++){
    const d=26.994+i*1.249;
    const p=b.r.at(66868.221,d);
    b.at(...point(66868.221,d),-p.h,()=>b.box(.623,-.178,0,1.237,.335,.211,0xe1e0d9));
  }
  // White parking dividers. Slots occupied by vehicle-park.js receive
  // their own dividers in that module and are deliberately skipped here.
  const mark=(s,l,r)=>{
    b.face(point(s-.047,l,.014),point(s-.047,r,.014),point(s+.047,r,.014),point(s+.047,l,.014),ivory);
  };
  for(let i=0;i<=38;i++){
    const s=66755.347+i*2.75;
    if(!b.hasVehicles||!((i>=1&&i<=6)||(i>=17&&i<=23)||(i>=29&&i<=33)))mark(s,31.572,36.911);
    if(!b.hasVehicles||!(i>=8&&i<=13))mark(s,13.664,18.999);
  }
  const short=(s,t,d,w=.119)=>b.face(point(s,d-w/2,.016),point(s,d+w/2,.016),
    point(t,d+w/2,.016),point(t,d-w/2,.016),ivory);
  for(let i=0;i<11;i++)short(66754.298+i*10.216,66756.995+i*10.216,25.126);
  if(b.hasVehicles){
    const rows=[[1,5,34.239],[17,6,34.239],[29,4,34.239],[8,5,16.332]].map(([i,n,d])=>
      [66755.347+(i+n*.5)*2.75,d,n,1,258085796,false,2.857]);
    parkingRows(b.extraGroup,b.r,rows,b.winter,b.shared,{paving:(x,z)=>{
      const p=b.r.past(x,z);return base(p.s,p.d);
    }});
  }
}
// Separate the highway from the grassy median. The traffic barrier along
// the asphalt is built by streets.js. Keep both access lanes completely open.
function meshFence(b,root){
  const first=66749.024,last=66874.883,d=5.62,n=47;
  const panel=new Batch();
  const foot=s=>{
    const p=b.r.at(s,d);
    return [p.x,p.y-.171,p.z];
  };
  const at=(p,h)=>[p[0],p[1]+h,p[2]];
  const local=(p,h)=>[p[0]-b.base.x,p[1]-b.base.y+h,p[2]-b.base.z];
  let prev;
  for(let i=0;i<=n;i++){
    const s=first+(last-first)*i/n,p=foot(s);
    b.box(...local(p,-.217),.066,1.614,.068,black);
    b.box(...local(p,1.373),.086,.053,.085,b.winter?snow:iron);
    if(prev){
      b.shared?.metal.contact?.edge(at(prev,-.177),at(p,-.177),.037,1.566,'arrival-fence');
      for(const h of [.147,1.331])b.rod(local(prev,h),local(p,h),.032,black,4);
      panel.quad(at(prev,.149),at(p,.149),at(p,1.331),at(prev,1.331),0xffffff,
        [i*3.97,0,(i+1)*3.97,1.742]);
    }
    prev=p;
  }
  const npx=128,bytes=new Uint8Array(npx*npx*4);
  for(let y=0;y<npx;y++)for(let x=0;x<npx;x++){
    const k=4*(x+y*npx);
    const stripe=(x+y+1)%32<3||(x-y+129)%32<3;
    bytes[k]=27;bytes[k+1]=30;bytes[k+2]=27;bytes[k+3]=stripe?255:0;
  }
  const map=new T.DataTexture(bytes,npx,npx);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  const mat=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.88,alphaTest:.237});
  mat.userData.local=true;
  panel.emit(root,mat,false,true);
}
export function entrance(b,root){
  b.extraGroup=root;
  b.hasVehicles=!!(b.shared?.solid&&b.shared?.metal&&typeof document!=='undefined');
  pavement(b);mark(b,'listvyanka-entry-stele',()=>villageSign(b));map(b);lampLine(b);signs(b);meshFence(b,root);
  for(let i=0;i<31;i++){
    const p=b.r.at(66749.617+3.983*i,10.132+b.random()*1.34);
    b.grass([p.x,p.z],.341+b.random()*.292,i%3);
  }
  for(const s of [66755.427,66778.219,66818.178,66856.39,66882.381]){
    const p=b.r.at(s,40.174);
    b.plant([p.x,p.z],5.032+b.random()*3.284,3+Math.floor(b.random()*3));
  }
}

