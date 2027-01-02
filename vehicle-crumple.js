// Local plastic deformation for both of the owner's GLBs. Only external
// panels, roof lining, lamp assemblies and brightwork are eligible. Original GLTF buffers
// are retained intact, including quantisation, normals and per-vertex colours.
import * as T from 'three';
import {clamp,smooth} from './vehicle-mesh.js';
import {identifySteps,hinges,bend,breakaway,LEFT,WING} from './vehicle-joints.js';
import {intact,condition,brokenWheels} from './jetta-damage.js';
import {scratches,paintUVSteps} from './roof-scuffs.js';
import {bootHinge,createOpenings} from './vehicle-latches.js';

const sq=x=>x*x;
const deformable=/^(?:Frame_(?:LightGrey|CandyWhite|Seal|BlackPiano|Steel|Deep|BlackTrim|Alloy|BrightChrome|Letters|Retroreflective|Reflector|Bezel|Amber|Garnet|Ruby|Chalk|BlackMetal)|Door_[LR]_(?:CandyWhite|Grain|SoftTouch|Alloy|BlackPiano|BrightChrome|Steel|BlackTrim|Indicator)|OwnerPlate_[FR]|OwnerLight_.+|Crystal_(?:Front|Rear)_.+)$/;
const paint=/_CandyWhite$/;
const threshold=2.1,capacity=18;

// Work in the rest coordinates of the sprung body. An open door keeps its
// local dent when it moves, and changing the render preset does not place
// dents in the coordinate system of a partly opened door or a spinning tyre.
function bodyFrame(mesh,model){
  const matrix=new T.Matrix4(),hinge=new T.Matrix4();
  for(let o=mesh;o;o=o.parent){
    if(/^Door_[LR]$/.test(o.name))matrix.premultiply(hinge.makeTranslation(...o.position));
    else{o.updateMatrix();matrix.premultiply(o.matrix)}
    if(o===model)break;
  }
  return matrix;
}
function scan(rig){
  const layers=[];
  rig.model.traverse(o=>{
    if(!o.isMesh||!deformable.test(o.name)||o.geometry.morphAttributes.position)return;
    const source=o.geometry,frame=bodyFrame(o,rig.model);
    if(!source.boundingBox)source.computeBoundingBox();
    const box=source.boundingBox.clone().applyMatrix4(frame);
    if(box.min.y>1.57||box.max.y<.122)return;
    const mirrorOnly=/^Door_[LR]_(?:Grain|SoftTouch|Alloy|BlackPiano|Indicator)$/.test(o.name);
    layers.push({o,source,frame,box,paint:paint.test(o.name),dirty:false,liner:o.name==='Frame_LightGrey',
      mirrorOnly:mirrorOnly?o.name[5]==='L'?LEFT:LEFT+1:0});
  });
  return {rig,layers,boot:bootHinge(rig),lights:layers.filter(o=>/^OwnerLight_|^Crystal_Front_[LR]_(?:Fog|H7)Lens|^Crystal_Rear_[LR]_RedPMMA/.test(o.o.name))};
}

