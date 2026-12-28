import {solidAt} from './landmarks-square.js';
// Small craft at the waterline. The cabin, hull stripe, bow flare,
// outboard and canvas awning are geometry, not photographs or decals.
import {sheet,glass,snow,sides,PI} from './landmarks-masonry.js';
import {black,salt,silver,heading,span} from './landmarks-ring-tools.js';

const hull=sheet(0xefeee7),deck=0xbaa685,windowPane=glass(0x31464f);
const stripes=[0x235285,0x76272a,0x35524d,0x315e87,0x47494c,0x91352e];
const canopies=[0x356aa3,0x922c27,0xdedbc9,0x215792,0x3e4543,0xdcd9cf];

// Local +Z points toward the bow, origin at centre of flotation.
export function runabout(b,length=7.8,variant=0,roofed=false){
  const k=length/7.8,accent=sheet(stripes[variant%stripes.length]);
  const v=(x,y,z)=>[x*k,y*k,z*k];
  const box=(x,y,z,w,h,d,m)=>b.box(x*k,y*k,z*k,w*k,h*k,d*k,m);
  const line=(a,c,r=.034,m=silver)=>b.rod(v(...a),v(...c),k*r,m,4);
  const stations=[[-3.65,1.103,.684],[-2.881,1.186,.694],[-.722,1.273,.766],
    [1.124,1.198,.859],[2.507,.823,1.026],[3.484,.319,1.15],[3.917,.017,1.201]];
  for(let i=1;i<stations.length;i++){
    const [z,w,h]=stations[i-1],[u,q,H]=stations[i];
    for(const s of sides){
      const section=(z,w,h)=>[v(s*w*.53,-.534,z),v(s*w*.914,h*.42,z),
        v(s*w*.983,h*.73,z),v(s*w,h,z),v(s*w*.87,h,z)];
      const a=section(z,w,h),c=section(u,q,H);
      for(let j=0;j<4;j++){
        const m=[hull,accent,hull,deck][j];
        if(s===1)b.face(a[j],a[j+1],c[j+1],c[j],m);
        else b.face(c[j],c[j+1],a[j+1],a[j],m);
      }
      if(i>=4&&roofed)line([s*w,h+.279,z],[s*q,H+.279,u],.028);
    }
    const low=i<4?.257:0;
    b.face(v(-w*.909,h-low,z),v(-q*.906,H-low,u),v(q*.906,H-low,u),v(w*.909,h-low,z),hull);
  }
  box(0,-.17,-3.596,2.127,.799,.109,hull);
  box(0,-.241,-3.839,.282,.691,.332,black);
  box(0,.419,-3.936,.607,.538,.571,black);
  box(0,.661,-3.941,.614,.097,.593,accent);
  for(const z of [-2.633,-.297]){
    box(0,.524,z,1.799,.29,.546,b.winter?snow:0xccbfad);
    box(0,.746,z-.214,1.803,.375,.138,b.winter?snow:0x9e9184);
  }
  const screen=roofed?1.985:1.524,top=roofed?1.004:.772;
  b.face(v(-1.018,.639,1.439),v(1.018,.639,1.439),v(top,screen,.74),v(-top,screen,.74),windowPane);
  line([-top,screen,.74],[top,screen,.74],.057,hull);
  for(const s of sides){
    const a=v(s*1.024,.658,1.429),c=v(s*top,screen,.746),d=v(s*1.086,.764,-1.109);
    if(s===1)b.face(a,d,c,null,windowPane);else b.face(a,c,d,null,windowPane);
    line([s*1.027,.639,1.43],[s*top,screen,.74]);
    line([s*top,screen,.74],[s*1.086,.764,-1.109]);
    if(roofed){
      line([s*1.021,.653,-2.588],[s*.987,screen+.11,-2.632]);
      line([s*1.121,.653,-1.007],[s*.987,screen+.117,-2.589]);
      line([s*1.016,.724,-1.386],[s*1.018,screen+.133,.171]);
      line([s*1.154,1.142,1.113],[s*1.166,.831,1.124]);
    }
  }
  if(roofed)box(0,screen-.02,-.874,2.318,.186,3.772,b.winter?snow:canopies[variant%canopies.length]);
}
export function moor(b,s,d,yaw,length,variant,roofed=false){
  const q=b.r.at(s,d);
  b.shared?.solid?.contact?.box(q.x,-.54,q.z,q.h-PI/2-yaw,length*.295,length*.89,1.63,'runabout');
  b.site([q.x,q.z],PI/2-q.h+yaw,()=>runabout(b,length,variant,roofed),.007,true);
}

