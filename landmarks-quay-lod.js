import {mark} from './history-tags.js';
// Each block switches at its own focus point. Lower LODs share the same
// immutable position and material buffers as LOD 0. Only triangle indices
// change, so masonry, roof-lines and the glass stay on the original footprint.
import * as T from 'three';
import {Quay} from './landmarks-quay-tools.js';

function filterIndices(g,schoolFront){
  const p=g.attributes.position.array,id=g.index.array;
  // The far test is stricter on both measures. One byte per triangle
  // records the last visible level without growing two JS index lists.
  const level=new Uint8Array(id.length/3);
  let midCount=0,farCount=0,midWide=false,farWide=false;
  for(let i=0;i<id.length;i+=3){
    const a=3*id[i],b=3*id[i+1],c=3*id[i+2];
    const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
    const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
    const lx=y*w-z*v,ly=z*u-x*w,lz=x*v-y*u;
    const area2=lx*lx+ly*ly+lz*lz;
    const span2=Math.max(x*x+y*y+z*z,u*u+v*v+w*w,(x-u)**2+(y-v)**2+(z-w)**2);
    if(!(area2>.003&&area2>span2*.0064)){
      // School 15, street-facing window transoms only. pane() uses
      // width 2.271 - .098 and height .079 * .79. Keep these in mid.
      if(!schoolFront||lx<=0||lz>=0||Math.abs(lx+1.4*lz)>.04*lx||
         Math.abs(Math.max(0,y,v)-Math.min(0,y,v)-.06241)>.001||
         Math.abs(span2-4.726)>.012)continue;
    }
    const far=area2>.212&&area2>span2*.043;
    level[i/3]=far?2:1;
    midCount+=3;
    if(far)farCount+=3;
    // Match BufferGeometry.setIndex's primitive restart threshold for
    // each level independently, even if the source has 32-bit indices.
    if(id[i]>=65535||id[i+1]>=65535||id[i+2]>=65535){
      midWide=true;
      if(far)farWide=true;
    }
  }
  if(!midCount)return [];
  const mid=new (midWide?T.Uint32BufferAttribute:T.Uint16BufferAttribute)(midCount,1);
  const far=farCount?new (farWide?T.Uint32BufferAttribute:T.Uint16BufferAttribute)(farCount,1):null;
  const m=mid.array,f=far?.array;
  for(let t=0,i=0,j=0,k=0;t<level.length;t++,i+=3){
    if(!level[t])continue;
    m[j++]=id[i];m[j++]=id[i+1];m[j++]=id[i+2];
    if(level[t]===2){f[k++]=id[i];f[k++]=id[i+1];f[k++]=id[i+2]}
  }
  return far?[mid,far]:[mid];
}

export function quarter(route,winter,index,mats,focus,houses,world=null){
  const b=new Quay(route,winter,index,mats);
  b.world=world;
  for(const [id,build] of houses){
    const special={monument:'lenin',aviators:'aviators',central:'kirov'};
    mark(b,id||special[build.name],()=>build(b,id))
  }
  const scope=b.complete();
  const [s,d,close=134,far=282]=focus,t=route.at(s,d);
  const lod=new T.LOD();
  lod.position.set(t.x,t.y+6.125,t.z);
  lod.name=scope.name+' · '+s+' м';
  scope.position.sub(lod.position);
  lod.addLevel(scope,0);
  const low=[new T.Group(),new T.Group()];
  for(const m of scope.children){
    const source=m.geometry;
    const sets=filterIndices(source,houses.length===1&&houses[0][0]===1051272544);
    sets.forEach((index,i)=>{
      const v=index.array;
      const g=new T.BufferGeometry();
      for(const [k,a] of Object.entries(source.attributes))g.setAttribute(k,a);
      g.boundingSphere=source.boundingSphere;
      g.setIndex(index);
      // Filters preserve triangle order; masonry allocates fresh vertices per face.
      // Remap index spans with binary search instead of touching every triangle.
      if(source.userData.hRanges){
        const idx=source.index.array,at=(a)=>{
          if(a>=idx.length)return v.length;
          const min=idx[a];let lo=0,hi=v.length/3;
          while(lo<hi){const mid=(lo+hi)>>1;if(v[3*mid]<min)lo=mid+1;else hi=mid}return lo*3
        };
        g.userData.hRanges=source.userData.hRanges.map(([id,a,n])=>[id,at(a),at(a+n)-at(a)]).filter(t=>t[2]>0)
      }
      const mesh=new T.Mesh(g,m.material);
      mesh.name=m.name+' · LOD '+(i+1);
      mesh.castShadow=i===0&&m.castShadow;
      mesh.receiveShadow=m.receiveShadow;
      low[i].add(mesh);
    });
  }
  for(const [i,g] of low.entries()){
    g.position.copy(scope.position);
    g.visible=false;
    lod.addLevel(g,i===0?close:far,.086);
  }
  // These three groups contain only fixed, baked facade batches. Cache
  // their transforms together, never the active level or the camera test.
  // Three forces descendant updates on every render, including reflections.
  const propagate=lod.updateMatrixWorld,lastWorld=new T.Matrix4(),next=new T.Matrix4();
  let valid=false;
  lod.updateMatrixWorld=function(force){
    if(valid&&this.parent&&this.matrixWorldAutoUpdate&&lastWorld.equals(this.matrixWorld)){
      if(this.matrixAutoUpdate)this.updateMatrix();
      next.multiplyMatrices(this.parent.matrixWorld,this.matrix);
      if(lastWorld.equals(next)){
        this.matrixWorldNeedsUpdate=false;
        return
      }
    }
    propagate.call(this,force);
    valid=!!this.parent&&this.matrixWorldAutoUpdate;
    if(valid)lastWorld.copy(this.matrixWorld)
  };
  // Three derives the lower switch distance from the level left visible
  // by the previous pass. A mirror or the water can be across the boundary
  // from the driver. Restore only this camera's level before applying the
  // original distance, zoom and hysteresis rules. No extra scene traversal.
  const levelsByView=new WeakMap(),update=lod.update;
  lod.update=function(camera){
    const previous=levelsByView.get(camera)??0;
    if(previous!==this.getCurrentLevel()){
      for(let i=0;i<this.levels.length;i++)this.levels[i].object.visible=i===previous
    }
    update.call(this,camera);
    levelsByView.set(camera,this.getCurrentLevel())
  };
  return lod;
}
