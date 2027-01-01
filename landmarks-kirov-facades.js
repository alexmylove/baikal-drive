import {solidAt,padAt} from './landmarks-contact.js';
// The Sukhbaatar elevation remains intact behind the Lenina works.
// 3 original levels of Vostsibugol and two open corner turrets. The proposed
// higher central tower shown in project renderings is not in this model.
import {PI,TAU,sides,glass,sheet,metal,bronze,snow} from './landmarks-masonry.js';
import {zinc,iron,chalk,alloy,deep,putty} from './landmarks-quay-tools.js';

const ochre=0xf2bc74,brick=0x9b695a,cream=0xffefda,shadow=0xc9a16d,stone=0xd7b690;
const ironwork=sheet(0x584735),cast=bronze(0xbe985e),bronzeDark=bronze(0x775129);
const eaves=sheet(0x817871),sideGlass=glass(0x455b67);

function miners(b,y){
  b.face([-6.72,y,.653],[6.72,y,.653],[0,y+3.113,.653],null,0xa8855b);
  for(const s of sides){
    b.strip(s*6.867,y-.006,0,y+3.124,.467,.349,.32,cream);
    b.strip(s*6.923,y+.177,0,y+3.258,.538,.115,.347,eaves);
    b.face([s*6.779,y,.452],[0,y+3.151,.452],[0,y+3.151,-3.228],[s*6.779,y,-3.228],eaves);
    for(let i=0;i<3;i++){
      const x=s*[.529,2.369,4.291][i],h=[2.45,1.638,.997][i];
      const lean=i?s*.334:0;
      b.oval(x+lean,y+h*.874,.771,.174,h*.107,.141,cast,6);
      b.rod([x,y+h*.403,.713],[x+lean,y+h*.771,.725],.219,cast,6);
      for(const q of sides){
        b.rod([x+lean+.171*q,y+h*.722,.818],[x+.43*q,y+h*.548,.783],.086,cast,4);
        b.rod([x+.43*q,y+h*.548,.783],[x+.47*q+s*.14,y+h*(i?.724:.362),.789],.074,cast,4);
        b.rod([x+.098*q,y+h*.437,.849],[x+.318*q,y+.093,.805],.133,cast,5);
      }
    }
    b.strip(s*1.316,y+.178,s*2.941,y+1.013,.655,.073,.11,cast);
    b.strip(s*2.572,y+1.281,s*3.244,y+.75,.655,.122,.109,cast);
  }
  for(const x of [-4.47,0,4.47])b.rod([x,y,-1.717],[x,y+5.681,-1.717],.042,iron,5);
}
function base(b,w,tower=false){
  b.panel(0,0,.012,w,4.407,.033,brick);
  for(let i=1;i<8;i++)b.panel(0,i*.546,.052,w,.021,0,0x805448);
  b.panel(0,4.291,.057,w,.171,.194,stone);
  b.panel(0,4.462,.063,w,.111,.251,eaves);
  if(!tower)return;
  b.panel(0,4.762,.047,w,.178,.152,cream);
}
function arc(b,x,y,w,z,wall=.163,window=true){
  const r=w/2;
  b.arch(x,y,z,r,r+wall,.096,cream,8);
  b.arch(x,y,z+.071,0,r,.024,window?sideGlass:shadow,8);
  b.panel(x,y,z+.089,w+.154,.099,.063,cream);
}
function bay(b,x,central=false){
  const w=central?1.536:1.324;
  for(let k=0;k<2;k++){
    const y=k?9.963:5.528;
    b.pane(x,y,.072,w,2.764,{detail:false,trim:.071,panes:2,frame:cream,lintel:.714});
    if(k&&central)arc(b,x,y+2.754,w,.091,.149);
    else if(k)b.arch(x,y+2.83,.026,1.018,1.156,.042,shadow,8);
    else b.panel(x,y+2.829,.047,w+.401,.198,.132,cream);
    if(k){
      for(let j=0;j<5;j++)b.panel(x+(j-2)*.319,y-.226,.046,.183,.16,.154,stone);
    }
  }
}
function lower(b,x,door=false){
  if(door){
    b.panel(x,.113,.096,1.878,2.962,.085,0x623d27);
    b.strip(x-1.239,3.376,x,3.946,.069,.157,.129,cream);
    b.strip(x+1.239,3.376,x,3.946,.069,.157,.129,cream);
    b.panel(x,3.089,.046,2.117,.235,.234,cream);
    for(const s of sides)b.panel(x+s*.979,.036,.089,.223,3.126,.165,cream);
  }else{
    b.pane(x,1.079,.088,1.242,1.891,{detail:false,frame:0x54453e,trim:.056,sill:false});
    for(const d of sides)b.panel(x+d*.413,3.005,.057,.689,.429,.113,cream);
  }
}
function rail(b,w,y){
  b.panel(0,y-.613,.032,w,.221,.214,stone);
  b.panel(0,y-.371,.039,w,.248,.419,cream);
  b.panel(0,y-.119,.039,w,.123,.516,eaves);
  const n=Math.floor(w/.373);
  for(let k=0;k<n;k++)b.panel((k-(n-1)/2)*w/n,y,.146,.119,.697,0,cream);
  b.panel(0,y+.689,.026,w,.117,.251,cream);
}
function tower(b,x){
  b.at(x,0,.217,0,()=>{
    b.box(0,4.38,-2.712,6.401,12.917,5.714,ochre);
    for(const s of sides){
      for(let j=0;j<19;j++)
        b.panel(s*(3.073-.093*(j%2)),4.734+.529*j,.152,.27+(j%2)*.159,.482,.149,cream);
      b.strip(s*3.245,14.279,0,15.731,.139,.199,.236,cream);
      b.strip(s*3.245,14.517,0,15.951,.131,.098,.361,eaves);
    }
    b.at(0,0,.116,0,()=>{lower(b,0,true);bay(b,0,true);});
    b.box(0,17.114,-2.731,6.782,.26,6.189,cream);
    b.box(0,17.372,-2.731,6.923,.163,6.254,eaves);
    for(let k=0;k<4;k++)b.at(0,17.541,-2.719,k*PI/2,()=>{
      for(let j=0;j<3;j++)
        b.box((j-1.5)*1.739,0,2.608,.561,3.816,.568,cream);
    });
    b.box(0,21.341,-2.717,5.853,.736,5.852,ochre);
    b.box(0,22.079,-2.717,6.238,.177,6.239,cream);
    b.box(0,22.255,-2.717,6.312,.108,6.311,b.winter?snow:eaves);
    rail(b,5.991,22.278);
    b.rod([0,22.271,-2.717],[0,26.546,-2.717],.047,iron,6);
  });
}
function central(b,w){
  b.panel(0,4.547,.004,w,12.161,.031,ochre);
  const span=3.19;
  for(let j=-2;j<=2;j++){
    bay(b,j*span,true);
    if(Math.abs(j)===2)lower(b,j*span);
  }
  for(const s of sides){
    const x=(w/2-.272)*s;
    for(let i=0;i<18;i++)b.panel(x,4.579+i*.615,.038,.554+(i%2)*.264,.576,.103,cream);
    b.pipe(x+s*.311,16.658,.175,zinc,.25,.13);
  }
  b.panel(0,0,.057,10.753,4.411,1.508,brick);
  // Three arches project with the portico below the colonnade.
  for(let j=-1;j<=1;j++){
    const x=j*span,c=j?0xe5d6c1:0x573724;
    b.panel(x,.093,1.569,2.196,2.738,.011,c);
    b.arch(x,2.824,1.573,0,1.099,.02,c,10);
    b.arch(x,2.824,1.584,1.099,1.324,.092,cream,10);
    for(const s of sides)b.panel(x+s*1.214,.047,1.584,.229,2.781,.096,cream);
    if(!j)b.panel(x,.168,1.589,.072,2.657,.043,0x27221e);
  }
  b.steps(0,-.331,1.665,4.817,.486,4,0x66544c);
  b.panel(0,4.287,.043,11.172,.237,1.796,cream);
  b.panel(0,4.522,.043,11.187,.129,1.856,eaves);
  for(let j=0;j<4;j++){
    const x=(j-1.5)*span;
    b.turn(x,4.619,1.075,cream,[[0,.604],[.192,.601],[.293,.537],
      [8.705,.439],[8.839,.546],[9.376,.718]],12,true);
    b.panel(x,13.933,.279,1.412,.236,1.57,cream);
    for(let k=0;k<5;k++)b.strip(x+(k-2)*.146,13.438,x+(k-2)*.269,13.886,1.68,.083,.061,stone);
  }
  b.panel(0,9.23,.057,9.479,.143,.619,eaves);
  for(let j=0;j<37;j++)b.panel((j-18)*.25,9.362,.641,.036,.724,.025,ironwork);
  b.panel(0,10.063,.621,9.259,.047,.046,ironwork);
  b.panel(0,14.175,.032,11.832,1.417,1.779,ochre);
  b.sign(0,14.368,1.838,11.123,1.042,'В О С Т С И Б У Г О Л Ь','#654126');
  b.panel(0,15.512,.021,w+.329,.196,1.933,cream);
  for(let i=0;i<32;i++)b.panel((i-15.5)*.568,15.733,1.796,.259,.215,.229,cream);
  b.panel(0,15.964,.025,w+.672,.286,2.107,cream);
  b.panel(0,16.251,.022,w+.769,.137,2.173,eaves);
  b.at(0,0,1.441,0,()=>miners(b,16.407));
}
// Lenina, 2026. Temporary frontage only. Local +Z points toward the road.
// Keep the recessed strip behind the hoarding and both ends of the
// covered walk open. A removable sill bridges a narrow paving joint.
function leninaWorks(b,w){
  const half=w*.5,frame=sheet(0x394142),rim=sheet(0x565c59);
  const hoard=sheet(0x454d4e),top=b.winter?snow:sheet(0x383e40);
  const rear=3.21,front=5.64,span=(w-.18)/6;
  function block(x,y,z,width,height,depth,finish,source){
    b.box(x,y,z,width,height,depth,finish);
    solidAt(b,source,width,height,depth,x,y,z);
  }
  // The mapped paving has a tapering 0.34 m drop at the north portal.
  // Cover just the joint within the frontage. Do not edit the bank or road.
  const sill=-half+.79;
  b.box(sill,-.086,4.62,1.58,.037,.42,rim);
  padAt(b,1.58,.42,sill,-.049,4.62);
  // Returns follow only the depth of the works, clear of the public path.
  block(0,-.52,rear,w,3.38,.104,hoard,'works-fence');
  for(const s of sides)block(s*(half-.052),-.52,1.58,.104,3.38,3.2,hoard,'works-end');
  for(let i=1;i<30;i++){
    const x=(i/30-.5)*w;
    b.panel(x,-.1,rear+.054,.033,2.875,0,rim);
    b.panel(x+.025,-.1,rear+.055,.017,2.875,0,frame,.67);
  }
  // Overhead slab, fascia and six open bays. All dimensions are local
  // estimates, not measured construction clearances.
  block(0,2.86,3.325,w,.133,5.05,top,'works-roof');
  b.box(0,2.694,front+.123,w,.332,.177,frame);
  b.panel(0,2.937,front+.215,w,.046,0,rim);
  for(let i=-3;i<=3;i++){
    const x=i*span;
    block(x,-.14,front,.126,2.928,.126,frame,'works-post');
    b.box(x,2.712,(front+rear)*.5,.117,.148,front-rear+.13,rim);
    b.panel(x,-.082,rear+.057,.111,2.85,.057,frame);
  }

  // Loose ochre scaffold screen. Folded strips and narrow open laps leave
  // glimpses of the intact three-storey shell. No texture or extra draw.
  const cloth=[0xc4934d,0xc79550,0xbe8d49,0xc99651],binding=0x946735;
  const z=1.154,base=2.978,height=12.92;
  for(let j=0;j<6;j++){
    const y=base+j*height/6;
    for(let i=0;i<6;i++){
      const left=w*(i/6-.5),right=w*((i+1)/6-.5);
      const mid=(left+right)*.5+.136*Math.sin(11*i+5*j);
      const fold=z+.082+.047*Math.sin(7*i+3*j),m=cloth[(3*i+j)%4];
      const p=[left,y,z],q=[mid,y-.034,fold],r=[right,y,z];
      const u=[left,y+height/6-.056,z],v=[mid,y+height/6-.09,fold],t=[right,y+height/6-.056,z];
      b.face(p,q,v,u,m);b.face(q,r,t,v,m,.94);
    }
    for(const s of sides){
      const x=s*half;
      b.face([x,y,s>0?z:0],[x,y,s>0?0:z],[x,y+height/6-.058,s>0?0:z],
        [x,y+height/6-.058,s>0?z:0],cloth[j%4],.87);
    }
  }
  for(let i=-3;i<=3;i++)b.panel((w-.045)*i/6,base,z+.018,.045,height,0,binding);
}

