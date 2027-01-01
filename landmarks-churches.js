import {Builder, PI, TAU, sides, sheet, glass, metal, bronze, snow, gold} from './landmarks-masonry.js';

const lime=0xfffbef, terracotta=0xae392c, darker=0x722924, honey=0xc08b43;
const green=sheet(0x195342), teal=sheet(0x195650), sapphire=sheet(0x1552a7), zinc=sheet(0x3e4543);
const panes=glass(0x3e4649), black=0x2a2520, bellMetal=bronze(0x78623e);
const CROSS={paint:terracotta, edge:lime, wall:lime, roof:green};
const EPIPHANY={paint:0xad3f32,edge:honey,wall:0xfff8ea,roof:sheet(0x3c6356)};
const SAVIOR={paint:0xefe9de,edge:0xe2dbce,wall:0xfdfdfc,roof:sheet(0x244137)};

class Church extends Builder {
  // Radius is the distance from the centre to a polygon vertex.
  facets(x,z,y,r,n,draw) {
    const inset=r*Math.cos(PI/n),width=2*r*Math.sin(PI/n);
    for(let i=0;i<n;i++) {
      const t=TAU*i/n;
      this.at(x+Math.sin(t)*inset,y,z+Math.cos(t)*inset,t,()=>draw(width,i));
    }
  }
  drum(x,z,y,r,h,m,n=8){
    this.turn(x,y,z,m,[[0,0],[0,r],[h,r],[h,0]],n,n>=16);
  }
  orthodox(x,y,z,h,span=1) {
    const th=h*.047;
    this.turn(x,y,z,gold,[[0,0],[0,h*.075],[h*.07,h*.09],[h*.145,h*.034]],10,true);
    this.box(x,y,z,th,h,th,gold);
    this.box(x,y+h*.645,z,h*.52*span,th,th,gold);
    this.box(x,y+h*.828,z,h*.26*span,th*.86,th*.9,gold);
    this.rod([x-.184*h,y+.43*h,z],[x+.184*h,y+.298*h,z],th*.6,gold,6);
    for(const s of sides)
      this.rod([x+s*h*.245*span,y+h*.626,z],[x+s*h*.245*span,y+h*.718,z],th*.512,gold,6);
  }
  onion(x,y,z,r,m,spike=2.1) {
    this.turn(x,y,z,m,[[0,.646*r],[.18*r,.704*r],[.46*r,.94*r],[.87*r,r],[1.17*r,.87*r],
      [1.50*r,.54*r],[1.80*r,.249*r],[2.12*r,.087*r],[2.235*r,.058*r],[2.245*r,0]],20,true);
    if(m===sapphire) {
      for(let j=0;j<2;j++)for(let i=0;i<11;i++){
        const a=TAU*(i+.48*j)/11,ring=(j?.89:.995)*r;
        this.at(x+Math.sin(a)*ring,y+(j?1.12:.74)*r,z+Math.cos(a)*ring,a,()=>{
          this.strip(-.082*r,0,.082*r,0,.014,.033*r,0,gold);
          this.strip(0,-.102*r,0,.102*r,.014,.042*r,0,gold);
        });
      }
    }
    this.orthodox(x,y+2.18*r,z,spike);
  }
  top(x,y,z,r,height,m,spire=2.05) {
    const R=r*.681;
    this.turn(x,y,z,lime,[[0,R*1.12],[.19,R*1.12],[.46,R],[height-.19,R],[height-.14,R*1.16],[height,R*1.16],[height,0]],8);
    this.drum(x,z,y+height-.06,R*1.18,.128,m);
    this.onion(x,y+height+.042,z,r,m,spire);
  }
  // Curving octagonal ogee roof, typical of the cruciform church.
  ogee(x,y,z,r,h,m,neck=.35) {
    const t=neck*r;
    this.turn(x,y,z,m,[[0,r],[h*.116,r*1.034],[h*.271,r*1.028],[h*.384,r*.952],
      [h*.48,r*.772],[h*.561,r*.521],[h*.681,t*1.108],[h*.87,t],[h*.913,t*1.19],[h,t],[h,0]],8);
    if(this.winter){
      this.turn(x,y,z,snow,[[.411*h,.936*r],[h*.512,r*.737],[h*.595,r*.508],[h*.675,t*1.147]],8);
      this.turn(x,y,z,snow,[[.911*h,t*1.19],[h+.072,t],[h+.072,0]],8);
    }
    for(let k=0;k<8;k++){
      let angle=TAU*(k+.5)/8;
      this.at(x,y,z,angle,()=>{
        let a=[0,.03,r*1.003];
        for(let [b,s] of [[.22,1.05],[.398,.942],[.551,.55],[.687,neck*1.15],[.88,neck*1.039]]){
          const q=[0,b*h,s*r];
          this.rod(a,q,.044,m,4);a=q;
        }
      });
    }
  }
  // Two rectangular and two shaped window surrounds. Flat window bars stay
  // separate from the projecting hood, stone jambs and moulded sill.
  window(x,y,z,w,h,p,kind='curve',light=panes,grid=true) {
    const m=p.paint, trim=p.edge;
    const frame=w*.128, arch=kind==='curve'||kind==='peak',hh=arch?h-w*.50:h;
    this.panel(x,y,z,w+2*frame,hh,.066,m,.82);
    this.panel(x,y,z+.077,w-.037,hh,.046,trim);
    this.panel(x,y+.068,z+.144,w-.194,hh-.04,.019,light);
    if(arch){
      this.arch(x,y+hh,z+.109,0,w*.5+frame,.103,m,10);
      this.arch(x,y+hh,z+.14,0,w*.495,.03,trim,10);
      this.arch(x,y+hh,z+.175,0,w*.5-.097,.025,light,10);
    }else{
      this.panel(x,y+h-.056,z+.082,w+frame*2.7,.215,.246,m);
      this.panel(x,y+h+.153,z+.073,w+frame*3.1,.092,.313,trim);
    }
    for(const s of sides){
      this.panel(x+s*(w*.5+frame*.44),y,z+.06,frame*.835,hh,.149,m);
      if(kind==='corbel'){
        this.panel(x+s*(w*.5+frame*1.58),y-.113,z+.03,.091,hh+.317,.078,m);
        this.arch(x+s*(w*.283),y+h+.272,z+.13,w*.231,w*.334,.136,m,8);
      }
    }
    this.panel(x,y-.205,z,w+3*frame,.23,.293,m);
    this.panel(x,y-.054,z+.01,w+3.46*frame,.095,.366,this.winter?snow:trim);
    if(kind==='peak'||kind==='angle'){
      const width=.746*w;
      for(const s of sides){
        this.strip(x,y+h+.692*w,x+s*width,y+h+.143*w,z+.052,.182,.194,m);
        this.strip(x,y+h+.489*w,x+s*.527*w,y+h+.143*w,z+.083,.119,.131,trim);
      }
      this.panel(x,y+h+.18*w,z+.165,.168,.261,.127,m);
    }
    if(!grid)return;
    const bars=Math.max(2,Math.round(h/.605));
    for(let k=1;k<bars;k++){
      const d=h*k/bars;
      const dx=d>hh?Math.sqrt(Math.max(0,(w*.48)**2-(d-hh)**2)):w*.5;
      this.panel(x,y+d,z+.185,2*dx,.044,0,trim);
    }
    const nx=w>1.47?3:2;
    for(let k=1;k<nx;k++)this.panel(x+(k/nx-.5)*w,y+.069,z+.193,.049,h-.131,0,trim);
  }
  ornament(x,y,z,w,h,p) {
    // Layered diamond and cross pattern in the red-and-white stucco.
    const m=p.paint;
    this.panel(x,y+h*.256,z,w,.458*h,.084,m);
    this.panel(x,y,z+.005,w*.428,h,.091,m);
    this.panel(x,y+h*.341,z+.107,w*.706,.28*h,0,lime);
    this.panel(x,y+h*.094,z+.109,w*.204,h*.775,0,lime);
    this.panel(x,y+h*.428,z+.119,w*.444,.086*h,0,m);
    this.panel(x,y+h*.228,z+.122,w*.088,.492*h,0,m);
  }
  band(x,z,y,r,m,n=8) {
    this.turn(x,y,z,m,[[0,r],[.117,r],[.129,r*1.03],[.277,r*1.03],[.301,r*1.051],[.402,r*1.051]],n);
    this.facets(x,z,y,r*1.013,n,(w)=>{
      const count=Math.max(3,Math.floor(w/.53));
      for(let k=0;k<count;k++) {
        const xx=(k+.5-count/2)*w/count;
        this.panel(xx,-.222,0,.144,.263,.102,m);
        this.panel(xx,-.109,0,.191,.157,.16,m);
      }
    });
  }
  plinth(x,z,w,d,h,p) {
    const a=p.paint, m=p.wall;
    this.box(x,-.45,z,w+.23,1.426,d+.23,p===CROSS?0x66352d:0xaaa198);
    this.box(x,.97,z,w,h-.97,d,m);
    this.box(x,.94,z,w+.39,.178,d+.39,a);
    this.box(x,1.102,z,w+.17,.171,d+.17,m);
    this.box(x,h-.731,z,w+.128,.18,d+.128,a);
    this.box(x,h-.538,z,w+.603,.247,d+.603,a);
    this.box(x,h-.289,z,w+.818,.233,d+.818,p.edge);
    this.box(x,h-.087,z,w+.923,.121,d+.923,p.roof);
    for(const sh of sides)for(const sv of sides){
      this.box(x+sh*(w/2-.23),.96,z+sv*(d/2-.219),.694,h-1.42,.651,a);
      this.box(x+sh*(w/2-.23),h-1.073,z+sv*(d/2-.219),.84,.393,.795,a);
    }
  }
  cornice(w,y,z,p) {
    const count=Math.round(w/.536);
    this.panel(0,y-.367,z,w,.351,.122,p.paint);
    for(let j=0;j<count;j++){
      const x=(j+.5-count/2)*w/count;
      this.panel(x,y-.377,z+.133,.208,.32,.115,p.edge);
      this.panel(x,y-.536,z+.085,.107,.194,.081,p.paint);
    }
  }
  // Hollow belfry storey. The arch reveals, bells and ironwork are actual 3D.
  belfry(x,z,y,r,h,p,ratio=.51,hang=true) {
    const inset=r*Math.cos(PI/8);
    const m=p.paint;
    this.drum(x,z,y,r+.09,.247,m);
    this.drum(x,z,y+.201,r+.131,.162,this.winter?snow:p.roof);
    this.facets(x,z,y,r,8,(w,i)=>{
      const width=w*ratio, radius=.5*width, jamb=(w-width)*.5;
      const a=h-.54-radius*.74;
      for(const s of sides){
        const cx=s*(w+width)*.25;
        this.box(cx,.335,-.351,jamb,a-.315,.707,p.wall);
        this.box(cx,a,-.351,jamb,h-a,.707,p.wall);
        this.panel(s*(radius+.071),.431,.013,.126,a-.421,.115,p.edge);
      }
      this.vault(0,a,0,radius,h,.7,p.wall,12,.74);
      this.arch(0,a,.127,radius,radius+.137,.117,p.edge,12,.74);
      for(let n=0;n<3;n++) {
        this.panel(-w/2+.24,.811+n*(a-.887)/3,.005,.483,.183,.076,m);
        this.panel(w/2-.24,.811+n*(a-.887)/3,.005,.483,.183,.076,m);
      }
      this.box(0,1.069,-.177,width+.08,.068,.071,zinc);
      for(let t=-3;t<=3;t++)
        this.panel(t*width/7,.343,-.188,.041,.729,.041,zinc);
      if(hang&&i%2===0){
        this.box(0,a-.12,-.912,width+.64,.186,.244,black);
        const scale=width*.33;
        this.turn(0,a-scale*1.783,-1,bellMetal,[[0,.957*scale],[.14*scale,.981*scale],[.452*scale,.766*scale],[1.288*scale,.536*scale],[1.536*scale,.346*scale],[1.629*scale,0]],12,true);
        this.rod([0,a-1.947*scale,-1],[0,a-.033,-1],.068,bellMetal);
      }
    });
    this.drum(x,z,y+h-.119,r+.016,.131,m);
    this.band(x,z,y+h-.02,r+.041,m);
    return inset;
  }
  // Raised circular, ceramic-looking frieze on a many-sided drum.
  arcBand(x,z,y,r,p,n=8,cols=3,scale=1) {
    this.facets(x,z,y,r,n,(w)=>{
      const pitch=w/cols, rad=pitch*.492;
      for(let k=0;k<cols;k++) {
        const xx=pitch*(k+.5-cols/2);
        this.arch(xx,0,.067,0,rad,.062,p.paint,9,scale);
        this.arch(xx,0,.14,0,rad*.817,.066,p.edge,9,scale);
        this.arch(xx,0,.188,0,rad*.643,.051,lime,9,scale);
        this.panel(xx,.09,.207,.158,rad*.392*scale,.031,p.paint);
      }
    });
  }
  entrance(x,z,w,h,p) {
    this.at(x,0,z,-PI/2,()=>{
      this.panel(0,.29,0,w+1.23,h+.114,.065,p.paint);
      this.panel(0,.319,.08,w+.742,h+.105,.054,p.edge);
      this.panel(0,.32,.16,w,h,.03,black);
      for(const s of sides){
        this.panel(s*w*.254,.319,.214,w*.463,h-.018,.067,0x55342b);
        for(let j=0;j<3;j++)
          this.panel(s*w*.254,.504+h*j*.31,.289,w*.349,h*.235,.037,0x78503a);
        this.panel(s*.142,1.544,.342,.078,.405,.057,gold);
      }
      this.arch(0,h+.32,.106,0,w*.5+.613,.1,p.paint,14);
      this.arch(0,h+.32,.172,0,w*.5+.371,.086,p.edge,14);
      this.arch(0,h+.32,.215,0,w*.5,.042,panes,14);
      for(let k=0;k<=6;k++)
        this.strip(0,h+.32,w*.5*Math.cos(k*PI/6),h+.32+w*.5*Math.sin(k*PI/6),.233,.051,.041,p.edge);
      for(let j=0;j<3;j++)this.box(0,.097*j,.624-j*.149,w+1.617-j*.26,.106,1.408-j*.298,0xb0a293);
    });
  }
}

