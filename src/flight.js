import {PI,abs,sin,cos,hypot,min,max,clamp,smooth,exp,zone,extent,centerZ,floorY} from './terrain.js'
const blend=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt))
export function spawn(){
 return {x:0,z:0,y:23.58,vx:0,vy:0,vz:0,speed:0,yaw:0,camYaw:0,heading:0,view:.228,elevation:.228,pitch:0,roll:0,
   power:1,landed:false,alt:10,dist:0,seconds:0,started:false,warn:'',ttl:0}
}
export function look(s,dx,dy){
 s.heading+=dx
 s.elevation=clamp(s.elevation+dy,-.09,1.42)
}
export function fly(s,input,near,dt){
 if(!(dt>0)||!Number.isFinite(dt))return
 const steps=Math.max(1,Math.ceil(dt*100))
 for(let i=0;i<steps;i++)step(s,input,near,dt/steps)
}
// Assisted velocity control. A released stick decelerates to a stable hover.
function step(s,input,near,dt){
 const {right,forward,lift,rotate}=input
 if(right||forward||lift||rotate)s.started=true
 if(s.started)s.seconds+=dt
 if(s.ttl>0)s.ttl-=dt
 const warning=message=>{s.warn=message;s.ttl=.75}
 s.heading+=rotate*1.52*dt
 s.yaw=blend(s.yaw,s.heading,13,dt)
 s.camYaw=blend(s.camYaw,s.yaw,13,dt)
 s.view=blend(s.view,s.elevation,13,dt)
 if(lift>0)s.landed=false
 const a=sin(s.yaw),b=cos(s.yaw)
 const target=s.landed?0:15/max(1,hypot(right,forward))
 const ux=(b*right+a*forward)*target, uz=(a*right-b*forward)*target
 let dx=ux-s.vx, dz=uz-s.vz
 const k=min(1-exp(-3.9*dt),dt*16/max(.001,hypot(dx,dz)))
 s.vx+=dx*k;s.vz+=dz*k
 s.vy=blend(s.vy,lift>0?7:lift<0?-5.2:0,5.6,dt)
 if(hypot(s.vx,s.vz)<.008)s.vx=s.vz=0
 if(abs(s.vy)<.008)s.vy=0
 if(s.landed)s.vy=0
 let x=s.x+s.vx*dt,z=s.z+s.vz*dt,y=s.y+s.vy*dt
 const out=zone(x,z)
 if(out>extent){
   const nx=x/out,nz=(z-centerZ)/out
   x=nx*extent;z=centerZ+nz*extent
   const impact=max(0,nx*s.vx+nz*s.vz)
   s.vx-=nx*impact;s.vz-=nz*impact
   warning('Граница зоны полёта')
 }
 if(y>110){y=110;s.vy=0;warning('Предел высоты')}
 const base=floorY(x,z)
 let floor=base===0 ? .72 : base+.42
 // Disc contacts slide along trunks and buildings. Vertical contacts stop descent.
 for(const ob of near(x,z)){
   if(y>ob.top+.45||y<ob.y-.3)continue
   const vx=x-ob.x,vz=z-ob.z,d=hypot(vx,vz)
   const r=.93+ob.r*(ob.type==='pine'?clamp((ob.top-y)/(ob.top-ob.y)*1.38,.13,1):1)
   if(d>=r) continue
   if(s.y>=ob.top+.405){floor=max(floor,ob.top+.42);continue}
   if(s.y<=ob.y-.285){y=ob.y-.3;s.vy=min(0,s.vy);continue}
   let nx=d>.001?vx/d:1,nz=d>.001?vz/d:0
   const impact=min(0,s.vx*nx+s.vz*nz)
   s.vx-=nx*impact;s.vz-=nz*impact
   x+=nx*(r-d);z+=nz*(r-d)
   if(impact<-.18)warning('Препятствие · наберите высоту')
 }
 floor=max(floor,floorY(x,z)+.42)
 if(y<=floor+.001){
   y=floor;s.vy=max(0,s.vy)
   if(base===0&&floor<=.721){y=max(y,.72);s.landed=false;if(lift<0)warning('Над водой')}
   else if(lift<=0&&hypot(s.vx,s.vz)<1&&floor<=base+.45){
     s.landed=true;s.vx=s.vz=0
   }
 }
 s.x=x;s.y=y;s.z=z
 s.speed=hypot(s.vx,s.vz,s.vy)
 s.dist=hypot(x,z);s.alt=max(0,y-floorY(x,z)-.42)
 const tilt=s.landed?0:smooth(0,.68,s.alt)
 const ax=(dx*k/dt)*.015+s.vx*.013,az=(dz*k/dt)*.015+s.vz*.013
 s.pitch=blend(s.pitch,clamp((b*az-a*ax)*tilt,-.36,.36),7,dt)
 s.roll=blend(s.roll,clamp(-(b*ax+a*az+(s.heading-s.yaw)*.12)*tilt,-.38,.38),7,dt)
 s.power=blend(s.power,s.landed?0:1+s.speed*.017+s.vy*.023,5.8,dt)
 if(s.power<.01)s.power=0
}
