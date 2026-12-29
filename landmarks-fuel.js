// The original city service station and two surveyed country forecourts.
// Driveway geometry and physics share station coordinates and grades.
import * as THREE from 'three';
import {Builder,PI,TAU,sides,sheet,glass,metal,glow,snow} from './landmarks-masonry.js';
import {Batch,boardTexture} from './mesh.js';
import {FUEL,rng,fuelLane,fuelPylon,fuelSigns} from './route.js';
import {islandPaint} from './city-ring.js';
import {servicePose,serviceGrade,fuelStops} from './fuel-stops.js';

const navy=sheet(0x282a2b),steel=sheet(0xbfc4c1),white=sheet(0xecefe9);
const amber=sheet(0xffcb04),graphite=sheet(0x272d31),silver=metal(0xb5babe);
const windowGlass=glass(0x7490a1),concrete=0x9b9790,cable=0x212224,rubber=0x111314;
const warm=glow(0xffedc1),lamp=glow(0xfff8eb),red=sheet(0xb2382e);
const nozzle=[sheet(0x509244),sheet(0xdd8521),sheet(0x363738)];
const grades=['92','95','ДТ'];
const palette=['#569452','#e08a24','#373f47'];
const ink='#232427',sky='#e9f2ee',orange='#ffcc08';

// All duplicate pump screens, brand plates and the road pylon share one atlas.
function signs(stop){
  const ros=!stop||stop===fuelStops[1],brand=ros?'РОСНЕФТЬ':'ОМНИ';
  const dark=ros?'#222424':'#06394d',accent=ros?'#ffcd03':'#28c195';
  const entries=new Map();
  if(typeof document==='undefined')return {entries};
  const W=2048,H=1536;
  const map=boardTexture(W,H,c=>{
    let x=4,y=4,row=0;
    const rect=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
    const text=(s,x,y,px,color=sky,max=1800,align='center',family='Arial')=>{
      c.font='bold '+px+'px '+family;
      c.textBaseline='middle';c.textAlign=align;c.fillStyle=color;c.fillText(s,x,y,max);
    };
    const line=(p,width,color)=>{
      c.lineJoin='round';c.lineCap='round';c.strokeStyle=color;c.lineWidth=width;
      c.beginPath();p.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.stroke();
    };
    const draw=(name,w,h,background,render)=>{
      if(x+w>W-4){x=4;y+=row+7;row=0;}
      if(y+h>H)throw Error('Station sign atlas overflow');
      c.save();c.translate(x,y);
      rect(0,0,w,h,background);render(w,h);c.restore();
      entries.set(name,[(x+.5)/W,1-(y+h-.5)/H,(x+w-.5)/W,1-(y+.5)/H]);
      x+=w+7;row=Math.max(row,h);
    };
    draw('brand',833,138,dark,()=>{
      rect(0,0,834,9,accent);rect(0,129,834,9,accent);
      text(brand,421,76,108,ros?'#ffd334':'white',745);
    });
    draw('shop',647,111,ink,()=>text('МАРКЕТ  /  КОФЕ',324,61,73,sky,610));
    draw('coffee',427,125,orange,()=>text('КОФЕ 24/7',215,68,72,ink,400));
    draw('price',449,783,stop?dark:ink,()=>{
      if(stop){
        rect(0,0,449,25,accent);text(brand,224,105,73,ros?accent:'white',410);
        text(ros?'АЗС №66':'АЗС №34',224,213,62,'white',394);
      }else{
        rect(0,0,449,226,accent);
        text(brand,225,85,73,dark,412);
        text('БАЙКАЛЬСКАЯ',225,171,39,dark,378);
      }
      const price=['57.30','62.80','72.50'];
      for(let j=0;j<3;j++){
        const top=292+j*118;
        rect(22,top,123,106,palette[j]);text(grades[j],82,top+58,76,'white');
        rect(148,top,275,106,'#0c1822');
        text(price[j],285,top+56,84,'#ffe2a0',258,'center','Consolas,monospace');
      }
      rect(0,671,449,112,orange);text('КОФЕ   •   24/7',223,733,59,ink,413);
    });
    draw('screen',314,230,'#16232b',()=>{
      for(let j=0;j<3;j++){
        const sy=12+j*69;
        rect(13,sy,183,58,'#b1ceab');
        text(['0.00','0.00','62.80'][j],181,sy+32,50,'#18241e',157,'right','Consolas,monospace');
        text(['₽','Л','₽/Л'][j],250,sy+32,31,sky,84);
      }
    });
    draw('grades',368,106,ink,()=>{
      for(let j=0;j<3;j++){
        rect(5+121*j,4,114,98,palette[j]);
        text(grades[j],61+121*j,58,77,'white');
      }
    });
    for(let i=1;i<=4;i++)draw('n'+i,123,126,ink,()=>text(String(i),62,71,109,'white'));
    draw('entry',346,129,ink,()=>{
      if(stop){
        text('ВЪЕЗД',225,69,55,sky,195);
        line([[27,62],[110,62]],12,accent);line([[54,35],[27,62],[54,89]],12,accent);return
      }
      text('ВЪЕЗД',121,69,55,sky,195);
      line([[235,62],[319,62]],12,orange);line([[292,35],[319,62],[292,89]],12,orange);
    });
    draw('exit',346,129,ink,()=>{
      text('ВЫЕЗД',123,69,54,sky,198);
      line([[235,62],[319,62]],12,orange);line([[292,35],[319,62],[292,89]],12,orange);
    });
    draw('exitLeft',346,129,ink,()=>{
      text('ВЫЕЗД',221,69,54,sky,201);
      line([[25,62],[109,62]],12,orange);line([[52,35],[25,62],[52,89]],12,orange);
    });
    draw('24',188,132,orange,()=>text('24',94,71,101,ink));
    draw('pay',328,91,ink,()=>text('ОПЛАТА',164,48,57,sky,303));
    draw('noFire',139,139,'#f5f2e7',()=>{
      c.beginPath();c.arc(69,69,55,0,TAU);c.strokeStyle='#bc352e';c.lineWidth=11;c.stroke();
      rect(37,71,66,13,ink);line([[39,59],[35,52],[42,44],[37,32]],5,ink);
      line([[31,31],[108,108]],12,'#bc352e');
    });
  });
  return {entries,map};
}

