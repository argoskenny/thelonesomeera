import { Vector3 } from 'three'
import { rng, river, level, noise, path, bank, width, water, ramp, height } from './world.js'

// Mono 22.05 kHz little-endian PCM. Frame boundaries avoid MP3 seek drift.
// Field recording credits and modifications are listed in AUDIO-LICENSES.md.
const frames = [
  0,28885,151703,358091,439676,578591,668996,799091,813347,827269,
  841149,852012,864032,884318,889610,893006,900503,911308,924538,
  937923,951925,958761,964935
]
const {sin,cos,PI,abs,min,max,exp,floor} = Math
const TAU = 2*PI, rate = 22050
const windLevels=[.079,.042,.019,.013], streamLevels=[.136,.153,.121,.17]
const reaches=[0,-4,6,2], sourceRate=[.83,.92,.79,1.11]
const noiseLevels=[.065,.037,.031,.02]

export function soundscape(ctx) {
  const {camera,dusk} = ctx
  const rand=rng(91791), forward=new Vector3(), up=new Vector3()
  const clips=[], flows=[], gusts=[]
  const eddies=ctx.colliders.filter(c=>c.top>level(c.z) && abs(c.x-river(c.z))<bank(c.z))
  let ac, master, hiss, enabled=false, lastFoot=-1, side=1, nextBird=1,
      nextInsect=1.8, nextBreak=16, lastPacket=-1, nextEddy=0, suspendTimer

  function mono(len) {return ac.createBuffer(1,len,rate)}
  function synth(duration, fn) {
    const b=mono(Math.ceil(duration*rate)), v=b.getChannelData(0)
    for(let n=0;n<v.length;n++) v[n]=fn(n/rate,n)
    return b
  }
  function position(node,x,y,z,dt=0) {
    if(dt>0) {
      const time=ac.currentTime
      node.positionX.setTargetAtTime(x,time,dt)
      node.positionY.setTargetAtTime(y,time,dt)
      node.positionZ.setTargetAtTime(z,time,dt)
    } else {
      node.positionX.value=x
      node.positionY.value=y
      node.positionZ.value=z
    }
  }
  // Distinct noise layers, short contact transients and occasional field samples.
  // Virtual sources use metres just like the walkable mesh.
  function voice(buffer,x,y,z,vol,pitch=1,ref=2,delay=0,cut=0,loop=false,hrtf=false) {
    if(!buffer) return
    const node=ac.createBufferSource(), p=ac.createPanner(), amp=ac.createGain()
    node.buffer=buffer; node.loop=loop; node.playbackRate.value=pitch
    p.panningModel=hrtf?'HRTF':'equalpower'
    p.distanceModel='inverse'; p.refDistance=ref; p.rolloffFactor=1.22
    position(p,x,y,z)
    amp.gain.value=vol
    if(!loop && buffer.duration>2) {
      const begin=ac.currentTime+delay, end=begin+buffer.duration/pitch
      amp.gain.setValueAtTime(0,begin)
      amp.gain.linearRampToValueAtTime(vol,begin+.29)
      amp.gain.setValueAtTime(vol,end-.63)
      amp.gain.linearRampToValueAtTime(0,end)
    }
    if(cut) {
      const filter=ac.createBiquadFilter()
      filter.frequency.value=cut; filter.Q.value=-3
      node.connect(filter).connect(amp)
    } else node.connect(amp)
    amp.connect(p).connect(master)
    node.start(ac.currentTime+delay,loop?rand()*buffer.duration:0)
    return {p,gain:amp.gain,node}
  }
  function setup() {
    const Audio=window.AudioContext || window.webkitAudioContext
    if(!Audio) return
    ac=new Audio()
    const getPCM = fetch((globalThis.mistwoodAsset ?? (s=>s))('./assets/understory.wav'))
      .then(r=>{ if(r.ok) return r.arrayBuffer() }).catch(()=>null)
    master=ac.createGain()
    master.gain.value=0
    const filter=ac.createBiquadFilter()
    filter.type='highpass'; filter.frequency.value=49
    master.connect(filter).connect(ac.destination)
    hiss=synth(5,()=>rand()*2-1)
    const {x,y,z}=camera.position
    for(let i=0;i<4;i++) {
      gusts.push(voice(hiss,x,y,z,0,.75+rand()*.23,10,0,
        [320,630,2850,4200][i],true))
    }
    // Slightly different movement and pitch per reach disguise short recurrences.
    getPCM.then(raw=>{
      if(raw?.byteLength===44+2*frames.at(-1)) {
        const pcm=new Int16Array(raw,44)
        for(let j=0; j<frames.length-1; j++) {
          const buf=mono(frames[j+1]-frames[j]), data=buf.getChannelData(0)
          for(let s=0;s<data.length;s++) data[s]=pcm[frames[j]+s]/32768
          if(j===6) {
            // Fold the final 420 ms of the low eddy layer over the head.
            const overlap=9261
            for(let k=0;k<overlap;k++) {
              const a=k*PI/(2*overlap)
              data[k]=sin(a)*data[k]+cos(a)*data[data.length-overlap+k]
            }
            const loop=mono(data.length-overlap)
            loop.getChannelData(0).set(data.subarray(0,data.length-overlap))
            clips.push(loop)
          } else clips.push(buf)
        }
      }
      for(let i=0;i<4;i++) {
        const sz=z+reaches[i]
        const v=voice(clips[[0,1,2,6][i]] || hiss,river(sz),level(sz)+.12,sz,
          0,sourceRate[i],3.3,0,clips.length?8400:720,true)
        flows.push(v)
      }
    })
  }

  function setAudio(on) {
    clearTimeout(suspendTimer)
    if(on && !ac) setup()
    if(!ac) return
    enabled=!!on
    if(enabled) ac.resume().catch(()=>{})
    master.gain.setTargetAtTime(enabled?.83:0,ac.currentTime,enabled?.2:.028)
    if(!enabled) suspendTimer=setTimeout(()=>ac.suspend().catch(()=>{}),180)
  }

  function droplet(x,y,z,wet,scale=1,delay=0) {
    if(!enabled) return
    const f=(wet?590:370)+rand()*(wet?900:680)
    const tick=synth(.112,t=>{
      const pop=sin(TAU*f*t*(1+t*(wet?2.5:.6)))
      return (.45*(2*rand()-1)*exp(-t*450)+pop*exp(-t*(wet?71:172))
        +.12*(rand()-.5)*exp(-t*61))*min(1,t*5200)
    })
    voice(tick,x,y,z,(.032+rand()*.053)*scale,f>900?.97:1.03,1.6,delay,wet?4900:2350)
  }

  function step(x,z,speed,onRock) {
    if(!enabled) return
    const wet=!onRock && water(x,z)>-500, edge=abs(x-river(z))-bank(z)
    const off=abs(x-path(z))/width(z), cover=noise(.8*x,.8*z)
    const leaves=!onRock && off>1 && cover>.48, gravel=onRock || !wet && (edge<.65||cover<.19)
    const mud=!wet && !gravel && off<.95
    const g=min(1.27,.42+.33*speed), y=height(x,z)+.11
    side=-side
    const px=x-.14*side*forward.z, pz=z+.14*side*forward.x
    // Weight transfer onto heel, then sole. Add a shorter grit layer on banks.
    const body=synth(.22,t=>(
      .64*sin(TAU*t*(108-101*t))+.52*(rand()*2-1)
    )*exp(-t*31)*min(1,t*410))
    voice(body,px,y,pz,.21*g,.79+.28*rand(),1.55,0,gravel?760:340)
    let i=floor(rand()*9)
    if(i===lastFoot)i=(i+3)%9
    lastFoot=i
    if(!wet) {
      voice(clips[13+i],px,y,pz,.31*g,.81+.32*rand(),1.55,0,
        mud?1370:gravel?6000:8100)
      if(off>1.12 && rand()<(leaves?.89:.46)) {
        voice(clips[7+floor(rand()*6)],px,y+.39,pz,(leaves?.18:.106)*g,
          .77+.4*rand(),1.5,.066,leaves?8050:4050)
      }
    }
    if(wet || mud || gravel) {
      const length=wet?.41:.23
      const scatter=synth(length,t=>{
        const grain=sin(t*172+sin(77*t+.4)*4)*.5+.5
        return (rand()*2-1)*min(1,t*120)*exp(-t*(wet?11:19))*(.19+grain**5)
      })
      voice(scatter,px,y,pz,(wet?.18:gravel?.145:.105)*g,
        .9+.2*rand(),1.55,.032,wet?6100:gravel?4200:1060)
      if(!gravel) for(let j=0;j<(wet?6:2);j++) {
        droplet(px+.27*rand(),y,pz+.23*rand(),wet,(wet?.81:.39)*g,.03+rand()*.17)
      }
    }
  }

  function update(t) {
    if(!enabled || ac.state!=='running' || t-lastPacket<.032) return
    lastPacket=t
    const l=ac.listener,{x,y,z}=camera.position, d=dusk.value
    forward.set(0,0,-1).applyQuaternion(camera.quaternion)
    up.set(0,1,0).applyQuaternion(camera.quaternion)
    position(l,x,y,z,.02)
    l.forwardX.value=forward.x; l.forwardY.value=forward.y; l.forwardZ.value=forward.z
    l.upX.value=up.x; l.upY.value=up.y; l.upZ.value=up.z
    const depth=ramp(2,21,abs(x-river(z)))
    for(let i=0;i<4;i++) {
      const theta=i*2.83+sin(.098*t)*.41
      const g=gusts[i]
      position(g.p,x+sin(theta)*7,y+4,z+cos(theta)*7,.084)
      const breeze=.68+.2*sin(t*.55+i)+.12*sin(t*.91-.93*i)
      g.gain.setTargetAtTime(windLevels[i]*breeze*(1+depth*.31),ac.currentTime,.17)
      if(!flows[i]) continue
      const zz=z+reaches[i], source=flows[i]
      position(source.p,river(zz)+.3*sin(zz+i),level(zz)+.08,zz,.146)
      const G=clips.length?streamLevels:noiseLevels
      source.node.playbackRate.setTargetAtTime(sourceRate[i]*(1+.045*sin(.311*t+i*2.1)),ac.currentTime,.36)
      source.gain.setTargetAtTime(G[i]*(.79+.12*sin(.26*t+i)+.14*noise(64,zz*.38)),ac.currentTime,.38)
    }
    // Small splashes originate at actual rocks protruding through the channel.
    if(t>nextEddy && depth<.58 && eddies.length) {
      const start=floor(rand()*eddies.length)
      for(let i=0;i<eddies.length;i++) {
        const rock=eddies[(start+i)%eddies.length]
        if(abs(rock.z-z)>8)continue
        const px=rock.x+rock.r*.7,pz=rock.z+rock.r*.86
        for(let j=0;j<4;j++)droplet(px,level(pz),pz,true,.47,rand()*.14)
        break
      }
      nextEddy=t+.58+rand()*2.7
    }
    if(t>nextBird) {
      const theta=rand()*TAU, r=10+rand()*17, bx=x+cos(theta)*r,bz=z+sin(theta)*r
      const sound=depth<.45 && rand()<.5 ? 5 : 3+floor(rand()*2)
      voice(clips[sound],bx,height(bx,bz)+6+rand()*5,bz,.37-.158*d,
        .78+rand()*.41,7,0,5300+rand()*2450,false,true)
      nextBird=t+6.7+rand()*(12+11*d)
    }
    if(t>nextInsect) {
      const theta=rand()*TAU
      const f=4030+rand()*940, pulses=2+floor(rand()*3)
      const trill=synth(pulses*.175,t=>{
        const p=t%.175
        if(p>.119) return 0
        const main=sin(TAU*(f*t+sin(17*t)*.51))
        return sin(p*PI/.119)**2*(.57+.4*sin(p*309))*main
      })
      voice(trill,x+sin(theta)*6,y-1,z+cos(theta)*6,
        .005+.014*d+.003*depth,.84+rand()*.23,2.2)
      nextInsect=t+.9+rand()*(4-2.6*d)
    }
    if(t>nextBreak) {
      const theta=rand()*TAU, bx=x+cos(theta)*10, bz=z+sin(theta)*10
      voice(clips[12],bx,height(bx,bz)+3,bz,.47,.39+rand()*.28,3,0,4900,false,true)
      nextBreak=t+16+rand()*25
    }
  }
  return {step,update,setAudio,droplet}
}
