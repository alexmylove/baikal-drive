// Jetta's dashboard is normal 3D geometry in camera space. The analogue
// needles, centre MFD and steering column are driven by the vehicle state.
import * as T from 'three';
import { Batch,PI,TAU,clamp,smooth,mix,mat,unlit,canvasMap,pebble,group } from './vehicle-mesh.js';
import { emblem } from './vehicle-body.js';
import { driverHands } from './vehicle-hands.js';

const driverX=-.351;
const gaugeMin=-133,gaugeSweep=266;
const angle=t=>(gaugeMin+gaugeSweep*t)*PI/180;
const arcPoint=(a,r)=>[Math.sin(a)*r,-Math.cos(a)*r];

function vinyl(color,repeat,amount=.0035) {
  return mat(color,.735,.026,{map:pebble(repeat*.42,147),bumpMap:pebble(repeat),bumpScale:amount,envMapIntensity:.39});
}
function labelTexture(label,colour='#e9e9ee'){
  return canvasMap(256,96,(ctx,w,h)=>{
    ctx.clearRect(0,0,w,h);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle=colour;ctx.font='bold 61px Arial';ctx.fillText(label,w/2,h/2,w-16);
  });
}
function faceTexture(tach) {
  return canvasMap(512,512,(g,w,h)=>{
    function line(x1,y1,x2,y2,c,t=2){
      g.strokeStyle=c;g.lineWidth=t;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();
    }
    function text(value,x,y,size,c='#faf8f4'){
      g.fillStyle=c;g.font='600 '+size+'px Arial';g.fillText(value,x,y);
    }
    const ink=g.createRadialGradient(256,267,10,256,256,260);
    ink.addColorStop(0,'#1a1b1e');ink.addColorStop(.85,'#0e1116');ink.addColorStop(1,'#080909');
    g.fillStyle=ink;g.fillRect(0,0,w,h);
    g.textBaseline='middle';g.textAlign='center';
    g.translate(256,256);
    const count=tach?8:13,sub=tach?5:4;
    for(let i=0;i<=count*sub;i++){
      const a=angle(i/(count*sub));
      const major=i%sub===0,col=tach&&i>31?'#f62928':'#f3f5fd';
      line(...arcPoint(a,major?190:206),...arcPoint(a,226),col,major?5:2.5);
      if(major)text(tach?i/sub:i/sub*20,...arcPoint(a,158),tach?38:29,col);
    }
    text(tach?'1/min × 1000':'km/h',0,62,tach?19:22,'#d7e2e8');
    // Small temperature and tank subdials below each hub.
    g.translate(0,174);g.beginPath();g.arc(0,0,65,0,TAU);g.fillStyle='#111418';g.fill();
    g.lineWidth=3;g.strokeStyle='#656872';g.stroke();
    for(let i=0;i<9;i++){
      const a=(i/8-.5)*2.65;
      const col=(tach?i>6:i<2)?'#ef392f':'#fcfcff';
      line(...arcPoint(a,i%4?46:37),...arcPoint(a,56),col,2.4);
    }
    line(0,0,...arcPoint(tach?0:.334,46),'#ea3030',5);
    text(tach?'°C':'1/2',0,27,17);
    g.beginPath();g.arc(0,0,8,0,TAU);g.fillStyle='#44474a';g.fill();
  });
}

