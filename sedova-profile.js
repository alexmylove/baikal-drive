// Baikalskaya and Sedova. Sections from the two independent outbound and
// return axes. Columns: route metre, left edge of outbound, paved widths
// (out, back), separation including the paved Sedova slip. Widths
// include edge strips, not shoulders. The 2+2 approach is based on the
// driver correction (29 Dec 2026). Preserve the original outside westbound
// line. Outbound left edge follows the mapped central rail 369253530.
const sections=[
 [5000,0,6.9,6.9,0],[5018,-.28,6.88,6.94,0],[5034,-1.72,6.88,6.94,0],
 [5044,-2.86,6.9,6.94,0],[5050,-3.23,6.9,6.94,1.03],
 [5058,-3.4,6.91,6.94,4.65],[5068,-3.43,6.92,6.94,8.65],
 [5076,-3.43,6.92,6.93,9.94],[5086,-3.58,7.16,6.94,9.75],
 [5096,-3.94,7.57,6.94,8.60],[5100,-3.86,7.49,6.94,8.48],
 [5122,-3.63,7.26,6.96,8.44],[5134,-3.71,7.54,7.41,8.01],
 [5144,-4.01,7.98,8.05,6.67],[5154,-4.48,8.83,8.89,5.03],
 [5164,-5.26,10.06,9.79,3.02],
 [5174,-5.65,10.39,10.32,1.38],[5182,-5.7,10.4,10.4,1.05]
];
function tangent(i,j){
 if(!i||i===sections.length-1)return 0;
 const a=sections[i-1],b=sections[i],c=sections[i+1];
 const u=(b[j]-a[j])/(b[0]-a[0]),v=(c[j]-b[j])/(c[0]-b[0]);
 return u*v<=0?0:2*u*v/(u+v)
}
export function sedovaProfile(s){
 let i=1;while(s>sections[i][0]&&i<sections.length-1)i++;
 const a=sections[i-1],b=sections[i],L=b[0]-a[0],t=(s-a[0])/L;
 const value=j=>a[j]+(b[j]-a[j])*t*t*(3-2*t)+L*t*(1-t)*((1-t)*tangent(i-1,j)-t*tangent(i,j));
 const c=value(1),fw=value(2),back=value(3),split=value(4),edge=c+fw;
 return {c,l:c-split-back,r:edge,edge,fw,back,split,park:0,n:Math.round(fw/3.54),nb:Math.round(back/3.6),
  drive:edge-1.81,opposite:c-split-1.91}
}

// The inner edge of the divided road would pinch to a point at the
// transition bend. Blend only horizontal coordinates over 62 m; preserve
// every source elevation, station and saved route distance.
export function easeSedova(data){
 const start=2521,end=2557,n=5;
 const points=data.slice((start-n)*4,(end+n+1)*4);
 for(let j=start;j<=end;j++){
  const x=Math.min(1,Math.max(0,(31-Math.abs(j*2-5078))/15)),k=x*x*(3-2*x);
  for(let d=0;d<2;d++){
   let sum=0;
   for(let i=0;i<=n*2;i++)sum+=points[(j-start+i)*4+d];
   data[j*4+d]+=(sum/(n*2+1)-data[j*4+d])*k
  }
 }
 return data
}
