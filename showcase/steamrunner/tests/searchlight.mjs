import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const folder=process.argv[2]||'searchlight'
const dir=new URL('../../checks/'+folder+'/',import.meta.url)
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY/.test(m.text()))errors.push(m.text())})
 page.on('pageerror',e=>errors.push(e.message))
 const quality=Number(process.argv[3]??2)
 await page.addInitScript(q=>localStorage.setItem('meridian.options.v1',JSON.stringify({quality:q})),quality)
 await page.goto(new URL('../Steamrunner.check.html',import.meta.url).href)
 await page.waitForSelector('#shell')
 await page.evaluate(()=>{sr.command('start');sr.command('pause')})
 const cases=[[1,23,7],[1,201,13],[1,454,21],[1,947,8],[1,1107,8],[1,1452,7],[1,1452,7,1],[1,1774,6],
 [2,15,6],[2,99,8],[2,240,16],[2,415,14],[2,542,21],[2,914,8],[2,1107,8],[2,1347,15],[2,1527,7],[2,1527,7,1],[2,1770,18],[3,20,6]]
 for(const [level,s,t,lock] of cases){
  const data=await page.evaluate(([level,s,t,lock])=>{
    const {view:v,game:g}=sr
    if(g.level!==level)g.select(level)
    const d=g.c.path(s)
    Object.assign(g.p,{s,x:d.x,y:d.y,vy:0,pitch:-.09,speed:0,ground:true,vs:0,vx:0})
    g.hunters.forEach(h=>h.active=false)
    g.shots=lock?[{s:s+16,x:d.x+1,y:g.c.path(s+16).y,at:g.t+.9}]:[]
    for(let i=0;i<10;i++)v.animate(1/60,t,false)
    const gl=v.r.getContext()
    const l=v.effects.spot
    if(level===3 ? l.intensity!==0 : !(l.intensity>0&&l.shadow.map))throw Error('Searchlight in wrong state')
    if(lock){
      const a=g.shots[0],b=l.target.position
      if(Math.hypot(a.x-b.x,a.y-b.y,a.s+b.z)>.01||l.color.b>l.color.r)throw Error('Off-target warning')
    }
    return {jpg:gl.canvas.toDataURL('image/jpeg',.94).split(',')[1],err:gl.getError()}
  },[level,s,t,lock])
  assert.equal(data.err,0,errors.join('\n'))
  await writeFile(new URL(level+'-'+s+(lock?'-lock':'')+'.jpg',dir),Buffer.from(data.jpg,'base64'))
 }
 assert.deepEqual(errors,[])
 console.log('PASS',cases.length,'searchlight views',folder)
}finally{await browser.close()}
