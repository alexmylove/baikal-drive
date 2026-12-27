// Local traffic. Axle-relative body sections, in metres. The three front
// and rear light systems are built onto the same skin, not billboard cars.
import {PI,TAU,mix,clamp,smooth,linear,canvasMap,mat} from './vehicle-mesh.js';
import {projector} from './vehicle-coachwork.js';

const black=0x141619,seal=0x292c30,chrome=0xcad0d4,silver=0x92999f,deep=0x080a0c;
const sides=[-1,1];
// Hood and trunk corners, windshield and backlight anchors (bottom & top),
// roof width, shoulder and taper, waist stations from grille to rear lights.
const bodyProfiles={
 kopek:   [.153,.151,-.838,-.398,1.336,.854,.818,.867,.021,[-1,.798,-.74,.841,-.36,.857,.46,.88,.84,.868,1,.843]],
 seven:   [.161,.166,-.854,-.383,1.357,.882,.814,.87,.024,[-1,.829,-.6,.862,-.32,.875,.46,.894,.83,.908,1,.899]],
 camry40: [.447,.348,-1.13,-.303,1.758,1.023,.774,.961,.047,[-1,.728,-.83,.804,-.51,.92,-.27,.932,.36,.991,.78,1.023,1,1]],
 camry70: [.537,.426,-1.175,-.289,1.934,1.012,.745,.972,.068,[-1,.683,-.7,.846,-.45,.917,-.19,.942,.29,.989,.86,1.064,1,1.047]],
 lacetti: [.384,.349,-1.016,-.299,1.568,.913,.769,.917,.056,[-1,.727,-.64,.837,-.37,.887,.52,.954,.79,.991,1,.949]],
 gelik:   [.202,.174,-.959,-.742,2.053,1.981,.901,1.182,.02,[-1,1.091,-.61,1.104,-.46,1.174,-.36,1.19,.83,1.206,1,1.175]],
 cruiser: [.417,.249,-1.153,-.614,2.156,1.862,.823,1.204,.037,[-1,1.014,-.66,1.11,-.46,1.162,.3,1.204,.88,1.226,1,1.191]],
 c5:      [.411,.304,-1.121,-.365,1.854,1.109,.742,1.033,.061,[-1,.853,-.69,.955,-.43,.994,.15,1.021,.76,1.175,1,1.18]]
};
export function localProfile(spec){
 const {model,width,height,radius,base,length,clearance}=spec;
 const [nose,tail,a,p,z,q,rw,sill,taper,waist]=bodyProfiles[model];
 const classic=model==='kopek'||model==='seven',boxy=model==='gelik',squared=classic||boxy;
 return {...spec,classic,boxy,squared,a,p,z,q,rw,sill,taper,
  dims:[length,width*.5,height,sill,radius,base,clearance],
  waist:t=>linear(waist,t*2/length),
  front:-length*.5+nose,rear:length*.5-tail-(boxy?.151:0),
  endBias:boxy?.187:0,B:classic?.097:boxy?.039:.138,
  C:classic?1.062:boxy?1.191:model==='cruiser'?1.318:model==='c5'?1.158:model==='camry70'?1.251:1.101}
}

