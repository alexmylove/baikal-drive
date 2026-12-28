// Record the same builder transform used by the visible batch. Quay.complete
// owns one set even when lower LODs share its vertex buffers. The sector
// consumes the records once at commit, and unloads them with its geometry.
function siteAt(b,x,y,z){
 return [b.base.x+b.x+b.cos*x+b.sin*z,b.base.y+b.y+y,b.base.z+b.z+b.cos*z-b.sin*x]
}
export function solidAt(b,id,w,h,d,x=0,y=0,z=0){
 if(!b.base)return;
 (b.fixtures??=[]).push(['box',...siteAt(b,x,y,z),-Math.atan2(b.sin,b.cos),w,d,h,id])
}
export function padAt(b,w,d,x,y,z,kind='walk'){
 if(!b.base)return;
 const pos=[];
 for(const [a,c] of [[-1,-1],[1,-1],[1,1],[-1,1]])
  pos.push(...siteAt(b,x+a*w*.5,y,z+c*d*.5));
 (b.fixtures??=[]).push([kind,pos])
}
export function postAt(b,id,r,h,x=0,y=0,z=0){
 if(!b.base)return;
 (b.fixtures??=[]).push(['circle',...siteAt(b,x,y,z),r,h,id])
}
export function bulbAt(b,h){
 if(!b.base)return;
 (b.fixtures??=[]).push(['light',...siteAt(b,0,h,0),true,h])
}

