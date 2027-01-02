// Bind the object during geometry emission. Invisible markers and rectangular hitboxes
// are deliberately not interactive. Nothing is duplicated in the active render graph.
const allowed=new Map();
export function setHistoryItems(items){
 allowed.clear();
 for(const x of items){if(!x.bind)continue;
  for(const key of [x.id,x.bind.poi,x.bind.osm].filter(v=>v!=null))allowed.set(String(key),x.id)
 }
}
export function hKey(key){return allowed.get(String(key))}
function collect(b){
 return [...(b.batches||[]),...Object.values(b).filter(x=>x?.idx)].filter(Boolean)
}
export function mark(b,key,build,group){
 const id=hKey(key);if(!id)return build();
 // Lenina 16 has a larger mapped footprint. Only its explicit public
 // rounded facade emission below is selectable, not the whole plot.
 if(id==='state-bank-ussr'&&key===103155558)return build();
 const before=new Map(collect(b).map(x=>[x,(x.indices||x.idx).length]));
 const n=group?.children.length??0;const out=build();
 for(const x of collect(b)){
  const start=before.get(x)||0,count=(x.indices||x.idx).length-start;
  if(count>0)(x.hRanges??=[]).push([id,start,count])
 }
 if(group)for(let i=n;i<group.children.length;i++)group.children[i].userData.historyId=id;
 return out
}
export function tagGeometry(geo,b){
 if(!b.hRanges?.length)return;
 // Preserve exact triangle indices before divideBatch sorts the index buffer.
 // The first partition retains this metadata and shares all vertex attributes.
 const saved=[],rest=[],ix=geo.index?.array;
 for(const row of b.hRanges){
  const [id,a,n]=row;
  if(id==='state-bank-ussr'){
   if(!ix||a<0||n<=0||a%3||n%3||a+n>ix.length){geo.userData.hRanges=b.hRanges;return}
   saved.push(row);continue
  }
  if(id==='treasury'){
   if(!ix||a<0||n<=0||a%3||n%3||a+n>ix.length){geo.userData.hRanges=b.hRanges;return}
   saved.push(row);continue
  }
  if(id!=='planetarium'&&id!=='japanese-memorial'&&id!=='diagnostic-centre'&&id!=='sibir-hotel'&&id!=='inyaz'){rest.push(row);continue}
  if(!ix||a<0||n<=0||a%3||n%3||a+n>ix.length){geo.userData.hRanges=b.hRanges;return}
  saved.push(row)
 }
 if(!saved.length){geo.userData.hRanges=b.hRanges;return}
 for(const [id,a,n] of saved){
  if(id==='state-bank-ussr'){(geo.userData.bankUSSRFaces??=[]).push(ix.slice(a,a+n));continue}
  if(id==='treasury'){(geo.userData.treasuryFaces??=[]).push(ix.slice(a,a+n));continue}
  const key=id==='planetarium'?'planetariumFaces':id==='japanese-memorial'?'chapelFaces':id==='sibir-hotel'?'sibirHotelFaces':id==='inyaz'?'inyazFaces':'clinicFaces';
  (geo.userData[key]??=[]).push(ix.slice(a,a+n))
 }
 if(rest.length)geo.userData.hRanges=rest;
}