function localPlate(n){
 const letters='АВЕКМНОРСТУХ';
 return letters[n%12]+String(103+(n*197+237)%886)+letters[(n+9)%12]+letters[(n*5+4)%12]
}
export function localMarkings(spec){
 const {id,extra}=spec,number=localPlate(id),dark='#1b1b1b',yellow=extra==='500'?'#f8e600':'#ffc225';
 const map=canvasMap(1024,1024,(ctx,w,h)=>{
  const rect=(color,x,y,a,b)=>{ctx.fillStyle=color;ctx.fillRect(x,y,a,b)};
  const txt=(t,x,y,s,width,col=dark)=>{ctx.fillStyle=col;ctx.font='bold '+s+'px Arial';ctx.fillText(t,x,y,width)};
  ctx.textAlign='center';ctx.textBaseline='middle';
  rect('#101319',0,0,w,226);rect('#e3e3df',9,9,w-18,200);rect(dark,752,0,8,216);
  for(let i=0;i<6;i++)txt(number[i],78+121*i,i===0||i>3?127:115,i===0||i>3?140:182,112);
  txt(id%4?'138':'38',883,86,149,197);txt('RUS',835,178,38,116);
  for(const [i,c] of ['#ffffff','#2456b8','#d52c3b'].entries())rect(c,895,156+14*i,95,14);
  if(extra==='500'||extra==='700'){
   if(extra==='500'){
    ctx.fillStyle=yellow;ctx.beginPath();ctx.arc(245,493,235,0,TAU);ctx.fill();
    txt('ЖЁЛТОЕ',245,404,76,365);txt('ТАКСИ',245,483,81,365);txt('500-700',245,583,107,398);
   }else{
    rect(yellow,0,256,498,465);txt('500-700',249,478,173,475);
   }
   rect(yellow,511,260,512,230);txt('500-700',764,379,142,498);
   txt('500-700',756,545,103,450,'#f8df37');
   txt('ЖЁЛТОЕ',756,651,93,397);
   rect(yellow,0,758,1024,265);
   ctx.beginPath();ctx.moveTo(0,945);ctx.lineTo(193,813);ctx.lineTo(241,862);ctx.lineTo(330,787);ctx.lineTo(542,958);
   ctx.fillStyle='#242d35';ctx.fill();rect('#e0b619',0,960,1024,63);
   txt('ИРКУТСК',787,889,101,412);
  }
  if(extra==='carpet'){
   rect('#681923',0,246,w,778);
   for(let j=0;j<12;j++)for(let i=0;i<16;i++){
    const x=i*64+32,y=j*64+277;
    for(let k=0;k<4;k++){
     const r=31-k*8;ctx.fillStyle=['#ce9e71','#402036','#8a2834','#eac787'][k];
     ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.fill()
    }
   }
   for(let x of [9,104,896,1009])rect('#e2bd82',x,246,7,778)
  }
 });
 return mat(0xffffff,.411,.077,{map,transparent:false,alphaTest:.47})
}
const sample=(p,u,v,x,y,a,b)=>[...p.slice(0,3),1,mix(x,a,u)/1024,1-mix(b,y,v)/1024];
export function localFlank(e){
 const {spec,b,trim,paint,red,left,right,plate,s,flank,belt,face,side,trimLine,w,h,detail,cabin,a,z,p,q,base,roof,arch,full}=e;
 const {model,classic,extra,boxy,front,rear,B,C}=spec;
 const chromeLine=(u,v,y,k,col,r=.009)=>trimLine(trim,u,v,()=>y,k,col,r);
 if(classic){
  chromeLine(front+.083,rear-.052,.698,model==='kopek'?.017:.036,model==='kopek'?chrome:seal);
  if(model==='seven')chromeLine(front+.083,rear-.052,.714,.005,silver,.013);
  chromeLine(-.762,.761,.227,.03,chrome);
  for(const x of [B-.165,C-.169]){
   const y=belt(x)-.117;
   b.box(trim,flank(x,y,.023),[.041,.039,.159],detail?.009:0,null,model==='kopek'?chrome:seal,1);
   if(full)b.cylinder(trim,flank(x+.101,y-.058,.01),'x',.011,.012,9,silver)
  }
  if(model==='kopek'){
   const t=(v,d)=>side((d-mix(a,p,v))/(mix(z,q,v)-mix(a,p,v)),v,.009);
   b.curve(trim,7,v=>t(.044+.731*v,-.462+.033*v),.008,5,chrome);
   b.curve(trim,14,v=>side(v,.914,.007),.008,4,chrome)
  }
  b.box(s<0?left:right,flank(-1.48,.67,.011),[.019,.038,.057],.009,null,0xffddb4,1);
  if(detail)for(let k=0;k<5;k++)b.box(trim,side(.918+k*.008,.191,.012),[.014,.104,.01],0,[-.42,0,0],seal,1);
  const x=s*(w+.037);
  b.box(trim,[x,.969,a+.307],[.142,.092,.063],.02,[0,-s*.266,0],model==='kopek'?chrome:seal,1);
 }
 if(boxy||model==='cruiser'){
  const high=boxy?.991:.847;
  chromeLine(front+.018,rear-.031,high,boxy?.091:.056,boxy?black:silver,.012);
  chromeLine(front+.039,rear-.039,high+.022,.011,boxy?0x44484c:chrome,.016);
  b.box(trim,[s*(w+.018),.25,-.016],[.149,.066,1.916],.018,null,silver,1);
  for(let j=0;j<3;j++)b.box(trim,[s*(w-.016+.03*j),.283,-.016],[.011,.016,1.83],0,null,seal);
  if(boxy){
   for(const zc of sides.map(s=>s*base/2)){
    const path=(u,v)=>{
     const zz=(u*2-1)*.612;
     const y=.244+.759*Math.min(1,Math.pow(1-Math.pow(Math.abs(zz/.612),5.7),.38));
     return [s*(w-.079+v*.144),y-.053*v,zc+zz]
    };
    b.panel(paint,detail?42:16,3,path,[0,1,0]);
    b.panel(trim,detail?42:16,2,(u,v)=>{const a=path(u,1);a[1]-=.081*v;return a},face,seal);
    if(detail)b.curve(trim,30,t=>path(t,.969),.008,5,rimDark)
   }
   for(const u of [-.863,.102])for(const y of [.584,1.088]){
    b.box(paint,flank(u,y,.009),[.046,.078,.115],.008,null,0xffffff,1);
    if(detail)b.cylinder(trim,flank(u,y,.035),'y',.014,.083,7,0x444648)
   }
   for(let j=0;j<7;j++)b.box(trim,flank(-1.373+.049*j,1.054,.01),[.019,.09,.019],.003,null,black,1);
   b.box(s<0?left:right,[s*.792,1.139,-1.971],[.173,.073,.102],.024,null,0xffce9f,1)
  }
 }
 if(model==='c5'){
  b.curve(trim,19,t=>side(t,.89,.009),.021,5,seal);
  b.curve(trim,19,t=>side(t,.939,.022),.009,5,chrome);
  chromeLine(-.835,.842,.267,.015,0x98282c,.028)
 }
 if(!classic&&!boxy){
  const origin=front+.008,high=spec.model==='c5';
  b.curve(trim,detail?36:14,u=>{const t=mix(origin,rear,u);return flank(t,belt(t)-.049-.038*Math.sin(u*PI),.003)},.0018,4,0x767475);
  b.curve(trim,detail?18:8,u=>flank(mix(-.781,.756,u),.277+.039*u,.009),.004,4,high?seal:silver)
 }
 if(extra!=='500'&&extra!=='700')return;
 const yel=extra==='500'?0xf8e600:0xffc225;
 const decal=(mid,cy,dx,dy,x,y,a,c,k=.012)=>{
  b.panel(plate,16,7,(u,v)=>{
   const at=mid+s*(.5-u)*dx;
   return sample(flank(at,cy+(v-.5)*dy,k),u,v,x,y,a,c)
  },face)
 };
 const count=detail?43:33;
 for(let j=0;j<count;j++){
  const t=mix(front+.094,rear-.07,j/count),n=mix(front+.094,rear-.07,(j+1)/count);
  for(let k=0;k<2;k++)trimLine(trim,t,n,u=>belt(u)-.092+.042*k,.042,
   (j+k)%2?black:extra==='500'?0xe7e5df:yel,.013)
 }
 if(extra==='500'){
  decal(-.415,.558,.593,.555,3,259,487,729);
  decal(.617,.483,.709,.196,3,763,1021,1015);
  b.panel(trim,12,4,(u,v)=>{
   const t=1.189+.565*u-.19*v;
   return flank(t,belt(t)-.319+v*.227,.008)
  },face,yel)
 }else{
  decal(-.443,.579,.82,.427,0,258,494,721);
  decal(1.43,.773,.43,.102,561,598,955,701);
 }
}
const rimDark=0x353c3e;