function crossDome(b,x,z,base,r,h) {
  const d=r*.888;
  b.drum(x,z,base,d,h,lime);
  b.drum(x,z,base,d+.098,.179,terracotta);
  b.facets(x,z,base,d,8,(w,i)=>{
    const y=.241,wh=h*.536;
    if(i%2===0){
      b.window(0,y+.146,0,w*.42,wh,CROSS,'angle');
    }else{
      const k=w*.243;
      b.panel(0,y,0,w*.854,.193,.112,terracotta);
      for(const s of sides){
        b.arch(k*s,y+.611,.121,k*.626,k*.937,.118,terracotta,10);
        b.arch(k*s,y+1.498,.159,k*.699,k*.918,.138,darker,10,.89);
        b.panel(s*(w/2-.091),.138,0,.178,h-.18,.116,terracotta);
      }
    }
  });
  b.arcBand(x,z,base+h-.83,d,CROSS,8,2,.75);
  b.band(x,z,base+h,d+.087,terracotta);
  b.ogee(x,base+h+.371,z,r,r*1.48,green);
  b.top(x,base+h+.371+r*1.48,z,r*.293,r*.487,sapphire,r*.732);
}

// Sedova, southern elevation. The September 2025 view from the
// southeast shows pale pointed hoods with red stepped crosses, and
// narrow projecting shafts between the three upper windows.
function crossSouthWindow(b,x,p){
  const stucco={...p,paint:lime},ochre=0xc36b54;
  b.window(x,9.042,.057,1.617,3.91,stucco,'angle');
  for(const dir of sides){
    // Second pale shoulder with a shallow return at the outer edge.
    b.strip(x,14.213,x+dir*1.083,13.469,.084,.103,.238,lime);
    b.panel(x+dir*1.165,13.399,.08,.239,.117,.248,lime);
    b.panel(x+dir*.971,14.395,.035,.142,.693,.122,terracotta);
    b.panel(x+dir*.971,14.479,.159,.072,.462,0,ochre);
    b.panel(x+dir*1.117,14.396,.029,.148,.157,.116,terracotta);
  }
  b.panel(x,14.235,.032,2.023,.288,.148,terracotta);
  b.panel(x,14.273,.181,1.957,.168,0,ochre);
  b.panel(x,14.506,.041,.286,.659,.145,terracotta);
  b.panel(x,14.493,.189,.154,.642,0,ochre);
  b.panel(x,15.168,.031,.475,.132,.164,terracotta);
}
function crossSouthPiers(b){
  for(const dir of sides){
    const x=dir*1.92;
    b.panel(x,8.643,.048,.323,5.388,.226,terracotta);
    b.panel(x,8.84,.282,.138,4.833,0,0x95352b);
    for(const y of [8.728,13.573,13.925])
      b.panel(x,y,.18,.505,.187,.219,terracotta);
    b.panel(x,14.071,.063,.371,.396,.238,terracotta);
    b.panel(x,14.412,.054,.195,.217,.188,terracotta);
    b.panel(x,14.61,.033,.124,.136,.167,terracotta);
  }
  // Blind arcade at the foot of the centre light.
  for(const x of [-.747,0,.747]){
    b.arch(x,8.447,.156,0,.334,0,0xb9b4a8,7);
    b.arch(x,8.447,.242,.309,.371,.096,lime,7);
  }
}

