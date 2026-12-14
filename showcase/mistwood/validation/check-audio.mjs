export default async({page,wait})=>{
 await page.evaluate(()=>{
   const original=AudioNode.prototype.connect
   window.waves=[]
   AudioNode.prototype.connect=function(node,...args){
     if(node===this.context.destination){
       const meter=window.waveMeter=this.context.createAnalyser()
       meter.fftSize=4096
       original.call(this,meter)
       const data=new Float32Array(4096)
       setInterval(()=>{
         meter.getFloatTimeDomainData(data)
         waves.push([this.context.state,Math.sqrt(data.reduce((s,x)=>s+x*x,0)/data.length)])
       },160)
     }
     return original.call(this,node,...args)
   }
 })
 await page.mouse.click(560,390)
 await page.keyboard.down('w');await wait(1720);await page.keyboard.up('w')
 await page.keyboard.press('2');await wait(1450)
 await page.keyboard.press('m');await wait(550)
 const r=await page.evaluate(()=>({frames:waves.length,maxRMS:Math.max(...waves.map(a=>a[1])),state:waves.at(-1)}))
 console.log('Audio output',r)
 if(r.maxRMS<.0005||r.state[0]!=='suspended')throw Error('Audio failed')
 await page.keyboard.press('6');await wait(400)
 await page.keyboard.press('p');await wait(420)
 for(const id of ['dynamic','bob','film','meter'])await page.click('#'+id)
 await page.click('#close')
 await page.keyboard.press('r')
 await page.keyboard.press('1')
 await wait(420)
 console.log('switches',await page.evaluate(()=>[mist.player.state.bob,mist.post.u.film.value,document.getElementById('fps').hidden]))
}