class Station extends Builder{
  constructor(route,winter,stop=null){
    super(winter);
    this.route=route;this.stop=stop;
    this.base=stop?servicePose(route,stop):route.at(FUEL);
    this.axis=stop?this.base:route.at(FUEL,63);
    this.signs=signs(stop);this.plates=new Batch();this.paint=new Batch();
    this.random=rng(3875);
  }
  // Local X increases along the road, Z points right from the forecourt.
  fromRoad(offset,d,h=0){
    const s=(this.stop?.s??FUEL)+offset;
    const p=this.route.at(s,d),a=this.axis;
    if(this.stop)p.y=serviceGrade(this.route,this.stop,s,d);
    const x=p.x-a.x,z=p.z-a.z;
    return [x*a.fx+z*a.fz,p.y-a.y+h,x*a.rx+z*a.rz];
  }
  level(x){return this.stop?0:this.route.at(FUEL+x).y-this.base.y;}
  label(key,x,y,z,w,h){
    const uv=this.signs.entries.get(key);
    if(!uv)return;
    const p=(a,b)=>[this.x+a*this.cos+z*this.sin,this.y+b,this.z+z*this.cos-a*this.sin];
    this.plates.quad(p(x-w/2,y),p(x+w/2,y),p(x+w/2,y+h),p(x-w/2,y+h),0xffffff,uv);
  }
  marking(s0,d0,s1,d1,width,rgb=0xf5ebca){
    const l=Math.hypot(s1-s0,d1-d0);
    if(l<1e-4)return;
    const dx=-(d1-d0)*width/(2*l),dz=(s1-s0)*width/(2*l);
    const n=Math.max(1,Math.ceil(l/2));
    const q=(j,shift)=>this.fromRoad(s0+(s1-s0)*j/n+dx*shift,d0+(d1-d0)*j/n+dz*shift,.036);
    for(let k=0;k<n;k++)this.paint.quad(q(k,1),q(k+1,1),q(k+1,-1),q(k,-1),rgb,[0,0,1,1],[0,1,0]);
  }
  arrow(s,d,theta,length=3.92){
    const co=Math.cos(theta),si=Math.sin(theta);
    const p=(f,l)=>[s+f*co-l*si,d+f*si+l*co];
    const q=(f,l)=>this.fromRoad(...p(f,l),.039);
    this.marking(...p(-.5*length,0),...p(.169*length,0),.391);
    this.paint.tri(q(.484*length,0),q(.115*length,-.939),q(.115*length,.939),0xf5ebca);
  }
  hose(path){
    const points=path.map(p=>new THREE.Vector3(...p));
    const curve=new THREE.CatmullRomCurve3(points);
    // Transport the section along the curve so bends have continuous joins.
    const steps=21,radial=6,frames=curve.computeFrenetFrames(steps,false);
    let previous;
    for(let i=0;i<=steps;i++){
      const current=[],center=curve.getPointAt(i/steps);
      for(let j=0;j<radial;j++){
        const a=TAU*j/radial;
        current.push(center.clone().addScaledVector(frames.normals[i],.021*Math.cos(a))
          .addScaledVector(frames.binormals[i],.021*Math.sin(a)).toArray());
      }
      if(previous)for(let k=0;k<radial;k++){
        const n=(k+1)%radial;
        this.face(previous[k],previous[n],current[n],current[k],cable);
      }
      previous=current;
    }
  }
  bollard(x,y,z){
    this.turn(x,y,z,graphite,[[0,.133],[.041,.133],[.043,.069],[.693,.069],[.742,.044],[.744,0]],8);
    for(const dy of [.141,.404,.636])this.turn(x,y+dy,z,amber,[[0,.074],[.091,.074]],8);
  }
  complete(mats){
    const g=this.finish(this.stop?.name??'АЗС «Роснефть»');
    g.position.set(this.axis.x,this.axis.y,this.axis.z);g.rotation.y=PI/2-this.base.h;
    for(const m of g.children){
      m.material.userData.local=true;
      if(m.name.endsWith('glass')){
        m.material.transparent=true;m.material.opacity=.318;m.material.depthWrite=false;
        m.material.roughness=.206;m.material.metalness=.327;
      }
    }
    if(this.signs.map){
      const m=new THREE.MeshBasicMaterial({map:this.signs.map,vertexColors:true});
      m.userData.local=true;
      this.plates.emit(g,m,false,false);
    }
    const fallback=!mats?.paint;
    const material=mats?.paint||new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide});
    if(fallback)material.userData.local=true;
    this.paint.emit(g,material,false,true);
    return g;
  }
}

