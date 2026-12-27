import * as THREE from 'three';
import {Builder, PI, TAU, sides, bronze, metal, snow} from './landmarks-masonry.js';

// Bronze casting. Each section is [x,y,z,radius1,radius2] and follows the
// local XY / YZ / XZ contour of the part rather than a chain of rigid bones.
const cast=bronze(0x51534f), raised=bronze(0x5d5e59), dark=bronze(0x2a2926);
const worn=metal(0x82755b), eyes=metal(0x342f22), brass=bronze(0xb99c65);

function interpolate(a,b,c,d,t){
  const u=t*t,v=u*t;
  return b+.5*((c-a)*t+(2*a-5*b+4*c-d)*u+(3*b-a-3*c+d)*v);
}

export class Sculpture extends Builder {
  loft(axis,path,m=cast,n=12,steps=2){
    if(path[0][axis]>path.at(-1)[axis])path=path.slice().reverse();
    const rows=[];
    for(let i=0;i<path.length-1;i++){
      const a=path[Math.max(0,i-1)],b=path[i],c=path[i+1],d=path[Math.min(i+2,path.length-1)];
      const total=i===path.length-2?steps+1:steps;
      for(let k=0;k<total;k++){
        const [x,y,z,r,s]=b.map((v,j)=>interpolate(a[j],v,c[j],d[j],k/steps));
        const row=[];
        for(let j=0;j<n;j++){
          const ca=Math.cos(TAU*j/n),sa=Math.sin(TAU*j/n),u=Math.max(.001,r),v=Math.max(.001,s);
          row.push(axis===0?[x,y+ca*u,z+sa*v]:axis===1?[x+sa*u,y,z+ca*v]:[x+ca*u,y+sa*v,z]);
        }
        rows.push(row);
      }
    }
    const a=new THREE.Vector3(),c=new THREE.Vector3(),t=new THREE.Vector3();
    const normals=rows.map((row,k)=>{
      const lo=rows[Math.max(k-1,0)],hi=rows[Math.min(k+1,rows.length-1)];
      return row.map((pt,j)=>{
        a.fromArray(row[(j+1)%n]).sub(t.fromArray(row[(j+n-1)%n]));
        c.fromArray(hi[j]).sub(t.fromArray(lo[j]));
        return a.cross(c).normalize().toArray();
      });
    });
    for(let k=0;k<rows.length-1;k++)for(let j=0;j<n;j++){
      const next=(j+1)%n,r=rows[k],s=rows[k+1],p=normals[k],q=normals[k+1];
      this.face(r[j],r[next],s[next],s[j],m,.978+.021*Math.sin(k*43+j*7.7),
        [p[j],p[next],q[next],q[j]]);
    }
  }
  oval(x,y,z,rx,ry,rz,m=cast,n=10){
    const pts=[];
    for(let k=-3;k<=3;k++){
      const a=k*PI/6;
      pts.push([x,y+Math.sin(a)*ry,z,rx*Math.cos(a),rz*Math.cos(a)]);
    }
    this.loft(1,pts,m,n,1);
  }
  // Sharply tapered sculpted relief along a short curve.
  fold(axis,pts,r,m=raised){
    const path=pts.map((p,j)=>{
      const d=(j===0||j===pts.length-1)?.001:r;
      return [...p,d,d];
    });
    this.loft(axis,path,m,6,2);
  }
}

function pedestal(b){
  const stone=0x5d4741,cap=0x463937;
  b.box(0,-.196,0,4.604,.736,1.917,stone);
  b.box(0,.521,0,4.663,.067,1.992,cap);
  if(b.winter)b.box(0,.585,0,4.638,.013,1.977,snow);
  for(const s of sides)b.at(0,0,s*.967,s>0?0:PI,()=>{
    b.panel(0,.112,0,.604,.333,.028,bronze(0x574738));
    b.panel(0,.127,.032,.577,.301,.012,brass);
    b.panel(0,.145,.045,.541,.261,.008,bronze(0x605341));
    for(const a of sides)for(const d of sides)b.oval(a*.257,.278+d*.122,.059,.011,.011,.009,brass,6);
    // Small raised Cyrillic inscription Б А Б Р.
    const letter=(x,segments)=>{
      for(const [x0,y0,x1,y1] of segments)
        b.strip(x+.098*x0,.201+.157*y0,x+.098*x1,.201+.157*y1,.057,.016,.009,brass);
    };
    const be=[[0,0,0,1],[0,1,.95,1],[0,.58,.72,.58],[.72,.58,1,.39],[1,.39,1,.17],[1,.17,.76,0],[.76,0,0,0]];
    letter(-.238,be);
    letter(-.112,[[0,0,.5,1],[.5,1,1,0],[.179,.341,.821,.341]]);
    letter(.018,be);
    letter(.144,[[0,0,0,1],[0,1,.74,1],[.74,1,1,.822],[1,.822,1,.588],[1,.588,.74,.428],[.74,.428,0,.428]]);
  });
}

