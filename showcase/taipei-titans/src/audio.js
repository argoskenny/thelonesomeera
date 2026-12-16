// Independent score and effects busses. The exported stream and speakers
// share exactly the same master fader, mute and output ceiling.
import ring from '../assets/foley/bong1.wav'
import latch from '../assets/foley/clink2.wav'
import knock from '../assets/foley/thud2.wav'
import wreck from '../assets/foley/mechanical_explosion.wav'
import {resonances} from './resonance.js'

export function sound(settings){
 let c,mix,music,noise,beat=0,next=0,output,master,duck,bank
 function volume(){
  if(!c)return
  master.gain.setTargetAtTime(settings.muted?0:Math.pow(settings.volume,.66),c.currentTime,.019)
  music.gain.setTargetAtTime(settings.music*.565,c.currentTime,.05)
 }
 function start(){
  if(c){if(c.state==='suspended')c.resume();return}
  if(!window.AudioContext)return
  c=new AudioContext({latencyHint:'interactive'})
  mix=c.createGain();music=c.createGain();duck=c.createGain();master=c.createGain()
  music.connect(duck);duck.connect(mix)
  const lowCut=c.createBiquadFilter()
  lowCut.type='highpass';lowCut.frequency.value=25;lowCut.Q.value=.66
  const safety=c.createWaveShaper()
  // Inputs have 10 dB of headroom before reaching the end of the curve.
  mix.gain.value=.255
  safety.curve=Float32Array.from({length:8193},(_,i)=>.817*Math.tanh(3.12*(i/4096-1)))
  safety.oversample='2x'
  master.gain.value=0
  mix.connect(lowCut);lowCut.connect(safety);safety.connect(master);master.connect(c.destination)
  output=c.createMediaStreamDestination();master.connect(output)
  bank=resonances(c)
  for(const [name,bytes] of Object.entries({ring,latch,knock,wreck})){
    c.decodeAudioData(bytes.slice().buffer).then(t=>bank[name]=t).catch(()=>{})
  }
  noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate)
  const arr=noise.getChannelData(0);for(let j=0;j<arr.length;j++)arr[j]=Math.random()*2-1
  volume();next=c.currentTime+.09
  for(const [hz,gain,pan] of [[109,.18,0],[543,.029,-.67],[1423,.012,.7]]){
   const n=c.createBufferSource(),f=c.createBiquadFilter(),v=c.createGain(),st=c.createStereoPanner()
   n.buffer=noise;n.loop=true;f.type='bandpass';f.Q.value=.52;f.frequency.value=hz
   v.gain.value=gain;st.pan.value=pan;n.connect(f);f.connect(v);v.connect(st);st.connect(mix);n.start(0,hz*.001)
  }
 }
 function one(key,rate,amp,pan=0,delay=0,length=0,offset=0,cut=0){
   const buffer=bank[key]
   if(!buffer)return
   const src=c.createBufferSource(),v=c.createGain()
   src.buffer=buffer;src.playbackRate.value=rate
   if(cut){
     const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;f.Q.value=.63
     src.connect(f);f.connect(v)
   }else src.connect(v)
   const t=c.currentTime+delay
   v.gain.setValueAtTime(amp,t)
   if(pan){
     const st=c.createStereoPanner();st.pan.value=Math.max(-1,Math.min(1,pan))
     v.connect(st);st.connect(mix)
   }else v.connect(mix)
   src.start(t,offset)
   if(length){
    v.gain.setTargetAtTime(0,t+length*.61,length*.066)
    src.stop(t+length)
   }
 }
 function pushScore(amount,hold){
   const t=c.currentTime
   duck.gain.cancelScheduledValues(t)
   duck.gain.setTargetAtTime(amount,t,.009)
   duck.gain.setTargetAtTime(1,t+hold,.146)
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
  v.connect(bus);n.start(t,type==='noise'?Math.random()*2:0);n.stop(t+length+.1)
 }
 function play(k,p=1,id=0,move='',pan=0){
  if(!c)return
  const r=(.911+.168*Math.random())*(id?.86:1.07)
  const air=(f,l,a,w=0,attack=.008)=>tone(f,Math.max(45,f*.101),l,a,'noise',w,mix,attack)
  const clang=(rate,gain,time=0,duration=.88,pos=pan)=>one('ring',rate*r,gain,pos,time,duration,.017,3800)
  const snap=(rate,gain,time=0,pos=pan)=>one('knock',rate*r,gain,pos,time,.56,.02)
  const clack=(rate,gain,time=0,pos=pan)=>one('latch',rate*r,gain,pos,time,.5,.009)
  const press=(gain,delay=0,rate=1)=>one('impact',r*rate,gain,pan*.45,delay)
  const rubble=(gain,time=0,speed=1)=>one('debris',r*speed,gain,pan*.6,time)
  const blast=(gain,speed=1,time=0)=>one('wreck',r*speed,gain,pan*.54,time)
  const heavy=move==='heavy'||move==='light3',charged=move==='ult',beam=!id&&(move==='special2'||charged)
  switch(k){
   case 'menu':
    clack(1.02,.32);one('foot',1.58,.29);tone(522,319,.17,.058,'sine')
    break
   case 'land':
    press(.73*p)
    one('quake',id?1.12:1.33,.482*p,0,.048)
    snap(.341,.643*p);blast(.24*p,.47,.035)
    rubble(.417*p,.109,.91);pushScore(.58,.206)
    break
   case 'step':
    one('foot',r,(id?.888:.69)*p,pan*.51);snap(.458,.781*p);clack(.32,.257,.071)
    if(p>=1.2)one('impact',r*.853,.375,pan*.28,.032)
    one('wreck',r*.53,.175,pan,.007,.32,.067,1850);rubble(.22,.047,1.4)
    break
   case 'attack':{
    const duration=charged?1.19:move==='heavy'?(id?.732:.66):heavy?.48:move.startsWith('special')?.45:.25
    one('motor',r*(id?1.58:2.07),id?.42:.281,pan,0,duration+.23)
    clack(.66,.23)
    if(move==='heavy'){
      one('motor',r*1.43,.241,pan,.175,duration,.212)
      clang(.32,.183,.242,.465);snap(.519,.528,.312)
      air(447,duration+.233,.683,.088,duration*.817)
    }
    if(charged||beam){
     tone(id?42:93,id?133:462,duration+.036,.256,'sawtooth',0,mix,duration*.78,1370)
     tone(id?71:149,id?175:692,duration+.03,.17,'triangle',0,mix,duration*.82)
     air(3500,duration+.083,.68,.02,duration*.79)
     if(charged){press(.71);pushScore(.39,.46);clang(.251,.24,.052,1.28)}
    }else{
     air(id?863:2498,duration+.28,id?.8:.53,.015,duration*.83)
     tone(id?74:137,id?54:282,duration+.14,id?.21:.115,'triangle',0,mix,duration*.81)
     if(id&&heavy)press(.29)
    }
    break
   }
   case 'strike':
    if(beam){
     tone(932,47,.86,.25,'sawtooth',0,mix,.013,2200)
     tone(330,29,.97,.38,'triangle');air(5818,.79,.63);press(.79)
    }else if(id){
     air(486,.57,1.08);snap(.38,.963)
     if(move==='special2'||charged){press(1);blast(.78,.58);rubble(.64,.047)}
    }else{
     air(3281,.377,.49);air(684,.62,.746,.033)
     clang(.91,.205,0,.49)
    }
    break
   case 'dodge':
    air(id?781:2700,.51,.58);one('motor',2*r,.58,pan,0,.56);press(.49,.033,1.38);rubble(.32)
    break
   case 'grab':case 'lock':
    press(.85);snap(.491,1.46);clang(.487,.48)
    one('wreck',.599*r,.52,pan,.019,.73,.011)
    clack(.53,.49,.12,-.51);snap(.73,1.39,.174,.44);clack(.32,.44,.233,.58)
    air(3300,.54,.34,.206);rubble(.35,.086);pushScore(.62,.12)
    break
   case 'servo':
    one('motor',r,.78,pan,.03)
    air(1317,1.23,.46,.03,.41);air(3109,.63,.26,.877)
    for(let j=0;j<5;j++)clack(.35+j*.027,.24-.019*j,.128+j*.092,j%2?.26:-.26)
    break
   case 'parry':
    one('foot',1.16,.94,pan*.51);snap(.79,1.4);clang(.719,.608,0,1.533)
    clack(1.097,.51,.004);clang(.538,.45,.069,.71,-pan)
    air(5023,.533,.36);rubble(.45,.012);pushScore(.41,.18)
    break
   case 'impact':{
    // First contact, compression, buckling plates, opposite facade return.
    const scale=p>=3?1.51:p>=2?1.2:1
    pushScore(.39/scale,.158*scale)
    snap(.7,1.611);clack(.69,.46)
    press((p>1?1.21:1.08)*scale,0,p>=2?.91:1.03)
    if(p>1||beam)blast(.79*scale,id?.664:.86,.003)
    else if(id)one('wreck',r*.74,.73,pan,.003,.65,.012,3900)
    else {
     const slice=move==='light2'?1.39:move==='light3'?.876:1.17
     one('wreck',r*slice,.61,pan,.002,.47,.021)
     one('latch',slice*.66,.44,-pan,.027,.36,.018)
     air(4700,.356,.33,.041)
    }
    clang(id?.258:.52,id?.337:.486,.012,1.236)
    air(5250,.24,.38);air(809,.52,.68,.013)
    snap(.46,1.13,.064,-.61*pan)
    rubble((p>1?.79:.49)*scale,.078)
    one('wreck',r*.71,.218*scale,-.714,.141,.91,.046,2104)
    one('knock',r*.33,.692,.63,.223,.6,.019,1800)
    if(p>1){
     one('quake',r,1.12*scale,0,.065)
     blast(.483,.467,.084)
     clack(.391,.61,.144,-.57);clang(.29,.274,.255,1.31,.56)
     rubble(.526,.227,.86)
    }
    if(p>=3){
     one('quake',.978,1.32,0,.29)
     one('wreck',.437,.91,-.28,.323)
     clang(.19,.716,.452,1.8,.64);rubble(.83,.53,.819)
    }
    break
   }
   case 'end':
    one('quake',.848,1.238,0,.138)
    clang(.224,.49,.23,1.82);blast(.64,.546,.269);rubble(.91,.38,.67)
    pushScore(.183,.62)
    break
   case 'win':case 'loss':
    for(const [i,f] of (k==='win'?[146.83,220,293.66,349.23,440]:[146.83,138.59,110,73.42]).entries())tone(f,f,2,.21,'sawtooth',i*.21,music,.09,1110)
    break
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
     if([0,3,6,8,12,14].includes(i)){tone(i?105:157,30,.73,.498,'sine',w,music);tone(900,114,.47,.53,'noise',w,music)}
     if(i%4===2)tone(3144,890,.21,.22,'noise',w,music)
     if(i===8||i===15)tone(571,124,.59,.48,'noise',w,music)
     const f=root*[4,4,6,4,8,6,4,3][i%8];tone(f,f,.34,.117,'sawtooth',w,music,.023,1180)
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