function pump(b,x,z,number){
  const level=b.level(x);
  b.at(x,level,z,0,()=>{
    b.box(0,-.183,0,3.98,.312,1.492,concrete);
    b.box(0,.122,0,3.983,.057,1.503,b.winter?snow:0xc2bdb2);
    // Yellow-and-black island ends and two protective hoops.
    for(const s of sides){
      const a=s*1.987;
      b.box(a,-.087,0,.042,.234,1.511,amber);
      for(const d of sides)b.box(a+s*.031,-.08,d*.432,.036,.227,.332,graphite);
      for(const d of sides)b.bollard(1.727*s,.179,d*.467);
      b.rod([1.727*s,.812,-.51],[1.727*s,.812,.51],.054,amber,7);
    }
    b.box(0,.179,0,.596,4.858-level,.596,steel);
    b.box(0,2.214,0,.639,.109,.639,amber);
    b.box(0,2.309,0,.643,.663,.644,navy);
    b.box(0,4.611-level,0,.761,.328,.764,steel);
    b.box(0,.179,0,1.563,.117,.923,graphite);
    b.box(0,.288,0,1.481,.702,.797,white);
    b.box(0,.979,0,1.563,.253,.853,navy);
    b.box(0,1.217,0,1.436,.786,.782,white);
    b.box(0,2.001,0,1.554,.121,.873,amber);
    b.box(0,2.117,0,1.578,.063,.906,navy);
    for(const s of sides)b.at(0,0,0,s===1?0:PI,()=>{
      b.label('n'+number,0,2.346,.336,.578,.581);
      b.panel(0,1.273,.379,1.234,.644,.058,graphite);
      b.label('screen',-.167,1.337,.457,.648,.474);
      b.panel(.398,1.477,.448,.239,.226,.016,steel);
      b.panel(.398,1.613,.477,.183,.043,.031,rubber);
      for(let j=0;j<3;j++)for(let k=-1;k<=1;k++)
        b.panel(.389+.052*k,1.353+.044*j,.462,.035,.024,.016,white);
      b.panel(.391,1.752,.451,.19,.103,.024,red);
      b.label('brand',0,.418,.421,1.176,.199);
      b.label('grades',0,.994,.444,.759,.219);
      b.label('noFire',0,3.166,.315,.281,.281);
      b.label('n'+number,0,3.798,.446,.559,.574);
      b.panel(0,3.741,.272,.672,.676,.141,navy);
      b.panel(0,4.361,.298,.686,.043,.145,amber);
      for(let j=0;j<3;j++){
        const span=.796+.091*j,reach=1.201+.113*j,drop=.521-.073*j;
        b.hose([[.721,1.972,.238-.124*j],[reach,1.839,.371-.065*j],
          [reach+.024,.911,.462-.062*j],[reach-.081,drop,.477-.036*j],
          [span,drop+.028,.527],[.258-.231*j,.763,.506]]);
        const xx=.26-.23*j;
        b.box(xx,.658,.432,.158,.318,.074,graphite);
        b.rod([xx,.747,.552],[xx+.043,.904,.521],.046,nozzle[2-j],6);
        b.rod([xx+.041,.883,.521],[xx+.051,.985,.432],.021,silver,6);
      }
    });
    for(const s of sides)b.at(0,0,0,s*PI/2,()=>{
      b.label('n'+number,0,2.341,.333,.581,.581);
      b.label('noFire',0,3.166,.312,.258,.258);
    });
  });
}