function materials(m){
  return {
    ...m,
    skin:vinyl(0x282b30,5,.0048),
    plastic:mat(0x181a1d,.53,.126,{envMapIntensity:.36}),
    dark:mat(0x0c0e12,.647,0,{envMapIntensity:.21}),
    line:mat(0x41444a,.335,.384,{envMapIntensity:.52}),
    textile:vinyl(0x555559,3,.0045),
    weave:vinyl(0x2d3035,3,.0054),
    stitch:mat(0x41444b,.756,0),
    aluminium:mat(0x8e929b,.328,.553,{envMapIntensity:.75}),
    rubber:mat(0x080a0c,.821,.016),
    redNeedle:unlit(0xff351f,{toneMapped:false}),
    white:unlit(0xd0d5df),
    hazard:unlit(0xdc4b41),
    glassBlack:mat(0x0a0c12,.224,.16,{envMapIntensity:.33}),
    logo:m.logo,
    leather:vinyl(0x1d1e22,4,.0042)
  };
}
function drawDash(b,m) {
  // Soft dashboard top wraps into both door cards.
  const profile=[
    [-1.052,.896,.55],[-.962,.913,.68],[-.867,.921,.77],[-.756,.924,.95],
    [-.649,.917,1],[-.565,.903,.97],[-.509,.889,.91],[-.476,.875,.84],
    [-.462,.852,.76],[-.455,.797,.66],[-.445,.734,.59],[-.44,.65,.51],
    [-.462,.59,.46],[-.496,.535,.41],[-.556,.481,.35],[-.684,.366,.12]
  ];
  b.panel(m.skin,88,profile.length-1,(u,v)=>{
    const [z,y,a]=profile[Math.round(v*(profile.length-1))],x=(u-.5)*1.631;
    const turn=Math.abs(x)**3;
    const recess=.196*smooth(.25,.189,Math.abs(x-driverX))*smooth(-.789,-.633,z);
    return [x,y-.071*turn,z+.134*turn-recess,a*(1-.397*turn),u*2,v];
  },[0,.62,1]);
  b.curve(m.rubber,36,u=>[(u-.5)*1.578,.919-.038*(u*2-1)**2,-.844+.146*(u*2-1)**2],.013,8);
  b.curve(m.line,36,u=>[(u-.5)*1.56,.729-.009*(u*2-1)**2,-.434+.047*(u*2-1)**2],.0042,6);
  // Central defrost vent and ribs at the windshield base.
  b.box(m.dark,[0,.925,-.845],[.934,.01,.042],.005);
  for(let i=-19;i<=19;i++)b.box(m.plastic,[i*.023,.931,-.845],[.006,.003,.042]);
  for(let s of [-1,1]){
    // A-pillars with a graphite outer weatherstrip and fabric inner liner.
    const corners=[[-.937,.866,.773],[-.803,1.005,.737],[-.464,1.237,.645],[-.254,1.361,.593],[-.087,1.434,.561],[.178,1.449,.575]];
    function pillar(fabric,start,end,rad){
      b.panel(fabric,8,corners.length-1,(u,v)=>{
        const theta=PI*mix(start,end,u);
        const [z,y,x]=corners[Math.round(v*(corners.length-1))];
        const radius=rad*(1.025+.29*smooth(.37,0,v));
        return [s*(x-radius*Math.cos(theta)),y-radius*.48*Math.sin(theta),z+radius*.85*Math.sin(theta),.525+.4*Math.sin(u*PI),u,v*3];
      },[-s,-.1,.4]);
    }
    pillar(m.rubber,-.56,.77,.053);
    pillar(m.textile,-.368,.498,.063);
    b.box(m.skin,[s*.767,.69,.048],[.11,.436,1.46],.052);
    b.box(m.rubber,[s*.759,.898,.021],[.055,.046,1.408],.022);
    b.box(m.plastic,[s*.735,.746,.019],[.09,.186,1.289],.031);
    b.box(m.aluminium,[s*.686,.779,-.124],[.012,.011,.881],.004);
    b.box(m.line,[s*.682,.731,-.184],[.034,.046,.138],.015,[0,s*.138,0]);
    b.box(m.dark,[s*.741,.96,-.66],[.096,.167,.178],.039,[.204,0,s*.154]);
    b.cylinder(m.dark,[s*.655,.912,-.698],'y',.063,.009,30);
    for(let j=-5;j<=5;j++){
      const span=Math.sqrt(.0034-(j*.01)**2);
      b.box(m.line,[s*.655+j*.01,.918,-.698],[.002,.003,2*span]);
    }
  }
  b.box(m.rubber,[0,1.39,-.147],[1.235,.024,.044],.011);
  b.panel(m.rubber,36,3,(u,v)=>{
    const a=2*u-1;
    return [.826*a,mix(.891-.02*a*a,.935-.026*a*a,v),mix(-.706,-1.038+.165*a*a,v)]
  },[0,.25,1]);
}

