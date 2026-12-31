import {courtyard} from './port-courtyard.js';
// OSM contributors, ODbL 1.0. Selected dry-land elements from the
// local lake.json snapshot. Colours, picket spacing and planting estimated.
import {MeshBasicMaterial} from 'three';
import {axis,at,Batch} from './mesh.js';
import {rng,smooth} from './route.js';
import {birch} from './verge.js';
import {centre,portLevel,TURN} from './port-road.js';

// One unlit, depth-tested strip. The dark silhouettes precede the lime
// in the index buffer, with no plane behind them and no physics owner.
function leftTurn(r,g){
 const s=TURN+13.8,p=r.at(s,centre(s)),b=new Batch();
 p.y=portLevel(s,p.y);
 for(const border of [true,false]){
  const h=border?1.06:.89,w=border?.68:.43;
  for(let i=0;i<6;i++){
   const x=(i-2.5)*1.47-(border?.14:0);
   const v=(u,y)=>at(p,x+u,1.48+y,.11*x);
   const a=v(-.57,0),d=v(-.57+w,0),c=border?0x15251d:0xc2fa18;
   const tip=border?.25:.12;
   b.quad(a,v(tip,-h),v(tip+w,-h),d,c);
   b.quad(a,d,v(tip+w,h),v(tip,h),c)
  }
 }
 const mat=new MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,toneMapped:false,fog:false});
 mat.userData.local=true;
 const sign=b.emit(g,mat,false,false);
 sign.name='Горького · налево';sign.renderOrder=3;
 sign.onBeforeRender=(_,scene,camera)=>{
  const m=camera.matrixWorld.elements,dx=p.x-m[12],dz=p.z-m[14];
  const depth=dx*p.fx+dz*p.fz,lateral=Math.abs(dx*p.rx+dz*p.rz);
  mat.opacity=.96*smooth(depth,7,13)*(1-smooth(depth,92,139))*
   (1-smooth(lateral,8,19))*(1-smooth(Math.abs(m[13]-p.y),6,14))
 }
}

export function portJunction(world,b,g){
 const r=world.route,S=b.solid,M=b.metal,snow=world.winter,rand=rng(287000391);
 leftTurn(r,g);
 // Same two triangles per 4m cell as the coast. New solids have their
 // own edge contacts; small fittings do not register extra obstacles.
 const y=(x,z)=>world.contactGround(x,z,r.past(x,z));
 function ground(x,z){
  const u=Math.floor(x/4)*4,v=Math.floor(z/4)*4,t=(x-u)/4,k=(z-v)/4;
  return t+k<=1?y(u,v)*(1-t-k)+y(u+4,v)*t+y(u,v+4)*k:
   y(u+4,v+4)*(t+k-1)+y(u+4,v)*(1-k)+y(u,v+4)*(1-t)
 }
 function run(id,line,wood){
  const frame=wood?0x554435:0xe1e0cf;
  for(let j=1;j<line.length;j++){
   const [x,z]=line[j-1],[u,v]=line[j],dx=u-x,dz=v-z,L=Math.hypot(dx,dz);
   const count=Math.ceil(L/2.63),step=L/count,h=wood?1.69:.92;
   const q=axis(x,0,z,Math.atan2(dz,dx));
   const a=k=>ground(x+k*dx/count,z+k*dz/count);
   let lo=a(0);
   for(let i=0;i<=count;i++){
    const d=i*step;
    if(i<count||j===line.length-1){
     M.rod(at(q,d,lo-.16),at(q,d,lo+h+.1),.072,frame,4);
     S.rod(at(q,d,lo+h+.1),at(q,d,lo+h+.17),.1,snow?0xf0f1f0:0xa99a83,4,.013)
    }
    if(i===count)break;
    const hi=a(i+1);
    const p=(t,Y,k=0)=>at(q,d+t*step,lo+t*(hi-lo)+Y,k);
    M.contact?.edge(p(0,0),p(1,0),.076,h,'port-fence-'+id);
    for(const H of [.21,h-.12])M.rod(p(0,H),p(1,H),.046,frame,4);
    if(wood){
     const n=Math.ceil(step/.19);
     for(let k=0;k<n;k++){
      const left=k/n,right=(k+.95)/n,top=h-.027*rand();
      S.quad(p(left,-.06,.048),p(right,-.06,.048),p(right,top,.048),p(left,top,.048),
       [0x81573f,0x956447,0x875b41,0x725440][Math.floor(4*rand())],undefined,null,.71)
     }
     M.rod(p(0,h),p(1,h),.066,snow?0xe0e8ed:0x595449,4)
    }else{
     // Low ivory X panels photographed at the Vera forecourt.
     for(let k=0;k<3;k++){
      const l=k/3,r=(k+1)/3;
      for(const [a,c] of [[.13,.83],[.83,.13]])M.rod(p(l,a),p(r,c),.024,frame,4);
      if(k)M.rod(p(l,.1),p(l,.88),.027,frame,4)
     }
    }
    lo=hi
   }
  }
 }
 // Return behind no.115. Stop at its roadside corner. Existing fence
 // 287000388 starts at the other end of the building.
 run(287000391,[[22570.81,34026.62],[22571.39,34030.77],[22579.37,34041.81],[22540.83,34072.16],[22537.43,34067.75]],true);
 // Keep only the dry return of 287000390 outside the hotel steps.
 // The former second line now cuts across the photographed parking row.
 run(287000390,[[22571.41,34108.91],[22577.96,34119.01]],false);
 // Plant the recesses, away from the lamps and both carriageways.
 for(const [s,d,h,k] of [[71931,-17.4,6,2],[71974,-26,5.6,2],
  [71972,-37,9.3,1],[71982,-45,10,3],[71997,-51,7.9,3],
  [72016,-76,8,3],[72041,-85,8.6,1],[72053,-86,10,3],[72166,-88,7,2]]){
  const {x,z}=r.at(s,d);
  birch(b,[x,ground(x,z)-.1,z],h,k,rand,true,snow)
 }
 courtyard(world,b,g,ground);
 // Broken verge on the approach to the bend, opening into the site of
 // no.121. Fit to the paved edge and taper to the terrain grid.
 for(const [start,end] of [[71908,71932],[71937,71964],[71969,71992]]){
  let row;
  for(let s=start;s<=end;s++){
   const p=r.at(s,centre(s)),span=1.48+.18*Math.sin(.53*s);
   p.y=portLevel(s,p.y);
   const a=at(p,-4.829,-.006),c=at(p,-4.83-span);
   c[1]=ground(c[0],c[2])+.044;
   if(row)b.gravel.quad(row[1],row[0],a,c,snow?0xd9e1e4:0xad9f89,[0,(s-1)/3,.52,s/3],[0,1,0]);
   row=[a,c]
  }
 }
}

