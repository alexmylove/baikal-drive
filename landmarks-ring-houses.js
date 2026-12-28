import {block,shoreLamp} from './lake-fixtures.js';
import {solidAt,padAt} from './landmarks-square.js';
import {mark} from './history-tags.js';
// The shore lots use their surveyed OSM ground outlines. Their facades
// are reconstructions from the 2026 travel photographs and street views.
// See qa/landmarks/RING.md for the references and uncertainty.
import * as T from 'three';
import {sheet,metal,glass,snow,PI,sides,TAU} from './landmarks-masonry.js';
import {black,salt,silver,heading,span} from './landmarks-ring-tools.js';
import {footprints} from './landmarks-ring-lots.js';

export const shoreIds=Object.keys(footprints).map(Number);
const cream=0xf0e7ce,plaster=0xf0d4a9,white=0xecebe6,stone=0xa79983;
const walnut=0x613a28,cedar=0x8c4c2b,bar=sheet(0x5b3931),coffee=sheet(0x40281d);
const chocolate=sheet(0x4b2d26),red=sheet(0x813143),zinc=sheet(0x849196);
const sky=sheet(0x467c9a),g=glass(0x4f616a),blue=sheet(0x2d6195),teal=sheet(0x357672);
export function shell(b,path,h,m,roof,build){
  const ring=path.map(([x,z])=>new T.Vector2(x,z)),reverse=T.ShapeUtils.area(ring)>0;
  const top=path.map(([x,z])=>[x,h,z]);
  for(const [a,i,j] of T.ShapeUtils.triangulateShape(ring,[]))b.face(top[a],top[j],top[i],null,roof);
  for(let i=0;i<path.length;i++){
    const j=(i+1)%path.length,a=path[reverse?j:i],c=path[reverse?i:j];
    const w=span(a,c);
    b.at((a[0]+c[0])/2,0,(a[1]+c[1])/2,heading(a,c),()=>{
      b.panel(0,-7.471,0,w,h+7.47,0,m);
      build(i,w);
    });
  }
}
function lamp(b,x,y,z){
  b.box(x,y+.371,z+.221,.073,.117,.541,black);
  b.turn(x,y,z+.431,0xf5dfaa,[[0,.083],[.384,.167]],5);
  b.turn(x,y+.375,z+.431,black,[[0,.179],[.11,.031],[.176,.021]],5);
  b.turn(x,y-.05,z+.431,black,[[0,.027],[.068,.102]],5);
  for(const s of sides)b.rod([x+.081*s,y,z+.455],[x+.145*s,y+.37,z+.447],.014,black,4);
}
function ledger(b,w,bottom,h,depth,m,inner=coffee){
  const count=Math.ceil(h/.246),pitch=h/count;
  for(let j=0;j<count;j++){
    const y=bottom+j*pitch;
    b.panel(0,y+.016,depth,w,pitch-.025,.025,m,.839+b.random()*.183);
    b.panel(0,y,depth+.019,w,.019,0,inner,.684);
  }
}
function brickSkirt(b,w,y,h){
  const H=h/6,n=Math.ceil(w/1.321);
  b.panel(0,-2.678,.019,w,h+y+2.661,0,0x76513c);
  for(let i=0;i<6;i++)for(let j=0;j<=n;j++){
    const l=w*(Math.max(0,j-(i%2?.5:0))/n-.5),r=w*(Math.min(n,j+(i%2?.5:1))/n-.5);
    if(r-l<.051)continue;
    b.panel((l+r)*.5,y+i*H,.029,r-l-.022,H-.022,0,0x9d7350,.673+b.random()*.362);
  }
}
function ticket(b,x,y,z,w,h,text,bg=blue){
  b.panel(x,y,z,w,h,.067,bg);
  b.sign(x,y+.066,z+.073,w-.123,h-.132,text,'#efede2','','Arial',.814);
}
function metalRoof(b,x,y,z,w,h,d,m,ridge=w-.56,ribs=false){
  const M=b.winter?snow:m;
  b.roof(x,y,z,w,h,d,M,ridge);
  b.box(x,y-.125,z,w,.135,d,bar);
  b.box(x,y+h-.041,z,ridge+.073,.107,.116,bar);
  if(!ribs||b.winter)return;
  for(let j=-Math.trunc(ridge/1.487);j<=Math.trunc(ridge/1.487);j++){
    for(const s of sides)b.rod([x+j*.732,y+h+.021,z],[x+j*.732,y+.016,z+s*d/2],.013,m,4);
  }
}
function verger(b,x,z,h,index=4){
  const p=b.transform(x,0,z);
  const xz=[p[0]+b.base.x,p[2]+b.base.z];
  b.plant(xz,h,index);
}
function porch(b,x,y,z,w,h,body,cap){
  solidAt(b,'legend-doorstep',w,1.641,2.073,x,y-1.621,z+.961);
  padAt(b,w,2.073,x,y+.02,z+.961);
  b.box(x,y-1.621,z+.961,w,1.641,2.073,0x797470);
  b.box(x,y+h,z+1.092,w+.731,.231,2.869,body);
  for(const s of sides){
    solidAt(b,'legend-column',.176,h,.187,x+(w/2-.131)*s,y,z+1.838);
    b.box(x+(w/2-.131)*s,y,z+1.838,.176,h,.187,body);
    lamp(b,x+(w/2-.131)*s,y+h-.471,z+1.924);
  }
  metalRoof(b,x,y+h+.211,z+1.079,w+.812,.451,2.983,cap,w-.926);
}