function canopy(b,winter){
  const top=winter?snow:steel;
  b.box(0,4.93,0,24.782,.204,16.743,white);
  b.box(0,5.128,0,25.104,.794,17.119,amber);
  b.box(0,5.142,0,25.136,.548,17.144,graphite);
  b.box(0,5.094,0,25.147,.126,17.172,amber);
  b.box(0,5.916,0,25.143,.087,17.162,top);
  b.box(0,6.001,0,24.614,.074,16.673,top);
  for(let i=0;i<4;i++){
    const width=i%2?17.127:25.107;
    b.at(0,0,0,PI*i*.5,()=>{
      const f=i%2?12.556:8.569;
      b.label('brand',0,5.19,f+.043,4.277,.641);
      for(const s of sides){
        b.panel(s*(width/2-.966),5.304,f,.991,.51,.049,amber);
        b.panel(s*(width/2-1.651),5.304,f,.271,.51,.048,white);
        b.panel(s*(width/2-1.957),5.304,f,.224,.51,.049,amber);
        b.panel(s*width*.286,5.157,f+.014,width*.297,.063,.052,warm);
      }
    });
  }
  for(const z of [-6.411,-3.512,0,3.512,6.411]){
    b.box(0,4.881,z,24.59,.061,.118,steel);
    for(let k=-2;k<=2;k++){
      b.box(k*4.928,4.822,z,1.661,.069,.389,graphite);
      b.box(k*4.928,4.801,z,1.529,.041,.3,lamp);
    }
  }
  for(const x of [-11.687,-6.947,-2.324,2.324,6.947,11.687])
    b.box(x,4.914,0,.043,.052,16.519,steel);
  for(const s of sides)for(const d of sides){
    const x=12.267*s,z=8.101*d;
    b.box(x,4.774,z,.238,.16,.245,white);
    b.turn(x,4.632,z,graphite,[[0,.03],[.058,.083],[.129,.105],[.173,.094]],8,true);
    b.box(8.771*s,5.982,4.893*d,.893,.268,.917,steel);
    b.box(8.771*s,6.219,4.893*d,.993,.089,1.047,top);
  }
  pump(b,-9,-5,1);pump(b,-9,5,2);
  pump(b,9,-5,3);pump(b,9,5,4);
}

function airConditioner(b,x,y,z){
  b.box(x,y,z,1.295,.928,.489,steel);
  b.panel(x-.154,y+.078,z+.259,.856,.786,.019,graphite);
  for(let i=0;i<17;i++)b.panel(x-.147,y+.107+.044*i,z+.283,.817,.017,.041,steel);
  b.panel(x+.393,y+.478,z+.249,.286,.179,.063,navy);
  b.rod([x-.38,y+.027,z],[x-.38,y-.31,z],.05,silver);
  b.rod([x-.38,y-.307,z],[x+.442,y-.307,z],.036,silver);
  b.box(x,y-.05,z,.927,.058,.461,graphite);
}

