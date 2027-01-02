import {block,pierSteps} from './lake-fixtures.js';
import {mark} from './history-tags.js';
import {solidAt} from './landmarks-square.js';
// OSM 589282659. The front cap, arched steel roof, stairs and service gate
// follow the current Nerpinary building on Gorkogo 101A, Listvyanka.
import {sheet,metal,glass,snow,PI,sides} from './landmarks-masonry.js';
import {black,salt,silver} from './landmarks-ring-tools.js';

const trim=sheet(0x68869e),ice=sheet(0xdee2df),white=0xe6e1d6,sea=sheet(0x1e8eb9);
const shade=glass(0x285673),zinc=sheet(0xa6b6b9);
function roof(b){
  const R=6.273,half=26.921,peak=7.351,axis=3.116;
  const point=(a,z=0)=>[R*Math.cos(a)+.127,axis+(peak-axis)*Math.sin(a),z];
  const tint=(a,k)=>a>.745&&b.winter?snow:k%2?0xc1cccd:0xb8c3c4;
  const n=14;
  for(let i=0;i<n;i++){
    const a=PI*i/n,c=PI*(i+1)/n;
    for(let k=0;k<11;k++){
      const u=-half*k/11,v=-half*(k+1)/11;
      b.face(point(c,u),point(a,u),point(a,v),point(c,v),sheet(tint(Math.sin(a),k)));
      b.rod(point(a,u),point(c,u),.028,zinc,4);
      if(k===10)b.rod(point(a,v),point(c,v),.028,zinc,4);
    }
    b.face(point(c,-half),point(a,-half),[.127,axis,-half],null,0xb6b8b4);
    if(!(i%2))b.rod(point(a),point(a,-half),.021,zinc,4);
  }
  for(const s of sides){
    for(let k=0;k<5;k++){
      const z=-(k+.721)*5.05;
      for(let j=0;j<2;j++){
        const a=.831+j*.161,c=a+.161;
        const p=(u,v)=>[.127+s*(R+.036)*Math.cos(u),axis+.046+(peak-axis)*Math.sin(u),z+v];
        const q=[p(c,s*1.126),p(a,s*1.126),p(a,-s*1.126),p(c,-s*1.126)];
        b.face(...q,shade);
        for(const v of sides)b.rod(p(a,v*1.126),p(c,v*1.126),.079,trim,4);
        for(const t of [a,c])b.rod(p(t,-1.126),p(t,1.126),.061,trim,4);
      }
    }
    for(let j=0;j<18;j++)b.box(.127+s*.871,7.263,-j*1.543,.097,.424,.093,salt);
    b.box(.127+s*.871,7.654,-13.21,.107,.116,26.529,trim);
  }
  b.box(.127,-8,-half/2,2*R,axis+8,half,0x93989b);
  b.box(.127,axis-.087,-half/2,2*R+.144,.149,half+.071,trim);
  // Facets on the rounded street end follow the seven mapped breakpoints.
  const path=[[6.384,.024],[6.36,.8],[4.45,3.28],[1.73,5],[-.1,4.81],
              [-3.29,3.26],[-4.89,1.7],[-6.17,-.26],[-6.146,-.02]];
  for(let i=1;i<path.length;i++){
    const locus=(p,h=0,scale=1)=>[.127+(p[0]-.127)*scale,h,p[1]*scale];
    const a=path[i-1],c=path[i];
    b.face(locus(c,-6),locus(a,-6),locus(a,axis),locus(c,axis),0xa4a8aa);
    b.rod(locus(a,axis),locus(c,axis),.076,trim,4);
    for(let k=0;k<7;k++){
      const pt=(p,u)=>locus(p,axis+(peak-axis)*Math.sin(PI*u/14),Math.cos(PI*u/14));
      b.face(pt(c,k),pt(a,k),pt(a,k+1),pt(c,k+1),sheet(tint(Math.sin(PI*k/14),i)));
      b.rod(pt(c,k),pt(c,k+1),.023,zinc,4);
      if(k===5)b.rod(pt(a,k),pt(c,k),.047,trim,4);
    }
    if(i>1&&i<7){
      const theta=Math.atan2(c[1]-a[1],a[0]-c[0]),w=Math.hypot(a[0]-c[0],a[1]-c[1]);
      b.at((a[0]+c[0])/2,0,(a[1]+c[1])/2,theta,()=>{
        b.panel(0,.271,0,w,2.52,.045,sea);
        const tones=[0x0876a5,0x08699b,0x285081];
        for(let l=0;l<3;l++)b.panel(0,.459+l*.226,.048,w,.225,.011,tones[l]);
        if(i===2||i===6){
          const m=0xcad3cf;
          b.oval(0,.993,.089,.924,.669,.063,m,15);
          b.oval(0,1.672,.123,.697,.751,.092,m,16);
          for(const s of sides){
            b.oval(.222*s,1.889,.213,.132,.128,.021,black,9);
            b.oval(.203*s,1.918,.244,.041,.046,.017,white,7);
            b.oval(.158*s,1.439,.219,.189,.139,.028,white,10);
            b.oval(.809*s,.763,.132,.433,.196,.033,m,9);
            for(let k=0;k<4;k++)b.rod([s*.152,1.504-.018*k,.252],[s*(.477+.055*k),1.479-.081*k,.241],.009,black,3);
          }
          b.oval(0,1.601,.242,.117,.086,.017,black,8);
          b.rod([0,1.596,.259],[0,1.347,.261],.012,black,4);
        }else{
          const text=i===3?'АРИЙ':i===4?'ИН':'НЕРП';
          const step=w/text.length;
          for(let k=0;k<text.length;k++){
            const u=step*(k-(text.length-1)/2);
            b.sign(u+.027,1.061,.079,step*1.012,1.103,text[k],'#134161','','Arial',.995);
            b.sign(u,1.103,.091,step*1.012,1.103,text[k],'#f4f2dc','','Arial',.995);
          }
          b.sign(0,2.284,.088,w*.881,.249,i===5?'БАЙКАЛЬСКИЙ':i===4?'•':'ЛИСТВЯНКА','#f4f3e7');
        }
      });
    }
  }
  for(let j=0;j<8;j++){
    const [x,z]=path[j];
    b.box(x,-.157,z,.059,3.344,.056,salt);
  }
}
function ramp(b){
  b.box(-6.809,2.965,-1.117,2.368,.173,2.796,0xa9a5a1);
  b.box(-6.827,3.141,-2.163,2.319,2.451,.317,0xb8bfc3);
  b.box(-6.817,3.162,-1.953,1.404,2.266,.091,shade);
  b.box(-6.804,5.483,-.913,2.653,.137,2.967,ice);
  for(const s of sides)b.box(-6.821+s*.979,3.063,.093,.083,2.534,.082,zinc);
  const x=-7.057;
  for(let i=0;i<17;i++){
    const z=.424+i*.316;
    pierSteps(b,x,2.885-i*.179,z,1.897,.182,.318,b.winter?snow:0xb1b1a9);
    for(const s of sides){
      solidAt(b,'nerpa-rail',.09,1.37,.319,x+s*.887,2.86-i*.179,z);
      if(i%4===0)b.box(x+s*.887,2.984-i*.179,z,.077,1.251,.076,trim);
    }
  }
  for(const s of sides){
    const u=x+s*.89;
    for(const h of [3.116,3.597,4.161])b.rod([u,h,.252],[u,h-3.013,5.685],.047,ice,5);
    b.rod([u,2.892,.271],[u,-.157,5.739],.121,trim,4);
  }
  const x1=-8.037;
  b.face([x1,.837,5.703],[x1,3.791,.267],[x1,2.944,.267],[x1,-.027,5.703],sea);
  // Angled title on the actual entrance, as seen from the market.
  const label='НЕРПИНАРИЙ';
  for(let i=0;i<label.length;i++){
    const f=1-i/(label.length-1);
    b.at(x1-.027,0,5.182-4.537*f,-PI/2,()=>b.sign(0,.487+f*2.519,0,.395,.421,label[i]));
  }
  b.panel(-6.786,2.872,.379,2.372,1.001,.061,sea);
  b.sign(-6.786,3.032,.446,2.236,.672,['БАЙКАЛЬСКИЙ','НЕРПИНАРИЙ'],'#ffffec');
  block(b,'nerpa-bin',-9.726,.041,5.719,.63,.938,.624,sea);
  b.box(-9.726,.979,5.719,.671,.093,.671,trim);
}
function service(b){
  block(b,'nerpa-service',-10.902,-4.687,-9.443,5.784,10.777,18.291,0xd3cfc6);
  b.roof(-10.902,6.091,-9.443,6.107,1.927,18.577,b.winter?snow:0x9ca5ab,11.8);
  b.panel(-10.831,3.607,-.293,2.773,2.004,.059,white);
  b.panel(-10.831,3.726,-.217,2.482,1.773,.059,shade);
  b.box(-10.83,3.614,-.136,.069,1.888,.089,white);
  for(let j=0;j<12;j++){
    const z=-1.24-j*2.213;
    b.box(7.668,-.771,z,.059,1.784,.061,trim);
    for(let k=0;k<5;k++)b.box(7.661,.074,z-k*.443,.034,.857,.039,trim);
  }
  solidAt(b,'nerpa-fence',.075,1.484,26.213,7.663,-.47,-14.131);
  for(const y of [.133,.531,.951])b.box(7.663,y,-14.131,.046,.043,26.213,trim);
}
export function nerpinary(b){
  const h=b.r.at(71664).y;
  b.site([22385,33895],-.882,()=>{mark(b,589282659,()=>roof(b));b.at(0,0,-1.943,0,()=>ramp(b));service(b)},h,true);
}

