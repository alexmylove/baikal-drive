// Baikalskaya 174A and 176. The former generic facade at 5358 m is
// another property. Use the actual OSM outlines next to the outbound stop.
import {ShapeUtils,Vector2,Vector3,Matrix4,Float32BufferAttribute} from 'three';
import {at,axis,boardTexture,roadSign} from './mesh.js';
const ivory=0xe5e5dc,grey=0xa7a9a3,steel=0x414c57,gold=0xd7bf7d;
const pane=[0x657887,0x8398a1,0x6e828c,0x566878,0x879ca7,0x7e9092];
const snow=0xe0e5ec;
function panel(S,p,x,y,z,w,h,c){
 const a=x-w/2,l=x+w/2;
 S.quad(at(p,a,y,z),at(p,l,y,z),at(p,l,y+h,z),at(p,a,y+h,z),c)
}
function tag(g,p,x,y,z,w,h,c,ink,name,sub='',endCard=false){
 const tex=boardTexture(768,144,(ctx,W,H)=>{
  ctx.fillStyle=c;ctx.fillRect(0,0,W,H);
  ctx.textAlign='center';ctx.fillStyle=ink;ctx.font='bold '+(sub?'83px':'103px')+' Arial';
  ctx.fillText(name,W*.5,sub?85:108,W-42);
  if(sub){ctx.font='bold 33px Arial';ctx.fillText(sub,W*.5,127,W-50)}
  if(endCard)lakeSlide(ctx)
 });
 return roadSign(g,p,x,y,z,w,h,tex)
}
// A fictional, independently drawn civic slide; no operator logo or real ad.
// The first 120 px of the existing shop texture contain only background.
function lakeSlide(c){
 c.save();c.translate(4,23);c.beginPath();c.rect(0,0,110,90);c.clip();
 const sky=c.createLinearGradient(0,0,0,90);sky.addColorStop(0,'#223e67');sky.addColorStop(.63,'#e5a588');sky.addColorStop(1,'#8dbbc7');
 c.fillStyle=sky;c.fillRect(0,0,110,90);
 c.fillStyle='#ffe4b2';c.beginPath();c.arc(85,25,8,0,Math.PI*2);c.fill();
 const shape=(pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()};
 shape([[0,45],[11,42],[23,46],[37,39],[52,42],[68,37],[78,40],[92,34],[110,41],[110,90],[0,90]],'#586b81');
 shape([[0,48],[20,46],[39,47],[55,45],[76,46],[96,43],[110,44],[110,90],[0,90]],'#719ca7');
 shape([[0,50],[15,48],[38,50],[61,49],[80,50],[110,47],[110,90],[0,90]],'#294b60');
 c.fillStyle='#feefcf';c.textAlign='left';c.textBaseline='alphabetic';c.font='bold 19px Arial, sans-serif';c.fillText('БАЙКАЛ',8,72,94);
 c.font='bold 7px Arial, sans-serif';c.fillText('БЕРЕГИТЕ ОЗЕРО',9,82,94);c.restore()
}
// Merge the end-wall display into the adjacent shop sign's existing material
// and draw call. The old dark matrix remains visible when broadcasting stops.
function fitEnd(g,shop,end){
 const geo=shop.geometry,pos=[],norm=[],uv=[],idx=[];
 const T=(u,v)=>[(u/768-.5)*7.315,(.5-v/144)*.942,0];
 function quad(points,n,u0,v0,u1,v1){
  const k=pos.length/3;for(const p of points){pos.push(...p);norm.push(...n)}
  uv.push(u0/768,1-v0/144,u1/768,1-v0/144,u0/768,1-v1/144,u1/768,1-v1/144);
  idx.push(k,k+2,k+1,k+2,k+3,k+1)
 }
 // Preserve the shop's uninterrupted flat backing; the title uses its original
 // UVs and backing colour. Sample the blank gutter for the leftmost part.
 quad([T(0,0),T(128,0),T(0,144),T(128,144)],[0,0,1],132,0,132,144);
 quad([T(128,0),T(768,0),T(128,144),T(768,144)],[0,0,1],128,0,768,144);
 shop.updateMatrix();
 const inverse=new Matrix4().copy(shop.matrix).invert();
 const corner=(u,h)=>new Vector3(...at(end,u,h,-.319)).applyMatrix4(inverse).toArray();
 const n=new Vector3(-end.fx,0,-end.fz).transformDirection(inverse).toArray();
 quad([corner(-5.25,11.71),corner(5.25,11.71),corner(-5.25,3.13),corner(5.25,3.13)],n,4.5,23.5,113.5,112.5);
 for(const [name,a,n] of [['position',pos,3],['normal',norm,3],['uv',uv,2]])
  geo.setAttribute(name,new Float32BufferAttribute(a,n));
 geo.setIndex(idx);geo.computeBoundingSphere();geo.computeBoundingBox();
 const prev=g.userData.clock;let last;
 const set=minute=>{
  const active=minute>=360&&minute<1380;
  if(active!==last){geo.setDrawRange(0,active?18:12);last=active}
 };
 g.userData.clock=minute=>{prev?.(minute);set(minute)};set(615)
}
function classroom(S,p,x,y,w,h,i,detail){
 const tint=pane[i%6];
 panel(S,p,x,y,-.084,w+.206,h+.174,0x837e72);
 panel(S,p,x,y+.048,-.096,w+.109,h+.114,0xe6e9e3);
 panel(S,p,x,y+.108,-.101,w,h-.024,tint);
 if(!detail)return;
 panel(S,p,x,y+h*.72,-.119,w,.059,ivory);
 for(let j of [-1,1])panel(S,p,x+w*j*.164,y+.082,-.124,.055,h+.034,ivory);
 if(i%4===0)panel(S,p,x-w*.329,y+.138,-.117,w*.265,h*.619,0x9daca9);
 S.box(p,x,y,-.13,w+.29,.061,.148,0xccd3ca);
 S.box(p,x,y+h+.135,-.105,w+.243,.053,.084,0x75736a)
}
function facade(b,g,p,w,i,main,winter){
 const S=b.solid,height=11.988,front=i===1;
 S.box(p,0,-5,.073,w+.078,5+height,.183,ivory);
 S.box(p,0,-5,.031,w+.053,5.682,.192,0x655e53);
 if(main)panel(S,p,0,.682,-.055,w,3.858,gold);
 S.box(p,0,height-.139,.029,w+.392,.192,.446,winter?snow:steel);
 // Joint lines on the street elevation, façades in the courtyard keep
 // the same openings with fewer repeated strips.
 if(main){
  for(let j=1,n=Math.round(w/.782);j<n;j++)panel(S,p,w*(j/n-.5),.714,-.066,.014,height-.802,grey);
  for(let j=0;j<16;j++)panel(S,p,0,.717+j*.72,-.068,w,.016,grey);
 }
 const n=front?13:Math.max(2,Math.round(w/3.046));
 const pitch=(w-1.271)/n;
 for(let j=0;j<n;j++){
  const x=pitch*(j-(n-1)*.5);
  for(let f=0;f<3;f++){
   const H=1.42+f*3.552;
   if(front&&!f&&Math.abs(j-6)<2)continue;
   classroom(S,p,x,H,Math.min(1.676,pitch-.533),f===2?2.435:1.939,i+f*23+3*j,front||i===2||i===3);
  }
 }
 if(!front)return;
 const clay=0xb99b7e;
 S.box(p,0,.568,-.168,8.64,3.97,.206,clay);
 for(let side of [-1,1]){
  classroom(S,axis(...at(p,0,0,-.237),p.h),2.98*side,1.747,1.724,1.891,3,true);
  S.box(p,side*4.276,.646,-.19,.23,3.871,.51,0x987e65);
  S.box(p,side*1.858,.724,-.222,.293,3.782,.496,0x978369);
  S.box(p,side*.721,1.024,-.309,1.416,2.935,.085,0xe6e5dc);
  panel(S,p,side*.71,3.191,-.365,1.228,.585,0x5d6869);
  S.box(p,side*.086,1.993,-.391,.046,.388,.052,steel);
  for(const k of [-1,1])S.box(p,side*3.12+k*.818,1.25,-.306,.168,.217,.032,0xb76954)
 }
 // The left pier carries the red school plaque. Two clerestory
 // panes above the white doors sit behind the edge of the canopy.
 for(const side of [-1,1]){
  panel(S,p,side*.71,3.187,-.368,.043,.583,ivory);
  panel(S,p,side*.71,1.083,-.369,1.221,.056,grey);
  panel(S,p,side*.71,2.958,-.369,1.221,.038,grey);
  for(let j=1;j<=4;j++)panel(S,p,side*3.822,-.192+j*.318,-1.724,.413,.023,0x776358)
 }
 S.box(p,0,4.282,-.992,11.742,.192,2.321,winter?snow:0x53585e);
 panel(S,p,0,4.302,-2.163,11.701,.107,0x868788);
 for(let j=0;j<6;j++){
  S.box(p,0,-.471,-.349-j*.259,7.487-j*.054,1.496-j*.168,.268,0x948276);
  S.contact?.stepTop(S)
 }
 for(const side of [-1,1]){
  S.box(p,side*3.822,-.72,-.913,.421,2.064,1.595,0x907b68);
  S.contact?.box(...at(p,side*3.822,-.72,-.913),p.h,.421,1.595,2.064,'school-stair');
  S.box(p,side*3.822,1.345,-.913,.453,.061,1.636,winter?snow:0xb29c85)
 }
 // School 39 entrance: paired red diamond inlays low in the stone
 // between the doors and jambs, transom over the white double doors,
 // and a slim safety railing silhouetted against the roof (school portrait).
 for(const side of [-1,1])for(const shift of [-.60,.60]){
  const X=side*3.04+shift,Y=1.285,d=-.331;
  S.quad(at(p,X,Y-.145,d),at(p,X+.144,Y,d),at(p,X,Y+.145,d),at(p,X-.144,Y,d),0xb87965,undefined,[-p.fx,0,-p.fz])
 }
 const W=w-.22;
 for(const dh of [.194,.57]){
  panel(S,p,0,height+dh,.15,W,.034,0x69716e)
 }
 for(let j=0,n=Math.ceil(W/3.15);j<=n;j++)
  panel(S,p,-W/2+j*W/n,height+.046,.158,.036,.566,0x69716e);
 panel(S,p,0,3.728,-.371,2.89,.38,0x718078);
 for(const u of [-.72,0,.72])panel(S,p,u,3.733,-.38,.049,.373,ivory);
 tag(g,p,-1.847,2.935,-.486,.897,.576,'#8d2f26','#fff1d3','ШКОЛА № 39');
 tag(g,p,-w*.5+1.124,3.744,-.177,1.807,.412,'#245f93','#f6f4ee','БАЙКАЛЬСКАЯ  176')
}

