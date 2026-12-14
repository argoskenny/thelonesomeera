import {writeFile} from 'node:fs/promises'
export default async({page,browser,wait})=>{
 await page.mouse.click(720,490)
 await page.keyboard.press('h')
 await page.keyboard.press('g')
 const summary={frames:0,trace:[],samples:[]}
 for(let i=0;i<35;i++){
   await wait(2030)
   const a=await page.evaluate(()=>{
     const {player,stats,ctx,height}=mist,{x,z}=player.state
     const y=ctx.camera.position.y
     const min=ctx.colliders.reduce((d,c)=>c.top<height(x,z)+.305?d:Math.min(d,Math.hypot(c.x-x,c.z-z)-c.r),1000)
     return [x,y,z,player.state.speed,stats.framerate,min,player.state.cruise]
   })
   summary.trace.push(a)
   if(i%5===0||!a[6])console.log('trail',i,a)
   if([3,11,19,25].includes(i)){
     await page.screenshot({path:'output/playwright/walk'+i+'.jpg',quality:94})
     summary.samples.push(i)
   }
   await writeFile('trail.json',JSON.stringify(summary.trace))
   if(!a[6])break
 }
 if(summary.trace.at(-1)[2]>-65.5)throw Error('Walker stuck')
}