export function localExtras({spec,b,cabEnd,roof,h,w,trim,paint,plate,detail}){
 if(spec.extra==='carpet'){
  const y=h+.127;
  for(let k of [-.63,.63]){
   const x=k*.826;
   for(const z of [-.221,.692])b.box(trim,[x,h+.019,z],[.065,.149,.061],.006,null,seal);
   b.tube(trim,[[x,y-.013,-.349],[x,y-.013,.789]],.014,6,silver);
   b.tube(trim,[[x,y-.015,-.35],[x,y+.082,-.349],[x,y+.082,.799],[x,y-.015,.799]],.011,6,chrome)
  }
  for(let j=0;j<7;j++){
   const z=-.327+.182*j;
   b.tube(trim,[[-.56,y,z],[.56,y,z]],.014,5,chrome)
  }
  const rug=(a,z,d=.124)=>[.097+d*Math.cos(a),y+.128+d*Math.sin(a),z];
  b.panel(plate,24,7,(u,v)=>sample(rug(2*PI*u,mix(-.734,1.176,v)),v,u,6,251,1017,1020),false);
  for(let s of sides){
   const z=s>0?1.177:-.735;
   b.disc(trim,rug(0,z,0),'z',.123,s,24,0x854639);
   for(let j=0;j<7;j++)b.ring(trim,rug(0,z+s*.003,0),'z',.022+j*.014,.0038,20,4,j%2?0xa57459:0x5c3025)
  }
  b.box(trim,[-.262,y+.159,.27],[.425,.304,.573],.048,null,0x69372b,2);
  for(const z of [-.131,.618])b.curve(trim,16,t=>rug(PI*t,z,.132),.012,5,seal);
  for(const z of [.124,.416])b.tube(trim,[[-.51,y,z],[-.463,y+.304,z],[-.064,y+.312,z],[-.011,y+.025,z]],.016,6,0xc08953)
 }
 if(spec.extra!=='500'&&spec.extra!=='700')return;
 const y=h+.113;
 b.box(trim,[0,y-.078,.197],[.614,.038,.226],.018,null,black);
 b.box(trim,[0,y+.016,.197],[.588,.167,.197],.041,null,0xffcf27);
 for(let f of sides){
  b.panel(plate,5,2,(u,v)=>sample([f*(u-.5)*.51,y-.044+v*.112,.197+f*.102],u,v,519,266,1015,485),[0,0,f]);
  if(f>0&&spec.extra==='500')b.panel(plate,12,4,(u,v)=>sample(cabEnd(1,(u-.5)*1.18,.56+v*.24,.021),u,v,531,491,1001,592),[0,0,1])
 }
 for(let i=0;i<11;i++)b.box(trim,[(i-5)*.044,y+.101,.199+(i%2?.02:-.02)],[.044,.009,.038],0,null,seal)
}
function registration(e,y,x=0,k=.049){
 const {b,plate,trim,front,surface,target,w}=e,sign=front?-1:1;
 const screen=(dx,dy,k)=>surface((x+sign*dx)/w,y+dy,k);
 b.panel(trim,12,4,(u,v)=>screen((u-.5)*.548,(v-.5)*.136,k-.003),target,black);
 b.panel(plate,12,4,(u,v)=>sample(screen((u-.5)*.522,(v-.5)*.111,k),u,v,0,0,1024,215),target);
 if(!front)b.curve(trim,10,t=>screen((t-.5)*.54,.08,k+.003),.011,5,chrome)
}
function classicFascia(e){
 const {spec,b,trim,paint,head,red,left,right,front,surface,w,detail,target,bar,Y,deck}=e;
 const seven=spec.model==='seven',mid=front?.665:.659;
 const wrap=(mat,y1,y2,k,tint)=>bar(mat,-.999,.999,y1,y2,k,tint,0,detail?58:22);
 const lightY=front?(seven?.683:.668):(seven?.721:.686);
 const loc=(x,y,k=.009)=>surface(x,y,k);
 const centre=front?.45:.426;
 if(detail){b.box(trim,[0,centre-.009,(front?-1:1)*(spec.length*.5-.007)],[1.576,.098,.132],.032,null,seven?0x25292e:0x9ca3a6,2)}
 wrap(trim,centre-.061,centre+.05,.077,seven?seal:chrome);
 wrap(trim,centre-.021,centre+.027,.086,seven?black:0x484e55);
 wrap(trim,centre+.037,centre+.052,.085,chrome);
 wrap(trim,centre-.056,centre-.045,.082,seven?silver:chrome);
 for(let s of sides){
  if(!seven){
   b.box(trim,loc(s*.542,centre,.099),[.061,.213,.071],.023,null,chrome,1);
   b.box(trim,loc(s*.542,centre,.137),[.043,.18,.036],.012,null,black,1)
  }
  if(detail){
   b.tube(trim,[loc(s*.41,.35,.017),loc(s*.407,.233,.011)],.008,4,0x66696b);
   b.box(trim,loc(s*.68,.296,.009),[.197,.038,.026],.006,null,black,1)
  }
 }
 if(front){
  const half=seven?.487:.897,lo=seven?.554:.547,hi=seven?.827:.795;
  bar(trim,-half,half,lo,hi,.016,deep);
  for(let i=0;i<(seven?8:11);i++){
   const y=mix(lo+.016,hi-.019,i/(seven?7:10));
   bar(trim,-half,half,y,y+(seven?.013:.009),.021,seven?0xacb0b4:0xd9dfe1)
  }
  for(let i=-6;i<=6;i++){
   const x=half*i/6;bar(trim,x-.004,x+.004,lo,hi,.023,seven?0x515459:0x9ca3a6,0,1)
  }
  for(const k of sides){
   const y=k<0?lo:hi;
   bar(trim,-half,half,y-.012,y+.012,.032,chrome);
   bar(trim,k*half-.013,k*half+.013,lo,hi,.03,chrome,0,1);
   if(seven){
    bar(trim,k*.502,k*.965,.559,.794,.023,black);
    bar(trim,k*.516,k*.839,.572,.783,.031,0xbdc8cb);
    bar(k<0?left:right,k*.844,k*.951,.575,.782,.035,0xffd49d);
    projector(b,trim,head,(u,v,d)=>loc(k*.672+u/w,lightY+v,.041+d),target,.092,detail?2:0);
    bar(head,k*.512,k*.828,.59,.613,.061,0xfff3d9);
    if(detail)for(let j=0;j<19;j++){
     const x=.53+j*.016;
     bar(trim,k*x,k*(x+.002),.572,.783,.064,0xabb7bb,0,1)
    }
   }else{
    const x=k*.741;
    const lens=(a,z,d)=>loc(x+a/w,lightY+z,.05+d);
    projector(b,trim,head,lens,target,.119,detail?2:0);
    b.curve(trim,detail?40:18,u=>lens(.116*Math.cos(TAU*u),.116*Math.sin(TAU*u),.008),.013,6,chrome);
    bar(k<0?left:right,k*.713,k*.895,.508,.552,.046,0xffcb98);
    if(detail)for(let j=-5;j<=5;j++){
     const dy=Math.sqrt(.106**2-(j*.018)**2);
     b.tube(trim,[lens(j*.018,dy,.021),lens(j*.018,-dy,.021)],.0018,4,0xd3dbdd)
    }
   }
   for(let j=0;j<6;j++)b.curve(trim,5,t=>deck(k*(.1+.36*t),.78+.018*j,.003),.0025,4,black)
  }
  b.box(trim,loc(0,mid,.037),[.068,.066,.013],.006,null,0x781513,1);
  b.box(trim,loc(0,mid,.044),[.033,.036,.012],.005,null,chrome,1);
  registration(e,.426,0,.105)
 }else{
  bar(trim,-.94,.94,.792,.809,.014,chrome);
  for(const s of sides){
   const lo=seven?.478:.556,hi=.918,y=lightY,ht=seven?.174:.124;
   const band=(m,from,to,bot,top,k,c)=>bar(m,s*mix(lo,hi,from),s*mix(lo,hi,to),y+bot*ht,y+top*ht,k,c,0,detail?9:4);
   band(trim,-.034,1.022,-.578,.578,.014,seven?black:chrome);
   band(red,0,1,-.49,.47,.02,0xffc7bd);
   band(s<0?left:right,.58,1,seven?.021:-.494,.474,.026,0xffcfab);
   band(trim,.04,.304,.071,.438,.026,0xe4e0d5);
   if(detail)for(let k=0;k<8;k++)band(trim,0,1,-.47+.13*k,-.455+.13*k,.029,0x692220);
   if(!seven)b.disc(red,loc(s*.731,.55,.013),'z',.042,1,12)
  }
  registration(e,.631);
  b.cylinder(trim,[.435,.238,spec.length/2-.046],'z',.035,.217,14,silver);
  b.disc(trim,[.435,.238,spec.length/2+.065],'z',.028,1,14,deep)
 }
}

