export const PHOTO_WINDOW=3500,NOTICE_DELAY=4900,MIN_RENDER_GAP=200,MAX_OVERLAP=2;
export function activate(j,now){
 j.activeAt=now;j.deadline=Math.min(j.created+NOTICE_DELAY-220,now+PHOTO_WINDOW);
 j.nextRender=now+MIN_RENDER_GAP;return j
}
export function frameHealth(gap,good,lastGap,age){
 return good>=3&&gap<=39&&lastGap<=43&&age<=49
}
// No timeout, weak hardware or long-frame bypass can return "render".
export const nextPhotoAction=(j,now,safe)=>{
 if(now>=j.deadline&&j.index<3)return 'finish';
 if(j.read)return 'poll';
 if(j.pixels)return 'pixels';
 if(j.index>=3||j.stopAfterFrame||!j.shot)return 'finish';
 if(!safe)return 'wait';
 if(!j.builder?.done)return 'build';
 if(j.nextRender>now)return 'wait';
 return 'render'
}
export function boundedItems(active,pending,job){
 if(!active)return {active:job,pending:null,overflow:null};
 if(!pending)return {active,pending:job,overflow:null};
 return {active,pending,overflow:job.event}
}