function market(b){
  // The storefront faces back towards the highway and the four pumps.
  b.at(0,0,20,PI,()=>{
    b.box(0,-.814,0,28.286,1.202,10.433,concrete);
    b.box(0,.376,-4.821,28,4.73,.362,0xa6a7a4);
    b.box(0,.413,0,27.979,.062,9.848,0xc0b4a1);
    b.box(0,4.777,0,28.429,.378,10.435,steel);
    b.box(0,5.021,0,28.651,.769,10.639,navy);
    b.box(0,5.788,0,28.68,.125,10.688,b.winter?snow:steel);
    b.box(0,4.921,0,28.679,.174,10.719,amber);
    for(const s of sides){
      b.box(s*13.822,.331,0,.382,4.663,10.089,0x979e9f);
      b.box(s*12.438,.397,4.815,3.196,4.587,.43,steel);
      b.box(s*10.781,.39,4.886,.449,4.664,.319,graphite);
      for(let k=-11;k<=11;k++)b.box(s*14.071,.39,k*.426,.113,4.498,.061,steel);
      b.at(s*14.143,0,0,s*PI/2,()=>{
        airConditioner(b,-2.876,2.357,.166);
        airConditioner(b,-1.207,2.357,.166);
        b.box(2.919,.363,.036,1.398,2.424,.164,navy);
        b.box(2.422,1.384,.217,.227,.048,.095,silver);
        b.box(2.902,2.986,.293,1.764,.145,.842,graphite);
        b.rod([.266,.173,.124],[.266,4.944,.124],.089,steel,7);
      });
      b.box(s*8.367,5.923,-1.926,3.722,1.055,2.774,steel);
      b.box(s*8.367,6.949,-1.926,3.921,.106,2.986,b.winter?snow:white);
      for(let k=0;k<8;k++)b.box(s*8.366,6.033+.103*k,-.516,3.291,.054,.072,graphite);
      b.box(s*11.399,.419,5.036,.14,4.513,.093,amber);
      b.box(s*12.723,.398,5.039,.061,4.535,.079,white);
      b.box(s*12.857,.394,5.036,.172,4.549,.083,navy);
    }
    b.box(0,.398,4.929,21.594,.232,.311,graphite);
    b.box(0,4.603,4.904,21.634,.369,.329,navy);
    b.box(0,3.587,4.947,21.663,.097,.238,graphite);
    b.panel(0,.588,4.987,21.543,4.031,.011,windowGlass);
    for(let j=-7;j<=7;j++){
      b.box(j*1.52,.484,5.031,.089,4.167,.177,graphite);
      b.panel(j*1.52,.648,5.133,.027,3.833,.016,silver);
    }
    b.panel(0,2.991,5.085,3.124,.644,.108,navy);
    b.label('pay',0,3.113,5.217,1.466,.404);
    b.panel(-8.305,3.673,5.047,2.907,.873,.158,graphite);
    b.label('coffee',-8.305,3.693,5.218,2.867,.831);
    b.label('brand',-8.45,5.156,5.384,3.459,.581);
    b.label('shop',.016,5.179,5.395,3.318,.556);
    b.label('24',12.548,5.176,5.397,.825,.551);
    b.box(0,3.697,5.695,5.481,.161,1.445,graphite);
    b.box(0,3.84,5.689,5.531,.069,1.465,b.winter?snow:amber);
    b.box(0,3.645,5.854,4.766,.054,.169,lamp);
    for(const s of sides){
      b.box(s*.131,1.453,5.204,.054,.856,.063,silver);
      b.box(s*.802,1.477,5.193,1.271,.063,.034,amber);
      b.box(s*2.519,.344,6.227,.132,3.386,.136,steel);
      b.bollard(s*2.507,0,6.756);
      for(let j=1;j<=4;j++)b.bollard(s*(2.624+j*2.655),b.level(-s*(2.624+j*2.655)),6.088);
    }
    for(let j=0;j<3;j++)b.box(0,-.097+.135*j,6.056-j*.242,4.456-j*.101,.225,1.411,concrete);
    // Shelves, bottles, refrigerated cabinets, counter and coffee machines.
    const goods=[0xca863a,0x444c43,0xaca641,0x668552,0xbd4e35,0x4c6a93];
    for(const s of sides){
      b.box(s*6.765,1.364,-4.438,12.319,1.456,.206,navy);
      for(let j=0;j<4;j++){
        const x=s*(2.863+j*2.019);
        b.box(x,.512,-3.657,1.942,2.453,.913,steel);
        b.panel(x,.793,-3.165,1.78,1.784,.051,graphite);
        b.panel(x,2.633,-3.161,1.743,.227,.056,lamp);
        for(let l=0;l<4;l++)b.panel(x,1.011+.386*l,-3.086,1.717,.066,.059,white);
      }
      for(let j=0;j<3;j++)b.box(s*(2.931+j*3.056),4.592,2.941,2.171,.103,.312,lamp);
    }
    for(const x of [-8.195,-4.848,7.621]){
      for(let j=0;j<4;j++){
        const y=.762+.418*j;
        b.box(x,y,2.616,3.258,.048,.635,white);
        for(let i=0;i<10;i++){
          const cx=x+(i-4.5)*.303;
          b.box(cx,y+.052,2.72,.217,.243+b.random()*.097,.241,goods[(Math.floor(i/3)+j)%6]);
        }
      }
      for(const s of sides)b.box(x+1.529*s,.463,2.336,.059,1.873,.549,graphite);
    }
    b.box(3.887,.426,2.911,3.799,1.067,.744,navy);
    b.box(3.887,1.446,2.926,3.87,.108,.83,white);
    for(const x of [3.057,4.417]){
      b.box(x,1.561,2.882,.831,1.023,.681,graphite);
      b.box(x,1.94,3.208,.511,.354,.045,steel);
      b.box(x,2.32,3.241,.449,.104,.022,warm);
    }
    b.box(0,1.55,-4.469,2.118,1.657,.134,0x486063);
    for(let j=-2;j<=2;j++){
      b.box(j*4.781,4.201,1.943,2.11,.496,.143,navy);
      for(const s of sides)b.box(j*4.781+s*.674,4.69,1.936,.031,.104,.032,graphite);
    }
    b.label('shop',0,4.274,2.048,1.914,.322);
  });
}

