import {shoreMeadow} from './shore-meadow.js';
import {forecourt} from './port-forecourt.js';
import {verges,finishStreet,skin,sheetMetal,pier,fittings} from './port-frontage.js';
// Gorkogo 121–125. Small fittings use the sector's existing materials.
// Only structural contacts, never a collider per spindle or mural stroke.
import {axis,at,normal,Batch} from './mesh.js';
import {rng} from './route.js';
import {approach} from './port-road.js';
import {birch,bush} from './verge.js';

const iron=0x26272c,zinc=0x777a76,cream=0xe7e4dc,ice=0xe8ecf1,red=0xb13628,blue=0x2071aa;
export function courtyard(world,b,g,ground){
 const R=world.route,S=b.solid,M=b.metal,snow=world.winter,random=rng(125121);
 const place=(x,z,h=0)=>axis(x,ground(x,z),z,h);
 function road(m,d,main=false){
  const q=main?R.at(m,d):approach(R,72000+m);
  return main?place(q.x,q.z,q.h):place(q.x+d*Math.cos(q.h),q.z+d*Math.sin(q.h),q.h)
 }
 const offset=(q,d,s,a=0)=>{const [x,,z]=at(q,d,0,s);return place(x,z,q.h+a)};
 const plain=(p,a,c,l,h,color,f=0)=>S.quad(p(a,l,f),p(c,l,f),p(c,h,f),p(a,h,f),color,undefined,null,.84);
 function span(a,c){
  const dx=c.x-a.x,dz=c.z-a.z,w=Math.hypot(dx,dz),q=axis((a.x+c.x)/2,(a.y+c.y)/2,(a.z+c.z)/2,Math.atan2(dz,dx));
  const p=(x,y,f=0)=>at(q,x,y+x*(c.y-a.y)/w,f);
  return {w,p,q}
 }
 function band(p,x,y,u,v,size,color,f=0){
  const r=size*.5/Math.hypot(x-u,y-v),a=(v-y)*r,c=(x-u)*r;
  S.quad(p(x+a,y+c,f),p(u+a,v+c,f),p(u-a,v-c,f),p(x-a,y-c,f),color)
 }
 function wall(A,C,style='wood',tint=0x776151){
  const rail=style==='iron',metal=style==='sheet',height=rail?1.32:metal?1.85:1.04;
  const n=Math.ceil(Math.hypot(C.x-A.x,C.z-A.z)/(rail?3.05:2.56));
  let a=A;
  for(let i=1;i<=n;i++){
   const c=place(A.x+(C.x-A.x)*i/n,A.z+(C.z-A.z)*i/n),{p,w,q}=span(a,c),l=w/2;
   S.contact?.edge(at(a),at(c),rail?.19:.075,height,'port-fence-'+(rail?'vera':style));
   if(rail){
    const L=l-.174;
    for(const x of (i===1?[-l,l]:[l])){
     const col=(d,h,f)=>p(x+d,h,f);
     S.box(q,x,-.18+x*(c.y-a.y)/w,0,.38,1.53,.39,0x8c8275);
     pier(S,p,x,1.289,.385);
     const z=.231;
     for(let k=1;k<=8;k++)plain(col,-.19,.19,k*.155,k*.155+.019,0x544e46,.201);
     S.box(q,x,1.299+x*(c.y-a.y)/w,0,.431,.071,.431,snow?ice:zinc);
     for(const u of [-1,1]){
      band(col,u*.182,1.38,u*.182,1.714,.053,cream,z);
      band(col,u*.182,1.38,-u*.182,1.714,.045,cream,z)
     }
     plain(col,-.216,.216,1.68,1.744,cream,z)
    }
    for(const f of [-.135,.135])plain(p,-L,L,-.193,.29,0x8d8377,f);
    S.quad(p(-L,.29,-.135),p(-L,.29,.135),p(L,.29,.135),p(L,.29,-.135),snow?ice:0xaba598);
    for(const h of [.31,.562,1.205])plain(p,-L,L,h,h+.047,iron);
    const N=Math.ceil(w/.207);
    for(let k=0;k<N;k++){
     const x=-L+k*2*L/N;
     plain(p,x,x+.032,.29,1.23,iron);
     if(k%2===0&&k+2<=N)for(const y of [.34,.556])band(p,x,y,x+4*L/N,.896-y,.026,iron)
    }
   }else{
    S.box(q,-l,(a.y-c.y)/2-.18,0,.113,height+.24,.104,0x574b42);
    if(!metal)for(const h of [.25,.78])plain(p,-l,l,h,h+.087,0x4e3f36,-.036);
    if(metal){
     const reverse=A.x>22594;
     sheetMetal(S,(u,y,f)=>p(w*u-l,y,reverse?-f:f),tint,height,i,false,i===1&&reverse);
     a=c;continue
    }
    const count=Math.ceil(w/.162);
    for(let j=0;j<count;j++){
     const x=-l+w*j/count,u=x+w*.66/count;
     const h=height-.065*random();
     S.quad(p(u,-.089),p(u,-.089,-.052),p(u,h,-.052),p(u,h),0x4f4139);
     if(!world.mobile)S.quad(p(x,h),p(u,h),p(u,h,-.052),p(x,h,-.052),0x857162);
     S.quad(p(x,-.084),p(u,-.084),p(u,h),p(x,h),tint,undefined,null,.54+random()*.42);
     if(style==='garden')S.tri(p(x,h),p(u,h),p((x+u)/2,h+.087),tint)
    }
   }
   a=c
  }
 }
 // The low pickets turn up the side street. Leave the gate to the yard open.
 const corner=road(9,-6.42);
 wall(road(71974.8,-14.77,true),corner);
 wall(corner,road(28,-6.61));
 wall(road(29.3,-6.6),road(38.1,-6.45));
 wall(road(38.1,-6.45),road(44,-6.35),'garden',0xa3754b);
 wall(road(44,-6.35),place(22599.27,34065.11),'garden',0x946035);
 wall(road(29,-17),road(42,-17),'sheet',0x386962);
 wall(road(17.6,4.78),road(43.95,4.59),'iron');
 // Bevel the corner between tangents. Keep both service entrances open.
 const arc=[road(43.95,4.59),road(48,4.56),road(52,4.8),road(57,4.7),road(79,4.56),road(86,4.81)];
 for(let i=1;i<arc.length;i++)wall(arc[i-1],arc[i],'iron');
 wall(road(86,4.81),road(87.8,8.7),'iron');
 for(let m=18;m<78;m+=2){
  const q=road(m,3.905);
  if(m<=30){
   S.contact?.circle(...at(q),.209,.683,'vera-bollard');
   S.rod(at(q,0,-.116),at(q,0,.659),.209,0x64615c,8,.159);
   S.rod(at(q,0,.655),at(q,0,.685),.16,snow?ice:0x848078,8,.142)
  }else if(m<44||m>=56&&m<=64){
   S.contact?.circle(...at(q),.228,.247,'vera-bollard');
   S.rod(at(q,0,-.117),at(q,0,.046),.221,0x716c62,8,.228);
   S.rod(at(q,0,.046),at(q,0,.182),.228,0x7d7a71,8,.191);
   S.rod(at(q,0,.182),at(q,0,.253),.191,snow?ice:0x87847a,8,.058)
  }
  const a=road(m,4.24),c=road(m+2,4.24);
  M.rod(at(a,0,.129),at(c,0,.129),.088,snow?ice:0xbbb8b1,4)
 }
 // Flower tubs in the crushed stone apron by no.121, before the traffic pole.
 for(let i=0;i<5;i++){
  const q=road(71980.5+i*2.85,-12.49,true);
  for(const h of [-.05,.246])S.box(q,0,h,0,.548,.275,.553,0xb7b5ad);
  S.contact?.box(...at(q),q.h,.55,.55,.53,'planter');
  S.box(q,0,.51,0,.47,.02,.47,snow?ice:0x544735);
  if(!snow)for(let k=0;k<8;k++){
   const x=random()*.33-.165,z=random()*.33-.165;
   S.rod(at(q,x,.53,z),at(q,x,.71,z),.086,0x456435,4,.063);
   S.box(q,x,.705,z,.088,.068,.084,k%3?0xffae34:0xcb512e)
  }
 }
 const post=road(71994,-12.39,true);
 M.rod(at(post,0,-.1),at(post,0,3.38),.047,zinc);
 const pv=(x,h,v=0)=>at(post,x,h,-.064-v);
 const front=[-post.fx,0,-post.fz],back=[post.fx,0,post.fz];
 for(let i=0;i<20;i++){
  const d=(j,w,y)=>pv(Math.cos(j*Math.PI/10)*w,2.88+Math.sin(j*Math.PI/10)*w,y);
  // Face oncoming traffic. The batch is double-sided, so close off
  // the red base from behind with the back of the same disk.
  const a=d(i,.405,0),c=d(i+1,.405,0),u=d(i,.405,-.014),v=d(i+1,.405,-.014);
  S.tri(pv(0,2.88),a,c,red,undefined,front);
  S.tri(pv(0,2.88,.013),d(i,.333,.013),d(i+1,.333,.013),0x255990,undefined,front);
  S.tri(pv(0,2.88,-.014),v,u,zinc,undefined,back);
  S.quad(a,u,v,c,zinc)
 }
 for(let s of [-1,1])band(pv,-.245,2.88+.245*s,.245,2.88-.245*s,.075,red,.024);
 S.box(post,0,1.95,-.065,.76,.32,.035,cream);
 plain(pv,-.29,.21,2.038,2.109,iron,.032);
 band(pv,.018,2.22,.21,2.084,.033,iron,.035);
 const leaves=new Batch();
 for(const [m,d,k,h] of [[11,-8.32,2,10.5],[30,-15.4,1,7.44],[37.6,-14,2,9],[45,-11,2,6.6],[62,-12.4,1,7],[98,-20.3,2,10.1]]){
  const t=road(m,d);birch(b,at(t),h,k,random,true,snow)
 }
 // The exposed birch beside the play yard and a second crown at the
 // sheet gates. Separate seed keeps the subsequent ridge and yard intact.
 const planted=rng(6138802);
 for(const [m,d,h,k] of [[26.4,-7.8,8.77,2],[60.13,-9.6,6.12,3]]){
  const t=road(m,d);birch(b,at(t),h,k,planted,true,snow)
 }
 verges(world,b,leaves,road,bush,place);
 if(!snow){
  for(const [m,d,count] of [[12,-7.2,19],[38,-7.22,18],[57,-11,12],[99,-5.78,23],[175,-6.8,30],[302,-6.97,24],[444,-6.9,19]]){
   for(let i=0;i<count;i++){
    const t=road(m+i*.412,d+random()*.51);
    bush({herb:leaves},at(t,0,-.12),.47+.54*random(),i%5,random,true)
   }
  }
  leaves.emit(g,world.mats.herb,true)
 }
 // A-frame, suspended seat, roundabout and small red rocker in the yard.
 {
  const q=road(32,-9.6);
  for(const z of [-1.12,1.12])
   M.contact?.edge(at(q,-.92,-.1,z),at(q,.92,-.1,z),.054,2.51,'swing-end');
  S.contact?.box(...at(q,0,.435),q.h,.401,.79,.086,'swing-seat');
  for(const s of [-1,1]){
   for(const t of [-1,1]){
    const a=offset(q,s*.92,t*1.12);
    M.rod(at(a,0,-.1),at(q,0,2.47,t*1.12),.047,blue,5)
   }
   const x=s*.34;
   M.rod(at(q,0,2.42,x),at(q,0,.47,x),.019,zinc,4);
   M.rod(at(q,-.57,.96,s*1.12),at(q,.57,.96,s*1.12),.036,blue,5)
  }
  M.rod(at(q,0,2.46,-1.23),at(q,0,2.46,1.23),.061,blue,6);
  S.box(q,0,.435,0,.401,.086,.79,red);
  const o=road(35.9,-9.26);
  // Reserve the entire sweep before TerrainContact merges the spindle.
  S.contact?.circle(...at(o),1,1.04,'roundabout');
  M.rod(at(o,0,-.19),at(o,0,.994),.14,zinc,6,.067);
  const p=(i,h)=>at(o,.964*Math.cos(i*Math.PI/6),h,.964*Math.sin(i*Math.PI/6));
  for(let i=0;i<12;i++){
   for(let h of [.47,1.02])M.rod(p(i,h),p(i+1,h),.034,blue,4);
   if(i%3===0){
    M.rod(p(i,.47),p(i,1.02),.034,blue,4);
    M.rod(p(i,.47),at(o,0,.47),.043,0xe29d31,4)
   }
  }
  const seesaw=road(35,-12.1);
  M.rod(at(seesaw,0,-.15),at(seesaw,0,.77),.154,blue);
  M.rod(at(seesaw,0,.41,-1.42),at(seesaw,0,.97,1.42),.086,red,4);
  for(const s of [-1,1])S.box(seesaw,0,.71+s*.228,s*1.186,.415,.081,.423,red);
  const shed=road(40.9,-12);
  S.box(shed,0,-.48,0,6,2.74,3.33,0x884530);
  S.contact?.box(...at(shed,0,-.48),shed.h,6,3.33,2.74,'yard-garage');
  S.box(shed,0,2.24,0,6.24,.12,3.59,snow?ice:0x57534c);
  for(let i=0;i<2;i++){
   const v=(u,h,f)=>at(shed,u+3*i-3,h,-1.69-f);
   skin(S,4,v(.054,-.29,0),v(2.952,-.29,0),v(2.952,2.138,0),v(.054,2.138,0),0xa1513c,.74);
   plain(v,.011,.087,-.16,2.201,0x49382d,.019);
   for(const y of [.37,1.73])plain(v,.07,.29,y,y+.074,0x242b2a,.024)
  }
 }

 // Paired timber doors facing back down the approach. One original
 // rearing silhouette mirrored about the joint, purely coloured facets.
 const left=place(22604.79,34071.26),right=place(22610.16,34075.14);
 {
  const {p,w}=span(left,right),l=w/2;
  for(let i=0;i<32;i++){
   const x=-l+w*i/32;
   plain(p,x,x+w/32,-.134,2.38,[0x986435,0x936033,0x885930][i%3]);
   plain(p,x,x+.019,0,2.38,0x573d2b,-.018)
  }
  for(const d of [-1,1]){
   const edge=d*(l-.29);
   for(const h of [.51,1.918]){
    plain(p,edge-.294,edge+.294,h,h+.092,0x48362c,-.043);
    plain(p,edge+.24*d-.051,edge+.24*d+.051,h-.055,h+.132,0x251f1e,-.061)
   }
   plain(p,d*.131-.046,d*.131+.046,.915,1.084,0x342922,-.079)
  }
  for(const x of [-l,0,l])plain(p,x-.061,x+.061,-.12,2.4,0x442d22,-.027);
  for(const x of [-l,l])M.rod(p(x,-.22),p(x,2.95),.11,0x5e3b26,5);
  S.contact?.edge(at(left),at(right),.082,2.4,'port-fence-horses');
  S.quad(p(-l-.14,2.67,-.56),p(l+.14,2.67,-.56),p(l+.14,3.01,.36),p(-l-.14,3.01,.36),snow?ice:0x5d5044);
  for(let side of [-1,1]){
   const h=(x,y)=>p(x*side,y,-.046);
   const ink=0x512d23;
   function fan(x,y,pts){
    for(let i=0;i<pts.length;i++){
     const a=h(x,y),c=h(...pts[i]),d=h(...pts[(i+1)%pts.length]);
     S.tri(a,c,d,ink,undefined,normal(a,c,d))
    }
   }
   fan(1.34,1.08,[[.78,1.56],[.74,1.25],[.96,1.02],[1.14,.86],[1.55,.65],[1.94,.72],[2,.98],[1.67,1.19],[1.3,1.39],[1.14,1.73]]);
   fan(.865,1.64,[[.63,2.12],[.73,2.01],[1.04,1.96],[1.31,1.73],[1.54,1.39],[1.25,1.47],[1.28,1.15],[.79,1.32],[.74,1.63],[.48,1.49],[.295,1.61],[.64,1.939]]);
   for(const path of [[[1.9,.95],[2.09,.74],[1.91,.236],[2.03,.102]],[[1.6,.89],[1.64,.52],[1.39,.19],[1.46,.096]],
    [[.935,1.23],[.448,1.29],[.207,1.041],[.193,.887]],[[1.004,1.046],[.724,.971],[.602,.731],[.685,.618]],
    [[1.84,.979],[2.204,.934],[2.328,.569],[2.519,.37]]])
    for(let i=1;i<path.length;i++)band(h,...path[i-1],...path[i],i===1?.156:.085,ink)
  }
 }
 const gate=road(64,-5.78);
 wall(right,gate,'sheet',0x373d40);
 wall(gate,road(67,-5.78),'sheet',0x315e4d);
 wall(road(67,-5.78),road(72,-5.78),'sheet',0x96948f);
 wall(road(72,-5.78),road(75.31,-5.78),'sheet',0xa6543d);
 // The utility line is divided into spans. Ground anchors share the
 // same four-metre terrain triangles as the posts of the adjacent fences.
 let prev;
 for(const [m,d,tilt] of [[71995,-13.02,.04],[38,-5.89,.38],[61,-5.27,-.23],[89,-5.15,.51],[121,-6.11,.16],[161,-5.96,.28]]){
  const q=road(m,d,m>71000),top=at(q,tilt,8.52);
  fittings(S,q,tilt,7.88,.652,m===38||m===121);
  if(Math.abs(tilt)>.22)M.contact?.circle(...at(q,tilt*.112),.17,8.52,'yard-pole');
  M.rod(at(q,0,-.243),top,.155,m===38?0x746052:0x78746b,7,.094);
  if(m===38){
   const foot=offset(q,0,2.74);
   M.rod(at(foot,0,-.15),at(q,.19,5.86),.114,0x65594e,5);
   for(const h of [5.66,5.812])M.rod(at(q,.248,h,.135),at(q,.248,h+.065,.135),.186,0x463d36,6);
   // The existing angled timber spans the verge. Cover its actual
   // low section with a short contact, clear of the service opening.
   M.contact?.edge(at(foot),at(q,.045,0,2.03),.114,1.52,'yard-brace')
  }
  M.box(q,tilt,7.88,0,1.534,.096,.112,0x474440);
  let tips=[];
  for(const i of [-1,0,1]){
   const x=tilt+i*.652;
   M.box(q,x,7.945,0,.098,.152,.113,cream);
   const v=at(q,x,8.11);
   if(prev){
    const u=prev[i+1];
    const line=k=>u.map((x,j)=>x+(v[j]-x)*k-(j===1?3.11*k*(1-k):0));
    for(let j=0;j<5;j++)M.rod(line(j/5),line((j+1)/5),.016,iron,3)
   }
   tips.push(v)
  }
  prev=tips
 }
 // Irregular loose margins. The road owns all tyre contact up to 3.612 m.
 for(const [lo,hi,d] of [[93,115,7.56],[12,27,-6.36],[29,43,-6.22],[57,76,-5.62],[77,93,-5.11],[99,116,-5.19],[130,153,-6.84],[157,170,-5.74],[186,222,-5.78],[246,266,5.57],[304,318,-5.32],[351,365,-5.4],[385,417,-5.04],[428,453,-5.6],[493,514,-5.24],[534,567,-5.08]]){
  let pair;
  for(let m=lo;m<=hi;m++){
   const a=road(m,3.618*Math.sign(d)),c=road(m,d*(.94+.05*Math.sin(m*1.37)));
   const row=[at(a,0,m>83?.057:.145),at(c,0,.052)];
   if(pair){
    const G=b.gravel,n=G.idx.length;
    G.quad(...pair,row[1],row[0],snow?0xd9e1eb:0x979eaa,[0,m*.31,.72,m*.31+.31],[0,1,0]);
    // Right and left rows have mirrored winding. Keep every position,
    // UV, colour and the 0--2 diagonal, only turn the left faces up.
    if(d<0)for(let t=n;t<n+6;t+=3){
     const x=G.idx[t+1];G.idx[t+1]=G.idx[t+2];G.idx[t+2]=x
    }
   }
   pair=row
  }
 }
 forecourt(world,b,g,road);
 shoreMeadow(world,b,g,ground);
 finishStreet(S,g,world);
 vegetation()
 function vegetation(){
  // Rising treeline above the north side. Restrict the ridge to the dry
  // hinterland of Gorkogo, taper it out before Partizanskaya and the lake.
  const T=b.turf,n=30;
  const frame=road(100,0);
  let prev;
  for(let j=0;j<=10;j++){
   const row=[];
   for(let i=0;i<=n;i++){
    const u=i*14-140,v=62+16*j;
    const x=frame.x+frame.fx*u-frame.rx*v,z=frame.z+frame.fz*u-frame.rz*v;
    const t=Math.max(0,Math.min(1,i/6,(n-i)/7,(10-j)/3,j/6));
    const elevation=t*(51+5*Math.sin(i*.456)+4*Math.cos(i*.75+j*.49));
    const y=ground(x,z)+elevation-.67;
    const a=[x,y,z];row.push(a);
    if(i&&j){
     const u=prev[i-1],v=prev[i],w=row[i-1];
     T.quad(u,v,a,w,snow?0xdbdfe3:0x7d8650,[i*2,j*2,i*2+2,j*2+2],[0,1,0]);
     S.contact?.soilTop(T,T.idx.length-6);
     for(let k=0;k<3;k++){
      const l=random(),h=random(),corner=l>h?v:w;
      const p=a.map((c,r)=>u[r]*(1-Math.max(l,h))+corner[r]*Math.abs(l-h)+c*Math.min(l,h));
      birch(b,p,9+random()*11,random()>.19?4:random()>.6?2:3,random,false,snow,true)
     }
    }
   }
   prev=row
  }

 }
}

