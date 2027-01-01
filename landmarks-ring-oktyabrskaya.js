import {solidAt,padAt} from './landmarks-square.js';
// The waterside workshops and the hillside apartment houses on
// Oktyabrskaya sit on different terraces of the same access road.
// Footprints come from the project OSM extract. The elevations of the
// rear façades are inferred, as described in qa/landmarks/RING.md.
import {sheet,glass,snow,sides,PI} from './landmarks-masonry.js';
import {black,salt,silver,heading,span,lerp} from './landmarks-ring-tools.js';
import {barrier,moor,finger} from './landmarks-ring-boats.js';
import {nikola,lines} from './landmarks-ring-banks.js';
import {shell} from './landmarks-ring-houses.js';
import {shoreGround} from './coast-level.js';

export const oktyabrskayaIds=Object.keys(nikola).map(Number).filter(x=>x!==267940903);
const ivory=0xebe6d8,white=0xe6e6e2,concrete=0xa79e94,stucco=0xc9bdab;
const red=0x864432,brick=0xad6848,tan=0xb38963,slate=sheet(0x627375);
const coal=sheet(0x42484a),green=sheet(0x436953),blue=sheet(0x406880);
const timber=0x74513c,plank=0x976f50,window=glass(0x49606b),dark=glass(0x353c3e);
function wings(b,id,y,floors,body,roof,balcony=false,publicUse=false){
  const [x,z,yaw,w,d,shape]=nikola[id];
  b.site([x,z],yaw,()=>{
    const H=.976+floors*3.082;
    const ring=shape??[[-w/2,d/2],[w/2,d/2],[w/2,-d/2],[-w/2,-d/2]];
    // These four hillside wings previously used the terrain at the plan
    // centre as their building datum. Keep the existing far-plan 2 m cap,
    // but terminate each wall at its visible eaves even on the uphill side.
    if(id===255534491||id===255534492||id===255534495||id===255534488){
      const plan=ring.map(([u,v])=>[b.base.x+b.x+b.cos*u+b.sin*v,b.base.z+b.z+b.cos*v-b.sin*u]);
      b.shared?.solid.contact?.house(id,plan,y-7.72,H+7.72);
    }
    const school=id===255534489,admin=id===255534492;
    shell(b,ring,H,body,b.winter?snow:roof,(i,width)=>{
      const front=shape?i===7||i===9||i===11:i===0;
      const back=shape?i===1||i===3||i===5:i===2;
      b.panel(0,-7.72,.016,width,8.527,.044,0x806f60);
      b.panel(0,.783,.047,width,.18,.063,red);
      b.panel(0,H-.34,.048,width,.203,.232,concrete);
      if(width<4.2)return;
      const step=width/Math.max(1,Math.round((width-.433)/(front||back?3.248:5.901)));
      const n=Math.round(width/step);
      for(let k=0;k<floors;k++){
        if(k)b.panel(0,.948+k*3.082,.031,width,.041,0,0x81796f);
        const j=(q)=>step*(q-(n-1)/2);
        for(let l=0;l<n;l++){
          const u=j(l),base=.944+k*3.082,door=front&&(publicUse?l===Math.floor(n/2):l%7===1);
          if(front||back)b.panel(u-step/2,base,.037,.031,3.051,0,0x8f887c);
          if(!k&&door){
            b.panel(u,.631,.061,1.763,2.447,.127,ivory);
            b.panel(u,.658,.196,1.521,2.316,.012,publicUse?window:green);
            b.panel(u,.681,.214,.047,2.201,0,white);
            b.panel(u,3.124,.069,2.649,.183,1.728,b.winter?snow:roof);
            b.steps(u,-.271,.217,2.277,.949,6,concrete,.314);
            if(publicUse){
              b.panel(u,2.467,.213,1.436,.541,.026,ivory);
              b.sign(u,2.498,.248,1.373,.443,admin?'АДМИНИСТРАЦИЯ':'ДЕТСКИЙ САД № 2','#2e4d67');
            }
            continue;
          }
          if(!front&&!back&&n>1&&l%2)continue;
          const frame=b.random()<.835?white:timber;
          const win=b.random()<.33?dark:window;
          const widthPane=front||back?(publicUse?2.176:1.829):1.467;
          b.pane(u,base+.682,.044,widthPane,1.647,
            {frame,color:win,panes:l%3?2:3,lintel:.722,detail:false,sill:false,trim:.071});
          if(front)b.panel(u,base+.582,.057,widthPane+.24,.108,.216,b.winter?snow:concrete);
          if(balcony&&front&&k>0&&(l%5===0||l%5===3)&&!(l===0&&i!==7)){
            const cover=b.random()>.43;
            b.box(u,base-.077,.583,2.596,.149,1.167,concrete);
            // The uphill verge can reach the lower balcony. Keep the
            // space beneath it free, even on a steep terrace.
            solidAt(b,'nikola-balcony',2.596,.149,1.167,u,base-.077,.583);
            solidAt(b,'nikola-parapet',2.591,.944,.113,u,base+.05,1.133);
            for(const s of sides)solidAt(b,'nikola-parapet',.092,.962,1.122,u+s*1.229,base+.057,.574);
            b.box(u,base+.05,1.133,2.591,.944,.113,
              [ivory,blue,0x816248,stucco,green][Math.floor(b.random()*5)]);
            for(const s of sides)b.box(u+s*1.229,base+.057,.574,.092,.962,1.122,ivory);
            b.box(u,base+1.013,1.131,2.671,.081,.144,coal);
            if(cover){
              b.pane(u,base+1.052,1.114,2.573,1.532,
                {panes:4,frame:white,color:window,detail:false,lintel:0,sill:false,trim:.044});
              b.box(u,base+2.613,.614,2.823,.112,1.308,b.winter?snow:roof);
            }
          }
        }
      }
      if(front||back){
        for(const s of sides)b.pipe(s*(width/2-.341),H,.196,slate);
        if(front&&publicUse)b.address(-width*.366,2.338,.208,'Октябрьская',admin?'2':'1');
      }
    });
    function lid(x,z,width,depth){
      b.roof(x,H,z,width+.583,2.1,depth+.592,b.winter?snow:roof,Math.max(1,width-depth*.358));
      b.box(x,H-.159,z,width+.571,.173,depth+.573,slate);
      for(let i=0;i<Math.floor(width/9.81);i++){
        const u=x-width/2+5.9+i*9.81;
        b.box(u,H+.178,z+.724,1.315,2.393,1.137,0x9b816d);
        b.box(u,H+2.532,z+.724,1.543,.164,1.297,b.winter?snow:coal);
      }
    }
    if(shape){
      if(id===255534487){
        lid(-21.122,-2.592,22.047,15.77);lid(-.528,1.103,21.637,14.515);lid(20.633,3.711,23.115,13.489);
      }else{
        lid(-25.638,2.036,36.877,16.199);lid(7.734,-1.741,32.594,16.642);lid(33.318,1.912,21.452,15.727);
      }
    }else lid(0,0,w,d);
    if(admin)b.at(-w*.261,0,d*.5+.147,0,()=>{
      b.panel(2.461,2.525,.011,1.243,.583,.088,white);
      b.sign(2.461,2.571,.109,1.172,.477,'ФАП','#21694e');
    });
    if(school||admin){
      for(const s of sides){
        const W=w/2-2.859;
        solidAt(b,'school-fence',W,1.837,.179,s*(W/2+2.64),-.181,d*.5+5.579);
        b.box(s*(W/2+2.64),-2.626,d*.5+5.579,W,3.219,.179,0x857a68);
        b.box(s*(W/2+2.64),1.541,d*.5+5.579,W,.115,.155,green);
        for(let j=0;j<=W/.48;j++)b.box(s*(2.64+j*.48),.472,d*.5+5.579,.052,1.144,.065,green);
      }
    }
  },y,true);
}
function wharfShed(b,id,y,h,wall,roof,port=false){
  const [x,z,yaw,w,d]=nikola[id];
  b.site([x,z],yaw,()=>{
    b.box(0,-4.437,0,w,h+4.447,d,wall);
    b.box(0,-4.582,0,w+.097,5.117,d+.119,0x6f655c);
    b.roof(0,h,0,w+.642,d*.189,d+.689,b.winter?snow:roof,Math.max(.471,w-.84));
    b.box(0,h-.195,0,w+.766,.206,d+.732,coal);
    for(const s of sides)b.at(0,0,d*.5*s,s>0?0:PI,()=>{
      const count=Math.max(2,Math.round(w/(port?5.427:3.853)));
      for(let i=0;i<count;i++){
        const u=w*((i+.5)/count-.5);
        if(port&&(i%4!==2)){
          const door=w/count-.346;
          solidAt(b,'nikola-door',door,h-.744,.12,u,.081,.06);
          b.panel(u,.081,0,door,h-.744,.082,i%3?slate:green);
          b.panel(u,.127,.097,.046,h-.852,.035,coal);
          b.panel(u,h-1.881,.122,door-.441,.661,.043,window);
          for(let l=0;l<4;l++)b.panel(u+door*(l-1.5)*.216,h-1.941,.167,.044,.764,.013,coal);
        }else{
          b.pane(u,Math.min(h-1.558,h*.312),.016,Math.min(1.417,w/count*.764),1.229,
            {color:window,frame:ivory,detail:false,trim:.064});
        }
      }
    });
    for(const s of sides)b.at(s*w/2,0,0,s*PI/2,()=>{
      for(let j=-1;j<=1;j++){
        const u=d*.263*j;
        b.pane(u,h*.429,.056,d*.216,h*.329,{frame:ivory,trim:.065,detail:false});
      }
      if(port)b.panel(0,.554,.044,d,.122,.082,red);
    });
  },y,true);
}

