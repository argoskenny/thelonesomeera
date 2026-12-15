// Generative score in D Phrygian. All sound sources are local oscillators or filtered noise.
export function sound(settings){
 let c,mix,music,noise,beat=0,next=0,output
 function volume(){
  if(!c)return
  mix.gain.setTargetAtTime(settings.muted?0:settings.volume*.82,c.currentTime,.04)
  music.gain.setTargetAtTime(settings.music*.49,c.currentTime,.07)
 }
 function start(){
  if(c){if(c.state==='suspended')c.resume();return}
  if(!window.AudioContext)return
  c=new AudioContext()
  const limiter=c.createDynamicsCompressor()
  limiter.threshold.value=-13;limiter.knee.value=7;limiter.ratio.value=6;limiter.attack.value=.006;limiter.release.value=.28
  mix=c.createGain();music=c.createGain();mix.connect(limiter);music.connect(mix);limiter.connect(c.destination)
  output=c.createMediaStreamDestination();limiter.connect(output)
  noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate)
  const arr=noise.getChannelData(0);for(let j=0;j<arr.length;j++)arr[j]=Math.random()*2-1
  volume();next=c.currentTime+.1
  for(const hz of [91,521,1780]){
   const n=c.createBufferSource(),f=c.createBiquadFilter(),v=c.createGain()
   n.buffer=noise;n.loop=true;f.type='bandpass';f.Q.value=.52;f.frequency.value=hz
   v.gain.value=hz===91?.078:.016;n.connect(f);f.connect(v);v.connect(mix);n.start(0,hz*.001)
  }
 }
 function tone(hz,to,length,amp,type='sine',wait=0,bus=mix,attack=.009,filter=0){
  if(!c||!amp)return
  const t=c.currentTime+Math.max(0,wait),v=c.createGain(),n=type==='noise'?c.createBufferSource():c.createOscillator()
  if(type==='noise'){n.buffer=noise;n.loop=true}
  else{n.type=type;n.frequency.setValueAtTime(hz,t);n.frequency.exponentialRampToValueAtTime(to,t+length)}
  if(filter||type==='noise'){
   const f=c.createBiquadFilter();f.type=filter?'lowpass':'bandpass';f.Q.value=.81;f.frequency.setValueAtTime(filter||hz,t);f.frequency.exponentialRampToValueAtTime(filter?Math.max(100,filter*.33):to,t+length)
   n.connect(f);f.connect(v)
  }else n.connect(v)
  v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(amp,t+attack);v.gain.exponentialRampToValueAtTime(.0001,t+length+.06)
  v.connect(bus);n.start(t);n.stop(t+length+.1)
 }
 function play(k,p=1,id=0){
  if(!c)return
  const bass=(f=94)=>tone(f,24,1.17,.58*p)
  const air=(f,l,a,w=0)=>tone(f,Math.max(45,f*.115),l,a,'noise',w)
  const metal=(f,a)=>[1,1.46,2.78,4.35,6.67].forEach((r,i)=>tone(f*r,f*r*.73,1.56-i*.19,a/(i+1),'sine',i*.006))
  switch(k){
   case 'menu':tone(484,812,.145,.11,'triangle');tone(84,48,.33,.28);air(3700,.08,.08);break
   case 'step':tone(81,26,.69,id?.4:.27);air(410,.66,.42);air(3600,.16,.18);break
   case 'attack':tone(id?42:72,id?120:333,p===3?1.23:.54,.14,'sawtooth',0,mix,.086,460);air(1760,.72,.18,.14);if(p===3)metal(119,.26);break
   case 'strike':case 'dodge':air(id?490:2400,.51,.51);tone(id?132:463,51,.33,.14,'triangle');break
   case 'grab':case 'lock':metal(243,.18);air(2101,.43,.41);tone(107,39,.64,.32);air(610,.37,.22,.12);break
   case 'servo':tone(48,155,.97,.18,'sawtooth',0,mix,.12,500);tone(221,119,1.04,.052,'triangle',.35);air(1049,1.4,.29);break
   case 'parry':metal(708,.29);air(4211,.51,.42);tone(160,44,.42,.43);break
   case 'impact':bass(159);metal(id?153:259,.18);air(5000,.38,.62);air(535,.94*p,.67);air(228,1.6,.41,.08);if(p>1){tone(66,21,1.77,.35,'triangle',.08);air(2600,1.23,.41,.093)}break
   case 'end':bass();air(987,1.76,.56);metal(146,.24);break
   case 'win':case 'loss':for(const [i,f] of (k==='win'?[146.83,220,293.66,349.23,440]:[146.83,138.59,110,73.42]).entries())tone(f,f,2,.21,'sawtooth',i*.21,music,.09,1110);break
  }
 }
 function tick(state){
  if(!c||c.state!=='running')return
  if(next<c.currentTime-.2)next=c.currentTime
  const active=state==='battle'||state==='intro'
  while(next<c.currentTime+.13){
    const i=beat%16,bar=Math.floor(beat/16)%8,root=36.708*2**([0,0,1,1,-2,-2,-5,-1][bar]/12),w=next-c.currentTime
    if(!i){
     for(let f of [1,2.003,3,4.01])tone(root*f,root*f*1.007,3.64,.26/f,'sawtooth',w,music,.36,353+bar*25)
     tone(454,84,2,.23,'noise',w,music,.18)
    }
    if(active){
     if([0,3,6,8,12,14].includes(i)){tone(i?105:157,30,.73,.61,'sine',w,music);tone(900,114,.47,.53,'noise',w,music)}
     if(i%4===2)tone(3144,890,.21,.22,'noise',w,music)
     if(i===8||i===15)tone(571,124,.59,.48,'noise',w,music)
     const f=root*[4,4,6,4,8,6,4,3][i%8];tone(f,f,.34,.155,'sawtooth',w,music,.023,1180)
    }
    if(i===0||i===6||i===12){
     const f=root*(bar%2?[6,8,6]:[8,9,12])[i/6]
     tone(f,f*.993,1.85,.137,'triangle',w,music,.13)
     tone(f*2,f*2,1.54,.073,'sine',w+.13,music,.095)
    }
    beat++;next+=active?.15625:.224
  }
 }
 return {start,play,tick,volume,stream:()=>output?.stream}
}
