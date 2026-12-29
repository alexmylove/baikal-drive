// Static city markings in metres. All primitives are appended to the
// existing sector paint batch; none are solid or registered as a road.
const up=[0,1,0];
export function directionArrow(paint,point,colour,turn=0,straight=true){
 // point(longitudinal, lateral). Positive lateral points right.
 const quad=(s,a,t,b)=>paint.quad(point(s,a),point(s,b),point(t,b),point(t,a),colour,undefined,up);
 const tri=(a,b,c)=>paint.tri(point(...a),point(...b),point(...c),colour,undefined,up);
 quad(-2.39,-.119,straight?1.09:.36,.119);
 if(straight)tri([1.08,-.455],[1.08,.455],[2.43,0]);
 if(turn){
  quad(.142,Math.min(0,.61*turn),.36,Math.max(0,.61*turn));
  tri([.248+.406*turn,.6*turn],[.248-.406*turn,.6*turn],[.25,1.235*turn])
 }
}
export function sideLine(world,paint,path,offset,limit,colour,dashed=true,start=0,height=.034){
 // Carry the dash phase through OSM vertices. Offset both adjacent pieces
 // at their shared bisector; cap the miter at acute junctions.
 const points=[];
 for(const [x,z] of path){
  const p=points.at(-1),d=p?Math.hypot(x-p.x,z-p.z):0;
  if(p&&d<.025)continue;
  if(p)p.n=[(p.z-z)/d,(x-p.x)/d];
  points.push({x,z,s:p?p.s+d:0})
 }
 if(points.length<2)return;
 for(let j=0;j<points.length;j++){
  const p=points[j],a=points[j-1]?.n||p.n,b=p.n||a;
  const k=1/Math.max(1.38,1+a[0]*b[0]+a[1]*b[1]);
  p.dx=(a[0]+b[0])*k;p.dz=(a[1]+b[1])*k
 }
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],end=Math.min(limit,b.s);
  const vertex=(s,d)=>{
   const f=(s-a.s)/(b.s-a.s);
   const x=a.x+(b.x-a.x)*f+(a.dx+(b.dx-a.dx)*f)*d;
   const z=a.z+(b.z-a.z)*f+(a.dz+(b.dz-a.dz)*f)*d;
   return [x,world.paving(x,z)+height,z]
  };
  for(let u=Math.max(a.s,start);u<end-.001;){
   const phase=u%7;
   if(dashed&&phase>=2.8){u+=7-phase;continue}
   const v=Math.min(end,u+1.4,dashed?u+2.8-phase:end);
   if(v-u<.0001){u+=.0001;continue}
   paint.quad(vertex(u,offset-.066),vertex(u,offset+.066),vertex(v,offset+.066),vertex(v,offset-.066),colour,undefined,up);
   u=v
  }
 }
}

// Directed unit tangent to the carriageway, in map XZ. The crossing
// stays centred on the survey node, including at a change in bearing.
export function streetFrame(world,[x,z],from,to,height=.035){
 const len=Math.hypot(to[0]-from[0],to[1]-from[1]);
 const fx=(to[0]-from[0])/len,fz=(to[1]-from[1])/len;
 return (s,d)=>{
  const X=x+fx*s-fz*d,Z=z+fz*s+fx*d;
  return [X,world.paving(X,Z)+height,Z]
 }
}
export function crossing(world,paint,centre,from,to,width,depth,white,stop=false){
 const sample=streetFrame(world,centre,from,to,.039);
 const strip=(a,b,u,v,tint)=>paint.quad(sample(u,a),sample(u,b),sample(v,b),sample(v,a),tint,undefined,up);
 const n=Math.max(1,Math.round(width/.56)),pitch=width/n;
 for(let j=0;j<n;j++){
  const x=j*pitch-width*.5;
  strip(x+.021,x+pitch-.021,-depth*.5,depth*.5,world.winter||j%2?white:0xd9bf6e)
 }
 if(stop)strip(-width*.5,width*.5,-depth*.5-1.23,-depth*.5-.86,white)
}

// Narrow marked crossings on service roads. Work in the same coordinate
// system as streetFrame. Leave clearance at the kerb and split the stripes
// along their length where the approach tilts towards the parking apron.
export function accessCrossing(world,paint,centre,from,to,n,offset=0){
 const point=streetFrame(world,centre,from,to,.052);
 const tint=world.winter?0xb9b3a5:0xebe7da;
 for(let j=0;j<n;j++){
  const d=(j-(n-1)*.5)*.89+offset;
  for(const s of [-1.5,0]){
   paint.quad(point(s,d-.219),point(s,d+.219),point(s+1.5,d+.219),point(s+1.5,d-.219),tint,undefined,up);
  }
 }
}
