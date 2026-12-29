import {createScene} from './scene.js'
import {createMap} from './minimap.js'
import {spawn,fly,look} from './flight.js'
import {makeSound} from './sound.js'
import {min,max,clamp,PI,hypot} from './terrain.js'

const el=id=>document.getElementById(id)
const canvas=el('scene')
function init(){
 const game=createScene(canvas)
 const map=createMap(el('mini')),bigMap=createMap(el('fullMap'))
 const audio=makeSound(),dialog=el('menu')
 const held=new Set(),tapUntil={},stick={forward:0,right:0}
 const caps=Array.from(document.querySelectorAll('[data-key]'))
 const keys=new Set(['KeyW','KeyS','KeyA','KeyD','KeyZ','Space','KeyQ','KeyE','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'])
 let state=spawn(),drag=null,mode='',time=0,last=0,dirty=true,menuFocus=null,stickId=null
 let msg='',msgTTL=0,rotatingUntil=0
 const tick=[]
 const headings=['N','NE','E','SE','S','SW','W','NW']
 for(let i=-16;i<=16;i++){
   const d=document.createElement('span');el('tape').appendChild(d);tick.push(d)
 }
 function heading(){
  const deg=((state.yaw*180/PI)%360+360)%360, deg5=Math.round(deg/5)
  for(let i=0;i<tick.length;i++){
    const d=tick[i],index=deg5+i-16
    if(d.ind!==index){
      d.ind=index
      d.textContent=index%9===0?headings[(index/9+8)%8]:''
      d.className=index%3?'':index%9?'long':'long major'
    }
    d.style.left=(50+(index*5-deg)*.81)+'%'
  }
  const course=(Math.round(deg)%360).toString().padStart(3,'0')+'°'
  if(el('degrees').textContent!==course){
    el('degrees').textContent=course;el('course').setAttribute('aria-label','Курс '+course)
  }
 }
 function showMessage(v,duration=1.5){msg=v;msgTTL=time+duration}
 const pad=v=>String(Math.floor(v)).padStart(2,'0')
 function updateHUD(){
   heading()
   const s=state
   map(s.x,s.z,s.yaw)
   for(let [id,val] of [['height',s.alt.toFixed(1)],['velocity',s.speed.toFixed(1)],['dist',Math.round(s.dist)+'']]){
     if(el(id).textContent!==val)el(id).textContent=val
   }
   let n=msgTTL>time?msg:s.landed?'На земле · '+(matchMedia('(pointer:coarse)').matches?'нажмите ↑ для взлёта':'пробел для взлёта'):s.ttl>0?s.warn:''
   if(n!==el('notice').textContent){el('notice').textContent=n;el('notice').classList.toggle('visible',!!n)}
   for(const cap of caps)cap.classList.toggle('on',held.has(cap.dataset.key)||time<tapUntil[cap.dataset.key])
   el('mouseHint').classList.toggle('active',!!drag||rotatingUntil>time)
 }
 function clear(){
   held.clear();for(const k of Object.keys(tapUntil))delete tapUntil[k]
   drag=null;stickId=null;stick.forward=stick.right=0
   el('stick').firstElementChild.style.transform=''
   canvas.classList.remove('drag')
 }
 function modal(which){
   if(which===mode)return
   clear();mode=which;audio.update(state,!!mode)
   if(mode){
    menuFocus=document.activeElement
    el('mapPane').hidden=mode!=='map';el('pausePane').hidden=mode!=='pause'
    if(mode==='map'){
      bigMap(state.x,state.z,state.yaw,true)
      el('mapDist').textContent=Math.round(state.dist)+' м'
    }else{
      el('timer').querySelector('b').textContent=pad(state.seconds/60)+':'+pad(state.seconds%60)
    }
    if(!dialog.open)dialog.showModal()
   }else{
    dialog.close();if(menuFocus instanceof HTMLElement)menuFocus.blur()
    last=performance.now();dirty=true
   }
 }
 function reset(){
   modal('');clear();state=spawn();time=0;msgTTL=rotatingUntil=0;dirty=true
   showMessage('На старте',.95)
 }
 const onBtn=(id,fn)=>el(id).addEventListener('click',ev=>{ev.currentTarget.blur();fn()})
 onBtn('pauseBtn',()=>modal('pause'));onBtn('radar',()=>modal('map'))
 for(let id of ['resume','closeBtn','return'])onBtn(id,()=>modal(''))
 onBtn('restart',reset)
 dialog.addEventListener('cancel',e=>{e.preventDefault();modal('')})
 dialog.addEventListener('click',e=>{
   const box=dialog.getBoundingClientRect()
   if(e.target===dialog&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))modal('')
 })
 function changeBtn(id,icon,label){
   let b=el(id);b.title=label;b.setAttribute('aria-label',label);b.querySelector('use').setAttribute('href','#'+icon)
 }
 onBtn('sound',()=>{
   try{const playing=audio.toggle();changeBtn('sound',playing?'volume':'muted',playing?'Выключить звук':'Включить звук')}
   catch{showMessage('Браузер не поддерживает звук')}
 })
 const fullscreen=()=>document.fullscreenElement||document.webkitFullscreenElement
 onBtn('expandBtn',async()=>{
   try{
    if(fullscreen())await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
    else {const root=document.documentElement;await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)}
   }catch{showMessage('Для полного экрана нажмите F11 на компьютере',3)}
 })
 if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled)el('expandBtn').style.display='none'
 for(let e of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(e,()=>{
  const big=fullscreen()
  changeBtn('expandBtn',big?'shrink':'expand',big?'Выйти из полноэкранного режима':'На весь экран')
 })
 function down(code){integrate(performance.now());held.add(code);tapUntil[code]=time+.105}
 window.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return
   const k=e.code
   if((k==='Escape'||k==='KeyP'||k==='KeyM'||k==='KeyR')){
    e.preventDefault();if(e.repeat)return
    if(k==='KeyR')reset()
    else if(mode)modal('')
    else modal(k==='KeyM'?'map':'pause')
    return
   }
   if(mode||!keys.has(k))return
   if(k==='Space'&&document.activeElement?.tagName==='BUTTON'&&document.activeElement.matches(':focus-visible'))return
   e.preventDefault()
   if(!e.repeat)down(k)
 })
 window.addEventListener('keyup',e=>{if(held.has(e.code)){integrate(performance.now());held.delete(e.code)}})
 window.addEventListener('blur',clear)
 document.addEventListener('visibilitychange',()=>{
   clear();last=performance.now()
   if(document.hidden&&state.started&&!mode)modal('pause')
   audio.update(state,document.hidden||!!mode)
 })
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.addEventListener('pointerdown',e=>{
   if(drag||mode)return
   document.activeElement?.blur()
   canvas.setPointerCapture(e.pointerId)
   drag={id:e.pointerId,x:e.clientX,y:e.clientY}
   canvas.classList.add('drag')
 })
 canvas.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId||mode)return
   const rate=e.pointerType==='touch'?.0068:.0047
   look(state,(e.clientX-drag.x)*rate,(e.clientY-drag.y)*rate*.62)
   drag.x=e.clientX;drag.y=e.clientY
 })
 function release(e){
   if(drag?.id===e.pointerId){drag=null;canvas.classList.remove('drag')}
 }
 for(let e of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(e,release)
 canvas.addEventListener('wheel',e=>{
   if(mode||e.ctrlKey)return
   e.preventDefault()
   const scale=e.deltaMode?12:1
   const dx=e.shiftKey&&!e.deltaX?e.deltaY:e.deltaX
   look(state,dx*scale*.0047,e.shiftKey?0:e.deltaY*scale*.00165)
   rotatingUntil=time+.26
 },{passive:false})
 const joy=el('stick')
 function moveStick(e){
   if(e.pointerId!==stickId)return
   const r=joy.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2
   const len=max(r.width*.31,hypot(dx,dy))
   stick.forward=-dy/len;stick.right=dx/len
   joy.firstElementChild.style.transform='translate('+dx/len*31+'px,'+dy/len*31+'px)'
 }
 joy.onpointerdown=e=>{if(stickId===null){stickId=e.pointerId;joy.setPointerCapture(stickId);moveStick(e)}}
 joy.onpointermove=moveStick
 joy.onlostpointercapture=e=>{if(e.pointerId===stickId){stickId=null;stick.forward=stick.right=0;joy.firstElementChild.style.transform=''}}
 for(let b of el('lift').children){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);down(b.dataset.key)}
  b.onlostpointercapture=()=>held.delete(b.dataset.key)
 }
 window.addEventListener('resize',()=>{game.resize();dirty=true})
 const on=k=>Number(held.has(k)||time<tapUntil[k])
 // Process physics up to each input event, including quick presses between slow frames.
 function integrate(stamp){
   let remaining=last?clamp((stamp-last)*.001,0,.65):0
   last=stamp
   if(mode)return
   while(remaining>1e-6){
    const dt=min(remaining,1/60)
    fly(state,{
     right:on('KeyD')-on('KeyA')+stick.right,
     forward:max(on('ArrowUp'),on('KeyW'))-max(on('ArrowDown'),on('KeyS'))+stick.forward,
     lift:on('Space')-on('KeyZ'),
     rotate:max(on('ArrowRight'),on('KeyE'))-max(on('ArrowLeft'),on('KeyQ'))
    },game.near,dt)
    time+=dt;remaining-=dt
   }
 }
 let previous=0
 function draw(){
   const stamp=performance.now()
   const dt=previous?clamp((stamp-previous)*.001,0,.55):0
   previous=stamp
   integrate(stamp)
   if(!mode){audio.update(state,document.hidden);dirty=true}
   if(dirty){game.render(state,mode?0:dt,time);updateHUD();dirty=false}
   requestAnimationFrame(draw)
 }
 draw()
 el('load').remove()
}
try{init()}catch(e){
 console.error(e)
 el('load').textContent='Не удалось запустить 3D. Включите аппаратное ускорение и откройте игру в браузере с поддержкой WebGL 2.'
}