// The orbit and look-back cameras can see the footwells, passenger seat,
// rear bench and side openings. The driver's own headrest is outside the view.
function cabinLining(b,m){
  const roof=[
    [-.188,.604,1.39],[-.098,.617,1.396],[.208,.643,1.398],
    [.551,.654,1.388],[.749,.655,1.365],[.903,.658,1.343],[1.046,.661,1.314]
  ];
  function lining(x,j){
    const [z,w,h]=roof[j];
    return [w*x,h-.029*x*x-.018*x**8,z,.676-.217*x*x];
  }
  b.panel(m.textile,20,6,(u,v)=>lining(u*2-1,Math.round(v*6)),[0,-1,0]);
  const glass=(u,v)=>[u*mix(.731,.622,v),1.006-.021*u*u+.295*v,mix(1.562,1.024,v)+.116*(1-u*u)];
  b.panel(m.textile,20,2,(u,v)=>{
    const a=2*u-1,p=lining(a,6),q=glass(a,1);
    return [mix(p[0],q[0],v),mix(p[1],q[1],v),mix(p[2],q[2],v),.79];
  },[0,-1,-1]);
  b.curve(m.rubber,24,u=>glass(2*u-1,1),.012,5);
  b.curve(m.rubber,24,u=>glass(2*u-1,0),.014,5);
  const tint=unlit(0x1b2c3d,{transparent:true,opacity:.137,depthWrite:false});
  b.panel(tint,18,3,(u,v)=>glass(2*u-1,v),[0,0,-1]);
  for(let i=1;i<10;i++)b.curve(m.seam,12,u=>glass(2*u-1,.095*i),.00046,3);
  b.box(m.skin,[0,.946,1.544],[1.545,.092,.531],.031);
  b.box(m.dark,[0,1.011,1.561],[.334,.049,.118],.019,[.129,0,0]);
  // Carpet, centre tunnel and lower dashboard.
  b.box(m.dark,[0,.239,.327],[1.603,.087,2.525],.031);
  b.box(m.dark,[0,.486,-.762],[1.546,.597,.292],.056);
  b.box(m.rubber,[0,.303,.021],[.325,.251,1.224],.041);
  b.box(m.plastic,[.004,.407,-.052],[.309,.065,.762],.03);
  b.box(m.leather,[.002,.485,.383],[.224,.139,.417],.047);
  b.box(m.skin,[.451,.541,-.548],[.538,.273,.186],.036);
  b.box(m.dark,[.46,.635,-.445],[.111,.031,.023],.01);
  b.box(m.aluminium,[.46,.634,-.433],[.094,.013,.008],.004);
  b.box(m.skin,[-.447,.537,-.562],[.562,.289,.199],.043);
  b.box(m.dark,[.023,.407,-.402],[.326,.134,.204],.03);
  b.box(m.aluminium,[0,.443,-.134],[.237,.023,.264],.011);
  b.box(m.dark,[0,.454,-.134],[.216,.017,.247],.008);
  b.lathe(m.leather,[0,.459,-.134],'y',16,[[0,.087],[.041,.059],[.056,.038],[.082,.019],[.108,.014]]);
  b.cylinder(m.aluminium,[0,.574,-.134],'y',.014,.077,12);
  b.box(m.leather,[0,.624,-.134],[.062,.067,.088],.03);
  b.box(m.aluminium,[0,.655,-.139],[.049,.011,.071],.007);
  for(let s of [-1,1]){
    b.box(m.dark,[s*.771,.551,.35],[.137,.657,2.42],.031);
    b.box(m.skin,[s*.753,.76,1.093],[.135,.35,.921],.054);
    b.box(m.rubber,[s*.755,.919,1.098],[.079,.054,.913],.021);
    b.box(m.plastic,[s*.709,.734,.851],[.076,.194,.823],.033);
    b.box(m.aluminium,[s*.673,.783,.867],[.009,.008,.708],.003);
    b.box(m.line,[s*.669,.746,.651],[.027,.041,.108],.013);
    b.box(m.plastic,[s*.675,.593,.079],[.147,.091,.65],.033);
    b.box(m.rubber,[s*.653,.634,-.109],[.062,.019,.126],.009);
    b.box(m.line,[s*.653,.645,-.139],[.031,.008,.032],.004);
    // Roof rails and the fabric-covered B and C pillars.
    const rail=[[s*.644,1.225,-.478],[s*.626,1.297,-.346],[s*.608,1.33,-.257],...roof.map((_,j)=>lining(s,j))];
    b.tube(m.textile,rail,t=>.027+.015*t,9);
    b.tube(m.rubber,rail.map(([x,y,z])=>[x+s*.023,y-.019-.012*(z+.39),z]),.016,6);
    b.box(m.rubber,[s*.702,1.129,.358],[.109,.572,.156],.025,[0,0,s*.225]);
    b.box(m.textile,[s*.679,1.092,.361],[.126,.604,.131],.034,[0,0,s*.225]);
    b.box(m.line,[s*.592,1.202,.376],[.056,.076,.073],.019,[0,0,s*.218]);
    b.box(m.rubber,[s*.569,1.197,.377],[.023,.028,.052],.011,[0,0,s*.218]);
    b.panel(m.dark,2,2,(u,v)=>[s*(.563+.139*v),1.189-.605*v,.378+.088*v+.043*(u-.5)],[-s,0,0]);
    b.panel(m.textile,6,9,(u,v)=>[
      s*(mix(.751,.616,v)-.025*u),mix(.83,1.302,v),mix(1.193-.383*v,1.621-.573*v,u),.81-.22*u
    ],[-s,0,0]);
    b.curve(m.rubber,12,v=>[s*mix(.751,.632,v),mix(.83,1.318,v),1.193-.385*v],.017,6);
    b.curve(m.rubber,12,v=>glass(s,v),.018,6);
    // Seat cushions, fasteners, floor mats and passenger grab handle.
    b.box(m.leather,[s*.377,.392,.189],[.492,.156,.563],.072);
    b.box(m.dark,[s*.412,.288,-.348],[.475,.018,.537],.008);
    b.box(m.rubber,[s*.147,.477,.264],[.049,.132,.068],.015,[.122,0,0]);
    b.box(m.hazard,[s*.147,.543,.268],[.037,.01,.043],.004);
    b.tube(m.textile,[[s*.589,1.341,.021],[s*.559,1.327,.021],[s*.544,1.316,.035],[s*.544,1.316,.213],[s*.559,1.327,.227],[s*.589,1.341,.227]],.012);
  }
  for(const x of [-.342,-.213]){
    b.box(m.rubber,[x,.36,-.542],[.077,.106,.023],.011,[-.432,0,0]);
    for(let i=-1;i<=1;i++)b.box(m.line,[x,.368+.021*i,-.529-.009*i],[.061,.005,.006],0,[-.432,0,0]);
  }
}
function upholstery(b,m){
  // Raised side bolsters surround recessed woven inserts.
  function seat(x,z,front){
    const alpha=front?.22:.267,y=front?.748:.716,span=front?.597:.517;
    const c=Math.cos(alpha),s=Math.sin(alpha),w=front?.492:.439;
    const pt=(u,v,k=0)=>[x+u*w*.333,y+v*span*c*.437,z+v*span*s*.437-.077-.021*u*u-k];
    b.box(m.leather,[x,y,z],[w,span,.148],.073,[alpha,0,0]);
    b.panel(m.weave,12,6,(u,v)=>[...pt(2*u-1,2*v-1),.963-.136*(2*u-1)**2],[0,0,-1]);
    for(let i=-1;i<=1;i++)b.curve(m.dark,10,u=>pt(2*u-1,i*.524,.001),.0014,4);
    for(let side of [-1,1]){
      b.box(m.leather,[x+side*w*.402,y-.003,z-.056],[.108,span*.996,.167],.052,[alpha,0,0]);
      b.curve(m.stitch,12,v=>pt(side*.862,1.87*v-.93,.036),.0012,4);
    }
    const cy=front?1.179:1.04,cz=front?z+.07:z+.034;
    for(let side of [-1,1])b.cylinder(m.line,[x+side*.063,cy-.106,cz],'y',.008,.124,10);
    b.box(m.leather,[x,cy,cz],[.246,front?.23:.17,.139],.066,[.143,0,0]);
    b.box(m.weave,[x,cy,cz-.041],[.199,front?.177:.127,.07],.033,[.143,0,0]);
  }
  seat(.376,.484,true);
  b.box(m.leather,[0,.381,1.067],[1.473,.185,.573],.087);
  b.box(m.leather,[0,.757,1.282],[1.47,.509,.189],.067,[.261,0,0]);
  for(let s of [-1,1])seat(s*.457,1.226,false);
  b.box(m.weave,[0,.695,1.156],[.396,.416,.086],.04,[.261,0,0]);
  b.box(m.leather,[0,1.002,1.232],[.244,.118,.123],.047);
}

