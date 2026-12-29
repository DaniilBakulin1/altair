import {PI,TAU,min,max,sin,cos,hypot,random,clamp,smooth,mix,trail,height,zone,extent,centerZ,setSurface} from './terrain.js'
import './landmarks.js'

export function nature(T,scene){
 let rng=random(914)
 const lm=window.createLandmarks(T,scene)
 const obstacles=[],cells=new Map()
 const shadowPlane=document.createElement('canvas')
 shadowPlane.width=shadowPlane.height=2048
 const ctx=shadowPlane.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,2048,2048)
 const factor=2048/680;ctx.setTransform(factor,0,0,factor,1024,1024+factor*60)
 function shadow(x,z,rx,rz,a=0,opacity=.28){
   ctx.fillStyle='rgba(12,40,68,'+opacity+')';ctx.beginPath()
   ctx.ellipse(x,z,rx,rz,a,0,TAU);ctx.fill()
 }
 // Use spatial bins so obstacle tests are independent of total forest size.
 function block(x,z,y,top,r,type='solid'){
  const ob={x,z,y,top,r,type};obstacles.push(ob)
  for(let i=Math.floor((x-r-2)/12); i<=Math.floor((x+r+2)/12);i++)
  for(let j=Math.floor((z-r-2)/12);j<=Math.floor((z+r+2)/12);j++){
   const k=i*1000+j
   if(!cells.has(k))cells.set(k,[])
   cells.get(k).push(ob)
  }
 }
 const empty=[]
 function near(x,z){return cells.get(Math.floor(x/12)*1000+Math.floor(z/12))||empty}
 const structures=[]
 function build(type,x,z,rotation,s){
   const y=height(x,z)
   const obj=lm[type](x,y-.22,z,rotation,s)
   const [r,h]=type==='cabin'?[3.5,4.4]:type==='tower'?[3.55,13.4]:[1.1,25]
   shadow(x+1.15*s,z,r*s*1.35,r*s,-.22,.44)
   block(x,z,y-3,y+h*s,r*s)
   if(type==='turbine')block(x,z,y+14*s,y+34*s,10*s,'turbine')
   structures.push([x,z,(r+1)*s])
   // Stone foundation bridges the slope underneath buildings.
   const foundation=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial({color:0x797771}))
   foundation.scale.set(s*(type==='turbine'?2:5),4,s*(type==='cabin'?5.8:type==='tower'?4.9:2))
   foundation.rotation.y=rotation;foundation.position.set(x,y-2.26,z);scene.add(foundation)
   return obj
 }
 build('tower',27,-44,-.45,1.25)
 build('cabin',-37,-59,.65,1.25)
 build('cabin',-42,-68,.65,1.38)
 build('cabin',-40,-51,.35,1.06)
 build('cabin',-29,-62,.74,.85)
 build('cabin',-32,-106,.53,.88)
 build('cabin',72,-86,-.77,1)
 build('cabin',77,43,.23,1.26)
 build('cabin',82,34,1.87,1.1)
 build('tower',-118,52,1,1.05)
 build('tower',-83,-217,.25,1)
 for(let [x,z,r,s] of [[85,-231,-.64,1.38],[119,-224,-.28,1.15],[146,-207,-.21,1.05],[-171,-102,1,1.4],[2,118,3.8,1.3],[-32,128,3.24,1]])build('turbine',x,z,r,s)
 for(let [x,y,z,s,color] of [[-52,32,-103,1.06,0xff532a],[-60,36,-191,.81,0xffb629],[100,39,26,1.2,0xf45323],[13,50,123,1.05,0xf5992d],[-171,29,-24,1,0x04a8bb]]){
  lm.balloon(x,y,z,0,s,color); block(x,z,y-.5,y+13.5*s,4.5*s)
 }
 const pinemats=[0x287356,0x267558,0x196254,0x276653,0x3e8756,0x598d4c,0x167260,0x598b4e,0x68974d,0x286456].map(c=>new T.Color(c))
 const stonecols=[0x7d8184,0x979fa2,0x909392,0xb4afa0,0x6a737d,0x9ea5a4].map(c=>new T.Color(c))
 // Cull distant parts of the forest in blocks. Bake directional light into the static faces.
 const patches=new Map(),normal=new T.Vector3(),e1=new T.Vector3(),e2=new T.Vector3()
 const sun=new T.Vector3(-80,94,34).normalize()
 let patch
 function selectPatch(x,z){
   const key=Math.floor(x/48)*100+Math.floor(z/48)
   if(!patches.has(key))patches.set(key,{positions:[],colors:[]})
   patch=patches.get(key)
 }
 let color=new T.Color()
 function face(a,b,c,col,bright=1){
  patch.positions.push(...a,...b,...c)
  e1.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);e2.set(c[0]-a[0],c[1]-a[1],c[2]-a[2])
  normal.crossVectors(e1,e2).normalize()
  const t=normal.y*.5+.5, l=max(0,normal.dot(sun))*.637
  const red=col.r*bright*(.214+.351*t+l), green=col.g*bright*(.294+.291*t+.87*l), blue=col.b*bright*(.441+.17*t+.62*l)
  for(let k=0;k<3;k++)patch.colors.push(red,green,blue)
 }
 // Pine boughs in overlapping irregular tiers. Each level has its own tint.
 function pine(x,z,h,y=height(x,z)){
   selectPatch(x,z)
   const r=h*(.171+.058*rng()),spin=TAU*rng(),far=zone(x,z)>165
   if(h>2.3) block(x,z,y-.7,y+h,r,'pine')
   const c=pinemats[~~(rng()*pinemats.length)]
   const vert=far?4:6
   function cone(low,high,rad,tint,boost,stem=false){
    const up=[x,y+high*h,z]
    const row=[]
    for(let i=0;i<vert;i++){
     let a=spin+TAU*i/vert+low
     row.push([x+rad*sin(a),y+(low-.044*rng())*h,z+rad*cos(a)])
    }
    for(let i=0;i<vert;i++){
     const a=row[i],b=row[(i+1)%vert]
     face(a,b,up,tint,boost)
     if(!stem&&!far)face(b,a,[x,y+(low+.04)*h,z],tint,boost*.64)
    }
   }
   cone(-.14,.65,.039*h,color.set(0x5a402f),1,true)
   cone(.18,.68,r,c,.69)
   if(!far)cone(.385,.798,.86*r,c,.96)
   cone(far?.40:.59,1,(far?.79:.65)*r,c,1.24)
   shadow(x+.38*h,z-.135*h,h*.49,r*.8,-.35,.35)
   shadow(x,z,r*.95,r*.86,0,.24)
 }
 const rocks=new T.DodecahedronGeometry(1,0).getAttribute('position')
 function rock(x,z,r,y=height(x,z)){
   selectPatch(x,z)
   const col=stonecols[~~(rng()*stonecols.length)],v=.49+rng()*.52,w=.68+.57*rng(),ang=rng()*TAU
   for(let j=0;j<rocks.count;){
    const pts=[]
    for(let i=0;i<3;i++,j++){
     const a=rocks.getX(j)*w,b=rocks.getZ(j),c=rocks.getY(j)
     pts.push([x+(a*cos(ang)+b*sin(ang))*r,y+r*(v*c+a*.16-.09),z+(b*cos(ang)-a*sin(ang))*r])
    }
    face(pts[0],pts[1],pts[2],col)
   }
   shadow(x+.21*r,z,r*1.18,r,0,.32)
   if(r>.68)block(x,z,y-r,y+v*r,r*.88)
 }
 const grass=[0xddf396,0xb0cc4d,0x94bb44,0xffdc93,0xfffbdb].map(c=>new T.Color(c))
 for(let i=0;i<11250;i++){
   let x=rng()*560-280,z=rng()*560-340,y=height(x,z),d=hypot(x,z)
   if(zone(x,z)>285||y<.7||d<9||trail(x,z)<2.15||structures.some(([a,b,r])=>hypot(a-x,b-z)<r+.8))continue
   let size=3.7+6.6*rng()
   if(y<4)size*=.69
   const density=.69+.41*sin(.14*x+.039*z)+.27*cos(.23*z-.074*x)
   if(rng()>density||d<30)continue
   if(rng()<.13)rock(x,z,.44+1.9*rng(),y)
   else pine(x,z,size,y)
 }
 for(let i=0;i<1700;i++){
   const x=rng()*372-186,z=rng()*260-242,y=height(x,z)
   if(y>-1.2&&y<2.8)rock(x,z,.42+1.58*rng(),y)
 }
 for(let [x,z,h] of [[-14,-19,10.5],[-17,-18,8],[-11.6,-14,7],[-13,-11,11],[-20,-21,6],[-19,-10,8],[-22,-17,12],[16,-16,8],[17,-17,7.1],[15,-12,7],[18,-22,8.6],[19,-19,5],[21,-16,10],[24,-22,9],[23,-27,8],[10,9,10],[15,11,7],[-9,9,9],[-8,12,6],[-13,11,8],[-12,14,10],[2,24,7],[32,-48,5],[21,-41,5.5],[-29,-55,5.6],[-32,-53,5],[-36,-67,7],[-48,-64,10]])pine(x,z,h)
 for(let i=0;i<1200;i++){
   const x=rng()*78-39,z=rng()*72-36,y=height(x,z)
   if(y<.4||hypot(x,z)<5.5||trail(x,z)<1.9||structures.some(([a,b,r])=>hypot(a-x,b-z)<r+1))continue
   if(rng()<.05){rock(x,z,.46+1.2*rng(),y);continue}
   selectPatch(x,z)
   for(let k=0;k<4;k++){
    let h=.17+rng()*.34
    let a=x+rng()*.4,b=z+rng()*.4
    face([a-.12,y-.15,b],[a+.08,y-.15,b],[a+.1,y+h,b-.06],grass[~~(rng()*(k===0?5:3))])
   }
 }
 for(let i=0;i<145;i++){
   const a=rng()*TAU,r=rng(),k=i<60
   let x=(k?-32:11)+sin(a)*r*(k?16:21),z=(k?-108:-157)+cos(a)*r*9,y=height(x,z)
   if(y<1.6||hypot(x+32,z+106)<5.4)continue
   if(rng()<.57)pine(x,z,2.7+4.5*rng(),y)
   else rock(x,z,.54+1.6*rng(),y)
 }
 for(let i=0;i<300;i++){
   let x=rng()*98-49,z=-26-rng()*56,y=height(x,z)
   if(y<-.4||y>6.05||structures.some(([a,b,r])=>hypot(a-x,b-z)<r+.4))continue
   if(rng()<.48&&y>1)pine(x,z,3+3*rng(),y)
   else rock(x,z,.75+rng()*1.55,y)
 }
 const leafMat=new T.MeshBasicMaterial({vertexColors:true})
 for(let {positions,colors} of patches.values()){
   const woodland=new T.BufferGeometry()
   woodland.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   woodland.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   woodland.computeBoundingSphere()
   scene.add(new T.Mesh(woodland,leafMat))
 }
 patches.clear()
 // Ground and shallows share a height field, including the contour of each island.
 const shadowMap=new T.CanvasTexture(shadowPlane)
 const gpos=[],gcol=[],uv=[],ids=[],depths=[]
 const n=224,step=640/n
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
  const x=(i-n/2)*step,z=(j-n/2)*step-60,y=height(x,z)
  gpos.push(x,y,z);uv.push(x/680+.5,.5-(z+60)/680)
  depths.push(y)
  const lighter=.49+.32*sin(x*.047+z*.051)+.19*cos(z*.14)+.13*sin(z*.23+x*.28)
  color.set(0x4d974a).lerp(new T.Color(0xb6cf59),clamp(lighter))
  color.lerp(new T.Color(0x367850),smooth(12,39,y)*.86)
  const road=mix(.92,.12,smooth(1.05,2.7,trail(x,z)))
  if(trail(x,z)<2.7&&z>-38)color.lerp(new T.Color(0xe4cc90),road*smooth(0,5,y))
  if(y<2.8)color.lerp(new T.Color(0xe4d4a9),smooth(2.8,.5,y))
  color.multiplyScalar(.94+.11*rng());gcol.push(color.r,color.g,color.b)
  const k=j*(n+1)+i
  if(j<n&&i<n)ids.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)
 }
 const allGround=new T.BufferGeometry()
 allGround.setAttribute('position',new T.Float32BufferAttribute(gpos,3))
 allGround.setAttribute('color',new T.Float32BufferAttribute(gcol,3))
 allGround.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const groundMat=new T.MeshLambertMaterial({map:shadowMap,vertexColors:true,flatShading:true})
 for(let row=0;row<n;row+=32)for(let col=0;col<n;col+=32){
   const geom=new T.BufferGeometry(),indices=[]
   geom.attributes=allGround.attributes
   const bbox=new T.Box3()
   for(let j=row;j<=row+32;j++)for(let i=col;i<=col+32;i++){
     let k=(j*(n+1)+i)*3
     bbox.expandByPoint(e1.fromArray(gpos,k))
     if(i<col+32&&j<row+32){
      const offset=(j*n+i)*6
      for(let t=0;t<6;t++)indices.push(ids[offset+t])
     }
   }
   geom.setIndex(indices);geom.boundingSphere=bbox.getBoundingSphere(new T.Sphere())
   scene.add(new T.Mesh(geom,groundMat))
 }
 // Interpolate the actual two triangles of each ground cell at the contact point.
 setSurface((x,z)=>{
   const u=x/step+n*.5,v=(z+60)/step+n*.5,i=Math.floor(u),j=Math.floor(v)
   if(i<0||j<0||i>=n||j>=n)return height(x,z)
   const f=u-i,g=v-j,k=i+j*(n+1)
   if(f+g<1)return depths[k]*(1-f-g)+depths[k+1]*f+depths[k+n+1]*g
   return depths[k+n+2]*(f+g-1)+depths[k+1]*(1-g)+depths[k+n+1]*(1-f)
 })
 for(let i=1;i<gpos.length;i+=3)gpos[i]=0
 const lake=new T.BufferGeometry()
 const wet=[]
 for(let i=0;i<ids.length;i+=3)if(min(depths[ids[i]],depths[ids[i+1]],depths[ids[i+2]])<=0)wet.push(ids[i],ids[i+1],ids[i+2])
 lake.setIndex(wet);lake.setAttribute('position',new T.Float32BufferAttribute(gpos,3))
 lake.setAttribute('bed',new T.Float32BufferAttribute(depths,1))
 const water=new T.ShaderMaterial({
  uniforms:{time:{value:0}},
  vertexShader:`attribute float bed; varying vec3 v;varying float h;
   void main(){v=position;h=bed;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 v;varying float h;uniform float time;
  float hash(vec2 p){return fract(sin(dot(p,vec2(35.113,48.431)))*23791.871);}
  void main(){
    vec2 p=v.xz;
    float d=distance(cameraPosition,v);
    float t=time*.43;
    float shoal=smoothstep(-3.,.18,h);
    float wave=.33*sin(.13*p.y+.016*p.x)+.31*cos(.098*p.x+.068*p.y)+.36*sin(.076*p.y-.04*p.x);
    vec3 col=mix(vec3(.046,.442,.664),vec3(.095,.712,.79),.49+.5*wave);
    col=mix(col,vec3(.4,.873,.799),shoal);
    col=mix(col,vec3(.39,.739,.85),smoothstep(70.,226.,d)*.8);
    vec2 a=vec2(p.x*.31+.17*sin(p.y*.82+t),p.y*2.7+.51*sin(.23*p.x+t)+.43*sin(p.y*.9+t));
    vec2 b=floor(a);
    float f=hash(b);
    float edge=length((fract(a)-.5)*vec2(1.,.89));
    float glow=(1.-smoothstep(.06,.38,edge))*smoothstep(.86,.99,f)*(.48+.48*sin(t*3.+f*515.));
    col+=.33*glow*(1.-smoothstep(50.,190.,d));
    col+=.009*sin(p.y*3.+t+.5*sin(p.x*1.2+t))+.021*(hash(floor(a*vec2(.56,.51)))-.5);
    float foam=smoothstep(-.23,-.06,h+.07*sin(p.x*2.+t)+.05*cos(p.y*1.7+t));
    gl_FragColor=vec4(mix(col,vec3(.88,.985,.939),.91*foam),1.);
  }`
 })
 scene.add(new T.Mesh(lake,water))
 // The landing pad is level with the center of the plateau.
 const deck=new T.Mesh(new T.CylinderGeometry(4.03,4.26,.42,48),new T.MeshLambertMaterial({color:0x475465}))
 deck.position.y=12.95;scene.add(deck)
 const pad=document.createElement('canvas');pad.width=pad.height=512
 const p=pad.getContext('2d')
 p.fillStyle='#414f5d';p.fillRect(0,0,512,512)
 p.strokeStyle='#e6eeea';p.lineWidth=7;p.beginPath();p.arc(256,256,241,0,TAU);p.stroke()
 p.strokeStyle='#e1ee62';p.lineWidth=15;p.beginPath();p.arc(256,256,183,0,TAU);p.stroke()
 p.fillStyle='#fff';p.font='bold 272px Arial';p.textAlign='center';p.fillText('H',256,353)
 for(let i=0;i<16;i++){p.translate(256,256);p.rotate(TAU/16);p.translate(-256,-256);p.fillRect(251,29,10,26)}
 let padMap=new T.CanvasTexture(pad);padMap.colorSpace=T.SRGBColorSpace
 const mark=new T.Mesh(new T.CircleGeometry(4.02,48),new T.MeshBasicMaterial({map:padMap}));mark.rotation.x=-PI/2;mark.position.y=13.17;scene.add(mark)
 return {near,update(t){lm.update(t);water.uniforms.time.value=t}}
}
