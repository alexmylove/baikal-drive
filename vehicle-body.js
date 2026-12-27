// The closed panels, pillars and weatherstrips all sample the same shell.
// Offsets are in metres from the midpoint of the wheelbase, with -Z forward.
import * as T from 'three';
import { Batch,PI,TAU,clamp,smooth,mix,linear,mat,paintMat,unlit,canvasMap,group } from './vehicle-mesh.js';

const axle=1.325,arcRadius=.365,axleY=.307;
const F=-1.829,R=2.074,hood=-.879,lid=1.686;
const Z=(front)=>front?F:R;
const shoulder=z=>linear([F,.786,-1.7,.802,-1.38,.85,-1.22,.866,-1.08,.881,hood,.906,-.42,.938,.14,.967,.94,1.003,1.41,1.016,lid,1.006,1.88,.996,R,.976],z);
const width=z=>linear([F,.873,-1.66,.887,-1.32,.895,-1,.888,0,.887,.92,.89,1.325,.9,1.76,.895,1.97,.886,R,.876],z);
function shellX(z,y) {
  const d=shoulder(z)-y;
  const contour=linear([0,-.041,.013,-.024,.034,-.010,.061,.000,.068,.001,.076,-.001,.10,-.005,.24,-.003,.39,-.002,.59,-.009,.72,-.015,.82,-.020],d);
  const lip=linear([.14,-.037,.18,-.019,.203,-.009,.232,-.003,.236,-.007,.278,-.01,.316,-.019,.37,-.012,.52,0],y);
  const a=arcRadius+.042-Math.hypot(Math.abs(z)-axle,Math.max(0,y-axleY));
  return width(z)+contour+lip+clamp(a/.063)*(.016+.024*(1-smooth(.2,.52,y)));
}
function flank(sign,z,y,k=0) {return [sign*(shellX(z,y)+k),y,z]}
const cutZ=(front,u)=>Z(front)+(front?-1:1)*((front?.376:.363)-.162*u*u-(front?.214:.201)*(1-Math.sqrt(Math.max(0,1-u**6))));
const topY=(front,u)=>shoulder(Z(front))+(front?.026:.042)*(1-u*u);
function endPt(front,x,y,k=0) {
  const z0=Z(front),s=front?-1:1,u=clamp(Math.abs(x)/width(z0)),h=topY(front,u);
  const relief=front?
    linear([.14,.086,.18,.044,.213,.023,.278,.047,.345,.033,.38,.008,.45,0,.501,.004,.605,.015,.618,.024,.72,.034,.76,.045,.796,.064,.82,.078],y):
    linear([.16,.111,.197,.082,.237,.053,.27,.029,.36,.006,.45,.001,.475,.003,.538,.025,.572,.058,.61,.087,.73,.081,.906,.06,.957,.054,.992,.068,1.02,.083],y);
  let d=relief*(1-u**7);
  const lip=1-smooth(.282,.35,Math.abs(x));
  if(!front)d+=.036*lip*smooth(.541,.603,y)*smooth(.825,.79,y);
  const xz=x/width(z0)*shellX(z0,y);
  const edge=smooth(.6,1,u);
  return [xz+k*edge*Math.sign(x),y,cutZ(front,u)+s*(k*Math.sqrt(1-edge*edge)-d)];
}
const endHalf=(front,u,y,k=0)=>endPt(front,u*width(Z(front)),y,k);
function deck(front,u,v,k=0) {
  const z0=Z(front),start=front?hood:lid,z=mix(z0,start,v);
  const edge=endHalf(front,u,topY(front,u)),x=mix(edge[0],u*shellX(z,shoulder(z)),smooth(0,.35,v));
  const a=Math.abs(u),c=1-u*u;
  const wind=(front?-.195:.12)*c;
  let height=shoulder(z)+c*mix(front?.026:.042,front?.034:.024,v);
  if(front)height+=smooth(.34,.82,a)*smooth(.984,.846,a)*.015*Math.sin(v*PI);
  else height+=c*.008*(Math.exp(-((v-.088)**2)/.0025)-Math.exp(-(.088**2)/.0025)*(1-v)**8);
  return [x,height+k,mix(edge[2],start+wind,v)];
}
const roofH=z=>linear([hood,.94,-.8,1.005,-.7,1.083,-.6,1.152,-.5,1.218,-.4,1.285,-.3,1.346,-.22,1.389,-.17,1.411,-.125,1.426,-.04,1.442,.12,1.455,.29,1.46,.53,1.458,.712,1.45,.8,1.442,.9,1.428,1.03,1.394,1.16,1.341,1.34,1.246,1.51,1.132,1.62,1.068,lid,1.03],z);
function roofEdge(z) {
  const t=roofH(z)-shoulder(z);
  const u=smooth(.024,.457,t);
  return [shellX(z,shoulder(z))-.185*u-.017*smooth(.065,.4,t),roofH(z)-mix(z>0?.024:.034,.066,u),z];
}
function roof(z,u,k=0) {
  const [x,y]=roofEdge(z),c=1-u*u;
  return [x*u,mix(y,roofH(z),c)+k,z+c*linear([hood,-.195,-.32,-.087,-.1,-.05,.48,0,.866,.067,lid,.12],z)];
}
function sideTop(s,z,v,k=0) {
  const [x,y]=roofEdge(z),t=shoulder(z),w=shellX(z,t);
  return [s*(mix(w,x,v)+Math.sin(v*PI)*.016*smooth(.005,.4,y-t)+k),mix(t,y,v),z];
}
function paintBody(b,m) {
  // Side stamping, including open wheel wells, inner liners and double rolled lips.
  const paint=m.paint,liner=m.black;
  for(const s of [-1,1]){
    const target=[s,0,0];
    const sideBand=(n,sample)=>{
      b.panel(paint,n,36,(u,v)=>{
        const [z,y0]=sample(u);
        let y=mix(y0,shoulder(z),v);
        return [...flank(s,z,y),.66+.34*smooth(.164,.436,y)]
      },target);
    };
    for(let [a,z] of [[F,-axle-arcRadius],[-axle+arcRadius,axle-arcRadius],[axle+arcRadius,R]]){
      sideBand(Math.ceil((z-a)/.038),u=>[mix(a,z,u),.16]);
      b.panel(liner,2,1,(u,v)=>{
        const q=mix(a,z,u);return [s*mix(.68,shellX(q,.16),v),.16,q]
      },[0,-1,0]);
    }
    for(const zc of [-axle,axle]){
      function arch(a,r) {return [zc-Math.cos(a)*r,axleY+r*Math.sin(a)]}
      sideBand(52,u=>arch(u*PI,arcRadius));
      const lip=(u,depth=0)=>{
        const a=clamp((u-.1)/.8)*PI;
        let [z,y]=arch(a,arcRadius+depth);
        y-=.147*clamp(1-Math.min(u,1-u)*10);
        return [z,y];
      };
      b.panel(liner,60,2,(u,v)=>{
        const [z,y]=lip(u);return [s*mix(.557,shellX(z,y),v),y,z,.21+.79*v]
      },[0,-1,0]);
      b.panel(liner,60,1,(u,v)=>{
        const [z,y]=lip(u);return [s*.557,mix(.16,y,v),mix(zc,z,v),.33];
      },target);
      b.panel(paint,60,4,(u,v)=>{
        const [z,y]=lip(u,v*.043);
        return [...flank(s,z,y,.002+.006*Math.sin(v*PI)),mix(.67,1,v)]
      },target);
      b.curve(liner,60,u=>{const [z,y]=lip(u);return flank(s,z,y,.005)},.004);
    }
    // Side trim, panel seams, handles and keyholes.
    const windows=[[-.934,.227,-.931,.37,-.904,.81,-.862,.966],[.142,.232,.194,.61,.22,1.0],[.946,.247,.943,.52,.985,.644,1.15,.773,1.365,1.016]];
    for(let i=0;i<3;i++){
      const path=windows[i],q=[];
      for(let j=0;j<38;j++){
        const v=j/37;
        const t=v*(path.length*.5-1),index=Math.min(path.length-4,2*Math.floor(t));
        const z=mix(path[index],path[index+2],t-index/2),y=mix(path[index+1],path[index+3],t-index/2);
        q.push(flank(s,z,Math.min(shoulder(z),y),.0035));
      }
      b.tube(m.seam,q,.0024,4);
    }
    for(let z of [.026,1.045]){
      const y=shoulder(z)-.139,x=s*(shellX(z,y)+.003);
      b.panel(m.paint,12,8,(u,v)=>{
        const dz=(u-.5)*.177,dy=(v-.5)*.055;
        return [...flank(s,z+dz,y+dy,.0018),1-.76*Math.sqrt(Math.max(0,1-(dz/.088)**2-(dy/.0275)**2))];
      },target);
      b.box(paint,[x+s*.015,y,z],[.033,.029,.157],.013);
      b.box(paint,[x,y,z+.064],[.045,.032,.031],.009);
      b.box(paint,[x,y,z-.062],[.04,.024,.028],.009);
      b.box(m.seam,[x+s*.031,y,z+.044],[.002,.022,.002]);
    }
    b.curve(m.seam,30,u=>flank(s,mix(-.962,.963,u),.246,.002),.004,4);
    b.curve(m.satin,30,u=>flank(s,mix(-.956,.957,u),.242,.003),.003,4);
    b.curve(m.seam,10,u=>flank(s,mix(F,-axle-arcRadius,u),.62,.001),.002,4);
    b.curve(m.seam,10,u=>flank(s,mix(axle+arcRadius,R,u),.566,.001),.002,4);
    if(s>0)b.curve(m.seam,40,u=>{
      const a=u*TAU,y=.82+.073*Math.sin(a),z=1.492+.075*Math.cos(a);
      return flank(s,z,y,.002);
    },.0023,4);
  }
  b.box(m.shade,[0,.233,.112],[1.257,.16,3.682]);
  b.box(m.shade,[0,.349,.031],[1.342,.37,1.89]);
  // Front fascia, rear bumper and deck.
  for(const front of [true,false]){
    const target=[0,0,front?-1:1];
    b.panel(paint,88,36,(u,v)=>{
      const a=Math.sin(PI*(u-.5)),y=mix(.16,topY(front,Math.abs(a)),v);
      return [...endHalf(front,a,y),.55+.45*smooth(.152,.437,y)]
    },target);
    b.panel(paint,88,22,(u,v)=>deck(front,Math.sin(PI*(u-.5)),v),[0,1,0]);
    b.curve(m.seam,36,u=>deck(front,u*2-1,1,.002),.0028,5);
    for(const s of [-1,1]){
      b.curve(m.seam,23,u=>deck(front,s*mix(front?.82:.653,front?.92:.81,u),u,.002),.0027,5);
    }
  }
}