export function colliery(b,id){
  b.shell(id,15.069,ochre,{skirt:4.421,stone:brick,roof:eaves,lift:.144},(i,w,h)=>{
    if(i===4)return central(b,w);
    if(w<2.77)return;
    const end=i===0||i===8,front=i<=11||i===17;
    base(b,w,end);
    rail(b,w,h);
    if(end)tower(b,i===0?(-w/2+3.18):0);
    if(i===8)return;
    const n=i===2||i===6?9:Math.max(1,Math.floor((w-(end?6.511:0))/2.729));
    const dx=end?3.291:0,step=(w-.847-(end?6.522:0))/n;
    for(let j=0;j<n;j++){
      const x=dx+(j-(n-1)/2)*step;
      if(front){
        bay(b,x);
        lower(b,x);
        if(n===9&&j<8){
          b.panel(x+step/2,4.579,.052,.485,8.169,.189,cream);
          b.panel(x+step/2,12.73,.039,.873,.239,.251,cream);
        }
        if((i*3+j)%7===0)b.condenser(x-.886,8.064,.187);
      }else for(let k=0;k<3;k++)b.panel(x,k*4.391+1.214,.074,1.381,2.613,.012,sideGlass);
    }
    if(i===2||i===6||i===17)b.pipe(w/2-.293,h,.19,ironwork);
    if(i===17)b.address(w/2-2.125,3.515,.187,'СУХЭ-БАТОРА','4');
    if(i===17&&id===864549669)leninaWorks(b,w);
  });
}