function turret(b,x,z,r,h,wide){
  b.at(x,0,z,PI/8,()=>{
    b.turn(0,-5,0,walnut,[[0,r],[h+5,r]],8);
    b.turn(0,-1.841,0,0x926746,[[0,r+.119],[2.978,r+.119],[3.036,r+.124],[3.122,r+.031]],8);
    for(const y of [1.216,4.417,h-.116])b.turn(0,y,0,coffee,[[0,r],[.058,r+.146],[.206,r+.142],[.274,r]],8);
    for(let i=0;i<8;i++)b.at(0,0,0,TAU*i/8,()=>{
      const d=r*.924,w=r*.767;
      // Use all eight sides of the actual base, including its timber skirt.
      const radius=r+.119;
      solidAt(b,'legend-turret',2*radius*Math.sin(PI/8),4.25,.126,
        0,-1.841,radius*Math.cos(PI/8)-.059);
      for(let j=0;j<2;j++)b.pane(0,1.797+3.095*j,d,Math.min(w*.673,1.576),1.809,
        {color:g,frame:cream,trim:.073,detail:false});
      for(const s of sides)b.panel(s*w*.471,1.217,d,w*.051,h-1.324,.08,coffee);
    });
    let y=h;
    if(wide){
      const R=b.winter?snow:red;
      b.turn(0,h,0,R,[[0,r+.33],[.4,r+.213],[1.999,r*.795],[2.791,r*.594],[3.327,r*.39]],12);
      b.at(0,h+.317,0,0,()=>{
        b.box(0,0,r*.798,1.708,1.906,.844,walnut);
        b.pane(0,.141,r*.798+.437,1.227,1.581,{frame:cream,color:g});
        b.arch(0,1.711,r*.798+.489,0,.809,.728,walnut,11,.493);
        b.arch(0,1.704,r*.798+.511,.774,.922,.791,R,11,.505);
      });
      y+=3.291;
    }else{
      b.turn(0,h-.071,0,coffee,[[0,r+.443],[.216,r+.417],[.694,r*.743]],8);
      b.turn(0,h+.517,0,walnut,[[0,r*.737],[1.823,r*.737]],8);
      for(let i=0;i<8;i++)b.at(0,0,0,TAU*i/8,()=>{
        b.panel(0,h+.764,r*.684,r*.446,1.306,.041,cream);
        b.panel(0,h+.831,r*.688+.044,r*.391,1.147,.044,g);
      });
      y+=2.271;
    }
    const R=wide?r*.62:r*.864,H=wide?2.672:3.34;
    b.turn(0,y,0,coffee,[[0,R+.133],[.129,R+.177],[.227,R+.157]],8);
    b.turn(0,y+.173,0,b.winter?snow:red,[[0,R+.183],[H,.021]],8);
    b.rod([0,y+H-.126,0],[0,y+H+.749,0],.046,salt,6);
    b.oval(0,y+H+.291,0,.103,.119,.101,silver,7);
    if(wide)for(const side of [.037,.133])b.rod([0,y+H+.559,0],[1.032,y+H+.766-side*2,0],.043,black,4);
  });
}