// Use the same longest-edge rule on both faces sharing an edge. In particular
// the numberplate, door skins and strips of trim contain edges over 50 cm long.
// Subdividing just these edges prevents a straight triangle bridging the dent.
function* refineSteps(layer,sliced=false){
  const {source,frame,o}=layer;
  const attr=source.attributes,geo=new T.BufferGeometry();
  const threshold=layer.liner?.068:layer.paint?.103:o.name==='Frame_Retroreflective'?.047:
    o.name==='Frame_Letters'?.058:/_(?:BlackTrim|Seal)$/.test(o.name)?.147:0;
  let index=source.index?.array||Uint32Array.from({length:attr.position.count},(_,i)=>i),split=null;
  if(threshold){
    const p=attr.position,limit=sq(threshold/frame.getMaxScaleOnAxis());
    const raw=!p.normalized&&!p.isInterleavedBufferAttribute&&p.itemSize===3&&p.array.length===p.count*3;
    const coords=raw?Array.from(p.array):[];
    if(!raw)for(let i=0;i<p.count;i++){
      if(sliced&&i%2048===0)yield;
      coords.push(p.getX(i),p.getY(i),p.getZ(i))
    }
    const edges=new Map(),tri=[];
    split=[];
    function mid(a,b){
      const k=a<b?a*1048576+b:b*1048576+a;
      let id=edges.get(k);
      if(id===undefined){
        id=coords.length/3;edges.set(k,id);split.push(a,b);
        for(let i=0;i<3;i++)coords.push((coords[3*a+i]+coords[3*b+i])*.5);
      }
      return id;
    }
    function distance(a,b){
      return sq(coords[a*3]-coords[b*3])+sq(coords[a*3+1]-coords[b*3+1])+sq(coords[a*3+2]-coords[b*3+2]);
    }
    function divide(a,b,c){
      const ab=distance(a,b),bc=distance(b,c),ca=distance(c,a);
      if(ab<=limit&&bc<=limit&&ca<=limit){tri.push(a,b,c);return}
      if(bc>ab&&bc>=ca){const f=mid(b,c);divide(b,f,a);divide(f,c,a)}
      else if(ca>ab){const f=mid(c,a);divide(c,f,b);divide(f,a,b)}
      else{const f=mid(a,b);divide(a,f,c);divide(f,b,c)}
    }
    for(let i=0;i<index.length;i+=3){
      if(sliced&&i%1536===0)yield;
      divide(index[i],index[i+1],index[i+2])
    }
    index=tri;
  }
  if(sliced)yield;
  geo.setIndex(Array.isArray(index)?index:new T.BufferAttribute(index.slice(),1));
  // Web uses signed shorts in mesh-local units. Writing a dent back to
  // those arrays would wrap at 32767, especially on the tiny lamp meshes.
  for(const name in attr){
    if(sliced)yield;
    const src=attr[name],n=src.itemSize,original=src.count;
    const array=new Float32Array((original+(split?split.length/2:0))*n);
    // Identical Float32 conversion for contiguous unnormalised attributes.
    // Quantised normalised and interleaved buffers retain the getter path.
    if(!src.normalized&&!src.isInterleavedBufferAttribute&&src.array.length===original*n)array.set(src.array);
    else for(let i=0;i<original;i++){
      if(sliced&&i%2048===0)yield;
      for(let j=0;j<n;j++)array[n*i+j]=src.getComponent(i,j)
    }
    if(split)for(let k=0;k<split.length;k+=2){
      if(sliced&&k%4096===0)yield;
      const dest=(original+k/2)*n,a=n*split[k],b=n*split[k+1];
      for(let j=0;j<n;j++)array[dest+j]=.5*(array[a+j]+array[b+j]);
    }
    geo.setAttribute(name,new T.BufferAttribute(array,n));
  }
  // Every split is a midpoint. The source box encloses the undeformed
  // mesh including all subdivisions, with a margin for float rounding.
  if(sliced)yield;
  layer.restBox=source.boundingBox.clone();
  const b=layer.restBox;
  b.expandByScalar(1e-6*Math.max(1,b.min.length(),b.max.length()));
  geo.boundingBox=b.clone();geo.boundingSphere=new T.Sphere();
  b.getBoundingSphere(geo.boundingSphere);
  layer.geo=geo;
  const {position,normal,color}=geo.attributes;
  layer.rest=position.array.slice();layer.norm=normal?.array.slice();
  // Keep the original coloured vertices for recoverable abrasion. Do not
  // touch lenses with live optics, the registration or the interior.
  layer.abrasion=!layer.paint&&/^(?:Frame_(?:BlackTrim|Seal|BlackPiano|Steel|Alloy|BrightChrome|Ruby|Amber|Garnet|Bezel|BlackMetal)|Door_[LR]_(?:BlackTrim|Steel|BrightChrome))$/.test(o.name);
  layer.rgb=layer.paint&&color?color.array.slice():null;
  layer.world=position.clone().applyMatrix4(frame).array;
  layer.normalFrame=new T.Matrix3().getNormalMatrix(frame);
  layer.inverseNormal=layer.normalFrame.clone().invert();
  layer.inverseOffset=new T.Matrix3().setFromMatrix4(frame.clone().invert());
  if(sliced)yield;
  yield* identifySteps(layer,sliced);
  // The door handle inserts share the grain batch with the mirror and
  // cabin. Both GLBs keep the inserts together. Select by body position
  // once when the mirror splits, skipping an unfamiliar disjoint layout.
  if(layer.mirrorOnly&&o.name.endsWith('_Grain')){
    const p=layer.world;
    let start=-1,end=-1;
    for(let i=0;i<p.length;i+=3){
      if(p[i+2]<-.02||p[i+2]>.19||p[i+1]<.78||p[i+1]>.85||Math.abs(p[i])<.85)continue;
      if(start<0)start=i;
      else if(i!==end){start=-1;break}
      end=i+3;
    }
    if(start>=0&&end-start<=3*192){layer.handleStart=start;layer.handleEnd=end}
  }
  if(layer.paint)yield* paintUVSteps(layer,sliced);
  return geo;
}
function refine(layer){
  const job=refineSteps(layer);let result;
  do{result=job.next()}while(!result.done);
  return result.value
}

