import {PI,TAU,min,max,sin,cos,hypot,random,clamp,smooth,mix} from './terrain.js'

export function skyWorld(T, scene){
 const rng=random(797)
 const sky=new T.Mesh(new T.SphereGeometry(1300,36,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 v;
 void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v;
 void main(){
 vec3 n=normalize(v);
 float h=max(0., n.y);
 vec3 s=normalize(vec3(-1.22,.63,-1.));
 float l=max(0.,dot(n,s));
 vec3 az=mix(vec3(.79,.92,.966),vec3(.18,.61,.90),1.-exp(-h*4.8));
 az=mix(az,vec3(.075,.384,.732),smoothstep(.21,.89,h));
 az+=vec3(.31,.17,.045)*pow(l,14.)+vec3(.53,.44,.28)*pow(l,210.);
 az=mix(az,vec3(1.,.992,.873),smoothstep(.9991,.9993,l));
 gl_FragColor=vec4(az,1.);
 }`
 }))
 sky.renderOrder=-10;scene.add(sky)
 // Mountains are a continuous radial landscape with broken spurs and a snow line.
 const mpos=[],mcol=[]
 const col=new T.Color(),light=new T.Vector3(-.81,.69,.32).normalize(),u=new T.Vector3(),v=new T.Vector3()
 function tri(a,b,c,layer){
  u.subVectors(c,a).cross(v.subVectors(b,a)).normalize()
  if(u.y<0)u.negate()
  const t=(a.y+b.y+c.y)/3
  const screenLight=clamp(.24+.78*u.dot(light)+.06*(rng()-.5))
  const snowLine=81+11*sin(.06*a.x+.047*a.z)+6*cos(.11*c.x-.046*b.z)+(rng()-.5)*12
  const snow=t+19*(u.y-.56)>snowLine
  const low=t<48+6*rng()
  let shade=low?0x22585c:0x394b69,lit=low?0x84a397:0x99a9b5
  if(snow){shade=0x94b9de;lit=0xfffdf5}
  col.set(shade).lerp(new T.Color(lit),screenLight**1.5)
  col.lerp(new T.Color(0xbfdef0),clamp((layer*.118+.21+.31*(1-smooth(5,96,t)))*(snow?.52:1),0,.87))
  for(let p of [a,b,c]){mpos.push(p.x,p.y,p.z);mcol.push(col.r,col.g,col.b)}
 }
 function massif(layer){
  const count=178, n=10
  const verts=[]
  let elev=[]
  for(let i=0;i<count;i++){
   const a=TAU*i/count
   let y=90+26*sin(a*7+layer*2.35)+15*sin(a*19+layer*.8)+11*cos(a*31)
   if (layer===0)y=74+27*sin(9*a-2.7)+18*cos(22*a+1.5)+7*cos(38*a)+48*Math.pow(max(0,cos((a-.203)*5)),12)
   elev.push(y+layer*15+14*(rng()-.5))
  }
  for(let j=0;j<=n;j++){
   let row=[];verts.push(row)
   for(let i=0;i<count;i++){
    let t=j/n,a=TAU*i/count
    let r=257+layer*147+(173+28*sin(a*5+layer)+18*cos(a*9))*t+32*sin(a*28+.5*t)*sin(t*PI)+24*(rng()-.5)
    let h=-9+t*(elev[i]+10)+sin(t*PI)*(12*sin(a*30+t*2)+18*(rng()-.5)+9*sin(a*55))
    a+=.025*sin(a*11+t*4)+.011*(rng()-.5)
    row.push(new T.Vector3(sin(a)*r,h,-60-cos(a)*r))
   }
  }
  for(let j=1;j<=n;j++)for(let i=0;i<count;i++){
   const k=(i+1)%count,a=verts[j-1][i],b=verts[j-1][k],c=verts[j][k],d=verts[j][i]
   if(rng()<.5){tri(a,b,c,layer);tri(a,c,d,layer)}
   else {tri(a,b,d,layer);tri(b,c,d,layer)}
   if(j===n){
    const base1=d.clone(),base2=c.clone();base1.y=base2.y=-20
    tri(base1,base2,c,layer);tri(base1,c,d,layer)
   }
  }
 }
 for(let l=0;l<3;l++)massif(l)
 const land=new T.BufferGeometry()
 land.setAttribute('position',new T.Float32BufferAttribute(mpos,3))
 land.setAttribute('color',new T.Float32BufferAttribute(mcol,3))
 scene.add(new T.Mesh(land,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,fog:false})))
 const cl=new T.Group(),geo=new T.DodecahedronGeometry(1,0).getAttribute('position')
 const cloudPos=[],cloudCol=[]
 function puff(x,y,z,rx,ry,rz,a){
  for(let k=0;k<geo.count;k++){
   let dx=geo.getX(k)*rx,dz=geo.getZ(k)*rz,dy=geo.getY(k)
   cloudPos.push(x+cos(a)*dx+sin(a)*dz,y+Math.max(-.47,dy)*ry,z+sin(a)*dx-cos(a)*dz)
   col.set(0xc3deef).lerp(new T.Color(0xfffef3),clamp(.63+dy*.68-geo.getX(k)*.25))
   cloudCol.push(col.r,col.g,col.b)
  }
 }
 for(let k=0;k<26;k++){
  const a=k*TAU/26+.09*(rng()-.5),r=820
  let y=105+190*rng(),size=.52+.67*rng()
  if(k===0)y+=139
  for(let j=0;j<7;j++){
    const dx=size*(j-3)*21+8*rng()
    const rr=r+48*rng(),h=size*(14+21*rng())*(1-Math.abs(j-3)*.18)
    puff(sin(a)*rr+dx*cos(a),y+h*.35,-cos(a)*rr+dx*sin(a),size*(22+19*rng()),h,26,a)
  }
  puff(sin(a)*r+cos(a)*99*size,y-8,-cos(a)*r+sin(a)*99*size,36*size,6,20,a)
 }
 const gc=new T.BufferGeometry()
 gc.setAttribute('position',new T.Float32BufferAttribute(cloudPos,3))
 gc.setAttribute('color',new T.Float32BufferAttribute(cloudCol,3))
 cl.add(new T.Mesh(gc,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})))
 scene.add(cl)
 return (cam,time)=>{sky.position.copy(cam.position);cl.position.x=sin(time*.001)*190}
}