function localPoint(b,s,d){const p=b.r.at(s,d);return [p.x,p.z]}
function descend(b,s,from,to,w,start,finish){
  const origin=localPoint(b,s,0),yaw=PI/2-b.r.at(s).h;
  const count=Math.ceil((to-from)/.248),pitch=(to-from)/count;
  b.site(origin,yaw,()=>{
    const pts=[];
    for(let i=0;i<=count;i++){
      const d=from+(to-from)*i/count;
      const t=i/count;
      const y=shoreGround(b.r.at(s,d))+.181;
      const h=Math.max(y,start+(finish-start)*t);
      pts.push([d,h]);
      if(i<count)b.box(0,h-2.116,d+pitch*.5,w,2.117,pitch+.009,b.winter?snow:0x968c7e);
      if(i<count)padAt(b,w,pitch+.009,0,h+.001,d+pitch*.5,'tread');
    }
    for(const side of sides){
      const x=side*(w*.5-.089);
      for(let i=0;i<count;i+=6){
        const [u,h]=pts[i],[v,k]=pts[Math.min(i+6,count)];
        solidAt(b,'shore-stair-rail',.107,1.237+Math.abs(k-h),v-u,x,Math.min(h,k)-.154,(u+v)/2);
        b.rod([x,h-.293,u],[x,h+1.031,u],.054,coal,5);
        for(const y of [.527,1.016])b.rod([x,h+y,u],[x,k+y,v],y<1?.036:.053,silver,5);
      }
    }
  },0,true);
}
function wharf(b,upper=false){
  if(upper){
    const s=65549.07,lot=lines[972740822];
    const a=lerp(lot[0],lot[1],.5),c=lerp(lot[2],lot[3],.5);
    descend(b,s,8.739,31.414,2.277,b.r.at(s).y+.122,2.126);
    finger(b,a,c,2.127,4.114,9,false);
    const q=localPoint(b,s,22.633);
    b.site(q,PI/2-b.r.at(s).h,()=>{
      b.box(-3.523,-.629,0,4.391,.689,2.459,b.winter?snow:concrete);
      for(const x of [-5.319,-1.823])b.box(x,-.421,.579,.071,2.514,.071,coal);
      b.box(-3.568,1.151,.579,3.717,.957,.059,ivory);
      b.at(-3.568,1.228,.543,PI,()=>b.sign(0,0,0,3.482,.764,'ПРИЧАЛ','#2d475d'));
    },4.078,true);
    if(!b.winter){
      moor(b,s+5.367,44.649,-.091,9.756,4,true);
      moor(b,s-4.652,47.621,PI-.153,8.312,3,true);
    }
  }else{
    const s=66035.431,p=lines[516493602],start=localPoint(b,s,44.686);
    const a=lerp(p[0],p[7],.5),c=lerp(p[1],p[2],.5),centre=lerp(a,c,.5,-1.378);
    const wh=span(a,c)+4.447;
    b.site(centre,heading(a,c),()=>{
      b.box(0,-.741,0,wh,1.298,6.835,coal);
      b.box(0,.521,0,wh+.237,.161,6.987,b.winter?snow:0xb59372);
      for(let j=0;j<12;j++){
        const x=wh*(j/12-.463);
        for(const side of sides){
          b.box(x,-.113,side*3.411,.219,.994,.267,black);
          b.box(x,.804,side*3.411,.286,.133,.291,0xd7d9d4);
        }
      }
      b.box(-8.277,.643,-.227,4.228,2.541,3.816,ivory);
      for(const side of sides)b.at(-8.277,.934,-.227+side*1.912,side>0?0:PI,
        ()=>b.pane(0,.749,.018,3.921,1.172,{frame:blue,color:window,panes:4,detail:false}));
      b.box(-8.277,3.176,-.227,4.613,.188,4.231,b.winter?snow:blue);
      b.rod([-4.936,.611,-.119],[-4.936,7.828,-.119],.066,coal,5);
      b.rod([-4.936,6.362,-1.311],[-4.936,6.362,1.193],.046,coal,4);
    },0,true);
    const L=span(start,centre);
    b.site(start,heading(start,centre)+PI/2,()=>{
      b.box(0,-1.188,(L-6.472)/2,3.115,3.352,L-6.472,b.winter?snow:0x93806a);
      for(const x of sides){
        for(let i=0;i<6;i++)b.box(1.429*x,-1.033,.41+i*(L-7.5)/5,.154,4.168,.148,coal);
        b.box(1.429*x,3.062,(L-6.473)/2,.087,.089,L-6.473,silver);
      }
    },0,true);
    finger(b,lerp(start,centre,(L-6.479)/L),centre,2.191,3.078,9,false);
    if(!b.winter){
      moor(b,s+2.146,82.431,PI/2-.078,12.19,3,true);
      moor(b,s-9.413,82.118,PI/2-.066,8.534,1,true);
      moor(b,s+16.713,76.194,.153,9.843,4,true);
    }
  }
}

