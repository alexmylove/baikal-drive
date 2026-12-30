import {Builder, PI, TAU, sides, sheet, metal, glass, snow} from './landmarks-masonry.js';

const iron=sheet(0x343737), lead=sheet(0x555c60), mortar=0x938a84, cream=0xf6f2e7;
const granite=0xbdb6b0, ashlar=0xcfc8c1, rose=0xd6b9a4, brick=0xa0382e;
const panes=[0x4c606c,0x596f81,0x283644,0x6a859b,0x374756,0x688191,0x455662].map(glass);
const amber=0xbf6d36;

class Civic extends Builder {
  glazing(x,y,z,w,h,frame,dark=false,split=false){
    const c=panes[Math.abs(Math.round(x*13+y*33+z*28))%7];
    this.panel(x,y,z,w+.137,h+.159,.061,frame);
    this.panel(x,y+.068,z+.116,w,h,0,dark?panes[2]:c);
    this.panel(x,y+.046+h*.803,z+.156,w,.062,0,frame);
    if(split)this.panel(x,y+.052,z+.157,.052,h,0,frame);
    this.panel(x,y-.039,z+.021,w+.187,.093,.132,this.winter?snow:ashlar);
  }
  // The rods use real depth at handrail height and fewer faces below it.
  railing(x,y,z,w,h,m=iron,pitch=.185,ornate=false){
    const n=Math.ceil(w/pitch);
    this.box(x,y+h-.058,z,w+.045,.081,.069,m);
    this.box(x,y+.083,z,w+.047,.054,.037,m);
    for(let i=0;i<=n;i++){
      const xx=x+w*(i/n-.5);
      if(i%5===0||i===n)this.box(xx,y,z,.049,h,.049,m);
      else this.panel(xx,y+.083,z+.006,.026,h-.102,0,m);
    }
    if(!ornate)return;
    for(let i=0;i<n;i+=3){
      const a=x+w*(i/n-.5),d=w/n*1.5;
      if(d*2+a>x+w*.51)continue;
      for(const s of sides){
        this.strip(a+d,.13+y,a+d*(1+s),y+h*.52,z+.031,.027,0,m);
        this.strip(a+d,.88*h+y,a+d*(1+s),y+h*.52,z+.032,.027,0,m);
      }
    }
  }
  blocks(width,y,floor,rows,z,widthBlock=1.32,h=.48){
    // Weathered granite joints, staggered across adjacent courses.
    const n=Math.ceil(width/widthBlock);
    for(let k=0;k<rows;k++) {
      const t=y+floor+k*h;
      this.panel(0,t,z,width,.016,0,mortar);
      for(let j=1;j<n;j++)
        this.panel(width*((j-(k%2)*.5)/n-.5),t,z,.015,h,0,mortar);
    }
  }
}

function governmentFlag(b,x,y,z,regional){
  b.rod([x,y,z],[x,y+8.744,z],.05,lead,8);
  const stripes=regional?[0x345dad,0xeaece5,0xeaece5,0xeaece5,0x345dad]:[0xe9e9e9,0x244681,0xb13127];
  const sample=(a,t)=>[x+a*2.479,y+8.602-1.602*t-.174*a+.073*Math.sin(a*7+t),z+.29*Math.sin(a*6.9+t*.46)*a];
  for(let k=0;k<stripes.length;k++)for(let j=0;j<12;j++){
    const u=j/12,v=(j+1)/12,r=k/stripes.length,t=(k+1)/stripes.length;
    const c=regional&&j>4&&j<7&&k===2?0x403326:stripes[k];
    const a=sample(u,t),m=sample(v,t),p=sample(v,r),d=sample(u,r);
    b.face(a,m,p,d,c);b.face(d,p,m,a,c);
  }
}

