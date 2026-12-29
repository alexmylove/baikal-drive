// Irkutsk high-floor tram with a lowered central door and rebuilt body.
// Units in metres. The forward end faces -Z, the boarding side is +X.
import {attachFleet} from './fleet-runtime.js';
import * as T from 'three';
import {Builder,PI,TAU,sides,glass,sheet,metal,glow,snow} from './landmarks-masonry.js';
import {TRAM_SIZE} from './landmarks-tram.js';
import {Batch,boardTexture,clearGeometry} from './mesh.js';

const red=sheet(0xe73025),darkRed=sheet(0xb72322),lime=sheet(0xf1eddf);
const pearl=sheet(0xefefea),silver=sheet(0xa7aeb6),trim=sheet(0x8d9297);
const black=sheet(0x141b20),rubber=0x171b1e,steel=metal(0x7d848a),bright=metal(0xd0d5d9);
const yellow=sheet(0xffbf32),vinyl=0x425569,ink=0x20262d,light=glow(0xffedc3);
const blue=glass(0x4c7083),tinted=glass(0x2a4554),pewter=0x8e8d86;
const centers=[[-4.948,1.344,.337],[.052,1.456,.293],[5.532,1.374,.332]];
const base=TRAM_SIZE.base;
const ends=[-6.533,6.968];

function finish(b,name){
  // Use one satin-metal batch for painted skins, tyres and bright trim.
  // Only glazing and active lamps require separate optical properties.
  for(const slot of [0,2]){
    const src=b.batches[slot];
    if(!src)continue;
    const dest=b.batches[1]??={positions:[],normals:[],colors:[],uv:[],indices:[]};
    const first=dest.positions.length/3;
    for(const k of ['positions','normals','colors'])for(const n of src[k])dest[k].push(n);
    for(const n of src.indices)dest.indices.push(first+n);
    delete b.batches[slot];
  }
  const g=b.finish(name);
  for(const m of g.children){
    m.material.userData.local=true;
    if(m.name.endsWith('glass')){
      Object.assign(m.material,{transparent:true,opacity:.485,depthWrite:false,
        roughness:.125,metalness:.368,envMapIntensity:1.514,side:T.DoubleSide});
      m.castShadow=false;m.renderOrder=1;
    }
  }
  return g;
}