function greenhouse(b,m) {
  const split=[hood,-.816,-.796,-.232,-.21,.852,.881,1.579,1.609,lid];
  const finish=[m.paint,m.black,m.glass,m.black,m.paint,m.black,m.glass,m.black,m.paint];
  for(let i=0;i<split.length-1;i++){
    const a=split[i],z=split[i+1],n=Math.max(2,Math.ceil((z-a)*32));
    const at=i===4?1:.923;
    b.panel(finish[i],24,n,(u,v)=>roof(mix(a,z,v),(2*u-1)*at),[0,1,0]);
    if(i===4)continue;
    for(const s of [-1,1]){
      b.panel(m.black,1,n,(u,v)=>roof(mix(a,z,v),s*mix(.923,.943,u)),[0,1,0]);
      b.panel(m.paint,4,n,(u,v)=>roof(mix(a,z,v),s*mix(.943,1,u)),[0,1,0]);
    }
  }
  // Body-coloured side pillars frame each glass panel without coplanar overlays.
  for(const s of [-1,1]){
    const target=[s,0,0];
    const breaks=[hood,-.761,-.72,.167,.195,.275,.293,1.061,1.089,1.362,1.383,lid];
    const panels=[m.paint,m.black,m.glass,m.black,m.windowPillar,m.black,m.glass,m.black,m.glass,m.black,m.paint];
    const base=z=>.029+.108*smooth(1.195,1.38,z);
    const top=z=>clamp(.895-.16*smooth(-.425,-.76,z)-.23*smooth(1.03,1.41,z)-.085*smooth(-.49,-.80,z),.4,.91);
    for(let i=0;i<panels.length;i++){
      const a=breaks[i],z=breaks[i+1],n=Math.max(2,Math.ceil((z-a)*36));
      const strip=(material,lo,hi,rows)=>{
        b.panel(material,n,rows,(u,v)=>{
          const q=mix(a,z,u),pts=[0,base(q),base(q)+.027,top(q),top(q)+.043,1];
          return sideTop(s,q,mix(pts[lo],pts[hi],v))
        },target);
      };
      if(i===0||i===panels.length-1)strip(m.paint,0,5,12);
      else {
        strip(m.paint,0,1,1);strip(m.black,1,2,1);
        strip(panels[i],2,3,7);strip(m.black,3,4,1);strip(m.paint,4,5,2);
      }
    }
    b.curve(m.satin,38,u=>{const z=mix(-.77,1.383,u);return sideTop(s,z,base(z),.002)},.0043);
    b.curve(m.seam,42,u=>roof(mix(-.21,.852,u),s*.926,.001),.004);
    b.curve(m.seam,12,u=>sideTop(s,.217,u,.0025),.0027,4);
  }
  // Cabin silhouettes behind the tinted panes, parcel shelf and headliner.
  const inside=m.shade;
  b.panel(inside,16,6,(u,v)=>roof(mix(-.204,.85,v),u*2-1,-.011),[0,-1,0]);
  b.box(inside,[0,.615,.318],[1.347,.486,2.31],.038);
  b.box(inside,[0,.84,-.758],[1.397,.129,.563],.061);
  b.box(inside,[0,.962,1.47],[1.48,.065,.586],.023);
  b.box(inside,[0,.854,1.217],[1.343,.338,.178],.057,[.19,0,0]);
  for(const s of [-1,1]){
    b.box(inside,[s*.661,.799,.192],[.047,.236,1.875],.028);
    b.box(inside,[s*.381,1.076,1.229],[.221,.142,.144],.043,[.22,0,0]);
    b.box(inside,[s*.363,.873,.498],[.477,.462,.171],.081,[.176,0,0]);
    b.box(inside,[s*.363,1.201,.535],[.229,.203,.165],.067,[.163,0,0]);
    b.box(inside,[s*.363,1.127,.524],[.109,.112,.036],.01);
    b.panel(inside,2,8,(u,v)=>sideTop(s,mix(.175,.292,u),v,-.006),[-s,0,0]);
  }
  b.box(inside,[0,1.304,-.212],[.25,.072,.054],.025);
  b.ring(inside,[-.35,.824,-.226],'z',.17,.019,26);
  for(const s of [-1,1]){
    const a=s<0?-.866:-.091;
    b.curve(m.black,16,u=>roof(-.774+.027*u,a+.773*u,.004),.006,5);
  }
  // Central high-mount stop lamp and roof antenna.
  b.box(m.black,[0,1.091,1.672],[.398,.042,.024],.01,[.93,0,0]);
  b.box(m.highStop,[0,1.102,1.679],[.357,.019,.025],.005,[.93,0,0]);
  b.panel(m.stopGlow,1,1,(u,v)=>[(u-.5)*.49,1.103+(v-.5)*.057,1.707],[0,0,1]);
  b.box(m.black,[0,1.461,.669],[.055,.019,.102],.009);
  b.tube(m.black,[[0,1.46,.657],[0,1.476,.675],[0,1.518,.706],[0,1.536,.724]],v=>mix(.017,.008,v));
}

