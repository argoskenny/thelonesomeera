// Original impact layers. Synthesize once at unlock, not in the animation loop.
// The centre carries the weight. Independent surface noise and discrete early
// reflections occupy the two sides. Tail filters close as the dust settles.
export function resonances(ctx) {
 const rate=ctx.sampleRate, tau=2*Math.PI
 let seed=70217
 const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2147483648)-1
 function pressure(length,base,fall,tail,weight) {
   const b=ctx.createBuffer(2,Math.ceil(length*rate),rate)
   let phase=0,elastic=0
   const l=b.getChannelData(0),r=b.getChannelData(1)
   const noise=()=>{
     let rum=0,mid=0,hi=0
     return (cut)=>{
       const z=random()
       rum+=.016*(z-rum);mid+=.094*(z-mid);hi+=.52*(z-hi)
       return 5.8*rum+1.62*cut*(mid-rum)+.39*cut*cut*(hi-mid)
     }
   }
   const a=noise(),c=noise()
   for(let i=0;i<b.length;i++){
     const t=i/rate,decay=Math.exp(-t/tail),cutoff=Math.exp(-5*t)
     const freq=base+fall*Math.exp(-t*57)+19*Math.exp(-t*6)
     phase+=tau*freq/rate
     elastic+=tau*(base*1.39+61*Math.exp(-t*15))/rate
     const load=.73+.31*Math.sin(19*t+1)+.126*Math.sin(46*t+.33)
     const body=Math.sin(phase)+.34*Math.sin(phase*1.993)+.21*Math.sin(phase*3.12)
     const pressure=body*decay*.87+.29*Math.sin(elastic)*decay*load
     const air=(.36+weight*load)*Math.exp(-t/(tail*1.47))
     const attack=Math.min(1,t*580,(length-t)*20)
     l[i]=attack*Math.tanh(pressure+air*a(cutoff))
     r[i]=attack*Math.tanh(pressure+air*c(cutoff))
   }
   return b
 }
 function debris() {
   const b=ctx.createBuffer(2,rate*1.75,rate)
   for(let j=0;j<150;j++){
     let start=Math.floor((.02+1.38*Math.abs(random())**2)*rate)
     const f=tau/rate*(180+2600*Math.abs(random())**2),pan=.5+.5*random()
     const len=.024+.169*Math.abs(random()),amp=(.12+random()*.097)*Math.exp(-start/(.6*rate))
     for(let h=0;h<2;h++){
       let a=b.getChannelData(h),k=amp*Math.sqrt(h?pan:1-pan)
       for(let i=0;i<len*rate;i++){
         const t=i/(len*rate)
         a[start+i]+=k*Math.min(1,t*49)*Math.exp(-6*t)*(.55*Math.sin(f*i)+.22*Math.sin(2.371*f*i)+random())
       }
     }
   }
   return b
 }
 // Filtered vibration of a hydraulic drive during extension and deceleration.
 function motor() {
   const b=ctx.createBuffer(1,rate*1.46,rate),a=b.getChannelData(0)
   let angle=0,pressure=0
   for(let j=0;j<a.length;j++) {
     const t=j/a.length,load=Math.sin(Math.PI*t)**.7
     const spin=14+39*load+3*Math.sin(t*31)
     angle+=tau*spin/rate
     pressure+=.098*(random()-pressure)
     const tooth=Math.max(0,Math.cos(angle*1.62))**5
     a[j]=Math.tanh((.25*Math.sin(angle*2.094)+.14*Math.sin(angle*7.13)+.1*Math.sin(angle*9.4)+pressure*(1.3+tooth*3))*load)
   }
   return b
 }
 return {foot:pressure(.84,46,132,.123,.59),impact:pressure(1.48,43,182,.233,.81),
         quake:pressure(2.84,36,103,.517,1.38),debris:debris(),motor:motor()}
}
