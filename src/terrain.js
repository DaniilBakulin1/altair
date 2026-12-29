export const {min,max,sin,cos,hypot,abs,atan2,PI,sqrt,floor,exp} = Math
export const clamp=(n,lo=0,hi=1)=>max(lo,min(hi,n))
export const mix=(a,b,t)=>a+(b-a)*t
export const smooth=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
export const TAU=2*PI
export function random(seed=12){ return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296) }
export const extent=235, centerZ=-60
export const islands=[[-32,-108,16,10,5.2],[11,-157,21,10,5.6],[25,-150,8,7,3.8],[73,-86,18,14,7],[-107,-62,21,16,4.7]]
const knobs=[[92,-51,38,38,24],[-102,-26,45,43,20],[-145,-146,35,50,24],[165,-199,41,38,26],[-48,-244,50,55,18],[63,71,41,32,14],[-71,119,59,48,30]]
function hump(x,z,defs) {
 let h=0
 for (let d of defs) {
   const a=(x-d[0])/d[2], b=(z-d[1])/d[3],g=1-(a*a+b*b)
   if(g>0) h+=d[4]*g*g
 }
 return h
}
export function ridge(x,z){
 const w=x+sin(z*.054)*6-12*sin(z*.024)
 const edge=hypot(w*.66,z+123)-95 + 6*sin(.07*x+.025*z)+3*cos(.105*z-.02*x)+2*sin(.16*x+.067*z)
 return max(edge, -z-215-.07*x, z+26+3*sin(.10*x)-0.011*x*x, 18-hypot((x-29)*.83,z+41), 21-hypot(x+42,(z+61)*.8))
}
export function height(x,z) {
 let d=ridge(x,z)
 let wave=3.0*sin(.038*x-.042*z)+2*cos(.033*x+.064*z)+1.2*sin(x*.106+z*.051)+.6*cos(x*.183-z*.13)+.29*sin(z*.58+x*.037)*sin(x*.36)
 let y=-3+smooth(-5,20,d)*(13.5+wave)+smooth(10,66,d)*(7+2.6*sin(.044*z-.08*x))
 y+=hump(x,z,knobs)+smooth(198,330,hypot(x,z+60))*(26+20*sin(.027*x)*cos(.023*z)+wave*1.6)
 for (let [u,v,w,h,l] of islands) {
  let res=1-((x-u)/w)**2-((z-v)/h)**2
  if(res>-.45)y=max(y,res*l+.56+.38*wave)
 }
 for(const [a,b,target,r] of [[27,-44,11.3,6.6],[-37,-59,9.3,5.6],[-42,-68,12,5.7],[-40,-51,6,5.2],[-29,-62,6.2,4.2]]){
  let d2=(x-a)**2+(z-b)**2
  if(d2<(r+3)**2)y=mix(target,y,smooth(r-1,r+3,sqrt(d2)))
 }
 // Level ground immediately around the landing pad.
 return mix(13,y,smooth(6.6,18,hypot(x,z)))
}
export function road(z) {return 8+z*.25+4.8*sin(z*.127)+min(0,z+12)*1.44}
export function trail(x,z){return min(abs(x-road(z))*.72,abs(z+16+x*.64-3*cos(x*.17))*.83+max(0,-x-1,x-40))}
export const zone=(x,z)=>hypot(x,z-centerZ)
let surface=height
export function setSurface(fn){surface=fn}
export const floorY=(x,z)=>hypot(x,z)<4.03?13.16:max(0,surface(x,z))
