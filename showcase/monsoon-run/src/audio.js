// All buses except the two weather recordings are synthesized in Web Audio.
// Passing an OfflineAudioContext replays exactly the same mix from telemetry.
const clamp = n => Math.max(0,Math.min(1,n))
const tau = Math.PI*2
function motor(c, intake, rnd){
  // Four-stroke, five cylinders, 48 revolutions/s at the reference rate.
  // Vary each firing, its exhaust echo, and the turbulent intake component.
  const out=c.createBuffer(1,c.sampleRate*2,c.sampleRate)
  const a=out.getChannelData(0), sr=c.sampleRate
  const force=[1,.82,1.03,.74,.92], delay=[0,.0006,-.0004,.00025,-.00055]
  const hz=intake?315:98
  for(let j=0;j<240;j++){
    const p=j%5
    const start=Math.round((j/120+delay[p]+.00024*(rnd()-.5))*sr)+a.length
    const power=force[p]*(.65+.6*rnd()), drift=.98+.04*rnd()
    let turbulence=0
    for(let i=0;i<sr*.045;i++){
      let t=i/sr
      turbulence=turbulence*.56+.44*(rnd()-.5)
      const s=tau*t*drift
      let wave=Math.sin(s*hz+1.2*(1-Math.exp(-480*t)))*Math.exp(-135*t)
      wave+=(.56*Math.sin(s*(intake?525:238))+.38*Math.sin(s*(intake?965:401))+turbulence*(intake?3.5:1.7))*Math.exp(-280*t)
      wave+=Math.sin(s*(intake?1500:723))*Math.exp(-615*t)*.42
      const v=power*wave
      a[(start+i)%a.length]+=v
      a[(start+i+Math.round(.0034*sr))%a.length]-=v*.23
    }
  }
  for(let i=0;i<a.length;i++)a[i]=Math.tanh(a[i]*1.7)
  return out
}
// The bridge spans 22 trestle sections each reinforced by longitudinal
// runners. Most board seams thud softly while joist crossings hit both axles.
function timbers(c,rand){
  const sr=c.sampleRate, count=37, metres=.297*count
  const b=c.createBuffer(2,Math.round(metres/16*sr),sr)
  for(let ch=0;ch<2;ch++){
    const a=b.getChannelData(ch)
    for(let j=0;j<count;j++){
      const intensity=(.25+.74*rand())*(j%5===0?.94:.63)
      const frame=Math.floor(j/count*a.length+rand()*.0015*sr)
      const f=255+rand()*124
      for(let k=0;k<sr*.055;k++){
        const t=k/sr
        const body=Math.sin(f*t*tau)*Math.exp(-169*t)
        const snap=(rand()-.5)*Math.exp(-344*t)
        a[(frame+k)%a.length]+=(body*.68+snap)*intensity
      }
    }
  }
  return b
}
export function createAudio(offline=null){
  let c=null,bus,master,limiter,destination,noise,exhaust,intake,planks,box,amb,air,mud,tyre,skid,waterfall,storm,loaded,grind,rasp
  let t=0,muted=false,prevGear=null,prevThrottle=0,lastLift=-1,nextClunk=0,boards=0,gravel=0,prevDepth=[0,0,0,0]
  let seed=880567
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const at=()=>offline?t:c.currentTime
  const param=(p,v,d=.035)=>p.setTargetAtTime(v,at(),d)
  function amp(g,target=bus){
    const node=c.createGain()
    node.gain.value=g
    node.connect(target)
    return node
  }
  function pan(x,target=bus){
    if(!x)return target
    const p=c.createStereoPanner()
    p.pan.value=x
    p.connect(target)
    return p
  }
  function filter(type,hz,q,target){
    const f=c.createBiquadFilter()
    f.type=type
    f.frequency.value=hz
    f.Q.value=q
    f.connect(target)
    return f
  }
  function loop(buf,type,hz,q,x=0,rate=1){
    const g=amp(0,pan(x)), f=filter(type,hz,q,g)
    const src=c.createBufferSource()
    src.buffer=buf
    src.loop=true
    src.playbackRate.value=rate
    src.connect(f)
    src.start(at(),rand()*buf.duration)
    return (level,frequency,playRate,lag=.055)=>{
      param(g.gain,level,lag)
      param(f.frequency,frequency,lag)
      if(playRate)param(src.playbackRate,playRate,.026)
    }
  }
  function pulse(s,hz,end,level,dur,x=0,type='sine',attack=.003){
    const g=amp(0,pan(x))
    g.gain.setValueAtTime(.00001,s)
    g.gain.linearRampToValueAtTime(level,s+attack)
    g.gain.exponentialRampToValueAtTime(.00001,s+dur)
    if(type==='noise'){
      const f=filter('lowpass',hz,0,g)
      f.frequency.setValueAtTime(hz,s)
      f.frequency.exponentialRampToValueAtTime(end,s+dur)
      const src=c.createBufferSource()
      src.buffer=noise
      src.connect(f)
      src.start(s,rand()*(noise.duration-dur),dur)
    }else{
      const o=c.createOscillator()
      o.type=type
      o.frequency.setValueAtTime(hz,s)
      o.frequency.exponentialRampToValueAtTime(end,s+dur)
      o.connect(g)
      o.start(s);o.stop(s+dur)
    }
  }
  function start(){
    if(c){
      if(!offline&&c.state==='suspended')c.resume()
      return loaded
    }
    const C=globalThis.AudioContext||globalThis.webkitAudioContext
    if(!offline&&!C)return Promise.resolve()
    c=offline||new C()
    if(!offline)c.resume()
    limiter=c.createDynamicsCompressor()
    limiter.threshold.value=-14
    limiter.knee.value=8
    limiter.ratio.value=6
    limiter.attack.value=.002
    limiter.release.value=.15
    master=amp(muted?0:0.81,c.destination)
    limiter.connect(master)
    bus=amp(1.42,filter('highpass',31,0,limiter))
    if(!offline&&c.createMediaStreamDestination){
      destination=c.createMediaStreamDestination()
      master.connect(destination)
    }
    // Discrete, band-limited early reflections from the valley walls.
    for(const [lag,x,level] of [[.077,-.7,.13],[.126,.6,.1],[.225,-.4,.059]]){
      const tap=c.createDelay()
      tap.delayTime.value=lag
      bus.connect(tap)
      tap.connect(filter('lowpass',1800,0,amp(level,pan(x,limiter))))
    }
    noise=c.createBuffer(2,c.sampleRate*5,c.sampleRate)
    for(let ch=0;ch<2;ch++){
      const a=noise.getChannelData(ch)
      for(let i=0;i<a.length;i++)a[i]=rand()*2-1
    }
    exhaust=loop(motor(c,false,rand),'lowpass',730,0,-.12)
    intake=loop(motor(c,true,rand),'bandpass',1050,.64,.16)
    air=loop(noise,'lowpass',220,0,-.08,.92)
    mud=loop(noise,'bandpass',166,.64,.18,.8)
    tyre=loop(noise,'bandpass',1000,.62,0,.85)
    skid=loop(noise,'bandpass',880,5,-.2,1.05)
    waterfall=loop(noise,'lowpass',1800,0,.67,.72)
    planks=loop(timbers(c,rand),'lowpass',720,0)
    grind=loop(noise,'bandpass',270,1.1,0)
    rasp=loop(noise,'bandpass',1440,1.75,0)
    box=c.createOscillator()
    box.g=amp(0)
    box.connect(box.g)
    box.start(0)
    loaded=Promise.all(['rain','thunder'].map(async id=>{
      try{
        const key='./sfx/'+id+'.wav'
        const response=await fetch(globalThis.__monsoonAssets?.[key]||key)
        const buf=await c.decodeAudioData(await response.arrayBuffer())
        if(id==='rain')amb=loop(buf,'lowpass',7400,0)
        else storm=buf
      }catch(e){
        if(id==='rain')amb=loop(noise,'bandpass',2900,.65)
        console.warn('Weather sample unavailable',id,e)
      }
    }))
    return loaded
  }
  function thunder(distance=700){
    if(!c)return
    const s=at()+distance/343, k=.95/(1+distance*.00069)
    const x=rand()-.5
    if(storm){
      const src=c.createBufferSource()
      src.buffer=storm
      src.playbackRate.value=.77+.23*rand()
      src.connect(filter('lowpass',800+2700*k,0,amp(k*1.65,pan(x))))
      src.start(s)
    }
    pulse(s,1700*k,125,1.5*k,.53,x,'noise',.009)
    for(let j=0;j<9;j++){
      const g=k*Math.exp(-j*.24)
      pulse(s+j*.23+rand()*.12,120+110*rand(),58,3.9*g,1.8+rand(),x*(j%2?1:-1),'noise',.04+rand()*.19)
    }
  }
  function beep(final=false){
    if(!c)return
    const hz=final?1318.51:659.26
    pulse(at(),hz,hz,.21,final?1.4:.66)
    pulse(at(),hz*1.5,hz*1.5,.058,final?.95:.56)
  }
  function update(i){
    if(!c)return
    t=i.time
    const s=at()
    param(master.gain,muted?0:i.paused?.11:.81,.05)
    if(i.paused)return
    const speed=Math.abs(i.speed), v=clamp(speed/37), loud=clamp(speed*.18)
    const rpm=Math.max(800,i.rpm), r=rpm/8000, throttle=clamp(i.throttle)
    const road=i.wheels.reduce((sum,w)=>sum+Number(w.contact),0)/4
    const load=(.26+.74*throttle)*(.65+.35*r)
    const pitch=rpm/2880*(1+.006*Math.sin(41*t)+.004*Math.sin(57*t))
    const rush=clamp(i.rain)
    exhaust((.127+.217*load)*(i.hood?.76:1),690+1470*load,pitch)
    intake((.036+.144*load)*(i.hood?1.6:1),590+920*r,pitch)
    param(box.frequency,320+1180*r,.04)
    param(box.g.gain,.008*load*loud*(i.hood?1.6:1))
    if(amb)amb(.115+.26*rush,4450+4800*rush,.92+.1*i.wind)
    air(.21+.34*i.wind+.38*v,146+203*v+112*i.wind)
    waterfall(.38*(i.waterfall||0),1700)
    planks(i.bridge?.289*loud*road:0,1500+v*660,.32+speed/20,.024)
    const wet=i.wheels.reduce((m,w)=>w.contact?Math.max(m,clamp(w.depth*7)):m,0)
    mud(loud*road*(i.bridge?.14:.31+.25*v+.24*i.slip),95+125*v,.68+.44*v)
    tyre(loud*road*(.035+.061*v+.21*wet+.07*i.slip),960+1440*v+420*wet,.69+.35*v)
    skid(loud*road*i.slip*.39,650+320*v+90*Math.sin(37*t),1,.03)
    const rub=Math.max(i.scrape||0,i.slide||0)
    const texture=1+.14*Math.sin(73*t)+.09*Math.sin(167*t)
    grind(rub*.56*texture,184+220*v,.66+v,.028)
    rasp(rub*(i.bridge?.33:.17)*texture,720+1210*v,1+v,.027)
    if(prevGear!==null&&i.gear!==prevGear){
      pulse(s,172,43,.21,.26)
      pulse(s,1400,160,.62,.22,0,'noise')
      if(i.gear>prevGear){
        pulse(s+.04,4200,460,.25,.45,.22,'noise',.02)
        pulse(s+.045,110,34,.13,.28,-.32,'triangle')
      }
    }
    prevGear=i.gear
    if(throttle<.25&&prevThrottle>.64&&r>.42&&s-lastLift>.56){
      pulse(s,4100,380,.22*r,.82,.25,'noise',.027)
      for(let j=0;j<3;j++){
        const b=s+.05+j*.047+rand()*.028
        pulse(b,495+rand()*560,120,.72*r,.17,-.36,'noise')
        pulse(b,91+14*rand(),42,.133*r,.2,-.32,'triangle')
      }
      lastLift=s
    }
    prevThrottle=throttle
    if(Math.max(i.impact,i.land)>.025&&s>nextClunk){
      const hit=.24+Math.max(i.impact,i.land)
      const direction=(i.hitSide||0)*.58
      pulse(s,178,31,.36*hit,.45)
      if(i.impact>.075){
        pulse(s,2600,270,i.impact*1.15,.29,direction,'noise')
        pulse(s+.012,95,41,i.impact*.58,.56,direction,'triangle')
        pulse(s+.05,i.bridge?815:410,152,i.impact*.19,.33,direction)
      }
      pulse(s,1040+i.impact*1540,135,1.1*hit,.46,0,'noise')
      pulse(s+.039,311,80,.11*hit,.23,-.18,'triangle')
      nextClunk=s+.13
    }
    i.wheels.forEach((w,j)=>{
      const water=w.contact?w.depth:0
      if(water>.045&&prevDepth[j]<=.045&&speed>2){
        const x=j%2?.72:-.72, f=loud*(.46+.54*v)
        pulse(s,3600,410,.65*f,.69,x,'noise',.034)
        pulse(s,330,85,1.45*f,.72,x,'noise',.018)
      }
      prevDepth[j]=water
    })
    const dist=speed*i.dt*road
    if(i.bridge){
      boards+=dist
      if(boards>3.364){
        boards%=3.364
        const h=loud*(.55+.33*rand())
        pulse(s,162+rand()*41,72,h*.295,.225)
        pulse(s,2400,250,h*.45,.109,rand()-.5,'noise')
        pulse(s+.012,362,265,h*.084,.128,-.19,'triangle')
        pulse(s+2.78/Math.max(speed,5),158,92,h*.156,.157)
      }
    }else{
      boards=3.32
      gravel-=dist
      if(gravel<0){
        gravel=.88+rand()*2.3
        pulse(s,900+rand()*1500,210,.12*loud,.13,rand()*1.7-.85,'noise')
      }
    }
  }
  return {start,update,thunder,beep,setMuted(value){
    muted=value
    if(c)param(master.gain,value?0:.81)
  },getStream:()=>destination?.stream}
}
