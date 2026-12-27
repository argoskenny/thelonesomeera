// Same approach, pass and recession in both builds. The free-drive bus
// controls the simulation and LOD distance, the lens follows each subject.
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {Vector3,Euler} from 'three'
import assert from 'node:assert/strict'

const url=new URL(process.env.BUS_URL||'http://127.0.0.1:4288/')
url.searchParams.set('qa','1')
url.searchParams.set('lang','zh')
const dir=process.env.BUS_SHOTS||'/private/tmp/bus-traffic'
const baseline=!!process.env.BUS_BASELINE
const film=!!process.env.BUS_FILM
const shots=[
  [100,172,57],[147,263,42],[100,319,19],[147,365,15],
  [147,415,15],[100,418,19],[147,505,42],[100,534,57],
  [100,848,181],[147,852,181]
]
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
try {
  const p=await browser.newPage({viewport:{width:1280,height:720},locale:'zh-TW'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID'))errors.push(m.text().slice(0,300))})
  await p.goto(url.href,{waitUntil:'networkidle'})
  await p.waitForFunction(()=>!!window.busQA)
  await p.evaluate(()=>{busQA.freeze();window.tracked={}})
  await p.keyboard.press('v')
  await p.keyboard.down('w')
  const poses=[],models=new Map()
  let tick=0
  // The final camera frames both vehicles when they pass the old draw limit.
  const scenes=film?shots.filter(([,tick])=>tick<=365 || tick===848):shots
  for(const [id,crossing,range] of scenes) {
    const pair=[]
    for(let at=crossing-(film?21:1);at<crossing+(film?21:1);at++) {
      const row=await p.evaluate(([n,id])=>{
        busQA.run(n,(_b,all)=>{
          for(const v of all)if(v.id===100||v.id===147)window.tracked[v.id]=v
          return {keys:{KeyW:true},commands:[]}
        })
        const v=window.tracked[id],b=busQA.snapshot()
        return {b,x:v.x,z:v.z,variant:v.variant,type:v.type}
      },[at-tick,id])
      tick=at
      const {x,z,b,variant,type}=row
      const local=(dx,y,dz)=>new Vector3(x+dx-b.x,y-.008-.009*Math.sin(b.distance*1.74)*Math.min(1,b.speed*.14),z+dz-b.z)
        .applyEuler(new Euler(-b.pitch,-b.yaw,-b.roll,'ZXY')).toArray()
      const side=range===181?-1:1
      const lens=id===100?{eye:local(side*3.2,1.32,4.05),target:local(0,.75,0),field:33}
        :{eye:local(side*1.74,1.16,2.57),target:local(0,.89,0),field:43}
      const camera=await p.evaluate(l=>busQA.lens(l),lens)
      const model=await p.evaluate(id=>{
        for(let i=0;i<4;i++)busQA.sample()
        return busQA.vehicle?.(id)
      },id)
      const distance=Math.hypot(x-b.x,z-b.z)
      poses.push({id,at,x,z,variant,type,distance,model,camera})
      if(at===crossing-1||at===crossing)pair.push(distance)
      console.log(type,id,at,distance.toFixed(3),model?.name,model?.coverage)
      const file=film?String(poses.length-1).padStart(4,'0'):type+'-'+at
      await p.screenshot({path:dir+'/'+file+'.jpg',quality:96,type:'jpeg'})
      assert.deepEqual(errors.slice(0,2),[])
      if(!baseline){
        assert.ok(model?.body && model?.geometry && model?.occupant?.rig)
        const {coverage,...identity}=model
        assert.ok(coverage>0 && (range===181 || coverage===1))
        if(!models.has(id))models.set(id,identity)
        assert.deepEqual(identity,models.get(id))
      }
    }
    assert.ok((pair[0]-range)*(pair[1]-range)<0)
  }
  await writeFile(dir+'/traffic.json',JSON.stringify(poses,null,2))
  console.log('PASS traffic continuity')
} finally {await browser.close()}
