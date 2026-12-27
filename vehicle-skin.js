// Small implicit sculptor for the driver's hands. Input measurements are in
// millimetres. Rounded phalanges, palm pads and tendons are fused before
// meshing, so the wrist and bases of the fingers have no intersecting seams.
import * as T from 'three';
import {Batch,canvasMap,mat,mix,smooth,clamp,group,TAU} from './vehicle-mesh.js';

const V=T.Vector3;
function skinMap(){
  const map=canvasMap(384,384,(g,w,h)=>{
    let seed=2983654;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const img=g.createImageData(w,h);
    for(let i=0;i<w;i++)for(let j=0;j<h;j++){
      const n=(j*w+i)*4;
      const pore=(random()+random()+random()-1.5)*12;
      const broad=1.86*Math.sin(TAU*(i+j*.5)/96)+3.19*Math.sin(TAU*(j-i*.23)/44.7);
      const warm=1.97*Math.sin(TAU*i/48);
      img.data[n]=234+pore+broad+warm;img.data[n+1]=230+pore+broad-warm;
      img.data[n+2]=230+pore+broad-warm;img.data[n+3]=255;
    }
    g.putImageData(img,0,0);
    for(let j=0;j<972;j++){
      const x=random()*w,y=random()*h,s=random()*2.13;
      g.fillStyle=random()>.36?'#feece337':'#6a362d24';g.beginPath();g.ellipse(x,y,s*.7,s,random()*2,0,TAU);g.fill();
    }
    for(let n=0;n<122;n++){
      const x=random()*w,y=random()*h;
      g.strokeStyle=random()>.23?'#8f5c5121':'#fff4e457';
      g.lineWidth=.47+.61*random();g.beginPath();g.moveTo(x,y);
      g.quadraticCurveTo(x+2+random()*5,y-2,x+10*random(),y-5-random()*17);g.stroke();
    }
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;
  return map;
}
export function humanMaterials(){
  const grain=skinMap();
  const skin=mat(0xffffff,.629,.001,{map:grain,bumpMap:grain,bumpScale:.00047,envMapIntensity:.73});
  const nail=mat(0xffffff,.332,.021,{envMapIntensity:.923});
  // A low-energy, warm rim keeps fingers translucent against sunlight.
  skin.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float scatter = pow(clamp(1.0 - abs(dot(normal,normalize(vViewPosition))),0.0,1.0),2.6);
      outgoingLight += diffuseColor.rgb * (vec3(.026,.015,.013)+vec3(.159,.042,.022)*scatter);
      #include <opaque_fragment>`);
  };
  skin.customProgramCacheKey=()=> 'skin-warm-rim-1';
  return {skin,nail};
}

const edges=[];
for(let i=0;i<8;i++)for(let k=1;k<8;k*=2)if(!(i&k))edges.push(i,i+k);
const corner=new Float32Array(8);

// Surface nets generate one smooth shared vertex per intersected grid cell.
// The distance array is allocated once per sculpt, never per finger or frame.
function surface(d,nx,ny,nz,origin,pitch,joints,pose){
  const pos=[],rgb=[],uv=[],tri=[],ids=new Int32Array(d.length);
  const slab=nx*ny,deltas=[0,1,nx,nx+1,slab,slab+1,slab+nx,slab+nx+1];
  ids.fill(-1);
  function face(i,a,b){
    const c=ids[i],r=ids[i-a],s=ids[i-b],t=ids[i-a-b];
    if(d[i]<0)tri.push(c,r,t,c,t,s);else tri.push(c,s,t,c,t,r);
  }
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++){
    for(let i=1,n=i+j*nx+k*slab;i<nx-1;i++,n++){
      if(Math.abs(d[n])>pitch*3.48)continue;
      let mask=0;
      for(let f=0;f<8;f++){
        corner[f]=d[n+deltas[f]];
        if(corner[f]<0)mask|=1<<f;
      }
      if(!mask||mask===255)continue;
      let x=0,y=0,z=0,m=0;
      for(let e=0;e<edges.length;e+=2){
        const l=edges[e],r=edges[e+1],A=corner[l],B=corner[r];
        if((A<0)===(B<0))continue;
        const t=A/(A-B);
        x+=l&1?1:(l^r)&1?t:0;
        y+=l&2?1:(l^r)&2?t:0;
        z+=l&4?1:(l^r)&4?t:0;
        m++;
      }
      x=origin[0]+pitch*(i+x/m);y=origin[1]+pitch*(j+y/m);z=origin[2]+pitch*(k+z/m);
      ids[n]=pos.length/3;
      if(((mask&1)!==0)!==((mask&2)!==0))face(n,nx,slab);
      if(((mask&1)!==0)!==((mask&4)!==0))face(n,slab,1);
      if(((mask&1)!==0)!==((mask&16)!==0))face(n,1,nx);
      // Temperature and pressure variations at the joints. Contact shadows
      // between the fingers are sampled directly from the same distance field.
      let flush=0;
      for(let u=0;u<joints.length;u++){
        const a=joints[u],dx=x-a[0],dy=y-a[1],dz=z-a[2];
        flush=Math.max(flush,1-(dx*dx+dy*dy+dz*dz)/(a[3]*a[3]*3.35));
      }
      let occlusion=0;
      for(let u=0;u<3;u++){
        const step=deltas[1<<u]*3;
        const gradient=(d[n+step]+d[n-step]-2*d[n])/pitch;
        occlusion+=clamp(-gradient*.179);
      }
      const wrist=pose==='wheel'?smooth(45,76,z):0;
      const dorsum=pose==='wheel'?smooth(24,41,x)*smooth(9,24,z):0;
      const branch=y+z*.378-6.64*Math.sin(.066*z)-3.36*Math.cos(.127*z-.4);
      const veinA=smooth(2.84,.39,Math.abs(branch-1.55));
      const veinB=smooth(2.53,.506,Math.abs(branch+17.73-16.5*smooth(25,63,z)))*smooth(73,51,z);
      const veins=.78*dorsum*Math.max(veinA,veinB);
      const cuff=pose==='wheel'?smooth(83,108,z):0;
      const crease=wrist*(1-smooth(.2,1.74,Math.abs(z-76+.307*y-.18*x+1.57*Math.cos(.16*y))));
      const nailFold=pose==='wheel'?smooth(-.001,-.014,x*.001)*smooth(24,35,y)*smooth(20,25,z):0;
      const creaseK=1-smooth(.11,.926,Math.abs((y+.323*z+1.316*Math.cos(.175*x))%3.56-1.67));
      const contact=pose==='wheel'?smooth(34,17,Math.hypot(x+y*y*.00288,z)):0;
      const light=(1-.374*occlusion)*(1-.037*veins)*(1-.089*crease)*(1-.17*creaseK*nailFold)*(1-.457*contact)*(1-.306*cuff);
      rgb.push(light*(.421+.069*flush-.057*veins),light*(.204-.043*flush-.003*veins),light*(.126-.019*flush+.003*veins));
      uv.push((x+z*.543)/66,(y+z*.709)/65);
      pos.push(x*.001,y*.001,z*.001);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(tri);geo.computeVertexNormals();
  return geo;
}

export class Sculpt {
  constructor(pose='',pitch=1.726){
    this.pose=pose;this.pitch=pitch;this.parts=[];this.joints=[];this.nails=[];
  }
  // An anisotropically scaled capsule with a radius at each end.
  lobe(a,b=a,soft=4,sx=1,sy=1,sz=1){
    this.parts.push({a,b,soft,scale:[sx,sy,sz]});return this;
  }
  finger(nodes,nailNormal=null,soft=3.8,nailSize=1){
    for(let i=1;i<nodes.length;i++){
      this.lobe(nodes[i-1],nodes[i],i===1?soft:i===2?3.16:2.33);
      if(i===1||i===3||i===nodes.length-1)this.joints.push(nodes[i]);
    }
    if(nailNormal)this.nails.push({nodes,nailNormal,nailSize});
    return this;
  }
  finish(parent,m,name=this.pose){
    const pitch=this.pitch,origin=[Infinity,Infinity,Infinity],upper=[-Infinity,-Infinity,-Infinity];
    for(const part of this.parts){
      const {a,b,scale,soft}=part;
      const lo=[],hi=[];
      for(let i=0;i<3;i++){
        const pad=scale[i]*Math.max(a[3],b[3])+soft+pitch*2;
        lo[i]=Math.min(a[i],b[i])-pad;hi[i]=Math.max(a[i],b[i])+pad;
        origin[i]=Math.min(origin[i],lo[i]-pitch*4);upper[i]=Math.max(upper[i],hi[i]+pitch*4);
      }
      part.lo=lo;part.hi=hi;
    }
    const [nx,ny,nz]=upper.map((v,i)=>Math.ceil((v-origin[i])/pitch)+1);
    const plane=nx*ny,d=new Float32Array(plane*nz);d.fill(1e4);
    for(const {a,b,scale,lo,hi,soft} of this.parts){
      const [x0,y0,z0]=lo.map((v,i)=>Math.floor((v-origin[i])/pitch));
      const [x1,y1,z1]=hi.map((v,i)=>Math.ceil((v-origin[i])/pitch));
      const [sx,sy,sz]=scale;
      const dx=(b[0]-a[0])/sx,dy=(b[1]-a[1])/sy,dz=(b[2]-a[2])/sz;
      const inv=1/Math.max(.0001,dx*dx+dy*dy+dz*dz),dr=b[3]-a[3],mul=.25/soft;
      for(let k=z0;k<=z1;k++){
        const z=(origin[2]+k*pitch-a[2])/sz;
        for(let j=y0;j<=y1;j++){
          const y=(origin[1]+j*pitch-a[1])/sy,dp=y*dy+z*dz;
          for(let i=x0,n=x0+nx*j+plane*k;i<=x1;i++,n++){
            const x=(origin[0]+i*pitch-a[0])/sx;
            const t=Math.max(0,Math.min(1,(x*dx+dp)*inv));
            const X=x-dx*t,Y=y-dy*t,Z=z-dz*t;
            const f=Math.sqrt(X*X+Y*Y+Z*Z)-a[3]-dr*t;
            const prev=d[n],blend=Math.max(0,soft-Math.abs(f-prev));
            d[n]=Math.min(f,prev)-blend*blend*mul;
          }
        }
      }
    }
    const geom=surface(d,nx,ny,nz,origin,pitch,this.joints,this.pose);
    const obj=group(parent,name),mesh=new T.Mesh(geom,m.skin);
    mesh.name='Skin';obj.add(mesh);
    const trim=new Batch();
    for(const {nodes,nailNormal,nailSize} of this.nails){
      const last=nodes.at(-1),prev=nodes.at(-2),r=last[3];
      const tip=new V(...last);
      const axis=tip.clone().sub(new V(...prev)).normalize();
      const side=axis.clone().cross(new V(...nailNormal)).normalize();
      const normal=side.clone().cross(axis).normalize();
      const point=(u,v,k=0)=>{
        const x=(u-.5)*1.324*r*nailSize,roll=Math.abs(2*u-1);
        const t=mix(-.907,.584,v)*r*nailSize+(1-2*v)*roll**3*.25*r;
        const localR=mix(r,prev[3],clamp(-t/tip.distanceTo(new V(...prev))));
        const y=Math.sqrt(Math.max(0,localR*localR-x*x-Math.max(0,t)**2))+.41+k+.146*Math.sin(v*Math.PI)-.186*roll;
        return tip.clone().addScaledVector(side,x).addScaledVector(axis,t).addScaledVector(normal,y).multiplyScalar(.001).toArray();
      };
      trim.panel(m.nail,13,9,(u,v)=>[...point(u,v),.848+.113*Math.sin(Math.PI*u)],normal.toArray(),0xc79282);
      trim.panel(m.nail,13,2,(u,v)=>point(u,.896+.103*v,.088),normal.toArray(),0xe2c3ad);
      trim.curve(m.skin,12,u=>point(u,.032),.00046,4,0xb2755f);
      // Flexion folds proximal to the nail.
      for(let i=0;i<2;i++){
        const a=new V(...prev).addScaledVector(axis,.262-i*1.196);
        trim.curve(m.skin,10,u=>{
          const x=(u-.5)*.892*prev[3];
          return a.clone().addScaledVector(side,x).addScaledVector(axis,Math.abs(u-.5)*.734)
            .addScaledVector(normal,Math.sqrt(Math.max(0,prev[3]**2-x*x))+.416).multiplyScalar(.001).toArray();
        },.000177,3,0xb5755c);
      }
    }
    trim.finish(obj,'Cuticle',false,false);
    return obj;
  }
}
