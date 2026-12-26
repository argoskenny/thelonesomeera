import { clamp, crossings, tunnelAt, yaw } from './route.js'
import { turnouts } from './rail.js'

const announcements = {
  start:['各位旅客您好，歡迎搭乘四零八次新自強號，開往海岬。','Welcome aboard the four oh eight express to Haijia.'],
  next1:['下一站，溪口。請準備下車。','Next stop, Xikou. Please prepare to get off.'],
  arrive1:['溪口站到了。下車時，請小心月台間隙。','Xikou. Please mind the platform gap.'],
  next2:['下一站，終點站，海岬。請記得攜帶隨身行李。','Next stop, Haijia. This is the last stop. Please remember your belongings.'],
  arrive2:['海岬站到了。感謝您的搭乘，祝您旅途愉快。','Haijia. Thank you for travelling with us.']
}
export function soundscape(settings,caption) {
  const ctx=new AudioContext()
  const master=ctx.createGain(), dry=ctx.createGain(), delay=ctx.createDelay(), echo=ctx.createGain()
  const compressor=ctx.createDynamicsCompressor()
  compressor.threshold.value=-13
  compressor.ratio.value=6
  master.connect(compressor).connect(ctx.destination)
  dry.connect(master)
  delay.delayTime.value=.157
  echo.gain.value=.01
  dry.connect(delay).connect(echo).connect(master)
  echo.connect(delay)
  const mixer=(level=0,parent=dry)=>{
    const g=ctx.createGain()
    g.gain.value=level
    g.connect(parent)
    return g
  }
  const pan=ctx.createStereoPanner()
  pan.pan.value=-.8
  pan.connect(dry)
  const hiss=ctx.createBuffer(1,3*ctx.sampleRate,ctx.sampleRate)
  const channel=hiss.getChannelData(0)
  for(let i=0;i<channel.length;i++) channel[i]=Math.random()*2-1
  const ramp=(param,v,sec=.1)=>param.setTargetAtTime(v,ctx.currentTime,sec)
  function noise(hz,mode,output=dry) {
    const g=mixer(0,output)
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
    filter.type=mode
    filter.frequency.value=hz
    source.buffer=hiss
    source.loop=true
    source.connect(filter).connect(g)
    source.start(0,Math.random())
    return g.gain
  }
  function tone(hz,vol,span,wave='sine',offset=0,end=hz,output=dry) {
    const source=ctx.createOscillator(), g=mixer(0,output)
    const start=ctx.currentTime+offset
    source.type=wave
    source.frequency.setValueAtTime(hz,start)
    source.frequency.exponentialRampToValueAtTime(end,start+span)
    g.gain.setValueAtTime(0,start)
    g.gain.linearRampToValueAtTime(vol,start+.014)
    g.gain.setValueAtTime(vol*.88,start+span*.53)
    g.gain.exponentialRampToValueAtTime(.0001,start+span)
    source.connect(g)
    source.start(start)
    source.stop(start+span+.01)
  }
  const library={}
  const running=mixer()
  let loop
  for(const name of ['running','passing']) {
    fetch('./sound/'+name+'.wav').then(r=>r.arrayBuffer()).then(buf=>ctx.decodeAudioData(buf)).then(buf=>{
      library[name]=buf
      if(name==='running') {
        loop=ctx.createBufferSource()
        loop.buffer=buf
        loop.loop=true
        loop.connect(running)
        loop.start()
      }
    }).catch(()=>{})
  }
  const wind=noise(570,'lowpass'), spray=noise(1750,'bandpass'), rumble=noise(97,'lowpass'), air=noise(2580,'bandpass')
  const passing=noise(370,'lowpass',pan)
  const motors=[1,2.009,4.013,7.98].map((k,i)=>{
    const osc=ctx.createOscillator(),gain=mixer(0)
    osc.type=i===0?'triangle':'sine'
    osc.connect(gain)
    osc.start()
    return (speed,load)=>{
      ramp(osc.frequency,k*(40+speed*5.73)+i*1.3,.05)
      ramp(gain.gain,load*[.058,.033,.016,.006][i],.067)
    }
  })
  let near=false,last=0,lastBell=0,lastBlade=0
  function announce(name) {
    const zh=settings.lang==='zh'
    const phrase=announcements[name][zh?0:1]
    caption(phrase)
    if(!('speechSynthesis' in window)||settings.mute)return
    const utterance=new SpeechSynthesisUtterance(phrase)
    utterance.lang=zh?'zh-TW':'en-US'
    const voices=speechSynthesis.getVoices().filter(voice=>voice.lang.replace('_','-')===utterance.lang)
    utterance.voice=voices.find(v=>/Meijia|美佳|Samantha/.test(v.name)) || voices[0] || null
    utterance.volume=.73
    utterance.rate=.96
    speechSynthesis.cancel()
    speechSynthesis.speak(utterance)
  }
  function cue(id) {
    if(announcements[id])return announce(id)
    if(id==='horn') {
      for (const f of [295,370,443]) {
        tone(f,.095,.98,'triangle',0,f*.99)
        tone(f*2,.027,.78,'sine',.01)
      }
    }
    if(id==='warn'||id==='closing'||id==='bell') {
      for(const delay of [0,.23,.46])tone(id==='warn'?1040:765,.043,.17,'sine',delay)
    }
    if(id==='opening'||id==='closing'||id==='brake'){
      air.cancelScheduledValues(ctx.currentTime)
      ramp(air,.134,.032)
      air.setTargetAtTime(0,ctx.currentTime+.14,id==='brake'?.12:.42)
    }
    if(id==='click'||id==='brake'||id==='ready')tone(211,.116,.079,'triangle',0,57)
    if(id==='ready')tone(937,.039,.42)
  }
  function update(t,oncoming) {
    const speed=Math.abs(t.v)
    const moving=clamp(speed/23)
    const tunnel=tunnelAt(t.s)
    const dist=oncoming-t.s
    const gap=Math.abs(dist+60)
    const close=gap<142
    const bend=Math.abs(yaw(t.s-4)-yaw(t.s+4))
    ramp(master.gain,settings.mute?0:.83,.03)
    ramp(echo.gain,.025+.51*tunnel)
    ramp(wind,.042+.51*moving*moving+.13*tunnel)
    ramp(spray,(settings.weather===2?.14*(1-tunnel):0)+bend*moving*1.42)
    ramp(rumble,.14+clamp(speed/13)*.62)
    ramp(running.gain,.92*clamp(speed/11))
    if(loop)ramp(loop.playbackRate,.63+speed*.017)
    motors.forEach(m=>m(speed,clamp(speed/3)*((t.effective||0)>0?1:.33)))
    if(close && !near && library.passing) {
      const whoosh=ctx.createBufferSource(),level=mixer(0,pan)
      whoosh.buffer=library.passing
      whoosh.connect(level)
      const at=ctx.currentTime
      level.gain.linearRampToValueAtTime(.56,at+.48)
      level.gain.setValueAtTime(.58,at+2.6)
      level.gain.linearRampToValueAtTime(0,at+3.56)
      whoosh.playbackRate.setValueAtTime(1.16,at)
      whoosh.playbackRate.linearRampToValueAtTime(.81,at+3.6)
      whoosh.start(at,2.32)
    }
    ramp(passing,clamp(1-gap/140)*1.77)
    near=close
    if(Math.floor(last/24)!==Math.floor(t.s/24)||turnouts.some(p=>last<p&&t.s>=p)){
      const strength=turnouts.some(p=>Math.abs(t.s-p)<3) ? .28 : .078
      for (const delay of [0,2.1/Math.max(speed,5)])tone(127,strength*moving,.136,'triangle',delay,39)
    }
    if(crossings.some(x=>Math.abs(x-t.s)<80)&&t.time-lastBell>.47){
      tone(1030,.035,.39,'sine')
      tone(1640,.011,.3)
      lastBell=t.time
    }
    if(t.wipers&&t.time-lastBlade>.82){
      tone(103,.032,.21,'triangle',0,68)
      lastBlade=t.time
    }
    last=t.s
    t.events.splice(0).forEach(cue)
  }
  return {
    update,cue,
    resume(){ctx.resume();if(!settings.mute)window.speechSynthesis?.resume()},
    pause(){ctx.suspend();window.speechSynthesis?.pause()},
    stop(){window.speechSynthesis?.cancel();ctx.suspend()},
    volume(){if(settings.mute)window.speechSynthesis?.cancel();ramp(master.gain,settings.mute?0:.83)}
  }
}
