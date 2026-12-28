// The bread and flower kiosk, the former Friendship House, school No. 15,
// and the short frontage on the way to the Sedova junction.
import {PI,TAU,sides,glass,sheet,metal,snow} from './landmarks-masonry.js';
import {zinc,iron,chalk,alloy,deep,putty} from './landmarks-quay-tools.js';
import {solidAt} from './landmarks-square.js';
import {footprints} from './landmarks-quay-paths.js';

const cream=0xf0eee4,tile=0xe3e1d7,port=0x6a2c2a,cocoa=0x422c27;
const umber=sheet(0x5e3b2b),wood=0x805038,plinth=0x67605c;
const glassShop=glass(0x42545a),shadow=0x292929,slate=sheet(0x57534c);

function canopy(b,w){
  const n=10,r=b.winter?snow:sheet(0xe4cda9);
  const a=i=>{const t=PI*.5*i/n;return [2.841+1.336*Math.cos(t),-.442+2.031*Math.sin(t)]};
  for(let i=0;i<n;i++){
    const [y,z]=a(i),[u,v]=a(i+1);
    const p=[-w/2,y,z],q=[w/2,y,z],s=[-w/2,u,v],t=[w/2,u,v];
    b.face(p,s,t,q,r);
    b.face(p,q,t,s,0xb09272);
    for(let k=0;k<=4;k++){
      const x=w*(k/4-.5);
      b.rod([x,y,z],[x,u,v],.042,umber,5);
    }
  }
  b.box(0,2.786,1.574,w+.17,.128,.145,umber);
}
function displayCase(b,x,florist){
  b.panel(x,.049,.015,4.181,2.807,.051,cocoa);
  b.pane(x-.609,.633,.096,2.725,1.712,
    {panes:2,sill:false,detail:false,lintel:.824,frame:wood,color:glassShop});
  b.pane(x+1.39,.305,.095,1.107,2.16,
    {panes:1,detail:false,sill:false,lintel:.792,frame:wood,color:glassShop});
  b.panel(x,2.466,.087,4.183,.443,.081,umber);
  b.sign(x,2.505,.175,3.994,.351,florist?'БЕЛЛЬ ФЛЕР':'СВЕЖИЙ ХЛЕБ','#fff5d5','','Georgia',.821);
  b.panel(x+1.804,1.338,.18,.042,.417,.047,zinc);
  if(!florist){
    b.panel(x-.643,1.157,.159,2.648,.031,.182,wood);
    for(let j=0;j<7;j++){
      const u=x-1.785+j*.357;
      b.oval(u,1.245,.23,.137,.063,.078,j%3?0xbc7942:0xb86137,5);
    }
  }else if(!b.winter){
    for(let i=0;i<4;i++){
      const u=x-1.604+i*.573;
      b.turn(u,.243,.429,0x646458,[[0,.127],[.495,.214],[.534,0]],6);
      solidAt(b,'flowerpot',.376,.534,.376,u,.243,.429);
      for(let j=-1;j<2;j++){
        const point=[u+.167*j,.942+b.random()*.211,.415+b.random()*.087];
        b.rod([u,.651,.432],point,.027,0x597341,4);
        b.turn(...point,[0xeeadbf,0xce3950,0xf5c24d][j+1],[[0,.048],[.113,.092],[.142,0]],6);
      }
    }
  }
}
export function kiosk(b,id){
  b.shell(id,3.094,wood,{skirt:.239,stone:plinth,roof:slate,lift:.019},(i,w,h)=>{
    b.panel(0,2.925,.013,w,.171,.132,umber);
    b.grid(w,.262,2.628,.019,.287,2.573,0x633f32,.021);
    if(i===2){
      b.pad(0,.026,1.566,w+.363,3.49,0xad9988);
      b.panel(0,.193,.018,7.161,2.613,.05,cocoa);
      for(const s of sides){
        const x=s*5.746;
        displayCase(b,x,s<0);
        b.box(s*3.481,0,1.487,.105,2.856,.109,umber);
        solidAt(b,'local-canopy-656136256',.105,2.856,.109,s*3.481,0,1.487);
        b.pane(s*2.236,.559,.086,2.05,1.832,{color:glassShop,frame:wood,lintel:0,sill:false,detail:false});
      }
      b.panel(0,.18,.105,1.996,2.344,.183,0x291e18);
      b.panel(0,.341,.31,1.681,2.073,.022,glass(0x695a49));
      b.panel(0,.214,.343,.066,2.243,.032,wood);
      b.sign(0,2.566,.143,4.199,.263,'ЦВЕТЫ','#c89f86');
      canopy(b,7.341);
      b.address(7.409,2.999,.15,'ЛЕНИНА','54/1');
      b.roof(0,3.081,-5.641,w+.481,1.238,11.876,b.winter?snow:slate,6.672);
    }else{
      const n=i===0?4:2;
      for(let j=0;j<n;j++){
        const x=w*((j+.5)/n-.5);
        b.pane(x,.614,.041,2.517,1.846,{frame:wood,panes:3,sill:false,detail:false});
        b.panel(x,.231,.041,2.696,.324,.054,cocoa);
        b.panel(x,.319,.104,2.556,.154,.014,wood);
      }
    }
  });
}

