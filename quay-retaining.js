// Lower Embankment, 2026. A shared retaining-wall section for the
// existing visual abutment and its physical edge. The deck is unchanged.
export function retainingEnd(side){return side>0?547:585.7}
export function retainingSection(s,side){
 const a=(s-506)/(s>506?96:109);
 const old=.14+4.387*Math.max(0,1-a*a);
 const u=Math.max(0,Math.min(1,(s-520)/(side>0?27:39)));
 const k=u*u*(3-2*u);
 // Open the service strip on the river side. On the park side the
 // concrete parapet drops to waist height and ends by a paved turn.
 return {d:7.916+k*(side>0?5.834:4.084),
         h:old+(side>0?2.36-old:1.16-old)*k}
}
