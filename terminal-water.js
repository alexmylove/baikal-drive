// Signed ground heights of the game's *existing* 4m visual mesh at the
// terminal bank (same source DEM, local port profile, same diagonal).
// The grid is generated, not a second coastline. Regenerate the data if
// terminal terrain/port-ground/shoreVisual change; no physics uses it.
import * as T from 'three';
export const origin=[22640,34000],size=[181,161];
const encoded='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ATonATpYATn2ATo5ATqfATqBATrjATtaATw1AT0pAT20AT4NAT2xAT1VATz2ATyRATwsATu3ATsXATriBiAAATdyATiLATmpATpCATsZATxSAT5wAUY6CUZhAUZdAUY8AUYSAUW7AUVAAUSrAUPHAUMsAULRAUItAUHBAUGhAUEEAUB/AUBoAUAWAT9vAT6eAT3NAT0rATyrATwqATu9ATuyATuEATtWATuAATugATu5ATv5ATwmATxIATyAATyyATzdAT0PAT1AAT1uAT2NAT1lAT08AT0TATzuATzDATygATyOATxuATwxATv4ATuyATvZATwiATxUATx/ATy8ATz2AT0uAT1rAT2jAT3IAT3uAT4TAT4/AT5rAT69AT9mAT+nAT+DAT7BAT3+AT07ATzLATxdATwdATv7ATvQATvIATvmATv8ATwwATx0ATy6AT0KAT1VAT2gAT4JAT6DAT7+AT94AT/yAUAmAUBEAUBmAUCnAUCUAUCSAUDLAUCmAUCCAUD4AUFKAUGnAUMwAUVgAUZCAUbsAUZAAUQsAULCAUE6AUBcAT/yAT6WAT0rATvGATrzATqAATqkATpQAToQATp0ATo/ATnbATouAToOATmRATnMATm1ATkZATkxATlBATisATiyATjZAThaAThWATixAThXAThRATjFATiHAThuATkfATkxATk+AToDATpRATp4ATrxATsZATrKATrXATrWATp0ATqJATqqATovAToPBiAAATdgATepAThRATl5ATpjATtBATyLAT8fAUZhAUZYAUZDAUZbBEZhAUY0AUWkAUUDAUR9AUPDAUMqAUJ5AUGDAUEVAUDhAUBqAUA+AUAIAT9qAT69AT4HAT03ATxkATuoATsuATqzATqxATqBATnqAToTATojATmmATnWAToiATnRATn8ATpdATomATo/ATqoATqLATqTATr0ATrsATrhATsZATsFATrPATsOATsKATq/ATr8ATsLATqkATrBATrXATp6ATqkATroATqZATqpATryATrAATrEATsIATrrATrhATsbATsXATsSATubATxJATxzATxpATupATryATrKATq+ATpTATpwATqtATpUATpzATrVATqVATqpATsTATrsATrwATtGATszATs3ATuQATvzATxbATzZAT1NAT3EAT47AT54AT61AT7fAT7OAT69AT62AT8AAT9KAT+UAUAFAkAyAUBHAUA/AUAbAUAAAT89AT5lAT0XATvTATrxATrPATp9ATnEATnVATnHATk+ATlcATlzATjZATjNATjyAThbATgtAThTATe9ATdnATerATc/ATbjATczATb+ATanATcfATcpATbkATdgATeXATdZATf9ATiJATh9ATkUATnDATmqAToBATqFAToUATn4ATpLATniATmcATnnATmHATj5CCAAATdOATiDATnwATqaATtKATy5AUCMAUXbAUWcAUXyAUZaAkZhAUYTAUU6AUQeAUMvAUJBAUFrAUEKAUCRAUAsAT+8AT8OAT5hAT2zAT0GATxcATuVATsdATriATo3ATn0ATnmATkwATkHATk4ATi0ATibATkGATjBATimATk3ATkpATkEATmTATmiATlpATnrAToUATnHATowATpuAToNATo3ATpnATnkATnpATomATmnATmMATnXATlfATkRATlTATkWATjfATlUATk3ATjwATlnATlxATkjATmTATm8ATlmATnEAToTATnGATosATq2ATp8ATqRATq4ATowATntAToyATnNATmMATn3ATm6ATlqATncATnIATlwATnfATnvATmRATnsAToXATm/AToVATpqAToyATp2ATrVATrPATsEATtIATtxATuYATuhATuCATtzATveATwkATxrATz2AT1yAT2IAT2eAT2QAT04ATzjATxHATt0ATsgATsBATouATm7ATmNATi/AThVATh2ATf5ATemATfkATd4ATcEATdDATb5ECAAATc3ATgCATgbAThGATkQATkfATkEATmCATlMATjEATj3ATjVATg2AThLATg9ATd7CCAAATcbATf6ATlBAToXATqcATtpAT0gAUJeAURAAUTDAUXUAUZdAUXjAUToAUOFAUI8AUFnAUCFAUAuAT+TAT6NAT2XATyiATvsATtJATrQATp4ATpzATnjATl/ATmpATkoATivATjiATiEATgSAThcATg9ATfdATg+ATheATgHAThqATi4AThgATihATj/ATiiATi+ATklATjMATjBATktATjbATiQATjgATiLATgmATh1AThBATfQATgfATgMATeCATe3ATfvATeXATftAThJATf7ATg/ATi6ATh6ATiiATkmATjuATjyATl/ATlaATleAToQATn0ATmjATnZATmFATjZATjzATjVATg7AThpATh9ATfwATgXAThZATfoATgFAThuATgcATgkATiiATh7ATiAATkfATkZATkNATmyATnOATmwATo5ATpgAToiATp5ATqgATpJATqmATr2ATq7ATsAATtNATsaATsjATtPATsCATrRATrrATpjATnIATmvATj5ATgcATf3ATdpATahATa8ATahGSAAATcOATeSATfqATeZATfBATffATdDATceATdPATbCDCAAATetATgWATj0ATnkATrPATv9AT4VAUJkAUMdAUSeAUVoAURTAUMAAUGAAUCoAUAqAT7bAT2fATyQATtqATrxATpwATnrAToOATnEATk7ATlxATlMATi5ATjZATjFATgdATgeATggATeGASAAATetAyAAATcwATccATePATdPATcZATeIATdeATcOATd1ATdqATcJATdoATd5ATb1ATcpATdHATbIATbtATcvCCAAATerASAAATd7ATgLATgPATfRAThGAThWATf6AThZATh+ATg4ATieATjNAThIATguATgoATdoATceATdNATbDATaWATbvATaZAyAAATagATcuATdFATcPATeaATflATe3AThBATiqATh2ATjkATliATklATlcATnSATmAATl2ATnWATl/ATluATntATnEATmlATonATn9ATmeATnxATm9ATkpATlDATkIAThDATgLATfGATbZNSAAATckATe6ATkfATovATsYAT0UAUANAUGFAUMWAUNhAUI7AUEVAUBBAT9TAT28ATwPATr8ATquATn/ATnzATngATk6ATk9ATlZATi+ATihATjKATgzATfsATgNATdzLCAAATaPATb1ATbNATbKATcvATblEyAAATdVATfvATfQATfHAThaAThBATgCATh1AThdATfqATgyATgsATfKATgiAThbATgLAThYATiZATgsAThFATh9ATf9ATfbATgDATdzOSAAATdWAThuATlcATpgATu1AT53AUB+AUGVAUFQAUCoAT/5AT5AATycATtVATqpAToxATo3ATmMATkgATk8ATirATg5AThoATf4ATdlATeGATcsTiAAATZsATaeATboByAAATcTATeZATd9ATdKATerATeHPCAAATczATgXATjDATnVATsRATzcAT9dAUA9AUAwAT8PAT1XATu3ATroATrOATomATk7ATkVATisATfcATfKATd/ATbBATayATaaniAAATfsATi6ATmDATrUATteATykAT2fAT1/ATxvATs5ATrSATnHATlUATj0ATfkATdcATc7ATZroyAAATc8AThXATjEATm3ATqTATqzATrsATsKATqIATnAATl9ATiLATe5ATeQATbLpyAAATc1ATe7ATgoATkdATlmATk5ATmYATljATiQAThYATfbATbgqyAAATcwATgCATiqAThqATiWATjUATgkATeqriAAATdLATgVATgEATfIATgZATe2/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAA/yAAqSAA';
export function terminalHeights(){
 const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)),[w,h]=size;
 const out=new Float32Array(w*h);let n=0;
 for(let i=0;i<bytes.length;i+=3){out.fill((bytes[i+1]*256+bytes[i+2])/512-32,n,n+bytes[i]);n+=bytes[i]}
 if(n!==out.length)throw Error('terminal shore grid');return out
}
function fillTerminal(cells){
 const [w,h]=size,grid=terminalHeights();let k=0,changed=false;
 for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){
  const n=j*w+i,A=grid[n],B=grid[n+1],C=grid[n+w],D=grid[n+w+1];
  if(cells[k]!==A||cells[k+1]!==B||cells[k+2]!==C||cells[k+3]!==D)changed=true;
  cells[k++]=A;cells[k++]=B;cells[k++]=C;cells[k++]=D
 }
 return changed
}
export function terminalTexture(){
 const [w,h]=size,cells=new Float32Array((w-1)*(h-1)*4);
 fillTerminal(cells)
 // RGBA32F, nearest, no mip: one fetch contains the exact 4 corners.
 // WebGL2 is already required by the existing water and terrain renderer.
 const t=new T.DataTexture(cells,w-1,h-1,T.RGBAFormat,T.FloatType);
 t.magFilter=t.minFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return t
}
// The original terminal data contains the former deep bathymetry. In summer
// align *only* its already submerged clarity area to the native emitted 4 m
// ground. Shore clipping/displacement are unchanged; both old and new corners
// must be deep. No second atlas, and no work/upload on an unchanged tile.
export function summerTerminalDepth(texture,cells,seen){
 const [w,h]=size,tw=w-1,th=h-1,data=texture.image.data;
 let changed=false,grid=null;
 const put=(i,j,c,y)=>{
  if(i<0||j<0||i>=tw||j>=th)return;
  const k=(j*tw+i)*4+c;
  if(data[k]!==y){data[k]=y;changed=true}
 };
 for(const [key,c] of cells||[]){
  const g=c.obj?.geometry,p=g?.attributes?.position;
  if(c.obj?.visible===false||p?.count!==1681||!Number.isInteger(c.ix)||!Number.isInteger(c.iz)||seen.get(key)===g.uuid)continue;
  const x0=c.ix*160,z0=c.iz*160;
  if(Math.hypot(Math.max(0,Math.abs(x0+80-23093.35)-80),Math.max(0,Math.abs(z0+80-34362.96)-80))>=116)continue;
  // Refuse a different tessellation or non-finite terrain, before publishing
  // any part of this tile. The lattice is the existing groundMesh(160,40).
  let valid=true;
  for(let n=0;n<p.count;n++)if(p.getX(n)!==x0+(n%41)*4||p.getZ(n)!==z0+Math.floor(n/41)*4||!Number.isFinite(p.getY(n))){valid=false;break}
  seen.set(key,g.uuid);if(!valid)continue;
  grid??=terminalHeights();
  for(let n=0;n<p.count;n++){
   const x=p.getX(n),z=p.getZ(n),distance=Math.hypot(x-23093.35,z-34362.96);
   // Every interpolated cell touched by a corrected vertex stays inside
   // the shader's 122 m clarity limit (116+4√2 <122). Feather the outer ring.
   if(distance>=116)continue;
   const i=(x-origin[0])/4,j=(z-origin[1])/4;
   if(i<0||j<0||i>=w||j>=h)continue;
   const old=grid[j*w+i],live=p.getY(n);
   // Every adjoining triangle stays fully wet, beyond the wave-amplitude
   // gate. A changed corner can therefore never move the dry contour.
   let wet=i>0&&j>0&&i<w-1&&j<h-1;
   for(let v=-1;wet&&v<=1;v++)for(let u=-1;u<=1;u++)if(grid[(j+v)*w+i+u]>=-.6){wet=false;break}
   const y=wet&&old< -3.2&&live< -3.2&&Math.abs(old-live)>.002
    ?Math.fround(old+(live-old)*(1-T.MathUtils.smoothstep(distance,100,116))):old;
   put(i,j,0,y);put(i-1,j,1,y);put(i,j-1,2,y);put(i-1,j-1,3,y)
  }
 }
 if(changed)texture.needsUpdate=true;
 return changed
}
export function restoreTerminalDepth(texture){
 const changed=fillTerminal(texture.image.data);
 if(changed)texture.needsUpdate=true;
 return changed
}
export function terminalNear(c){
 return c.x>21540&&c.x<24460&&c.z>32900&&c.z<35740
}
export function terminalCoverage(cells,out){
 for(let j=0;j<5;j++){
  let bits=0;for(let i=0;i<5;i++)if(cells?.has((141+i)+':'+(212+j)))bits|=1<<i;
  out[j]=bits
 }
 return out.some(v=>v>0)
}
export const terminalSample=`
 uniform float terminalEnabled;
 uniform sampler2D terminalMask;
 uniform float terminalRows[5];
 bool terminalInside(vec2 q){
  if(terminalEnabled<.5||q.x<22640.||q.y<34000.||q.x>=23360.||q.y>=34640.)return false;
  vec2 tile=floor(q/160.)-vec2(141.,212.);
  float flag=terminalRows[int(tile.y)];
  return mod(floor(flag/exp2(tile.x)),2.)>.5;
 }
 float terminalLand(vec2 q){
  vec2 p=(q-vec2(22640.,34000.))*.25;
  vec2 f=fract(p);
  vec4 h=texture2D(terminalMask,(floor(p)+.5)/vec2(180.,160.));
  return f.x+f.y<=1.?h.x*(1.-f.x-f.y)+h.y*f.x+h.z*f.y:h.w*(f.x+f.y-1.)+h.z*(1.-f.x)+h.y*(1.-f.y);
 }
`;
