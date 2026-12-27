// Tour the newly connected city. Only the initial staging location is set.
// Steer, brake and accelerate via normal key input, using telemetry to keep
// the long wheelbase centred in the bends. No camera or collision overrides.
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {onPavement,streetAt,links,perimeter} from '../src/road-grid.js'

const url=new URL(process.env.BUS_URL||'http://127.0.0.1:4288/')
const folder=process.env.BUS_SHOTS||'/private/tmp/free-tour'
url.searchParams.set('qa','1')
url.searchParams.set('lang','zh')
await mkdir(folder,{recursive:true})
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu']})
const trace=[],errors=[]
try {
  const p=await browser.newPage({viewport:{width:1600,height:900},locale:'zh-TW'})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,208))})
  await p.goto(url.href,{waitUntil:'networkidle'})
  await p.waitForFunction(()=>!!window.busQA)
  await p.evaluate(()=>busQA.freeze())
  await p.keyboard.press('v')
  const steps=n=>p.evaluate(n=>{
    busQA.run(n)
    return {...busQA.snapshot(),others:busQA.nearby()}
  },n)
  let b
  const held=new Set()
  const keys=async wanted=>{
    for(const k of held)if(!wanted.includes(k)) {await p.keyboard.up(k);held.delete(k)}
    for(const k of wanted)if(!held.has(k)) {await p.keyboard.down(k);held.add(k)}
  }
  const photo=async name=>{
    await p.evaluate(()=>{for(let i=0;i<8;i++)busQA.sample()})
    const street=streetAt(b)?.zh
    const place=await p.locator('#place').textContent()
    assert.equal(place,street)
    trace.push({name,street,x:b.x,z:b.z,yaw:b.yaw,time:b.time,speed:b.speed,crashes:b.crashes,distance:b.distance})
    console.log(name,street,b.x.toFixed(2),b.z.toFixed(2),b.yaw.toFixed(2),b.speed.toFixed(1),b.crashes)
    await p.screenshot({path:folder+'/'+name+'.jpg',type:'jpeg',quality:96})
  }
  const begin=async(x,z,yaw)=>{
    await keys('')
    b=await p.evaluate(start=>{
      busQA.run(1,b=>{
        Object.assign(b,start,{speed:6.5,steer:0,hand:false,reverse:false,roll:0,pitch:0,accel:0,brake:0,signal:0,power:1})
        return {commands:[],keys:{}}
      })
      return busQA.snapshot()
    },{x,z,yaw,view:1})
  }
  const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
  async function leg(name,x,z,yaw,turn=0,turnIn=7.1) {
    const goal=yaw-turn*Math.PI/2
    const start=b.distance
    let corner=false,shown=false
    for(let i=0;i<1200;i++){
      const across=(b.x-x)*Math.cos(yaw)-(b.z-z)*Math.sin(yaw)
      const gap=(b.x-x)*Math.sin(yaw)+(b.z-z)*Math.cos(yaw)
      const error=angle(b.yaw-(corner?goal:yaw))
      const remaining=angle(b.yaw-goal)*turn+b.speed*Math.log(Math.cos(b.steer))/(6*1.42)
      const cruise=name==='02-outer'||name==='01-avenue'?8.2:5.45
      let target=turn?Math.min(cruise,Math.sqrt(3.78**2+4.2*Math.max(0,gap-17))):cruise
      // Maintain a real following gap, including on the narrow approaches.
      for(const v of b.others||[]) {
        const d=-v.x*Math.sin(b.yaw)-v.z*Math.cos(b.yaw)
        const side=v.x*Math.cos(b.yaw)-v.z*Math.sin(b.yaw)
        const c=Math.cos(b.yaw-v.yaw),s=Math.sin(b.yaw-v.yaw)
        if(v.type==='pedestrian'){
          const at={x:b.x+v.x,z:b.z+v.z,yaw:v.yaw}
          if(!streetAt(at))continue
          // Look down the exit arm before starting a turn. A pedestrian
          // there can initially be outside the driver's forward corridor.
          const into=(at.x-x)*Math.cos(yaw)-(at.z-z)*Math.sin(yaw)
          const lateral=(x-at.x)*Math.sin(yaw)+(z-at.z)*Math.cos(yaw)
          if(turn && !corner && gap>turnIn && gap<25 &&
            into*turn>0 && into*turn<22 && Math.abs(lateral)<7.4 &&
            Math.abs(Math.cos(v.yaw-yaw))>.81) {
            target=Math.min(target,Math.sqrt(4.5*Math.max(0,gap-turnIn-9.5)))
          }
          if(d>3 && Math.abs(side)<1.92+(s*side<0?Math.abs(s)*v.speed*2.1:0))
            target=Math.min(target,Math.sqrt(4.55*Math.max(0,d-8.1)))
          continue
        }
        // Check the inside mirror before turning across a scooter stream.
        if(!corner && turn && gap<16 && d>-8 && d<7 && c>.91 && v.speed>2.4 &&
           side*turn>1.4 && side*turn<5.2)target=Math.min(target,.05)
        if(d<3 || d>(corner?11:30))continue
        const room=d-(corner?7.65:6.9)-(v.length*Math.abs(c)+v.width*Math.abs(s))*.5
        const half=(corner && c>.77 && side*turn>0?2.42:1.38)+(v.width*Math.abs(c)+v.length*Math.abs(s))*.5
        if(Math.abs(side)>half || c<-.55 ||
          (Math.abs(c)<.36 && side*s>0 && v.speed>.35 && Math.abs(side)>1.55))continue
        const lead=Math.max(0,c*v.speed)*(corner && c>.75 ? .65:1)
        target=Math.min(target,Math.max(0,lead+room*.88),Math.sqrt(lead**2+4.3*Math.max(0,room)))
      }
      let buttons=b.speed<target-.04?'w':b.speed>target+.34||target===0?'s':''
      if(!corner && gap<23 && !shown){await photo(name+'-in');shown=true}
      if(!corner && turn && gap<15 && b.signal!==turn && (b.speed<4||turn>0))
        await p.keyboard.press(turn>0?'e':'q')
      if(!corner && gap<=turnIn-(turn?Math.max(0,3.76-b.speed)*.34:0)){
        if(!turn)break
        corner=true
      }
      if(corner) {
        if(remaining>.015)buttons+=turn>0?'d':'a'
        else if(remaining<-.02 && Math.abs(b.steer)<.09)buttons+=turn>0?'a':'d'
        if(Math.abs(angle(b.yaw-goal))<.04 && Math.abs(b.steer)<.02)break
      } else {
        const fix=error*1.8-across*.068-b.steer*.45
        if(Math.abs(fix)>.02)buttons+=fix>0?'d':'a'
      }
      await keys(buttons)
      b=await steps(corner?3:gap<31?5:15)
      if(!onPavement(b)||b.note==='curb' || i===1199){
        await photo(name+'-failed')
        throw Error('Blocked at '+name+' '+JSON.stringify({gap,error,remaining,across,steer:b.steer}))
      }
    }
    assert.ok(b.free && b.distance>start+12 && b.speed>1)
    assert.ok(Math.abs(angle(b.yaw-goal))<.05,name+' steering')
    if(turn && b.signal)await p.keyboard.press(b.signal>0?'e':'q')
    await photo(name+'-out')
  }
  const [north,,,,inner,far,,,mid,long,spine]=links
  const east=-Math.PI/2,down=-Math.PI
  await begin(8.7,perimeter[1].z+30,0)
  await leg('01-avenue',8.7,north.z+5.25,0,1)
  await leg('02-outer',129,north.z+5.25,east)
  await begin(21,-31.5,east)
  await leg('03-shifu',inner.x-5.25,-31.5,east,1)
  await leg('04-lane36',inner.x-5.25,mid.z+1.48,down,-1)
  await leg('05-lane28',spine.x-2.02,mid.z+.96,east,1,8.26)
  await leg('06-lane58',spine.x-2.02,long.z+1.55,down,-1,8.15)
  await leg('07-local',far.x+5.25,long.z+1.55,east,-1)
  await leg('08-keelung',far.x+5.25,95+5.25,0,1)
  await leg('09-xinyi',600-5.25,95+5.25,east,1)
  await leg('10-rejoin',600-5.25,161,down)
  await keys('')
  assert.deepEqual(errors,[])
  assert.equal(b.crashes,0)
  assert.ok(b.distance>1100)
  await writeFile(folder+'/tour.json',JSON.stringify(trace,null,2))
  console.log('PASS tour',b.distance,b.crashes)
} finally {await browser.close()}
