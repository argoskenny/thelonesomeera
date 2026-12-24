import { clamp } from './chase.js'

// Public-domain score, upper staff of WoO 59, Nohl first edition (1867),
// p.28, upbeat through the first A minor cadence. Units are sixteenths.
// The truck uses a single speaker with limited bass and treble response.
function truckBell(ctx) {
  const line = [
    [76,1],[75,1],
    [76,1],[75,1],[76,1],[71,1],[74,1],[72,1],
    [69,2],[0,1],[60,1],[64,1],[69,1],
    [71,2],[0,1],[64,1],[68,1],[71,1],
    [72,2],[0,1],[64,1],[76,1],[75,1],
    [76,1],[75,1],[76,1],[71,1],[74,1],[72,1],
    [69,2],[0,1],[60,1],[64,1],[69,1],
    [71,2],[0,1],[64,1],[72,1],[71,1],
    [69,2],[0,2]
  ]
  const unit=.164, hz=24000
  const buffer=ctx.createBuffer(1,Math.ceil(hz*unit*line.reduce((n,row)=>n+row[1],0)),hz)
  const data=buffer.getChannelData(0)
  let offset=0
  for(const [key,length] of line) {
    for(let i=0;key&&i<hz*unit*length;i++) {
      const t=i/hz, phase=2*Math.PI*440*2**((key-69)/12)*t
      const envelope=Math.min(1,t*177)*Math.exp(-t*8.6)*clamp((unit*length-t)*75)
      data[offset+i]=(.66*Math.sin(phase)+.19*Math.sin(phase*2)+.1*Math.sin(phase*3))*envelope
    }
    offset+=Math.round(length*unit*hz)
  }
  return buffer
}

export function audioBus() {
  let ctx,main,music,filter,ready,muted=false,step=0
  const clips={}
  function play(name,volume=1,offset=0,length,loop=false,rate=1,dest=main) {
    if(!ctx||!clips[name])return
    const src=ctx.createBufferSource(), amp=ctx.createGain()
    src.buffer=clips[name]
    src.loop=loop
    src.playbackRate.value=rate
    amp.gain.value=volume
    src.connect(amp).connect(dest)
    src.start(0,offset,length)
  }
  function start() {
    if(!window.AudioContext)return
    if(ctx){ctx.resume();return}
    ctx=new AudioContext()
    main=ctx.createGain()
    main.gain.value=muted?0:.76
    main.connect(ctx.destination)
    music=ctx.createGain()
    filter=ctx.createBiquadFilter()
    filter.type='lowpass'
    music.connect(filter).connect(main)
    clips.chime=truckBell(ctx)
    play('chime',.39,0,undefined,true,1,music)
    ready=Promise.all(['street','crowd','steps','moped','spill'].map(async name=>{
      const data=await fetch('sound/'+name+'.wav').then(r=>r.arrayBuffer())
      clips[name]=await ctx.decodeAudioData(data)
    }))
    ready.then(()=>play('street',.42,0,undefined,true)).catch(e=>console.warn('Audio',e))
  }
  return {
    start,
    suspend(){ctx?.suspend()},
    toggle(){
      muted=!muted
      if(ctx)main.gain.setTargetAtTime(muted?0:.76,ctx.currentTime,.025)
      return muted
    },
    update(g){
      if(!ctx)return
      const proximity=clamp(1-(g.truck-g.s)/48)
      music.gain.setTargetAtTime(.038+.8*proximity**1.7,ctx.currentTime,.13)
      filter.frequency.setTargetAtTime(815+2700*proximity,ctx.currentTime,.2)
      const foot=Math.floor((g.phase+.24)/Math.PI)
      if(foot!==step&&!g.height&&g.speed>1.8&&!g.slide)play('steps',.48,[.015,.52,1.05,1.58,2.12,2.62][foot%6],.225,false,g.boost?1.07:1)
      step=foot
      if(g.events.includes('engine'))play('moped',.44)
      if(g.events.includes('stumble')||g.events.includes('miss'))play('crowd',.69,.35,1.69)
      if(g.events.includes('split'))play('spill',.77)
      if(g.events.includes('basket'))play('spill',.52,.025,1.02,false,.85)
      if(g.events.includes('lost'))play('crowd',.62,.43,1.7,false,.86)
      if(g.events.includes('won'))play('crowd',.83,.4,1.69)
    }
  }
}