export function makeCross(winter) {
  const b=new Church(winter),p=CROSS;
  const roof=winter?snow:green;
  // Northern aisle, nave, east apse and western porch conform to the irregular
  // street footprint. The lateral windows face the turn from Lenina into Sedova.
  b.plinth(-5.63,-8.28,30.09,15.46,10.43,p);
  b.roof(-5.63,10.43,-8.28,31.12,2.214,16.42,roof,16.67);
  b.at(-5.63,0,-16.019,PI,()=>{
    b.cornice(30.03,9.731,0,p);
    for(let i=-4;i<=4;i++)b.window(i*3.23,2.65,.011,1.39,4.118,p,'corbel');
  });
  for(const s of sides)b.at(-5.63+s*15.05,0,-8.28,s*PI/2,()=>{
    b.cornice(15.127,9.732,.003,p);
    for(let i=-1;i<=1;i++)b.window(i*3.118,2.69,.019,1.383,3.994,p,'corbel');
  });
  b.plinth(-.36,4.812,42.6,13.395,12.531,p);
  b.roof(-.36,12.537,4.812,43.489,2.123,14.28,roof,29.085);
  b.plinth(-23.67,.819,5.752,21.476,8.118,p);
  b.roof(-23.67,8.109,.819,6.52,1.158,22.443,roof);
  for(const s of sides)b.at(-23.67,0,.819+s*10.747,s>0?0:PI,()=>{
    b.cornice(5.662,7.377,0,p);
    b.window(0,2.332,.042,1.549,3.269,p,'peak');
  });
  b.at(-26.554,0,.786,-PI/2,()=>{
    b.cornice(21.458,7.44,0,p);
    for(const s of sides)for(let k=0;k<3;k++){
      const x=s*(4.164+k*2.5);
      b.window(x,2.337,0,1.238,3.257,p,'peak');
      b.box(x+s*1.166,.93,.068,.196,6.451,.217,terracotta);
    }
    b.face([-3.378,8.075,.222],[3.378,8.075,.222],[0,11.154,.222],null,lime);
    b.face([3.378,8.075,-5.857],[-3.378,8.075,-5.857],[0,11.154,-5.857],null,lime);
    b.arch(0,8.01,.36,0,1.1,.124,terracotta,13);
    b.arch(0,8.01,.422,0,.757,.067,honey,13);
    for(const s of sides){
      b.strip(0,11.15,s*3.456,8.081,.07,.372,.61,terracotta);
      b.strip(0,11.421,s*3.527,8.17,.113,.154,.659,roof);
      const z0=s>0?.762:-5.859,z1=s>0?-5.859:.762;
      b.face([0,11.458,z0],[s*3.527,8.213,z0],[s*3.527,8.213,z1],[0,11.458,z1],roof);
      b.box(s*3.287,.752,.104,.472,7.58,.663,terracotta);
      b.ornament(s*2.549,5.426,.016,.837,1.374,p);
    }
  });
  b.entrance(-26.561,.79,2.366,3.711,p);
  for(const s of sides){
    b.at(-.359,0,4.812+s*6.701,s===1?0:PI,()=>{
      for(const k of [-8.39,-5.661,-2.87,13.23,16.27,18.893]){
        const x=s*k;
        if(s<0&&k<10)continue;
        b.panel(x,11.531,.079,2.633,.239,.083,terracotta);
        b.window(x,2.692,.016,1.36,3.187,p,'corbel');
        b.window(x,7.267,.015,1.33,2.494,p,'curve');
        if(k<19&&k!==-2.87)b.ornament(x+s*1.378,3.5,.018,.846,1.404,p);
        for(const t of sides)b.panel(x+t*.597,10.531,.069,.28,.282,.112,terracotta);
        b.panel(x,1.871,.044,1.86,.175,.094,terracotta);
      }
    });
  }
  // Slightly projecting rounded sanctuary at the east end.
  b.drum(21.04,4.874,-.214,6.93,1.38,darker,10);
  b.drum(21.04,4.874,1.104,6.88,8.862,lime,10);
  b.facets(21.04,4.874,1.114,6.88,10,(w,i)=>{
    if(i===0||i>=5)return;
    b.window(0,2.1,0,1.647,3.762,p,'corbel');
    b.ornament(0,6.06,.051,1.166,1.492,p);
    for(const s of sides)b.panel(s*(w/2-.145),.056,0,.171,8.5,.133,terracotta);
  });
  b.band(21.04,4.874,9.928,6.953,terracotta,10);
  b.turn(21.04,10.326,4.874,roof,[[0,7.418],[1.944,0]],10);
  // Cross-axis chapel and five pinpoints of cobalt on the skyline.
  b.plinth(4.541,4.38,13.03,14.84,16.598,p);
  b.roof(4.541,16.598,4.38,14.16,1.331,15.88,roof);
  for(const s of sides)b.at(4.541,0,4.38+s*7.42,s===1?0:PI,()=>{
    b.cornice(13.089,15.92,.013,p);
    if(s===1)crossSouthPiers(b);
    for(let i=-1;i<=1;i++){
      const x=i*3.841;
      b.window(x,3.1,.071,1.51,3.783,p,'corbel');
      if(s===1)crossSouthWindow(b,x,p);
      else{
        b.window(x,9.042,.057,1.617,3.91,p,'angle');
        b.ornament(x,14.323,.024,1.531,1.191,p);
      }
      for(const dir of sides){
        const xx=x+dir*1.663;
        b.panel(xx,1.052,.053,.154,14.38,.118,terracotta);
        b.ornament(xx,6.801,.191,.834,1.427,p);
        if(s<0||Math.abs(xx)>4)b.ornament(xx,11.47,.182,.733,1.282,p);
      }
    }
  });
  b.drum(4.541,4.38,16.781,6.689,5.117,lime);
  b.facets(4.541,4.38,16.82,6.689,8,(w)=>{
    b.window(0,.622,0,1.642,2.819,p,'curve');
    for(const s of sides)b.ornament(s*w*.351,.779,.011,.885,2.084,p);
  });
  b.band(4.541,4.38,21.862,6.693,terracotta);
  b.ogee(4.541,22.241,4.38,6.755,5.222,teal,.391);
  b.drum(4.541,4.38,27.353,2.412,3.179,lime);
  b.facets(4.541,4.38,27.502,2.412,8,(w)=>{
    b.window(0,.238,0,.663,1.842,p,'curve');
    for(let k=0;k<3;k++)b.panel(-w*.424,.341+k*.676,.017,.308,.174,.102,terracotta);
  });
  b.band(4.541,4.38,30.452,2.438,terracotta);
  b.top(4.541,30.791,4.38,1.426,1.992,sapphire,2.816);
  crossDome(b,4.241,-8.683,10.774,4.15,4.602);
  crossDome(b,-7.898,-8.68,10.611,3.931,3.881);
  crossDome(b,-6.431,7.953,12.504,4.219,3.757);
  crossDome(b,20.782,4.687,11.829,3.134,3.584);
  // Banded bell tower; two open belfries beneath a faceted green spire.
  b.plinth(-16.152,4.678,11.489,13.724,14.263,p);
  b.roof(-16.152,14.264,4.678,12.371,1.652,14.673,roof);
  for(const s of sides)b.at(-16.152,0,4.678+s*6.874,s===1?0:PI,()=>{
    b.cornice(11.43,13.571,0,p);
    for(let i=-1;i<=1;i++){
      b.window(3.399*i,3.331,0,1.651,3.642,p,'curve');
      b.window(3.399*i,8.117,0,1.621,2.014,p,'angle');
      b.ornament(3.399*i,11.214,.04,1.018,1.727,p);
    }
  });
  b.at(-21.901,0,4.678,-PI/2,()=>{
    b.cornice(13.51,13.584,0,p);
    for(let i=-2;i<=2;i++){
      const x=2.423*i;
      if(i%2===0)b.window(x,9.74,.01,1.28,2.238,p,'curve');
      else b.ornament(x,10.435,.024,1.369,2.018,p);
    }
  });
  const x=-16.152,z=4.678;
  b.belfry(x,z,15.081,5.377,4.191,p,.369,false);
  b.belfry(x,z,19.629,5.267,5.179,p,.594,true);
  b.turn(x,25.137,z,roof,[[0,5.601],[.741,4.18]],8);
  b.turn(x,25.878,z,green,[[0,3.973],[.545,4.399],[1.364,4.45],[1.98,4.051],[2.636,2.771],[3.147,2.167],[3.291,2.523],[3.612,2.62],[3.872,2.039],[12.182,.669],[12.484,.989],[12.622,.981],[12.622,0]],8);
  for(let k=0;k<8;k++)b.at(x,25.878,z,TAU*(k+.5)/8,()=>{
    b.rod([0,3.693,2.113],[0,12.157,.692],.044,teal,4);
    if(k%2===0)b.rod([0,0,4.03],[0,13.711,.417],.016,zinc,3);
  });
  b.top(x,38.488,z,.781,1.451,sapphire,1.794);
  return b.finish('Крестовоздвиженская церковь');
}

