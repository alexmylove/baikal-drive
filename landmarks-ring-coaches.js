// Two stationary, high-roof minibuses in the pullout in front of the
// Listvyanka ticket office, independent from the traffic simulations.
// Z points forward, X runs across the axle and Y=0 is the road surface.
import {sheet,glass,metal,sides,PI,snow} from './landmarks-masonry.js';

const offWhite=sheet(0xe4e6e3),gun=sheet(0x282e33),trim=sheet(0x171b1e),tire=0x202021;
const pewter=sheet(0x999c9b),nickel=metal(0xc9cdcf),dark=glass(0x15212b),sky=glass(0x435f70);
const red=sheet(0xaa261b),amber=sheet(0xf6a027),ivory=0xe6e1d4;

function profile(b,paint){
  // h, half width, rear and front overhang, corner chamfers
  const stations=[
    [.276,.91,-3.47,3.456,.117,.141],
    [.389,.962,-3.532,3.516,.114,.169],
    [.655,.99,-3.511,3.514,.116,.166],
    [.911,1.001,-3.501,3.484,.117,.189],
    [1.052,.998,-3.499,3.398,.112,.228],
    [1.314,.987,-3.493,2.799,.093,.149],
    [1.402,.981,-3.488,2.728,.094,.141],
    [2.236,.909,-3.465,2.123,.103,.119],
    [2.376,.891,-3.461,2.023,.113,.156],
    [2.631,.854,-3.411,1.914,.143,.193],
    [2.735,.778,-3.332,1.846,.167,.177],
    [2.779,.534,-3.213,1.758,.095,.113]
  ];
  const rings=stations.map(([y,w,r,f,u,v])=>[
    [-w+v,y,f],[w-v,y,f],[w-.028,y,f-v*.329],[w,y,f-v],
    [w,y,r+u],[w-.032,y,r+u*.318],[w-u,y,r],
    [-w+u,y,r],[-w+.029,y,r+u*.311],[-w,y,r+u],[-w,y,f-v],[-w+.023,y,f-v*.329]]);
  for(let i=1;i<rings.length;i++){
    const a=rings[i-1],c=rings[i];
    for(let k=0;k<a.length;k++){
      const n=(k+1)%a.length;
      const front=(k===0||k===1||k===11),rear=k===6;
      const side=k===3||k===9;
      let m=i===1||i===2?gun:paint;
      if(i===7)m=side||rear?dark:front?sky:paint;
      if(i===6&&front)m=trim;
      b.face(a[k],a[n],c[n],c[k],m,i<=2?.716:i===4?.909:1);
    }
  }
  for(const [ring,h,m] of [[rings[0],.272,trim],[rings.at(-1),2.798,b.winter?snow:paint]]){
    for(let j=0;j<ring.length;j++){
      const u=ring[j],v=ring[(j+1)%ring.length];
      if(h>1)b.face(u,v,[0,h,-.682],null,m);
      else b.face(v,u,[0,h,-.682],null,m);
    }
  }
}