// Silhouette of the metal relief over the centre of the cornice.
function eagle(b,x,y,z){
  const silver=metal(0x87827e);
  b.panel(x,y,z,.992,1.359,.169,silver);
  b.arch(x,y+1.196,z+.184,0,.496,.143,silver,10);
  b.panel(x,y+.328,z+.219,.419,.733,.072,metal(0x6e6761));
  for(const s of sides){
    b.strip(x+s*.146,y+.966,x+s*.391,y+1.956,z+.05,.192,.075,silver);
    b.strip(x+s*.314,y+1.953,x+s*.691,y+1.849,z+.049,.157,.076,silver);
    for(let j=0;j<5;j++){
      const k=j*.193;
      b.strip(x+s*.369,y+.166+k,x+s*(.791+k),y+.377+1.794*k,z+.017,.196,.134,silver);
      b.strip(x+s*(.77+k),y+.393+1.794*k,x+s*(.965+k),y+.073+1.727*k,z+.021,.152,.113,silver);
    }
    b.strip(x,y+.247,x+.692*s,y-.316,z+.029,.168,.126,silver);
    b.strip(x+s*.351,y,x+1.129*s,y-.198,z+.044,.112,.111,silver);
  }
  b.arch(x,y+2.202,z+.173,0,.271,.151,silver,12);
}

function portico(b,z){
  b.panel(0,.468,z,4.421,4.609,.38,ashlar);
  b.panel(0,.471,z+.397,3.713,4.081,.066,0x685549);
  b.panel(0,4.811,z+.312,4.856,.323,.334,lead);
  b.panel(0,4.952,z+.157,4.931,.188,.603,b.winter?snow:ashlar);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.833;
    b.panel(x,.533,z+.481,.816,3.672,.074,0x895032);
    for(let j=0;j<4;j++){
      b.panel(x,.771+j*.837,z+.567,.606,.625,.041,0xaa724a);
      b.panel(x,.848+j*.837,z+.612,.472,.479,.033,j?panes[2]:0x6f3f2a);
    }
  }
  for(const s of sides){
    b.panel(s*3.088,1.725,z+.05,.747,1.241,.106,iron);
    b.panel(s*3.088,1.796,z+.169,.633,1.103,.018,metal(0xa58a4d));
    for(let i=0;i<5;i++)
      b.panel(s*3.088,1.881+i*.194,z+.198,.471,.036,0,iron);
  }
  for(let j=0;j<4;j++)b.box(0,.145*j,z+.847-j*.127,6.972-.247*j,.153,2.127-.274*j,mortar);
}