function emblemMap(){
  return canvasMap(384,384,(g,w,h)=>{
    const rim=g.createLinearGradient(0,0,90,h);
    for(const [a,c] of [[0,'#e7ebf3'],[.24,'#fcfcff'],[.44,'#adb1bd'],[.5,'#687384'],[.53,'#959eaa'],[.75,'#e7edf5'],[1,'#9b9ba0']])rim.addColorStop(a,c);
    g.fillStyle='#080e18';g.fillRect(0,0,w,h);g.translate(w*.5,h*.5);
    g.lineWidth=24;g.strokeStyle=rim;g.beginPath();g.arc(0,0,171,0,TAU);g.stroke();
    g.beginPath();g.arc(0,0,176,0,TAU);g.clip();
    g.lineWidth=23;g.lineJoin='round';
    g.beginPath();g.moveTo(-73,-162);g.lineTo(-5,-23);g.lineTo(5,-23);g.lineTo(73,-162);
    g.moveTo(-151,-77);g.lineTo(-64,122);g.lineTo(-6,13);g.lineTo(6,13);g.lineTo(64,122);g.lineTo(151,-77);
    g.stroke();
  })
}
export function emblem(b,m,c,r,s=1){
  const [x,y,z]=c;
  b.cylinder(m.black,c,'z',r,.009,36);
  b.ring(m.satin,[x,y,z+.004*s],'z',r*.933,r*.046,40);
  b.panel(m.logo,40,4,(u,v)=>{
    const a=TAU*u,t=v*.915;
    return [x+r*t*Math.cos(a)*s,y+r*t*Math.sin(a),z+s*(.006+.0045*(1-v*v)),1,.5+.49*v*Math.cos(a),.5+.49*v*Math.sin(a)];
  },[0,0,s]);
}
function numberMap(){
  return canvasMap(1040,224,(g,w,h)=>{
    g.fillStyle='#faf9f2';g.fillRect(0,0,w,h);
    g.lineJoin='round';g.lineWidth=10;g.strokeStyle='#151719';g.strokeRect(7,7,w-14,h-14);
    g.fillStyle='#14171c';g.fillRect(749,7,9,h-14);
    g.textBaseline='middle';g.textAlign='center';
    function letter(t,x,y,size,sz){
      g.font='bold '+sz+'px Arial';
      const k=size/g.measureText(t).width;
      g.save();g.translate(x,y);g.scale(k,1);g.fillText(t,0,0);g.restore();
    }
    letter('В',80,134,88,150);letter('6',197,116,100,193);letter('2',317,116,100,193);
    letter('0',435,116,100,193);letter('В',562,134,88,150);letter('Р',680,134,88,150);
    letter('138',891,87,217,163);letter('RUS',835,181,106,38);
    g.fillStyle='#1b1d20';g.fillRect(902,151,98,53);
    for(let i=0;i<3;i++){g.fillStyle=['#ffffff','#1346ae','#db2536'][i];g.fillRect(905,154+i*15,92,16)}
    for(let x of [32,1010]){g.fillStyle='#64656a';g.beginPath();g.arc(x,106,7,0,TAU);g.fill();}
  });
}
function badges(b,m,front){
  const s=front?-1:1,center=front?.502:.681,top=center+.055;
  const z=endPt(front,0,top,.019)[2];
  // A segmented backing keeps the plate attached when its bumper deforms.
  b.panel(m.black,18,4,(u,v)=>[s*(u-.5)*.539,center+(v-.5)*.131,z+s*.001],[0,0,s]);
  b.panel(m.plate,18,4,(u,v)=>[s*(u-.5)*.52,center+(v-.5)*.112,z+s*.0045],[0,0,s]);
  for(let x of [-.244,.244])b.disc(m.satin,[x,center,z+s*.0053],'z',.0036,s,10);
  if(front)emblem(b,m,endPt(true,0,.709,.024),.08,-1);
  else{
    emblem(b,m,endPt(false,0,.867,.014),.066);
    // Stamped lettering with dark incised edges.
    const word='JETTA',chars={
      J:[[.86,.97],[.86,.18],[.72,.04],[.18,.04],[.04,.26]],
      E:[[.93,.98],[.08,.98],[.08,.04],[.95,.04]],
      T:[[0,.96],[1,.96]], A:[[0,.02],[.45,.98],[.55,.98],[1,.02]]
    };
    for(let i=0;i<word.length;i++){
      const ch=word[i];
      const draw=(pts,mx,k,r)=>{
        const vv=pts.map(([px,py])=>endPt(false,-.501+.026*i+px*.022,.522+py*.026,k));
        b.tube(mx,vv,r,5)
      };
      for(let [mx,k,r] of [[m.seam,.004,.0028],[m.badge,.0065,.0021]]){
        draw(chars[ch],mx,k,r);
        if(ch==='T')draw([[.5,.96],[.5,.025]],mx,k,r);
        if(ch==='A')draw([[.19,.334],[.81,.334]],mx,k,r);
        if(ch==='E')draw([[.08,.5],[.82,.5]],mx,k,r);
      }
    }
  }
}
function rear(b,m){
  const target=[0,0,1],p=(x,y,k=.01)=>endPt(false,x,y,k);
  badges(b,m,false);
  // Deck shut line and plate lip.
  b.curve(m.seam,66,u=>p(.876*Math.sin(PI*(u-.5)),.433,.003),.0015);

  b.panel(m.paint,38,4,(u,v)=>{
    const a=u*2-1;
    return p(.353*a,.751+.025*v+.04*(1-a*a),(.008+.013*(1-v))*(1-smooth(.83,1,Math.abs(a))));
  },target);
  b.curve(m.seam,26,u=>p(mix(-.471,.471,u),.468,.0018),.0025);
  for(const s of [-1,1]){
    const splitX=y=>linear([.468,.471,.476,.507,.494,.519,.535,.529,.594,.55,.81,.586,.887,.59,.971,.576,.998,.571],y);
    b.curve(m.seam,65,u=>{
      const y=mix(.468,topY(false,.652),u);
      return p(s*splitX(y),y,.0048);
    },.0023,5);
    b.curve(m.seam,28,u=>p(s*mix(.54,.876,1-(1-u)**2),.565,.0032),.0027);
    // Compound lens sections. Individual dark seals, clear reverse bar and ribs.
    const profileHi=[.355,.733,.365,.757,.39,.763,.518,.776,.711,.803,.788,.806,.84,.795,.876,.774];
    const profileLo=[.355,.688,.368,.657,.42,.611,.491,.601,.696,.593,.783,.596,.844,.619,.876,.665];
    const lens=(material,low,high,x1,x2,depth,n=24)=>{
      b.panel(material,n,(high-low)>.201?5:2,(u,v)=>{
        const a=mix(x1,x2,x2>.842?1-(1-u)**2:u),y=mix(linear(profileLo,a),linear(profileHi,a),mix(low,high,v));
        const ao=.48+.53*smooth(0,.15,v)*smooth(1,.75,v);
        return [...p(s*a,y,depth),ao]
      },[s*.4,0,1]);
    };
    lens(m.black,0,1,.355,.876,.012,58);
    lens(m.lens,.045,.953,.362,.876,.017,54);
    lens(m.red,.20,.688,.383,.842,.020,44);
    lens(m.reverse,.216,.408,.407,.559,.024);
    lens(m.reverse,.208,.385,.595,.816,.024);
    lens(m.brake,.754,.889,.398,.876,.025,49);
    lens(m.brake,.496,.62,.603,.82,.025,20);
    lens(m.stop,.642,.721,.405,.556,.024,20);
    lens(m.stop,.075,.149,.439,.792,.023,24);
    b.panel(m.stopGlow,16,5,(u,v)=>p(s*mix(.304,.862,u),mix(.564,.864,v)+.025*u,.039),[s*.3,0,1]);
    for(let j=0;j<20;j++){
      const a=.417+j*.0194;
      lens(m.diode,.636,.721,a,a+.008,.026,1);
      if(a>.592||a<.549)lens(m.satin,.222,.381,a,a+.0015,.026,1);
    }
    lens(m.clear,.254,.267,.414,.553,.0254);
    lens(m.clear,.239,.255,.596,.812,.0254);
    for(let j=0;j<3;j++)lens(m.red,.043+.013*j,.052+.013*j,.426,.772,.0234);
    lens(m.cover,.073,.93,.369,.875,.029,48);
    b.curve(m.black,19,u=>{
      const y=mix(.608,.789,u);
      return p(s*splitX(y),y,.029);
    },.0035,5);
    // Rear quarter continuation across the fender bulge.
    const wrap=(material,lo,hi,k)=>{
      b.panel(material,13,4,(u,v)=>{
        const z=R-.223*u,top=linear([0,.774,.34,.778,.82,.755,1,.732],u);
        const bottom=linear([0,.665,.56,.694,.9,.712,1,.732],u);
        const y=mix(bottom,top,mix(lo,hi,v));
        return flank(s,z,y,k*(1-.63*u));
      },[s,0,0]);
    };
    wrap(m.black,0,1,.012);wrap(m.lens,.045,.953,.017);wrap(m.brake,.754,.889,.025);wrap(m.cover,.073,.93,.029);
    // Bumper reflectors and parking sonar.
    b.panel(m.lens,12,3,(u,v)=>p(s*mix(.632,.817,u),.282+.033*v+.018*u,.008),[s*.45,0,1]);
    b.curve(m.stop,8,u=>p(s*mix(.64,.806,u),.307+.016*u,.01),.0035);
    for(let x of [.348,.731])b.curve(m.seam,12,u=>p(s*x+.013*Math.cos(u*TAU),.392+.013*Math.sin(u*TAU),.002),.0014,4);
  }
  b.panel(m.black,56,4,(u,v)=>{
    const t=Math.sin(PI*(u-.5));
    return p(.87*t,mix(.16,.244-.046*smooth(.636,.866,Math.abs(t)),v),.007);
  },target);
  for(let x of [-.565,-.488]){
    b.lathe(m.satin,[x,.164,2.335],'z',24,[[-.17,.036,.16],[.05,.036,.24],[.063,.033,.64],[.066,.031,.75],[.062,.028,.36]]);
    b.disc(m.black,[x,.164,2.397],'z',.03,1,24);
  }
}