function retail(b,g,p,w,i,winter){
 const S=b.solid,front=i===0,dark=0x343b42;let shop;
 S.box(p,0,-2.34,.114,w+.068,6.813,.266,0xc7c3b7);
 S.box(p,0,-.82,.041,w+.153,1.23,.182,0x645e57);
 S.box(p,0,4.261,0,w+.339,.188,.38,winter?snow:0x687075);
 if(!front){
  if(i!==2)for(let j=0,n=Math.ceil(w/1.352);j<n;j++)panel(S,p,w*(j/n-.5),.437,-.038,.023,3.85,grey);
  if(i!==2)for(let j=0;j<3;j++){
   const x=(j-1)*2.54;
   S.box(p,x,.704,-.047,2.491,2.131,.103,steel);
   panel(S,p,x,.795,-.137,2.337,1.934,pane[j]);
   S.box(p,x,.773,-.133,.065,2.013,.095,grey);
  }
  return
 }
 // The former door showroom moved to Versailles. Keep the address and
 // street glazing without attributing the space to another tenant.
 for(let side of [-1,1]){
  const west=side>0,color=west?0x646868:0x587469,X=side*w*.25;
  S.box(p,X,3.129,-.179,w*.498,1.037,.279,color);
  S.box(p,X,3.021,-.285,w*.501,.116,.519,winter?snow:west?0x94948c:0xe1b268);
  if(west){
   panel(S,p,X,3.252,-.331,w*.484,.799,0xb9b9b0);
   for(let k=-3;k<=3;k++)panel(S,p,X+k*w*.063,3.253,-.343,.021,.798,0x898e8e);
   tag(g,p,w*.5-1.43,3.625,-.355,2.185,.455,'#245682','#fffef9','БАЙКАЛЬСКАЯ  174А')
  }else shop=tag(g,p,X,3.668,-.342,7.315,.942,'#587469','#f5f4eb','ЗОО LOVE','ЗООТОВАРЫ',true);
  for(let j=-2;j<=2;j++){
   const x=X+j*(w/10-.027),entry=j===side;
   const h=entry?.118:.438;
   S.box(p,x,h,-.042,w/10-.079,3.117-h,.192,steel);
   panel(S,p,x,h+.064,-.159,w/10-.202,2.931-h,pane[entry?3:j+2]);
   S.box(p,x,h+.068,-.167,.073,2.958-h,.057,grey);
   S.box(p,x,2.436,-.164,w/10-.061,.067,.058,grey);
   if(entry){
    for(const k of [-1,1])S.box(p,x+k*.161,.948,-.244,.052,.47,.051,ivory);
    S.box(p,x,2.785,-.449,2.838,.139,.997,winter?snow:steel);
    b.bulbs?.push([...at(p,x,2.766,-.744),true,2.655])
   }else if(west){
    // Reflect the pale upper lights against the darker display bays.
    panel(S,p,x,2.516,-.182,w/10-.206,.448,pane[(j+5)%6]);
    for(const dir of [-1,1]){
     const u=x+dir*w*.024;
     panel(S,p,u,.524,-.181,w*.044,1.792,[0x465664,0x606e78,0x516473][(j+4+dir)%3]);
     panel(S,p,u,.56,-.196,w*.044,.093,0xb3b3ab)
    }
   }else{
    for(let k=0;k<3;k++){
     S.box(p,x,.794+.51*k,-.179,2.359,.078,.053,grey);
     for(let l=-2;l<=2;l++)panel(S,p,x+l*.418,.887+k*.51,-.207,.336,.248+(l+2)*.028,[0xdab37b,0xa8715d,0x9eaa91,0x879fad][(k+j+l+4)%4])
    }
   }
  }
 }
 for(let k of [-1,0,1])S.box(p,k*(w*.5-.11),.037,-.166,.211,4.198,.297,dark);
 return shop
}
// Baikalskaya 174A: Kineskop's current inventory lists the LED wall as
// 10.56 x 8.64 m; DOOH S002A (26 June 2026) and T-19's reverse view show
// the same tall rectangular end and red/grey glazed long street elevation.
// The original single-storey shell omitted two floors. Keep the whole
// surveyed plan, ground-floor shops and passage/contacts. No copied ad.
const retailTop=12.02;
function retailUpper(b,p,w,i,winter){
 const S=b.solid,maroon=0x6d3942,frame=0x738487,glass=0x526c78,ink=0x29353a;
 S.box(p,0,4.423,.086,w+.066,retailTop-4.423,.231,i===2?0xa4a09a:maroon);
 S.box(p,0,retailTop-.14,.036,w+.24,.192,.36,winter?snow:0x5d4142);
 const glazing=(x,y,W,h,n,m,zOffset=0)=>{
  panel(S,p,x,y,-.066+zOffset,W,h,frame);
  const a=W/n,z=h/m;
  for(let j=0;j<n;j++)for(let k=0;k<m;k++){
   const u=x+(j+.5-n/2)*a,Y=y+k*z;
   panel(S,p,u,Y+.033,-.086+zOffset,a-.066,z-.062,[glass,0x70909b,0x63828c,0x425964][(j+2*k)%4])
  }
 };
 if(i===1){
  const W=10.56,H=8.64,y=3.10;
  // Media wall faces towards the downstream bus shelter, on the mapped
  // short end. The blank neutral LED matrix is not a real advert.
  S.box(p,0,y-.06,-.13,W+.16,H+.12,.26,0x292c2e);
  S.box(p,0,y,-.277,W,H,.025,ink);
  for(let j=1;j<8;j++)panel(S,p,W*(j/8-.5),y+.015,-.292,.014,H-.03,0x353d40);
  for(let j=1;j<6;j++)panel(S,p,0,y+H*j/6,-.294,W-.028,.014,0x343b3e);
 }else if(i===0){
  // Wide upper strip and tall glazed corner stack. The central red
  // cladding surrounds a continuous glass bank rather than a generic
  // repetition of square apartment windows.
  const corner=3.58,c=-w*.5+.35+corner*.5;
  glazing(c,4.56,corner,7.03,4,7);
  const upperW=w-corner-.75;
  glazing(-w*.5+corner+.38+upperW/2,9.58,upperW,2.0,Math.ceil(upperW/.97),2);
  const middleW=w*.46;
  S.box(p,-w*.16,4.47,-.028,middleW+.48,4.35,.18,0x9ca5a3);
  glazing(-w*.16,4.77,middleW,3.8,Math.ceil(middleW/.93),3,-.105);
  panel(S,p,0,8.94,-.109,w-.66,.19,0x583039);
  // The documented frontage is dark red around the glazing; nothing
  // outside these panels adds new lighting, textures or draw calls.
  panel(S,p,w*.5-.34,4.43,-.068,.43,7.18,maroon);
 }
}
export function tsimlyanskayaPlot(world,b,g,id,ps){
 const school=id===80579494;
 if(!school&&id!==805927662)return false;
 const y=world.route.at(school?5843:5752).y+(school?.079:.03),S=b.solid;
 const points=ps.map(([x,z])=>new Vector2(x,z)),flip=ShapeUtils.area(points)>0?Math.PI:0;
 let shop,end;
 for(let j=0;j<ps.length;j++){
  const [x,z]=ps[j],[u,v]=ps[(j+1)%ps.length],w=Math.hypot(x-u,v-z);
  const p=axis((x+u)/2,y,(z+v)/2,Math.atan2(v-z,u-x)+flip);
  if(school)facade(b,g,p,w,j,j<4,world.winter);
  else {const sign=retail(b,g,p,w,j,world.winter);if(sign)shop=sign;if(j===1)end=p;retailUpper(b,p,w,j,world.winter)}
 }
 if(shop&&end)fitEnd(g,shop,end);
 const height=y+(school?11.923:retailTop);
 for(const t of ShapeUtils.triangulateShape(points,[])){
  const [a,c,d]=t.map(i=>[ps[i][0],height,ps[i][1]]);
  S.tri(a,d,c,world.winter?snow:0x676869)
 }
 return true
}