// Same bounded response at all three normal samples. Interpolating tanh
// at 1/1024 intervals keeps the position error below 0.1 micrometre.
const response=Float32Array.from({length:4097},(_,i)=>Math.tanh(i/1024));
function saturate(x){
  const u=Math.abs(x)*1024;
  if(u>=4096)return Math.tanh(x);
  const i=u|0,a=response[i],y=a+(response[i+1]-a)*(u-i);
  return x<0?-y:y
}
const put=(out,x,y,z)=>{out.x=x;out.y=y;out.z=z};
function sheet(x,y,z,list,out){
  put(out,0,0,0);
  const ax=Math.abs(x),az=Math.abs(z);
  if(y>1.22){
    // Shared in-plane coordinates keep the roof and fabric together.
    // Fade before the bonded glass, door rails and rear screen.
    // The fixed textured console mount sits under the forward seam.
    // Blend the steel, liner and trim around its common footprint.
    const mount=1-smooth(.359,.055,ax)*smooth(.159,-.166,z);
    const edge=smooth(.568,.401,ax)*smooth(-.278,-.126,z)*smooth(1.025,.775,z);
    if(!edge)return 0;
    let dent=0,scuff=0,collapse=0;
    for(const h of list)if(h.roof){
      const u=(x-h.roofX)/.62,v=(z-h.roofZ)/.78,q=1-u*u-v*v;
      if(q<=0)continue;
      const weight=q*q*edge*h.roofLoad;
      dent+=weight*(.202+.047*Math.cos(u*13+v*6));
      collapse+=weight*h.collapse;
      const scratch=Math.abs(Math.sin(u*19-v*5+.42*Math.sin(4*v)));
      scuff=Math.max(scuff,weight*(.18+.68*smooth(.42,.07,scratch)))
    }
    if(!dent)return 0;
    // Reserve room for hair throughout the driver's recoil, then for
    // both headrests. Low trim approaches the safety envelope smoothly.
    const seat=smooth(.245,.128,Math.abs(ax-.36));
    const head=smooth(.274,.132,Math.abs(z+.07));
    const floor=1.242+(list.skin?.029:0)+seat*(.052*smooth(.324,.191,Math.abs(z-.06))+.043*head);
    // The compressed headliner follows the steel between the same rails.
    // Leave room for different triangle spans at the windscreen seam.
    const stroke=.158+.041*Math.min(1,collapse);
    const travel=mount*stroke*Math.tanh((dent+.083*collapse)/stroke);
    const reserve=list.liner?.005*smooth(0,.026,travel):0;
    out.y=-Math.min(Math.max(0,y-floor),travel+reserve);
    return scuff*.8
  }
  if(y<.115||y>1.14||ax<.587&&az<1.267)return 0;
  const apron=smooth(1.267,1.938,az);
  const side=smooth(.587,.843,ax);
  const belt=.942+apron*(z<0?.018:.198);
  if(y>belt)return 0;
  const well=Math.sqrt(sq(az-1.3255)+sq(Math.max(0,y-.3305)));
  const guard=1-smooth(.532,.319,well)*smooth(.51,.705,ax);
  const scale=Math.max(side,apron)*guard*smooth(.116,.208,y)*smooth(belt,belt-.132,y);
  if(scale<=.00001)return 0;
  let dx=0,dy=0,dz=0,dark=0;
  for(let i=0;i<list.length;i++){
    const h=list[i];
    // Roof contacts use the dedicated field above. During full replay
    // their synthetic side normal must not dent the door below the belt.
    if(h.roof)continue;
    const X=x-h.x,Y=y-h.y,Z=z-h.z;
    if(Math.abs(X)>.891||Math.abs(Y)>h.height||Math.abs(Z)>.891)continue;
    const u=(X*h.nz-Z*h.nx)/h.width;
    const v=Y/h.height,d=(X*h.nx+Z*h.nz)/.859;
    const r=u*u+v*v+d*d;
    if(r>=1)continue;
    const shape=sq(1-r)*(1+.85*r);
    const seam=v+.19*u+.041*Math.sin(6*u+.271);
    const crease=Math.exp(-sq(seam/.196));
    const fold=Math.exp(-sq((v-.387*u-.19)/.178));
    const ridge=.197*Math.exp(-sq((r-.61)/.155))*smooth(1,.714,r);
    const pressure=h.depth*scale;
    const inward=pressure*(shape*(.814+.173*crease+.086*fold+.034*Math.sin(14*u+4*v))-ridge);
    dx-=h.nx*inward;dz-=h.nz*inward;
    // Buckle the shoulders of the dent instead of driving the door card
    // through the seats. Two opposing folds leave a raised diagonal seam.
    const load=pressure*shape;
    dy+=load*(.074+.107*v+.063*Math.sin(7.5*u)+(.147+.098*h.fold)*(crease-fold));
    // A direct, severe side strike drags the arch lip into the tyre.
    if(h.arch&&well<.537&&ax>.682){
      const curl=h.arch*smooth(.537,.365,well)*smooth(.682,.805,ax)*shape;
      dy-=curl*(y-.3305)*.51;
      dz-=curl*(z-Math.sign(z)*1.3255)*.51
    }
    if(az<1.6){
      dx+=h.nx*load*((.37+.18*h.fold)*fold+.13*crease);
      // A hard door strike gathers metal along the belt, preserving
      // the lateral limit at the inner door card and the wheel envelope.
      dz+=load*(.17+h.gather*smooth(.98,.64,az))*(fold-crease);
    }else if(z>1.7&&h.nz>.45){
      dy+=load*(.53+.48*h.fold)*smooth(.63,.91,y)*Math.cos(11*u+3*v);
      // A second diagonal ridge fades before the rear glass and the
      // plate recess. The lower valance and wheel arch are unaffected.
      if(y>.92&&z>1.82&&h.fold){
        const lid=smooth(.92,1.005,y)*smooth(1.82,2.01,z)*smooth(.62,.44,ax);
        const returnFold=smooth(.152,.012,Math.abs(z-2.058-.128*x*Math.sign(h.x||1)));
        const deck=lid*pressure*smooth(1,.36,r);
        dy+=deck*(h.fold*(.17*returnFold-.049)+h.deck*(.29*returnFold-.069));
        dz-=deck*h.deck*(.26+.087*returnFold)
      }
    }
    dark+=shape*scale*(.16+.225*crease+.093*fold)*clamp(h.depth/.139);
  }
  if(!dark)return 0;
  // Keep the side skin outside the authored inner door card. The deeper
  // end zones have room to fold against the under-bumper structure.
  const limitX=.091+.128*apron,limitZ=z<0?.508:.431;
  const limitY=.083+.107*apron+.033*smooth(.65,.39,well);
  // Keep the wheel-contact region exact. Beyond 0.86 m even the
  // maximum end travel cannot enter the 0.2705 m failure radius.
  if(well<.86&&ax>.65)put(out,limitX*Math.tanh(dx/limitX),limitY*Math.tanh(dy/limitY),limitZ*Math.tanh(dz/limitZ));
  else put(out,limitX*saturate(dx/limitX),limitY*saturate(dy/limitY),limitZ*saturate(dz/limitZ));
  return Math.min(.497,dark);
}

