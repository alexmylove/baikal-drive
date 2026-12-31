// Original game-scale interpretation of the Baikal passenger hydrofoil Voskhod.
// VSRP fleet photographs: https://vsrp.ru/trip-ships/teplokhod-voskhod-01/
// Geometry and colours are authored here; no photographs, textures or third-party models are bundled.
import * as T from 'three';
const X=23093,Z=34632,H=598,R=225,S=H*2,A=R*Math.PI;
export const voskhodLap=2*(S+A),voskhodSpeed=60/3.6;
// Metres along an offshore circuit. The ends are real turns, not respawn points.
// Unit tangent matches at all four joins. Shore QA checks the full swept hull and wake against geo/hydro.json.
export function voskhodPose(m,p={}){
 let d=(m%voskhodLap+voskhodLap)%voskhodLap,x,z,tx,tz;
 if(d<S){x=X-H+d;z=Z;tx=1;tz=0}
 else if((d-=S)<A){const a=d/R;x=X+H+R*Math.sin(a);z=Z+R*(1-Math.cos(a));tx=Math.cos(a);tz=Math.sin(a)}
 else if((d-=A)<S){x=X+H-d;z=Z+2*R;tx=-1;tz=0}
 else {const a=(d-S)/R;x=X-H-R*Math.sin(a);z=Z+R*(1+Math.cos(a));tx=-Math.cos(a);tz=-Math.sin(a)}
 p.x=x;p.z=z;p.tx=tx;p.tz=tz;return p
}
const paint=0xe6e6db,deck=0xd4d8d1,silver=0x9ca9aa,rub=0x525c60,keel=0x26303b,strut=0x47535b;
const glass=[0x304c58,0x3e5962,0x354f58,0x486570];
function buildBoat(){
 const pos=[],col=[],tone=new T.Color(),cols=new Map();
 function tri(a,b,c,k){if(!cols.has(k)){tone.setHex(k);cols.set(k,[tone.r,tone.g,tone.b])}const rgb=cols.get(k);
  pos.push(...a,...b,...c);col.push(...rgb,...rgb,...rgb)}
 function quad(a,b,c,d,k){tri(a,b,c,k);tri(a,c,d,k)}
 // Elliptical sections with a hard chine and an undercut aluminium bow. Local bow is +X.
 const xs=[-13.80,-12.95,-11.6,-9,-5,0,4.7,7.9,10.6,12.25,13.33,13.80];
 const widths=[1.03,1.77,2.1,2.32,2.44,2.47,2.43,2.23,1.76,1.2,.52,.025];
 const sheer=[2.12,2.14,2.16,2.18,2.18,2.19,2.20,2.21,2.24,2.30,2.40,2.49];
 const stations=xs.map((x,i)=>{const w=widths[i],y=sheer[i],bow=Math.max(0,(x-7)/6.8),aft=Math.max(0,(-x-11)/2.8);
  const v=(f,h,r)=>[x-bow*1.72*r+aft*.84*r,h,w*f];
  return [v(0,.63+bow*.50+aft*.15,1.7),v(.65,.82+bow*.51,1.3),v(.86,1.14+bow*.50,.89),v(.997,y-.30,.22),v(1,y-.21,.06),v(.985,y,0),v(0,y+.045,0)]});
 const band=[keel,0x35404a,0x849299,0xb7bdba,paint,deck],flip=(a,s)=>[a[0],a[1],a[2]*s];
 for(const sign of [-1,1]){
  for(let i=1;i<stations.length;i++)for(let j=0;j<band.length;j++){
   let f=stations[i-1],g=stations[i];quad(flip(f[j],sign),flip(g[j],sign),flip(g[j+1],sign),flip(f[j+1],sign),band[j])}
  for(const [st,i] of [[stations[0],0],[stations.at(-1),1]]){
   for(let j=0;j<5;j++)tri(flip(st[j],sign),flip(st[j+1],sign),flip(st[6],sign),i?paint:0x9ca6a6)
  }
 }
 // Long, pale cabin with swept glazing at bow and smaller raised forward wheelhouse.
 // Window panels *replace* the hull surface (no coincident overlay/depth fighting).
 function cabin(parts,frame,roof,windowKinds){
  for(const s of [-1,1]){
   const point=(a,b,u,t)=>{const h=(k)=>a[k]+(b[k]-a[k])*u;
    return [h(0)+(h(1)-h(0))*t,h(2)+(h(3)-h(2))*t,s*(h(4)+(h(5)-h(4))*t)]};
   for(let i=1;i<parts.length;i++){
    const a=parts[i-1],b=parts[i],P=(u,t)=>point(a,b,u,t);
    const panel=(u0,u1,t0,t1,k)=>quad(P(u0,t0),P(u1,t0),P(u1,t1),P(u0,t1),k);
    const win=windowKinds[i-1];
    if(win===null){panel(0,1,0,1,frame)}
    else{
     const [lo,hi]=[.13,.87],v=win===1?.035:.055;
     const divisions=win===1?2:win===2?3:1;
     panel(0,1,0,lo,frame);panel(0,1,hi,1,frame);
     for(let k=0;k<divisions;k++){
      const l=k/divisions,r=(k+1)/divisions,cut=v/divisions,edge=.04/divisions,ca=lo+.062,cb=hi-.062;
      panel(l,l+cut,lo,hi,frame);panel(r-cut,r,lo,hi,frame);
      const x=l+cut,y=r-cut,color=glass[(i+k)%4];
      panel(x,y,ca,cb,color);
      quad(P(x,ca),P(y,ca),P(y-edge,lo),P(x+edge,lo),color);
      tri(P(x,lo),P(x+edge,lo),P(x,ca),frame);tri(P(y-edge,lo),P(y,lo),P(y,ca),frame);
      quad(P(x,cb),P(y,cb),P(y-edge,hi),P(x+edge,hi),color);
      tri(P(x,cb),P(x+edge,hi),P(x,hi),frame);tri(P(y,cb),P(y,hi),P(y-edge,hi),frame);
     }
    }
    const aa=P(0,1),bb=P(1,1);quad(aa,bb,[bb[0],bb[1]+.078,0],[aa[0],aa[1]+.078,0],roof)
   }
  }
  for(const [i,p] of [parts[0],parts.at(-1)].entries()){
   const [x0,x1,y0,y1,w0,w1]=p;
   if(i===1&&w0>.32){
    const P=(u,t)=>[x0+(x1-x0)*t,y0+(y1-y0)*t,(-1+2*u)*(w0+(w1-w0)*t)];
    for(let k=0;k<3;k++){
     const l=k/3,r=(k+1)/3,m=.012;
     const q=(a,b,c,d,color)=>quad(P(a,c),P(b,c),P(b,d),P(a,d),color);
     q(l,r,0,.13,frame);q(l,r,.87,1,frame);q(l,l+m,.13,.87,frame);q(r-m,r,.13,.87,frame);q(l+m,r-m,.13,.87,glass[(k+1)%4])
    }
   }else quad([x0,y0,-w0],[x0,y0,w0],[x1,y1,w1],[x1,y1,-w1],frame);
   tri([x1,y1,-w1],[x1,y1,w1],[x1,y1+.078,0],roof)
  }
 }
 cabin([[-13.0,-12.60,2.05,3.04,1.47,1.24],[-11.75,-11.55,2.10,3.39,1.92,1.77],[-8.75,-8.70,2.10,3.66,2.19,2.04],[-3.70,-3.64,2.10,3.70,2.31,2.13],[1.35,1.45,2.11,3.73,2.31,2.16],[3.00,3.05,2.12,3.74,2.29,2.15],[6.68,6.52,2.14,3.71,2.20,2.03],[9.90,9.43,2.17,3.57,1.78,1.60],[12.67,11.50,2.27,3.37,.91,.92]],paint,deck,[null,null,2,2,0,1,1,0]);
 cabin([[3.12,3.67,3.70,4.53,1.17,.85],[4.30,4.36,3.75,4.77,1.34,1.09],[6.35,6.04,3.73,4.76,1.32,1.08],[7.34,6.78,3.70,4.56,1.18,.92]],paint,paint,[null,0,0]);
 function rod(a,b,r,colour,n=5){
  const u=new T.Vector3().fromArray(a),v=new T.Vector3().fromArray(b).sub(u).normalize();
  const e=new T.Vector3().crossVectors(v,Math.abs(v.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize().multiplyScalar(r);
  const f=new T.Vector3().crossVectors(v,e);const ring=(o,k)=>{const t=2*Math.PI*k/n,c=Math.cos(t),d=Math.sin(t);
   return [o[0]+c*e.x+d*f.x,o[1]+c*e.y+d*f.y,o[2]+c*e.z+d*f.z]};
  for(let j=0;j<n;j++){quad(ring(a,j),ring(b,j),ring(b,j+1),ring(a,j+1),colour);tri(ring(a,j),ring(a,j+1),a,colour);tri(ring(b,j+1),ring(b,j),b,colour)}
 }
 // Wide bow foil, after foil and their slanted, broad section struts. Horizontal foils skim below the water.
 for(const s of [-1,1]){
  for(const [x,span] of [[7.45,3.13],[-9.65,2.58]]){
   const b=[x-.65,-.19,s*(span-.32)],a=[x+.14,1.51,s*(span-.84)];
   quad([a[0]-.43,a[1],a[2]],[a[0]+.43,a[1],a[2]],[b[0]+.36,b[1],b[2]],[b[0]-.22,b[1],b[2]],strut);
   quad([x+.12,-.115,0],[x+.08,-.115,s*span],[x-.78,-.13,s*span],[x-.84,-.13,0],keel);
  }
  // Slim rubbing rail, amidships doorsill and aft rooftop tender/float canisters.
  rod([-12.0,2.06,1.89*s],[3.30,2.04,2.44*s],.065,silver);
  rod([-10.6,3.77,s*.72],[-9.25,3.77,s*.72],.315,0xe0ded3,8);
  rod([-8.92,3.84,s*.72],[-7.58,3.84,s*.72],.30,0xd3d3cc,8);
  rod([-11.3,3.52,s*1.40],[-8.4,3.73,s*1.62],.043,silver);
  for(const v of [-10.9,-9.6,-8.7])rod([v,3.40,s*1.43],[v,3.91,s*1.43],.04,silver);
  rod([-10.9,3.91,s*1.43],[-8.7,3.91,s*1.43],.045,silver);
 }
 rod([4.7,4.80,0],[4.04,5.72,0],.065,rub);
 rod([4.04,5.67,-.55],[4.04,5.67,.55],.044,paint);
 const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3)).setAttribute('color',new T.Float32BufferAttribute(col,3));
 g.computeVertexNormals();g.computeBoundingSphere();
 const boat=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
 boat.name='Voskhod passenger hydrofoil';return boat
}
function buildWake(){
 const pos=[],color=[],idx=[];
 // Each soft strip carries per-vertex alpha: no textures, particles or per-frame buffer uploads.
 // Bow spray, two foil tips and the white propwash fan trail along the surface.
 function strip(len,start,side,width,spread,peak,lift){
  const base=pos.length/3,steps=13;
  for(let i=0;i<=steps;i++){const t=i/steps,dec=1-t,fade=Math.sin(Math.PI*Math.min(1,t/.09)*.5)*Math.pow(dec,1.5);
   const cx=start-len*t,cz=side*(Math.abs(side)>0?(2.45+spread*t+.27*Math.sin(t*21)*t):0);
   const half=width*(.23+1.6*t+.19*Math.sin(t*9)),height=lift*Math.sin(Math.PI*t)*dec;
   for(const [q,a] of [[-1,0],[-.37,.59],[0,1],[.42,.51],[1,0]]){
    pos.push(cx,.12+height*(1-Math.abs(q)),cz+q*half);
    color.push(.88,.94,.96,peak*fade*a)
   }
  }
  for(let i=0;i<steps;i++)for(let j=0;j<4;j++){const v=base+5*i+j;idx.push(v,v+1,v+5,v+1,v+6,v+5)}
 }
 strip(41,-10.0,0,2.1,0,.64,.34);
 for(const side of [-1,1]){strip(51,7.0,side,1.28,7.0,.48,.30);strip(17,-8.5,side,1.36,2.5,.51,1.12)}
 const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3)).setAttribute('color',new T.Float32BufferAttribute(color,4)).setIndex(idx);
 g.computeBoundingSphere();
 const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.75,depthWrite:false,side:T.DoubleSide});
 mat.forceSinglePass=true;const m=new T.Mesh(g,mat);m.name='Foil wash';m.renderOrder=5;return m
}
export class VoskhodTraffic {
 constructor(scene){this.scene=scene;this.metres=H-140;this.pose={};this.root=null}
 update(dt,winter,camera){
  // Simulation time, never camera time. Switching driving/walking/gull views does not restart the passage.
  if(Number.isFinite(dt)&&dt>0)this.metres=(this.metres+voskhodSpeed*dt)%voskhodLap;
  if(winter||!camera||Math.abs(camera.x-X)>4200||Math.abs(camera.z-Z-R)>4200){if(this.root)this.root.visible=false;return}
  const p=voskhodPose(this.metres,this.pose),d2=(p.x-camera.x)**2+(p.z-camera.z)**2;
  if(d2>2900**2){if(this.root)this.root.visible=false;return}
  if(!this.root){this.root=new T.Group();this.root.name='Lake passenger service: Voskhod';this.root.add(this.boat=buildBoat(),this.wake=buildWake());this.scene.add(this.root)}
  this.root.visible=true;this.root.position.set(p.x,0,p.z);this.root.rotation.y=-Math.atan2(p.tz,p.tx);
  // Whole wake shares the path, not the hull's restrained heave/roll.
  const phi=this.metres/voskhodLap*Math.PI*2;
  this.boat.position.y=.044*Math.sin(43*phi)+.016*Math.sin(91*phi);
  this.boat.rotation.x=.014*Math.sin(31*phi);this.boat.rotation.z=.006*Math.sin(43*phi);
  this.wake.material.opacity=.55+.19*Math.cos(23*phi)**2
 }
 dispose(){if(!this.root)return;this.root.removeFromParent();for(const m of this.root.children){m.geometry.dispose();m.material.dispose()}this.root=null;this.boat=null;this.wake=null}
}