function yard(b){
  const X=(s,d)=>localPoint(b,s,d);
  for(const [s,t,d] of [[65571,65600,36.662],[65602,65652,20.763],[65734,65770,71.96],
    [65789,65826,83.528],[65831,65854,16.364]]){
    const n=Math.ceil((t-s)/3.197);
    const rows=Array.from({length:n+1},(_,i)=>X(s+(t-s)*i/n,d));
    barrier(b,rows,point=>b.world?.ground(...point)??3.89,1.714,true,green);
  }
  for(const s of [65716,65736,65787,65814,65848,65891,65926,65965,66005,66051,66072]){
    const p=b.r.at(s),offset=s<65834?8.807:9.162;
    const point=X(s,offset),y=shoreGround(b.r.at(s,offset));
    b.site(point,PI/2-p.h,()=>{
      b.box(0,-.745,0,.191,1.681,.229,coal);
      solidAt(b,'guide-post',.201,1.681,.229,0,-.745,0);
      b.box(0,.528,0,.218,.193,.227,white);
      b.box(0,.588,-.01,.229,.077,.247,red);
    },y,true);
  }
  // The roadside tyre service is an OSM point, not a traced structure.
  b.site(X(65671.6,14.9),PI*1.5-b.r.at(65671.6).h,()=>{
    b.box(0,-3.143,0,6.416,6.204,4.958,0x697b7d);
    solidAt(b,'tyre-service',6.416,2.34,4.958,0,-.34,0);
    solidAt(b,'tyres',.694,1.084,.694,-2.368,.103,2.872);
    b.box(0,3.014,0,6.728,.127,5.118,b.winter?snow:coal);
    b.panel(.141,.122,2.481,3.564,2.371,.072,coal);
    b.panel(0,2.447,2.553,6.226,.611,.059,blue);
    b.sign(0,2.464,2.62,5.822,.565,'ШИНОМОНТАЖ','#f7eee2');
    for(let i=0;i<5;i++)b.turn(-2.368,.103+i*.212,2.872,black,[[0,.289],[.086,.364],[.218,.326]],9);
  },shoreGround(b.r.at(65671.6,14.9))+.121,true);
}

