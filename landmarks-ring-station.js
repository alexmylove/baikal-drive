import {block} from './lake-fixtures.js';
import {solidAt,postAt} from './landmarks-square.js';
import {mayak} from './landmarks-mayak.js';
// Waterfront plots opposite Mayak. Footprints come from the six tagged
// OSM ways in data/lake.json. Each local +Z axis faces Gorkogo Street.
// See qa/landmarks/SHORE.md for viewpoints and the unmapped dependencies.
import {sheet,glass,snow,sides,PI} from './landmarks-masonry.js';
import {black,salt,stone} from './landmarks-ring-tools.js';
import {barrier} from './landmarks-ring-boats.js';
import {paving} from './landmarks-ring-entrance.js';
import {parkingRows} from './vehicle-park.js';
import {coachesAtStation} from './landmarks-ring-coaches.js';

const lots={
  519206518:[22033.45,33517.355,2.3056,11.1866,9.62196],
  879815088:[22221.69,33738.705,2.24595,7.64783,11.40072],
  879815089:[22200.405,33713.70,2.25034,7.16065,10.26852],
  879815090:[22161.185,33683.015,2.116,24.37366,10.01386],
  1290220766:[22178.435,33710.53,2.32044,14.44128,9.57343],
  1557668534:[22235.43,33763.065,2.30571,6.72608,8.06474]
};
export const stationIds=Object.keys(lots).map(Number);
const chalk=0xe7e6dd,sky=glass(0x5e7684),shadow=glass(0x2d3539),wood=0x875538;
const white=sheet(0xe4e6e4),aluminium=sheet(0xa6a7a5),jade=0x73a87a,oak=0x69402c;
const cherry=sheet(0x823640),brown=sheet(0x593034),green=sheet(0x397858);
const position=(b,s,d)=>{const a=b.r.at(s,d);return [a.x,a.z]};
function site(b,id,y,f){
  const [x,z,turn,w,d]=lots[id];
  b.site([x,z],turn,()=>f(b,w,d),y,true);
}
function ledger(b,x,y,z,w,h,m,n=17){
  b.panel(x,y,z,w,h,.032,oak);
  for(let i=0;i<n;i++)b.panel(x,y+.017+h*i/n,z+.034,w,h/n-.024,.009,m,.858+.312*b.random());
}
function pane(b,x,y,z,w,h,n=2,m=chalk,g=sky){
  b.pane(x,y,z,w,h,{panes:n,color:g,frame:m,trim:.054,detail:false,lintel:.658});
}
function label(b,x,y,z,w,h,text,tone=0xefe9d9,ink='#2e3031',font='Arial',scale=.769){
  b.panel(x,y,z,w,h,.079,tone);
  b.sign(x,y+.051,z+.087,w-.144,h-.102,text,ink,'',font,scale);
}
function flowerpot(b,x,y,z,w=.856){
  b.box(x,y-.182,z,w,.877,w,0x928d82);
  solidAt(b,'station-planter',w+.055,.96,w+.055,x,y-.182,z);
  b.box(x,y+.691,z,w+.055,.087,w+.055,0xadada5);
  b.box(x,y+.772,z,w-.156,.029,w-.156,b.winter?snow:0x594633);
  if(!b.winter)for(let k=0;k<8;k++){
    const t=k*PI*.25,q=w*(k%2?.288:.194);
    const u=x+q*Math.cos(t),v=z+q*Math.sin(t);
    b.turn(u,y+.751,v,0x436034,[[0,.039],[.153,.143],[.267,.046]],4);
    b.turn(u,y+.937,v,k%3?0xab2442:0xb83a37,[[0,.099],[.084,.119],[.143,0]],4);
  }
}
function infoCentre(b){
  const w=6.131,d=3.893;
  block(b,'visitor-info',0,-2.62,0,w,5.477,d,oak);
  ledger(b,0,.224,d/2,w,2.561,0x603e2b,12);
  for(const s of sides){
    pane(b,s*1.595,.931,d/2+.055,1.633,1.348,2,white);
    if(s===1)pane(b,0,.238,d/2+.055,.973,2.237,1,white,shadow);
    b.at(s*w*.5,0,0,s*PI/2,()=>ledger(b,0,.242,0,d,2.47,oak,12));
  }
  b.box(0,2.804,0,w+.206,.248,d+.213,b.winter?snow:aluminium);
  b.steps(0,-.093,d/2,w,.337,2,wood,.539);
  label(b,-1.469,2.555,d/2+.096,3.271,.652,['ИНФОРМАЦИОННО-','ТУРИСТСКИЙ ЦЕНТР'],chalk,'#2d4556');
  label(b,1.63,2.555,d/2+.096,2.946,.652,['TOURISTS','INFORMATION'],chalk,'#293e59');
  b.box(0,.19,-2.039,w+.02,.28,.238,0x895238);
}
function ticketArch(b,w,d){
  const front=d/2;
  b.box(0,-4.051,0,w,4.319,d,0x867869);
  b.box(0,.217,0,w,3.741,d,0xe3e5e1);
  b.box(0,3.931,0,w+.285,.148,d+.301,b.winter?snow:aluminium);
  const a=-2.345,span=9.182;
  b.at(a,.124,front-.056,0,()=>{
    b.box(0,0,-4.976,span,6.15,10.376,0xdedede);
    // Laminated blue glass fills the tall central bays. The curve above
    // them belongs to the barrel roof of the cafe, not a second gable.
    const porch=(x,y,w,h,n)=>{
      b.panel(x,y,.228,w,h,.028,shadow);
      for(let j=0;j<=n;j++)b.panel(x+w*(j/n-.5),y,.267,.059,h,.043,white);
      for(const row of [y,y+h*.347,y+h*.594,y+h*.831,y+h])b.panel(x,row,.269,w,.056,.046,white);
    };
    for(const s of sides){
      b.panel(s*3.068,.011,.217,2.747,5.999,.177,0x88a7b3);
      b.panel(s*3.068,.012,.399,2.182,5.312,.027,shadow);
      for(const h of [.121,1.47,2.752,3.469,4.126,5.247])b.panel(s*3.068,h,.429,2.195,.044,.032,white);
      b.panel(s*3.068,.096,.434,.071,5.201,.029,white);
      for(const x of [1.357,4.363]){
        solidAt(b,'ticket-pier',.419,3.08,.161,s*x,-.128,.4255);
        b.panel(s*x,-.128,.345,.419,6.327,.161,white);
      }
      b.panel(s*3.059,5.876,.362,2.518,.306,.138,white);
    }
    porch(0,2.581,2.646,3.857,3);
    b.pane(0,.143,.271,2.637,2.44,{detail:false,trim:.08,panes:2,frame:white,color:sky});
    label(b,0,2.59,.453,4.117,.814,'Шуры-Муры',chalk,'#a2171d','Georgia',.906);
    const rib=4.465,high=2.26,top=6.128;
    const curve=(u,z)=>[rib*Math.sin(u),top+high*Math.cos(u),z];
    for(let i=0;i<16;i++){
      const lo=PI*(i/16-.5),hi=PI*((i+1)/16-.5);
      const v=curve(lo,.266),k=curve(hi,.266);
      b.face(v,k,curve(hi,-10.209),curve(lo,-10.209),b.winter?snow:aluminium);
      b.face([0,top,.26],k,v,null,shadow);
      b.face([0,top,-10.198],curve(lo,-10.198),curve(hi,-10.198),null,0xb7bdbe);
      b.strip(v[0],v[1],k[0],k[1],.266,.091,.119,white);
    }
    for(let i=-4;i<=4;i++){
      const x=i*.917,h=high*Math.sqrt(1-(x/rib)**2);
      b.panel(x,top,.276,.066,h,.063,aluminium);
    }
    b.panel(0,top+.895,.289,8.121,.067,.039,aluminium);
    b.steps(0,-.23,.47,4.192,.386,3,0x77665e);
    for(const s of sides)flowerpot(b,s*1.94,.104,.874,.647);
  });
  // Street view looking southwest. The bus ticket booth is southeast of
  // the entrance. The opposite, green-roofed wing has three windows.
  b.box(-9.417,.014,front+.98,5.043,.252,2.354,0x917d69);
  b.box(-9.417,3.509,front+1.179,5.123,.196,2.816,b.winter?snow:salt);
  label(b,-9.438,3.104,front+2.357,5.173,.771,'КАССА',0x355684,'#f4f3e7');
  label(b,-9.438,2.771,front+2.351,5.173,.407,'ТУРИСТИЧЕСКАЯ ИНФОРМАЦИЯ',0xe8e8d8,'#447657');
  for(const x of [-11.573,-9.569,-7.051]){
    block(b,'ticket-canopy',x,.237,front+2.037,.193,2.724,.217,green);
    b.panel(x,.267,front+2.149,.056,2.679,.017,white);
  }
  pane(b,-10.57,.899,front+.009,2.303,1.712,2,green);
  pane(b,-8.163,.262,front+.015,1.778,2.391,2,green);
  b.panel(7.23,3.291,front,9.827,.41,.376,jade);
  for(const x of [3.171,5.703,8.218,11.676])b.box(x,-.25,front+.197,.253,3.601,.256,jade);
  for(const x of [4.354,6.917,9.869])pane(b,x,1.061,front+.038,1.426,1.573,2,white);
  b.box(6.822,3.693,front+.031,10.837,.178,.831,b.winter?snow:aluminium);
  b.pipe(6.51,4.659,front+.63,salt);
  b.steps(7.258,-.096,front,9.827,.363,2,0x9d8b7b,.633);
  for(const x of [4.156,10.756])flowerpot(b,x,-.083,front+3.475);
  b.at(15.767,0,2.368,-.137,()=>infoCentre(b));
  // Service elevations are visible from the lake and from the side lane.
  // Continue the window rhythm and metal seams back around the barrel roof.
  b.at(0,0,-front,PI,()=>{
    for(const x of [-10.372,-7.443,-4.271,8.314,10.733])pane(b,x,1.056,.011,1.641,1.732,2,white);
    for(const x of [-.747,2.345,5.437]){
      pane(b,x,.812,.233,2.459,2.058,2,white,sky);
      pane(b,x,3.911,.233,2.459,1.749,2,white,shadow);
    }
    b.panel(2.345,3.296,.229,9.189,.177,.122,jade);
    b.panel(2.345,5.924,.227,9.189,.192,.117,white);
    for(const x of [-11.823,-2.433,7.119,11.816])b.pipe(x,3.902,.274,salt);
    for(const side of sides){
      b.box(side*8.796,.184,.441,6.167,.143,1.138,stone);
      b.box(side*8.796,3.671,.174,6.165,.129,.484,jade);
    }
  });
  for(const side of sides)b.at(side*w*.5,0,0,side*PI/2,()=>{
    for(const x of [-2.917,0,2.917])pane(b,x,.956,.023,1.835,1.713,2,white);
    b.panel(0,3.316,.012,d,.338,.156,jade);
    b.pipe(d*.5-.253,3.913,.213,salt);
  });
  for(let j=0;j<7;j++){
    const z=front-1.159-j*1.319;
    for(const s of sides)b.box(a+s*4.608,3.971,z,.063,2.211,.045,aluminium);
  }
}
// OSM 1290220766, east end seen past the Mayak benches (Jan 2025).
// Local X runs from the water to the street. Keep the existing retail
// perimeter and the closed entrance. The return onto the flat roof is inferred.
function promenadeEnd(b,d){
  const edge=d/2,split=1.354,left=-edge+.176,span=split-left;
  const honey=0xad7742,sill=0x936135,roof=sheet(0x463738),cap=b.winter?snow:roof;
  const middle=(split+edge)/2;
  // Timber skirt under a single wide glazed front. Use the same three
  // glazing samples as the previous window bays for stable adjacent plots.
  b.panel(0,.072,.008,d,3.267,.018,honey);
  const step=span/3;
  for(let i=0;i<3;i++){
    const x=left+(i+.5)*step;
    b.panel(x,.939,.029,step-.056,1.774,.012,glass(0x555856),.88+.23*b.random());
    b.panel(x-step/2,.912,.031,.068,1.845,.03,oak);
  }
  b.panel((left+split)/2,.064,.03,span,.836,.012,sill);
  for(let j=1;j<28;j++)b.panel(left+j*span/28,.075,.043,.012,.821,0,oak);
  for(const y of [.851,2.702])b.panel((left+split)/2,y,.042,span,.098,.026,wood);
  for(const x of [left,split])b.panel(x-.035,.06,.036,.132,2.973,.037,wood);
  // Pale framed entrance with amber transoms and side panels.
  const w=(edge-split)/3;
  for(let j=0;j<3;j++){
    const x=split+(j+.5)*w;
    b.panel(x,.105,.028,w-.07,2.575,.012,j===1?shadow:glass(0x795034));
    b.panel(x,2.716,.031,w-.046,.303,.014,0x9b5d24);
    if(j!==1)b.panel(x,.105,.044,w-.07,.601,.007,honey);
  }
  for(let j=0;j<=3;j++)b.panel(split+w*j,.066,.049,.066,3,.032,white);
  for(const y of [.076,2.666,3.012])b.panel(middle,y,.05,3*w,.072,.037,white);
  for(const side of sides)b.panel(middle+side*w,.687,.053,w,.065,.031,white);
  b.panel(middle+w*.385,1.02,.049,.037,.28,.047,aluminium);
  // Short pitched edge over the window. Keep its ridge below the entrance peak.
  const l=-edge-.23,r=split+.19;
  b.face([l,3.08,.574],[r,3.08,.574],[r,3.884,.008],[l,3.884,.008],cap);
  b.face([l,3.884,.008],[r,3.884,.008],[r,3.498,-.34],[l,3.498,-.34],cap);
  b.box((l+r)/2,3.014,.55,r-l,.115,.126,roof);
  for(let j=0;j<=21;j++){
    const x=l+(r-l)*j/21;
    b.rod([x,3.091,.579],[x,3.894,.012],.018,cap,4);
  }
  for(const x of [l,r]){
    const a=[x,3.08,.574],k=[x,3.884,.008],t=[x,3.498,-.34],v=[x,3.08,-.34];
    if(x===l)b.face(a,k,t,v,roof);
    else b.face(v,t,k,a,roof);
  }
  const peak=4.674,half=1.5*w+.138;
  for(const side of sides){
    const x=middle+side*half;
    const A=[x,3.09,.469],B=[middle,peak,.469],C=[x,3.09,-1.074],D=[middle,peak,-1.074];
    if(side<0)b.face(A,B,D,C,cap);
    else b.face(B,A,C,D,cap);
    b.strip(x,3.09,middle,peak,.461,.079,.046,roof);
  }
  for(const z of [.452,-1.074]){
    const a=[middle-half,3.073,z],k=[middle+half,3.073,z],t=[middle,peak,z];
    if(z>0)b.face(a,k,t,null,roof);
    else b.face(k,a,t,null,roof);
  }
  b.box(middle,3.064,.361,half*2,.08,.257,roof);
}
function coffeeHouse(b,w,d){
  const front=d/2;
  b.box(0,-4.091,0,w,4.157,d,0x867869);
  b.box(-3.002,.058,0,w-6,3.319,d,0xd3be96);
  b.box(-3.046,3.346,0,w-5.571,.163,d+.346,b.winter?snow:aluminium);
  b.box(4.216,.061,0,5.972,3.127,d,oak);
  b.box(4.217,3.149,0,6.144,.217,d+.198,b.winter?snow:black);
  b.at(4.218,0,front,0,()=>{
    b.panel(0,.098,.019,5.931,2.833,.071,0x775135);
    b.panel(0,1.036,.092,4.953,1.216,.014,shadow);
    b.box(0,1.002,.497,5.071,.139,.931,wood);
    label(b,0,2.349,.15,5.907,.971,['COFFEE','LIKE'],0x2e3332,'#efeede','Arial',.937);
    b.box(0,2.19,.326,5.687,.138,.608,black);
    block(b,'coffee-post',-2.893,.082,.281,.189,2.389,.219,black);
    for(let i=0;i<8;i++){
      const x=-1.944+.477*i;
      b.box(x,1.094,.461,.224,.098,.294,i%3?oak:chalk);
    }
    b.at(3.018,0,-1.426,PI*.5,()=>{
      ledger(b,0,.066,.044,2.543,2.731,wood,14);
      pane(b,0,.901,.097,1.813,1.441,1,black);
      label(b,0,2.421,.114,2.469,.846,['COFFEE','LIKE'],0x272d30,'#f1f1ef','Arial',.891);
    });
  });
  const a=-3.024;
  b.panel(a,.129,front+.012,7.928,2.954,.078,0xc3ac86);
  b.box(a,3.017,front+.811,8.429,.178,2.278,b.winter?snow:0x9d8b63);
  for(const s of [-1,0,1]){
    pane(b,a+s*2.568,.783,front+.118,2.164,1.564,2,wood);
    block(b,'station-canopy',a+s*3.814,.086,front+1.846,.131,3.003,.131,wood);
  }
  b.steps(.164,-.109,front,13.964,.221,2,stone,.645);
  b.at(0,0,-front,PI,()=>{
    for(const x of [-5.744,-3.011,.419,3.191,5.827])
      pane(b,x,.821,.056,1.861,1.794,2,x<0?black:wood);
    for(const side of sides){
      b.box(side*3.554,2.896,.353,7.018,.183,.779,b.winter?snow:wood);
      b.pipe(side*(w*.5-.211),3.369,.232,black);
    }
    b.box(0,.041,.593,w+.123,.173,1.215,stone);
    for(let i=0;i<11;i++)b.box(w*(i/10-.5),.136,1.129,.052,1.066,.051,black);
    for(const y of [.613,1.18])b.box(0,y,1.129,w+.051,.054,.052,black);
  });
  b.at(-w*.5,0,0,-PI/2,()=>promenadeEnd(b,d));
  b.at(8.579,0,2.715,0,()=>{
    block(b,'station-stall',0,-.047,0,2.721,2.867,4.184,wood);
    b.roof(0,2.815,0,3.017,1.167,4.306,b.winter?snow:black,.021);
    b.panel(0,.889,2.092,2.126,1.163,.041,shadow);
    b.panel(0,.047,2.092,2.651,.826,.097,0xc78252);
  });
}
function roller(b,x,y,z,w,h){
  b.panel(x,y,z,w,h,.066,0xc4c5c1);
  b.panel(x,y+h-.123,z+.057,w+.075,.227,.157,white);
  for(const s of sides)b.panel(x+s*(w/2-.031),y,z+.046,.091,h,.061,aluminium);
  const n=Math.max(7,Math.round(h/.141));
  for(let i=1;i<n;i++)b.panel(x,y+i*h/n,z+.071,w-.13,.014,0,0x969da0);
}
function gableRoof(b,w,d,y,h,m){
  const end=d/2+.319,W=w/2+.346;
  for(const s of sides){
    const x=s*W;
    b.face([-W,y,s*end],[0,y+h,s*end],[W,y,s*end],null,oak);
    b.face([-W,y,s*end],[W,y,s*end],[0,y+h,s*end],null,oak);
    b.face([0,y+h,s*end],[x,y,s*end],[x,y,-s*end],[0,y+h,-s*end],b.winter?snow:m);
    b.box(x,y-.092,0,.126,.159,2*end,m);
    b.strip(-W,y,0,y+h,s*end,.112,.085,m);
    b.strip(0,y+h,W,y,s*end,.112,.085,m);
    if(!b.winter)for(let k=1;k<11;k++){
      const z=2*end*(k/11-.5);
      b.rod([0,y+h+.031,z],[x,y+.025,z],.016,m,4);
    }
  }
  b.box(0,y+h-.041,0,.124,.146,2*end+.141,m);
}
// OSM 879815089, the long side facing the row of benches. Local -X on
// the lot faces increasing route distance. Keep the unseen side separate.
function pavilionGable(b,w,d,h,rise){
  const span=d+.638,half=span*.228,front=.442,ridge=-w/2,peak=h+rise;
  const roof=b.winter?snow:cherry,trim=0xe6c397;
  b.face([-half,h,front],[half,h,front],[0,peak,front],null,0xc79864);
  // Board joints and the short red skirt below the timber triangle.
  for(let i=-8;i<=8;i++){
    const u=i/10;
    b.panel(u*half,h+.308,front+.012,.022,rise*(1-Math.abs(u))-.34,0,0x96623d);
  }
  b.face([-half,h,front+.031],[half,h,front+.031],
    [.864*half,h+.319,front+.019],[-.864*half,h+.319,front+.019],roof);
  for(const s of sides){
    const x=s*half,a=[0,peak,front+.123],e=[x,h,front+.123];
    const c=[x,h,.346],r=[0,peak,ridge];
    if(s>0)b.face(a,e,c,r,roof);
    else b.face(e,a,r,c,roof);
    b.strip(x,h,0,peak,front+.023,.117,.107,trim);
    for(let i=0;i<14;i++){
      const t=(i+.5)/14;
      b.panel(x*(1-t)-s*.064,h+rise*t-.113,front+.084,.083,.132,0,trim);
    }
  }
  // Narrow timber spine with seven crosspieces on the lakeward slope.
  const ladder=-span*.26;
  const at=t=>[ladder,h+.092+rise*t,.346+(ridge-.346)*t];
  b.rod(at(.016),at(1),.077,0x856347,4);
  for(let i=0;i<7;i++){
    const [x,y,z]=at(.105+.135*i);
    b.box(x,y+.029,z,.56,.077,.116,b.winter?snow:0xb59268);
  }
}
function shuttered(b,w,d){
  const front=d/2,h=3.116,rise=2.362;
  b.box(0,-.583,0,w,h+.583,d,0xd5b28a);
  b.box(0,-.723,0,w+.097,.921,d+.094,0x776a5d);
  gableRoof(b,w,d,h,rise,cherry);
  for(const s of sides)b.at(s*w*.5,0,0,s*PI/2,()=>{
    ledger(b,0,.231,0,d,h-.251,0xa67648,17);
    for(const side of sides){
      roller(b,side*2.339,.376,.05,3.912,2.633);
      b.box(side*(d/2-.116),.021,.096,.167,h,.182,oak);
      b.box(side*.324,.061,.084,.162,3.161,.171,0x794833);
    }
    if(s<0){
      pavilionGable(b,w,d,h,rise);
      return;
    }
    b.box(0,3.159,.168,3.386,.888,.281,oak);
    b.panel(0,3.309,.329,2.892,.582,.042,shadow);
    b.face([-1.711,4.047,.376],[1.711,4.047,.376],[0,5.026,.376],null,0xdabc91);
    for(const side of sides){
      const x=side*1.871;
      b.face([0,5.04,.446],[x,4.011,.446],[x,4.011,-1.63],[0,5.04,-2.841],b.winter?snow:cherry);
      b.strip(x,4.011,0,5.04,.443,.127,.097,brown);
    }
  });
  ledger(b,0,.222,front,w,h-.227,0xcca778,19);
  roller(b,-1.557,.58,front+.071,2.656,2.092);
  for(const x of sides)for(let i=0;i<15;i++){
    const Y=.261+.188*i;
    b.turn(x*(w/2-.094),Y,front+.074,i%2?oak:0xa1734d,[[0,.103],[.086,.146],[.176,.105]],6);
  }
  roller(b,1.223,.241,front+.074,1.954,2.412);
  b.box(0,2.711,front+.492,5.327,.161,1.108,b.winter?snow:cherry);
  b.steps(1.121,-.064,front,2.164,.271,2);
  b.box(-.899,3.63,-1.973,.218,2.354,.239,black);
  b.at(0,0,-front,PI,()=>{
    ledger(b,0,.224,0,w,h-.267,0xc49b67,18);
    for(const x of [-1.742,1.742])pane(b,x,.772,.104,1.813,1.534,2,brown);
    pane(b,0,3.489,.364,1.617,.964,2,brown);
  });
}
function kiosk(b,w,d,light=false){
  const front=d/2,c=light?0xcdbe9c:0xe9d2a7;
  b.box(0,-.841,0,w,4.179,d,c);
  b.box(0,-.825,0,w+.06,1.061,d+.05,0x89756a);
  gableRoof(b,w,d,3.338,1.712,cherry);
  for(const s of sides)b.at(s*w*.5,0,0,s*PI/2,()=>{
    ledger(b,0,.244,0,d,3.021,c,19);
    const n=Math.floor(d/3.19);
    for(let j=0;j<n;j++){
      const x=d*((j+.5)/n-.5);
      if(light||j%2)pane(b,x,.872,.092,1.927,1.566,2,white);
      else roller(b,x,.511,.088,2.567,2.287);
    }
    b.box(0,3.223,.137,d+.367,.159,.254,brown);
  });
  ledger(b,0,.21,front,w,3.107,c,20);
  for(const s of sides)pane(b,s*w*.281,.679,front+.083,2.181,1.794,2,brown);
  pane(b,0,.211,front+.078,1.198,2.306,1,white);
  const notice=light?'ДАУРИЯ-ТУР':'СУВЕНИРЫ';
  label(b,0,2.586,front+.144,w-.531,.591,notice,light?0x365979:0x91482d,'#f8ebd9','Arial',.858);
  b.steps(0,-.153,front,3.125,.364,3);
  b.at(0,0,-front,PI,()=>{
    ledger(b,0,.22,0,w,3.058,c,18);
    pane(b,-1.577,.759,.078,2.197,1.659,2,white);
    pane(b,1.52,.244,.079,1.161,2.394,1,brown);
    b.box(1.519,2.798,.542,1.898,.123,1.136,b.winter?snow:cherry);
    b.steps(1.519,-.216,0,1.754,.474,3);
  });
  if(light)b.at(w*.596,0,front-.887,.416,()=>{
    solidAt(b,'station-atm',1.124,2.381,1.243,0,-.081,0);
    b.box(0,-.081,0,1.124,2.381,1.243,0x347258);
    b.panel(0,.624,.631,1.061,1.221,.056,0xcccece);
    b.panel(0,1.183,.691,.702,.475,.027,black);
    b.panel(0,.967,.712,.51,.076,.057,shadow);
    label(b,0,1.893,.623,1.082,.27,'БАНКОМАТ',green);
  });
}
function lodge(b,w,d){
  const front=d/2;
  b.box(0,-5.616,0,w,5.972,d,0x92867a);
  b.box(0,.334,0,w,6.434,d,oak);
  // Squared logs and alternating visible ends around each corner.
  const fascia=0xc39c71,log=0x694234;
  for(let k=0;k<4;k++){
    const face=k%2?d:w;
    b.at(k%2?(k===1?w/2:-w/2):0,0,k%2?0:k===0?front:-front,k*PI*.5,()=>{
      ledger(b,0,.341,0,face,6.423,log,25);
      for(const side of sides){
        for(let i=0;i<13;i++)b.panel((face/2-.078)*side,.358+.504*i,.049,.261,.232,.153,0x8e5e3f);
        b.panel(side*(face/2-.414),.411,.05,.143,6.217,.118,fascia);
      }
      const n=k%2?3:4;
      for(let j=0;j<n;j++){
        const x=(face-.841)*((j+.5)/n-.5);
        for(let l=0;l<2;l++){
          if(k===0&&!l&&(j===1||j===2))continue;
          const y=1.091+l*3.114;
          b.panel(x,y-.103,.052,1.739,1.936,.064,fascia);
          pane(b,x,y,.127,1.534,1.693,2,white);
          b.panel(x,y+1.695,.116,1.939,.154,.118,0x735039);
        }
      }
      b.panel(0,3.349,.049,face,.163,.147,0x4c382a);
      b.panel(0,6.514,.049,face,.191,.167,0xd1bb93);
    });
  }
  gableRoof(b,w+.277,d+.273,6.769,2.664,green);
  pane(b,0,7.166,front+.465,1.599,.986,2,white);
  b.panel(0,.296,front+.061,1.731,2.535,.137,wood);
  pane(b,0,.351,front+.18,1.477,2.275,2,oak);
  b.steps(0,-.021,front+.034,3.144,.366,3);
  b.box(0,2.728,front+1.039,3.858,.153,2.164,green);
  gabledAwning(b,front,2.771);
  label(b,2.057,1.251,front+.088,1.583,.726,['ЛИСТВЯНСКОЕ','ЛЕСНИЧЕСТВО'],0x305b40,'#efe7ce');
  for(const s of sides)b.pipe(s*5.214,6.476,front+.317,salt);
}
function gabledAwning(b,z,y){
  for(const side of sides){
    const x=side*1.92;
    b.face([0,y+.808,z+2.252],[x,y,z+2.252],[x,y,z],[0,y+.808,z],b.winter?snow:green);
    b.face([0,y+.808,z+2.252],[0,y+.808,z],[x,y,z],[x,y,z+2.252],b.winter?snow:green);
    block(b,'forester-porch',side*1.602,-.186,z+1.91,.132,3.007,.132,oak);
    b.strip(x,y,0,y+.808,z+2.251,.158,.073,green);
  }
  b.face([-1.916,y,z+2.241],[1.916,y,z+2.241],[0,y+.808,z+2.241],null,green);
}
// These masonry/iron contacts use the exact visible box/panel transform.
// No .18 m generic basement pad: in particular the gate lacks a plinth.
// Each fence bar/rail has its real narrow volume, not an invisible closure.
function foresterSolid(b,id,x,y,z,w,h,d){
  if(!b.base)return;
  solidAt(b,id,w,h,d,x,y,z);
  b.fixtures.at(-1).push(0);
}
function masonry(b,s0,s1,d){
  const N=Math.ceil((s1-s0)/2.819),length=(s1-s0)/N;
  for(let i=0;i<N;i++){
    const s=s0+length*(i+.5),p=b.r.at(s,d);
    b.site([p.x,p.z],-p.h-PI/2,()=>{
      b.box(0,-.429,0,length+.031,2.362,.295,0x938e84);
      foresterSolid(b,'forester-wall',0,-.429,0,length+.031,2.362,.295);
      b.box(0,1.896,0,length+.043,.107,.416,b.winter?snow:0xbbb5a3);
      foresterSolid(b,'forester-wall-cap',0,1.896,0,length+.043,.107,.416);
      for(let j=0;j<7;j++){
        const count=3+(j%2);
        for(let k=0;k<count;k++){
          const w=length/count;
          b.panel(w*(k+.5-count/2),j*.257+.063,.148,w-.016,.232,.024,
            [0x9d9787,0xb8a998,0x9d9589,0xaea394][Math.floor(b.random()*4)],.837+b.random()*.231);
        }
      }
    },p.y-.041,true);
  }
}
function forester(b){
  site(b,519206518,b.r.at(71215).y+.027,lodge);
  const a=b.r.at(71202.31,13.917);
  b.site([a.x,a.z],-a.h-PI/2,()=>{
    b.box(0,-2.729,0,8.073,5.714,6.672,0x847b6f);
    // The foundation continues below the road on the lake-facing slope.
    // Use this same body and site transform; no phantom box below its base.
    foresterSolid(b,'garage',0,-2.729,0,8.073,5.714,6.672);
    for(const s of sides)b.at(s*4.043,0,0,s*PI/2,()=>{
      ledger(b,0,.116,0,6.684,2.856,0x928d84,16);
      pane(b,0,1.124,.082,1.181,.776,2,0xcecbb8);
    });
    ledger(b,0,.108,3.351,8.057,2.858,0x877e71,16);
    roller(b,1.881,.155,3.428,2.397,2.326);
    b.roof(0,2.964,0,8.713,1.387,7.121,b.winter?snow:0x6a6d6c,7.067);
  },a.y+.018,true);
  masonry(b,71190.896,71205.334,6.387);
  const marks=[71205.34,71207.619,71210.098,71212.538,71213.783,71216.361,71218.683,71221.227,71223.814,71226.183];
  for(let i=0;i<marks.length;i++){
    const x=marks[i],p=b.r.at(x,6.387),h=p.y-.092;
    b.site([p.x,p.z],-p.h-PI/2,()=>{
      b.box(0,-.229,0,.371,2.256,.373,0x9e6648);
      foresterSolid(b,'forester-pillar',0,-.229,0,.371,2.256,.373);
      for(let j=0;j<14;j++)b.panel(0,.062+j*.144,.191,.371,.018,.002,0xb68b68);
      b.box(0,2.047,0,.461,.107,.462,b.winter?snow:black);
      foresterSolid(b,'forester-pillar-cap',0,2.047,0,.461,.107,.462);
      b.roof(0,2.154,0,.451,.16,.445,b.winter?snow:black);
      if(!i)return;
      const w=x-marks[i-1];
      if(i!==5){
        b.box(w/2,-.357,0,w,.614,.256,0x81796a);
        foresterSolid(b,'forester-plinth',w/2,-.357,0,w,.614,.256);
      }
      for(const y of [.271,1.627,1.815]){
        b.box(w/2,y,0,w,.053,.064,black);
        foresterSolid(b,'forester-rail',w/2,y,0,w,.053,.064);
      }
      for(let j=1;j<=12;j++){
        const u=(w-.325)*j/13+.168;
        b.panel(u,.232,-.018,.034,1.677,.049,black);
        // panel uses z..z+d, the contact box uses the centre.
        foresterSolid(b,'forester-bar',u,.232,.0065,.034,1.677,.049);
      }
      if(i===5)label(b,w*.319,1.318,.086,.454,.293,'2',green);
    },h,true);
  }
  for(const s of [71202.731,71205.714,71221.781]){
    const p=b.r.at(s,8.927);b.plant([p.x,p.z],6.952+b.random()*3.691,1,p.y-.134);
  }
}
function stationCourt(b,root){
  const level=(s,d)=>b.r.at(s).y+.006+.008*Math.min(1,d/15);
  const pt=(s,d,h=0)=>b.xyz(position(b,s,d),level(s,d)+h,true);
  // Kiosks stand above a level apron projecting over the natural bank.
  // Leave the road/kerb mesh to lake-street.js and follow the parking taper.
  function court(chain,kind='road',tone=0xc6c0b9){
    for(let i=1;i<chain.length;i++){
      const [a,l,u]=chain[i-1],[c,q,v]=chain[i],n=Math.ceil((c-a)/3.918);
      for(let j=0;j<n;j++){
        const rise=(x,z,k)=>x+(z-x)*k/n;
        const s=rise(a,c,j),t=rise(a,c,j+1);
        const d=rise(l,q,j),e=rise(l,q,j+1),f=rise(u,v,j),g=rise(u,v,j+1);
        paving(b,[pt(s,d),pt(s,f),pt(t,g),pt(t,e)],b.winter?snow:tone,
          [d/6.4,s/6.4,f/6.4,t/6.4],kind);
        b.face(pt(s,f,-5.311),pt(t,g,-5.311),pt(t,g),pt(s,f),0x897f70);
        const m=i%2?0x998e7e:0x92887c;
        const offset=(u,d,y)=>pt(u,d+.016,y);
        b.face(offset(s,f,-5.042),offset(t,g,-5.042),offset(t,g,-.177),offset(s,f,-.177),m,.873);
        for(const y of [-.881,-1.836,-2.791])
          b.face(offset(s,f+.018,y),offset(t,g+.018,y),offset(t,g+.018,y+.034),offset(s,f+.018,y+.034),0x776b5e);
        // The quay lip sits below the pavement. Stop a vehicle on the water
        // side against the retaining wall, never add a barrier on the deck.
        const wall=(u,v)=>{
          const [x,y,z]=offset(u,v+.071,-5.219);
          return [x+b.base.x,y+b.base.y,z+b.base.z];
        };
        b.shared?.solid?.contact?.edge(wall(s,f),wall(t,g),.092,5.103,'quay-wall');
        b.rod(offset(s,f+.071,-.116),offset(t,g+.071,-.116),.092,0xb7af9e,4);
      }
    }
    if(b.index>=285)mayak(b,chain,level);
    const back=([s,d,e])=>b.face(pt(s,d,-4.871),pt(s,e,-4.871),pt(s,e),pt(s,d),stone);
    back(chain[0]);back(chain[chain.length-1]);
  }
  if(b.index===284){
    court([[71190,4.091,9.81],[71200,4.091,17.42],[71210,4.091,20.233],[71221,4.091,21.861],[71227,4.091,14.427]],
      'gravel',0xaba9a4);
  }
  if(b.index===285){
    court([[71388.2,4.515,19.219],[71397,8.931,25.521],[71409,8.931,29.194],
      [71437.44,8.931,33.101],[71449,8.931,35.88],[71458.151,4.516,35.547],
      [71464,4.516,35.475],[71470.912,6.303,36.691],[71479,6.303,36.871],
      [71496,6.303,36.947],[71500,6.303,36.836]]);
    if(b.shared?.metal&&typeof document!=='undefined'){
      parkingRows(root,b.r,[[71401.16,14.071,4,1,71398,false,2.691],
        [71438.05,16.764,3,1,71435,false,2.601],[71455.54,20.264,3,1,71455,false,2.601],
        [71482.9,6.476,3,1,71483,false,2.654],[71496.78,6.476,2,1,71497,false,2.654]],
        b.winter,b.shared,{paving:(x,z)=>{const a=b.r.past(x,z);return level(a.s,a.d)}});
    }
    for(const s of [71397.44,71406.911,71426.821,71430.926]){
      const p=b.r.at(s,10.64);
      b.site([p.x,p.z],-p.h,()=>{postAt(b,'station-post',.208,.572,0,-.067);b.turn(0,-.067,0,0xa9a59b,[[0,.208],[.561,.143],[.572,0]],6)},level(s,10.64),true);
    }
    for(const [s,d,ang] of [[71444.382,11.971,0],[71446.162,10.061,PI*.5]]){
      const p=b.r.at(s,d);
      b.site([p.x,p.z],ang-p.h,()=>{
        solidAt(b,'station-stop',3.381,.786,.789,0,.02,0);
        b.box(0,.036,0,3.241,.71,.712,0x77533b);
        for(let j=0;j<5;j++)b.box(0,.728,j*.143-.285,3.381,.077,.131,0x8c644d);
        for(const z of sides)b.panel(0,.141,z*.362,3.126,.529,.033,0x2d456c);
        for(const x of [-1.527,0,1.527])b.box(x,.02,0,.129,.73,.789,0xd6aa3b);
      },level(s,d),true);
    }
  }
  if(b.index===286){
    court([[71500,6.303,36.836],[71514,6.303,36.287],[71538,6.303,27.448],
      [71546,4.543,27.753],[71555.04,4.543,26.531]]);
    const rightEdge=[[71539.22,7.139],[71549.852,7.333],[71551.732,16.955],[71551.548,25.025]];
    barrier(b,rightEdge.map(([s,d])=>position(b,s,d)),b.r.at(71545).y+.012,1.532);
  }
}
export function stationPlots(b,root){
  if(b.index===284)forester(b);
  if(b.index===285){
    site(b,879815090,b.r.at(71424).y+.021,ticketArch);
    site(b,1290220766,b.r.at(71456).y+.023,coffeeHouse);
    site(b,879815089,b.r.at(71473).y+.025,shuttered);
    coachesAtStation(b);
  }
  if(b.index===286){
    site(b,879815088,b.r.at(71506).y+.026,kiosk);
    site(b,1557668534,b.r.at(71533).y+.028,(b,w,d)=>kiosk(b,w,d,true));
  }
  stationCourt(b,root);
}

