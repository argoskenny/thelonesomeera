// Capture actual 60Hz motion, including the shutter and TAA. A sample()
// without a simulation tick would hide smearing during the approach.
import {chromium} from 'playwright'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {pilot} from './pilot.js'

const base=new URL(process.env.BUS_URL||'http://127.0.0.1:4288/')
base.searchParams.set('lang','zh')
base.searchParams.set('qa','1')
const out=process.env.BUS_SHOTS||'/private/tmp/bus-focus'
const reference=process.env.BUS_REFERENCE
const movie=process.argv[2]==='film'
const driver=pilot.toString().replace('pilot(b,obstacles)','pilot(b,obstacles,navigation,project,stops)')
const errors=[],poses={},motion={}
await mkdir(out,{recursive:true})
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--disable-background-timer-throttling']})
// Inspect the centre region of the velocity attachment after the main pass.
// Only used in this test. Keep the draw framebuffer and read buffer intact.
function probe() {
  const proto=WebGL2RenderingContext.prototype, draw=proto.drawBuffers
  let mrt
  proto.drawBuffers=function(attachments) {
    if(attachments.length===3) mrt=this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)
    return draw.call(this,attachments)
  }
  window.measureMotion=()=>{
    if(!mrt)return null
    const gl=document.querySelector('#game').getContext('webgl2')
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
    const dw=Math.round(h*.16),dh=Math.round(h*.20)
    const prev=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,mrt)
    const read=gl.getParameter(gl.READ_BUFFER)
    gl.readBuffer(gl.COLOR_ATTACHMENT1)
    const buf=new Float32Array(dw*dh*4)
    gl.readPixels((w-dw)>>1,(h-dh)>>1,dw,dh,gl.RGBA,gl.FLOAT,buf)
    gl.readBuffer(read)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,prev)
    const speeds=[]
    for(let i=0;i<buf.length;i+=4)speeds.push(Math.hypot(buf[i]*w,buf[i+1]*h))
    speeds.sort((a,b)=>a-b)
    return [.5,.95,.99].map(n=>Math.round(speeds[Math.floor(n*speeds.length)]*10)/10)
  }
}
try {
  const portrait=[[-.73,2.03,-5.34],[.42,1.92,-4.8],31]
  const door=[[-.67,1.94,-5.17],[.79,1.66,-4.82],59]
  const shots=[
    [111,'step',door],[126,'reach',portrait],[140,'tap',portrait],[157,'withdraw',portrait],
    [226,'approach',portrait],[239,'man',portrait],[337,'senior',portrait],
    [610,'seated',[[.12,1.61,-1.32],[-.87,1.58,-.06],39]],
    [2980,'next-step',door],[2990,'next',portrait],[3088,'queue',portrait],
    [3170,'exchange',portrait],[3186,'read',portrait]
  ]
  const clips=[
    [103,portrait],[2966,[[-.73,2.03,-5.34],[.53,1.915,-4.8],36]],
    [3064,[[-.73,2.03,-5.34],[.55,1.78,-4.8],34]]
  ]
  for(const mobile of movie?[false]:[false,true]) {
    const viewport=movie?{width:1280,height:720}:mobile?{width:844,height:390}:{width:1920,height:1080}
    const p=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1,locale:'zh-TW',reducedMotion:'no-preference'})
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|WebGL: INVALID|GL_OUT_OF_MEMORY/.test(m.text()))errors.push(m.text().slice(0,800))})
    p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
    if(!movie)await p.addInitScript(probe)
    await p.goto(base.href,{waitUntil:'networkidle'})
    await p.waitForFunction(()=>!!window.busQA)
    await p.evaluate(()=>busQA.freeze())
    await p.keyboard.press('Enter')
    let now=0
    const advance=n=>p.evaluate('busQA.run('+n+','+driver+')')
    let frame=0
    for(const [start,[eye,target,field]] of movie?clips:[]){
      await advance(start-now-9)
      const camera=await p.evaluate(l=>busQA.lens(l),{eye,target,field})
      for(let i=0;i<8;i++)await advance(1)
      for(let i=0;i<60;i++){
        await advance(1)
        const name=String(frame++).padStart(4,'0')
        const {x,z,time,stop,crashes}=await p.evaluate(()=>busQA.snapshot())
        poses[name]={camera,x,z,time,stop,crashes,at:start+i}
        assert.equal(crashes,0)
        await p.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:96})
      }
      now=start+59
      console.log('captured',frame)
      assert.deepEqual(errors.slice(0,2),[])
    }
    for(const [at,shot,[eye,target,field]] of movie?[]:shots) {
      if(mobile && !['reach','tap','man','next'].includes(shot))continue
      const name=(mobile?'phone-':'')+shot
      const run=Math.min(9,at-now-1)
      await advance(at-now-run)
      const camera=await p.evaluate(l=>busQA.lens(l),{eye,target,field})
      for(let i=0;i<run;i++)await advance(1)
      now=at
      const {x,z,time,stop,crashes}=await p.evaluate(()=>busQA.snapshot())
      poses[name]={camera,x,z,time,stop,crashes,at}
      motion[name]={size:await p.evaluate(()=>busQA.size()),px:await p.evaluate(()=>window.measureMotion())}
      await p.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:98})
      console.log(name,JSON.stringify(motion[name]))
      assert.equal(crashes,0)
      if(reference && ['next-step','next','queue'].includes(shot)){
        const {px}=motion[name]
        assert.ok(px && px[0]>.25 && px[1]<32,name+' invalid passenger motion '+px)
      }
      assert.deepEqual(errors.slice(0,2),[])
      if(shot==='reach'||shot==='next'){
        for(let i=0;i<8;i++)await p.evaluate(()=>busQA.sample())
        await p.screenshot({path:out+'/'+name+'-still.jpg',type:'jpeg',quality:98})
      }
    }
    await p.close()
    if(process.env.BUS_QUICK)break
  }
  await writeFile(out+'/motion.json',JSON.stringify(motion,null,2))
  await writeFile(out+'/poses.json',JSON.stringify(poses,null,2))
  if(reference) {
    const old=JSON.parse(await readFile(reference+'/poses.json','utf8'))
    for(const [name,row] of Object.entries(poses))assert.deepEqual(row,old[name])
  }
  console.log('PASS focus',Object.keys(poses).length)
} finally {await browser.close()}
