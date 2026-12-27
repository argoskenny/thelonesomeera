import {stops} from './route.js'

// The idle and street beds are mono. Separate filters and stereo positions keep
// the rear engine, front ticket validator and passing scooters distinguishable.
export function createAudio() {
  let ctx,master,noise,engine,street,roll,frame,scooter,muted=false,running=false
  const speech=window.speechSynthesis
  const announcements=new Map()
  let token=0,spoken=null
  const names=[['city-hall'],['city-hall'],['songren'],['songren'],['xinyi','songren'],['taipei-101']]
  function silence() {
    token++
    speech?.cancel()
    spoken?.stop()
    spoken=null
  }
  const nearest=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
  function voice(source,frequency,level,pan=0,filter='lowpass') {
    const cutoff=ctx.createBiquadFilter(),gain=ctx.createGain(),pos=ctx.createStereoPanner()
    cutoff.type=filter;cutoff.frequency.value=frequency
    gain.gain.value=level;pos.pan.value=pan
    source.connect(cutoff).connect(gain).connect(pos).connect(master)
    return {source,level:gain.gain,pan:pos.pan,cutoff:cutoff.frequency}
  }
  function loop(buffer,cutoff,level,pan,filter) {
    const source=ctx.createBufferSource()
    source.buffer=buffer
    source.loop=true
    const v=voice(source,cutoff,level,pan,filter)
    source.start()
    return v
  }
  async function sample(name) {
    const response=await fetch('./'+name+'.wav')
    const wav=await ctx.decodeAudioData(await response.arrayBuffer())
    // Overlap the first and last 100 ms to avoid a click when looping.
    const n=Math.floor(wav.sampleRate*.10)
    const data=wav.getChannelData(0)
    const out=ctx.createBuffer(1,data.length-n,wav.sampleRate)
    out.copyToChannel(data.subarray(n),0)
    const a=out.getChannelData(0)
    for(let i=0;i<n;i++) a[a.length-n+i]=a[a.length-n+i]*(1-i/n)+data[i]*i/n
    return out
  }
  function enable() {
    if(!ctx && window.AudioContext) {
      ctx=new AudioContext()
      master=ctx.createGain()
      master.gain.value=0
      master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination)
      noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
      const channel=noise.getChannelData(0)
      for(let i=0;i<channel.length;i++) channel[i]=Math.random()*2-1
      for (const name of new Set(names.flat())) {
        announcements.set(name,fetch('./taigi/'+name+'.mp3').then(r=>r.arrayBuffer()).then(v=>ctx.decodeAudioData(v)).catch(()=>null))
      }
      sample('motor').then(buf=>engine=loop(buf,680,0,-.12)).catch(()=>{})
      sample('lane').then(buf=>street=loop(buf,1650,0,.16)).catch(()=>{})
      roll=loop(noise,860,0,0,'bandpass')
      frame=loop(noise,78,0,0)
      const whine=ctx.createOscillator()
      whine.type='triangle'
      scooter=voice(whine,720,0)
      whine.start()
    }
    ctx?.resume()
    quiet(false)
  }
  function quiet(pause) {
    running=!pause
    if(ctx) master.gain.setTargetAtTime(muted||pause ? 0 : .68,ctx.currentTime,.05)
    if(muted||pause) silence()
  }
  function one(type,freq,duration,level,delay=0,pan=.22,end=freq) {
    const isNoise=type==='noise'
    const tone=isNoise?ctx.createBufferSource():ctx.createOscillator()
    const t=ctx.currentTime+delay
    if(isNoise) tone.buffer=noise
    else {
      tone.type=type
      tone.frequency.setValueAtTime(freq,t)
      tone.frequency.exponentialRampToValueAtTime(end,t+duration)
    }
    const v=voice(tone,isNoise?freq:3400,0,pan,isNoise?'bandpass':'lowpass')
    v.level.setValueAtTime(0,t)
    v.level.linearRampToValueAtTime(level,t+.012)
    v.level.setTargetAtTime(.0001,t+duration*(isNoise?.18:.63),duration*.145)
    tone.start(t);tone.stop(t+duration*1.25)
  }
  function announce(i) {
    silence()
    const current=token
    let started=false
    async function locationCue() {
      if (started) return
      started=true
      for (const name of names[i]) {
        const buffer=await announcements.get(name)
        if (token!==current || !buffer) return
        const source=ctx.createBufferSource()
        spoken=source
        source.buffer=buffer
        voice(source,4700,.95,.13)
        source.start()
        await new Promise(resolve=>source.onended=resolve)
        if(spoken===source) spoken=null
      }
    }
    if(!speech) return locationCue()
    const voices=speech.getVoices()
    const name=stops[i].zh.replace('101','一零一').replace('／','，')
    const line=(i===0?'起點站，':i===5?'終點站，':'下一站，')+name
    const utterance=new SpeechSynthesisUtterance(line)
    const speaker=voices.find(v=>v.lang==='zh-TW' && /meijia/i.test(v.name)) || voices.find(v=>v.lang==='zh-TW')
    if(speaker) utterance.voice=speaker
    utterance.lang='zh-TW'
    utterance.rate=.96
    utterance.volume=.7
    utterance.onend=utterance.onerror=locationCue
    speech.speak(utterance)
    setTimeout(locationCue,6200)
  }
  function event(id,i) {
    if (!ctx || !running || muted) return
    switch(id) {
      case 'announce': announce(i); break
      case 'tap': one('sine',1940,.098,.135);break
      case 'exit': one('sine',1620,.08,.12,0,.51);one('sine',1920,.08,.10,.092,.51);break
      case 'bell': one('sine',1046,.35,.16);one('sine',784,.43,.15,.27);break
      case 'tick': one('noise',1350,.056,.34,0,-.26); break
      case 'horn': for(const f of [307,384])one('sawtooth',f,.415,.084,0,0,f*.988);break
      case 'open': case 'close':
        one('noise',2150,.62,.29,0,.7)
        one('triangle',107,.18,.085,0,.65,56)
        one('noise',415,.23,.51,.74,.61)
        one('sine',148,.12,.12,.8,.61,46)
        break
      case 'air': one('noise',3210,.53,.18,0,-.2);break
      case 'warn': one('sine',572,.16,.115);break
      case 'crash': {
        const force=.29+.71*(i?.strength??.35)
        const pan=(i?.side||0)*.73
        one('noise',380,.41,1.7*force,0,pan)
        one('triangle',119,.57,.62*force,0,pan,34)
        one('noise',2280,.13,.47*force,.025,pan)
        one('noise',1030,.32,.38*force,.104,pan)
        for(let n=0;n<4;n++) one('triangle',542-87*n,.108,.076*force/(n+1),.122+n*.091,pan)
        break
      }
      case 'complete': one('sine',1040,.25,.14);break
    }
  }
  function update(b,obstacles) {
    if(!ctx||!running||muted) return
    const t=ctx.currentTime
    const smooth=(param,n)=>param.setTargetAtTime(n,t,.088)
    const open=b.view||b.front||b.rear
    if(engine) {
      smooth(engine.level, (open?.51:.31)+b.power*.23)
      smooth(engine.cutoff,open?2600:770)
      smooth(engine.source.playbackRate,.62+.49*b.power+Math.min(.56,b.speed*.043)-Math.floor(b.speed/5)*.061)
    }
    if(street) {
      smooth(street.level,open?.51:.19)
      smooth(street.cutoff,open?4400:1390)
    }
    smooth(roll.level,.013*b.speed)
    smooth(roll.cutoff,420+b.speed*76)
    smooth(frame.level,.21+.19*b.power+.015*b.speed)
    let near=121,driver
    for(const o of obstacles) {
      if(!['delivery','scooter'].includes(o.type)) continue
      const d=(o.x-b.x)**2+(o.z-b.z)**2
      if(d<near){driver=o;near=d}
    }
    smooth(scooter.level,driver ? (.08-near*.0006)*(open?1:.5):0)
    if(driver) {
      smooth(scooter.source.frequency,114+driver.speed*9)
      smooth(scooter.pan,nearest(((driver.x-b.x)*Math.cos(b.yaw)-(driver.z-b.z)*Math.sin(b.yaw))*.22,-1,1))
    }
  }
  return { event, enable, quiet, update, mute(on){muted=on;quiet(!running)} }
}