function body(b){
  b.loft(0,[[-1.411,1.914,-.043,.022,.021],[-1.277,1.938,-.016,.303,.293],
    [-1.064,1.971,0,.387,.444],[-.622,2.035,0,.438,.416],
    [-.334,2.076,0,.435,.409],[.109,2.061,0,.516,.428],
    [.471,2.062,0,.495,.417],[.708,2.07,0,.484,.408],
    [.976,2.084,0,.331,.337],[1.098,2.106,0,.052,.026]],cast,22,3);
  b.loft(1,[[.673,1.633,0,.032,.076],[.72,1.737,0,.302,.327],
    [.713,2.062,0,.446,.411],[.762,2.343,0,.391,.399],
    [.828,2.635,0,.367,.351],[.848,2.971,0,.332,.327],
    [.858,3.271,.024,.274,.251],[.863,3.414,.066,.148,.14],
    [.872,3.433,.064,.003,.003]],cast,20,3);
  // Raised relief along the ribcage.
  for(const s of sides){
    for(let j=0;j<6;j++){
      const x=-.397+j*.143;
      b.fold(1,[[x+.126,1.651,.208*s],[x+.053,1.784,.352*s],
        [x,1.913,.397*s],[x-.034,2.079,.407*s]],.038,raised);
    }
    b.fold(1,[[.623,1.722,.174*s],[.613,1.978,.397*s],
      [.532,2.212,.394*s],[.638,2.602,.299*s]],.036);
  }
  // Broad, flattened paddle tail with diagonal striations.
  b.loft(1,[[-1.097,1.917,0,.042,.032],[-1.194,2.043,.009,.101,.101],
    [-1.346,2.203,.021,.111,.152],[-1.409,2.465,.035,.15,.206],
    [-1.429,2.788,.042,.176,.232],[-1.516,3.037,.028,.159,.219],
    [-1.652,3.216,.006,.178,.174],[-1.803,3.284,0,.139,.118],[-1.954,3.317,-.01,.003,.003]],cast,14,3);
  for(const s of sides)for(let k=0;k<4;k++){
    const y=2.233+k*.172, x=-1.251-k*.031;
    b.fold(1,[[x,y,.096*s],[x-.129,y+.137,.222*s],[x-.242,y+.301,.151*s]],.026);
  }
}

function legs(b){
  for(const s of sides){
    const dz=s*.322,dx=s>0?0:.964;
    const foot=-1.381+dx;
    b.loft(1,[[foot,.597,dz,.146,.151],[foot-.019,.739,dz,.189,.172],
      [foot-.172,.972,dz,.179,.172],[foot-.168,1.082,dz,.219,.205],
      [-1.317+dx*.79,1.299,dz,.317,.231],[-1.109+dx*.412,1.62,dz*.907,.446,.264],
      [-1.019+dx*.29,1.962,dz*.824,.356,.261],[-1.036+dx*.229,2.235,dz*.712,.214,.169],
      [-1.061+dx*.245,2.312,dz*.563,.017,.041]],cast,16,3);
    b.loft(0,[[foot-.163,.691,dz,.027,.059],[foot-.091,.706,dz,.113,.146],
      [foot+.073,.723,dz,.149,.181],[foot+.242,.711,dz,.113,.203],
      [foot+.462,.676,dz,.077,.142],[foot+.518,.673,dz,.019,.012]],cast,12,2);
    for(let i=-1;i<=1;i++){
      const z=dz+i*.117;
      b.oval(foot+.349,.694,z,.168,.104,.085,raised);
      b.fold(0,[[foot+.397,.731,z],[foot+.48,.695,z],[foot+.537,.608,z]],.031,worn);
    }
    const q=s<0?.242:0,r=s<0?.082:0;
    b.loft(0,[[.339,2.118,dz*.74,.053,.041],[.487,2.151,dz*.886,.21,.172],[.651,2.139,dz,.284,.221],
      [.907,2.008,dz,.291,.211],[1.134,1.848+q,dz,.201,.18],
      [1.328,1.814+q,dz,.187,.178],[1.558,1.854+q,dz,.172,.182],
      [1.748-r,1.805+q,dz,.164,.198],[1.872-r,1.744+q,dz,.127,.177],
      [1.921-r,1.681+q,dz,.041,.087]],cast,16,3);
    for(let i=-1;i<=1;i++){
      const z=dz+i*.119,ox=i===0?.054:0;
      b.loft(0,[[1.49-r,1.839+q,z,.024,.034],[1.707-r,1.856+q,z,.101,.074],
        [1.859-r+ox,1.784+q,z,.112,.091],[1.958-r+ox,1.704+q,z,.077,.064],
        [1.976-r+ox,1.671+q,z,.009,.007]],raised,9,2);
      b.fold(0,[[1.889-r+ox,1.751+q,z],[1.974-r+ox,1.693+q,z],[2.033-r+ox,1.588+q,z]],.04,worn);
    }
  }
}