// The cathedral's two contrasting belfries are the silhouette one sees
// from the river: an earlier white tent and a later gilded classical cupola.
function epiphanyTent(b,x,z,p) {
  const tile=p.roof, roof=b.winter?snow:tile;
  b.plinth(x,z,12.37,12.19,13.366,p);
  b.roof(x,13.336,z,13.38,1.743,13.257,roof);
  for(let i=0;i<4;i++)b.at(x,0,z,PI*i*.5,()=>{
    const f=i%2?6.195:6.11;
    b.panel(0,6.373,f,12.61,.376,.283,p.paint);
    b.panel(0,6.773,f,12.734,.175,.332,p.edge);
    b.panel(0,6.969,f,12.641,.141,.161,p.paint);
    if(i===2||i===0) {
      for(const s of sides){
        b.window(s*1.169,7.535,f,1.722,3.126,p,'angle');
        b.window(s*2.881,1.962,f,1.755,2.973,p,'peak');
      }
    }else{
      b.window(0,7.793,f,2.185,3.141,p);
      b.window(0,1.519,f,1.878,3.103,p,'angle');
      b.ornament(0,11.451,f,.863,.918,p);
    }
    for(const s of sides)b.panel(s*5.61,1.08,f,.17,11.471,.115,p.edge);
  });
  const r=6.125;
  b.drum(x,z,13.483,r,4.629,p.wall);
  b.arcBand(x,z,13.922,r,p,8,2,1.184);
  b.drum(x,z,16.325,r+.026,1.904,p.paint);
  b.facets(x,z,13.511,r,8,(w)=>{
    for(let i=-1;i<=1;i++) {
      b.panel(i*1.36,3.022,.035,.689,1.279,.055,p.edge);
      b.panel(i*1.36,3.146,.092,.493,1.042,.016,panes);
    }
    for(const s of sides)b.panel(s*(w/2-.157),.023,.008,.342,2.92,.166,p.paint);
  });
  b.belfry(x,z,18.108,r,4.635,{...p,paint:p.wall},.51);
  b.arcBand(x,z,23.034,r+.296,p,8,3,1.063);
  const height=12.427;
  b.turn(x,23.101,z,p.wall,[[0,r+.265],[height,.826],[height+.085,.826]],8);
  for(let i=0;i<8;i++){
    b.at(x,23.133,z,(i+.5)*PI/4,()=>{
      b.rod([0,.021,r+.328],[0,height,.853],.103,tile,6);
    });
    b.at(x,23.114,z,i*PI/4,()=>{
      const bottom=(r+.273)*Math.cos(PI/8);
      for(let j=0;j<3;j++){
        const y=1.583+2.937*j;
        const f=bottom-(bottom-.754)*y/height+.053;
        const w=1.34-j*.202,h=1.548-j*.21;
        b.box(0,y,f-.293,w,h,.962,p.paint);
        b.panel(0,y+.021,f+.196,w*.817,h*.876,.032,p.edge);
        b.panel(0,y+.056,f+.24,w*.62,h*.763,.027,panes);
        for(const s of sides){
          b.strip(0,y+h+w*.392,s*w*.62,y+h-.05,f-.639,.187,1.02,tile);
          b.strip(0,y+h+w*.251,s*w*.457,y+h+.036,f+.091,.108,.237,p.edge);
        }
      }
    });
  }
  b.drum(x,z,35.473,.927,.255,tile);
  b.top(x,35.723,z,1.006,1.488,gold,2.319);
}