function pricePylon(b){
  const v=b.stop;
  const base=v?[v.pylon[0]-v.s,v.pylon[1]]:fuelPylon;
  const orientation=v?Math.atan(v.tilt):0;
  b.at(...b.fromRoad(...base),-PI/2+(v?orientation:-.138),()=>{
    b.box(0,-.331,0,3.737,.69,1.128,concrete);
    b.box(0,.348,0,3.167,.337,.853,graphite);
    b.box(0,.676,0,2.973,6.638,.651,navy);
    b.box(0,7.303,0,3.21,.198,.717,b.winter?snow:steel);
    b.box(0,7.114,0,3.206,.197,.734,amber);
    if(!v){
      b.box(0,6.82,0,3.078,1.064,.788,amber);
      for(let j=-3;j<=3;j++){
        const h=1.592-Math.abs(j)*.279;
        b.box(j*.39,7.812,0,.309,h,.607,graphite);
        b.box(j*.39,7.812+h,0,.307,.058,.61,b.winter?snow:steel);
      }
    }
    for(const s of sides)b.at(0,0,0,s===1?0:PI,()=>{
      b.panel(0,1.464,.337,2.851,5.48,.065,graphite);
      b.label('price',0,1.52,.434,2.768,5.332);
      b.panel(-1.51,.488,.148,.154,6.686,.222,steel);
      b.panel(-1.51,.738,.385,.066,6.205,.019,lamp);
      b.panel(0,.821,.33,2.354,.138,.047,amber);
    });
  });
  const signs=v?[[v.sign[0]-v.s,v.sign[1],'entry']]:fuelSigns;
  for(const [s,d,label] of signs){
    b.at(...b.fromRoad(s,d),-PI/2+orientation,()=>{
      b.turn(0,-.348,0,steel,[[0,.163],[.618,.162],[.62,.064],[2.48,.057]],8);
      b.box(0,1.736,0,2.165,.861,.128,white);
      b.label(label,0,1.777,.077,2.064,.777);
      b.box(0,2.589,0,2.196,.061,.17,b.winter?snow:navy);
    });
  }
}