function cab(b,front){
  // +Z is the outside of the end face in both cab frames.
  b.at(0,0,0,front?PI:0,()=>{
    const lower=front?7.488:7.452,upper=front?6.946:7.391;
    const cheek=front?6.533:6.968;
    function pt(x,y,s=0){
      const a=T.MathUtils.clamp((y-1.383)/1.603,0,1);
      const z=lower+(upper-lower)*a;
      const half=front?1.014:.982;
      const xc=half+.024*a;
      const f=T.MathUtils.clamp((Math.abs(x)-xc)/(1.285-xc),0,1);
      return [x,y,z+(cheek-z)*f+s];
    }
    const slab=(l,r,y,h,m,w=0)=>{
      b.face(pt(l,y,w),pt(r,y,w),pt(r,y+h,w),pt(l,y+h,w),m);
    };
    slab(-1.018,1.018,.244,.443,silver);
    slab(-1.018,1.018,.687,.707,red);
    slab(-1.022,1.022,1.379,.077,black);
    slab(-1.022,1.022,1.45,1.435,blue);
    slab(-1.024,1.024,2.878,.16,black);
    slab(-1.016,1.016,3.027,.192,pearl);
    b.panel(0,.271,lower-.046,1.963,.067,.111,trim);
    b.panel(0,.652,lower-.044,1.983,.029,.064,0x70747a);
    b.panel(0,1.364,lower-.015,1.998,.043,.023,darkRed);
    b.panel(0,.187,lower-.287,.632,.153,.201,trim,.85);
    for(const s of sides){
      const a=Math.min(s*1.013,s*1.284),c=Math.max(s*1.013,s*1.284);
      slab(a,c,.244,.443,silver);
      slab(a,c,.687,.705,red);
      slab(a,c,1.384,1.571,tinted);
      slab(a,c,2.95,.238,pearl);
      const lo=s<0?-1.026:.955;
      slab(lo,lo+.071,1.39,1.559,black,.012);
      b.rod(pt(s*1.01,1.39,.015),pt(s*1.039,2.986,.024),.045,black,7);
      b.rod([s*1.274,1.393,cheek+.013],[s*1.274,3.01,cheek+.013],.047,black,6);
      b.rod(pt(s*1.014,1.388,.014),[s*1.269,1.388,cheek+.01],.035,black,6);
      if(front){
        b.panel(s*.843,.673,lower-.015,.287,.57,.047,silver);
        b.panel(s*.843,.721,lower+.032,.213,.468,.011,trim);
        for(let i=0;i<3;i++){
          const y=.806+i*.146,x=s*.843;
          b.arch(x,y,lower+.061,0,.068,.017,bright,9);
          b.arch(x,y,lower+.069,0,.05,.012,i===1?light:i===0?0xf9edce:0xe69635,9);
          b.panel(x,y-.05,lower+.073,.108,.056,.015,i===1?light:i===0?0xffead1:0xd9a04e);
        }
        // External mirrors on two arms with flexible black gaiters.
        b.rod([s*1.176,2.939,6.621],[s*1.493,2.978,6.927],.044,black,8);
        b.rod([s*1.496,2.97,6.932],[s*1.552,2.551,6.979],.041,black,6);
        b.box(s*1.542,2.14,6.989,.165,.567,.156,black);
        b.box(s*1.541,2.18,6.901,.119,.488,.018,bright);
      }else{
        b.panel(s*.859,.691,lower-.01,.144,.645,.043,silver);
        b.panel(s*.868,.758,lower+.035,.101,.496,.016,darkRed);
        b.panel(s*.867,1.115,lower+.051,.091,.114,.009,0xe29d37);
      }
    }
    // Back of the route display masks only its upper strip of windshield.
    b.panel(0,2.519,upper-.04,1.75,.384,.078,black);
    if(front){
      for(const x of [-.103,.029]){
        b.rod(pt(x,1.393,.045),pt(x-.313,2.056,.045),.018,black,5);
        b.rod(pt(x-.433,1.672,.059),pt(x-.164,2.471,.059),.017,black,5);
      }
      b.box(0,1.185,6.919,1.927,.186,.33,ink);
      b.box(0,1.285,6.764,1.637,.178,.255,ink);
      b.box(0,1.461,6.726,.797,.192,.117,black);
      for(const x of [-.76,.64])b.rod([x,1.498,6.781],[x,1.642,6.628],.021,ironGrey,5);
      b.box(.162,1.411,6.119,.621,.751,.142,vinyl);
      b.box(.162,1.301,6.332,.583,.142,.402,ink);
      b.box(.162,.838,6.238,.146,.551,.173,trim);
    }else{
      b.box(0,1.244,7.192,1.987,.232,.311,trim);
      b.box(0,1.477,7.204,.054,1.372,.068,black);
    }
    // Roof transitions from the sloping windscreen to a rounded cap.
    b.face([-1.012,3.209,upper],[1.012,3.209,upper],[1.026,3.409,cheek-.074],[-1.026,3.409,cheek-.074],b.winter?snow:pearl);
    for(const s of sides){
      const a=[s*1.012,3.173,upper],c=[s*1.282,3.151,cheek],e=[s*1.024,3.411,cheek-.075];
      if(s>0)b.face(a,c,e,null,pearl);else b.face(c,a,e,null,pearl);
    }
  });
}
const ironGrey=sheet(0x696d72);