function pilaster(b,x,w,y,h){
  b.panel(x,y,.086,w,h,.347,cream);
  b.panel(x,y+h-.241,.083,w+.203,.321,.476,cream);
  b.panel(x,y+h-.419,.103,w+.115,.142,.412,stone);
}
function schoolEntry(b,w){
  const c=0xe6b8a5;
  b.panel(0,.044,.017,w,11.947,.621,c);
  b.at(0,0,.697,0,()=>{
    b.panel(0,-.416,.007,w,1.116,.24,0x956e63);
    for(const s of sides){
      const x=s*(w/2-.524);
      pilaster(b,x,1.118,.701,11.002);
      for(let j=0;j<20;j++)b.panel(x,.947+.494*j,.407,1.174,.428,.071,cream);
      b.pipe(s*(w/2-.032),11.96,.418,ironwork);
      b.pane(s*4.838,1.266,.039,1.667,3.124,{trim:.102,frame:cream});
    }
    for(let i=0;i<5;i++){
      const x=(i-2)*2.514;
      b.pane(x,6.854,.102,1.651,2.211,{trim:.077,frame:cream,lintel:false});
      arc(b,x,9.029,1.673,.129,.19);
    }
    for(const s of sides)b.strip(s*5.671,12.011,0,14.767,.071,.357,.513,cream);
    b.face([-5.471,11.751,0],[5.471,11.751,0],[0,14.723,0],null,c);
    b.panel(0,11.716,.028,w+.44,.342,.491,cream);
    for(const x of [-5.037,0,5.037]){
      const y=x?12.314:14.811;
      b.turn(x,y,.109,cream,[[0,.337],[.487,.342],[.533,.41],[.709,.113],[.842,.299],[1.034,.292],[1.331,.026]],8,true);
    }
    b.pane(0,.622,.073,3.578,3.746,{panes:4,trim:.13,frame:cream,color:glass(0x454843)});
    b.box(0,4.41,1.803,7.112,.293,3.468,b.winter?snow:ironwork);
    for(const s of sides){
      for(const z of [.331,3.182])
        b.turn(s*3.1,-.143,z,ironwork,[[0,.251],[.442,.218],[.616,.091],[3.768,.077],[4.583,.273]],8);
      for(let k=0;k<8;k++)b.arch(s*(.384+.357*k),4.134,3.575,.126,.184,.037,ironwork,5);
    }
    b.steps(0,-.177,.131,5.512,.813,6,0x967f6e);
    b.sign(0,4.917,.148,7.336,.667,'ИРКУТСКИЙ ГОСУДАРСТВЕННЫЙ УНИВЕРСИТЕТ','#735346');
  });
}
export function biology(b,id){
  const salmon=0xc28775,light=0xeac0ae;
  b.shell(id,12.022,light,{skirt:5.544,stone:salmon,roof:iron,lift:-1.619},(i,w,h)=>{
    if(w<2.211)return;
    const front=i===12;
    b.panel(0,-1.444,.027,w,2.057,.082,0x99766b);
    b.panel(0,5.251,.044,w,.229,.287,cream);
    b.panel(0,5.498,.061,w,.347,.167,cream);
    b.panel(0,h-.352,.047,w,.224,.258,cream);
    b.panel(0,h-.114,.034,w,.144,.352,iron);
    const n=front?24:Math.max(1,Math.floor(w/3.397));
    for(let j=0;j<n;j++){
      const x=(j-(n-1)/2)*(w-.809)/n;
      if(front&&Math.abs(x)<7.738)continue;
      if(front){
        b.pane(x,1.368,.112,1.565,3.091,{detail:false,frame:cream});
        b.pane(x,6.841,.115,1.568,2.198,{detail:false,frame:cream,lintel:0});
        arc(b,x,9.013,1.578,.131,.17);
        pilaster(b,x-1.159,.27,.711,4.23);
        pilaster(b,x-1.159,.183,6.172,4.522);
        b.panel(x,6.02,.087,1.59,.396,0,0x916858);
      }else{
        b.panel(x,1.367,.093,1.565,3.086,0,sideGlass);
        b.panel(x,6.917,.093,1.565,2.902,0,sideGlass);
      }
    }
    if(front){
      for(const s of sides){
        pilaster(b,s*(w/2-.729),1.346,.628,10.951);
        b.pipe(s*(w/2-.121),11.969,.253,ironwork);
      }
      schoolEntry(b,15.978);
    }
  });
}