// The spectator views these narrow finger piers obliquely from the road.
// The upper landing joins the road terrace and the steps meet the low float.
export function finger(b,from,to,height=3.208,width=1.214,stairs=9,timber=true){
  const length=span(from,to),yaw=heading(from,to)+PI/2;
  const touch=b.shared?.solid?.contact;
  if(touch)for(let i=0;i<4;i++){
    const f=(i+.5)/4,top=.58+(height-.58)*Math.max(0,1-(i/4)*length/Math.min(.64*length,(height-.572)*1.627));
    touch.box(from[0]+(to[0]-from[0])*f,-.2,from[1]+(to[1]-from[1])*f,-yaw,width,length/4,top+.2,'finger')
  }
  b.site(from,yaw,()=>{
    const H=.572,D=length,run=Math.min(D*.64,(height-H)*1.627);
    const W=width,finish=b.winter?snow:timber?deck:0xadaba5;
    b.box(0,H-.489,(run+D)*.5,W,.492,D-run,black);
    b.box(0,H-.087,(run+D)*.5,W+.097,.116,D-run,finish);
    const n=Math.max(2,stairs),dy=(height-H)/n;
    for(let i=0;i<n;i++){
      const z=run*(i+.5)/n;
      b.box(0,height-dy*i-dy-.093,z,W,dy+.094,run/n+.008,finish);
    }
    for(const s of sides){
      const x=s*W*.456;
      b.rod([x,height-.081,0],[x,H-.138,run],.094,black,4);
      if(stairs>5){
        b.rod([x,height+.917,0],[x,H+.917,run],.037,silver,5);
        for(let i=0;i<=3;i++)b.rod([x,height-(height-H)*i/3-.117,run*i/3],
          [x,height-(height-H)*i/3+.907,run*i/3],.033,salt,4);
      }
      const m=Math.max(1,Math.floor((D-run)/3.842));
      for(let i=0;i<=m;i++){
        const z=run+.286+(D-run-.593)*i/m;
        b.box(x,-1.341,z,.174,2.147,.174,black);
        solidAt(b,'pier-post',.174,2.196,.174,x,-1.341,z);
        b.box(x,.804,z,.191,.051,.191,salt);
      }
      b.box(x,.584,D-.828,.127,.187,.412,salt);
    }
  },0,true);
}
export function jetty(b,s,start,end,height,width,stairs){
  const a=b.r.at(s,start),c=b.r.at(s,end);
  finger(b,[a.x,a.z],[c.x,c.z],height,width,stairs);
}

// Irregular OSM fence or wharf. Both end heights may be different.
export function barrier(b,line,y=3.28,h=1.088,solid=false,paint=black){
  for(let i=1;i<line.length;i++){
    const a=line[i-1],c=line[i],w=span(a,c),n=Math.max(1,Math.ceil(w/2.75));
    const at=i=>typeof y==='function'?y(line[i]):y;
    const ya=at(i-1),yc=at(i);
    b.shared?.solid?.contact?.edge([a[0],ya,a[1]],[c[0],yc,c[1]],.07,h,'port-fence');
    b.site(a,heading(a,c),()=>{
      const point=(t,lift)=>[t*w,ya+(yc-ya)*t+lift,0];
      if(solid){
        const q=point(0,h),r=point(1,h);
        b.face(point(0,-.37),point(1,-.37),r,q,paint);
        b.face(point(1,-.37),point(0,-.37),q,r,paint);
      }
      for(const lift of solid?[h]:[.213,h*.614,h])
        b.rod(point(0,lift),point(1,lift),solid?.087:.043,solid?salt:paint,4);
      for(let i=0;i<=n;i++){
        const [x,t,z]=point(i/n,-.267);
        b.box(x,t,z,.137,h+.388,.137,paint);
      }
    },0,true);
  }
}