function sidesAndDoors(b,side){
  b.at(side*1.269,0,0,side*PI/2,()=>{
    // In this frame u increases towards the nose on the boarding side.
    const wall=(a,c,y,h,m,z=.009,d=.019)=>{
      const x=-side*(a+c)/2;
      if(c>a)b.panel(x,y,z,c-a,h,d,m);
    };
    const [start,end]=ends;
    const roof=b.winter?snow:pearl;
    wall(start,end,2.928,.268,pearl,-.027,.054);
    wall(start,end,2.882,.078,black,.002,.033);
    wall(start+.023,end-.026,3.104,.112,pearl,.006,.014);
    for(let i=0;i<3;i++){
      const a=i/3*PI/2,c=(i+1)/3*PI/2;
      const cap=(u,v)=>[u,3.177+.235*Math.sin(v),-.225+.257*Math.cos(v)];
      const l=-side*(side>0?end:start),r=-side*(side>0?start:end);
      b.face(cap(l,a),cap(r,a),cap(r,c),cap(l,c),i>0?roof:pearl);
    }
    const ranges=side>0?[
      [start,-5.62,1],[-4.276,-.676,3],[.78,4.845,3],[6.219,end,1]
    ]:[[start,-5.65,1],[-5.65,-.773,4],[-.773,3.899,4],[3.899,end,3]];
    for(const [a,c,n] of ranges){
      // Passenger windows dip towards the low central platform.
      const level=t=>1.426-.409*T.MathUtils.clamp((2.29-Math.abs(t))/.578,0,1);
      const samples=[a,...[-2.29,-1.712,1.712,2.29].filter(v=>v>a&&v<c),c];
      for(let j=1;j<samples.length;j++){
        const [l,r]=[-side*samples[j-1],-side*samples[j]].sort((v,k)=>v-k);
        const q=level(l),u=level(r);
        b.face([l,.642,.03],[r,.642,.03],[r,u,.03],[l,q,.03],red);
        b.face([l,q,.047],[r,u,.047],[r,u+.059,.047],[l,q+.059,.047],black);
        b.face([l,q+.057,.029],[r,u+.057,.029],[r,2.89,.029],[l,2.89,.029],blue);
      }
      const pitch=(c-a)/n;
      b.box(-side*(a+c)/2,.819,-.083,c-a,Math.max(.175,level((a+c)/2)-.848),.128,0x535760);
      for(let j=0;j<=n;j++){
        const z=a+pitch*j,y=level(z);
        b.panel(-side*z,y,.039,j===0||j===n?.083:.057,2.927-y,.017,black);
        if(j===n||n===1||j%2)continue;
        b.panel(-side*(z+pitch/2),2.551,.042,pitch,.048,.019,black);
        b.panel(-side*(z+pitch/2),2.811,.046,pitch,.07,.012,ink);
        b.panel(-side*(z+pitch*.218),2.561,.042,.044,.281,.015,black);
      }
      wall(a,c,.581,.075,red,.011,.021);
      const points=[a,...[-4.96,-2.337,2.337,4.96].filter(t=>t>a&&t<c),c];
      for(let j=1;j<points.length;j++){
        const aa=points[j-1],cc=points[j],mid=Math.abs((aa+cc)/2);
        if(mid>=2.337&&mid<=4.96){
          wall(aa,cc,.568,.069,silver,.017,.041);
          continue;
        }
        wall(aa,cc,.238,.392,silver,-.043,.074);
        if(cc-aa>.571)b.panel(-side*(aa+cc)/2,.383,.03,cc-aa-.103,.013,.012,trim);
      }
    }
    for(const z of [-5.976,-2.117,2.093,6.521]){
      b.panel(-side*z,.743,.034,.206,.091,.033,black);
      b.panel(-side*z,.762,.066,.148,.053,.015,0xffac43);
    }
    if(side>0)for(const [z,w,y] of centers){
      b.panel(-z,y-.051,-.144,w+.106,.081,.217,trim);
      b.panel(-z,2.752,-.084,w+.109,.189,.144,black);
      for(const s of sides)b.panel(-z+s*(w/2+.011),y,-.067,.061,2.521,.097,black);
      b.box(-z,y+.021,-.211,w,.072,.417,pewter);
      b.panel(-z,y+.091,-.046,w,.039,.037,yellow);
      if(Math.abs(z)>3){
        b.box(-z,y+.091,-.382,w,.231,.331,pewter);
        b.box(-z,y+.318,-.487,w,.237,.267,pewter);
        for(const [u,t] of [[-.231,.306],[-.352,.533]])b.box(-z,y+t,u,w,.044,.041,yellow);
      }
    }
  });
}