export function makeGovernment(winter){
  const b=new Civic(winter);
  const roof=winter?snow:lead;
  const block=(x,z,w,d,h,levels,nx,nz,front=true)=>{
    b.box(x,-.34,z,w+.171,1.292,d+.171,0x837b79);
    b.box(x,.934,z,w,h-.935,d,granite);
    b.box(x,1.059,z,w+.211,.212,d+.211,ashlar);
    b.box(x,h-.989,z,w+.251,.334,d+.251,mortar);
    b.box(x,h-.725,z,w+.619,.208,d+.619,ashlar);
    b.box(x,h-.502,z,w+.95,.498,d+.95,ashlar);
    b.box(x,h,z,w+1,.136,d+1,roof);
    for(let i=0;i<4;i++){
      if(!front&&!i)continue;
      const n=i%2?nz:nx;
      const width=i%2?d:w,f=(i%2?w:d)*.5+.006;
      b.at(x,0,z,PI*i/2,()=>{
        if(!n)return;
        for(let j=0;j<n;j++)for(let l=0;l<levels;l++){
          if(d>36&&((i===1&&j>n*.161&&j<n*.485)||(i===3&&j>n*.466&&j<n*.805)))continue;
          const cx=(j+.5-n/2)*(width-1.661)/n;
          b.glazing(cx,1.83+l*3.798,f,1.36,1.994,0x6b6661);
        }
        // Only the courses facing Kirov Square need individual joints.
        if(i===0)b.blocks(width,1.322,0,Math.floor((h-2.31)/.546),f+.017,1.721,.546);
        b.railing(0,h+.164,f-.316,width-.656,.792,lead,.247);
      });
    }
  };
  // Three rear ranges and a central entrance, flanked by longer narrow wings.
  block(-.647,-7.583,21.03,26.421,16.642,4,5,7,false);
  block(.21,-24.998,46.214,11.967,16.591,4,11,3);
  block(-44.328,-1.312,15.063,54.713,17.607,4,3,14);
  block(45.702,-.18,12.531,51.722,17.607,4,3,14);
  block(-52.37,8.75,3.151,16.413,16.355,4,0,4);
  block(52.745,8.769,2.547,13.422,16.325,4,0,3);
  const x=1.302,z=8.704,d=16.202,w=79.431,f=z+d/2+.011;
  block(x,z,w,d,21.807,4,23,4,false);
  b.box(x,16.221,z,w+.642,.371,d+.776,mortar);
  b.box(x,16.581,z,w+1.473,.429,d+1.463,ashlar);
  b.box(x,16.983,z,w+1.564,.111,d+1.578,roof);
  b.box(x,19.914,z,w+.509,.185,d+.444,ashlar);
  b.box(x,20.233,z,w+.633,.163,d+.54,ashlar);
  b.at(x,0,f,0,()=>{
    b.blocks(w,1.267,0,29,.008,1.83,.516);
    b.blocks(w,17.136,0,8,.009,1.838,.434);
    const pitch=3.301;
    for(let j=-11;j<=11;j++){
      if(j===0)continue;
      const cx=j*pitch+Math.sign(j)*1.056;
      for(let l=0;l<4;l++)
        b.glazing(cx,1.699+l*3.796,.018,1.356,1.973,0x625e5e);
      b.glazing(cx,17.358,.02,1.301,1.544,0x655d59);
      for(const s of sides){
        const xx=cx+s*.964;
        b.panel(xx,17.237,.016,.41,1.919,.244,ashlar);
        b.panel(xx,19.053,.091,.54,.164,.24,mortar);
      }
      if(j%2!==0){
        const xx=cx+Math.sign(j)*pitch*.5;
        if(Math.abs(xx)>38)continue;
        b.panel(xx,1.306,.033,1.265,14.546,.497,ashlar);
        b.panel(xx,1.055,.133,1.581,.951,.527,granite);
        b.panel(xx,15.745,.106,1.454,.251,.512,ashlar);
        b.panel(xx,15.968,.08,1.639,.292,.654,ashlar);
        for(let k=0;k<7;k++)b.panel(xx,2.987+k*1.815,.538,1.246,.024,0,mortar);
      }
    }
    for(const s of sides){
      b.panel(s*2.993,1.135,.011,1.366,15.145,.446,ashlar);
      b.panel(s*2.971,15.761,.117,1.697,.367,.512,ashlar);
    }
    for(let j=-2;j<=2;j++){
      b.panel(j*.823,5.363,.022,.392,10.866,.197,ashlar);
      if(j===2)continue;
      for(let l=1;l<4;l++)b.glazing((j+.5)*.823,1.693+l*3.791,.028,.534,2.079,lead,true);
    }
    portico(b,.56);
    eagle(b,0,18.232,.177);
    b.railing(0,21.921,-.201,w,.754,lead,.316);
  });
  for(const s of sides)governmentFlag(b,x+s*1.837,21.891,f-1.274,s>0);
  return b.finish('Правительство Иркутской области');
}

function balcony(b,x,y,z,w,depth=.564) {
  b.box(x,y,z+depth*.5,w+.132,.146,depth+.135,b.winter?snow:cream);
  b.railing(x,y+.135,z+depth,w,.968,iron,.188,true);
  for(const s of sides)b.at(x+s*w/2,y+.136,z+depth*.49,s*PI/2,()=>{
    b.railing(0,0,0,depth,.968,iron,.23);
  });
}

function lifebuoy(b,x,y,z){
  const red=0xb73d24;
  for(let i=0;i<20;i++){
    const a=TAU*i/20,c=a+TAU/20,r=.309;
    b.rod([x+Math.cos(a)*r,y+Math.sin(a)*r,z],
      [x+Math.cos(c)*r,y+Math.sin(c)*r,z],.086,i%5===0?cream:red,6);
  }
}

