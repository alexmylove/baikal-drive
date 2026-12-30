// Pure row conversion, also used by the CPU-only gate. A small number of
// rows is processed per scheduler step; no PNG/base64 encode in gameplay.
export function grayRows(raw,out,w,h,start,count){
 const until=Math.min(h,start+count);
 for(let y=start;y<until;y++)for(let x=0,from=(h-y-1)*w*4,to=y*w*4;x<w;x++,from+=4,to+=4){
  const k=(54*raw[from]+183*raw[from+1]+19*raw[from+2]+128)>>8;
  out[to]=out[to+1]=out[to+2]=k;out[to+3]=255
 }
 return until
}