// The thin registration plate and its glyphs bend as a sheet across
// the holder. A common affine field stops a sparse dark support triangle
// penetrating the white reflective film, which sits only 0.1 mm above it.
function plateField(list,y,z){
  const a=new T.Vector3(),b=new T.Vector3();
  const active=sheet(-.267,y,z,list,a)+sheet(.267,y,z,list,b);
  return active?{a,b,y,z}:null;
}
function field(x,y,z,list,out){
  const dark=sheet(x,y,z,list,out);
  if(Math.abs(x)>.483||Math.abs(z)<2.091)return dark;
  const plate=z<0?list.front:list.rear;
  if(!plate)return dark;
  const w=smooth(.49,.276,Math.abs(x))*smooth(.163,.071,Math.abs(y-plate.y))*
    smooth(.119,.041,Math.abs(z-plate.z));
  if(!w)return dark;
  const t=(.267+x)/.534;
  const a=w*(1-t)*.914,b=w*t*.914;
  out.x=out.x*(1-w)+plate.a.x*a+plate.b.x*b;
  out.y=out.y*(1-w)+plate.a.y*a+plate.b.y*b;
  out.z=out.z*(1-w)+plate.a.z*a+plate.b.z*b;
  return Math.max(w*.002,dark);
}
const D=new T.Vector3(),e1=new T.Vector3(),e2=new T.Vector3(),N=new T.Vector3();
const dx=new T.Vector3(),dy=new T.Vector3(),offset=new T.Vector3();
const eps=.00131;
// Short streaks on trim and brightwork follow the tangent of the hit.
// Sample only at displaced vertices, never in the normal stencil or the
// render loop. The original UVs, textures and material programs survive.
function abrade(x,y,z,list,dark){
  if(y>.985||Math.abs(x)<.758&&Math.abs(z)<1.956)return 0;
  let amount=0;
  for(let i=0;i<list.length;i++){
    const h=list[i];
    if(h.roof)continue;
    const a=x-h.x,b=z-h.z,v=y-h.y;
    if(Math.abs(v)>.31||Math.abs(a*h.nx+b*h.nz)>.355)continue;
    const u=(a*h.nz-b*h.nx)/h.width;
    if(Math.abs(u)>.81)continue;
    const line=v+.079*u+.013*u*u;
    const edge=Math.min(Math.abs(line),Math.abs(line-.041),Math.abs(line+.057));
    amount=Math.max(amount,smooth(.016,.002,edge)*smooth(.81,.25,Math.abs(u)))
  }
  return amount*Math.min(.74,.085+dark*2.7)
}
function insideTyre(x,y,z,dx,dy,dz){
  const rz=z-Math.sign(z)*1.3255,ry=y-.3305;
  const lateral=Math.abs(x+dx)-(z<0?.7725:.771);
  return Math.abs(lateral)<.103&&sq(ry)+sq(rz)>sq(.334)&&
    sq(ry+dy)+sq(rz+dz)<sq(.2705)&&sq(dx)+sq(dy)+sq(dz)>sq(.112);
}
// A fully folded arch no longer changes the mesh. On an actual hard repeat
// read its existing painted vertices, not contact energy, to check the tyre.
function foldedArchTouches(current,h){
  const v=new T.Vector3(),m=new T.Matrix3(),side=Math.sign(h.x),end=Math.sign(h.z);
  for(const l of current.layers){
    if(!l.paint||!l.written||!l.box.intersectsBox(h.bounds))continue;
    const pos=l.geo.attributes.position,rest=l.rest,world=l.world;
    m.setFromMatrix4(l.frame);
    for(let i=0;i<world.length;i+=3){
      const x=world[i],y=world[i+1],z=world[i+2],part=l.tags[i/3];
      if(part>=3||part===1||y>=.83||x*side<=.657||z*end<=0||
         sq(x-h.x)+sq(z-h.z)>=sq(.733))continue;
      v.set(pos.array[i]-rest[i],pos.array[i+1]-rest[i+1],pos.array[i+2]-rest[i+2]).applyMatrix3(m);
      if(insideTyre(x,y,z,v.x,v.y,v.z))return true;
    }
  }
  return false;
}
function displace(layer,list,focus,states){
  const geo=layer.geo||refine(layer);
  const {position,normal,color}=geo.attributes;
  const {world,rest,norm}=layer;
  let rgb=layer.rgb;
  const partial=focus&&layer.dirty;
  const restored=layer.written&&!partial;
  const box=geo.boundingBox;
  if(!partial)box.copy(layer.restBox);
  if(restored){
    position.array.set(rest);if(norm)normal.array.set(norm);
    if(rgb)color.array.set(rgb);
  }
  let changed=false;
  const bounds=focus?.bounds,min=bounds?.min,max=bounds?.max;
  for(let i=layer.handleStart||0,end=layer.handleEnd||world.length;i<end;i+=3){
    const x=world[i],y=world[i+1],z=world[i+2];
    if(bounds&&(x<min.x||y<min.y||z<min.z||x>max.x||y>max.y||z>max.z))continue;
    // The light-grey batch includes lower trim as well as the ceiling.
    if(layer.liner&&y<=1.22)continue;
    const part=layer.tags[i/3];
    if(part>=LEFT||layer.door&&!layer.paint&&Math.abs(x)<.763)continue;
    if(focus&&!focus.roof){
      const forced=(part===WING?states.wings[+(x>0)]:states[part])?.hit===focus;
      const plate=Math.abs(z)>2.091&&Math.abs(x)<.49&&Math.abs(y-(z<0?.476:.7988))<.168;
      if(!forced&&!plate){
        const X=x-focus.x,Z=z-focus.z;
        if(sq((X*focus.nz-Z*focus.nx)/focus.width)+sq((y-focus.y)/focus.height)+
          sq((X*focus.nx+Z*focus.nz)/.859)>=1)continue;
      }
    }
    const dark=field(x,y,z,list,D)+bend(x,y,z,part,states,D);
    if(!dark)continue;
    changed=true;
    // Require painted metal to move from outside the nominal tyre to
    // at least 60 mm inside it. Exclude bumper fragments and hood.
    if(states.strike&&layer.paint&&part<3&&part!==1&&y<.83&&Math.abs(x)>.657){
      const p=states.strike;
      if(sq(x-p.x)+sq(z-p.z)<sq(.733)&&insideTyre(x,y,z,D.x,D.y,D.z)){
        states.intrusion|=1<<((z>0?2:0)+(x>0?1:0))
      }
    }
    offset.copy(D).applyMatrix3(layer.inverseOffset);
    position.array[i]=rest[i]+offset.x;position.array[i+1]=rest[i+1]+offset.y;position.array[i+2]=rest[i+2]+offset.z;
    // Expand only for newly written vertices, in the same mesh-local
    // coordinates the renderer sees. Old extrema are safe on partial hits.
    box.expandByPoint(offset.fromArray(position.array,i));
    // Untouched trim keeps its single original colour buffer. Allocate
    // the undo copy on the first marked vertex, never on a frame tick.
    const wear=layer.abrasion&&color?abrade(x,y,z,list,dark):0;
    if(wear&&!rgb)rgb=layer.rgb=color.array.slice();
    if(rgb){
      const j=i/3*color.itemSize,t=1-(layer.abrasion?wear:dark);
      color.array[j]=rgb[j]*t;color.array[j+1]=rgb[j+1]*t;color.array[j+2]=rgb[j+2]*t;
    }
    if(!norm)continue;
    // Transport the authored split normals with the local deformation
    // gradient. Recomputing smooth normals would erase the stamped chamfers.
    N.fromArray(norm,i).applyMatrix3(layer.normalFrame).normalize();
    if(Math.abs(N.y)<.886)e1.set(-N.z,0,N.x).normalize();
    else e1.set(N.y,-N.x,0).normalize();
    e2.crossVectors(N,e1);
    e1.multiplyScalar(eps);e2.multiplyScalar(eps);
    field(x+e1.x,y+e1.y,z+e1.z,list,dx);
    field(x+e2.x,y+e2.y,z+e2.z,list,dy);
    if(part){bend(x+e1.x,y+e1.y,z+e1.z,part,states,dx);bend(x+e2.x,y+e2.y,z+e2.z,part,states,dy)}
    dx.sub(D).add(e1);dy.sub(D).add(e2);
    N.crossVectors(dx,dy).applyMatrix3(layer.inverseNormal).normalize();
    if(N.lengthSq()>.1)N.toArray(normal.array,i);
  }
  if(partial&&!changed)return;
  layer.written=changed;layer.dirty=changed||!!layer.mask;
  layer.o.geometry=layer.dirty?geo:layer.source;
  if(changed||restored){
    position.needsUpdate=true;
    if(norm)normal.needsUpdate=true;
    if(rgb)color.needsUpdate=true;
    box.getBoundingSphere(geo.boundingSphere);
  }
}
function undo(layer){
  // A roof strike can open the boot without touching the rear lights.
  // The seam splitter reads cached geometry even for those untouched
  // layers, so switching the visible mesh back to source is not enough.
  if(layer.written){
    const {geo,rest,norm,rgb}=layer;
    const {position,normal,color}=geo.attributes;
    position.array.set(rest);position.needsUpdate=true;
    if(norm){normal.array.set(norm);normal.needsUpdate=true}
    if(rgb){color.array.set(rgb);color.needsUpdate=true}
    geo.boundingBox.copy(layer.restBox).getBoundingSphere(geo.boundingSphere);
    layer.written=false;
  }
  if(layer.mask){layer.geo.setIndex(layer.originalIndex);layer.mask=0}
  if(layer.dirty){layer.o.geometry=layer.source;layer.dirty=false}
}
function draw(current,hits,parts,focus=null,restoring=false,strike=null){
  if(!current)return;
  const states=hinges(hits,hits.length>1&&current.rig.model.parent?.userData.foldFront);
  states.strike=strike;states.intrusion=0;
  const front=plateField(hits,.4757,-2.211),rear=plateField(hits,.7988,2.291);
  for(const layer of current.layers){
    if(layer.liner&&!(focus?focus.roof:hits.some(h=>h.roof)))continue;
    if(layer.mirrorOnly){
      const detached=!!(states.detach&(1<<layer.mirrorOnly));
      if(!detached){
        // A door pull belongs to the painted door, not to the mirror.
        // Only a same-door side contact whose field can reach the small
        // authored handle box may prepare the cached grain vertex range.
        if(!layer.o.name.endsWith('_Grain'))continue;
        const side=layer.mirrorOnly===LEFT?-1:1;
        const reaches=hits.some(h=>{
          if(h.roof||h.x*side<=.641||h.nx*side<=.494)return false;
          const X=.89*side-h.x,Y=.815-h.y,Z=.085-h.z;
          const nx=Math.abs(h.nx),nz=Math.abs(h.nz);
          const u=Math.max(0,Math.abs(X*h.nz-Z*h.nx)-(.04*nz+.105*nx))/h.width;
          const v=Math.max(0,Math.abs(Y)-.035)/h.height;
          const d=Math.max(0,Math.abs(X*h.nx+Z*h.nz)-(.04*nx+.105*nz))/.859;
          return sq(u)+sq(v)+sq(d)<1;
        });
        if(!reaches&&!layer.written)continue;
      }
      if(!layer.geo)refine(layer);
      if(!layer.handleEnd)continue;
    }
    if(focus&&!layer.box.intersectsBox(focus.bounds))continue;
    const local=hits.filter(h=>layer.box.intersectsBox(h.bounds)&&(!focus||h.bounds.intersectsBox(focus.bounds)));
    local.front=front;local.rear=rear;local.skin=layer.paint;local.liner=layer.liner;
    if(local.length)displace(layer,local,focus,states);
    else undo(layer);
  }
  for(const light of current.lights){
    const fog=/Fog/.test(light.o.name);
    light.o.userData.broken=!!(fog&&states[3]?.off)||hits.some(h=>{
      if(h.impact<(fog?7.4:9.6))return false;
      const spread=.136+clamp((h.impact-7.4)/14.41)*.235;
      return light.box.distanceToPoint(new T.Vector3(h.x,h.y,h.z))<spread;
    });
  }
  scratches(current,hits);
  parts.apply(current,states,restoring);
  return states;
}
function snap(current,p){
  const q=new T.Vector3(),result=p.clone();
  let best=Infinity;
  for(const layer of current.layers){
    if(!layer.paint)continue;
    const positions=layer.source.attributes.position;
    for(let i=0;i<positions.count;i++){
      q.fromBufferAttribute(positions,i).applyMatrix4(layer.frame);
      if(q.y<.176||q.y>.841||Math.abs(q.x)<.651&&Math.abs(q.z)<1.511)continue;
      const d=sq(p.x-q.x)+.591*sq(p.y-q.y)+sq(p.z-q.z);
      if(d<best){best=d;result.copy(q)}
    }
  }
  return result;
}