function legend(b,path){
  const eave=7.283;
  shell(b,path,eave,walnut,b.winter?snow:red,(i,w)=>{
    brickSkirt(b,w,-.133,1.391);
    ledger(b,w,1.243,eave-1.24,.006,walnut);
    for(const h of [1.19,4.406,7.049])b.panel(0,h,.067,w,.136,.092,coffee);
    for(const s of sides)b.panel(s*(w/2-.08),1.314,.047,.144,eave-1.372,.125,coffee);
    if(w<2.71)return;
    const n=i===6?4:Math.max(1,Math.floor(w/4.059));
    for(let j=0;j<n;j++){
      const x=w*((j+.5)/n-.5);
      if(i===6&&j===3||i===4&&j===3)continue;
      for(let k=0;k<2;k++){
        b.pane(x,1.777+k*3.077,.097,1.677,1.721,{frame:cream,color:g,trim:.071});
        b.panel(x,3.519+k*3.077,.126,1.913,.133,.154,coffee);
      }
    }
    if(i===4){
      b.pane(0,.278,.078,2.542,3.282,{panes:2,frame:bar,color:g});
      porch(b,0,.274,.261,4.587,3.234,walnut,red);
      b.steps(0,-.045,2.314,4.546,.371,3);
      ticket(b,0,3.783,2.763,5.384,.674,'ЛЕГЕНДА БАЙКАЛА',chocolate);
    }
    if(i===6||i===4)for(const s of sides)b.pipe(s*(w*.5-.392),7.282,.201,coffee);
  });
  metalRoof(b,-12.298,eave,-2.937,30.612,4.127,16.743,red,25.894,true);
  metalRoof(b,-20.777,eave,-11.672,13.264,3.531,8.739,red,8.331);
  metalRoof(b,8.592,eave,-2.259,14.874,3.403,16.713,red,10.421);
  b.at(13.461,eave,8.896,-.067,()=>metalRoof(b,0,0,0,23.769,3.884,7.217,red,19.614,true));
  turret(b,23.042,10.288,3.304,7.292,true);
  turret(b,5.347,9.443,2.977,7.267,false);
  for(const x of [10.923,17.093])b.at(x,eave,11.613,-.067,()=>{
    b.box(0,0,0,2.451,2.173,2.388,walnut);
    b.pane(0,.116,1.196,1.574,1.798,{color:g,frame:cream});
    b.box(0,2.017,.055,2.637,.241,2.783,coffee);
    metalRoof(b,0,2.212,.127,2.873,1.31,2.974,red,.051);
  });
  b.at(23.097,0,10.313,.253,()=>{
    b.panel(0,1.206,3.178,5.12,5.87,.096,0x8ba9ad);
    b.sign(0,5.474,3.281,4.516,1.195,['ЛЕГЕНДА','БАЙКАЛА'],'#f6ecda','','Georgia',.831);
    b.sign(0,1.826,3.286,4.488,2.841,['ГОСТИНИЦА','РЕСТОРАН','КОНФЕРЕНЦ-ЗАЛ'],'#f1e7d4');
  });
  for(let j=0;j<3;j++){
    const x=-8.104-j*4.974;
    b.at(x,eave+.307,3.137,0,()=>{
      b.box(0,0,0,2.422,1.84,2.374,walnut);
      b.pane(0,.072,1.241,1.494,1.45,{color:g,frame:cream});
      metalRoof(b,0,1.833,0,2.641,1.02,2.767,red,.059);
    });
  }
  // White balustrade on the water-facing terrace.
  b.box(-6.172,-7.413,-17.256,44.747,6.802,3.735,stone);
  b.box(-6.172,-.654,-17.256,44.992,.216,3.917,b.winter?snow:cream);
  for(let j=0;j<92;j++){
    const x=-28.217+j*.486;
    if(!(j%7))b.box(x,-.45,-18.938,.31,1.244,.314,cream);
    else b.turn(x,-.428,-18.938,cream,[[0,.093],[.356,.126],[.612,.081],[.948,.095]],5);
  }
  b.box(-6.114,.503,-18.938,44.647,.122,.254,b.winter?snow:cream);
}

