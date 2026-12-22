// Inspect paired frames either side of the old culling boundaries. Hold time,
// player height, materials, machinery, weather and input constant for each pair.
import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir=new URL('../../checks/'+(process.argv[2]||'lighting-new')+'/',import.meta.url)
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(new URL('../Steamrunner.check.html', import.meta.url).href)
 await page.waitForSelector('#shell')
 await page.evaluate(()=>{sr.command('start');sr.command('pause')})
 const list=[[1,23],[1,196],[1,431],[1,440],[1,892],[1,970],[1,1078],[1,1547],[2,100],[2,407],[2,503],[2,647],[2,941],[2,1003],[2,1561],[3,111],[3,383],[3,499],[3,836],[3,1250],[3,1524]]
 const table=[]
 for(const [level,s] of list){
   const result=await page.evaluate(([level,s])=>{
     const {view:v,game:g}=sr
     if(g.level!==level)g.select(level)
     const center=g.c.path(s)
     Object.assign(g.p,{s,x:center.x,y:center.y,pitch:-.18,speed:0})
     g.hunters.forEach(h=>h.active=false)
     for(let i=0;i<18;i++)v.animate(.01667,13,false)
     const gl=v.r.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
     function draw(offset){
       g.p.s=s+offset
       v.animate(0,13,false)
       const pixels=new Uint8Array(w*h*4)
       gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
       const img=gl.canvas.toDataURL('image/jpeg',.91).split(',')[1]
       return {pixels,img}
     }
     const a=draw(-.001),b=draw(.001)
     let cnt=0,peak=0,n=0,diff=0
     for(let y=0;y<h*.53;y++)for(let x=Math.floor(w*.25);x<w*.75;x++){
       const i=4*(w*y+x)
       let d=0
       for(let j=i;j<i+3;j++)d+=Math.abs(a.pixels[j]-b.pixels[j])/3
       n++;if(d>14)cnt++
       peak=Math.max(peak,d);diff+=d
     }
     return {cnt,n,peak,mean:diff/n,before:a.img,after:b.img}
   },[level,s])
   const {before,after,...data}=result
   table.push({level,s,...data})
   if(data.cnt>30||[23,440,970,503,1250].includes(s))for(const [k,v] of Object.entries({before,after}))await writeFile(new URL(level+'-'+s+'-'+k+'.jpg',dir),Buffer.from(v,'base64'))
 }
 await writeFile(new URL('metrics.json',dir),JSON.stringify(table))
 console.log(table.map(q=>[q.level,q.s,q.cnt,q.mean.toFixed(3)]))
 assert.deepEqual(errors,[])
 // Catwalks and moving windows contain fine texture. Permit isolated
 // high-contrast pixel changes, but not a large moving patch of darkness.
 for(const q of table)assert(q.mean<3&&q.cnt<q.n*.055,JSON.stringify(q))
}finally{await browser.close()}