function interior(b){
  b.box(0,.177,.177,1.123,.116,13.815,0x353639);
  b.box(0,.074,.142,1.291,.144,7.011,ink);
  for(const s of sides){
    b.box(-.208,.657,s*4.481,1.832,.22,5.087,0x747676);
    b.box(-.197,.851,s*4.223,1.806,.065,4.573,pewter);
    b.box(0,.668,s*1.642,2.274,.174,.652,pewter);
    b.box(0,.473,s*1.221,2.234,.105,.341,pewter);
    b.box(s*.596,2.974,.145,.116,.052,12.803,0xe8e5ce);
    b.rod([s*.614,2.544,-5.375],[s*.614,2.544,6.575],.022,yellow,6);
    for(const z of [-5.45,-4.167,-2.14,-.764,.784,2.124,4.734,6.543]){
      b.rod([s*.614,Math.abs(z)<1?.369:.983,z],[s*.614,2.924,z],.024,yellow,6);
      b.rod([s*.631,1.825,z],[s*.948,1.825,z],.021,yellow,5);
    }
    for(const z of [-3.92,-3.124,-2.328,2.391,3.187,3.983,4.78,6.53]){
      const x=s*.834;
      b.box(x,1.097,z,.57,.119,.473,ink);
      b.box(x,1.213,z,.558,.062,.426,vinyl);
      b.box(x,1.253,z+.192,.546,.542,.127,vinyl);
      b.box(x,1.763,z+.196,.521,.063,.133,ink);
      b.rod([x-.172,1.812,z+.203],[x+.172,1.812,z+.203],.024,yellow,5);
      b.rod([x,.88,z],[x,1.117,z],.046,steel,4);
    }
  }
  // Driver's glazed partition, lined ceiling and central low-floor section.
  b.box(0,.304,0,2.334,.049,2.176,pewter);
  b.box(0,2.949,.108,2.522,.154,13.849,lime);
  b.box(0,.877,-5.71,2.458,.601,.087,ink);
  b.box(0,1.474,-5.71,2.417,1.433,.034,tinted);
  b.box(.357,1.376,-5.71,.064,1.627,.082,black);
  b.box(-1.029,.531,.063,.35,.117,2.211,0x444954);
  b.box(-1.029,.667,.062,.348,.417,2.217,vinyl);
  b.rod([-1.188,1.154,-1.841],[-1.188,1.154,1.924],.026,yellow,5);
}

function roofGear(b){
  b.box(0,3.231,.193,2.071,.177,13.326,b.winter?snow:pearl);
  b.box(0,3.397,2.798,1.613,.233,3.763,lime);
  b.box(0,3.607,2.797,1.677,.091,3.84,b.winter?snow:trim);
  b.box(0,3.408,-.626,1.197,.141,1.599,silver);
  for(const x of sides){
    b.box(x*.633,3.416,-3.706,.087,.102,2.031,steel);
    b.rod([x*.714,3.466,-2.981],[x*.714,3.466,.946],.042,rubber,6);
    for(let i=0;i<11;i++)b.box(x*.799,3.48,1.159+i*.289,.043,.128,.131,ink);
    for(const z of [-4.503,-2.968])b.turn(x*.611,3.467,z,0x603c2b,
      [[0,.078],[.09,.088],[.158,.063],[.173,.11],[.207,.11],[.213,.064]],6);
    b.box(x*.993,3.221,.011,.036,.089,12.504,silver);
  }
  for(const z of [1.961,3.657]){
    b.turn(0,3.652,z,ironGrey,[[0,.621],[.064,.623],[.067,0]],14);
    for(let k=0;k<8;k++)b.box(0,3.721,z+(.134*k-.47),.824,.021,.047,trim);
  }
  b.box(0,3.384,5.829,1.108,.145,.822,b.winter?snow:lime);
  b.box(0,3.379,-5.776,.817,.151,.464,trim);
}