function tripScreen(b){
  const map=canvasMap(512,288);
  const display=unlit(0xffffff,{map,toneMapped:false});
  b.panel(display,1,1,(u,v)=>[(u-.5)*.174,.626+(v-.5)*.095,-.3225],[0,0,1]);
  const c=map.image.getContext('2d');
  let previous='';
  return s=>{
    const distance=((s.distance||0)/1000).toFixed(1).replace('.',',');
    const seconds=Math.floor(s.time||0),minutes=Math.floor(seconds/60);
    const duration=String(minutes).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
    const enabled=!(s.engine===false||s.engineOff);
    const key=[distance,duration,enabled,s.winter].join();
    if(key===previous)return;
    previous=key;
    c.fillStyle='#0c1015';c.fillRect(0,0,512,288);
    if(enabled){
      c.textBaseline='middle';c.textAlign='left';c.fillStyle='#ebeef2';c.font='bold 27px Arial';
      c.fillText('Бортовой компьютер',19,34);
      c.fillStyle='#ae2b2b';c.fillRect(15,62,482,4);
      c.fillStyle='#f9fbff';c.font='30px Arial';
      c.fillText('Пробег',19,111);c.fillText('Время в пути',19,177);
      c.font='bold 35px Arial';c.textAlign='right';
      c.fillText(distance+' км',489,111);c.fillText(duration,489,177);
      c.fillStyle='#282f36';c.fillRect(0,222,512,66);
      c.fillStyle='#e2e8ef';c.font='bold 24px Arial';
      c.fillText(s.winter?'−19 °C':'+21 °C',489,255);
      c.textAlign='left';c.fillText('С момента пуска',19,255);
    }
    map.needsUpdate=true;
  };
}