function markings(b){
  // The main drive-through lane runs between the two islands at d=63 m.
  for(const side of sides){
    const d=63+side*2.553;
    b.marking(-14,d,14,d,.104);
    for(const x of [-9,9]){
      const z=63+5*side;
      b.marking(x-2.565,z-1.228,x+2.565,z-1.228,.114,0xf5c24d);
      b.marking(x-2.565,z+1.228,x+2.565,z+1.228,.114,0xf5c24d);
      for(const s of sides){
        b.marking(x+s*2.565,z-1.228,x+s*2.565,z+1.228,.114,0xf5c24d);
      }
    }
  }
  // Customer parking is downstream of the shop. The opposite side is
  // the turning apron feeding the outer dispenser beside the shop.
  for(let i=0;i<5;i++){
    const s=15.887+2.883*i;
    b.marking(s,77.4,s,82.4,.105);
  }
  b.marking(15.887,82.398,27.418,82.398,.105);
  // The marked footways 677267610 and 677267613 run alongside the
  // avenue over the two skewed service drives. OSM 6341587648/51.
  // Use the apron grade, not the nearby bank or its sidewalk elevation.
  for(const [x,z] of [[-14483.45,-11627.44],[-14372.56,-11564.88]]){
    const p=b.route.past(x,z,FUEL),d=p.d;
    for(let k=-4;k<=4;k++){
      const s=p.s-FUEL+k*.945;
      b.marking(s,d-1.484,s,d+1.484,.469,b.winter?0xbebaa9:0xeae6da);
    }
  }
  const lane=fuelLane();
  for(const u of [-46,-40,-32,-22,-13,0,16,29,44,60,74,83]){
    b.arrow(u,lane(u),Math.atan((lane(u+.5)-lane(u-.5))));
  }
  // A dashed guide offset toward the road, clear of the entrance pylon.
  for(const [lo,hi,step] of [[-44,-24,3.8],[29,73,5.48]]){
    for(let x=lo;x<hi;x+=step){
      const end=x+step*.43;
      b.marking(x,lane(x)-5.25,end,lane(end)-5.25,.114);
    }
  }
}

// Six actual underside fixtures per canopy. Register with the same
// streamed ground-light atlas and fixed near pool as street lamps.
function apronLights(b,bulbs){
  if(!bulbs)return;
  const a=b.axis,s=b.stop;
  const u=s?(s.pumpX*2+6.6)*.394:9.856,v=s?(s.pumpD*2+5.23)*.342:6.411;
  const y=s?4.813:4.801;
  for(const X of [-u,0,u])for(const Z of [-v,v]){
    bulbs.push([a.x+a.fx*X+a.rx*Z,a.y+y,a.z+a.fz*X+a.rz*Z,false,y])
  }
}

export function makeFuel(route,winter=false,mats=null,bulbs=null){
  const b=new Station(route,winter);
  canopy(b,winter);apronLights(b,bulbs);
  market(b);
  pricePylon(b);
  markings(b);
  islandPaint(b);
  return b.complete(mats);
}

// At both country sites the long sides of the forecourt run uphill. The
// two branch profiles taper into one flat pad underneath the dispensers.
function serviceRoad(b,road){
  const {route,stop:v}=b,rows=v.strips;
  const blend=(a,c,t)=>a+(c-a)*t;
  const vertex=(s,y)=>{
    const p=route.at(s,-y);
    return [p.x,serviceGrade(route,v,s,-y)+.029,p.z]
  };
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],c=rows[i],height=c[0]-a[0],n=Math.ceil(height* .5);
    for(let k=0;k<n;k++)for(const j of [1,3]){
      const u=k/n,f=(k+1)/n,y=blend(a[0],c[0],u),y1=blend(a[0],c[0],f);
      const l=blend(a[j],c[j],u),r=blend(a[j+1],c[j+1],u);
      const l1=blend(a[j],c[j],f),r1=blend(a[j+1],c[j+1],f);
      const count=Math.ceil(Math.max(r-l,r1-l1)/3.2);
      for(let m=0;m<count;m++){
        const x=m/count,z=(m+1)/count;
        const s=blend(l,r,x),t=blend(l,r,z);
        road.quad(vertex(s,y),vertex(t,y),vertex(blend(l1,r1,z),y1),vertex(blend(l1,r1,x),y1),
          b.winter?0xe1e6e9:0xcac6bd,[s/5,y/5,t/5,y1/5],[0,1,0])
      }
    }
  }
  const path=v.path;
  let mark=3;
  for(let i=1;i<path.length-1;i++){
    const [s,d]=path[i],a=path[i-1],c=path[i+1];
    if(d> -7.5)continue;
    mark+=Math.hypot(s-a[0],d-a[1]);
    if(mark<10.4)continue;
    mark=0;
    b.arrow(s-v.s,d,Math.atan2(c[1]-a[1],c[0]-a[0]),3.55)
  }
  for(const z of [-2.26,2.26]){
    const slant=Math.atan(v.tilt),e=Math.cos(slant),s=Math.sin(slant);
    const u=v.pumpX+2.25;
    b.marking(-u*e-s*z,v.d-u*s+z*e,u*e-s*z,v.d+u*s+z*e,.105)
  }
  for(let i=1;i<b.paint.pos.length;i+=3)b.paint.pos[i]+=.043
}

