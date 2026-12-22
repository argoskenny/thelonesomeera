// "Transit" — original procedural score and Foley for Steamrunner.
// Render small multisamples up front so combat, trains and music share one audio clock.
import {forgeSounds,forgeTempo,foundryScore} from './audioForge.js';
const tau = Math.PI * 2, Hz = 24000;
const {sin,exp,min,max,tanh,pow} = Math;
const clamp = x => max(0,min(1,x));
const tune = semitones => pow(2,semitones/12);
const osc = cycles => sin(tau*cycles);
const bend = (t,f,d,k) => osc(t*f+d/k*(1-exp(-k*t)));
const ramp = (t,d) => clamp(t/d);
const pulse = (t,a,s,r) => ramp(t,a)*exp(-max(0,t-s)/r);

function soundBank(zone='city') {
  let seed=1729;
  const noise = ()=> (seed=Math.imul(seed,1664525)+1013904223|0)/2147483648;
  const bank = {};
  // Two-pole filtered, band-limited noise. Each physical material has its own bandwidth.
  function band(low,high) {
    let a=0,b=0,c=0;
    const k=1-exp(-tau*high/Hz), l=1-exp(-tau*low/Hz);
    return () => {
      a+=k*(noise()-a); b+=k*(a-b); c+=l*(b-c);
      return b-c;
    };
  }
  function add(name,seconds,fn,loop=false) {
    const n=Math.ceil(Hz*seconds), cross=loop ? Math.round(.24*Hz) : 0;
    const a=new Float32Array(n);
    let dc=0,peak=.001;
    for(let i=0;i<n+cross;i++) {
      const sample=fn(i/Hz);
      dc+=.002*(sample-dc);
      let s=sample-dc;
      if(!loop) s*=min(1,i/12,(n-i)/240);
      if(i<n) a[i]=s;
      else {
        const j=i-n,k=j/cross;
        a[j]=a[j]*k+s*(1-k);
      }
      peak=max(peak,Math.abs(s));
    }
    for(let i=0;i<n;i++) a[i]*=.95/peak;
    bank[name]=a;
  }
  // Inharmonic modes of the clock and forged plates.
  function modes(name,duration,hz,ratios,strike=0) {
    const rasp=band(580,7800);
    add(name,duration,t=>{
      let x=0;
      for(let i=0;i<ratios.length;i++) {
        const [partial,gain,decay]=ratios[i];
        x+=gain*osc(hz*t*partial)*exp(-t/decay);
      }
      return x+strike*rasp()*exp(-t*34);
    });
  }
  if(zone==='forge') {
    forgeSounds({add,band,bend,pulse,noise,osc,modes});
    return bank;
  }
  if(zone==='tide') {
    // "Undertow". Only synthesize this second set on the first visit to the locks.
    // A soft wash of rain on deep water with independent close drops on the ironwork.
    const wash=band(460,3900), mist=band(2700,8300), tap=band(930,4850);
    let drop=0;
    add('rain',5.79,t=>{
      drop=noise()>.997 ? .49+.38*noise() : drop*.995;
      return (.54*wash()+.165*mist())*(.83+.1*osc(.52*t)+.056*osc(1.76*t))+
        drop*(tap()+.14*osc(1460*t));
    },true);
    const water=band(61,390), foam=band(290,1870);
    add('surf',6.23,t=>{
      const swell=.57+.25*osc(.32*t)+.19*osc(.23*t)+.06*osc(.84*t);
      return water()*swell+.26*foam()*swell*swell;
    },true);
    const spray=band(710,5500);
    add('splash',.32,t=>spray()*pulse(t,.009,.021,.054)*(.66+.23*osc(t*38))+
      .091*bend(t,1160,-600,19)*pulse(t-.038,.003,.064,.019)+
      .077*bend(t,1740,-840,17)*pulse(t-.084,.002,.115,.024));
    const rotor=band(42,345), fan=band(240,1780);
    add('turbine',3.67,t=>{
      const blades=pow(.5+.5*osc(t*9.6+.079*osc(t*.84)),3);
      return (.93*rotor()+.13*fan())*(.37+.63*blades)+
        .072*osc(t*46.25)+.028*osc(t*185+.031*osc(t*9.6));
    },true);
    // First strike and delayed return stroke, then multiple diffuse echoes down the canal.
    const thunder=band(25,141), boom=band(105,442), snap=band(350,3360);
    add('thunder',5.35,t=>{
      const crack=pulse(t,.003,.014,.063)+.72*pulse(t-.218,.004,.029,.084);
      const returnWave=.74*pulse(t-.147,.049,.12,.42)+.41*pulse(t-.67,.11,.22,.48);
      const tail=pulse(t,.091,.44,1.24)*(.8+.13*osc(1.71*t)+.12*osc(.58*t));
      return tanh(.81*snap()*crack+boom()*(1.24*crack+1.38*returnWave)+
        4.65*thunder()*tail+.112*bend(t,38,53,9)*returnWave);
    });
  }
  if(zone==='tide'||zone==='foes') {
    // Rising / falling field coil and the feedback crackle of an open arc.
    const staticArc=band(390,6800);
    add('coil',.325,t=>{
      const phase=428*t+271*t*t+.013*osc(24*t);
      const whirr=.54*osc(phase+.29*osc(phase*1.78))+.32*osc(phase*1.51)+
        .34*osc(phase*.501)+.26*osc(phase*1.018);
      return (whirr*(.73+.18*osc(43*t))+.42*staticArc())*pulse(t,.012,.174,.044);
    });
    bank.reverseCoil=bank.coil.slice().reverse();
    const buzz=band(310,6160);
    add('arc',.93,t=>{
      const phase=104*t+.033*osc(35*t), sparks=pow(max(0,osc(68*t+.24*noise())),4);
      return (tanh(2*osc(phase+.23*osc(5*phase)))*.18+buzz()*(.23+.61*sparks))*
        (pulse(t,.004,.021,.042)+.44*pulse(t,.054,.43,.111));
    });
    const snarl=band(135,1120);
    add('ram',.69,t=>{
      const phase=t*87.31-.72*exp(-t*21)+.041*osc(28*t);
      return tanh(.69*osc(phase)+.55*osc(phase*2.013)+.47*osc(phase*3.011)+
        .31*osc(phase*4.88)+snarl()*2.4)*pulse(t,.012,.25,.086);
    });
    modes('celesta',1.63,587.33,[[1,.92,.37],[1.003,.45,.44],[2.011,.22,.26],
      [2.991,.2,.1],[3.989,.24,.077],[7.21,.15,.045]],.087);
    return bank;
  }
  modes('bell',6,196,[[.501,.42,2.6],[.998,.78,1.86],[1.003,.51,1.99],[1.19,.63,1.09],
    [1.504,.31,.73],[2,.78,1.2],[2.65,.52,.65],[3.003,.45,.39],[4.13,.35,.3],[5.61,.33,.09]],.42);
  modes('steel',.68,374,[[1,.85,.081],[1.48,.81,.071],[2.57,.32,.18],[3.73,.51,.064],[5.29,.34,.04],[8.3,.22,.06]],.85);
  modes('key',1.8,587.33,[[1,.86,.52],[1.004,.42,.55],[2.001,.21,.36],[3.04,.087,.12],[6.98,.13,.076]],.065);
  modes('glass',.77,1460,[[1,.76,.15],[1.02,.36,.18],[1.66,.35,.081],[2.38,.4,.14],[3.42,.22,.095]],.11);
  modes('ring',.75,293.66,[[1,.8,.12],[1.51,.24,.18],[2,.45,.12],[4.57,.15,.063]],.34);
  {
    const tick=band(1200,7600), snap=band(250,5500);
    add('bolt',.18,t=>tick()*(exp(-t*118)+.58*exp(-Math.abs(t-.046)*140))+
      .25*bend(t,312,280,145)*exp(-t*73));
    add('cog',.083,t=>snap()*exp(-t*94)+.25*osc(t*852)*exp(-t*121));
  }
  for(let i=0;i<3;i++) {
    const sole=band(91,458), debris=band(940,3960), f=71+noise()*5;
    add('step'+i,.35,t=>{
      const pad=exp(-t*31), toe=exp(-86*Math.abs(t-.044));
      const scuff=exp(-t*29)*ramp(t,.023);
      return sole()*(3.1*pad+3*toe)+debris()*(.33*pad+scuff*.33)+
        .79*bend(t,f,79,90)*pad+.074*osc(t*485.3)*exp(-t*40);
    });
  }
  {
    const armor=band(156,1742);
    add('iron',.59,t=>{
      const snap=exp(-69*t)+.51*exp(-121*Math.abs(t-.073));
      return .64*bend(t,65,120,99)*exp(-22*t)+.39*osc(t*132)*exp(-21*t)+
        .31*osc(t*326)*exp(-13*t)+armor()*snap*1.15+
        (.27*osc(t*769)+.17*osc(t*1182))*exp(-23*t);
    });
    const brush=band(370,3600), gust=band(43,650);
    add('coat',.45,t=>brush()*pulse(t,.042,.063,.061)+gust()*3*pulse(t,.05,.13,.057));
    const a=band(460,1480), b=band(800,2758);
    add('breath',1.13,t=>{
      const inhale=pulse(t,.17,.22,.054), exhale=pulse(t-.385,.067,.5,.14);
      return (a()*2+b()*.7)*(inhale*.7+exhale)+.036*osc(150*t+osc(t*7))*exhale;
    });
    const gas=band(486,4670);
    add('gas',1.37,t=>gas()*pulse(t,.061,.128,.252)*(.91+.08*osc(t*14)));
    const burner=band(100,1900), hot=band(1190,7510);
    add('flare',.99,t=>{
      const jet=pulse(t,.061,.102,.131);
      return (burner()*1.38+.23*hot()+.57*bend(t,65,289,11))*jet;
    });
    const body=band(37,947), grit=band(1269,6693);
    add('blast',2.83,t=>{
      const low=exp(-t*3.36);
      const crack=exp(-t*29)+exp(-62*Math.abs(t-.102))*.33;
      return tanh(2.8*body()*low+grit()*crack*.89+.29*bend(t,37,92,29)*low+
        .15*osc(t*55)*exp(-t*8));
    });
    const gravel=band(175,3200);
    add('rubble',1.42,t=>{
      const r=osc(t*17+osc(t*3.41))*.43+.36*osc(37*t)+.55;
      return gravel()*r*exp(-t*3.77)+.08*bend(t,102,100,7)*exp(-t*2.86);
    });
    const ratchet=band(484,6870);
    add('spool',.86,t=>{
      const clicks=pow(max(0,osc(73*t-55*t*t)),5);
      return (.47*ratchet()*(.44+clicks)+.14*bend(t,270,619,4)+
        .094*osc(475*t-107*t*t))*pulse(t,.037,.3,.091);
    });
    const crack=band(330,7290);
    add('shot',.48,t=>.71*bend(t,82,300,146)*exp(-t*26)+crack()*1.46*exp(-t*28));
    const whine=band(1200,4900);
    add('whip',.56,t=>{
      const g=exp(-Math.abs(t-.157)*18);
      return (.36*bend(t,480,2520,4.6)+whine()*.71)*g;
    });
  }
  // Ambient loops crossfade at the seam. Mechanical clatter is sequenced separately.
  {
    const dark=band(39,340), light=band(412,3200);
    add('wind',5.2,t=>(dark()+light()*.082)*(.85+.18*osc(.34*t)+.14*osc(.87*t)),true);
    const metal=band(115,1497), grit=band(960,4367);
    add('skid',1.95,t=>(metal()+.43*grit())*(.76+.11*osc(34*t)+.2*osc(21*t)),true);
    const rumble=band(34,360), hiss=band(377,2214);
    add('train',3.72,t=>rumble()*(1+.39*osc(t*6.11))+.072*hiss()+.067*osc(53*t)+
      .035*osc(79*t)+.016*osc(t*671+osc(t*1.2)),true);
    const piston=band(68,1154);
    add('mill',4.22,t=>piston()*(.37+.35*pow(.5+.5*osc(2.6*t),4))+
      .032*osc(t*43.651)+.015*osc(t*87.21)+.022*osc(t*110.15)+.004*osc(t*671),true);
  }
  // Siren, steam whistle, pressurized alarm notes.
  add('siren',3.9,t=>{
    const a=t*312+61*osc(.345*t-.25);
    return (.84*osc(a)+.35*osc(2.013*a)+.32*osc(a*1.011)+.12*osc(3*a))*pulse(t,.52,2.26,.4);
  });
  const flute=band(460,3500);
  add('horn',2.64,t=>{
    const a=t*221+1.3*exp(-t*5)+.081*osc(4*t);
    return (.62*osc(a)+.53*osc(1.189*a)+.47*osc(1.507*a)+.25*osc(2.001*a)+
      .15*osc(3.003*a)+flute()*.34)*pulse(t,.09,1.12,.33);
  });
  add('warn',.39,t=>{
    const a=585*t+103*t*t;
    return (.62*osc(a)+.26*osc(1.503*a)+.18*osc(a*2))*pulse(t,.009,.081,.049);
  });

  // Tuned industrial percussion.
  const hit=band(1000,4200);
  add('kick',.58,t=>tanh(1.53*bend(t,47,137,36)*exp(-t*10.1)+hit()*.47*exp(-t*103)));
  const skin=band(237,2490);
  add('drum',.64,t=>bend(t,82,65,29)*exp(-9.6*t)+.53*osc(t*130)*exp(-t*12)+
    .28*osc(t*218)*exp(-t*18)+skin()*1.55*exp(-t*27));
  const chain=band(723,7187);
  add('chain',.47,t=>chain()*(exp(-15*t)+.5*exp(-76*Math.abs(t-.033)))+
    .46*bend(t,175,113,53)*exp(-t*24)+.13*osc(t*624)*exp(-t*23));
  const brush=band(4895,10200);
  add('hat',.26,t=>brush()*exp(-30*t));
  add('bass',.66,t=>{
    const a=36.708*t+.14*exp(-t*50);
    return tanh(1.3*(osc(a)+.43*osc(a*2+.097)+.26*osc(a*3.02)*exp(-t*12)+
      .15*osc(a*4.99)*exp(-t*21)))*pulse(t,.008,.102,.128);
  });
  // A small ensemble of independently bowed, drifting string voices.
  function strings(name,f,len,env,weights,attack) {
    const draw=band(490,4400);
    const voices=[.994,1.001,1.007].map((detune,i)=>({
      hz:f*detune, phase:i*.17, vibrato:4.3+i*.52
    }));
    add(name,len,t=>{
      let body=0;
      for (const a of voices) {
        const phase=t*a.hz+a.phase+.026*osc(t*a.vibrato+a.phase);
        for(let i=0;i<weights.length;i++) body+=weights[i]*osc((i+1)*phase);
      }
      return (body*.37+draw()*(.097+attack*exp(-49*t)))*env(t);
    });
  }
  strings('bow',146.83,.416,t=>pulse(t,.031,.068,.051),[1,.61,.46,.28,.19,.14,.1,.05],2.1);
  strings('swell',146.83,2.87,t=>pulse(t,.29,1.46,.277),[1,.47,.29,.19,.13,.082,.078,.044],.17);
  add('brass',2.18,t=>{
    const a=73.416*t-.16*exp(-6*t)+.011*osc(t*4.6);
    const bloom=pulse(t,.13,.64,.41);
    return (.96*osc(a)+.8*osc(a*1.003)+.85*osc(a*2.004)+bloom*(.61*osc(a*3)+
      .38*osc(a*4.002)+.21*osc(a*6)+.15*osc(a*7.02)))*pulse(t,.08,.89,.257);
  });
  return bank;
}

