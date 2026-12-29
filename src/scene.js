import * as T from 'three'
import {skyWorld} from './sky.js'
import {nature} from './nature.js'
import './quad.js'
import {clamp,floorY,PI,sin,cos,min,max,hypot,smooth} from './terrain.js'

export function createScene(canvas) {
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 // A small transparent foreground keeps the rotors sharp at any landscape resolution.
 const overlay=document.createElement('canvas')
 overlay.setAttribute('aria-hidden','true')
 overlay.style.cssText='position:absolute;width:74%;height:64%;top:25%;left:13%;pointer-events:none'
 canvas.after(overlay)
 const craft=new T.WebGLRenderer({canvas:overlay,antialias:true,alpha:true,powerPreference:'high-performance'})
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(54,1,.08,1800)
 scene.background=new T.Color(0xbfdef0)
 scene.fog=new T.FogExp2(0xc0e1ee,.0031)
 const sun=new T.DirectionalLight(0xfff0cf,2.0)
 sun.position.set(-80,94,34)
 scene.add(sun,new T.HemisphereLight(0xf6fbff,0xa0b9dc,1.9))
 const skyUpdate=skyWorld(T,scene)
 const world=nature(T,scene)
 const {model,spin}=window.createQuad(T)
 const shell=new T.Scene()
 shell.add(model,sun.clone(),new T.HemisphereLight(0xf6fbff,0xa0b9dc,1.9))
 const shape=document.createElement('canvas');shape.width=shape.height=128
 const ctx=shape.getContext('2d')
 const g=ctx.createRadialGradient(64,64,3,64,64,64)
 g.addColorStop(0,'rgba(8,19,32,.65)');g.addColorStop(.64,'rgba(8,19,32,.36)');g.addColorStop(1,'rgba(8,19,32,0)')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 const groundShadow=new T.Mesh(new T.PlaneGeometry(3.2,2.3),new T.MeshBasicMaterial({map:new T.CanvasTexture(shape),depthWrite:false,transparent:true}))
 groundShadow.rotation.x=-PI/2;scene.add(groundShadow)
 let base=6.1,lastWorld=-1,dpr=1,cost=.016,quality=1
 const prev=new T.Vector3(),old=new T.Quaternion()

 function resize(){
  const w=innerWidth,h=innerHeight
  dpr=min(window.devicePixelRatio||1,1.75,Math.sqrt(2350000/(w*h)))
  renderer.setPixelRatio(dpr);renderer.setSize(w,h,false)
  craft.setPixelRatio(dpr);craft.setSize(.74*w,.64*h,false)
  quality=1;lastWorld=-1
  camera.aspect=w/h
  camera.fov=clamp(54+(1.45-camera.aspect)*12,50,73)
  camera.updateProjectionMatrix()
  base=max(6.08,2.84/(min(.59*camera.aspect,.455)*2*Math.tan(camera.fov*PI/360)))
 }
 resize()
 function render(s,dt,t){
  const {x,y,z,roll,pitch,yaw,view,camYaw,speed,vy,power}=s
  const offset=clamp((y-floorY(x,z)-.42)*.65)
  const bob=(sin(t*2.7)*.026+sin(t*1.72)*.021)*offset
  model.position.set(x,y+bob,z)
  model.rotation.set(pitch+sin(2*t)*.007*offset,-yaw,roll+cos(1.7*t)*.011*offset,'YXZ')
  const sy=sin(camYaw),cy=cos(camYaw), dist=base+.052*speed
  let elevation=view
  for(let i=1;i<=5;i++){
    const r=dist*i/5
    const terrain=floorY(x-sy*r,z+cy*r)
    elevation=max(elevation,Math.asin(clamp((terrain+.32-y)/r,-.6,.99)))
  }
  camera.position.set(x-sy*dist*cos(elevation),y+dist*sin(elevation),z+cy*dist*cos(elevation))
  camera.rotation.set(-elevation+.081,-camYaw,0,'YXZ')
  groundShadow.position.set(x,floorY(x,z)+.042,z)
  groundShadow.material.opacity=1-.92*clamp((y-floorY(x,z))*.064)
  groundShadow.rotation.z=yaw
  spin(dt,power,t);skyUpdate(camera,t);world.update(t)
  const moving=prev.distanceToSquared(camera.position)>.000002||camera.quaternion.angleTo(old)>.00012
  if(dt>0)cost=.92*cost+.08*min(.32,dt)
  if(moving||lastWorld<0||t<lastWorld||t-lastWorld>(cost>.075?.56:.05)||(!moving&&quality<1)){
   const next=!moving||lastWorld<0?1:cost>.075?.58:cost>.039?.77:cost<.024?1:quality
   if(quality!==next){quality=next;renderer.setPixelRatio(dpr*quality)}
   renderer.render(scene,camera)
   lastWorld=t;prev.copy(camera.position);old.copy(camera.quaternion)
  }
  camera.setViewOffset(innerWidth,innerHeight,.13*innerWidth,.25*innerHeight,.74*innerWidth,.64*innerHeight)
  craft.render(shell,camera)
  camera.clearViewOffset()
 }
 return {near:world.near,render,resize}
}
