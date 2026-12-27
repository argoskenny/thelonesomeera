// Real-time run. Leave requestAnimationFrame and the physics clock running.
// Record the WebGL canvas plus a copy of the game's own Web Audio output.
// No microphone or system-audio access. The edge run stages the bus once
// before capture and uses the same controls and cameras as free driving.
import {chromium} from 'playwright'
import {mkdir,writeFile,appendFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {perimeter,links} from '../src/road-grid.js'
const district=process.argv.includes('district')
const ring=process.argv.includes('ring')
const lane=process.argv.includes('lane')
const measure=(district||ring) && process.argv.includes('--perf')
const edge=process.argv.includes('edge')||lane||district||ring
const folder=process.env.BUS_SHOTS||'/private/tmp/bus-live'
const url=new URL(process.env.BUS_URL||'http://127.0.0.1:4288/')
url.searchParams.set('lang','zh')
url.searchParams.set('qa','1') // reproducible traffic and read-only telemetry
await mkdir(folder,{recursive:true})
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--disable-background-timer-throttling']})
try {
  const p=await browser.newPage({viewport:measure?{width:1920,height:1080}:{width:1600,height:900},locale:'zh-TW'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  if(!measure)await p.addInitScript(()=>{
    const connect=AudioNode.prototype.connect
    AudioNode.prototype.connect=function(to,...args){
      if(to===this.context.destination && !window.gameAudio){
        window.gameAudio=this.context.createMediaStreamDestination()
        connect.call(this,window.gameAudio)
      }
      return connect.call(this,to,...args)
    }
  })
  await p.goto(url.href,{waitUntil:'networkidle'})
  await p.waitForFunction(()=>!!window.busQA)
  const press=k=>p.keyboard.press(k)
  if(edge){
    await p.evaluate(()=>busQA.freeze())
    await press('v')
    await p.evaluate(start=>busQA.run(1,b=>{
      Object.assign(b,start)
      return {commands:[],keys:{}}
    }),district?{...links[10].at(120,2.02),yaw:links[10].yaw}:
       ring?{...links[0].at(254,8.68),yaw:links[0].yaw}:
       lane?{x:21,z:-31.5,yaw:-Math.PI/2}:{x:8.7,z:perimeter[1].z+30,yaw:0,speed:6.5,power:1,hand:false})
  }else await press('Enter')
  // The driver can see pedestrians at the crossing directly in front
  // of the bus. Change to the chase view once they have passed.
  let inCab=district
  if(inCab) {
    await press('c')
    await press('c')
    await p.evaluate(()=>busQA.sample())
  }
  const format=measure?null:await p.evaluate(()=>{
    const clock=document.querySelector('canvas').captureStream(30)
    clock.addTrack(window.gameAudio.stream.getAudioTracks()[0])
    const mimeType=['video/mp4;codecs=avc1.42002a,mp4a.40.2','video/mp4;codecs=avc1.4d002a,mp4a.40.2','video/webm;codecs=vp9,opus'].find(x=>MediaRecorder.isTypeSupported(x))
    const recorder=new MediaRecorder(clock,{mimeType,videoBitsPerSecond:10800000,audioBitsPerSecond:160000})
    const parts=[]
    recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
    window.finishLive=()=>new Promise((resolve,reject)=>{
      recorder.onerror=e=>reject(e.error)
      recorder.onstop=async()=>{
        window.live=new Blob(parts,{type:mimeType})
        resolve(window.live.size)
      }
      recorder.stop()
    })
    recorder.start(500)
    return mimeType
  })
  if(measure) {
    // Sample real frames without capture/encoding or Playwright round-trip latency.
    await p.evaluate(()=>{
      const frames=[]
      const id=t=>{
        frames.push(t)
        requestAnimationFrame(id)
      }
      requestAnimationFrame(id)
      window.stats=()=>{
        const times=frames.slice(frames.findIndex(t=>t-frames[0]>=1500))
        const seconds=(times.at(-1)-times[0])/1000
        const gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
        return {size:busQA.size(),seconds,frames:gaps.length,fps:+(gaps.length/seconds).toFixed(1),
          p95:+gaps[Math.floor(gaps.length*.95)].toFixed(1)}
      }
    })
  } else console.log('Recording',format)
  const until=t=>p.waitForFunction(t=>busQA.snapshot().time>=t,t,{timeout:35000})
  if(edge) {
    await p.evaluate(()=>busQA.freeze(false))
    const held=new Set()
    const drive=async wanted=>{
      for(const k of held)if(!wanted.includes(k)){await p.keyboard.up(k);held.delete(k)}
      for(const k of wanted)if(!held.has(k)){await p.keyboard.down(k);held.add(k)}
    }
    const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
    async function leg(x,z,yaw,turn) {
      let bend=false
      const goal=yaw-turn*Math.PI/2
      for(;;) {
        const b=await p.evaluate(async()=>{
          await new Promise(requestAnimationFrame)
          const {x,z,yaw,steer,speed,time,note}=busQA.snapshot()
          return {x,z,yaw,steer,speed,time,note}
        })
        assert.ok(b.time<55 && b.note!=='curb',JSON.stringify(b))
        const gap=(b.x-x)*Math.sin(yaw)+(b.z-z)*Math.cos(yaw)
        const across=(b.x-x)*Math.cos(yaw)-(b.z-z)*Math.sin(yaw)
        if(!bend && gap<7.1) {
          if(!turn)break
          bend=true
          await press(turn>0?'e':'q')
        }
        const target=turn?Math.min(10,Math.sqrt(3.78**2+4.2*Math.max(0,gap-17))):9
        let buttons=b.speed<target-.04?'w':b.speed>target+.3?'s':''
        if(bend) {
          const remaining=angle(b.yaw-goal)*turn+b.speed*Math.log(Math.cos(b.steer))/(6*1.42)
          if(Math.abs(angle(b.yaw-goal))<.03 && Math.abs(b.steer)<.02)break
          if(remaining>.008)buttons+=turn>0?'d':'a'
          else if(remaining<-.014 && Math.abs(b.steer)<.09)buttons+=turn>0?'a':'d'
        } else {
          const fix=angle(b.yaw-yaw)*1.8-across*.068-b.steer*.45
          if(Math.abs(fix)>.02)buttons+=fix>0?'d':'a'
        }
        await drive(buttons)
      }
      await drive('')
      console.log(await p.locator('#place').textContent())
    }
    const east=-Math.PI/2
    if(district||ring) {
      // Use the same controls and follow the actual traffic, including
      // stopped cars and motorcycles filtering into the lane.
      const duration=district?32:24
      for(;;) {
        const b=await p.evaluate(async()=>{
          await new Promise(requestAnimationFrame)
          const {yaw,speed,time}=busQA.snapshot()
          return {yaw,speed,time,vehicles:busQA.nearby()}
        })
        if(b.time>=duration)break
        if(inCab && b.time>=13.8) {
          await press('c')
          inCab=false
        }
        let target=district?5.35:9.1
        const cs=Math.cos(b.yaw),sn=Math.sin(b.yaw)
        for(const v of b.vehicles) {
          const d=-v.x*sn-v.z*cs
          if(d<4)continue
          const c=Math.cos(v.yaw-b.yaw),s=Math.abs(Math.sin(v.yaw-b.yaw))
          const side=v.x*cs-v.z*sn
          if(v.type==='pedestrian'){
            // Brake before the zebra if a walker is approaching our lane.
            const closing=side*Math.sin(v.yaw-b.yaw)>0
            if(Math.abs(side)<1.9+(closing?s*v.speed*2.2:0))target=Math.min(target,Math.sqrt(4.2*Math.max(0,d-8.6)))
            continue
          }
          if(Math.abs(side)>1.33+(v.width*Math.abs(c)+v.length*s)*.5)continue
          const room=d-8-(v.length*Math.abs(c)+v.width*s)*.5
          const lead=Math.max(0,c*v.speed)
          target=Math.min(target,Math.max(0,lead+room*.8),Math.sqrt(lead**2+4.2*Math.max(0,room)))
        }
        await drive(b.speed<target-.06?'w':b.speed>target+.18?'s':'')
      }
      await drive('')
    }else if(lane){
      const x=links[4].x-5.25,z=links[8].z+1.48
      await leg(x,-31.5,east,1)
      await leg(x,z,-Math.PI,-1)
      await leg(220,z,east,0)
    }else{
      const z=links[0].z+5.25
      await leg(8.7,z,0,1)
      await leg(115,z,east,0)
    }
  } else {
    await until(.65)
    await press('Enter')
    await p.mouse.move(700,420)
    await p.mouse.down()
    await p.mouse.move(958,397,{steps:27})
    await until(5.65)
    await p.mouse.up()
    await until(6.5)
    await press('c')
    await until(7.5)
    await press('c')
    await p.mouse.move(680,470)
    await p.mouse.down()
    await p.mouse.move(474,447,{steps:18})
    await p.mouse.up()
    await p.waitForFunction(()=>{const s=busQA.snapshot();return s.total===5 && s.stop===1 && !s.front},{},{timeout:16000})
    await press('c')
    await p.keyboard.down('ArrowUp')
    await until(11.9)
    await press('r')
    await until(16.45)
    await press('r')
    await until(17.5)
    await press('c')
    await until(20.85)
    await press('c')
    await until(25)
    await p.keyboard.up('ArrowUp')
    await p.keyboard.down('ArrowDown')
    await until(27.8)
    await p.keyboard.up('ArrowDown')
  }
  const {visits,time,speed,distance,tickets,view,total}=await p.evaluate(()=>busQA.snapshot())
  console.log({visits,time,speed,distance,tickets,view,total})
  if(measure){
    const stats=await p.evaluate(()=>window.stats())
    console.log('Measured',stats)
    assert.ok(stats.seconds>20 && stats.fps>0)
  }else{
    const size=await p.evaluate(()=>window.finishLive())
    const file=folder+(district?'/district.':ring?'/ring.':lane?'/lanes.':edge?'/outer.':'/live.')+(format.startsWith('video/mp4')?'mp4':'webm')
    await writeFile(file,'')
    for(let i=0;i<size;i+=524288) {
      const data=await p.evaluate(async i=>{
        const buf=new Uint8Array(await window.live.slice(i,i+524288).arrayBuffer())
        let chunk=''
        for(let j=0;j<buf.length;j+=16384)chunk+=String.fromCharCode(...buf.subarray(j,j+16384))
        return btoa(chunk)
      },i)
      await appendFile(file,Buffer.from(data,'base64'))
    }
    console.log(file,size)
    assert.ok(size>300000)
  }
  if(ring||district)assert.ok(view===1 && distance>(ring?120:70) && tickets.length===0)
  else if(edge)assert.ok(view===1 && distance>(lane?200:159) && speed>1)
  else assert.ok(total===5 && distance>65)
  assert.deepEqual(errors,[])
  await p.close()
  console.log('PASS live')
} finally {await browser.close()}