// The pressure hull and flotation tanks are visible inside a half-cylinder
// display case in front of the museum. Its glazing is represented by fine
// steel ribs to keep the viewing angle open in both directions.
function submersible(b){
  solidAt(b,'museum-display',3.988,4.604,6.21,0,-1.521);
  b.box(0,-1.521,0,3.988,2.127,6.21,b.winter?snow:white);
  b.box(0,.596,0,4.014,.09,6.237,salt);
  for(const s of sides){
    b.box(s*1.871,.664,0,.068,.091,6.114,silver);
    b.box(s*1.881,2.976,0,.114,.111,6.128,salt);
    for(let i=0;i<5;i++)b.box(s*1.911,.674,3.074-i*1.537,.063,2.414,.066,salt);
  }
  for(let i=0;i<5;i++){
    const z=3.063-i*1.526;
    b.arch(0,3.051,z,1.841,1.919,.067,zinc,20);
    if(i===4)break;
    for(let j=1;j<10;j++){
      const a=PI*j/10;
      b.box(1.882*Math.cos(a),3.051+1.882*Math.sin(a),z-.759,.052,.04,1.533,silver);
    }
  }
  const title='БАЙКАЛЬСКИЙ МУЗЕЙ';
  for(let i=0;i<title.length;i++){
    const a=PI*(.907-.813*i/(title.length-1));
    b.sign(1.679*Math.cos(a),3.017+1.695*Math.sin(a),3.112,.239,.277,title[i],'#21947a');
  }
  b.oval(0,1.761,.319,1.003,1.016,1.701,0xe5e4d7,16);
  b.oval(0,2.772,.574,1.381,.487,1.292,white,16);
  for(const s of sides){
    const x=s*.581;
    b.box(x,.737,.27,.112,.702,2.903,black);
    b.box(x,.698,.26,.172,.07,3.645,black);
    b.rod([x,.787,1.936],[s*1.173,2.319,1.336],.045,salt,5);
    b.rod([x,2.313,2.11],[x,2.343,1.563],.215,salt,12);
    b.rod([x,2.313,2.131],[x,2.317,2.076],.152,s>0?g:0xbc4a23,12);
    b.rod([s*1.773,2.307,.46],[x,2.321,.46],.105,bar,8);
  }
  b.rod([0,1.51,2.017],[0,1.51,1.519],.239,zinc,10);
  b.rod([0,1.51,2.034],[0,1.51,1.709],.183,g,10);
  b.turn(0,3.054,-.171,0xa03b2e,[[0,.478],[.719,.414],[.776,.447],[.821,0]],10);
  b.rod([0,3.824,-.171],[0,4.695,-.171],.041,black,4);
}
// The entrance is served by a paved, curved ramp around the conifers.
// Its lip and the square flower pots share the pale stone edging.
function museumRamp(b){
  const radius=4.419, cx=13.137+radius, start=11.092;
  const sections=[(u,h)=>[13.137-u,1.012+h,start]];
  for(let i=0;i<=14;i++){
    const a=PI*.5*i/14;
    sections.push((u,h)=>[cx-(radius+u)*Math.cos(a),
      1.012-.668*i/14+h,start+.583+(radius+u)*Math.sin(a)]);
  }
  for(let j=1;j<=7;j++)sections.push((u,h)=>[cx+.751*j,.344-.359*j/7+h,start+.583+radius+u]);
  const walk=b.winter?snow:0x958477;
  for(let i=1;i<sections.length;i++){
    const a=sections[i-1],c=sections[i];
    b.face(a(1.43,0),c(1.43,0),c(-1.43,0),a(-1.43,0),walk,i%2?.97:1);
    if(!b.winter)b.rod(a(1.415,.002),a(-1.415,.002),.009,0x64584d,4);
    for(const s of sides){
      const u=1.433*s,v=1.614*s;
      const strip=(p,q,r,t,m,shade=1)=>s===1?b.face(p,q,r,t,m,shade):b.face(q,p,t,r,m,shade);
      strip(a(v,.128),c(v,.128),c(u,.128),a(u,.128),b.winter?snow:cream);
      strip(a(v,-.482),c(v,-.482),c(v,.128),a(v,.128),0xcebfac,i%2?.91:1);
      strip(a(u,.128),c(u,.128),c(u,0),a(u,0),0xc4b49f);
    }
  }
}
function museum(b,path){
  const h=12.951;
  shell(b,path,h,plaster,b.winter?snow:zinc,(i,w)=>{
    b.panel(0,-4.764,0,w,5.91,.121,stone);
    b.panel(0,1.129,.013,w,4.106,.084,0xd3cbb3);
    b.panel(0,.984,.089,w,.139,.176,0x864532);
    for(let j=0;j<7;j++)b.panel(0,1.416+j*.516,.097,w,.024,.021,0xb0a995);
    for(const [y,h,d] of [[5.101,.127,.141],[5.237,.118,.24],[12.318,.116,.095],[12.484,.181,.196],[12.773,.182,.372]])
      b.panel(0,y,.024,w,h,d,cream);
    for(const s of sides){
      b.pipe(s*(w/2-.229),12.852,.306,0x784c47);
      b.panel(s*(w/2-.482),1.147,.151,.623,11.284,.034,0xe3d6ba);
    }
    const n=i%2?11:5,step=(w-2.329)/n;
    for(let k=0;k<n;k++){
      const x=step*(k-(n-1)/2);
      for(let f=0;f<3;f++){
        const y=1.859+f*3.614;
        if(!f&&i===1&&(k===9||k===10))continue;
        if(!f&&i===0&&k===1)continue;
        b.pane(x,y,f?.068:.139,1.544,2.216,{frame:white,color:g,trim:.071,detail:false,lintel:.742});
        if(f===0)b.panel(x,y-.088,.173,1.739,.132,.231,cream);
      }
    }
  });
  metalRoof(b,0,h,0,38.326,2.572,18.384,zinc,26.317);
  for(const x of [-14.332,9.331]){
    b.box(x,13.069,-.996,1.271,2.944,1.031,0xbdaf92);
    b.box(x,15.954,-.996,1.421,.176,1.157,bar);
  }
  b.at(13.137,0,8.678,0,()=>{
    block(b,'museum-door',0,-.489,1.216,5.993,5.761,2.443,0xd5cfb6);
    b.box(0,5.137,1.168,6.301,.287,2.874,cream);
    b.box(0,5.414,1.168,6.421,.093,2.982,b.winter?snow:0x934538);
    b.pane(0,1.028,2.456,3.241,3.729,{panes:4,color:g,frame:white,lintel:.66,trim:.102});
    b.panel(0,1.02,2.539,3.071,.663,.049,white);
    for(const s of sides)b.box(s*.068,2.072,2.664,.043,.517,.049,silver);
    b.sign(0,4.837,2.617,3.049,.312,'БАЙКАЛЬСКИЙ МУЗЕЙ','#366b61');
    b.box(-3.837,2.271,.272,1.249,.917,.085,blue);
    b.sign(-3.837,2.337,.319,1.147,.757,['БАЙКАЛЬСКИЙ МУЗЕЙ','СО РАН'],'#fff');
  });
  b.at(-15.247,0,11.598,-PI/2,()=>submersible(b));
  b.box(.193,-4.31,13.271,46.491,4.298,10.242,b.winter?snow:0x908b80);
  museumRamp(b);
  for(let k=0;k<15;k++){
    const x=-19.968+2.986*k;
    const q=.021*(1-Math.abs(k-7)/7);
    b.face([x,-.161,25.376],[x+2.997,-.161,25.376],[x+2.997,-.017,18.384],[x,-.017,18.384],
      b.winter?snow:0x8c8981,1-q);
  }
  block(b,'museum-bed',-.791,-1.413,11.548,21.622,1.647,4.631,b.winter?snow:0x67684a);
  b.box(-.797,.192,13.824,22.017,.124,.291,b.winter?snow:cream);
  for(let j=0;j<10;j++){
    const x=-10.706+j*2.174;
    block(b,'museum-planter',x,.075,14.517,.987,.385,.723,stone);
    b.box(x,.431,14.517,.835,.062,.609,b.winter?snow:0x503822);
    if(!b.winter)for(let k=0;k<6;k++){
      const u=x+(k%3-1)*.233,z=14.317+Math.floor(k/3)*.299;
      b.oval(u,.561,z,.121,.154,.103,0x456433,5);
      b.oval(u+.013,.71,z,.072,.077,.068,k%3?0xe8962c:0xedb449,5);
    }
  }
  for(const x of [-10.997,-8.163,-5.653,-3.484,-.373,1.643,3.578,5.692,8.673,9.972])
    verger(b,x,11.457+b.random()*1.131,13.859+b.random()*2.47,3);
  for(const x of [-11.663,-1.68,9.633]){
    shoreLamp(b,x,-.194,15.911,3.363,.058);
    b.rod([x,-.194,15.911],[x,3.142,15.911],.058,black,5);
    b.oval(x,3.169,15.911,.224,.247,.224,white,10);
  }
  b.at(18.702,0,0,PI/2,()=>{
    b.pane(-3.017,.912,.211,2.191,3.169,{frame:white,color:g});
    b.steps(-3.017,.018,.194,3.325,.931,6,0xa99c85);
  });
}

