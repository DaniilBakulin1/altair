import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,fly,look} from '../src/flight.js'
import {extent,zone} from '../src/terrain.js'

const empty=()=>[]
const neutral={right:0,forward:0,lift:0,rotate:0}
function run(s,control,seconds,fps=60,near=empty){
  const n=Math.max(1,Math.round(seconds*fps))
  for(let i=0;i<n;i++)fly(s,{...neutral,...control},near,seconds/n)
  return s
}
test('Hover holds its initial position including a zero-length first frame',()=>{
 const s=spawn()
 run(s,{},0)
 run(s,{},12)
 assert.deepEqual([s.x,s.y,s.z,s.speed,s.pitch,s.roll],[0,23.58,0,0,0,0])
 assert.ok(Math.abs(s.alt-10)<1e-10)
})
test('Land and restart from the pad, including release just before contact',()=>{
 const s=spawn()
 run(s,{lift:-1},2)
 run(s,{},2)
 assert.equal(s.landed,true)
 assert.equal(s.alt,0)
 assert.equal(s.power,0)
 run(s,{forward:1},1)
 assert.equal(s.z,0)
 run(s,{lift:1},1)
 assert.equal(s.landed,false)
 assert.ok(s.alt>5)
})
test('WASD and yaw remain relative to the nose of the drone',()=>{
 for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  for(const [right,forward] of [[1,0],[0,1],[-1,0],[0,-1]]){
    const s=spawn()
    look(s,yaw,0)
    run(s,{},2)
    run(s,{right,forward},1)
    const dx=Math.cos(yaw)*right+Math.sin(yaw)*forward
    const dz=Math.sin(yaw)*right-Math.cos(yaw)*forward
    assert.ok(s.x*dx+s.z*dz>6)
    assert.ok(Math.abs(s.x*dz-s.z*dx)<.01)
    run(s,{},4)
    assert.equal(s.speed,0)
  }
 }
})
test('Horizontal speed is capped on a diagonal and flight stays within bounds',()=>{
 const s=spawn()
 run(s,{lift:1},20)
 assert.equal(s.y,110)
 run(s,{forward:1,right:1},3)
 assert.ok(s.speed<=15.001)
 run(s,{forward:1,right:1},34)
 assert.ok(zone(s.x,s.z)<=extent+.001)
})
test('An obstacle stops forward motion and can be overflown',()=>{
 const s=spawn(), near=()=>[{x:0,z:-8,r:1,y:0,top:26}]
 run(s,{forward:1},2,25,near)
 assert.ok(s.z>=-6.1 && s.z<-6)
 run(s,{lift:1},1.6,25,near)
 run(s,{forward:1},1,25,near)
 assert.ok(s.z<-11)
})
test('Holding descent over the lake does not bounce or stop the motors',()=>{
 const s=spawn()
 s.z=-78
 run(s,{lift:-1},7)
 for(let i=0;i<60;i++){
  run(s,{lift:-1},1/60)
  assert.ok(Math.abs(s.y-.72)<.0001)
  assert.equal(s.landed,false)
  assert.equal(s.vy,0)
 }
})
test('Variable frame rates preserve the trajectory',()=>{
 const sim=fps=>{
  const s=spawn()
  run(s,{forward:1,rotate:.5,lift:1},2,fps)
  run(s,{right:-1,forward:1},2,fps)
  run(s,{},2,fps)
  return s
 }
 const a=sim(10),b=sim(144)
 assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<.2)
})
