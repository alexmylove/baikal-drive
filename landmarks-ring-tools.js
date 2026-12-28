import * as T from 'three';
import {postAt} from './landmarks-contact.js';
import {Quay} from './landmarks-quay-tools.js';
import {Batch} from './mesh.js';
import {bush,birch} from './verge.js';
import {sheet,metal,glass,snow,PI,sides} from './landmarks-masonry.js';
import {attachPanels} from './landmarks-ring-panels.js';

export const curb=0xb3ada2,stone=0x9d8e7c,black=sheet(0x323838);
export const salt=sheet(0x949997),silver=metal(0xbdb9b2);
export const span=(a,c)=>Math.hypot(c[0]-a[0],c[1]-a[1]);
export const heading=(a,c)=>Math.atan2(a[1]-c[1],c[0]-a[0]);
export const lerp=([x,z],[u,v],t,d=0)=>{
  const l=Math.hypot(u-x,v-z)||1;
  return [x+t*(u-x)+d*(z-v)/l,z+t*(v-z)+d*(u-x)/l];
};

export class District extends Quay{
  constructor(route,winter,index,mats,world){
    super(route,winter,index,mats);
    this.world=world;
    this.relief=[];
    this.asphalt=new Batch();
    this.herb=new Batch();
    this.modern=new Batch();
    this.tree=new Batch();
  }
  pipe(x,h,z=.19,m,offset=.28,bottom=.22){
    super.pipe(x,h,z,m,offset,bottom);
    if(this.index>=257)postAt(this,'shore-drain',.086,h-bottom-.75,x,bottom+.32,z);
  }
  altitude([x,z]){
    return this.world?.paving(x,z)??this.r.past(x,z).y+.038;
  }
  xyz([x,z],h=0,absolute=false){
    return [x-this.base.x,(absolute?h:this.altitude([x,z])+h)-this.base.y,z-this.base.z];
  }
  site(point,yaw,build,h=0,absolute=false){
    this.at(...this.xyz(point,h,absolute),yaw,build);
  }
  grass(point,height,idx=2){
    if(this.winter||!this.mats?.herb)return;
    bush(this,this.xyz(point,-.058),height,idx,this.random,true);
  }
  plant(point,height,idx=1,level=undefined){
    if(!this.mats?.tree)return;
    const root=this.xyz(point,(level??this.altitude(point))-.231,true);
    birch(this,root,height,idx,this.random,false,this.winter);
  }
  slab(a,c,d,e,m,uv,batch){
    if(batch&&this.mats?.[batch])this[batch==='turf'?'lawn':batch==='road'?'asphalt':'paving'].quad(a,c,d,e,m,uv);
    else this.face(a,c,d,e,m);
  }
  cover(a,c,w,tone=0xb8a290,h=.142){
    const len=span(a,c),n=Math.ceil(len/3.91);
    const point=(k,s)=>this.xyz(lerp(a,c,k/n,s*w/2),h);
    for(let i=0;i<n;i++){
      this.slab(point(i,1),point(i+1,1),point(i+1,-1),point(i,-1),
        this.winter?snow:tone,[i*len/n/4,0,(i+1)*len/n/4,w/4],'sidewalk');
    }
  }
  finishArea(name){
    const root=this.complete();
    root.name=name;
    if(this.relief.length)attachPanels(root,this.relief);
    if(this.mats?.road)this.asphalt.emit(root,this.mats.road);
    for(const id of ['tree','modern'])if(this.mats?.[id])this[id].emit(root,this.mats[id],true);
    return root;
  }
}
