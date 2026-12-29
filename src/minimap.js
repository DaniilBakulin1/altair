import {height,road,trail,centerZ,extent,clamp,TAU} from './terrain.js'

const near=93, far=extent+27, border=extent+near+8
const px=960, unit=px/(border*2)
let atlas

// Sample the same height field as the landscape once. Oversampling the
// interpolated surface keeps contour lines legible at both scales.
function makeAtlas() {
  const tile=document.createElement('canvas')
  tile.width=tile.height=px
  const g=tile.getContext('2d',{alpha:false})
  const image=g.createImageData(px,px), rgb=image.data
  const step=4, n=px/step, s=n+1, h=new Float32Array(s*s)
  for(let j=0;j<=n;j++) for(let i=0;i<=n;i++)
    h[j*s+i]=height(step*i/unit-border,step*j/unit-border+centerZ)

  for(let y=0;y<px;y++) {
    const row=(y/step|0)*s, fy=(y%step+.5)/step
    for(let x=0;x<px;x++) {
      const col=row+(x/step|0), fx=(x%step+.5)/step, p=(y*px+x)*4
      const a=h[col], b=h[col+1], c=h[col+s], d=h[col+s+1]
      const u=a+(b-a)*fx, v=c+(d-c)*fx
      const m=u+(v-u)*fy
      let red,green,blue
      if(m<0) {
        const shallow=clamp(1+m/3)
        red=25+23*shallow
        green=79+47*shallow
        blue=104+35*shallow
      } else {
        const slopeX=(b-a)*(1-fy)+(d-c)*fy, slopeZ=v-u
        const rise=clamp(m/32)
        const shade=clamp((slopeX+slopeZ)*.23,-1,1)*18
        const gap=Math.abs(m-5*Math.round(m/5))
        const contour=14*clamp(1-gap/(.06+.23*(Math.abs(slopeX)+Math.abs(slopeZ))))
        const shore=clamp(1-m/1.26)
        const light=shade+contour
        red=90-54*rise+light+87*shore
        green=123-51*rise+light+50*shore
        blue=81-22*rise+light+37*shore
      }
      rgb[p]=red;rgb[p+1]=green;rgb[p+2]=blue;rgb[p+3]=255
    }
  }
  g.putImageData(image,0,0)
  g.setTransform(unit,0,0,unit,px/2,px/2-centerZ*unit)
  g.beginPath()
  function track(start,end,point) {
    let pen=false
    for(let t=start;t<end;t+=.4) {
      const [x,z]=point(t)
      if(z<=-38 || height(x,z)<=2 || trail(x,z)>.5){pen=false;continue}
      if(pen)g.lineTo(x,z)
      else g.moveTo(x,z)
      pen=true
    }
  }
  track(-38,centerZ+border,z=>[road(z),z])
  track(-1,40,x=>[x,-16-x*.64+3*Math.cos(.17*x)])
  g.lineJoin=g.lineCap='round'
  g.lineWidth=3.35;g.strokeStyle='rgba(20,37,29,.28)';g.stroke()
  g.lineWidth=1.88;g.strokeStyle='rgba(255,244,208,.88)';g.stroke()
  return tile
}