export function oktyabrskaya(b){
  if(b.index===260)wharfShed(b,775027013,10.741,3.891,plank,green);
  if(b.index===262){
    wings(b,255534487,15.769,4,0xbfb9ac,slate,true);
    wings(b,255534491,18.733,3,0xd3c8b7,slate);
    wings(b,255534492,18.882,2,0xa69886,coal,false,true);
    wings(b,255534489,16.438,2,0xd6cbb9,0x7d4639,false,true);
    wings(b,255534495,29.046,3,0xc0ad9a,slate);
    wharfShed(b,775027005,4.157,3.263,plank,red);
    wharfShed(b,775027009,4.104,3.634,0xb49978,coal);
    wharfShed(b,775027010,4.074,3.082,plank,green);
    wharfShed(b,775027011,4.188,3.474,0xb39c84,coal);
    wharfShed(b,775027012,4.086,3.036,0x968267,coal);
    wharf(b,true);
  }
  if(b.index===263){
    wharfShed(b,255534497,4.023,5.437,0x8c877a,slate,true);
    wharfShed(b,775027004,4.026,4.856,0xb5ab98,coal,true);
    wharfShed(b,775027006,4.013,3.031,0xb29269,green);
    wharfShed(b,775027007,4.016,3.476,0xbcb09a,slate);
    wharfShed(b,775027008,4.029,3.376,timber,red);
    yard(b);
  }
  if(b.index===264){
    wings(b,255534488,14.673,4,0xc7c0b3,0x636e71,true);
    wharf(b);
  }
}