function face(b){
  // Head turned towards the embankment, away from the animal's long axis.
  const x=.877;
  b.oval(x,3.157,.151,.407,.369,.403,cast,20);
  b.oval(x,3.109,.422,.257,.152,.181,cast,16);
  b.oval(x,3.069,.59,.118,.068,.071,raised,14);
  b.oval(x,2.932,.505,.213,.106,.106,dark,14);
  for(const s of sides){
    b.loft(1,[[x+.238*s,3.275,.099,.098,.11],[x+.259*s,3.401,.136,.147,.097],
      [x+.298*s,3.521,.135,.103,.069],[x+.293*s,3.657,.149,.002,.003]],cast,10,3);
    b.face([x+.181*s,3.419,.242],[x+.342*s,3.456,.227],[x+.289*s,3.591,.198],null,dark);
    b.face([x+.342*s,3.456,.227],[x+.181*s,3.419,.242],[x+.289*s,3.591,.198],null,dark);
    b.oval(x+.201*s,3.068,.339,.174,.198,.151,cast,14);
    b.oval(x+.111*s,3.035,.518,.143,.091,.101,raised,12);
    b.oval(x+.064*s,3.091,.637,.032,.017,.021,dark,8);
    b.oval(x+.149*s,3.252,.511,.083,.045,.029,dark,12);
    b.oval(x+.151*s,3.252,.528,.046,.039,.023,eyes,10);
    b.oval(x+.143*s,3.263,.548,.009,.01,.005,worn,6);
    b.fold(0,[[x+.039*s,3.212,.551],[x+.13*s,3.299,.521],
      [x+.23*s,3.317,.442],[x+.336*s,3.283,.331]],.036,raised);
    b.fold(0,[[x+.084*s,3.218,.55],[x+.18*s,3.201,.51],[x+.284*s,3.231,.411]],.021,cast);
    b.fold(1,[[x+.217*s,2.89,.576],[x+.207*s,2.963,.586],[x+.193*s,3.009,.579]],.032,worn);
  }
}

function sable(b){
  // A second, smaller silhouette in the jaws of the babr.
  b.loft(0,[[.621,2.372,.567,.009,.031],[.684,2.605,.576,.193,.128],
    [.753,2.773,.567,.151,.152],[.887,2.851,.574,.127,.132],
    [1.023,2.809,.581,.155,.137],[1.108,2.642,.569,.191,.167],
    [1.189,2.522,.601,.102,.119],[1.203,2.496,.612,.005,.006]],raised,14,3);
  b.loft(1,[[.974,1.446,.621,.009,.014],[.917,1.779,.599,.107,.099],
    [.761,2.063,.567,.114,.11],[.674,2.376,.577,.135,.123],[.712,2.627,.567,.081,.087],
    [.725,2.692,.573,.005,.004]],cast,12,3);
  b.oval(1.115,2.529,.699,.14,.145,.157,raised,12);
  b.oval(1.112,2.447,.796,.089,.093,.092,cast,12);
  b.oval(1.111,2.417,.874,.044,.032,.023,dark,8);
  for(const s of sides){
    b.oval(1.117+s*.118,2.631,.722,.063,.071,.04,raised,8);
    b.oval(1.117+s*.118,2.634,.749,.041,.047,.03,dark,8);
    b.oval(1.116+s*.061,2.515,.824,.017,.021,.021,eyes,8);
    const x=1.106+s*.125;
    b.fold(1,[[x,2.257,.622],[x,2.347,.651],[x,2.513,.603],[1.117+s*.081,2.69,.581]],.053,raised);
    b.oval(x,2.302,.659,.055,.063,.051,raised);
    b.fold(1,[[.827,2.068,.611+s*.086],[.834,2.21,.576+s*.097],[.764,2.563,.593+s*.104]],.059,raised);
  }
}

export function makeBabr(winter){
  const b=new Sculpture(winter);
  pedestal(b);body(b);legs(b);face(b);sable(b);
  if(winter){
    b.oval(-.149,2.557,.047,.409,.028,.116,snow);
    b.oval(.871,3.509,.119,.087,.016,.083,snow);
    b.oval(1.629,2.163,-.319,.148,.015,.069,snow);
    b.oval(-1.691,3.291,.038,.128,.021,.037,snow);
  }
  return b.finish('Скульптура «Бабр»');
}