function pantograph(winter){
  const b=new Builder(winter),high=TRAM_SIZE.wire-3.68;
  b.box(0,0,0,1.437,.074,1.863,ironGrey);
  for(const s of sides){
    b.rod([-.644,.103,s*.771],[.644,.103,s*.771],.073,black,7);
    b.rod([0,.076,s*.768],[0,high*.467,s*1.558],.069,darkRed,7);
    b.rod([0,.251,s*.862],[.431,high*.451,s*1.588],.039,red,6);
    b.rod([0,.251,s*.862],[-.431,high*.451,s*1.588],.039,red,6);
    b.rod([-.513,high*.459,s*1.56],[.513,high*.459,s*1.56],.048,darkRed,6);
    for(const t of sides){
      b.rod([t*.422,high*.462,s*1.568],[t*.424,high-.126,s*.156],.025,black,6);
      b.rod([t*.411,high*.463,s*1.568],[-t*.418,high-.134,s*.148],.015,ironGrey,5);
    }
    b.rod([-.817,high-.116,s*.159],[.811,high-.116,s*.159],.038,black,6);
    b.rod([-.773,high-.036,s*.128],[.774,high-.036,s*.128],.025,steel,6);
    b.rod([s*.738,high-.046,.114],[s*.987,high-.167,.073],.031,ironGrey,5);
    b.rod([s*.986,high-.159,.082],[s*1.123,high-.382,.067],.026,ironGrey,5);
  }
  b.box(0,high-.034,0,1.437,.034,.234,0x333334);
  const g=finish(b,'КТМ · токоприёмник');
  g.position.set(0,3.68,-base/2);
  return g;
}

function slidingDoors(winter,s){
  const b=new Builder(winter);
  for(const [z,w,y] of centers){
    const sw=w/2,x=1.285,u=z+s*w/4;
    b.at(x,0,u,PI/2,()=>{
      b.panel(0,y,-.031,sw,.403,.043,black);
      b.panel(0,2.617,-.031,sw,.141,.043,black);
      for(const t of sides)b.panel(t*(sw/2-.034),y,-.031,.066,2.739-y,.043,black);
      // The inner glass is a separate inset. The dark perimeter runs all
      // the way down to the opening mechanism and rubber lower seal.
      b.panel(0,y+.391,.021,sw-.117,2.624-y-.391,.019,tinted);
      b.panel(0,y+.067,.016,sw-.039,.302,.027,ink);
      b.panel(s*(sw/2-.022),y,.042,.034,2.741-y,.009,rubber);
      b.panel(0,y+.041,.019,sw,.027,.039,silver);
      b.panel(0,1.221,.044,sw-.116,.026,.004,0x928456);
      b.panel(s*(sw/2-.094),1.281,.049,.049,.352,.032,0x9a8f79);
    });
  }
  const g=finish(b,'КТМ · створки');
  return g;
}

