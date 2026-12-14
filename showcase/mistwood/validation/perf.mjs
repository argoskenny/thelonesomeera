import {writeFile} from 'node:fs/promises'
export default async({page,browser,wait})=>{
 const results={browser:'Google Chrome '+browser.version(),mode:'headless',size:page.viewportSize(),gpu:await page.evaluate(()=>{const g=mist.ctx.renderer.getContext();return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}),sensor:'requestAnimationFrame',dynamicResolution:false,samples:[]}
 await page.mouse.click(720,490)
 await page.keyboard.press('h')
 for(let i=0;i<5;i++){
   await page.keyboard.press('r');await page.evaluate(q=>mist.setQuality(q),i)
   await wait(1300)
   await page.keyboard.press('g')
   const sample=await page.evaluate(()=>new Promise(resolve=>{
     let start=0,last=0,intervals=[],tris=[],calls=[]
     const {ctx,player}=mist
     const canvas=ctx.renderer.domElement
     const point=[player.state.x,player.state.z]
     function capture(t) {
       if(!start)start=t
       else intervals.push(t-last)
       last=t
       tris.push(ctx.renderer.info.render.triangles)
       calls.push(ctx.renderer.info.render.calls)
       if(t-start>=6100){
          intervals.sort((a,b)=>a-b)
          const avg=a=>Math.round(a.reduce((x,y)=>x+y)/a.length)
          const perc=p=>+intervals[Math.floor(intervals.length*p)].toFixed(2)
          resolve({quality:ctx.quality,resolution:[canvas.width,canvas.height],start:point,end:[player.state.x,player.state.z],frames:intervals.length,durationMs:+(t-start).toFixed(2),avgFps:+(intervals.length*1000/(t-start)).toFixed(2),p50ms:perc(.5),p95ms:perc(.95),p99ms:perc(.99),maxMs:perc(.99999),framesAbove25ms:intervals.filter(m=>m>25).length,meanTrianglesAllPasses:avg(tris),meanCallsAllPasses:avg(calls)})
       }else requestAnimationFrame(capture)
     }
     requestAnimationFrame(capture)
   }))
   results.samples.push(sample)
   console.log('measured',sample)
   await page.keyboard.press('g')
   await writeFile('perf.json',JSON.stringify(results,null,2))
 }
}