function vents(b,m,x,y,z,w,h){
  b.box(m.plastic,[x,y,z],[w+.016,h+.014,.032],.014);
  b.box(m.aluminium,[x,y,z+.016],[w+.003,h+.002,.014],.006);
  b.box(m.dark,[x,y,z+.018],[w-.002,h-.002,.014],.006);
  for(let j=-2;j<=2;j++){
    b.box(m.line,[x,y+j*h/5,z+.029],[w-.006,.004,.012],0,[.11,0,0]);
    b.box(m.plastic,[x+j*w/5,y,z+.024],[.004,h-.009,.005]);
  }
  b.box(m.plastic,[x,y,z+.032],[w*.32,.019,.016],.004);
  b.box(m.aluminium,[x,y+.004,z+.041],[w*.279,.004,.003],.001);
  b.box(m.rubber,[x,y-h*.5-.018,z+.019],[w*.432,.013,.012],.005);
  for(let i=-5;i<=5;i++)b.box(m.plastic,[x+i*.004,y-h*.5-.018,z+.025],[.002,.01,.003]);
}
function consoleStack(b,m){
  b.box(m.line,[0,.644,-.418],[.396,.489,.064],.026);
  b.box(m.plastic,[0,.644,-.407],[.387,.477,.064],.029);
  for(let s of [-1,1])vents(b,m,.106*s,.816,-.382,.149,.095);
  b.box(m.dark,[0,.817,-.371],[.055,.106,.022],.008);
  b.box(m.line,[0,.817,-.356],[.049,.042,.016],.006);
  b.tube(m.hazard,[[0,.829,-.347],[-.011,.806,-.347],[.011,.806,-.347],[0,.829,-.347]],.0014,5);
  b.box(m.rubber,[0,.643,-.363],[.359,.179,.037],.016);
  b.box(m.plastic,[0,.643,-.352],[.347,.169,.028],.011);
  b.box(m.rubber,[0,.706,-.334],[.181,.008,.009],.003);
  b.box(m.line,[0,.626,-.336],[.189,.109,.013],.006);
  b.box(m.glassBlack,[0,.626,-.329],[.182,.101,.01],.005);
  const labels=[['RADIO','MEDIA','PHONE'],['SETUP','CAR','SOUND']];
  const buttons=unlit(0xffffff,{transparent:true,depthWrite:false,map:canvasMap(384,384,(g,w,h)=>{
    g.font='bold 34px Arial';g.fillStyle='#aaaeb7';g.textAlign='center';g.textBaseline='middle';
    for(let i=0;i<2;i++)for(let j=0;j<3;j++)g.fillText(labels[i][j],96+i*192,64+j*128,172);
  })});
  for(let s of [-1,1]){
    const x=s*.133;
    for(let j=0;j<3;j++){
      const y=.673-.035*j;
      b.box(m.dark,[x,y,-.329],[.06,.031,.019],.003);
      b.panel(buttons,1,1,(u,v)=>[x+(u-.5)*.043,y+(v-.5)*.028,-.319,1,(s<0?0:.5)+u/2,(2-j+v)/3],[0,0,1]);
    }
    for(let y of [.569,.706]){
      b.cylinder(m.dark,[x,y,-.329],'z',.018,.03,24);
      b.ring(m.aluminium,[x,y,-.315],'z',.017,.002,24,5);
    }
  }
  for(let j=-1;j<=1;j++){
    b.cylinder(m.rubber,[j*.095,.495,-.357],'z',.039,.061,30);
    b.ring(m.aluminium,[j*.095,.495,-.327],'z',.035,.004,30);
  }
}
function stalks(b,m){
  for(let s of [-1,1]){
    b.box(m.dark,[driverX+s*.16,.817,-.343],[.129,.032,.038],.014,[0,s*.126,-s*.293]);
    b.box(m.plastic,[driverX+s*.21,.796,-.347],[.068,.039,.045],.014,[0,s*.126,-s*.293]);
  }
}