function axle(winter){
  const b=new Builder(winter);
  b.turn(0,-.741,0,ironGrey,[[0,.067],[1.482,.067]],9);
  for(const s of sides){
    const y=s*.762;
    b.turn(0,y-.075,0,rubber,[[0,0],[0,.331],[.019,.348],[.131,.348],[.154,.331],[.154,0]],14,true);
    const yy=y+s*.081;
    const profile=s>0?[[0,.302],[.017,.296],[.018,0]]:[[0,0],[0,.296],[.017,.301]];
    b.turn(0,yy-(s<0?.016:0),0,ironGrey,profile,14);
    b.turn(0,y-.042,0,steel,[[0,.349],[.064,.349]],14);
    b.turn(0,y-.111,0,steel,[[0,0],[0,.135],[.219,.135],[.219,0]],10);
    for(let k=0;k<6;k++){
      const a=TAU*k/6;
      b.turn(.198*Math.cos(a),y-.113,.198*Math.sin(a),rubber,[[0,0],[0,.037],[.225,.037],[.225,0]],5);
    }
  }
  const wheel=finish(b,'КТМ · колёсная пара');
  for(const mesh of wheel.children)mesh.geometry.rotateZ(-PI/2);
  return wheel;
}
function bogie(winter){
  const b=new Builder(winter);
  b.box(0,.289,0,1.256,.312,2.561,ironGrey);
  for(const s of sides){
    b.box(s*.896,.347,0,.117,.087,2.174,0x353537);
    b.box(s*.901,.171,0,.107,.116,1.203,ironGrey);
    for(let i=0;i<5;i++)b.turn(s*.977,.196+i*.059,0,0x7d7770,[[0,.121],[.037,.121]],8);
    for(const z of [-1,1])b.rod([s*.943,.385,z*.553],[s*.925,.555,z*.266],.043,trim,5);
    for(const j of sides)b.box(s*.911,.267,j*.964,.139,.174,.273,0x4f4b47);
    b.turn(s*.758,.174,0,black,[[0,.139],[.361,.138]],6);
  }
  const g=finish(b,'КТМ · поворотная тележка');
  const one=axle(winter),two=one.clone();
  one.position.set(0,TRAM_SIZE.radius,-TRAM_SIZE.wheelbase/2);
  two.position.set(0,TRAM_SIZE.radius,TRAM_SIZE.wheelbase/2);
  g.add(one,two);
  return {g,wheels:[one,two]};
}

function boards(root,v){
  if(typeof document==='undefined')return;
  const white='#fbfaf3',yellow='#ffc462',black='#161c21';
  const map=boardTexture(1024,512,c=>{
    c.fillStyle=black;c.fillRect(0,0,1024,256);
    c.textAlign='center';c.textBaseline='middle';
    c.font='bold 112px Arial';c.fillStyle=yellow;
    c.fillText('1',63,66,100);
    c.font='bold 86px Arial';c.fillText(v.dir>0?'ВОЛЖСКАЯ':'СТУДГОРОДОК',578,69,869);
    c.font='bold 72px Arial';c.fillText('1   ВОЛЖСКАЯ   —   СТУДГОРОДОК',513,197,980);
    for(let i=0;i<256;i+=9){c.fillStyle='#11191eaa';c.fillRect(0,i,1024,2);}
    for(let i=0;i<1024;i+=9)c.fillRect(i,0,2,256);
    c.fillStyle=white;c.font='bold 226px Arial';c.fillText(String(v.number),331,399,624);
    c.fillStyle=black;c.fillRect(678,256,346,256);
    c.fillStyle=yellow;c.fillText('1',850,398,183);
  });
  const a=new Batch();
  const head=[0,.751,1,.999],board=[0,.5,1,.748],fleet=[0,.006,.653,.492],route=[.672,.01,.998,.49];
  function front(x,y,w,h,uv){
    const l=x-w/2,r=x+w/2;
    const z=level=>-7.503+T.MathUtils.clamp((level-1.383)/1.603,0,1)*.542;
    a.quad([r,y,z(y)],[l,y,z(y)],[l,y+h,z(y+h)],[r,y+h,z(y+h)],0xffffff,uv);
  }
  function rear(y,w,h,uv,z){
    a.quad([-w/2,y,z],[w/2,y,z],[w/2,y+h,z],[-w/2,y+h,z],0xffffff,uv);
  }
  function side(s,z,y,w,h,uv){
    const x=s*1.333,l=z+s*w/2,r=z-s*w/2;
    a.quad([x,y,l],[x,y,r],[x,y+h,r],[x,y+h,l],0xffffff,uv);
  }
  front(0,2.573,1.801,.297,head);
  front(0,.886,.504,.278,fleet);
  rear(2.545,.446,.317,route,7.435);
  rear(.973,.363,.19,fleet,7.474);
  for(const s of sides)side(s,2.542,1.184,.467,.168,fleet);
  side(1,-2.698,2.62,1.934,.264,board);
  const m=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffe6d6,emissiveIntensity:.336,roughness:.48,alphaTest:.356});
  m.userData.local=true;
  const mesh=a.emit(root,m);mesh.name='Маршрут 1 · '+v.number;
}