function epiphanyBells(b,x,z,p){
  const pale={...p,paint:p.wall};
  b.plinth(x,z,10.43,10.61,11.331,pale);
  b.at(x,0,z,0,()=>{
    b.box(0,5.193,0,10.971,.208,11.163,p.paint);
    b.box(0,5.403,0,10.821,.207,11.022,p.edge);
    b.box(0,10.674,0,11.082,.141,11.273,p.paint);
    b.box(0,10.805,0,11.461,.169,11.534,p.edge);
    for(let i=0;i<4;i++)b.at(0,0,0,i*PI/2,()=>{
      const f=i%2===0?5.308:5.226;
      for(let k=-1;k<=1;k++){
        if(k!==0||i!==3)b.window(k*2.694,1.755,f,1.267,2.583,p,'curve');
        b.window(k*2.694,6.676,f,1.412,3.179,pale,'curve');
      }
      for(const s of sides)for(let k=0;k<8;k++)
        b.panel(s*4.568,5.716+k*.627,f,1.237,.485,.231,p.wall);
      b.cornice(10.536,10.734,f,p);
    });
  });
  b.entrance(x-5.221,z,2.169,3.106,pale);
  b.roof(x,11.324,z,11.631,1.97,11.752,b.winter?snow:p.roof);
  for(let level=0;level<2;level++){
    const y=11.598+level*5.023, r=5.249-level*.232;
    b.belfry(x,z,y,r,4.628,pale,.566,level===0);
    b.facets(x,z,y,r,8,(w)=>{
      for(const s of sides){
        const xx=(w/2-.361)*s;
        b.turn(xx,.227,.072,p.wall,[[0,.312],[.216,.312],[.316,.214],[3.77,.182],
          [3.919,.251],[4.052,.273],[4.126,.335],[4.268,.335]],8,true);
        b.panel(xx-s*.292,.614,.063,.17,3.453,.124,p.edge);
      }
    });
  }
  const cap=21.588;
  b.turn(x,cap,z,p.paint,[[0,5.262],[.171,5.316],[.289,5.59],[.443,5.59],[.513,5.092]],16);
  const profile=[[0,5.057],[1.316,4.877],[2.442,4.33],[3.537,3.463],[4.357,2.206],[4.71,1.061],[4.726,0]];
  b.turn(x,cap+.481,z,gold,profile,24,true);
  for(let i=0;i<12;i++)b.at(x,cap+.5,z,TAU*i/12,()=>{
    for(let k=1;k<profile.length-1;k++){
      const [a,r]=profile[k-1], [c,q]=profile[k];
      b.rod([0,a,r],[0,c,q],.043,honey,5);
    }
  });
  b.top(x,26.739,z,.883,1.443,gold,1.963);
}