function gauge(parent,m,tach){
  const g=group(parent,tach?'Revs':'Speed');
  g.position.set(tach?-.109:.109,-.006,0);
  const b=new Batch(),r=.0792;
  b.lathe(m.dark,[0,0,0],'z',58,[[-.018,.09],[-.012,.092],[.038,.0865],[.042,.083],[.04,.08],[.005,.078]]);
  b.ring(m.aluminium,[0,0,.041],'z',.0823,.0021,60,6);
  const face=unlit(0xffffff,{map:faceTexture(tach),toneMapped:false});
  b.panel(face,64,1,(u,v)=>{
    const a=TAU*u,x=Math.cos(a)*v,y=Math.sin(a)*v;
    return [x*r,y*r,.005,1,.5+.5*x,.5+.5*y];
  },[0,0,1]);
  b.cylinder(m.rubber,[0,0,.018],'z',.012,.014,32);
  b.ring(m.line,[0,0,.025],'z',.01,.0012,28,5);
  b.finish(g,'Face',false,false);
  const needle=group(g,'Pointer'),pointer=new Batch();
  pointer.face(m.redNeedle,[[-.0026,.001,.012],[.0026,.001,.012],[.0008,.068,.012],[-.0008,.068,.012]],[0,0,1]);
  pointer.finish(needle,'Pointer',false,false);
  return needle;
}
function instrumentPanel(b,cabin,m){
  const cluster=group(cabin,'Instrument binnacle');
  cluster.position.set(driverX,.827,-.526);
  cluster.rotation.x=-.257;
  // Protective molded hood above the instruments.
  const shell=new Batch();
  const shapes=[[-.263,.791],[-.25,.84],[-.23,.912],[-.189,.951],[-.13,.97],[-.05,.975],[.05,.975],[.13,.97],[.189,.951],[.23,.912],[.25,.84],[.263,.791]];
  shell.panel(m.skin,shapes.length-1,12,(u,v)=>{
    const [x,y]=shapes[Math.round(u*(shapes.length-1))],r=mix(.82,1,v);
    return [x*r,mix(.891,y,v)-.827+.016*Math.sin(PI*v),mix(-.242,.106,v),.75+.25*v];
  },[0,1,0]);
  shell.curve(m.plastic,shapes.length-1,u=>{
    const [x,y]=shapes[Math.round(u*(shapes.length-1))];return [x,y-.827,.106]
  },.0085);
  shell.panel(m.dark,shapes.length-1,3,(u,v)=>{
    const [x,y]=shapes[Math.round(u*(shapes.length-1))];
    return [x*.996,mix(.679,y,v)-.827,-.018,.45];
  },[0,0,1]);
  shell.finish(cluster,'Hood',false,true);
  const tach=gauge(cluster,m,true),speed=gauge(cluster,m,false);
  const map=canvasMap(224,384);
  const display=unlit(0xffffff,{map,toneMapped:false});
  const screen=new Batch();
  screen.box(m.rubber,[0,0,.002],[.078,.14,.006],.003);
  screen.panel(display,1,1,(u,v)=>[(u-.5)*.07,(v-.5)*.125,.006],[0,0,1]);
  screen.finish(cluster,'MFD',false,false);
  let prev='';
  function update(s){
    const kmh=Math.abs(s.speed||0)*3.6;
    const engineOff=s.engineOff||s.engine===false;
    tach.rotation.z=-angle(engineOff?0:clamp((s.rpm||0)/8000));
    speed.rotation.z=-angle(clamp(kmh/260));
    const g=map.image.getContext('2d');
    const t=Math.floor((s.time||0)/60),hour=16+Math.floor((27+t)/60),mn=(27+t)%60;
    const gear=s.gear>0?'D'+s.gear:s.gear<0?'R':'N';
    const trip=(Math.abs(s.distance||0)/1000).toFixed(1);
    const key=[Math.round(kmh),t,gear,s.winter,engineOff,trip].join();
    if(prev===key)return;
    prev=key;
    g.fillStyle='#101317';g.fillRect(0,0,224,384);
    if(!engineOff){
      g.fillStyle='#eef5fd';
      g.textBaseline='middle';g.font='bold 27px Arial';g.textAlign='left';g.fillText(hour%24+':'+String(mn).padStart(2,'0'),8,30);
      g.textAlign='right';g.fillText(s.winter?'−19°C':'+21°C',216,30);
      g.fillRect(6,56,212,2);g.fillRect(6,304,212,2);g.textAlign='center';
      g.font='34px Arial';g.fillText(gear,112,96);
      g.font='bold 99px Arial';g.fillText(Math.round(kmh),112,192);
      g.font='28px Arial';g.fillText('km/h',112,263);
      g.fillText(trip+' km',112,348);
    }
    map.needsUpdate=true;
  }
  return update;
}