function lanterns(winter){
  const lamps=[];
  for(const q of [-1,0,1]){
    const b=new Builder(winter);
    if(q)for(const z of [-7.518,7.514]){
      b.box(.842*q,1.038,z,.126,.069,.032,0xfba23d);
      b.box(1.336*q,.754,z*.807,.041,.077,.165,0xfba23d);
    }
    else for(const s of sides)b.box(.87*s,.749,7.512,.086,.328,.017,0xfe2e11);
    const group=finish(b,q?'КТМ · указатель':'КТМ · тормозные огни');
    group.children[0].material.emissive.setHex(q?0xff650c:0xed2207);
    group.children[0].material.emissiveIntensity=1.69;
    group.children[0].castShadow=false;
    lamps.push(group);
  }
  return lamps;
}

function finishSteps(steps){
  let item;
  do{item=steps.next()}while(!item.done);
  return item.value
}

export function tramModel(v,winter=false,firstDoor=null){
  return finishSteps(carSteps(v,winter,firstDoor))
}

// Build the same geometry in order. Only the approach yields between
// sections. A direct resume inside the tram zone finishes synchronously.
function* carSteps(v,winter,firstDoor){
  const b=new Builder(winter);
  cab(b,true);yield;
  cab(b,false);yield;
  for(const side of sides){sidesAndDoors(b,side);yield}
  interior(b);yield;
  roofGear(b);yield;
  const root=finish(b,'Трамвай № 1 · '+v.number);
  yield;
  boards(root,v);
  yield;
  const front=bogie(winter),rear={g:front.g.clone()};
  rear.wheels=rear.g.children.filter(m=>m.isGroup);
  front.g.position.z=-base/2;
  rear.g.position.z=base/2;
  yield;
  const pan=pantograph(winter);
  const doors=sides.map((s,i)=>i===0&&firstDoor?firstDoor:slidingDoors(winter,s));
  const signals=lanterns(winter);
  root.add(pan,front.g,rear.g,...doors,...signals);
  const rolling=[...front.wheels,...rear.wheels];
  root.rotation.order='YXZ';
  function sync(car){
    root.visible=car.active&&car.visible!==false;
    if(!root.visible)return;
    root.position.set(car.x,car.y,car.z);
    root.rotation.set(car.pitch,-car.h,0,'YXZ');
    front.g.rotation.y=car.frontAngle;
    rear.g.rotation.y=car.backAngle;
    for(const w of rolling)w.rotation.x=-car.u/TRAM_SIZE.radius;
    const q=car.door*car.door*(3-2*car.door);
    for(let j=0;j<2;j++){
      doors[j].position.set(Math.min(1,q*5)*.117,0,sides[j]*q*.692);
    }
    signals[0].visible=car.blink&&car.turn<0;
    signals[2].visible=car.blink&&car.turn>0;
    signals[1].visible=car.braking;
    pan.scale.y=1/Math.cos(car.pitch);
  }
  sync(v);
  return {root,sync};
}

function* wireSteps(live){
  const b=new Builder(false),origin=live[0].path.point(384);
  const contact=sheet(0x392f2a),suspension=sheet(0x484844);
  for(const v of live){
    const track=v.path;
    const at=(u,dh=0)=>{
      const p=track.point(u);
      return [p.x-origin.x,p.y-origin.y+TRAM_SIZE.wire+dh,p.z-origin.z];
    };
    for(let i=1;i<track.metres.length;i++){
      if(i%12===0)yield;
      const a=track.metres[i-1],z=track.metres[i];
      const count=Math.ceil((z-a)/8.16);
      for(let j=0;j<count;j++){
        const s=a+(z-a)*j/count,t=a+(z-a)*(j+1)/count;
        b.rod(at(s),at(t),.019,contact,4);
      }
    }
    const hangers=[];
    for(let u=0,n=0;u<track.length;u+=2.272){
      if(++n%96===0)yield;
      const p=track.point(u);
      if(Math.abs(p.s-1742)<20||Math.abs(p.s-2480)<21||Math.abs(p.s-2468)<11){
        if(!hangers.length||u-hangers.at(-1)>11.121)hangers.push(u);
      }else if(Math.abs(p.s-Math.round(p.s/34)*34)<1.17)hangers.push(u);
    }
    yield;
    for(const u of hangers){
      const p=at(u),q=at(u,.628);
      const h=track.tangent(u),x=1.74*Math.cos(h),z=1.74*Math.sin(h);
      b.rod(p,q,.017,suspension,4);
      b.rod([p[0]-x,p[1]+.65,p[2]-z],[p[0]+x,p[1]+.65,p[2]+z],.015,suspension,4);
      b.rod(at(u-.38,.041),at(u+.38,.041),.027,ironGrey,5);
    }
  }
  const g=finish(b,'Ленина · контактная сеть');
  g.position.set(origin.x,origin.y,origin.z);
  for(const m of g.children)m.castShadow=false;
  return g;
}

