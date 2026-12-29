// December 2026, facing the government building across the crossing.
import * as T from 'three';
import {rng} from './route.js';
import {boardTexture} from './mesh.js';
import {garland,skyline} from './kirov-illuminations.js';

// Survey datum is the paving, not the sprite or the raised foot of the cone.
const TAU=2*Math.PI,foot=.14,ray=1.26,crown=34-foot-ray,tip=crown-ray,radius=6.01;
function needles(small){
 const size=small?256:512,random=rng(27012);
 return boardTexture(size,size,(c,w,h)=>{
  c.fillStyle='#132619';c.fillRect(0,0,w,h);c.scale(w/512,h/512);
  for(let i=0;i<2700;i++){
   const x=random()*512,y=random()*512;
   const a=(random()-.5)*2.1,d=Math.sin(a),v=Math.cos(a);
   const length=11+random()*27;
   c.strokeStyle=['#203b28','#29432e','#3b5031','#65784f','#3b533a','#142d21','#849680'][i%7];
   c.beginPath();c.moveTo(x,y);c.lineTo(x+d*length,y+v*length);
   for(let j=0;j<length;j+=3){
    const l=2+(length-j)*.24;
    for(const s of [-1,1]){
     c.moveTo(x+j*d,y+j*v);
     c.lineTo(x+(j+l)*d+s*l*v,y+(j+l)*v-s*l*d);
    }
   }
   c.lineWidth=1.6;c.stroke();
  }
 });
}
function halo(){
 return boardTexture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  for(const [p,a] of [[0,1],[.12,.75],[.25,.32],[.56,.083],[1,0]])g.addColorStop(p,'rgba(255,244,215,'+a+')');
  c.fillStyle=g;c.fillRect(0,0,128,128);
 });
}
export function decemberTree(world,route){
 const x=-18344.01,z=-15444.88,small=world?.mobile;
 const root=new T.Group(),random=rng(20261220);
 root.name='Сквер Кирова · Иркутск 2027';
 root.position.set(x,(world?.paving(x,z)??route.past(x,z).y)+foot,z);
 root.rotation.y=.078;
 root.userData.fixtures=[['circle',x,root.position.y-.15,z,6.36,2.15,'park-tree']];
 function mesh(geo,mat,y){
  mat.userData.local=true;
  const obj=new T.Mesh(geo,mat);
  obj.position.y=y;root.add(obj);return obj;
 }
 const leaves=needles(small);
 leaves.wrapS=leaves.wrapT=T.RepeatWrapping;leaves.repeat.set(10,9);
 const canopy=new T.CylinderGeometry(.065,radius,tip,small?48:72,small?30:62,true);
 const v=canopy.attributes.position;
 for(let i=0;i<v.count;i++){
  const y=v.getY(i)+tip/2,sz=.112*(random()-.66)*Math.min(1,(tip-y)/2);
  const a=Math.atan2(v.getX(i),v.getZ(i));
  v.setXYZ(i,v.getX(i)+Math.sin(a)*sz,v.getY(i),v.getZ(i)+Math.cos(a)*sz);
 }
 canopy.computeVertexNormals();
 const pine=mesh(canopy,new T.MeshStandardMaterial({map:leaves,roughness:.96,emissiveMap:leaves,emissive:0x191711}),tip/2);
 pine.castShadow=!small;pine.receiveShadow=true;
 // Warm metal baubles stand proud of the strands, especially in daylight.
 const balls=new T.InstancedMesh(new T.SphereGeometry(1,small?5:7,small?3:5),
   new T.MeshStandardMaterial({color:0xe9bd54,roughness:.27,metalness:.46,emissive:0x5c3004}),96);
 balls.material.userData.local=true;
 for(let j=0;j<6;j++)for(let i=0;i<16;i++){
   const h=(3.12+j*3.43+(i%2?.28:-.24))*tip/27.48,r=radius*(1-h/tip)+.116;
   const a=TAU*(i+.48+.5*(j%2))/16,sz=.16-j*.013;
   balls.setMatrixAt(j*16+i,new T.Matrix4().makeScale(sz,sz,sz).setPosition(r*Math.sin(a),h,r*Math.cos(a)));
 }
 balls.addEventListener('sector-dispose',()=>balls.dispose());
 root.add(balls);
 const lamps=[];
 function lit(geo,map,y,cut){
  const mat=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,
   emissiveIntensity:0,roughness:.77,transparent:!cut,alphaTest:cut?.32:.015,depthWrite:cut,side:cut?T.DoubleSide:T.FrontSide});
  const obj=mesh(geo,mat,y);
  lamps.push(mat);return obj;
 }
 const design=garland(small);
 design.wrapS=T.RepeatWrapping;design.repeat.x=4;
 const garlands=lit(new T.CylinderGeometry(.1,radius+.092,tip,80,1,true,-Math.PI/4),design,tip/2,false);
 garlands.renderOrder=1;
 const town=skyline(small);
 // The illuminated arch faces the approach from Chkalova. One wrap, sixteen panels.
 town.wrapS=T.RepeatWrapping;
 lit(new T.CylinderGeometry(6.39,6.39,4.78,80,1,true,-2.215),town,2.34,true);
 const p=[],col=[];
 // Three-dimensional rays, alternately long and short.
 for(let j=0;j<12;j++){
  const a=j*TAU/12,r=j%3===0?ray:j%3===1?.92:.84;
  const apex=[Math.sin(a)*r,Math.cos(a)*r,0];
  const base=[[.149,0,0],[0,0,.191],[-.149,0,0],[0,0,-.191]];
  for(let k=0;k<4;k++){
   p.push(...apex);
   for(const i of [k,(k+1)%4]){
    const [u,h,w]=base[i];
    p.push(Math.cos(a)*u+Math.sin(a)*h,Math.cos(a)*h-Math.sin(a)*u,w);
   }
   for(let i=0;i<3;i++)col.push(1,k%2?.81:.91,k%2?.45:.74);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();
 const star=mesh(geo,new T.MeshStandardMaterial({vertexColors:true,emissive:0xfff8df,side:T.DoubleSide}),crown);
 mesh(new T.CylinderGeometry(.034,.051,1.43,6),new T.MeshStandardMaterial({color:0xb9965a}),crown-.71);
 // A second array of radial facets keeps the crown visible from Lenina.
 const cross=star.clone();cross.rotation.y=Math.PI/2;cross.scale.setScalar(.92);root.add(cross);
 const spill=new T.MeshBasicMaterial({map:halo(),color:0xffac47,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
 const reflection=mesh(new T.PlaneGeometry(34,34),spill,.22);
 reflection.rotation.x=-Math.PI/2;
 const bloom=new T.SpriteMaterial({map:halo(),transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
 const flare=new T.Sprite(bloom);flare.userData.keep=true;
 flare.position.y=crown;flare.scale.setScalar(10.5);root.add(flare);
 root.addEventListener('sector-dispose',()=>{bloom.map.dispose();bloom.dispose()});
 root.userData.clock=minute=>{
  const darkness=1-T.MathUtils.smoothstep(Math.min(minute,1440-minute),424,557);
  lamps[0].opacity=.81+.19*darkness;
  lamps[0].emissiveIntensity=.025+darkness*(small?5.4:3.36);
  lamps[1].emissiveIntensity=.14+darkness*2.7;
  pine.material.emissive.setHex(0xffbb39);
  pine.material.emissiveIntensity=.035+darkness*.66;
  star.material.emissiveIntensity=.04+darkness*(small?6.5:5.7);
  bloom.opacity=darkness;
  spill.opacity=darkness*.58;
 };
 root.userData.clock(780);
 return root;
}
