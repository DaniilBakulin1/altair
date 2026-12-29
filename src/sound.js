// Motor and wind noise, generated locally. Muted until the pilot explicitly enables sound.
export function makeSound(){
 let ctx,bus,rotors=[],wind,enabled=false
 function setup(){
   ctx=new AudioContext()
   bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination)
   const buf=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
   const data=buf.getChannelData(0)
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
   const noise=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
   wind=ctx.createGain()
   noise.buffer=buf;noise.loop=true;filter.type='lowpass';filter.frequency.value=680
   noise.connect(filter);filter.connect(wind);wind.connect(bus);noise.start()
   for(let f of [96,101,197,203]){
     const osc=ctx.createOscillator(),gain=ctx.createGain()
     osc.type=f<150?'triangle':'sine'
     osc.frequency.value=f;gain.gain.value=f<150?.062:.016
     osc.connect(gain);gain.connect(bus);osc.start()
     rotors.push({osc,f})
   }
 }
 return {
  toggle(){
    if(!ctx)setup()
    enabled=!enabled
    if(enabled)ctx.resume()
    if(!enabled)bus.gain.setTargetAtTime(0,ctx.currentTime,.05)
    return enabled
  },
  update(s,paused){
    if(!enabled)return
    let t=ctx.currentTime
    bus.gain.setTargetAtTime(paused?0:.52*s.power,t,.07)
    wind.gain.setTargetAtTime(.32+.035*s.speed,t,.25)
    for(const {osc,f} of rotors)osc.frequency.setTargetAtTime(f*(.74+.34*s.power+.009*s.vy+.006*s.speed+.009*Math.sin(f+t*2)),t,.07)
  }
 }
}