function steering(cabin,m){
  const mount=group(cabin,'Steering column');
  mount.position.set(driverX,.834,-.266);mount.rotation.x=-.393;
  const shaft=new Batch();
  shaft.cylinder(m.dark,[0,0,-.105],'z',.064,.203,30);shaft.finish(mount,'Column');
  const g=group(mount,'Steering wheel'),b=new Batch();
  function point(a,beta,k=0){
    const c=Math.cos(a),s=Math.sin(a);
    const bulge=smooth(.768,1,Math.abs(c)),r=.169+.002*bulge;
    const tube=.0177+.0031*bulge;
    const d=r+(tube+k)*Math.cos(beta);
    return [d*c,d*s,(tube+k)*1.13*Math.sin(beta)-.003*bulge];
  }
  b.panel(m.leather,96,16,(u,v)=>[...point(u*TAU,v*TAU),1,u*7,v],false);
  for(let k of [-.006,.006]){
    const beta=2.14+k*11;
    b.curve(m.dark,96,u=>point(u*TAU,beta,.00005),.00041,4);
  }
  for(let i=0;i<122;i++){
    const a=TAU*i/122;
    b.tube(m.stitch,[point(a,2.104,.00037),point(a+.023,2.176,.00037)],.0004,3);
  }
  const pad=[[-.023,.802],[-.018,.909],[-.01,.967],[.014,1],[.027,.992],[.037,.957],[.042,.907],[.045,.805],[.046,.604],[.047,.301],[.047,0]];
  b.panel(m.leather,52,pad.length-1,(u,v)=>{
    const a=u*TAU,c=Math.cos(a),s=Math.sin(a),[z,r]=pad[Math.round(v*(pad.length-1))];
    const y=Math.sign(s)*Math.abs(s)**.681*r,x=Math.sign(c)*Math.abs(c)**.718*r;
    return [.091*x*(1+.175*y),.067*y-.011,z,.69+.31*v,.5+.5*x,.5+.5*y];
  },false);
  b.box(m.line,[0,-.109,-.001],[.062,.121,.037],.014);
  b.box(m.dark,[0,-.105,.005],[.048,.095,.037],.017);
  b.curve(m.aluminium,12,v=>[mix(-.058,.058,v),-.064-.081*Math.sin(v*PI),.021],.0032,6);
  emblem(b,m,[0,-.002,.048],.031);
  const mark=unlit(0x56565b,{transparent:true,depthWrite:false,map:labelTexture('AIRBAG')});
  b.panel(mark,1,1,(u,v)=>[(u-.5)*.045,-.048+(v-.5)*.015,.0468],[0,0,1]);
  for(const s of [-1,1]){
    b.box(m.leather,[.119*s,.001,-.004],[.116,.065,.044],.017,[0,0,s*.14]);
    b.box(m.aluminium,[.121*s,.002,.013],[.073,.063,.021],.01,[0,0,.074*s]);
    b.box(m.dark,[.12*s,.004,.015],[.068,.057,.021],.009,[0,0,.074*s]);
    const labels=s<0?['+','−','◀','▶']:['▲','▼','OK','↵'];
    const map=unlit(0xffffff,{transparent:true,depthWrite:false,map:canvasMap(256,210,(ctx,w,h)=>{
      ctx.font='bold 47px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ced2d9';
      for(let j=0;j<4;j++)ctx.fillText(labels[j],64+(j%2)*128,52+(j>1?105:0));
    })});
    for(let i=0;i<4;i++){
      const x=.119*s+(i%2?.014:-.014),y=.004+(i>1?-.012:.012);
      b.box(m.plastic,[x,y,.025],[.026,.022,.005],.002);
    }
    b.panel(map,1,1,(u,v)=>[s*.119+(u-.5)*.056,.004+(v-.5)*.048,.028],[0,0,1]);
  }
  b.finish(g,'Multifunction steering',false,true);
  return g;
}