// The 2026 waterfront view shows repair scaffolding and a partial blue
// cover. The precise bay count and extent of the cloth are approximate.
// The through-walk, vaulted openings and silhouette of the spire stay open.
function epiphanyRepairs(b,x,z){
  const zinc=sheet(0x69716e),dark=sheet(0x525555),deck=sheet(0x9b8060);
  const tie=sheet(0x85553a),blue=[sheet(0x42688e),sheet(0x345d84),sheet(0x53789d)];
  const n=7,step=1.926,rows=11,level=1.91,front=z-7.914,back=z-6.841;
  const X=j=>x+(j-n*.5)*step,Y=j=>.17+j*level;
  // Short plain feet intersect the standard low-level contact slice.
  // High braces stay outside the ground-contact mesh.
  for(let i=0;i<=n;i++){
    const u=X(i);
    for(const d of [front,back]){
      b.box(u,.015,d,.314,.11,.342,deck);
      b.box(u,.125,d,.126,.793,.129,dark);
      b.rod([u,.89,d],[u,Y(rows)+.31,d],.05,zinc,4);
    }
    for(let j=1;j<=rows;j++){
      const y=Y(j);
      b.rod([u,y,front-.093],[u,y,back+.063],.041,dark,3);
      if((j+2*i)%3===1)b.box(u,y-.06,front,.151,.126,.151,tie);
      if(i<n&&(i+j)%3===0){
        const dz=front-.046;
        b.rod([u,y-level+.06,dz],[X(i+1),y-.06,dz],.039,zinc,3);
        b.rod([u,y-.06,dz-.062],[X(i+1),y-level+.06,dz-.062],.029,dark,3)
      }
    }
  }
  for(let j=1;j<=rows;j++){
    const y=Y(j);
    b.box(x,y-.054,(front+back)*.5,n*step+.264,.083,1.023,b.winter?snow:deck);
    b.rod([X(0),y+.54,front],[X(n),y+.54,front],.035,zinc,3);
    b.rod([X(0),y+.957,front],[X(n),y+.957,front],.037,dark,3);
    if(j%2===0)b.box(x,y+.031,front+.04,n*step+.063,.146,.043,deck)
  }
  // Folded sheets with an irregular bottom edge. No sign art, roof decal
  // or photo data. The remainder is deliberately open through the truss.
  for(const [a,end,low,high] of [[0,2,1.34,6.12],[2,3,2.18,6.12],[6,7,5.72,7.63]]){
    const count=(end-a)*9;
    const point=(k,up)=>{
      const u=X(a)+(end-a)*step*k/count;
      const y=up?Y(high):Y(low)+.133*Math.cos(k*1.17);
      return [u,y,front-.168-.078*Math.sin(k*1.62)-(up?0:.056)]
    };
    for(let i=0;i<count;i++)b.face(point(i,0),point(i,1),point(i+1,1),point(i+1,0),blue[(i+2)%3],.93);
    b.rod(point(0,1),point(count,1),.033,zinc,3);
    for(let j=0;j<=count;j+=3)b.rod(point(j,1),[point(j,1)[0],Y(high)+.19,front],.019,dark,3)
  }
}

