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
 // This building is emitted by the normal OSM city batch. The single
 // landmark must not disable the four-way index partition of its neighbours.
 // Save its original triangle vertex indices before that stable index sort.
 // All pre-existing tagged landmarks retain their old range representation.
 const planet=b.hRanges.filter(r=>r[0]==='planetarium');
 if(!planet.length){geo.userData.hRanges=b.hRanges;return}
 const rest=b.hRanges.filter(r=>r[0]!=='planetarium');
 const ix=geo.index?.array;
 if(!ix||planet.some(([,a,n])=>a<0||n<=0||a%3||n%3||a+n>ix.length)){
  geo.userData.hRanges=b.hRanges;return
 }
 // Geometry attributes keep their original vertex ordering when divideBatch
 // creates its children. Only the index array is partitioned/sorted.
 geo.userData.planetariumFaces=planet.map(([,a,n])=>ix.slice(a,a+n));
 if(rest.length)geo.userData.hRanges=rest;
}