// OSM pitch 1333214892 (soccer) and running track 1333214893. A low
// retaining edge takes up the difference to the coarser surrounding DEM.
export function schoolGrounds(world,b,tree,random){
 const S=b.solid,M=b.metal,r=world.route,ice=world.winter;
 const pts=[[-15793.7,-12332.27],[-15775.42,-12320.82],[-15793.77,-12289.59],[-15812.22,-12300.61]];
 const track=[[-15827.26,-12278.99],[-15797.7,-12331.3],[-15793.86,-12333.07],[-15789.26,-12333.29],
  [-15775.26,-12324.06],[-15774.01,-12321.32],[-15774.41,-12315.66],[-15801.36,-12268.75],
  [-15803.5,-12265.03],[-15806.32,-12262.68],[-15810.58,-12262.28],[-15826.35,-12272.24],[-15827.54,-12274.76]];
 const alt=(x,z)=>23.958-.0197*((x-pts[0][0])*(-.499)+(z-pts[0][1])*.867);
 const q=(x,z,h=0)=>[x,alt(x,z)+h,z];
 const along=(a,c,t)=>a.map((u,i)=>u+t*(c[i]-u));
 const position=(u,v,h=0)=>q(...along(along(pts[0],pts[1],u),along(pts[3],pts[2],u),v),h);
 const paint=(a,c,u,v,color,collide=false)=>{
  if((c[0]-a[0])*(v[2]-a[2])>(c[2]-a[2])*(v[0]-a[0]))S.quad(a,v,u,c,color);
  else S.quad(a,c,u,v,color);
  if(collide)S.contact?.walkQuad(S)
 };
 const stroke=(a,c,width,col,h=0)=>{
  const length=Math.hypot(a[0]-c[0],a[2]-c[2]),x=(a[2]-c[2])*width/length*.5,z=(c[0]-a[0])*width/length*.5;
  const corner=(p,k)=>[p[0]+x*k,p[1]+h,p[2]+k*z];
  paint(corner(a,-1),corner(c,-1),corner(c,1),corner(a,1),col);
 };
 function lip(a,c){
  const end=p=>[p[0],Math.min(p[1],world.ground(p[0],p[2]))-.47,p[2]];
  if(Math.hypot(a[0]-c[0],a[2]-c[2])>3.4){const m=along(a,c,.5);lip(a,m);lip(m,c);return}
  const A=end(a),C=end(c);
  S.quad(a,c,C,A,0x736d60);S.quad(A,C,c,a,0x888378);
  if(Math.max(a[1]-A[1],c[1]-C[1])>1.04)S.contact?.edge(A,C,.037,Math.min(a[1]-A[1],c[1]-C[1])-.12,'track-apron')
 }
 for(let j=0;j<12;j++){
  const a=j/12,c=(j+1)/12;
  paint(position(0,a),position(1,a),position(1,c),position(0,c),ice?0xdcdfdf:j%2?0x719059:0x688354,true);
  for(const x of [0,1])lip(position(x,a),position(x,c));
 }
 for(let t of [0,1])lip(position(0,t),position(1,t));
 if(!ice){
  for(const j of [.03,.97])stroke(position(j,.022),position(j,.978),.11,ivory,.023);
  for(const j of [.022,.5,.978])stroke(position(.03,j),position(.97,j),.11,ivory,.023);
  const pt=t=>position(.5+.136*Math.cos(t),.5+.081*Math.sin(t));
  for(let k=0;k<24;k++)stroke(pt(k*Math.PI/12),pt((k+1)*Math.PI/12),.099,ivory,.023)
 }
 for(const end of [0,1]){
  const t=end?.978:.022,sky=v=>position(v,t,2);
  for(const x of [.43,.57])M.rod(position(x,t),sky(x),.057,ivory,5);
  M.rod(sky(.43),sky(.57),.053,ivory,5);
  // Ball stops behind the goals, preserving the clear side paths.
  const a=position(.008,end),c=position(.992,end);
  S.contact?.edge(a,c,.049,3.42,'school-net');
  for(let j=0;j<=54;j++){
   const x=.008+j*.984/54;
   M.rod(position(x,end),position(x,end,3.42),j%9?.007:.048,0x385650,4);
  }
  for(let j=1;j<=17;j++)M.rod(position(.008,end,.201*j),position(.992,end,.201*j),j===17?.046:.007,0x395950,4)
 }
 const edge=(i,offset)=>{
  const n=track.length,[x,z]=track[i%n],a=track[(i+n-1)%n],c=track[(i+1)%n];
  const angle=(x,z)=>Math.atan2(z,x),h=angle(c[0]-x,c[1]-z),k=angle(x-a[0],z-a[1]);
  const mid=h+.5*Math.atan2(Math.sin(k-h),Math.cos(k-h)),d=offset/Math.max(.68,Math.cos(h-mid));
  return q(x+Math.sin(mid)*d,z-Math.cos(mid)*d,-.027)
 };
 for(let i=0;i<track.length;i++){
  const a=edge(i,-.769),c=edge(i+1,-.769),u=edge(i+1,.769),v=edge(i,.769);
  paint(a,c,u,v,ice?0xcdd5dc:0xb36956,true);
  lip(a,c);lip(u,v);
  if(!ice)stroke(edge(i,.696),edge(i+1,.696),.086,ivory,.019)
 }

 // Paved approach to the entrance, with an opening at the gate. The
 // OSM footways (1496414286 and 1493078517) stay outside the playing field.
 const entry=(s,d)=>{
  const a=r.at(s,d),u=Math.min(1,Math.max(0,(d-11.95)/14.47));
  return [a.x,(a.y+.139)*(1-u)+(r.at(5843).y+.086)*u,a.z]
 };
 const paving=ice?snow:0xb5a895;
 for(const [s,w] of [[5810.11,1.447],[5842.98,3.327]]){
  for(let i=0;i<4;i++){
   const d=9.135+i*.705,e=d+.705;
   paint(entry(s-w,d),entry(s+w,d),entry(s+w,e),entry(s-w,e),paving,true)
  }
 }
 for(let i=0;i<9;i++){
  const d=11.955+i*1.855,e=d+1.855,x=5842.98;
  paint(entry(x-3.327,d),entry(x+3.327,d),entry(x+3.327,e),entry(x-3.327,e),paving,true);
  if(i>1)for(const k of [-1,1]){
   const a=entry(x+3.338*k,d),c=entry(x+3.338*k,e);
   const foot=p=>[p[0],p[1]-.587,p[2]];
   S.quad(a,c,foot(c),foot(a),0x8c847b);
   S.quad(c,a,foot(a),foot(c),0x807971)
  }
 }
 const link=(s,d,dy)=>{
  const a=r.at(s,d);
  return [a.x,world.ground(a.x,a.z)+dy,a.z]
 };
 for(const [lo,hi,d] of [[5774.59,5807.16,27.675],[5814.5,5839.23,18.848],[5846.74,5862.16,18.848]]){
  const n=Math.ceil((hi-lo)/2.583),h=lo<5800?1.428:1.637;
  for(let j=0;j<n;j++){
   const a=lo+(hi-lo)*j/n,c=lo+(hi-lo)*(j+1)/n;
   const y=link(a,d,-.041),z=link(c,d,-.041);
   S.contact?.edge(y,z,.063,h+.06,'school-fence');
   for(let k=0;k<11;k++){
    const p=along(y,z,k/11),v=k===0;
    S.rod(p,[p[0],p[1]+h+(v?.093:0),p[2]],v?.054:.014,v?steel:0x3f535b,4)
   }
   const rod=(u,t)=>[u[0],u[1]+h*t,u[2]];
   for(const t of [.156,.888,.989])M.rod(rod(y,t),rod(z,t),.019,steel,4)
  }
  S.rod(link(hi,d,-.074),link(hi,d,h+.051),.051,steel,4);
 }
 for(const [s,d,h,t] of [[5776,17.151,6.54,1],[5783,19.25,6.48,1],[5796.53,17.19,7.45,3],[5802.417,18.11,5.82,1],[5819.6,20.664,7.36,1],[5826,22.47,7.41,1],[5859.471,21,6.461,3],[5871.271,25.61,9.951,1]]){
  tree(b,link(s,d,-.186),h,t,random,true,ice)
 }
}