export function makeEpiphany(winter) {
  const p=EPIPHANY, b=new Church(winter), roof=winter?snow:p.roof;
  // Lower, staggered galleries and small south chapels.
  const part=(x,z,w,d,h,cols,count,style='angle')=>{
    b.plinth(x,z,w,d,h,p);
    b.roof(x,h,z,w+.961,1.611,d+1.013,roof,Math.max(0,w-d));
    for(let i=0;i<4;i++)b.at(x,0,z,i*PI/2,()=>{
      const width=i%2?d:w,f=(i%2?w:d)*.5+.009;
      const n=i%2?count:cols;
      for(let j=0;j<n;j++){
        const cx=(j+.5-n*.5)*(width-.871)/n;
        b.window(cx,h>9?2.667:1.885,f,1.538,h>9?3.996:2.465,p,style);
      }
      b.panel(0,h-1.715,f,width,.223,.201,p.edge);
      b.panel(0,h-1.486,f,width,.098,.233,p.paint);
      if(h>9)for(let j=0;j<n*2;j++){
        const xx=(j+.5-n)*(width-.426)/(2*n);
        b.arch(xx,h-1.372,f+.202,.536,.711,.142,p.paint,8,.846);
      }
    });
  };
  part(-1.988,3.831,29.571,11.952,7.558,7,3);
  part(10.224,3.577,27.839,12.743,11.732,7,3,'curve');
  part(13.357,12.667,23.481,10.951,8.483,6,3);
  part(18.214,18.975,7.34,7.394,6.887,2,2);
  part(17.319,-3.698,15.683,14.478,8.553,4,3);
  part(-15.403,-2.636,7.722,7.517,5.193,0,0);
  // Side domes remain visible from the street behind the cathedral.
  for(const [x,z,r,y] of [[17.834,13.305,2.012,9.757],[6.281,13.146,1.441,9.439],[18.828,-3.71,2.415,9.684]]){
    b.drum(x,z,y-.731,r,2.687,p.wall);
    b.facets(x,z,y,r,8,(w,i)=>{
      if(i%2===0)b.window(0,.327,0,w*.5,1.115,p,'curve',panes,false);
      else b.panel(0,.135,.031,w*.313,1.503,.076,p.paint);
    });
    b.turn(x,y+1.81,z,p.roof,[[0,r*1.158],[.847,r*.69],[1.114,r*.476]],8);
    b.top(x,y+2.852,z,.779,.948,gold,1.397);
  }
  const x=7.658,z=-3.522;
  b.plinth(x,z,16.886,15.861,12.132,p);
  b.roof(x,12.125,z,17.716,1.789,16.764,roof);
  b.at(x,0,z-7.94,PI,()=>{
    for(let i=-2;i<=2;i++)b.window(i*3.247,3.17,.012,1.657,4.574,p,'curve');
    b.cornice(16.815,11.458,0,p);
  });
  const r=8.117;
  b.drum(x,z,12.11,r,8.56,p.wall);
  b.facets(x,z,12.197,r,8,(w,i)=>{
    b.window(0,.891,0,1.46,2.824,p,'curve');
    b.ornament(0,4,.037,.66,.903,p);
    b.panel(0,5.375,.022,w,.181,.126,p.edge);
    b.panel(0,5.551,.027,w,.144,.146,p.paint);
    if(i%2===0)for(const s of sides)b.panel(s*(w/2-.143),.313,.019,.182,5.117,.12,p.wall);
  });
  b.arcBand(x,z,17.94,r,p,8,2,1.27);
  b.band(x,z,20.278,r+.061,p.paint);
  b.turn(x,20.649,z,roof,[[0,8.723],[2.397,2.06],[2.511,0]],8);
  b.drum(x,z,22.857,1.878,4.044,p.wall);
  b.facets(x,z,22.932,1.878,8,(w)=>{
    b.window(0,.883,0,.688,2.066,p,'curve',panes,false);
    for(const s of sides)b.panel(s*.565,.196,.03,.152,3.217,.129,p.paint);
  });
  b.band(x,z,26.411,1.88,p.paint);
  b.onion(x,26.796,z,2.034,gold,3.275);
  epiphanyTent(b,-7.006,-5.098,p);
  epiphanyBells(b,-22.11,1.262,p);
  epiphanyRepairs(b,-7.006,-5.098);
  return b.finish('Собор Богоявления');
}

// Faded, hand-drawn colour masses for the eastern triptych. These stand in
// for the surviving paintings at road distance, not a copy of the frescoes.
function triptych(b){
  const oxides=[0x86594a,0x69746c,0x65514a,0xa28462,0x495963];
  for(let k=-1;k<=1;k++){
    const x=3.339*k;
    b.panel(x,13.153,.024,3.349,7.608,.031,0x998266);
    b.panel(x,13.273,.064,3.118,7.323,0,0x847b71);
    b.panel(x,13.716,.068,3.074,2.211,0,0x776a58);
    b.arch(x,18.922,.078,0,1.416,0,0xaa9172,18);
    for(let i=0;i<5;i++){
      const xx=x+(i-2)*.547;
      const yy=14.268+Math.cos(i*2.83+k)*.37;
      const h=i===2?3.763:2.646,c=oxides[(i+2+2*k)%5];
      b.face([xx-.33,yy,.092],[xx+.287,yy,.092],[xx+.133,yy+h,.092],[xx-.133,yy+h,.092],c);
      b.arch(xx,yy+h,.097,0,.343,0,0xba9560,7);
      b.panel(xx,yy+h-.228,.101,.293,.386,0,0x574439);
      b.strip(xx-.04,yy+h*.53,xx+.206,yy+h*.835,.114,.116,0,0xa48e73);
    }
    for(let n=0;n<9;n++){
      const h=13.85+n*.74;
      b.panel(x+.378*Math.cos(n*5.2+k),h,.126,1.843,.037,0,0x958870);
    }
  }
}