function nose(b,m){
  const p=(x,y,k=.01)=>endPt(true,x,y,k),target=[0,0,-1];
  badges(b,m,true);
  b.panel(m.black,32,4,(u,v)=>p((u-.5)*mix(.853,.977,v),.626+.168*v,.015),target);
  for(let [y,n] of [[.633,.439],[.682,.455],[.736,.475],[.789,.489]]){
    b.curve(m.satin,32,u=>p(mix(-n,n,u),y,.020),.0055);
  }
  for(let i=-6;i<=6;i++){
    b.curve(m.black,4,v=>p(i*.07,.631+.153*v,.018),.003);
  }
  b.panel(m.black,40,8,(u,v)=>p((u-.5)*mix(1.013,1.252,v),.205+.149*v,.022),target);
  for(let y of [.222,.264,.307]){
    b.curve(m.satin,26,u=>p(mix(-.464,.464,u),y,.028),.0035,5,0x697079);
  }
  for(let x=-.396;x<=.4;x+=.066)b.curve(m.black,9,v=>p(x,.201+.137*v,.028),.004,4);
  b.curve(m.seam,36,u=>p((u-.5)*1.57,.166,.003),.003);
  for(const s of [-1,1]){
    const target=[s*.6,0,-1];
    const L=(a,v,k)=>{
      const top=linear([.402,.643,.478,.795,.705,.799,.8,.783,.873,.748],a);
      const bottom=linear([.402,.64,.455,.61,.67,.614,.816,.636,.873,.657],a);
      return p(s*a,mix(bottom,top,v),k);
    };
    const lamp=(material,lo,hi,x0,x1,k,n=24)=>{
      b.panel(material,n,4,(u,v)=>L(mix(x0,x1,x1>.843?1-(1-u)**2:u),mix(lo,hi,v),k),target);
    };
    lamp(m.black,0,1,.402,.873,.013,46);
    lamp(m.smoke,.064,.939,.425,.86,.019,34);
    lamp(m.satin,.914,.947,.478,.814,.023);
    // Moulded headlight bowls, cross-cut reflectors and an angled light guide.
    function reflector(material,x0,x1,a,b1,c,d,shade,k=.027){
      b.panel(material,6,2,(u,v)=>{
        const h=mix(mix(a,b1,u),mix(c,d,u),v);
        return [...L(mix(x0,x1,u),h,k),shade*(.73+.27*v)];
      },target);
    }
    reflector(m.clear,.443,.618,.228,.216,.714,.858,.237);
    reflector(m.clear,.491,.616,.218,.221,.735,.242,.413,.028);
    reflector(m.satin,.476,.616,.654,.801,.845,.87,.443,.029);
    reflector(m.clear,.62,.792,.223,.201,.85,.857,.536);
    reflector(m.satin,.624,.76,.226,.721,.594,.869,.86,.029);
    reflector(m.clear,.624,.788,.552,.851,.872,.899,.964,.031);
    reflector(m.clear,.624,.786,.222,.21,.23,.825,.52,.031);
    // Radial facets catch different parts of the sky on the two reflectors.
    // The bulbs, circular ridges and outer cover have separate depths.
    for(const a of [.539,.687]){
      const primary=a>.6,R=primary?.057:.045,H=primary?.285:.226;
      const dish=(u,v,k=0)=>{
        const c=Math.cos(u),s=Math.sin(u);
        const x=R*(Math.sign(c)*Math.abs(c)**.733+.194*v*s);
        const y=H*Math.sign(s)*Math.abs(s)**.74;
        return L(a+v*x,.522+v*y,.0347+.0026*v*v+k);
      };
      for(let j=0;j<20;j++){
        const angle=TAU*j/20;
        const light=.187+.268*(1-Math.cos(2*angle))+.921*smooth(.221,.81,Math.sin(angle));
        b.panel(m.clear,1,2,(u,v)=>{
          const w=mix(.235,.979,v);
          return [...dish(angle+u*TAU/20,w),light*(.873+.181*u)*(.67+.329*Math.sin(v*PI))];
        },target);
      }
      b.curve(m.smoke,28,u=>dish(u*TAU,1),.00084,4);
      b.curve(m.clear,28,u=>dish(u*TAU,.52,.001),.00103,4);
      const radius=primary?.259:.221;
      b.panel(m.light,23,3,(u,v)=>dish(TAU*u,radius*v,.006-.003*v*v),target);
    }
    b.curve(m.smoke,4,u=>L(.619,.212+.64*u,.033),.0025,4);
    b.panel(m.cover,42,10,(u,v)=>{
      const x=mix(.419,.865,u);
      const h=mix(.054,.937,v);
      const border=smooth(.411,.483,x)*smooth(.865,.803,x)*smooth(.043,.185,h)*smooth(.935,.814,h);
      return L(x,h,.0156+.0269*border);
    },target);
    b.panel(m.lowGlow,12,4,(u,v)=>p(s*mix(.517,.839,u),mix(.594,.81,v),.048),target);
    b.curve(m.day,20,u=>L(mix(.435,.784,u),mix(.188,.163,u),.035),.0037,5);
    b.curve(m.day,11,u=>L(.784+.028*Math.sin(1.43*u),mix(.163,.884,u*u),.035),.0036,5);
    for(let j=0;j<20;j++){
      const a=.483+.0154*j;
      b.curve(m.clear,2,u=>L(a,.082+.061*u,.028),.0008,3);
    }
    b.panel(m.black,18,6,(u,v)=>{
      const t=2*v-1,span=.228+.044*Math.sqrt(Math.max(0,1-t*t));
      return p(s*(.464+span*u),.205+.149*v+.007*u,.024);
    },target);
    b.curve(m.satin,24,u=>p(s*(.621+.05*Math.cos(TAU*u)),.28+.046*Math.sin(TAU*u),.031),.005);
    b.panel(m.smoke,24,3,(u,v)=>p(s*(.621+.045*v*Math.cos(TAU*u)),.28+.042*v*Math.sin(TAU*u),.032),target);
    b.curve(m.clear,20,u=>p(s*(.621+.033*Math.cos(TAU*u)),.28+.031*Math.sin(TAU*u),.034),.0026);
    b.panel(m.clear,20,3,(u,v)=>p(s*(.621+.021*v*Math.cos(TAU*u)),.28+.019*v*Math.sin(TAU*u),.035),target);
    for(let x of [.366,.683])b.curve(m.seam,12,u=>p(s*x+.012*Math.cos(u*TAU),.486+.012*Math.sin(u*TAU),.002),.0015,4);
    b.curve(m.seam,16,u=>p(s*mix(.81,.873,1-(1-u)**2),.62+.021*(1-u)**2.4,.0032),.0021);
    b.panel(m.black,7,3,(u,v)=>flank(s,F+.058*u,.657+.002*u+.091*v*Math.sqrt(1-u),.013-.008*u),[s,0,0]);
  }
}