function shaman(b,path){
  const h=3.914;
  shell(b,path,h,cedar,b.winter?snow:coffee,(i,w)=>{
    b.panel(0,-3.112,0,w,3.458,.063,0x74675b);
    ledger(b,w,.357,h-.352,.047,cedar);
    for(const s of sides)b.panel(s*(w/2-.087),.121,.087,.194,h-.126,.146,walnut);
    if(i!==3){
      if(w>5.321)for(const s of sides)b.pane(s*w*.235,1.179,.093,1.417,1.523,{frame:cream,color:g});
      return;
    }
    for(let j=0;j<7;j++){
      const x=2.431*(j-3);
      if(j===3){
        b.pane(x,.346,.103,1.794,2.61,{frame:cream,color:g,lintel:0});
        b.steps(0,-.057,.272,2.439,.411,3);
      }else{
        b.pane(x,.938,.104,1.516,1.648,{frame:cream,color:g,lintel:0});
        b.arch(x,2.534,.182,0,.784,.061,cream,11,.415);
        b.arch(x,2.528,.192,0,.711,.048,g,11,.361);
        b.arch(x,2.524,.219,.791,.895,.111,walnut,12,.44);
      }
    }
    for(let i=0;i<8;i++){
      const x=2.423*(i-3.5);
      b.box(x,-.311,2.471,.183,3.611,.191,bar);
      b.rod([x,3.336,2.516],[x,3.661,.088],.091,coffee,4);
      if(i%2)lamp(b,x,2.672,2.563);
      if(i===0)continue;
      if(i!==4){
        for(let j=0;j<7;j++){
          const u=x-2.417+j*.343;
          b.rod([u,.159,2.447],[u+.323,.973,2.447],.032,walnut,4);
          b.rod([u,.973,2.447],[u+.323,.159,2.447],.032,walnut,4);
        }
        solidAt(b,'porch-rail',2.487,.94,.136,x-1.189,.112,2.462);
        b.box(x-1.189,.972,2.462,2.487,.073,.136,bar);
      }
    }
    b.box(0,-1.433,1.216,w,1.547,2.752,b.winter?snow:walnut);
    b.box(0,-.897,4.361,2.389,.927,3.713,b.winter?snow:stone);
    padAt(b,2.389,3.713,0,.03,4.361,'tread');
    for(const s of sides)b.box(s*1.152,.008,4.309,.089,.073,3.517,stone);
    b.face([-8.966,3.229,2.661],[8.966,3.229,2.661],[8.966,3.613,.078],[-8.966,3.613,.078],b.winter?snow:g);
    ticket(b,0,3.105,2.621,4.017,.735,'КАФЕ   ШАМАН',walnut);
  });
  metalRoof(b,0,h,1.176,18.783,2.417,6.324,coffee,15.183,true);
  metalRoof(b,-.614,h,-4.06,10.817,1.979,5.968,coffee,7.953);
  b.box(3.796,4.011,-3.406,.581,2.793,.593,0x8e8071);
}
function bochka(b,path){
  const h=3.361;
  shell(b,path,h,walnut,b.winter?snow:sky,(i,w)=>{
    ledger(b,w,.446,h-.46,.041,walnut);
    b.panel(0,-4.119,0,w,4.577,.091,0x63554c);
    for(const s of sides)b.panel(s*(w/2-.142),.312,.091,.171,h-.387,.133,bar);
    if(w<6.626)return;
    const n=Math.max(2,Math.floor(w/3.451));
    for(let k=0;k<n;k++){
      const x=(k-(n-1)/2)*w/n;
      if(i===4&&k===2)continue;
      b.pane(x,1.104,.097,1.317,1.617,{color:g,frame:cream,detail:false});
      b.panel(x,2.741,.13,1.537,.186,.176,bar);
    }
    if(i===4){
      b.pane(1.817,.163,.148,2.043,2.756,{color:g,frame:coffee});
      b.box(1.813,2.841,.886,3.117,.151,1.728,b.winter?snow:sky);
      b.box(1.813,-.873,3.613,2.958,.897,7.049,b.winter?snow:stone);
      b.steps(1.817,-.018,.126,2.482,.173,2);
      for(const s of sides)block(b,'bochka-post',1.813+s*1.474,-.021,1.462,.11,2.87,.11,blue);
      ticket(b,1.813,2.681,1.798,3.709,.728,'БАЙКАЛЬСКАЯ БОЧКА');
    }
  });
  metalRoof(b,11.731,h,-.463,14.491,2.017,17.924,sky,10.299,true);
  metalRoof(b,-3.721,h,-2.678,17.793,2.398,16.847,sky,15.028,true);
  metalRoof(b,-14.307,h,.876,10.421,2.016,12.113,sky,8.987,true);
  for(const x of [3.434,12.417,14.393])verger(b,x,9.469,10.422,0);
  for(let j=0;j<8;j++){
    const x=1.182+j*2.109;
    solidAt(b,'bochka-fence',2.11,1.641,.137,x+1.047,-.159,10.814);
    b.box(x,-.159,10.814,.122,1.641,.128,walnut);
    b.box(x+1.047,.098,10.814,2.094,.389,.137,cedar);
    b.box(x+1.047,1.278,10.814,2.083,.134,.137,cedar);
    for(let k=0;k<9;k++){
      const u=x+.228*k;
      for(const s of sides)b.rod([u,.458,10.81],[u+s*.239,1.297,10.81],.024,walnut,4);
    }
  }
  b.box(-14.239,.69,6.551,1.517,1.849,.147,cream);
  b.sign(-14.239,.778,6.638,1.269,1.613,['КАФЕ','ГОСТИНИЦА'],'#343339','#ceaa71');
}
function legendPromenade(b){
  const first=67056,last=67153.7,n=36,d=5.24;
  const tone=0xe3e1d8,white=b.winter?snow:0xf0f0e9;
  const foot=s=>{
    const p=b.r.at(s,d);
    return b.xyz([p.x,p.z],p.y+.112,true);
  };
  let a=foot(first);
  for(let i=0;i<=n;i++){
    const s=first+(last-first)*i/n,c=foot(s);
    const yaw=PI/2-b.r.at(s).h;
    b.at(...c,yaw,()=>{
      solidAt(b,'legend-pier',.387,1.557,.398,0,-.413);
      b.box(0,-.413,0,.387,1.377,.398,tone);
      b.box(0,.964,0,.458,.106,.461,white);
      b.box(0,1.070,0,.331,.074,.343,tone);
    });
    if(!i)continue;
    const w=Math.hypot(c[0]-a[0],c[2]-a[2]);
    b.at((a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2,yaw,()=>{
      // Only the tile between this pair of posts is closed.
      solidAt(b,'legend-panel',w,1.425,.272,0,-.441);
      b.box(0,-.441,0,w,.548,.272,tone);
      b.box(0,.867,0,w,.117,.258,white);
      for(let j=0;j<6;j++){
        const x=(w-.358)*((j+.5)/6-.5);
        b.turn(x,.096,0,tone,[[0,.109],[.228,.134],[.565,.056],[.79,.105]],5,true);
      }
    });
    a=c;
  }
}
export function shoreBuildings(b){
  const entry={
    268:[258084489,legend,3.771],
    271:[255533616,museum,b.r.at(67780).y+.036],
    281:[907753040,shaman,b.r.at(70286).y+.014],
    284:[210754606,bochka,b.r.at(71146).y+.014]
  }[b.index];
  if(!entry)return;
  const [id,build,y]=entry,[x,z,yaw,path]=footprints[id];
  mark(b,id,()=>b.site([x,z],yaw,()=>build(b,path),y,true));
  if(b.index===268)legendPromenade(b);
}