export function clubhouse(b,id){
  const brick=0x803827,trim=0x9b4838;
  b.shell(id,8.805,brick,{stone:0x604137,skirt:.656,roof:slate,lift:-.15},(i,w,h)=>{
    b.panel(0,h-.379,0,w,.237,.204,tile);
    b.panel(0,h-.154,0,w,.158,.356,b.winter?snow:slate);
    b.panel(0,3.341,.021,w,.152,.113,putty);
    if(i===1||i===2){
      for(let n=0;n<Math.floor(w/.444);n++)b.panel((n+.5)*.444-w/2,h-.553,.029,.141,.184,.131,tile);
      b.grid(w,.67,h-.712,.014,4.12,.196,0x733125,.013);
    }
    for(let j=-2;j<3;j++){
      const x=j*3.284;
      for(let f=0;f<2;f++){
        const y=1.227+f*3.293,m=f?glass(0x445661):glass(0x39464d);
        b.panel(x,y,.031,1.322,1.837,.02,m);
        b.arch(x,y+1.823,.061,0,.659,.046,m,8,.556);
        b.arch(x,y+1.823,.105,.694,.879,.079,trim,8,.557);
        b.panel(x,y,.083,.073,2.156,.027,shadow);
        b.panel(x,y+1.402,.083,1.381,.065,.025,shadow);
        b.panel(x,y-.123,.036,1.579,.121,.137,trim);
      }
    }
    if(i===1){
      b.roof(0,h,-8.622,w+.354,2.076,17.92,b.winter?snow:slate,4.791);
      b.address(-7.396,2.523,.084,'ЛЕНИНА','54');
    }
  });
}

function schoolFence(b){
  const ring=footprints[1051272546],fence=sheet(0x414742);
  for(const i of [1,2,3,4,5,6,7,8]){
    const [x,z]=ring[i],[u,v]=ring[i+1],len=Math.hypot(u-x,v-z);
    const n=Math.ceil(len/2.563);
    for(let k=0;k<n;k++){
      const t=(k+.5)/n,a=x+(u-x)*t,c=z+(v-z)*t,p=b.r.past(a,c);
      const y=p.y-b.base.y;
      b.at(a-b.base.x,y,c-b.base.z,Math.atan2(z-v,u-x),()=>{
        const w=len/n;
        // Only the eight drawn spans. Leave the remaining outline open.
        solidAt(b,'school-post',.079,2.82,.094,-w/2,-.55,0);
        solidAt(b,'school-panel',w,2.111,.05,0,-.018,.021);
        b.box(-w/2,-.55,0,.079,2.82,.094,fence);
        for(const y of [.196,1.901])b.box(0,y,0,w,.043,.039,fence);
        for(let l=-6;l<=6;l++)b.panel(w*l/13,-.018,.021,.036,2.111,0,fence);
      });
    }
  }
}
export function school15(b,id){
  b.shell(id,15.389,tile,{stone:port,skirt:.664,roof:slate,lift:-.183},(i,w,h)=>{
    if(w<5)return;
    const main=i===7;
    const n=main?21:Math.floor(w/3.468);
    b.panel(0,h-.18,.067,w,.269,.211,b.winter?snow:slate);
    if(main||i===6||i===8)b.grid(w,.711,h-.881,.029,1.483,1.244,0xbcbab1,.025);
    for(let k=0;k<n;k++){
      const x=w*((k+.5)/n-.5),middle=main&&Math.abs(k-10)<2;
      if(main&&!middle)b.panel(x,.724,.045,2.29,8.65,.012,port);
      for(let f=0;f<4;f++){
        if(middle&&f<2)continue;
        b.pane(x,1.257+f*3.562,.069,middle?1.409:2.271,2.361,
          {panes:middle?1:2,frame:cream,lintel:.751,detail:false,sill:false});
      }
    }
    if(!main)return;
    for(const s of sides){
      b.panel(s*3.886,.059,.053,.967,14.914,.239,tile);
      b.panel(s*2.556,.121,.083,.853,9.713,1.039,tile);
      b.panel(s*2.556,.016,.082,.879,.492,1.05,port);
      b.pipe(s*5.47,h,.33,iron);
      b.pipe(s*26.32,h,.314,iron);
    }
    b.panel(0,3.448,.103,6.238,6.43,.981,tile);
    b.panel(0,9.72,.131,6.721,.941,1.113,cream);
    b.panel(0,4.307,1.116,3.885,4.818,.113,0x899eaa);
    b.sign(0,4.722,1.249,3.411,4.144,['ШКОЛА','№ 15'],'#f2eee7','#738995','Georgia',.682);
    b.panel(0,.081,.088,4.201,3.396,.192,shadow);
    b.pane(0,.243,.326,2.523,2.744,{panes:2,frame:cream,lintel:.414,sill:false,detail:false});
    b.steps(0,-.091,.646,4.469,.404,3);
    b.address(-28.904,2.818,.111,'ЛЕНИНА','56');
    b.pad(0,-.084,4.911,12.363,10.664,0xae9a89);
    b.pad(.377,-.101,16.438,4.716,12.539,0xb6a698);
  });
  schoolFence(b);
}
