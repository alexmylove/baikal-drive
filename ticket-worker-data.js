// No live ArrayBuffer is transferred. Only small copies are posted to the
// worker; normalized/interleaved attributes are packed when necessary.
export const CHUNK_BYTES=64*1024;
export const TYPES={Float32Array,Float64Array,Uint32Array,Uint16Array,Uint8Array,Uint8ClampedArray,Int32Array,Int16Array,Int8Array};
const vertexAttrs=['position','normal','uv','color'];
const revision=a=>a?.data?.version??a?.version??0;
const arr=a=>a?.data?.array??a?.array;
export function geometrySpec(g){
 const parts=[];
 const push=(key,a,get)=>{
  if(!a)return;
  const raw=arr(a),packed=!!a.isInterleavedBufferAttribute||!!a.isFloat16BufferAttribute||!TYPES[raw?.constructor?.name];
  const type=packed?'Float32Array':raw.constructor.name,C=TYPES[type],count=a.count*a.itemSize;
  parts.push({key,a,get,raw,version:revision(a),type,count,itemSize:a.itemSize,packed,normalized:!packed&&!!a.normalized,bytes:count*C.BYTES_PER_ELEMENT})
 };
 for(const name of vertexAttrs)push(name,g.getAttribute(name),()=>g.getAttribute(name));
 if(g.index)push('index',g.index,()=>g.index);
 for(const name of ['position','normal','color'])for(const [i,a] of (g.morphAttributes[name]??[]).entries())push('morph:'+name+':'+i,a,()=>g.morphAttributes[name]?.[i]);
 return {g,parts,bytes:parts.reduce((s,p)=>s+p.bytes,0),groups:g.groups.map(x=>({start:x.start,count:x.count,materialIndex:x.materialIndex??0})),drawRange:{...g.drawRange},relative:g.morphTargetsRelative}
}
export const stillGeometry=s=>s.parts.every(p=>p.get()===p.a&&arr(p.a)===p.raw&&revision(p.a)===p.version);
export const sameGeometry=(a,b)=>a.g===b.g&&a.relative===b.relative&&a.drawRange.start===b.drawRange.start&&a.drawRange.count===b.drawRange.count&&JSON.stringify(a.groups)===JSON.stringify(b.groups)&&a.parts.length===b.parts.length&&a.parts.every((p,i)=>{const q=b.parts[i];return p.key===q.key&&p.a===q.a&&p.raw===q.raw&&p.version===q.version&&p.count===q.count});
export function descriptor(s){
 return {parts:s.parts.map(({key,type,count,itemSize,normalized})=>({key,type,count,itemSize,normalized})),groups:s.groups,drawRange:s.drawRange,relative:s.relative}
}
export function copyChunk(p,offset){
 const Type=TYPES[p.type],n=Math.min(p.count-offset,Math.floor(CHUNK_BYTES/Type.BYTES_PER_ELEMENT));
 if(n<=0)throw Error('empty photo geometry chunk');
 if(!p.packed)return new Type(p.raw.subarray(offset,offset+n));
 const out=new Type(n),a=p.a,size=p.itemSize,read=[a.getX,a.getY,a.getZ,a.getW];
 // Preserve the attribute's normalization and Float16 accessors, including
 // a chunk that starts or ends midway through an interleaved vertex.
 // Full vertices use straight calls with no per-scalar dispatch or division.
 let i=Math.floor(offset/size),c=offset%size,j=0;
 while(c&&j<n){
  out[j++]=read[c].call(a,i);
  if(++c===size){c=0;i++}
 }
 if(size===1)for(;j<n;i++)out[j++]=a.getX(i);
 else if(size===2)for(;j+1<n;i++){out[j++]=a.getX(i);out[j++]=a.getY(i)}
 else if(size===3)for(;j+2<n;i++){out[j++]=a.getX(i);out[j++]=a.getY(i);out[j++]=a.getZ(i)}
 else if(size===4)for(;j+3<n;i++){out[j++]=a.getX(i);out[j++]=a.getY(i);out[j++]=a.getZ(i);out[j++]=a.getW(i)}
 while(j<n){
  out[j++]=read[c].call(a,i);
  if(++c===size){c=0;i++}
 }
 return out
}
export function workerSizes(stage){
 const w=stage.compact?448:stage.style==='high'?640:stage.eco||stage.style==='low'?384:512;
 return [[w,Math.round(w*.67)],[Math.round(w*.52),Math.round(w*.30)],[Math.round(w*.52),Math.round(w*.30)]]
}