function mayakTower(b,x,z){
  const n=14,r=5.421,wall=r*Math.cos(PI/n);
  const ledges=b.winter?snow:cream;
  b.turn(x,-.354,z,brick,[[0,0],[0,r],[7.087,r]],n);
  b.turn(x,6.712,z,rose,[[0,r],[11.855,r],[11.864,0]],n);
  b.turn(x,.023,z,mortar,[[0,r+.18],[.406,r+.18]],n);
  for(const y of [3.069,6.481,18.271,18.791]){
    b.turn(x,y,z,cream,[[0,r-.036],[.082,r+.18],[.199,r+.266],[.394,r+.266],[.439,r-.031]],n);
  }
  b.turn(x,3.012,z,ledges,[[0,r],[.119,r+.997],[.302,r+.997],[.306,r]],n);
  for(let i=0;i<n;i++){
    const angle=TAU*i/n;
    if(i>n*.258&&i<n*.735)continue;
    b.at(x,0,z,angle,()=>{
      const half=r*Math.sin(PI/n);
      b.glazing(0,.485,wall+.017,1.447,2.426,cream,false,true);
      b.panel(-half+.057,.366,wall,.299,2.734,.217,cream);
      b.glazing(0,3.464,wall+.016,1.401,1.864,cream,false,true);
      b.arch(0,5.384,wall+.102,0,.853,.103,cream,12);
      b.arch(0,5.384,wall+.155,0,.687,.047,panes[5],12);
      b.panel(-half+.014,5.738,wall,.427,.55,.212,cream);
      b.railing(0,3.312,(r+.813)*Math.cos(PI/n),2*(r+.852)*Math.sin(PI/n),.988,iron,.191,true);
      for(let j=0;j<4;j++){
        const y=6.911+j*2.844;
        b.glazing(0,y+.199,wall+.016,1.473,2.166,cream,false,true);
        if(j>0)balcony(b,0,y,wall,1.821,.397);
      }
    });
  }
  b.turn(x,18.58,z,cream,[[0,r+.111],[.865,r+.111],[.866,r-.226],[0,r-.226]],n);
  b.turn(x,19.369,z,ledges,[[0,r+.186],[.142,r+.183],[.162,r-.275]],n);
  b.turn(x,18.656,z,amber,[[0,3.892],[5.995,3.892],[5.995,0]],n);
  for(let i=0;i<n;i++){
    const angle=TAU*i/n;
    b.at(x,0,z,angle,()=>{
      const f=3.892*Math.cos(PI/n);
      b.glazing(0,19.118,f+.012,1.034,1.865,cream);
      b.glazing(0,21.926,f+.012,1.058,1.944,cream);
      b.panel(0,23.933,f+.028,1.249,.121,.133,cream);
      b.turn(0,18.855,4.963,cream,[[0,.157],[2.467,.157],[2.562,.267],[2.648,.267]],8,true);
      b.box(0,24.352,4.048,.181,.169,.959,cream);
      b.rod([0,24.028,3.719],[0,24.616,4.398],.087,cream,5);
      if(i<=4||i>=10){
        const outer=5.408;
        b.railing(0,21.826,outer,2.482,.939,iron,.263,true);
        b.panel(0,21.742,outer+.067,1.423,.251,.182,b.winter?snow:cream);
        if(!b.winter)for(let k=-2;k<=2;k++){
          b.turn(k*.231,21.957,outer+.113,0x466438,[[0,.066],[.176,.126],[.237,.051]],5);
          b.turn(k*.231,22.083,outer+.141,k%2?0xa63750:0xe3899c,[[0,.091],[.088,.083],[.129,.003]],5);
        }
      }
    });
  }
  b.turn(x,21.328,z,cream,[[0,3.633],[.021,5.669],[.251,5.692],[.316,5.844],[.482,5.844],[.498,3.811]],n);
  b.turn(x,24.514,z,ledges,[[0,3.712],[.023,4.581],[.211,4.591],[.239,0]],n);
  b.turn(x,24.704,z,cream,[[0,1.332],[.231,1.487],[.344,1.472],[.398,1.27],
    [1.317,1.371],[1.454,1.564],[1.699,1.532],[1.699,0]],18,true);
  b.turn(x,26.391,z,ledges,[[0,1.443],[.022,1.36],[.043,0]],18,true);
}