export function createMap(canvas) {
  const g=canvas.getContext('2d',{alpha:false})
  let lastX,lastZ,lastYaw,lastMode
  return function update(x,z,yaw,expanded=false) {
    if(lastMode===expanded && Math.abs(lastYaw-yaw)<.002 &&
        Math.abs(lastX-x)<.09 && Math.abs(lastZ-z)<.09) return
    atlas??=makeAtlas()
    const size=expanded?420:148, half=size/2
    const radius=expanded?far:near, scale=half/radius
    const cx=expanded?0:x, cz=expanded?centerZ:z
    const dx=(x-cx)*scale, dz=(z-cz)*scale
    if(lastMode!==expanded) canvas.width=canvas.height=size*(expanded?2:3)
    lastMode=expanded;lastX=x;lastZ=z;lastYaw=yaw
    const ratio=canvas.width/size
    g.setTransform(ratio,0,0,ratio,canvas.width/2,canvas.height/2)
    g.drawImage(atlas,(cx+border-radius)*unit,(cz-centerZ+border-radius)*unit,
      2*radius*unit,2*radius*unit,-half,-half,size,size)

    // World-aligned grid, fixed north and the edge of the flying area.
    g.beginPath()
    for(let t=-320;t<=320;t+=40) {
      const a=(t-cx)*scale,b=(t-cz)*scale
      g.moveTo(a,-half);g.lineTo(a,half)
      g.moveTo(-half,b);g.lineTo(half,b)
    }
    g.lineWidth=.85;g.strokeStyle='rgba(243,255,247,.095)';g.stroke()
    if(expanded || Math.hypot(x,z-centerZ)>extent-near) {
      g.beginPath()
      g.rect(-half,-half,size,size)
      g.arc(-cx*scale,(centerZ-cz)*scale,extent*scale,0,TAU)
      g.fillStyle='rgba(6,24,31,.38)';g.fill('evenodd')
      g.beginPath()
      g.arc(-cx*scale,(centerZ-cz)*scale,extent*scale,0,TAU)
      g.setLineDash([5,4]);g.strokeStyle='rgba(242,250,231,.78)';g.lineWidth=1.4
      g.stroke();g.setLineDash([])
    }

    const edge=g.createRadialGradient(0,0,half*.62,0,0,half)
    edge.addColorStop(0,'rgba(4,17,29,0)')
    edge.addColorStop(1,'rgba(4,17,29,.46)')
    g.fillStyle=edge;g.fillRect(-half,-half,size,size)

    g.save()
    g.translate(dx,dz);g.rotate(yaw)
    const reach=expanded?70:53
    const cone=g.createRadialGradient(0,0,3,0,0,reach)
    cone.addColorStop(0,'rgba(218,255,119,.44)')
    cone.addColorStop(1,'rgba(224,255,159,0)')
    g.fillStyle=cone
    g.beginPath();g.moveTo(0,0)
    g.arc(0,0,reach,-Math.PI/2-.63,-Math.PI/2+.63)
    g.closePath();g.fill()
    g.restore()

    if(Math.hypot(x,z)>20) {
      let hx=-cx*scale, hz=-cz*scale
      if(!expanded){
        const limit=hz<0 && Math.abs(hx)<-hz*.3 ? half-31 : half-15
        const factor=Math.min(1,limit/Math.hypot(hx,hz))
        hx*=factor;hz*=factor
      }
      g.save();g.translate(hx,hz)
      if(expanded)g.scale(1.28,1.28)
      g.fillStyle='#13262f';g.strokeStyle='#fcfffa';g.lineWidth=1.15
      g.beginPath();g.arc(0,0,8.35,0,TAU);g.fill();g.stroke()
      g.fillStyle='#fff'
      g.beginPath();g.moveTo(-5,0);g.lineTo(0,-4.65);g.lineTo(5,0);g.lineTo(3.6,0)
      g.lineTo(3.6,4);g.lineTo(1,4);g.lineTo(1,1);g.lineTo(-1,1)
      g.lineTo(-1,4);g.lineTo(-3.6,4);g.lineTo(-3.6,0);g.fill()
      g.restore()
    }
    g.save()
    for(let i=0;i<12;i++) {
      g.beginPath()
      g.moveTo(0,-half+2)
      g.lineTo(0,-half+(i%3===0?7:4.7))
      g.strokeStyle=i%3===0?'#fff':'rgba(255,255,255,.66)'
      g.lineWidth=i%3===0?1.8:1;g.stroke()
      g.rotate(TAU/12)
    }
    g.fillStyle='#fff';g.font='800 '+(expanded?15:12)+'px Arial,sans-serif'
    g.textAlign='center';g.textBaseline='middle'
    g.lineJoin='round';g.lineWidth=2.2;g.strokeStyle='rgba(7,28,44,.53)'
    g.strokeText('N',0,-half+16)
    g.fillText('N',0,-half+16)
    g.restore()

    g.save()
    g.translate(dx,dz);g.rotate(yaw)
    if(expanded)g.scale(1.32,1.32)
    g.lineJoin='round'
    g.fillStyle='#d0fb56';g.strokeStyle='#13232b';g.lineWidth=2.15
    g.beginPath();g.moveTo(0,-12);g.lineTo(9,8.8);g.lineTo(0,5.1);g.lineTo(-9,8.8)
    g.closePath();g.stroke();g.fill()
    g.restore()
  }
}