function* tramSteps(live,winter,door){
  const models=[];
  for(const v of live){
    models.push(yield* carSteps(v,winter,models.length?null:door));
    yield
  }
  const wire=yield* wireSteps(live);
  return {models,wire}
}

export class TramView {
  constructor(group,winter=false){
    this.root=new T.Group();
    this.root.name='Иркутский трамвай';
    this.winter=winter;
    this.models=[];
    group.add(this.root);
  }
  prepare(s,renderer,camera,scene,target){
    // One real door on the approach from either direction. No offscreen draw,
    // forced program query or alternate material. The model adopts it below.
    if(this.models.length||!this.source)return;
    if(!(s>=1030&&s<1280||s>3130&&s<=3380)){
      if((s<960||s>3450)&&(this.steps||this.prepared))this.cancel();
      return
    }
    if(this.prepared)return;
    if(this.steps){
      const step=this.steps.next();
      if(step.done){this.prepared=step.value;this.steps=null}
      return
    }
    const linked=!!this.firstDoor;
    const door=this.firstDoor??=slidingDoors(this.winter,sides[0]);
    this.steps=tramSteps(this.source,this.winter,door);
    if(linked||!renderer.extensions.has('KHR_parallel_shader_compile'))return;
    const pane=door.children.find(m=>m.name.endsWith('glass'));
    if(!pane)return;
    const previous=renderer.getRenderTarget();
    if(target!==previous)renderer.setRenderTarget(target);
    try{renderer.compile(pane,camera,scene)}
    finally{if(target!==previous)renderer.setRenderTarget(previous)}
  }
  update(live,driver){
    if(!live?.length)return;
    if(!this.models.length){
      if(this.source!==live){this.cancel();this.source=live}
      if(!live.some(v=>v.active))return;
      const batch=this.prepared??finishSteps(this.steps??tramSteps(live,this.winter,this.firstDoor));
      this.steps=this.prepared=this.firstDoor=this.source=null;
      this.models=batch.models;
      for(const [i,a] of this.models.entries()){
        a.old=a.root.children.slice();attachFleet(a.root,'tram'+i);
        this.root.add(a.root)
      }
      this.root.add(batch.wire);
    }
    this.root.visible=live.some(v=>v.active||v.layover>0);
    for(let j=0;j<live.length;j++){const v=live[j],a=this.models[j];a.sync(v);if(!a.root.visible)continue;const d=a.root.userData;d.setDistance(Math.hypot(driver.x-v.x,driver.z-v.z));d.setTravel(v.u);d.setDoor(v.door);d.setLights(v.braking,true,v.blink?v.turn:0);if(d.fleetId)for(const o of a.old)o.visible=false}
  }
  cancel(){
    // No staged objects have been rendered. Keep only the compiled door,
    // detached from any unfinished car, if the driver turns away.
    this.firstDoor?.removeFromParent();
    this.steps=this.prepared=null
  }
  dispose(){
    this.cancel();this.source=null;
    for(const {root} of this.models)root.userData.releaseFleet?.();
    if(this.firstDoor){clearGeometry(this.firstDoor);this.firstDoor=null}
    clearGeometry(this.root);
    this.models.length=0;
  }
}