function mayakStairs(b){
  const count=21,dx=.307,dy=3.301/count;
  for(let i=0;i<count;i++){
    const x=2.913+i*dx;
    b.box(x,i*dy,11.801,dx+.011,dy+.036,2.067,b.winter?snow:cream);
    if(i%2===0)for(const s of sides)b.box(x,i*dy+.113,11.792+s*.944,.047,1.027,.049,iron);
  }
  for(const s of sides){
    const z=11.792+s*.944;
    b.strip(2.818,.021,9.512,3.363,z-.091,.376,.174,cream);
    for(const y of [.377,1.161])b.rod([2.829,y,z],[9.414,3.323+y,z],.039,iron,6);
  }
  b.box(10.591,3.131,11.781,2.995,.181,2.183,cream);
  b.railing(10.599,3.316,12.747,2.944,1.018,iron,.185,true);
  b.at(12.034,3.316,11.792,PI/2,()=>b.railing(0,0,0,1.98,1.008,iron,.19));
  for(const x of [9.708,11.641])b.box(x,0,12.55,.187,3.231,.194,cream);
}

// Right return behind the gold lift. Three enclosed levels, then an open
// gallery under a light canopy. Depth and spacing follow the model's grid.
function mayakBay(b,depth){
  b.at(-2.04,6.707,depth,0,()=>{
    const w=6.28,front=.926,floor=2.844,top=3*floor,canopy=top+2.782;
    const tint=glass(0x858979),cap=b.winter?snow:cream;
    b.box(0,0,front/2,w,.206,front,cream);
    b.box(0,.206,front/2,w-.532,top-.206,front,tint);
    for(const s of sides){
      b.box(s*(w/2-.133),.164,front/2,.266,top+2.79,front,cream);
      b.panel(s*(w/2-.187),top+.132,front,.074,2.65,.047,iron);
    }
    for(let i=0;i<3;i++){
      const y=i*floor;
      b.panel(0,y+.213,front,w-.48,.076,.029,cream);
      b.panel(0,y+1.159,front,w-.48,.062,.025,cream);
      for(let j=-2;j<=2;j++){
        const x=j*(w-.50)/6;
        b.panel(x,y+.21,front,.061,floor-.235,.038,cream);
        if(j%2===0)b.panel(x,y+1.192,front+.041,.132,1.51,.031,cream);
      }
      b.box(0,y+floor-.084,front/2,w+.071,.178,front+.113,cap);
    }
    b.railing(0,top+.094,front-.093,w-.54,.968,iron,.213,true);
    b.box(0,canopy,front*.51,w-.52,.044,front,tint);
    for(const x of [-2.84,0,2.84])b.box(x,canopy-.054,front*.5,.051,.056,front,iron);
    b.panel(0,canopy-.066,front,w-.50,.077,.054,iron);
  });
}