export function createCrumple(){
  const hits=[],cache=new Map(),parts=breakaway(),openings=createOpenings();
  const wheels=brokenWheels();
  let current=null,state=intact;
  function refresh(focus,restoring=false,saved=null,strike=null){
    const result=draw(current,hits,parts,focus,restoring,strike);
    if(!current)return;
    const before=state;
    state=condition(hits,result.detach,saved||before,result.intrusion);
    wheels.apply(current,state,restoring?0:state.wheelMask&~before.wheelMask);
    syncBoot();
  }
  // Same desktop-only CPU caches and selection as the idle preflight.
  // During a loading screen, finish them BEFORE play may receive its first
  // hit. No GPU uploads, shader compilation, visible mesh swaps, or extra
  // mobile allocation. Yield between tasks to keep progress/abort serviceable.
  function prime(entry,loading=false){
    if(typeof requestIdleCallback!=='function'||globalThis.document?.documentElement?.hasAttribute('data-mobile'))return;
    const queue=entry.layers.filter(layer=>!layer.geo&&!layer.mirrorOnly&&layer.source.attributes.position.count>512);
    const plans=[];
    queue.sort((a,b)=>a.source.attributes.position.count-b.source.attributes.position.count);
    const pending=()=>queue.length||plans.length;
    const work=()=>{
      if(queue.length){
        const layer=queue.pop();
        if(!layer.geo)refine(layer);
        plans.push(layer);
      }else entry.boot.prime(plans.shift());
    };
    if(loading&&pending())return (async()=>{
      // Publish a complete cache layer only; a cancelled or failed optional
      // warmup must leave lazy damage working on the original intact rig.
      let job=null,commit=null,release=null;
      try{
        while(current===entry&&(job||pending())){
          await new Promise(resolve=>setTimeout(resolve,0));
          if(current!==entry)return;
          const start=performance.now();
          do{
            if(!job){
              if(queue.length){
                const layer=queue.pop();
                if(layer.geo){plans.push(layer);continue}
                const temp={...layer};
                job=refineSteps(temp,true);
                commit=()=>{Object.assign(layer,temp);plans.push(layer)};
                release=()=>temp.geo?.dispose();
              }else{
                job=entry.boot.primeSteps(plans.shift());commit=()=>{};release=null;
              }
            }
            const result=job.next();
            if(result.done){commit();job=commit=release=null}
          }while(current===entry&&(job||pending())&&performance.now()-start<8)
        }
      }finally{if(job){job.return();release?.()}}
    })();
    const next=deadline=>{
      if(current!==entry)return;
      do{work()}while(pending()&&deadline.timeRemaining()>8);
      if(pending())requestIdleCallback(next);
    };
    if(pending())requestIdleCallback(next);
  }
  function attach(rig,loading=false){
    if(!rig){current=null;return}
    if(!cache.has(rig))cache.set(rig,scan(rig));
    current=cache.get(rig);refresh(null,true);return prime(current,loading);
  }
  function syncBoot(){
    if(!current||!openings.latches[2])return;
    current.boot.sync(current.layers,refine);
    current.boot.pose(openings.angles[2]);
  }
  function record(h,same){
    // Evaluate the actual velocity before merging nearby cosmetic contacts.
    const roofStrike=h.roof?h:null;
    const hard=!h.roof&&h.impact>=27;
    const old=hits[same];
    let full=false;
    if(old){
      // Keep the original contact patch and sum plastic work. Tiny repeat
      // taps on a saturated fold must not trigger a full mesh rebuild.
      const speed=2+Math.hypot(old.impact-2,h.impact-2);
      if(old.impact>=42||speed-old.impact<.065){
        if(!hard||!h.arch)return false;
        const bit=1<<((h.z>0?2:0)+(h.x>0?1:0));
        if(state.wheelMask&bit)return false;
        const miss=old.archMiss;
        if(miss?.state===state&&miss.x===h.x&&miss.z===h.z)return false;
        if(!foldedArchTouches(current,h)){
          old.archMiss={state,x:h.x,z:h.z};
          return false;
        }
        state=condition(hits,state.partMask,state,bit);
        wheels.apply(current,state,bit);
        return 'wheel-only';
      }
      h=makeHit(new T.Vector3(old.x,old.y,old.z),old.nx,old.nz,Math.min(42,speed));
      hits[same]=h
    }else if(hits.length<capacity)hits.push(h);
    else{
      // Do not discard the contacts that hold a broken joint or the roof.
      const joints=hinges(hits,current.rig.model.parent?.userData.foldFront);
      const keep=new Set(joints.concat(joints.wings).filter(Boolean).map(s=>s.hit));
      let index=-1;
      for(let i=0;i<hits.length;i++)if(!keep.has(hits[i])&&!hits[i].roof&&
        (index<0||hits[i].impact<hits[index].impact))index=i;
      if(index<0||hits[index].impact>=h.impact)return false;
      hits[index]=h;full=true
    }
    // Roof latches already accumulate strain per strike. Only the shell
    // and direct panel latches need the merged deformation.
    openings.hit(roofStrike||h);
    refresh(full?null:h,false,null,hard?h:null);return true
  }
  function damage({x,y=.522,z,impact,nx=0,nz=0,roof=false}={}){
    if(!current||![x,y,z,impact,nx,nz].every(Number.isFinite)||impact<threshold)return false;
    impact=Math.min(impact,42);
    if(roof){
      const p=new T.Vector3((Math.sign(x)||1)*.405,1.44,clamp(z*.67,-.59,.66));
      const h=makeHit(p,Math.sign(p.x),0,impact);
      return record(h,hits.findIndex(k=>k.roof&&k.x===h.x&&Math.abs(k.z-h.z)<.26))
    }
    const body=current.rig.model.parent;
    if(body)body.updateMatrix();
    const inverse=body?body.matrix.clone().invert():new T.Matrix4();
    const p=snap(current,new T.Vector3(x,clamp(y,.211,.809),z).applyMatrix4(inverse));
    const axis=new T.Vector3(Math.sign(p.x)*(Math.abs(p.x)/.889)**6,0,
      Math.sign(p.z)*(Math.abs(p.z)/(p.z<0?2.206:2.435))**10).normalize();
    const toward=new T.Vector3(nx,0,nz).transformDirection(inverse);
    if(axis.dot(toward)>.261)axis.lerp(toward,.696);
    axis.y=0;axis.normalize();
    const h=makeHit(p,axis.x,axis.z,impact);
    const same=hits.findIndex(k=>sq(k.x-h.x)+sq(k.y-h.y)+sq(k.z-h.z)<.043&&k.nx*h.nx+k.nz*h.nz>.706);
    return record(h,same);
  }
  function makeHit(p,nx,nz,impact){
    const power=clamp((impact-threshold)/15.4);
    const h={x:p.x,y:p.y,z:p.z,nx,nz,impact,
      fold:smooth(8,26,impact),
      gather:.069*smooth(13,36,impact)*smooth(.95,.62,Math.abs(p.z))*Math.abs(nx),
      deck:smooth(12,37,impact)*smooth(.45,.86,nz),
      collapse:smooth(6,19,impact),
      arch:smooth(22,29,impact)*smooth(.55,.9,Math.abs(nx))*smooth(.55,.25,Math.abs(Math.abs(p.z)-1.3255)),
      depth:.011+.351*power**1.16+.247*smooth(10,30,impact),width:.373+.51*power,height:.257+.317*power,
      bounds:new T.Box3().setFromCenterAndSize(p,new T.Vector3(1.785,1.156,1.785))};
    if(h.y>1.22){
      h.roof=true;h.roofX=.77*h.x;h.roofZ=clamp(h.z,-.124,.688);h.roofLoad=smooth(1,8.5,impact);
      h.bounds.min.set(-.61,1.22,-.33);h.bounds.max.set(.61,1.61,1.06);return h
    }
    if(Math.abs(h.z)>1.385){
      h.bounds.min.x=-1.071;h.bounds.max.x=1.071;
      h.bounds.min.y=.09;h.bounds.max.y=1.126;
      // Extend the contact box for the whole end assembly without cutting
      // off the side dent at the arch. Restore evaluates the full field.
      if(h.z<0){h.bounds.max.z=Math.max(h.bounds.max.z,-.736);h.bounds.min.z=-2.461}
      else{h.bounds.min.z=Math.min(h.bounds.min.z,1.306);h.bounds.max.z=2.561}
    }
    // A side strike can fold the whole near wing up to the headlight.
    if(h.z<-.827&&h.z>=-1.385&&Math.abs(h.x)>.059&&impact>4.7){
      h.bounds.min.z=-2.22;
      h.bounds.max.y=Math.max(h.bounds.max.y,.96)
    }
    if(Math.abs(h.z+.641)<.615)h.bounds.max.y=1.172;
    return h;
  }
  function snapshot(){
    return hits.map(h=>[h.x,h.y,h.z,h.impact,h.nx,h.nz]);
  }
  function restore(saved,latches,wear){
    if(!Array.isArray(saved))return false;
    // Replay the already snapped body-space contacts in one pass. Snapping
    // again to the other Web mesh would move the impact on every reload.
    for(const a of saved.slice(0,capacity)){
      if(!Array.isArray(a)||a.length!==6||!a.every(Number.isFinite))continue;
      const [x,y,z,impact,nx,nz]=a;
      if(Math.abs(x)>1.12||Math.abs(z)>2.6||y<.15||(y>.86&&y!==1.44)||impact<threshold||
        impact>300||Math.abs(Math.hypot(nx,nz)-1)>.001)continue;
      hits.push(makeHit(new T.Vector3(x,y,z),nx,nz,impact));
    }
    if(!hits.length)return false;
    openings.restore(latches);
    const wheelMask=Number.isInteger(wear?.wheelMask)&&wear.wheelMask>=0&&wear.wheelMask<=15?wear.wheelMask:0;
    const bodyDamage=Number.isFinite(wear?.bodyDamage)?clamp(wear.bodyDamage):0;
    refresh(null,true,{wheelMask,bodyDamage});return true;
  }
  function update(dt,sim,root){
    openings.update(dt,sim.car.speed);
    if(openings.latches[2])current?.boot.pose(openings.angles[2]);
    if(state.wheelMask)wheels.update(dt,sim,root);
    parts.update(dt,sim,root);
  }
  function resetDamage(){
    hits.length=0;parts.reset();openings.reset();wheels.reset();
    state=intact;
    for(const entry of cache.values()){
      entry.boot.reset();scratches(entry,[]);wheels.apply(entry,intact);
      for(const layer of entry.layers)undo(layer);
      for(const light of entry.lights)light.o.userData.broken=false;
    }
  }
  function dispose(){
    resetDamage();
    for(const entry of cache.values())for(const layer of entry.layers)layer.geo?.dispose();
    current=null;cache.clear();
  }
  return {get state(){return state},attach,damage,resetDamage,dispose,update,openings,snapshot,restore};
}
