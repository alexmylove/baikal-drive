import * as T from 'three';

// Both exports batch all fabric by material. Split only triangles of the
// driver's pad and its two pins, in metres in the unrotated GLB frame.
// Web has quantised positions and Standard has float ones. No vertex or
// surface of the passenger seats, seatbacks or rear bench is removed.
export function splitHeadrest(get){
 const pieces=[];
 for(const name of ['Frame_CarbonCloth','Frame_BrightChrome']){
  const mesh=get(name);if(!mesh)continue;
  const source=mesh.geometry,position=source.attributes.position;
  if(!source.index)continue;
  const indices=source.index.array,flags=new Uint8Array(position.count);
  const fabric=name.endsWith('Cloth');
  const v=new T.Vector3();
  for(let i=0;i<position.count;i++){
   v.fromBufferAttribute(position,i).multiply(mesh.scale).add(mesh.position);
   flags[i]=fabric?
    +(v.x>-.105&&v.x<.091&&v.z>.232&&v.z<.521&&v.y>1.09&&v.y<1.28):
    +(v.x>-.007&&v.x<.021&&Math.abs(Math.abs(v.z-.375)-.067)<.01&&v.y>1.01&&v.y<1.16)
  }
  const pad=[],base=[];
  for(let i=0;i<indices.length;i+=3){
   const a=indices[i],b=indices[i+1],c=indices[i+2];
   (flags[a]&&flags[b]&&flags[c]?pad:base).push(a,b,c)
  }
  if(!pad.length||!base.length)continue;
  const geometry=new T.BufferGeometry();
  for(const [key,attr] of Object.entries(source.attributes))geometry.setAttribute(key,attr);
  geometry.setIndex(pad);source.setIndex(base);
  const part=new T.Mesh(geometry,mesh.material);
  part.name=fabric?'Driver headrest':'Driver headrest pins';
  part.castShadow=mesh.castShadow;part.receiveShadow=mesh.receiveShadow;
  part.frustumCulled=false;mesh.add(part);pieces.push(part)
 }
 return pieces
}