function alloyWheel(m) {
  const b=new Batch(),org=[0,0,0];
  const radial=(a,r,x)=>[x,r*Math.sin(a),r*Math.cos(a)];
  // Shoulder curvature and grooves in the running band.
  b.lathe(m.tyre,org,'x',52,[
    [-.105,.223,.48],[-.111,.255,.71],[-.109,.281,.62],[-.095,.309,.84],[-.079,.315,.9],
    [-.056,.316],[-.051,.309,.24],[-.047,.316],[-.021,.317],[-.016,.311,.27],[-.013,.317],
    [.013,.317],[.016,.311,.27],[.02,.317],[.047,.316],[.051,.31,.25],[.056,.316],
    [.079,.315],[.097,.307],[.108,.288],[.112,.269],[.111,.244],[.105,.219,.55],[.096,.211,.35]
  ]);
  b.disc(m.black,[-.098,0,0],'x',.23,-1,36);
  for(let r of [.226,.239,.283])b.ring(m.tyre,[.109,0,0],'x',r,.0015,44,4);
  b.lathe(m.rim,org,'x',52,[[-.093,.218],[.1,.218],[.11,.217],[.11,.206],[.102,.202],[-.089,.201]]);
  b.ring(m.rim,[.11,0,0],'x',.208,.005,52,5,0xdedff0);
  b.cylinder(m.satin,[.018,0,0],'x',.152,.019,40,0x64666a);
  b.ring(m.satin,[.028,0,0],'x',.142,.002,36,4,0x47474a);
  // Ten forked spokes, each blade sweeps inwards toward the hub.
  function blade(a,r,x,h,A,R,X,H){
    const L=radial(a-h,r,x),U=radial(a+h,r,x),l=radial(A-H,R,X),u=radial(A+H,R,X);
    const IN=([x,y,z])=>[x-.021,y,z];
    b.face(m.rim,[L,l,u,U],[1,0,0]);
    b.face(m.rim,[L,IN(L),IN(l),l],[0,-Math.cos(a),Math.sin(a)]);
    b.face(m.rim,[U,IN(U),IN(u),u],[0,Math.cos(a),-Math.sin(a)]);
  }
  for(let i=0;i<10;i++){
    const a=TAU*i/10;
    blade(a,.038,.087,.247,a,.13,.102,.107);
    for(let s of [-1,1])blade(a+.056*s,.126,.102,.06,a+.132*s,.212,.105,.039);
    if(!(i%2)){
      const p=radial(a+.314,.054,.090);
      b.cylinder(m.satin,p,'x',.009,.014,6,0x555861)
    }
  }
  b.cylinder(m.rim,[.068,0,0],'x',.068,.043,28);
  b.ring(m.satin,[.093,0,0],'x',.034,.0018,24);
  b.panel(m.logo,26,2,(u,v)=>[.093,.033*v*Math.cos(u*TAU),.033*v*Math.sin(u*TAU),1,.5-.5*v*Math.sin(TAU*u),.5+.5*v*Math.cos(TAU*u)],[1,0,0]);
  const g=group(null,'Wheel');b.finish(g,'Multi-spoke',false);
  return g;
}

