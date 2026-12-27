// Render consecutive simulation ticks on each side of the old pedestrian
// cutovers. The lens travels with the walker, independent of the bus.
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {Vector3,Euler} from 'three'
import assert from 'node:assert/strict'

const url=new URL(process.env.BUS_URL||'http://127.0.0.1:4288/')
url.searchParams.set('qa','1')
url.searchParams.set('lang','zh')
const dir=process.env.BUS_SHOTS||'/private/tmp/bus-continuity'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
try {
  const p=await browser.newPage({viewport:{width:1280,height:720},locale:'zh-TW'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID'))errors.push(m.text().slice(0,300))})
  await p.addInitScript(()=>{
    // Step only the game's animation clock. The renderer and AI still run
    // through the same callbacks as the normal title sequence.
    const raf=requestAnimationFrame.bind(window)
    let game=null,running=null
    window.requestAnimationFrame=cb=>{
      // Only take over a self-scheduling loop after the game is ready.
      // A loader or the browser test runner can request a frame first.
      if(game)return cb===game?0:raf(cb)
      if(running===cb) {
        game=cb
        window.frameAt=t=>game(1000+t*1000)
        return 0
      }
      return raf(t=>{
        if(!window.busQA || game)return cb(t)
        running=cb
        try {cb(1000)} finally {running=null}
      })
    }
  })
  await p.goto(url.href,{waitUntil:'networkidle'})
  await p.waitForFunction(()=>!!window.frameAt,null,{polling:80})
  const take=async name=>{
    await p.screenshot({path:dir+'/'+name+'.jpg',quality:96,type:'jpeg'})
    assert.deepEqual(errors.slice(0,2),[])
  }
  const sample=()=>p.evaluate(()=>busQA.sample())
  await sample()
  const crossing=[]
  for(let i=0;i<=72;i++){
    const scooters=await p.evaluate(i=>{
      if(i)window.frameAt(i/20)
      return window.busQA.titleScooters?.()
    },i)
    if(!process.env.BUS_BASELINE) {
      // Follow the closest approaching scooter past the parked bus (x=106)
      // and out past the camera (x=92.45), including the old exclusion zone.
      const rider=i?scooters.find(v=>v.id===crossing[0].id)
        :scooters.filter(v=>v.x>106).sort((a,b)=>a.x-b.x)[0]
      assert.ok(rider,'Missing scooter at frame '+i)
      if(i) {
        assert.equal(rider.mesh,crossing[0].mesh)
        assert.ok(rider.x<crossing.at(-1).x && crossing.at(-1).x-rider.x<1,
          'unexpected scooter step '+i+': '+crossing.at(-1).x+' to '+rider.x)
      }
      crossing.push(rider)
    }
    if([0,12,15,18,21,24,28,32,36,40,48,60,72].includes(i))await take('title-'+i)
  }
  if(crossing.length){
    assert.ok(crossing.at(-1).x<92.45)
    console.log('Continuous scooter frames',crossing.length,crossing[0],crossing.at(-1))
  }
  await p.evaluate(()=>busQA.freeze())
  await p.keyboard.press('v')
  await p.keyboard.down('w')
  const poses=[],residents=new Map()
  let tick=0
  for(const at of [262,263,374,375,480,481,551,552,787,788]) {
    const row=await p.evaluate(n=>{
      let nearby
      busQA.run(n,(_b,all)=>{
        nearby=all
        window.tracked=all.find(v=>v.walkerId===-13)
        return {keys:{KeyW:true},commands:[]}
      })
      const v=window.tracked,b=busQA.snapshot()
      const street=nearby.filter(w=>w.profile && !w.fall && Math.hypot(w.x-b.x,w.z-b.z)<79)
        .map(w=>({id:w.walkerId,d:Math.hypot(w.x-b.x,w.z-b.z),model:busQA.walker(w.walkerId)}))
      return {b,x:v.x,y:v.y,z:v.z,variant:v.variant,model:busQA.walker?.(v.walkerId),street}
    },at-tick)
    tick=at
    if(!process.env.BUS_BASELINE)for(const {id,d,model} of row.street){
      assert.ok(model,'missing street pedestrian '+id)
      const stats=residents.get(id)??{model,min:d,max:d}
      assert.deepEqual(model,stats.model,'mesh change for street pedestrian '+id)
      stats.min=Math.min(stats.min,d)
      stats.max=Math.max(stats.max,d)
      residents.set(id,stats)
    }
    const {x,y,z,b,variant,model}=row
    const local=(dx,dy,dz)=>new Vector3(x+dx-b.x,y+dy-.008-.009*Math.sin(b.distance*1.74)*Math.min(1,b.speed*.14),z+dz-b.z)
      .applyEuler(new Euler(-b.pitch,-b.yaw,-b.roll,'ZXY')).toArray()
    const lens={eye:local(-1.24,1.28,-2.13),target:local(0,.95,0),field:45}
    await p.evaluate(l=>busQA.lens(l),lens)
    for(let i=0;i<5;i++)await sample()
    poses.push({at,x,y,z,variant,distance:Math.hypot(x-b.x,z-b.z),model})
    console.log(at,poses.at(-1).distance.toFixed(3),model)
    await take('walk-'+at)
  }
  await writeFile(dir+'/continuity.json',JSON.stringify(poses,null,2))
  if(!process.env.BUS_BASELINE) {
    // The staggered bone updates at 37 and 65 m must retain the same
    // skinned mesh, geometry, material and skeleton as the close view.
    for(const limit of [37,65]){
      const crossed=[...residents.values()].filter(r=>r.min<limit && r.max>limit)
      assert.ok(crossed.length>0)
      console.log('Continuous street pedestrians across',limit,'m',crossed.length)
    }
    assert.ok(poses[0].model)
    for(const pose of poses)assert.deepEqual(pose.model,poses[0].model)
  }
  console.log('PASS continuity')
  await p.close()
} finally {await browser.close()}
