// Optional clean WebGL view and post-mix recording from the verification build.
import {open} from 'node:fs/promises'
export function arm(page){
 return page.evaluate(()=>{
   const mimeType='video/mp4;codecs=avc1.64002A,mp4a.40.2'
   if(!MediaRecorder.isTypeSupported(mimeType))throw new Error('H.264/AAC encoder unavailable')
   sr.audio.start()
   const canvas=document.createElement('canvas')
   canvas.width=1600;canvas.height=900
   const ctx=canvas.getContext('2d',{alpha:false}),gl=document.getElementById('city')
   const draw=sr.frame
   sr.frame=function(dt){draw.call(this,dt);ctx.drawImage(gl,0,0,1600,900)}
   const stream=canvas.captureStream(60)
   stream.addTrack(sr.audio.monitor().getAudioTracks()[0])
   const blobs=[]
   const rec=window.rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:9900000,audioBitsPerSecond:192000})
   rec.onerror=e=>console.error('record',e.error)
   rec.ondataavailable=e=>blobs.push(e.data)
   window.out=new Promise(resolve=>rec.onstop=()=>{window.movie=new Blob(blobs,{type:mimeType});resolve(window.movie.size)})
   rec.start(1000)
 })
}
export async function save(page,path){
 const bytes=await page.evaluate(()=>{rec.stop();return window.out})
 if(bytes<1e6)throw new Error('Incomplete capture')
 const dest=await open(path,'w')
 try{
   for(let i=0;i<bytes;i+=1024*1024){
     const b64=await page.evaluate(i=>new Promise(resolve=>{
       const reader=new FileReader()
       reader.onload=()=>resolve(reader.result.split(',')[1])
       reader.readAsDataURL(movie.slice(i,i+1024*1024))
     }),i)
     await dest.write(Buffer.from(b64,'base64'))
   }
 }finally{await dest.close()}
 console.log('movie',bytes)
}