function centreMirror(cabin,m) {
  const b=new Batch(),mount=group(cabin,'Inside mirror');
  mount.position.set(-.018,1.323,-.268);
  mount.rotation.set(.166,-.292,0);
  b.box(m.dark,[0,.064,-.048],[.036,.143,.037],.014,[-.628,0,0]);
  b.box(m.dark,[0,.006,-.007],[.246,.077,.045],.017);
  b.box(m.plastic,[0,-.033,-.006],[.051,.022,.042],.006);
  b.box(m.dark,[0,-.044,.007],[.027,.007,.015],.003);
  const plate=new Batch(),glass=unlit(0xa6c0cc);
  function face(batch,m,w,h,z){batch.panel(m,48,1,(u,v)=>{
    const x=Math.cos(u*TAU),y=Math.sin(u*TAU);
    const a=Math.sign(x)*Math.abs(x)**.273*v,q=Math.sign(y)*Math.abs(y)**.34*v;
    return [w*a,.006+h*q,z,1,.5+.5*a,.5+.5*q];
  },[0,0,1])}
  face(b,m.rubber,.119,.036,.016);
  b.finish(mount,'Mirror surround');
  face(plate,glass,.113,.031,.017);
  return plate.finish(mount,'Inside mirror · rear view',false,false)[0];
}

export function buildCabin(parent,exterior){
  const cabin=group(parent,'Cockpit'),m=materials(exterior),b=new Batch();
  drawDash(b,m);stalks(b,m);
  vents(b,m,-.651,.803,-.411,.113,.106);
  const stack=group(cabin,'Centre stack'),controls=new Batch();
  stack.position.x=.027;stack.scale.x=.923;
  consoleStack(controls,m);
  const screen=tripScreen(controls);
  controls.finish(stack,'Centre stack',false,true);
  cabinLining(b,m);upholstery(b,m);
  const gauges=instrumentPanel(b,cabin,m),wheel=steering(cabin,m);
  b.finish(cabin,'Dashboard',false,true);
  const rearview=centreMirror(cabin,m);
  let hands;
  function setHands(value){
    if(value&&!hands)hands=driverHands(wheel.parent,m);
    if(!hands)return;
    hands.root.visible=!!value;
    if(value)hands.update(wheel.rotation.z);
  }
  function update(s){
    gauges(s);screen(s);wheel.rotation.z=-(s.steer??0)*15.2;
    if(hands?.root.visible)hands.update(wheel.rotation.z);
  }
  return {group:cabin,update,rearview,setHands};
}