function countryCanopy(b,ink,accent){
  const {pumpX:x,pumpD:z}=b.stop,w=x*2+6.6,d=z*2+5.23;
  b.box(0,4.918,0,w,.161,d,white);
  b.box(0,5.065,0,w+.047,.762,d+.047,ink);
  b.box(0,5.07,0,w+.08,.131,d+.08,accent);
  b.box(0,5.822,0,w+.096,.102,d+.096,b.winter?snow:steel);
  for(let k=0;k<4;k++)b.at(0,0,0,k*PI*.5,()=>{
    const f=(k%2?w:d)*.5,l=(k%2?d:w)*.5;
    b.label('brand',0,5.179,f+.057,4.28,.627);
    for(const s of sides){
      b.panel(s*(l*.5+1.24),5.528,f+.042,l-2.85,.064,.033,accent);
      b.panel(s*(l*.5+1.24),5.353,f+.042,l-2.85,.043,.033,warm)
    }
  });
  for(let i=-2;i<=2;i++){
    const a=i*w*.197;
    b.box(a,4.874,0,.098,.047,d-.18,steel);
    for(const k of [-1,0,1]){
      b.box(a,4.836,k*d*.342,1.327,.049,.309,navy);
      b.box(a,4.813,k*d*.342,1.262,.027,.275,lamp)
    }
  }
  pump(b,-x,-z,1);pump(b,-x,z,2);pump(b,x,-z,3);pump(b,x,z,4)
}

function kiosk(b,ink,accent){
  const v=b.stop,w=v.shopWidth,d=v.shopDepth,f=d/2;
  const origin=servicePose(b.route,v,v.shopS,v.shopD);
  b.at(...b.fromRoad(v.shopS-v.s,v.shopD),b.axis.h-origin.h,()=>{
    b.box(0,-.331,0,w,.697,d,concrete);
    b.box(0,.353,0,w,3.54,d,white);
    b.box(0,3.864,0,w+.354,.817,d+.361,ink);
    b.box(0,3.944,0,w+.39,.113,d+.382,accent);
    b.box(0,4.657,0,w+.43,.127,d+.434,b.winter?snow:steel);
    b.box(0,4.766,0,w-.283,.091,d-.26,b.winter?snow:graphite);
    b.label('brand',0,4.038,f+.21,3.98,.609);
    const n=w>16?6:4,span=(w-2.36)/(2*n+1);
    for(let i=-n;i<=n;i++){
      const u=i*span;
      b.panel(u,.437,f+.021,span-.074,2.978,.065,graphite);
      b.panel(u,.528,f+.078,span-.157,2.796,.052,0x365966);
      b.panel(u,2.767,f+.125,span-.079,.094,.035,steel);
      b.panel(u,1.283,f+.14,span-.068,.095,.028,accent);
      for(let j=0;j<4;j++)b.panel(u,1.721+j*.254,f+.112,span-.196,.032,.02,0x849b98);
      if(Math.abs(i)>1&&Math.abs(i)%3===1)b.panel(u,.677,f+.132,.681,1.487,.043,0xe29d3d)
    }
    b.panel(0,2.951,f+.144,3.541,.528,.071,ink);
    b.label('shop',0,2.967,f+.196,3.268,.461);
    for(const s of sides){
      b.panel(s*(w/2-.514),.337,f+.055,.783,3.59,.131,ink);
      b.panel(s*(w/2-.248),.331,f+.131,.081,3.58,.031,accent);
      b.panel(s*.095,1.216,f+.229,.065,.713,.097,silver);
      b.box(s*1.212,4.854,-1.56,1.833,.633,1.531,steel);
      b.box(s*1.212,5.471,-1.56,1.887,.052,1.58,b.winter?snow:white)
    }
    b.box(0,3.606,f+.711,3.952,.164,1.6,steel);
    for(let j=0;j<3;j++)b.box(0,-.047+.137*j,f+.43-.183*j,3.414,.151,1.21-.321*j,concrete);
    b.at(w/2,0,0,PI/2,()=>airConditioner(b,0,2.42,0))
  })
}

export function countryFuel(route,stop,winter,mats,road,bulbs=null){
  const b=new Station(route,winter,stop),ros=stop===fuelStops[1];
  const ink=sheet(ros?0x252528:0x064061),accent=sheet(ros?0xffcb06:0x30b990);
  serviceRoad(b,road);countryCanopy(b,ink,accent);apronLights(b,bulbs);kiosk(b,ink,accent);
  pricePylon(b);
  return b.complete(mats)
}