export function makeSavior(winter){
  const b=new Church(winter),p=SAVIOR,roof=winter?snow:p.roof;
  const e=8.861,w=-14.794;
  // Lower refectory joining the much taller square nave and bell tower.
  b.plinth(-3.108,0,12.433,10.761,11.636,p);
  b.roof(-3.108,11.628,0,13.375,1.872,11.723,roof,2.266);
  b.plinth(w,0,11.528,11.328,16.775,p);
  b.roof(w,16.766,0,12.457,1.917,12.261,roof);
  b.plinth(e,0,12.461,11.206,22.608,p);
  b.roof(e,22.569,0,13.606,2.166,12.359,roof);
  b.box(-2.797,4.994,0,35.725,.164,11.539,p.paint);
  b.box(-2.797,5.153,0,35.676,.13,11.597,p.edge);
  for(const s of sides){
    const yaw=s<0?PI:0;
    b.at(-3.108,0,s*5.39,yaw,()=>{
      b.cornice(12.311,10.943,.014,p);
      for(let j=-1;j<=1;j++){
        b.window(j*3.611,1.764,.023,1.262,1.887,p,'peak');
        b.window(j*3.611,6.412,.027,1.649,2.713,p,'corbel');
      }
    });
    b.at(e,0,s*5.611,yaw,()=>{
      b.cornice(12.374,21.874,0,p);
      for(let j=-2;j<=2;j++){
        if(j)b.window(j*2.241,1.778,0,.991,1.672,p,'peak');
        else{
          b.panel(0,.248,.02,2.935,3.656,.131,p.paint);
          b.panel(0,.258,.161,1.932,3.287,.033,black);
          for(const d of sides){
            b.panel(.461*d,.274,.197,.884,3.241,.032,0x412f28);
            b.strip(0,4.597,d*1.451,3.777,.068,.216,.239,p.edge);
          }
          b.panel(0,.113,.067,3.212,.163,.783,p.edge);
        }
      }
      for(const d of sides){
        b.window(d*1.316,7.866,.008,1.576,2.987,p,'corbel');
        const x=d*5.577;
        b.panel(x,5.081,.013,.26,16.636,.147,p.paint);
        b.panel(x,5.143,.053,.488,.531,.207,p.edge);
        b.panel(x,19.293,.094,.463,2.416,.177,p.paint);
      }
      b.window(0,13.487,.013,1.892,3.455,p,'peak');
      for(let j=-2;j<=2;j++){
        const x=j*2.136;
        b.panel(x,19.449,.015,2.023,1.961,.183,p.paint);
        b.panel(x,19.751,.21,1.747,1.563,.013,p.wall);
      }
    });
    b.at(w,0,s*5.664,yaw,()=>{
      b.cornice(11.489,16.039,.014,p);
      for(let j=-1;j<=1;j++){
        b.window(j*3.213,1.566,.035,1.378,2.162,p,'curve');
        b.window(j*3.213,6.762,.019,1.463,3.147,p,'curve');
        b.panel(j*3.213,12.213,.019,1.756,2.667,.236,p.paint);
        b.panel(j*3.213,12.496,.273,1.384,2.207,.012,p.edge);
      }
      b.panel(0,11.219,.013,11.457,.197,.32,p.paint);
    });
  }
  b.at(15.109,0,0,PI/2,()=>{
    b.cornice(11.248,21.842,.021,p);
    triptych(b);
  });
  // Rounded altar below the wall paintings.
  b.drum(16.348,0,-.224,5.638,1.122,0xbfb8aa,10);
  b.drum(16.348,0,.882,5.622,10.528,p.wall,10);
  b.drum(16.348,0,5.007,5.737,.199,p.paint,10);
  b.facets(16.348,0,0,5.622,10,(a,i)=>{
    if(i>5)return;
    b.window(0,6.477,.024,1.496,2.645,p,'peak');
    if(i!==0&&i!==5)b.window(0,1.738,.019,1.047,1.474,p,'curve');
    for(const s of sides)b.panel(s*(a/2-.109),.911,.011,.233,10.226,.115,p.paint);
  });
  b.band(16.348,0,11.113,5.737,p.paint,10);
  b.turn(16.348,11.492,0,roof,[[0,6.117],[1.776,1.031],[1.781,0]],10);
  b.top(16.348,13.228,0,.483,.712,p.roof,1.054);
  b.top(e,23.926,0,2.096,2.116,p.roof,2.826);
  b.entrance(w-5.77,0,2.383,3.641,p);
  b.at(w-5.779,0,0,-PI/2,()=>{
    b.cornice(11.283,16.024,.012,p);
    for(let j=-1;j<=1;j++){
      b.window(j*3.577,6.297,.036,1.714,3.044,p,'corbel');
      b.window(j*3.577,12.697,.036,1.182,1.945,p,'curve');
    }
    for(const s of sides)b.window(s*3.922,1.772,.029,1.225,1.766,p,'curve');
  });
  const r=5.721;
  b.drum(w,0,16.952,r,10.775,p.wall);
  for(const y of [17.715,21.951,27.086])b.band(w,0,y,r+.025,p.paint);
  b.facets(w,0,17.963,r,8,(a,i)=>{
    if(i%2===0)b.window(0,.751,.036,1.132,2.346,p,'curve');
    else{
      b.panel(0,.474,.015,1.847,2.803,.139,p.paint);
      b.panel(0,.622,.155,1.568,2.525,.007,p.wall);
    }
    b.window(0,4.857,.031,1.497,2.955,p,'peak');
    for(const s of sides)for(let k=0;k<11;k++)
      b.panel(s*(a/2-.248),.22+k*.813,.026,.566,.574,.201,p.paint);
  });
  b.belfry(w,0,27.596,r,5.384,p,.611);
  b.turn(w,33.339,0,roof,[[0,6.037],[.317,5.401],[1.438,4.614],[2.337,2.814],[2.614,.911]],16);
  // Shallow white attic dormers on the roof, with small glazed vents.
  for(let i=0;i<4;i++)b.at(w,33.292,0,PI/2*i,()=>{
    b.box(0,0,4.211,2.428,1.831,2.309,p.wall);
    b.arch(0,1.81,5.377,0,1.216,2.327,p.wall,12,.763);
    b.arch(0,1.81,5.452,1.216,1.37,2.456,p.roof,12,.763);
    b.at(0,0,3.012,PI,()=>b.arch(0,1.81,0,0,1.37,0,p.wall,12,.763));
    b.window(0,.447,5.371,.779,1.35,p,'curve',panes,false);
  });
  b.turn(w,35.916,0,p.roof,[[0,1.364],[.711,1.027],[.943,1.248],[1.266,.973],[11.437,.09],[11.437,0]],12);
  for(let i=0;i<4;i++)b.at(w,33.364,0,i*PI/2+.63,()=>{
    b.rod([0,0,5.737],[0,13.209,.011],.017,zinc,4);
  });
  b.orthodox(w,47.129,0,2.87);
  return b.finish('Спасская церковь');
}