export function makeMayak(winter) {
  const b=new Civic(winter),roof=winter?snow:lead;
  const x=-1.071,z=-1.388,w=24.699,d=23.965,f=z+d/2;
  b.box(x,-.341,z,w+.281,.734,d+.313,mortar);
  b.box(x,.359,z,w,6.366,d,brick);
  b.box(x,6.695,z,w,11.845,d,rose);
  for(const y of [3.111,6.467,18.135,18.537]){
    b.box(x,y,z,w+.426,.366,d+.421,cream);
  }
  b.box(x,18.891,z,w+.895,.104,d+.816,roof);
  // The gold-tinted stairwell and lift tower frame the hotel's lake facade.
  const shaft=glass(0x9d9268);
  b.box(13.357,-.366,8.122,4.209,21.192,5.131,shaft);
  for(let i=0;i<4;i++)b.at(13.357,0,8.122,i*PI/2,()=>{
    const depth=i%2?2.104:2.569,width=i%2?5.133:4.222;
    // Three glazed lights facing the lake and six on the exposed return.
    if(i<2){
      const count=i===0?3:6;
      for(let j=0;j<=count;j++){
        const edge=j===0||j===count;
        b.panel((width-.113)*(j/count-.5),.023,depth,edge ? .113 : .051,20.78,.114,cream);
      }
    }else{
      for(let j=-1;j<=1;j++)b.panel(j*(width/2-.078),.023,depth,.092,20.78,.114,cream);
    }
    for(let j=1;j<=14;j++)b.panel(0,j*1.436,depth+.013,width,.049,.097,cream);
  });
  b.box(13.357,20.769,8.122,4.618,.236,5.502,cream);
  b.box(13.357,20.992,8.122,4.886,.142,5.704,roof);
  b.at(0,0,f,0,()=>{
    for(let i=0;i<5;i++){
      const cx=-.669+i*2.426;
      b.glazing(cx,.464,.018,1.682,2.449,cream,false,true);
      b.glazing(cx,3.491,.019,1.637,2.411,cream,false,true);
      b.panel(cx+1.184,3.256,0,.249,3.085,.211,cream);
      for(let j=0;j<4;j++){
        const y=6.907+j*2.844;
        if(i===4){
          for(const dx of [-.409,1.087])b.glazing(cx+dx,y+.187,.019,1.057,2.166,cream);
          balcony(b,cx+.746,y,.116,3.847,.687);
          for(const dx of [-.59,1.477])b.box(cx+dx,y-.274,.338,.317,.282,.671,cream);
        }else if(i===3){
          b.glazing(cx,y+.819,.019,1.066,1.534,cream);
        }else{
          b.glazing(cx,y+.187,.019,1.393,2.166,cream,j===2&&i===1,true);
          if(j)balcony(b,cx,y,.141,1.758,.427);
        }
        if(j===3)b.panel(cx,17.984,.019,1.613,.216,.322,cream);
      }
    }
    balcony(b,2.637,3.139,.01,9.477,.913);
    b.box(2.648,19.096,-1.301,16.372,1.775,2.981,panes[2]);
    for(let i=0;i<7;i++){
      const xx=-2.673+i*1.907;
      lifebuoy(b,xx,19.792,.271);
      b.panel(xx+.916,19.045,.209,.081,1.827,.079,lead);
    }
    b.box(2.719,20.848,-1.306,16.456,.121,3.386,roof);
  });
  for(let i=1;i<=3;i++)b.at(x,0,z,PI*i/2,()=>{
    const depth=i===2?d/2:w/2;
    if(i===1)mayakBay(b,depth);
    for(let k=-3;k<=3;k++){
      if(i===1&&k<-1)continue;
      if(i===3&&k>2)continue;
      const xx=k*3.264;
      for(let j=0;j<6;j++){
        if(i===1&&k<=0&&j>=2&&j<=4)continue;
        const y=j<2?.646+3.161*j:7.131+2.848*(j-2);
        const small=i===3&&j>=2;
        b.glazing(xx,y+(small?.251:0),depth+.013,small?1.251:1.666,small?1.649:2.051,cream,false,true);
        b.panel(xx,y-.066+(small?.251:0),depth+.012,small?1.647:1.873,.071,.21,b.winter?snow:cream);
        if(i!==3&&j>2&&k%2&&(i!==1||k>1))balcony(b,xx,y-.112,depth,1.943,.437);
        if(i===3&&j===0)b.panel(xx-.997,y-.184,depth+.009,.152,2.431,.187,cream);
      }
    }
    for(const xx of [-10.916,8.231]){
      if(i===1&&xx<0||i===3&&xx>0)continue;
      b.box(xx,.117,depth+.139,.118,18.611,.122,lead);
      for(let j=1;j<10;j++)b.box(xx,1.864*j,depth+.139,.153,.071,.163,iron);
      b.rod([xx,18.73,depth+.139],[xx,18.938,depth+.58],.089,lead,6);
      b.rod([xx,.306,depth+.139],[xx,.143,depth+.411],.087,lead,6);
    }
  });
  b.box(-3.611,18.934,-2.146,18.739,3.203,14.315,amber);
  b.box(-3.611,22.103,-2.146,19.261,.197,15.032,b.winter?snow:cream);
  b.box(-3.611,22.237,-2.146,19.362,.109,15.123,roof);
  b.at(-12.988,0,-2.181,-PI/2,()=>{
    for(let i=0;i<5;i++){
      const xx=-5.323+2.617*i;
      b.glazing(xx,19.721,.024,1.517,1.916,cream,false,true);
    }
  });
  for(let i=0;i<4;i++)b.glazing(-1.694+2.087*i,19.581,5.079,1.325,2.061,cream,false,true);
  b.box(-3.118,22.331,-1.706,11.122,.838,6.918,amber);
  b.box(-3.118,23.097,-1.706,11.583,.117,7.26,roof);
  mayakTower(b,-7.41,9.411);
  mayakStairs(b);
  return b.finish('Гостиница «Маяк»');
}