export function buildWheels(parent,m) {
  const model=alloyWheel(m);
  return [-1,1,-1,1].map((s,i)=>{
    const g=group(parent,['Wheel_FL','Wheel_FR','Wheel_RL','Wheel_RR'][i]);
    g.position.set(s*.77,.317,i<2?-axle:axle);
    const stock=group(g,'Standard running gear');
    const spin=model.clone();spin.scale.x=s;stock.add(spin);
    // Fixed caliper riding with the wheel carrier but independent of hub rotation.
    const cb=new Batch();
    cb.box(m.satin,[s*.034,.017,i<2?.132:-.132],[.054,.129,.054],.009,null,0x6a645c);
    cb.finish(stock,'Caliper');
    return {steer:g,spin,stock};
  });
}
function sideMirrors(shell,mirrors,m) {
  for(const s of [-1,1]){
    const b=new Batch(),g=group(shell,s<0?'Left mirror':'Right mirror');
    const material=unlit(0xa6c0cc);
    g.position.set(s*.971,1.005,-.692);
    g.rotation.y=-s*.476;
    b.tube(m.black,[[-s*.144,-.037,.035],[-s*.122,-.04,.018],[-s*.055,-.035,-.005],[0,0,0]],.021,12);
    // The paint cap sweeps over the black support. Its parting line dips
    // towards the outer tip and carries a recessed clear indicator.
    const shaped=(x,n)=>Math.sign(x)*Math.abs(x)**n;
    const cap=(a,u,k=0)=>{
      const r=Math.sin(u*PI*.5),q=Math.cos(u*PI*.5);
      const x=.106*shaped(Math.cos(a),.58)*r;
      const y=.003+.063*shaped(Math.sin(a),.61)*r-(.017+s*.143*x)*q;
      return [x+k*s*r,y,.055-(.128+k)*q];
    };
    b.panel(m.paint,24,12,(u,v)=>cap(PI*u,v),[0,.73,-1]);
    b.panel(m.black,24,10,(u,v)=>cap(PI*(1+u),v),[0,-.8,-1]);
    b.panel(m.black,48,1,(u,v)=>{
      const c=cap(TAU*u,1);
      return [c[0]*(1-.057*v),c[1]*(1-.099*v),.055+.005*v];
    },[0,0,1]);
    const strip=u=>{
      const t=mix(-.246,.837,u);
      return cap(t*s>0?0:PI,Math.abs(t),.0027);
    };
    b.curve(m.black,28,strip,.0068,6);
    b.curve(m.clear,28,u=>{
      const [x,y,z]=strip(u);
      return [x+s*.003*u,y+.0029,z-.004];
    },u=>.0047*(1-u**6*.613),6);
    const face=new Batch();
    const sheet=(batch,mt,w,h,z)=>batch.panel(mt,36,2,(u,v)=>{
      const x=Math.cos(TAU*u),y=Math.sin(TAU*u);
      const px=Math.pow(Math.abs(x),.58)*Math.sign(x)*v,py=Math.pow(Math.abs(y),.61)*Math.sign(y)*v;
      return [w*px,h*py+.003,z-.0027*v*v,1,.5+.5*px,.5+.5*py]
    },[0,0,1]);
    sheet(b,m.black,.102,.059,.0615);
    sheet(b,m.mirror,.094,.051,.062);
    b.finish(g,'Mirror housing');
    sheet(face,material,.094,.051,.0632);
    const [mesh]=face.finish(g,'Mirror glass',false,false);mirrors.push(mesh);
  }
}
// Salt spray is projected continuously across the doors and wheel arches.
// One small repeating texture is shared by all paint panels. In summer the
// sampler is clamped to its white top edge, so a change of season needs no
// new shader variant. Glass UVs already follow the individual window frames.
function weathering(m,external,cowl,mirrorShell){
  let seed=903611;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const grime=canvasMap(1024,352,(ctx,w,h)=>{
    const image=ctx.createImageData(w,h);
    const waves=Array.from({length:96},()=>rnd());
    const series=(x,n)=>{
      const a=x*n/w,i=Math.floor(a);
      return mix(waves[i%n],waves[(i+1)%n],smooth(0,1,a-i));
    };
    for(let i=0;i<w;i++){
      const drift=.6*series(i,6)+.25*series(i,19)+.15*series(i,85);
      for(let j=0;j<h;j++){
        const s=j/h,k=(j*w+i)*4;
        const streak=series((i+w-.54*j)%w,53);
        const lower=smooth(.466,1,s+.184*(drift-.5));
        const salty=smooth(.236,.872,s+.23*(drift-.5));
        const grain=rnd()-.5;
        let v=lower*(.226+.093*grain)+salty*(.052+.157*streak+.156*grain);
        if(rnd()<.023*salty)v*=.136;
        if(rnd()<.076*lower)v+=.133;
        image.data[k]=255-219*v;image.data[k+1]=255-235*v;image.data[k+2]=255-249*v;
        image.data[k+3]=255;
      }
    }
    ctx.putImageData(image,0,0);
    for(let i=0;i<1300;i++){
      const x=w*rnd(),y=h*(.368+.627*Math.sqrt(rnd()));
      const r=.33+1.57*rnd()**3;
      ctx.fillStyle=rnd()>.55?'rgba(246,244,238,.36)':'rgba(72,69,67,.23)';
      ctx.beginPath();ctx.ellipse(x,y,r*(1+rnd()*2),r,.34,0,TAU);ctx.fill();
    }
  });
  grime.wrapS=T.RepeatWrapping;grime.offset.y=1;
  m.paint.map=grime;
  for(const scope of [external,cowl,mirrorShell]){
    scope.traverse(o=>{
      if(!o.isMesh||o.material!==m.paint)return;
      const {position,uv}=o.geometry.attributes;
      for(let i=0;i<position.count;i++){
        const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
        const offAxis=smooth(.621,.853,Math.abs(x));
        const behind=z-(z>.77?1.325:-1.325);
        const spray=smooth(.139,.364,behind)*smooth(1.63,.304,behind);
        const rise=.263*spray*offAxis+.152*smooth(1.991,2.218,z);
        const v=scope===external?clamp((y-.131)/(.536+rise)):1;
        uv.setXY(i,.391*z+.503*x,v);
      }
    });
  }
  m.glass.emissiveMap=canvasMap(384,192,(ctx,w,h)=>{
    const img=ctx.createImageData(w,h);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const k=(j*w+i)*4,edge=Math.min(i,w-1-i,j,h-1-j);
      const a=1.3+1.5*Math.sin(i*.036)+2.4*Math.cos(j*.05)+.91*Math.sin(.53*(i-j));
      const coverage=smooth(7+a,-2,edge+3.45*(rnd()-.5))*(.49+.51*rnd());
      img.data[k]=img.data[k+1]=img.data[k+2]=255*coverage;
      img.data[k+3]=255;
    }
    ctx.putImageData(img,0,0);
  });
  m.glass.emissive.setHex(0xb4cdda);
  m.glass.emissiveIntensity=0;
  let season=false;
  return winter=>{
    if(season===winter)return;
    season=winter;grime.offset.y=winter?0:1;
    m.glass.emissiveIntensity=winter?.446:0;
    m.paint.roughness=winter?.337:.29;
    m.paint.clearcoatRoughness=winter?.184:.125;
  };
}
export function carMaterials() {
  const falloff=canvasMap(96,96,(ctx,w,h)=>{
    const g=ctx.createRadialGradient(48,48,2,48,48,47);
    g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.42,'rgba(255,255,255,.55)');
    g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  });
  const halo=color=>unlit(color,{map:falloff,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
  return {
    lowGlow:halo(0xffefd9),stopGlow:halo(0xff0912),
    paint:paintMat(0xeeeef1),black:mat(0x14151a,.54,.18),seam:mat(0x1d1c20,.39,.2),
    glass:mat(0x121b2b,.111,.17,{side:T.DoubleSide,transparent:true,opacity:.761,envMapIntensity:1.63}),
    cover:mat(0x40526b,.104,.71,{transparent:true,depthWrite:false,opacity:.111,envMapIntensity:2.55}),
    mirror:mat(0x93a2af,.128,.86),
    shade:mat(0x17181c,.785,.04,{side:T.DoubleSide}),
    windowPillar:mat(0x090b0f,.26,.28),
    satin:mat(0xd0d5da,.285,.72),badge:mat(0x85848a,.234,.72),
    plate:mat(0xffffff,.39,.09,{map:numberMap()}),
    logo:mat(0xffffff,.235,.36,{map:emblemMap()}),
    tyre:mat(0x1d1d1f,.865,.02),rim:mat(0x303036,.24,.64),
    lens:mat(0x871016,.236,.34),red:mat(0xa20a13,.175,.365),
    stop:mat(0xc1121b,.24,.4,{emissive:0xfd0811,emissiveIntensity:.23}),
    brake:mat(0xbb0c18,.182,.34,{emissive:0xff0810,emissiveIntensity:.26}),
    diode:mat(0xf74735,.258,.28,{emissive:0xff1707,emissiveIntensity:.63}),
    highStop:mat(0x651011,.184,.28,{emissive:0xff0810,emissiveIntensity:0}),
    reverse:mat(0xb9bcb7,.209,.58,{emissive:0xffeed5,emissiveIntensity:0}),
    clear:mat(0xcccdc8,.187,.67),smoke:mat(0x343b46,.189,.65),
    day:mat(0xe7ebff,.156,.41,{emissive:0xf9fcff,emissiveIntensity:1.0}),
    light:mat(0xdde8f4,.214,.64,{emissive:0xfff1d0,emissiveIntensity:.24})
  };
}
export function buildBody(parent,m) {
  const b=new Batch(),external=group(parent,'Jetta VI · 138');
  paintBody(b,m);greenhouse(b,m);rear(b,m);nose(b,m);
  const items=b.finish(external,'Exterior',false,true);
  for(const item of items) {
    if(item.material===m.paint||item.material===m.glass)item.castShadow=true;
    if(item.material===m.glass){item.name='Tinted glass';item.renderOrder=1;}
  }
  // Inside the cockpit, the driver sees the bonnet, plenum and wipers only.
  // The full exterior would expose the back of the lamps through the windscreen.
  const mirrors=[],mirrorShell=group(parent,'Door mirrors'),cowl=group(parent,'View over bonnet');
  sideMirrors(mirrorShell,mirrors,m);
  const c=new Batch();
  c.panel(m.paint,44,16,(u,v)=>deck(true,Math.sin(PI*(u-.5)),v),[0,1,0]);
  for(const s of [-1,1])c.curve(m.seam,20,v=>deck(true,s*mix(.82,.92,v),v,.002),.0025,4);
  function plenum(a,t,k=0){
    const [x,y,z]=deck(true,a,1);
    return [x,y-.061*t+k,z+.375*t];
  }
  c.panel(m.black,42,2,(u,v)=>plenum(2*u-1,v),[0,.25,1]);
  c.curve(m.seam,32,u=>plenum(2*u-1,0),.0035);
  for(const s of [-1,1]){
    const a=s<0?-.912:-.104,end=s<0?-.042:.752;
    const blade=(u,h)=>plenum(mix(a,end,u),.15+.073*u,h);
    c.curve(m.black,16,u=>blade(u,.008),.0064,5);
    c.curve(m.black,10,u=>blade(.221+.525*u,.009+.011*Math.sin(u*PI)),.0052,5);
    c.tube(m.black,[plenum(end,.39,.01),plenum(end-.1,.22,.022),blade(.482,.019)],.0072);
  }
  c.finish(cowl,'Cowl',false,true);cowl.visible=false;
  const season=weathering(m,external,cowl,mirrorShell);
  return {external,mirrors,mirrorShell,cowl,season};
}