function offroad(e){
 const {spec,b,trim,paint,head,red,left,right,front,surface,w,detail,target,bar,Y,deck}=e;
 const loc=(x,y,k=.009)=>surface(x,y,k);
 const strip=(y0,y1,tint,k=.022,u=.99)=>bar(trim,-u,u,y0,y1,k,tint,0,detail?45:24);
 const wall=(y,dy,c)=>strip(y,y+dy,c);
 wall(.35,.211,seal);strip(.339,.379,black,.029);strip(.441,.479,black,.031);
 if(front){
  strip(.631,1.093,deep,.018,.634);
  for(let i=0;i<3;i++){
   strip(.699+.13*i,.749+.13*i,0x939698,.041,.604);
   strip(.734+.13*i,.745+.13*i,chrome,.049,.603)
  }
  for(const s of sides){
   const x=.805*s;
   const lens=(u,v,d)=>loc(x+u/w,.866+v,.039+d);
   b.panel(paint,9,6,(u,v)=>loc(s*mix(.644,.981,u),mix(.625,1.079,v),.023),target);
   projector(b,trim,head,lens,target,.136,detail?2:0);
   b.curve(trim,detail?32:16,u=>lens(.136*Math.cos(u*TAU),.136*Math.sin(u*TAU),.007),.009,5,0x686b71);
   bar(trim,s*.685,s*.921,.651,.706,.039,0x161b23);
   for(let j=0;j<7;j++){
    const u=s*(.693+j*.033);
    bar(head,u,u+.019,.667,.681,.046,0xeaf0ff,0,2)
   }
   bar(s<0?left:right,s*.737,s*.933,.454,.516,.043,0xffd498);
   b.curve(trim,9,t=>deck(s*.668,t,.006),.008,4,0x16191e);
   b.box(trim,loc(s*.691,.421,.047),[.176,.073,.047],.012,null,black,1);
   if(detail)for(let k=0;k<8;k++)bar(trim,s*(.415+k*.046),s*(.425+k*.046),.377,.467,.057,0x373a3d,0,1)
  }
  b.ring(trim,loc(0,.841,.076),'z',.113,.011,24,4,chrome);
  b.disc(trim,loc(0,.841,.068),'z',.104,-1,22,deep);
  for(let i=0;i<3;i++)b.tube(trim,[loc(0,.841,.086),loc(.11*Math.sin(TAU*i/3),.841+.099*Math.cos(TAU*i/3),.086)],.012,5,chrome);
  registration(e,.513,0,.079)
 }else{
  // External spare, latch and asymmetrical licence panel.
  const z=spec.length/2-spec.endBias+.081;
  b.cylinder(trim,[0,1.052,z],'z',.399,.232,detail?40:18,black);
  b.cylinder(trim,[0,1.052,z+.009],'z',.407,.158,detail?46:20,chrome);
  b.cylinder(paint,[0,1.052,z+.11],'z',.379,.062,detail?48:20);
  b.ring(trim,[0,1.052,z+.139],'z',.368,.014,32,5,seal);
  b.ring(trim,[0,1.052,z+.143],'z',.117,.009,30,4,silver);
  for(let i=0;i<3;i++){
   const a=TAU*i/3;
   b.tube(trim,[[0,1.052,z+.147],[.112*Math.sin(a),1.052+.112*Math.cos(a),z+.147]],.01,5,chrome)
  }
  registration(e,.906,-.653,.035);
  for(const s of sides){
   bar(trim,s*.508,s*.914,.457,.603,.041,black);
   bar(red,s*.531,s*.875,.47,.585,.051,0xffc7cf);
   bar(s<0?left:right,s*.759,s*.873,.519,.585,.057,0xffc8ac);
   bar(trim,s*.578,s*.717,.532,.585,.06,0xdddddc)
  }
 }
}
function contemporary(e){
 const {spec,b,trim,head,red,left,right,front,surface,w,detail,target,bar,Y,wall,flank}=e;
 const china=spec.model==='c5',late=spec.model==='camry70',estate=spec.model==='cruiser',compact=spec.model==='lacetti';
 const lensH=estate?.196:china?.066:late?.114:compact?.184:.169;
 const lightY=Y-(front?(china?.052:estate?.119:.091):(estate?.152:.123));
 const span=front?china?.57:estate?.532:late?.414:.421:estate?.416:late?.353:compact?.56:china?.273:.436;
 const LED=late||china||estate;
 const nose=(m,lo,hi,top,bottom,k,c,raise=.025)=>{
  b.panel(m,detail?24:12,4,(u,v)=>{
   const x=2*u-1,d=mix(bottom,top,v);
   return surface(x*d,mix(lo,hi,v)+raise*x*x,k)
  },target,c)
 };
 if(front){
  const lo=estate?.673:china?.333:late?.531:compact?.524:.535;
  const hi=estate?1.011:china?.79:late?.695:compact?.711:.728;
  const upper=china?.64:estate?.582:late?.483:compact?.456:.482;
  const lower=china?.779:estate?.427:late?.312:compact?.33:.379;
  nose(trim,lo-.022,hi+.012,upper+.02,lower+.02,.011,china?0x434751:chrome);
  nose(trim,lo,hi,upper,lower,.021,deep);
  if(china){
   for(let row=0;row<(detail?9:5);row++){
    const n=detail?17:11;
    for(let i=0;i<n;i++){
     const x=((i+.5+(row%2-.5)*.51)/n*2-1)*mix(.746,.596,row/9),y=lo+.019+row*(hi-lo)/(detail?9:5)+x*x*.071;
     const a=detail?.025:.043,k=detail?.021:.033;
     b.face(trim,[surface(x-a,y,.028),surface(x,y+k,.043),surface(x+a,y,.029),surface(x,y-k,.034)],target,(i+row)%3?0x9199a3:0x5b646d)
    }
   }
  }else{
   const count=estate?4:late?2:compact?2:5;
   for(let j=0;j<count;j++){
    const v=(j+.62)/count,mid=mix(lo,hi,v),t=mix(lower,upper,v),h=estate?.041:compact?.017:.009;
    nose(trim,mid-h*.5,mid+h*.5,t,t,.028,estate||compact||j===count-1?chrome:0x5e6670)
   }
   if(detail)for(let k=-7;k<=7;k++){
    const x=k*.124;
    b.panel(trim,1,1,(u,v)=>surface(x*mix(lower,upper,v)+.006*u,mix(lo,hi,v),.024),target,0x373b41)
   }
  }
  if(!china){
   const low=estate?.312:late?.236:.237,high=estate?.482:late?.534:.397;
   const wid=late?.867:estate?.573:compact?.523:.562;
   const t=late?.375:estate?.472:.498;
   nose(trim,low-.021,high+.011,t+.012,wid+.019,.016,late?0x4e5053:seal);
   nose(trim,low,high,t,wid,.025,deep);
   for(let k=0;k<(detail?7:4);k++){
    const f=(k+.5)/(detail?7:4),y=mix(low,high,f),d=mix(wid,t,f)-.016;
    nose(trim,y,y+(late?.012:.008),d,d,.036,late?0x444951:seal)
   }
  }else nose(trim,.222,.292,.78,.853,.016,seal);
  const mid=estate?.846:china?.742:compact?.628:late?.619:.643;
  const nr=estate?.077:late?.057:.048;
  const badge=(m,rx,ry,z,tint)=>{
   b.panel(m,20,1,(u,v)=>surface(rx*Math.cos(TAU*u)*v,mid+ry*Math.sin(TAU*u)*v,z),target,tint)
  };
  if(compact){
   bar(trim,-.123,.123,mid-.023,mid+.023,.043,0xc49b54);
   bar(trim,-.038,.038,mid-.043,mid+.043,.049,0xe6bf70)
  }else{
   badge(trim,nr*1.52,nr,.039,chrome);badge(trim,nr*1.34,nr*.874,.043,0x1e2833);
   b.curve(trim,16,t=>surface(nr*.441*Math.sin(TAU*t),mid+nr*.774*Math.cos(TAU*t),.046),.004,4,chrome);
   b.curve(trim,16,t=>surface(nr*1.07*Math.sin(TAU*t),mid+.014+nr*.343*Math.cos(TAU*t),.046),.004,4,chrome)
  }
  registration(e,estate?.56:china?.481:compact?.452:late?.439:.46,0,.059);
 }else{
  const low=estate?.729:china?.541:.652;
  // Rear closure line, lower crease, appliqué and reflector pockets.
  const crease=estate?.513:china?.471:.434;
  for(const s of sides){
   b.curve(trim,detail?14:7,t=>surface(s*(.636+.061*t),mix(crease,Y+.014,t),.004),.003,4,0x353639);
   b.curve(trim,detail?14:7,t=>surface(s*(.922-.209*t),mix(crease-.025,.274,t),.004),.003,4,0x393a3b);
   b.curve(trim,8,t=>surface(s*mix(.68,.899,t),.326+.013*t,.027),.025,5,0x3e3a39)
  }
  bar(trim,-.64,.64,crease,crease+.007,.006,0x26292a,0,24);
  if(estate)bar(trim,-.726,.726,crease+.02,crease+.042,.011,chrome,0,22);
  registration(e,low,0,.031);
  const barY=lightY-.036;
  bar(trim,-span-.014,span+.014,barY,barY+(estate?.079:.032),.016,chrome);
  if(china||late)bar(red,-.887,.887,lightY-.025,lightY+.019,.026,0xd66a76);
  if(!china)b.ring(trim,surface(0,lightY+.034,.028),'z',.04,.005,16,4,chrome);
  for(const s of sides){
   if(!china){
    const zz=spec.length*.5-.087;
    b.cylinder(trim,[s*.541,.221,zz],'z',.044,.18,12,chrome);
    b.disc(trim,[s*.541,.221,zz+.091],'z',.035,1,10,deep)
   }
   bar(red,s*.698,s*.878,.334,.365,.023,0xc57b79,.011,5)
  }
 }

 for(const s of sides){
  const turn=s<0?left:right;
  const centre=u=>lightY+(front?.026:.012)*u+(late?.053:china?.059:estate?.027:compact?.063:.056)*u*u-(front?0:.018)*Math.sin(u*PI);
  const hh=u=>lensH*(estate?1:china?(.62+.52*u):.613+.443*Math.sin(u*PI)+.123*u);
  const lens=(u,v,k=.024)=>surface(s*mix(span,1,u>.84?1-.16*((1-u)/.16)**1.85:u),centre(u)+v*hh(u),k);
  const area=(m,a,b1,c,d,k,tint)=>{
   b.panel(m,detail?17:8,3,(u,v)=>lens(mix(a,b1,u),mix(c,d,v),k),target,tint)
  };
  area(trim,-.017,1,-.557,.535,.018,black);
  area(trim,.009,.998,-.485,.479,.023,front?(LED?0x343b42:silver):0x832029);
  if(front){
   if(!china){
    for(let i=0;i<2;i++){
     const u=i?.644:.343;
     const radius=(i?.292:.394)*lensH*(estate?.913:1);
     projector(b,trim,head,(a,v,k)=>lens(u+a/(w*(.995-span)),(v-.006)/hh(u),.032+k),target,radius,detail?2:0)
    }
   }else{
    const x=s*.808;
    bar(trim,x-.127,x+.127,.476,.72,.022,0x1e252e);
    for(const k of [-1,1])projector(b,trim,head,(u,v,d)=>surface(x+u/w,.592+.064*k+v,.039+d),target,.049,detail?2:0)
   }
   if(LED){
    area(head,.012,.961,china?-.094:-.44,china?.207:-.332,.046,0xeaf0ff);
    if(estate)area(head,.079,.559,.331,.428,.044,0xf5ebde)
   }
   area(turn,.816,.993,-.273,.274,.04,0xffd999);
   if(!china){
    const y=estate?.467:late?.292:.347,x=s*(late?.807:.747);
    bar(trim,x-.117,x+.124,y-.069,y+.061,.017,black);
    projector(b,trim,head,(u,v,d)=>surface(x+u/w,y+v,.032+d),target,.046,detail?1:0);
    bar(trim,x-.11,x+.127,y-.083,y-.064,.026,chrome)
   }
  }else{
   area(red,.02,.993,-.464,.439,.029,0xfbaeb4);
   area(trim,.034,.426,-.207,.099,.034,0xe9e9de);
   area(turn,.461,.914,-.175,.107,.04,0xffe6da);
   if(LED){
    for(let line=0;line<(estate?3:2);line++){
     b.curve(red,detail?14:7,t=>lens(.017+t*.953,.342-line*.139-.268*smooth(.691,.931,t),.044),.0068,4,0xffe0d5)
    }
   }
   if(detail)for(let k=0;k<8;k++)area(trim,.524,.972,k*.112-.434,k*.112-.406,.047,0x852427)
  }
  const len=front?(late?.266:china?.103:.23):(china?.346:estate?.296:.245);
  const wrap=(mat,low,high,k,col)=>{
   b.panel(mat,detail?9:4,2,(u,v)=>{
    const z=wall+(front?1:-1)*u*len;
    const y=centre(1)+mix(low,high,v)*hh(1)*(1-.809*u)+.016*u;
    return flank(s,z,y,k)
   },[s,0,0],col)
  };
  wrap(trim,-.49,.518,.009,black);wrap(front?trim:red,-.431,.448,.012,front?0x4c5860:0xc9a3a2);wrap(turn,-.23,-.051,.017,0xecd99d)
 }
}
export function localEnd(e){
 if(e.spec.classic)classicFascia(e);
 else if(e.spec.boxy)offroad(e);
 else contemporary(e)
}