// Each row is root above D, chord third, melodic sixth/extension.
const changes=[
  [0,3,10],[0,3,10],[-4,4,9],[-4,4,9],[5,3,9],[3,4,9],[-5,4,8],[-5,4,8],
  [0,3,10],[3,4,9],[-4,4,9],[1,4,9],[5,3,9],[-4,4,9],[-5,4,8],[-5,4,8]
];
const phrase=[0,7,12,7,0,3,10,7], melody=[12,7,15,14,10,12,4,7];
const countersubject=[0,12,7,3,10,7,3,12];
const ACT_TEMPO=[140,146,152,158];
// Tide motif in F-sharp minor. The root is relative to the D samples.
const tideChanges=[
  [4,3],[4,3],[0,4],[0,4],[9,3],[7,4],[2,4],[2,4],
  [4,3],[4,3],[0,4],[9,3],[7,4],[2,4],[-1,4],[-1,4]
];
const tideTempo=[146,151,157,164];

export function createAudio() {
  let ac, destination, monitorStream, compressor, room, musicRoom, music, effects, ui, hunter, score, bed;
  let masterVolume=.83, musicVolume=.65;
  let paused=false, ended=false, beat=0, step=0, ironStep=0, nextNote=0, nextBoot=0, nextPursuit=0, nextClank=0;
  let nextBreath=0, nextMask=0, nextRail=0, nextSiren=0, nextAmbience=0, train=false, countdown=20;
  let tidal=false, stormCycle=null;
  let forge=false, roomSend, reflection, monster, lastPaw=null, beastActive=false, sealed=false;
  let hissTime=0, nextRoar=0, blastIndex=0, blastEcho=false, airborne=false;
  const bank=soundBank(), samples={}, lanes={}, loops={}, recent={}, tails=new Map();
  const pick=(lo,hi)=>lo+Math.random()*(hi-lo);
  const set=(node,value,lag=.035)=>node.gain.setTargetAtTime(value,ac.currentTime,lag);
  const level=(output,value=1)=>{
    const g=ac.createGain(); g.gain.value=value; g.connect(output);
    return g;
  };
  function setVolume(master,musical) {
    masterVolume=clamp(master); musicVolume=clamp(musical);
    if(ac) {
      set(destination,masterVolume);
      set(music,musicVolume);
      set(musicRoom,paused||ended ? 0 : musicVolume);
    }
  }
  function space(output,x,z,near=4) {
    const p=ac.createPanner();
    p.panningModel='HRTF';
    p.distanceModel='inverse'; p.refDistance=near; p.rolloffFactor=.62;
    p.positionX.value=x; p.positionY.value=-.44; p.positionZ.value=z;
    p.connect(output); return p;
  }
  // Schedule sources by audio time. Pitch ratios are relative to each recorded root.
  function hit(name,volume=1,rate=1,pan=0,time=ac.currentTime,to=effects,wet=0,sweep=false) {
    const node=ac.createBufferSource();
    node.buffer=samples[name]; node.playbackRate.value=rate;
    const amp=ac.createGain(); amp.gain.value=volume;
    if (pan || sweep) {
      const p=ac.createStereoPanner();
      p.pan.setValueAtTime(pan,time);
      if(sweep) p.pan.linearRampToValueAtTime(-pan,time+.31);
      amp.connect(p); p.connect(to);
    } else amp.connect(to);
    if(wet) amp.connect(level(room,wet));
    node.connect(amp); node.start(time);
    if(to===music || to===ui || tidal || forge) {
      tails.set(node,amp);
      node.onended=()=>tails.delete(node);
    }
  }
  function loop(name,rate,pan) {
    const node=ac.createBufferSource();
    node.buffer=samples[name]; node.loop=true; node.playbackRate.value=rate;
    const p=ac.createStereoPanner(); p.pan.value=pan;
    const gain=level(bed,0);
    node.connect(p); p.connect(gain); node.start();
    return {gain,node};
  }
  function loadSamples(data) {
    for(const [id,d] of Object.entries(data)) {
      const buffer=ac.createBuffer(1,d.length,Hz);
      buffer.copyToChannel(d,0);
      samples[id]=buffer;
    }
  }
  function startWeather() {
    if(!samples.rain) loadSamples(soundBank('tide'));
    loops.rainL=loop('rain',.936,-.84);
    loops.rainR=loop('rain',1.14,.86);
    loops.water=loop('surf',.96,-.23);
    loops.rotor=loop('turbine',1,.21);
  }
  function startForge() {
    if(!samples.arc) loadSamples(soundBank('foes'));
    if(!samples.stomp) loadSamples(soundBank('forge'));
    loops.fire=loop('furnace',.93,-.42);
    loops.fireR=loop('furnace',1.17,.54);
    loops.core=loop('reactor',1,.09);
    if(!roomSend) {
      // The steel vaults reflect footfalls and moving sources into the existing room.
      // Keep the music and UI off this send and use only one convolution.
      roomSend=level(room,0);
      reflection=level(compressor,0);
      effects.connect(roomSend);
      for(const [time,side] of [[.082,-.78],[.136,.69]]) {
        const delay=ac.createDelay(.25),wall=ac.createStereoPanner(),filter=ac.createBiquadFilter();
        filter.type='lowpass'; filter.frequency.value=1730; filter.Q.value=.24;
        delay.delayTime.value=time; wall.pan.value=side;
        roomSend.connect(delay); delay.connect(filter); filter.connect(wall); wall.connect(reflection);
      }
      monster=space(effects,0,14,12);
    }
  }
  function setLevel(number) {
    if(tidal===(number===2)&&forge===(number===3)) return;
    if(ac) {
      for(const name of ['rainL','rainR','water','rotor','fire','fireR','core']) {
        if(!loops[name]) continue;
        const {gain,node}=loops[name];
        set(gain,0,.019); node.stop(ac.currentTime+.11);
        delete loops[name];
      }
      if(forge) { set(roomSend,0,.018); set(reflection,0,.018); }
    }
    tidal=number===2; forge=number===3; stormCycle=null;
    lastPaw=null; beastActive=sealed=airborne=false;
    if(ac&&tidal) startWeather();
    if(ac&&forge) startForge();
  }
  function buildRoom() {
    const reverb=ac.createConvolver(), n=Math.ceil(ac.sampleRate*1.72);
    const ir=ac.createBuffer(2,n,ac.sampleRate);
    for(let i=0;i<2;i++) {
      const d=ir.getChannelData(i); let a=0;
      for(let j=0;j<n;j++) {
        const t=j/ac.sampleRate;
        a+=.46*(pick(-1,1)-a);
        d[j]=a*ramp(t-.022,.029)*exp(-t*3.54);
      }
      for(const s of [.038,.079,.123,.174]) d[(s*ac.sampleRate*pick(.92,1.06))|0]+=2.05*exp(-s*6);
    }
    reverb.buffer=ir; reverb.connect(level(compressor,.38));
    return reverb;
  }
  function start() {
    if(ac) { if(ac.state!=='running') ac.resume().catch(()=>{}); return; }
    const C=window.AudioContext || window.webkitAudioContext;
    if(!C) return;
    try { ac=new C({latencyHint:'interactive'}); }
    catch { return; }
    if(ac.state!=='running') ac.resume().catch(()=>{});
    loadSamples(bank);
    destination=level(ac.destination,masterVolume);
    compressor=ac.createDynamicsCompressor();
    compressor.threshold.value=-11; compressor.knee.value=9; compressor.ratio.value=5;
    compressor.attack.value=.003; compressor.release.value=.19; compressor.connect(destination);
    room=buildRoom();
    music=level(compressor,musicVolume);
    score=level(music,paused?0:1);
    effects=level(compressor,paused ? 0 : 1);
    ui=level(compressor);
    bed=level(effects);
    hunter=space(effects,0,10,5.4);
    for (const id of ['bass','pulse','strings','horns','glint']) lanes[id]=level(score,0);
    // Post-fader sends keep silent music stems truly silent.
    musicRoom=level(room,paused ? 0 : musicVolume);
    lanes.strings.connect(level(musicRoom,.19));
    lanes.horns.connect(level(musicRoom,.34));
    lanes.glint.connect(level(musicRoom,.54));
    loops.wind=loop('wind',.8,-.7); loops.air=loop('wind',1.123,.69);
    loops.slide=loop('skid',.87,0); loops.engine=loop('train',1,-.16);
    loops.mill=loop('mill',.84,.37);
    if(tidal) startWeather();
    if(forge) startForge();
  }
  function monitor() {
    if(!ac || !ac.createMediaStreamDestination) return null;
    if(!monitorStream) {
      const sink=ac.createMediaStreamDestination();
      destination.connect(sink); monitorStream=sink.stream;
    }
    return monitorStream;
  }
  function pause(value) {
    paused=value;
    if(!ac) return;
    set(score,paused||ended ? 0 : 1,.044);
    set(musicRoom,paused||ended ? 0 : musicVolume,.044);
    set(effects,paused||ended ? 0 : 1,.041);
    if(!value) nextNote=max(nextNote,ac.currentTime+.01);
  }

  // A 3 + 3 + 2 pulse over the canal, taken up by the turbine drums, rail and brass.
  function undertow(note,bar,k,chapter,drive,answer) {
    const [root,third]=tideChanges[(bar+answer*8)%16];
    const high=root+third, fifth=root+7, reply=bar%2;
    const i=k%8, accent=i===0||i===3||i===6;
    const turn=bar%4===3;
    if(k===0) {
      note('swell','strings',root,.31,-.45);
      note('swell','strings',high,.18,.28,.027);
      note('swell','strings',fifth,.19,.51,.038);
      note('brass','horns',root,.52,-.18);
      if(chapter>=1) note('brass','horns',fifth,.29,.41,.01);
    }
    if(accent) {
      note('bass','bass',i===3?fifth+12:root+12,.55);
      if(i===0) note('bass','bass',root,.46);
      note('bow','strings',i===3?high+12:i===6?fifth:root,.31,-.37,.011);
      if(i!==3||drive>.64) note('kick','pulse',0,i===0?.57:.32);
    }
    if(i===4) {
      note('chain','pulse',-3,.23,.26);
      note('drum','pulse',3,.24,-.34,.021);
    }
    if(k%4===2 || (k%2&&drive>.74)) note('hat','pulse',pick(-4,2),k%2?.058:.114,k%2?.5:-.52);
    if((!reply&&accent)||(reply&&(k===2||k===9||k===12))) {
      const chime=!reply ? (i===0?root+12:i===3?fifth:high) : (k===2?fifth:k===9?high:root);
      const side=reply?-.47:.43;
      note('celesta','glint',chime-12,.62,side);
      note('celesta','glint',chime,.16,-side,.147);
    }
    if(k===10||k===14||chapter===1&&i===2) {
      note('drum','pulse',k===10?-5:2,chapter===1?.39:.18,k===10?-.42:.48);
      if(chapter===1) note('steel','pulse',-12,.13,-.37,.04);
    }
    if(chapter>=2 && (i===1||i===5||i===7)) {
      note('bow','strings',i===5?high+12:fifth,.19,.4);
      note('cog','pulse',-8,.137,i===5?-.6:.6,.02);
    }
    if(chapter===3 && (k===0||k===6||k===11)) {
      const n=k===0?root+12:k===6?high+12:fifth+12;
      note('brass','horns',n,.49,.31);
      note('bow','strings',n+7,.22,-.4,.013);
    }
    if(turn&&k>=12) note('drum','pulse',k-14,.23,(k-14)*.31);
  }
  // Sixteenth-note conductor. Maintain the pulse across chapter and speed changes.
  function conduct(p,run,danger) {
    const now=ac.currentTime;
    const chapter=beastActive?3:p.act||0, pressure=chapter/3;
    const drive=clamp(.69*run+.6*danger+.24*pressure);
    const bpm=(forge?forgeTempo:tidal?tideTempo:ACT_TEMPO)[chapter]+danger*5+run*3;
    set(lanes.bass,.16+.19*drive,.18);
    set(lanes.pulse,.13+.38*drive,.19);
    set(lanes.strings,.34+.14*run,.24);
    set(lanes.horns,.08+.13*danger+.11*pressure,.45);
    set(lanes.glint,.154+.048*pressure,.33);
    if(nextNote<now-.08) nextNote=now+.01;
    while(nextNote<now+.128) {
      const t=max(nextNote,now), bar=(beat>>4)%16, k=beat%16;
      const answer=((beat>>8)+chapter)%2;
      const note=(id,stem,n,g,pan=0,delay=0)=>hit(id,g,tune(n),pan,t+delay,lanes[stem]);
      if(tidal||forge) {
        if(forge) foundryScore(note,bar,k,chapter,drive,beastActive);
        else undertow(note,bar,k,chapter,drive,answer);
        nextNote+=15/bpm; beat++;
        continue;
      }
      const [root,third,sixth]=changes[answer ? (bar+8)%16 : bar];
      const fifth=root+7, top=root+third;
      const down=k===0||k===8, fill=bar%4===3;
      if(down||k===6||(k===11&&drive>.47)||(k===14&&fill)) {
        note('kick','pulse',0,down?.57:.4);
        note('drum','pulse',root,down?.27:.17,-.34,.016);
      }
      if(k===4||k===12) {
        note('chain','pulse',bar%2 ? -1 : 1,.232,.24);
        note('steel','pulse',-9,.107,-.51,.033);
      }
      if(k%4===2||((k&1)&&drive>.67)) {
        note('hat','pulse',pick(-3,3),k%4===2?.141:.076,k%4===2?-.43:.5);
      }
      if(fill&&k>11&&k!==14) note('drum','pulse',14-k,.23,(k-14)*.35);
      if(k%4===0||k===6||k===11||(k===14&&drive>.56)) {
        note('bass','bass',root+12+(k===11 ? 7 : 0),down?.65:.49);
        if(down) note('bass','bass',root,.37);
      }
      if(!k) {
        note('swell','strings',root,.29,-.45);
        note('swell','strings',fifth,.235,.43,.03);
        note('swell','strings',top+12,.132,.27,.011);
        note('brass','horns',root,.63,-.18);
        note('brass','horns',fifth,.38,.34,.022);
      }
      if(k%2===0||((k===3||k===9||k===15)&&drive>.76)) {
        const line=answer?countersubject:phrase;
        const d=line[((k>>1)+(bar%2 ? 3:0))&7];
        const n=root+(d===3 ? third : d===10 ? sixth : d);
        note('bow','strings',n,k%2===0?.292:.133,-.27,.008);
        if(k%4===2||k===8) note('bow','strings',n+12,.167,.38,.012);
      }
      if(!(bar%2)&&k===0) note('key','glint',answer ? top-12 : melody[bar>>1]-12,.61,.3);
      if(bar%2===1&&(k===6||k===12)) note('key','glint',k===6 ? fifth : top,.32,-.46);
      if(bar%4===2&&(k===0||k===10)) note('brass','horns',k===0 ? top+12 : fifth+12,.41,.17);
      if(chapter===2 && (k===3||k===7||k===10)) note('cog','pulse',-11,.156,k===3?.6:-.6);
      if(chapter===3 && bar%2===0 && (k===6||k===12)) note('bow','strings',top+19,.196,.52);
      if(bar===15&&k>=12) note('steel','pulse',k-20,.19,.55);
      nextNote+=15/bpm; beat++;
    }
  }
  function coda(now) {
    // Resolve the minor ostinato into major.
    const ending=(id,pitch,v,pan,at)=>hit(id==='key'?(tidal?'celesta':forge?'hammer':id):id,
      v,tune(pitch+(tidal?4:forge?2:0)),pan,now+at,music);
    ending('brass',0,.28,-.14,0);
    ending('brass',7,.147,.13,.13);
    for (const [i,n] of [0,7,12,16,19,24].entries()) {
      const at=.16+i*.155, side=i%2?.51:-.5;
      ending('key',n-12,.16,side,at);
      ending('swell',n-12,.19,side,at);
    }
    ending('swell',-12,.143,-.24,1.34);
    ending('swell',-5,.107,.31,1.38);
    ending('key',0,.146,0,1.41);
  }
  function play(name,x=0,z=0,kind) {
    if(!ac) return;
    const now=ac.currentTime;
    const gap={steam:.37,blast:.17,ignition:.33,break:.117,warning:.47,bullet:.076,land:.12,wall:.16,bell:1.2,ui:.056}[name];
    if(gap && now-(recent[name]??-10)<gap) {
      if(forge&&name==='blast'&&!blastEcho&&!sealed) {
        // Twin charges may rupture in one frame. Keep one delayed reply on the
        // far wall without stacking every individual shock front.
        hit('rupture',.181,pick(.8,1.17),Math.sign(x)*.73,now+.184,effects,.24);
        blastEcho=true;
      }
      return;
    }
    recent[name]=now;
    const remote=x!==0||z!==0;
    const out=remote ? space(effects,x,z,name==='blast'?12:7) : effects;
    const cue=(id,gain,rate=1,pan=0,delay=0,wet=.12)=>
      hit(id,gain,rate,pan,now+delay,out,wet);
    switch(name) {
      case 'start':
        for(const [node,amp] of tails) {
          set(amp,0,.018); node.stop(now+.074);
        }
        tails.clear();
        nextBoot=nextPursuit=nextBreath=nextMask=nextRail=nextClank=now;
        train=false;
        ended=false; pause(false);
        beat=0; countdown=20; nextNote=now+.091; nextSiren=now+18; nextAmbience=now+3;
        if(forge) {
          lastPaw=null; beastActive=sealed=airborne=false;
          blastIndex=0; blastEcho=false; hissTime=now+2; nextRoar=now+7;
          cue('gate',.45,.78,.19,0,.58);
          cue('vent',.19,.8,-.41,.11);
          cue('sparks',.14,1.18,.61,.22);
          break;
        }
        if(tidal) {
          stormCycle=null;
          cue('horn',.163,tune(-15),-.48,0,.79);
          cue('iron',.24,.61,.29,.03,.62);
          cue('splash',.16,.68,.14,.07);
          break;
        }
        cue('siren',.091,.97,-.45,.19,.74);
        cue('steel',.21,.52,.33,.07,.54);
        if(now-(recent.bell??-10)>1.2) play('bell');
        break;
      case 'bell':
        cue('bell',.58,1,-.22,0,.85); cue('bell',.32,.75,.37,1.41,.84); break;
      case 'jump':
        cue('coat',.244,1.18,.2); cue('step0',.147,1.09,-.2,0,.04); break;
      case 'kick':
        cue('step2',.32,.83,-.22); cue('ring',.21,1.26,.18,.024,.32);
        cue('coat',.237,1.3,.21,.016); break;
      case 'land':
        cue('step2',.48,.78,.06); cue('bolt',.134,.67,-.21,.045);
        cue('coat',.17,.98,-.24,.06);
        if(tidal) cue('splash',.178,pick(.67,.91),.34,.012,.21);
        else if(Math.random()<.58) cue('glass',.043,.65,.4,.078);
        break;
      case 'slide':
        cue('coat',.31,.66); cue('steel',.09,.36,.34,.027); cue('gas',.087,1.37,-.22); break;
      case 'wall':
        cue('iron',.3,1.17,0); cue('steel',.13,.72,.16,.063);
        cue('coat',.18,.8,-.35); break;
      case 'climb':
      case 'vault':
        cue('step1',.23,1.24,-.24); cue('step0',.27,1.15,.35,.12);
        cue('bolt',.14,1.23,.32,.18); cue('coat',.24,.92); break;
      case 'dash':
        cue('bolt',.27,1.33,.39); cue('flare',.39,.84,.14,.013,.33);
        hit('gas',.18,.95,.77,now+.033,out,.21,true); cue('kick',.29,.78,0,.013); break;
      case 'hook':
        cue('shot',.24,.84,.36,0,.44); cue('spool',.198,.95,.28,.026);
        cue('steel',.267,1.19,0,.154,.73); cue('gas',.131,1.22,-.31,.033); break;
      case 'release':
        cue('bolt',.24,.84,-.32); cue('spool',.085,1.73,.2,.033); cue('coat',.117,1.4); break;
      case 'catch':
        cue('iron',.62,.72,0,0,.3); cue('steel',.24,.49,.17,.03,.49);
        cue('gas',.261,.68,-.21,.08); cue('brass',.38,1.06,0,0,.48); break;
      case 'fall':
        if(tidal&&kind==='water'){
          cue('splash',.79,.57,-.2,0,.55);cue('splash',.58,.74,.45,.081,.46);
        }
        hit('coat',.35,.45,-.49,now,out,.3,true); cue('spool',.17,.51,.24,.18);
        cue('drum',.33,.57,0,.3,.55); break;
      case 'hit':
        cue('iron',.36,.71); cue('glass',.178,.43,0,.025,.45); break;
      case 'respawn':
        if(forge) {
          sealed=airborne=false; lastPaw=null; nextRoar=now+4;
          set(score,1,.18);
        }
        countdown=20; cue('spool',.096,1.3,-.28); cue('bolt',.213,.85,.29,.13); break;
      case 'act':
        if(forge) {
          cue('gate',.21,1.07,.35,0,.57); cue('hammer',.15,.56,-.37,.13,.43); break;
        }
        if(tidal) {
          cue('horn',.133,tune(-8),-.32,0,.56);
          cue('ring',.17,tune(4),.32,.098,.61);
          break;
        }
        cue('bell',.25,.75,.38,.1,.6); cue('ring',.134,.75,-.31,.3,.3); break;
      case 'intercept':
        cue('iron',.41,.8,0,0,.45); cue('gas',.24,.68,0,.16,.29);
        cue('steel',.37,.77,0,.54,.31); break;
      case 'checkpoint':
        cue('bolt',.133,1.12,.21); cue('key',.128,.75,-.27,.03,.46);
        cue('key',.111,1,.22,.171,.52); break;
      case 'win':
        // The escape cadence follows the blast wave after liftoff.
        if(forge) break;
        ended=true; set(score,0,.14); set(musicRoom,0,.14); set(effects,0,.22);
        hit('horn',.215,tune(tidal?-3:-7),.24,now+.3,ui,.7);
        hit('bell',.31,tidal?tune(4):1,-.24,now,ui,.8);break;
      case 'launchPort':
      case 'launchStarboard':
        hit('shot',.41,.72,.54,now,ui,.31);
        hit('gas',.5,.66,.44,now+.02,ui,.14);
        hit('whip',.42,.67,-.13,now+.48,ui,.32);break;
      case 'breakup':
        hit('blast',.56,.57,-.39,now,ui,.54);break;
      case 'struck':
        hit('blast',.57,1.32,-.24,now,ui,.5);
        hit('steel',.37,.61,-.26,now+.08,ui,.36);break;
      case 'down':
        hit('blast',.85,.76,-.17,now,ui,.62);
        hit('rubble',.46,.61,-.33,now+.19,ui,.42);
        hit('glass',.26,.6,-.3,now+.44,ui,.41);
        hit('blast',.39,.79,-.41,now+.71,ui,.46);
        coda(now+.87);break;
      // Mirror the response in pitch: jump on the rising chirp, duck on the fall.
      case 'wasp':
        cue('coil',.31,1.21); cue('coil',.287,1.53,0,.28);
        cue('spool',.121,1.39,0,.067); break;
      case 'sentry':
        cue('reverseCoil',.31,1.17); cue('reverseCoil',.294,.89,0,.262);
        cue('bolt',.221,.79,0,.038); break;
      case 'ram':
        cue('ram',.28,1); cue('iron',.289,.82); cue('iron',.222,.69,0,.272);
        cue('gas',.139,1.61,0,.091); break;
      case 'discharge':
        if(kind==='ram') {
          cue('flare',.313,.67); cue('steel',.19,.47,0,.067);
          cue('iron',.29,.71,0,.231); cue('iron',.21,.8,0,.428);
        } else {
          cue('arc',.333,kind==='wasp'?1.19:.82);
          cue('shot',.16,1.44,0,.013);
        }
        break;
      case 'coupling':
        cue('celesta',.25,.75,-.26,.06);cue('celesta',.19,1.125,.26,.15);cue('celesta',.16,1.5,0,.27);break;
      case 'dodge':
        hit('coat',.207,1.29,-Math.sign(x)*.62,now,effects,.075,true); break;
      case 'warning':
        for(let i=0;i<3;i++) hit('warn',.21,1+.086*i,0,now+i*.18,effects,.13);
        cue('steel',.136,.52,0,.06,.52); break;
      case 'bullet': {
        const side=x===0 ? Math.sign(pick(-1,1)) : Math.sign(x);
        cue('shot',.42,pick(.82,1.09),0,0,.75);
        hit('whip',.22,pick(.86,1.19),side*.94,now+.017,effects,.44,true);
        hit('steel',.113,1.71,-side*.61,now+.29,effects,.63);
        break;
      }
      case 'blast':
        if(forge) {
          if(sealed) break;
          blastEcho=false;
          const rate=pick(.7,1.15), side=x?Math.sign(x):blastIndex%2?1:-1;
          const level=beastActive?.29:.44;
          cue(blastIndex%2?'blast':'rupture',level,rate,0,0,.33);
          if(blastIndex%3===0) cue('blast',level*.63,rate*.84,0,.138,.28);
          cue('rubble',.165,pick(.62,1.29),0,pick(.122,.265),.19);
          hit('sparks',.177,pick(.77,1.38),side*.82,now+pick(.078,.31),effects,.093,true);
          blastIndex++;
          break;
        }
        cue('blast',.69,pick(.85,1.13),0,0,.75); cue('rubble',.27,.95,-.39,.19,.49);
        cue('glass',.16,.56,.58,.34,.53); break;
      case 'ignition':
        cue('bolt',.19,.73); cue('vent',.31,1.24,0,.04,.29);
        cue('sparks',.208,1.18,0,.12,.18); break;
      case 'alarm':
        cue('gate',.27,.74); cue('warn',.196,.48,-.34,.06,.43);
        cue('warn',.17,.53,.35,.35,.47); break;
      case 'brake':
        cue('stomp',.38,.81);cue('skid',.29,.75);cue('vent',.4,1.09,.24,.05,.29);break;
      case 'roar':
        nextRoar=now+6;
        cue('bellow',.49,1,0,0,.44); cue('gate',.26,.58,.23,.12,.29);
        cue('bellow',.163,.74,-.38,.157,.19); break;
      case 'lock':
        nextRoar=max(nextRoar,now+2.34);
        if(kind==='laser') {
          cue('rayCharge',.25,1,0,0,.33);
          cue('bolt',.2,1.28);
        }else if(kind==='gun'){
          for(let i=0;i<3;i++)cue('warn',.113,1.73,0,i*.149);
          cue('chain',.215,1.18);
        }else{
          cue('load',.28,.88,0,0,.19);cue('warn',.142,.62);
        }
        break;
      case 'launch':
        cue('rocket',.32,1,-.53,0,.19);
        cue('rocket',.31,1.03,.53,.031,.24);
        cue('iron',.25,.76);break;
      case 'bombed':
        cue('rupture',.47,.91,0,0,.26);
        cue('rubble',.34,.73,.12,.054);
        cue('steel',.19,.53,.36,.18);
        cue('glass',.18,.81,-.48,.074);break;
      case 'burst':
        cue('cartridge',.67,pick(.94,1.06),0,0,.15);
        hit('cartridge',.17,1.74,-Math.sign(x)*.55,now+.32,effects,.13,true);
        break;
      case 'laserFire':
        cue('ray',.39,1,0,0,.29);cue('flare',.21,.69,0,.06,.31);
        break;
      case 'clamp':
        cue('bellow',.38,.86);cue('chain',.26,.55,.27);cue('gate',.33,.89,0,.52,.38);
        break;
      case 'underpass':
        cue('stomp',.52,.76,0,0,.28);cue('gate',.47,.7);
        hit('vent',.39,.8,.73,now+.041,effects,.24,true);
        cue('gas',.24,1.1,-.12,.19);break;
      case 'exit':
        cue('horn',.27,.91,0,0,.42);cue('chain',.18,.71,.3);break;
      case 'board':
        set(score,0,.46);set(effects,0,.7);ended=true;
        hit('gate',.39,.57,0,now,ui,.34);
        hit('vent',.3,.65,-.41,now+.21,ui,.36);
        hit('horn',.29,.79,.12,now+.15,ui,.53);break;
      case 'devour':
        cue('bellow',.49,1.36,0,0,.28);
        cue('gate',.37,.92,-.27,.169); cue('rupture',.37,.63,.19,.28);
        set(score,.09,.057); break;
      case 'meltdown':
        sealed=true
        hit('firestorm',.74,1,0,now,ui,.35);
        hit('rupture',.47,.7,0,now+.015,ui,.29);
        for(let j=0;j<5;j++) {
          const pan=(j%2?.72:-.72)
          hit('blast',.24,.67+.12*j,pan,now+.23+j*.295,ui,.32);
          hit('rubble',.16,.8,-pan,now+.352+j*.31,ui,.2);
        }
        break;
      case 'shockwave':
        hit('stomp',.49,.57,0,now,ui,.41);
        hit('firestorm',.43,1.26,-.25,now+.034,ui,.24);
        hit('glass',.16,.6,.61,now+.19,ui,.23);
        coda(now+1.24);break;
      case 'steam':
        cue('gas',.251,pick(.81,1.17),0,.03,.41); cue('bolt',.19,.76); break;
      case 'break':
        cue('rubble',.34,pick(.83,1.18),0,0,.54); cue('steel',.29,pick(.43,.87),0,.02,.61);
        cue('iron',.23,.62,0,.071); break;
      case 'ui':
        hit('bolt',.12,1.41,.17,now,ui); hit('key',.058,1.51,-.22,now+.011,ui,.19); break;
    }
  }
  function weather(p,run,sceneTime,now) {
    const hall=clamp(min(p.s-437,942-p.s)/46);
    const canal=clamp((535-p.s)/77);
    const dock=clamp((p.s-1350)/70);
    const wet=(1-.78*hall)*(.061+.018*run+.014*dock);
    set(loops.rainL.gain,wet,.34);
    set(loops.rainR.gain,wet*.94,.35);
    set(loops.water.gain,.019+.137*canal+.08*dock,.44);
    set(loops.rotor.gain,.152*hall,.41);
    // The flash uses the render clock. Two strikes, 220ms apart, reach the player later.
    const cycle=Math.floor((sceneTime-.65)/12.4);
    if(stormCycle!==null && cycle>stormCycle) {
      const rate=pick(.87,1.14), gain=.47-.19*hall;
      hit('thunder',gain,rate,.28,now,effects,.083);
      hit('thunder',gain*.51,rate*.79,-.52,now+.36,effects,.069);
    }
    stormCycle=cycle;
  }
  function underground(p,now,boss) {
    const furnace=clamp((463-p.s)/43), shaft=clamp(min(p.s-430,928-p.s)/49);
    const core=clamp(min(p.s-875,1380-p.s)/52), vault=clamp((p.s-1320)/60);
    set(roomSend,.43+.28*shaft+.12*core-.06*vault,.34);
    set(reflection,.13+.06*shaft+.12*vault,.29);
    set(loops.fire.gain,.024+.128*furnace+.041*vault,.43);
    set(loops.fireR.gain,.017+.086*furnace+.032*vault,.51);
    set(loops.core.gain,.117*core,.46);
    if(now>=hissTime) {
      if(furnace>.4) hit('sparks',.094,pick(.73,1.43),pick(-.93,.93),now,effects,.29);
      if(shaft>.4) {
        const pan=pick(-.71,.71);
        hit('vent',.129,.92,pan,now,effects,.22);
        hit('stomp',.177,.69,-pan,now+.31,effects,.46);
        hit('gate',.119,.77,-pan,now+.362,effects,.33);
      }
      if(core>.4) hit('arc',.16,pick(.55,1.21),pick(-.84,.84),now,effects,.28);
      hissTime=now+(shaft>.4?1.58:pick(1.53,3.22));
    }
    if(!beastActive||p.dead) {
      lastPaw=null; airborne=false;
      return;
    }
    const threat=clamp(boss.threat||0), yaw=p.yaw||0;
    const dx=(boss.x||0)-(p.x||0), dz=Number.isFinite(boss.s)?p.s-boss.s:21-11*threat;
    monster.positionX.setTargetAtTime(dx*Math.cos(yaw)+dz*sin(yaw),now,.043);
    monster.positionY.setTargetAtTime((boss.y||0)+2.4-(p.y||0),now,.043);
    monster.positionZ.setTargetAtTime(dz*Math.cos(yaw)-dx*sin(yaw),now,.043);
    if(boss.phase==='under') {
      if(!airborne) {
        hit('gate',.21,.69,0,now,monster,.16);
        hit('flare',.33,.53,0,now,monster,.24);
        hit('vent',.21,.64,0,now+.34,monster,.14);
      }
      airborne=true; lastPaw=null;
      return;
    }
    airborne=false;
    // Four foot plants per 24 m. Quantize by distance, never wall time, so a
    // rear foot lands 2 m after the opposite forefoot even when the beast speeds up.
    const stride=boss.stride||0;
    const paw=Math.floor(stride/12)*2+(stride%12>=2?1:0);
    if(lastPaw!==null&&paw!==lastPaw) {
      const back=paw%2, pan=(paw%4===1||paw%4===2)?.36:-.36;
      const weight=(back?.21:.34)*(1+.51*threat);
      hit('stomp',weight,back?.94:.76,pan,now,monster,.19);
      hit(back?'iron':'steel',.15+.04*threat,pick(.41,.56),pan,now+.041,monster,.16);
      if(!back) hit('vent',.104,.84,-pan,now+.104,monster,.063);
    }
    lastPaw=paw;
    if(now>=nextRoar) {
      hit('bellow',.17+.15*threat,pick(.83,1.22),0,now,monster,.27);
      nextRoar=now+pick(4.6,7.36);
    }
  }
  function update(p,t,dt,sceneTime=t,boss) {
    if(!ac||paused||ended||sealed||ac.state!=='running') return;
    const chasing=!!(forge&&boss?.active);
    if(chasing!==beastActive) {
      beastActive=chasing;
      if(chasing) { beat=0; nextRoar=ac.currentTime+5; }
    }
    const now=ac.currentTime, run=clamp(p.speed/12), danger=clamp((chasing?boss.threat:p.threat)||0);
    const riding=!forge&&p.train, x=p.hunterX??0,z=p.hunterZ??12;
    const gait=riding&&Number.isFinite(p.vs)?clamp(Math.hypot(p.vx||0,p.vs-9)/12):run;
    const moving=gait>.08&&(p.ground||p.wall)&&p.slide<.1&&!p.dead;
    conduct(p,run,danger);
    if(tidal) weather(p,run,sceneTime,now);
    if(forge) underground(p,now,boss);
    if(!forge&&p.depart&&!p.dead) {
      const left=Math.ceil(p.depart-t);
      if(left<countdown) {
        if(left===19) hit('horn',.18,1.09,.26,now,effects,.64);
        else if(left>0&&left<7) hit('ring',.12,1.5,0,now,effects,.41);
        countdown=left;
      }
    }
    set(loops.wind.gain,forge?.019+.069*run:.064+.091*run,.17);
    set(loops.air.gain,forge?.014+.059*run:.043+.094*run,.28);
    loops.wind.node.playbackRate.setTargetAtTime(.72+.42*run+.13*(riding?1:0),now,.26);
    set(loops.engine.gain,forge?0:riding?.23:p.act===2?.077:.012,.33);
    set(loops.mill.gain,p.act===1?.18:.089,.32);
    set(loops.slide.gain,.19*(p.slide||0)*(run+.16),.061);
    hunter.positionX.setTargetAtTime(x,now,.036); hunter.positionZ.setTargetAtTime(z,now,.036);
    if(moving && now>=nextBoot) {
      const side=p.wall||(++step%2?1:-1), at=side*(p.wall?.52:.18);
      const rate=pick(.92,1.13);
      hit('step'+(step%3),.167+gait*.098,rate,at,now,effects,.086);
      if(tidal&&!p.wall&&p.act!==1) hit('splash',.037+run*.042,pick(.82,1.38),at,now+.026,effects,.13);
      if(p.act||p.wall) {
        hit('steel',.052+run*.024,pick(.76,1.06),at,now+.014,effects,.14);
        hit('bolt',.046,.95,at,now+.061);
      } else if(step%3===1) hit('glass',.03,pick(.69,1.04),at,now+.044);
      nextBoot=now+max(.178,.41-.211*gait);
    }
    if(now>=nextPursuit&&!p.dead&&!chasing) {
      const heavy=ironStep++%2===0;
      hit('iron',(.137+.181*danger)*(heavy?1:.78),pick(.88,.95)+(heavy?0:.16),0,now,hunter,.071);
      hit(heavy?'ring':'bolt',.073+.043*danger,heavy?1.53:.71,0,now+.051,hunter,.041);
      nextPursuit=now+.268-danger*.051+pick(-.013,.013);
    }
    if(now>=nextMask&&!chasing) {
      hit('breath',.064+.124*danger,.76,0,now,hunter);
      hit('gas',.057+.065*danger,pick(.7,.82),0,now+.51,hunter);
      nextMask=now+1.86-.43*danger;
    }
    if(now>=nextBreath) {
      hit('breath',.021+.064*run+.035*danger,pick(.92,1.13),-.04,now);
      nextBreath=now+1.82-.43*run-.31*danger;
    }
    if(riding&&!train) hit('horn',.179,1,-.39,now,effects,.63);
    train=riding;
    if(riding&&now>=nextRail) {
      hit('iron',.132,.59,-.4,now,effects,.21);
      hit('iron',.106,.62,.42,now+.122,effects,.21);
      nextRail=now+.408;
    }
    if(p.act===1 && now>=nextClank) {
      const pan=pick(-.71,.71);
      hit('cog',.14,.54,pan,now,effects,.32);
      hit('steel',.095,.37,pan,now+.083,effects,.53);
      nextClank=now+.51;
    }
    if(now>=nextAmbience&&!chasing) {
      const pan=pick(-.91,.91);
      hit('gas',.088,pick(.6,.91),pan,now,effects,.66);
      hit('steel',.079,pick(.39,.6),pan,now+.081,effects,.68);
      nextAmbience=now+pick(3.46,6.43);
    }
    if(now>=nextSiren&&!forge) {
      hit(p.act===2?'horn':'siren',.09,pick(.84,1.07),pick(-.91,.91),now,effects,.67);
      nextSiren=now+pick(16,27);
    }
  }
  return {start,setLevel,setVolume,play,pause,update,monitor};
}