function wheel(b,side,z){
  const at=(d,r,t)=>[side*d,.359+Math.sin(t)*r,z+side*Math.cos(t)*r];
  const steps=14;
  for(let i=0;i<steps;i++){
    const a=i/steps*2*PI,c=(i+1)/steps*2*PI;
    for(const [near,r,u,v,m] of [[.822,.331,1.028,.361,tire],[1.028,.361,1.057,.308,tire],
      [1.057,.308,1.041,.208,tire],[1.041,.208,1.069,.183,pewter],[1.069,.183,1.056,.122,nickel]]){
      b.face(at(near,r,c),at(near,r,a),at(u,v,a),at(u,v,c),m);
    }
    b.face(at(1.056,.122,c),at(1.056,.122,a),at(1.081,0,a),null,gun);
    if(!(i%2)){
      b.face(at(1.095,.142,c-.063),at(1.095,.172,a+.136),at(1.095,.142,a),null,gun);
    }
    b.face(at(1.079,.089,c),at(1.079,.089,a),at(1.092,0,c),null,pewter);
    if(i<steps/2){
      b.face(at(.996,.399,c*2-.033),at(1.024,.388,c*2-.033),at(1.024,.388,a*2),at(.996,.399,a*2),gun);
      b.face(at(1.021,.441,c),at(1.025,.441,a),at(1.031,.382,a),at(1.031,.382,c),gun);
    }
  }
}
function ends(b,long,paint){
  const w=long?1.119:1.248;
  b.panel(0,.699,3.503,w,.378,.037,trim);
  for(let j=0;j<3;j++)b.panel(0,.778+j*.104,3.549,w-.041,.023,.014,pewter);
  b.panel(0,.649,3.515,1.736,.052,.059,gun);
  b.panel(0,.349,3.514,1.634,.185,.049,gun);
  b.panel(0,.411,3.564,.519,.111,.011,ivory);
  b.sign(0,.421,3.579,.501,.087,long?'А 526 ВК 38':'В 524 ТА 38','#202425');
  b.box(0,1.253,2.848,1.498,.061,.092,trim);
  for(let i=0;i<14;i++){
    const ring=(j,r)=>[Math.cos(PI*j/7)*r,.892+Math.sin(PI*j/7)*r,3.599];
    b.face(ring(i,.107),ring(i+1,.107),ring(i+1,.085),ring(i,.085),nickel);
    b.face(ring(i,.085),ring(i+1,.085),[0,.892,3.599],null,gun);
  }
  b.strip(-.047,.888,0,.941,3.6,.019,.016,pewter);
  b.strip(.047,.888,0,.941,3.6,.019,.016,pewter);
  b.strip(0,.841,0,.941,3.6,.021,.017,pewter);
  for(const side of sides){
    const q=(a,c,d,e,m)=>side===1?b.face(a,c,d,e,m):b.face(c,a,e,d,m);
    const u=w*.5+.011,h=(x,y,z)=>[x*side,y,z];
    q(h(u,.72,3.589),h(.925,.739,3.524),h(.937,1.078,3.366),h(u,1.061,3.481),gun);
    q(h(u+.019,.754,3.607),h(.903,.762,3.544),h(.911,1.03,3.392),h(u+.019,1.037,3.512),sheet(0xb5bcca));
    q(h(u+.037,.814,3.591),h(.881,.816,3.553),h(.867,.997,3.481),h(u+.038,.993,3.548),sheet(0xe4e9e9));
    q(h(.903,.762,3.544),h(.978,.816,3.365),h(.981,1.071,3.149),h(.911,1.03,3.392),sheet(0xcad3d4));
    q(h(.923,.803,3.561),h(.987,.809,3.366),h(.989,.893,3.291),h(.923,.889,3.494),amber);
    b.box(.739*side,.544,3.569,.197,.066,.052,0xb4bbb9);
    b.panel(.771*side,.479,3.571,.128,.057,.024,ivory);
    b.rod([side*.61,1.059,3.441],[side*.688,1.34,2.822],.016,pewter,4);
    const pane=(u,v)=>[u,v,2.728-.725*(v-1.402)+.026];
    b.rod(pane(side*.018,1.414),pane(side*.717,1.606),.016,trim,4);
    b.rod(pane(side*.167,1.459),pane(side*.713,1.603),.021,trim,4);
    b.rod(pane(side*.852,1.398),pane(side*.778,2.247),.045,paint,5);
    b.rod([side*.98,1.409,2.559],[side*1.152,1.513,2.481],.049,gun,5);
    b.box(side*1.182,1.432,2.478,.181,.341,.133,trim);
    b.box(side*1.179,1.461,2.405,.139,.274,.021,sky);
    b.box(side*1.184,1.521,2.553,.134,.043,.018,amber);
  }
  b.panel(0,2.351,2.064,1.362,.221,.039,long?0x164935:0x233d48);
  b.sign(0,2.369,2.108,1.293,.176,long?'526   ИРКУТСК':'ЛИСТВЯНКА','#fffce4','','Arial',.842);
  b.at(0,0,-3.486,PI,()=>{
    b.panel(0,1.432,0,1.696,.774,.025,dark);
    b.panel(0,.709,.053,.025,1.822,.01,gun);
    b.panel(0,2.431,.017,.441,.061,.022,red);
    for(const s of sides){
      b.panel(s*.869,.621,.043,.137,.683,.064,red);
      b.panel(s*.869,.832,.117,.127,.137,.008,ivory);
      b.panel(s*.869,1.171,.116,.127,.086,.011,amber);
    }
    b.panel(.394,.789,.068,.542,.123,.023,ivory);
    b.sign(.394,.801,.093,.511,.106,long?'А 526 ВК 38':'В 524 ТА 38','#262926');
    b.panel(.161,1.173,.076,.138,.059,.022,trim);
  });
}
function sideGlass(b,s,long,paint){
  const pt=(z,y,eps=0)=>[s*(.9816-(y-1.402)*.0862+eps),y,z];
  const quad=(a,c,q,d,m)=>s===1?b.face(a,c,q,d,m):b.face(c,a,d,q,m);
  const strip=(z0,z1,h0,h1,m,k=.003)=>quad(pt(z1,h0,k),pt(z0,h0,k),pt(z0,h1,k),pt(z1,h1,k),m);
  strip(-3.416,-3.23,1.399,2.24,paint);
  strip(-3.23,-3.169,1.399,2.24,trim);
  strip(-3.224,2.018,2.191,2.24,trim);
  strip(-3.221,2.021,1.399,1.444,trim);
  strip(1.237,1.381,1.386,2.24,paint);
  strip(1.383,2.01,1.446,2.192,sky);
  strip(1.167,1.237,1.406,2.236,trim);
  strip(1.376,1.432,1.402,2.214,trim,.008);
  strip(-1.449,-1.388,1.415,2.216,trim);
  for(const z of [-2.793,-2.059,-1.231,-.511,.204,.937]){
    const p=(u,y)=>pt(u,y,.007);
    quad(p(z+.157,1.496),p(z-.169,1.496),p(z-.121,1.792),p(z+.108,1.794),glass(0x24303a));
    strip(z-.102,z+.091,1.814,1.917,glass(0x26373e),.007);
  }
  for(const z of [1.32,-.151,-3.123]){
    b.box(s*1.003,.678,z,.013,.674,.017,gun);
  }
  b.box(s*1.018,.876,-.568,.057,.063,5.632,gun);
  b.box(s*1.014,.953,1.509,.033,.068,.168,trim);
  b.box(s*1.007,1.164,.932,.028,.052,.203,gun);
  b.box(s*1.004,1.157,1.555,.041,.046,.183,gun);
  b.box(s*1.073,.226,.615,.251,.084,1.501,trim);
  b.box(s*1.077,.297,.615,.226,.031,1.494,pewter);
  b.box(s*1.014,.788,.739,.038,.071,.128,amber);
  b.box(s*1.014,.791,-2.822,.038,.069,.123,amber);
  b.box(s*.946,2.362,-.604,.026,.057,5.042,paint);
  if(long){
    const sw=(z,y,x=1.006)=>[s*x,y,z];
    quad(sw(1.221,1.018),sw(-1.619,1.018),sw(-1.601,1.116),sw(1.221,1.117),0x317252);
    quad(sw(-1.615,1.018),sw(-3.32,1.187),sw(-3.32,1.346),sw(-1.615,1.117),0x267558);
    quad(sw(-1.673,.929),sw(-3.301,1.071),sw(-3.31,1.117),sw(-1.679,.993),0x6ba8ab);
  }
  b.at(s*.991,1.423,.582,s*PI*.5,()=>{
    b.panel(0,.071,-.016,1.162,.166,.024,0xf1eddc);
    b.sign(0,.079,.011,1.141,.129,long?'526   ИРКУТСК — ЛИСТВЯНКА':'524   ИРКУТСК','#26374a');
  });
}
function minibus(b,long){
  const paint=long?offWhite:sheet(0xe9e9dc);
  profile(b,paint);ends(b,long,paint);
  for(const s of sides){
    sideGlass(b,s,long,paint);
    wheel(b,s,-1.873);wheel(b,s,2.407);
  }
  b.box(0,2.773,-1.063,1.271,.191,1.176,b.winter?snow:paint);
  b.box(0,2.801,-.468,1.173,.107,.041,gun);
  b.box(0,2.778,1.041,.762,.043,.492,b.winter?snow:gun);
  b.box(0,.223,-.085,1.35,.107,6.442,trim);
}
export const stationBuses=[
  {s:71444.557,d:16.784,bearing:.019,line:526},
  {s:71448.089,d:20.183,bearing:-.106,line:524}
];
export function coachesAtStation(b){
  for(const {s,d,bearing,line} of stationBuses){
    const p=b.r.at(s,d),h=-p.h-PI/2+bearing,y=p.y+.021;
    b.site([p.x,p.z],h,()=>minibus(b,line===526),y,true);
    b.shared?.solid?.contact?.box(p.x,y,p.z,-h,2.056,7.072,2.963,'parked');
  }
}

