// "Maw" — dry samples, triggered machinery and the four movements of the furnace.
const {max,min,abs,tanh,exp,pow}=Math;
export function forgeSounds({add,band,bend,pulse,noise,osc,modes}) {
  // Hot blast furnace and sporadic close slag pops.
  const fire=band(62,610),draft=band(238,2610),hiss=band(1430,7100);
  let spark=0;
  add('furnace',4.23,t=>{
    spark=noise()>.9994?.21+.08*noise():spark*.994;
    return (1+.21*osc(.791*t)+.16*osc(1.93*t))*(fire()+.27*draft())+hiss()*(spark+.029);
  },true);
  const discharge=band(150,8500);
  let crack=0;
  add('sparks',1.18,t=>{
    crack=noise()>.994?.67+.29*noise():crack*.972;
    return (discharge()*(.19+crack)+crack*.32*osc(t*3164))*
      (pulse(t,.006,.026,.051)+pulse(t-.041,.024,.31,.26));
  });
  const core=band(59,440);
  add('reactor',3.21,t=>{
    const a=41.204*t+.04*osc(2.26*t);
    const hum=.51*osc(a)+.33*osc(a*2.005)+.23*osc(a*3)+.12*osc(a*11+.14*osc(a));
    return hum*(.74+.18*osc(1.27*t))+.84*core();
  },true);
  const steam=band(380,4400),hot=band(67,810);
  add('vent',1.08,t=>steam()*pulse(t,.01,.04,.155)+.86*hot()*pulse(t-.058,.15,.34,.19)+
    .17*bend(t,239,221,8)*pulse(t,.02,.11,.066));
  modes('gate',2.63,92.54,[[1,.8,.37],[1.49,.71,.29],[2.34,.6,.46],[3.71,.37,.36],
    [6.33,.19,.21],[8.37,.21,.17],[10.7,.11,.11]],.88);
  // Progressive plate failure: front shock, buckling metal and delayed fragments.
  const metal=band(140,2670), shock=band(32,352), frag=band(930,8550);
  add('rupture',2.25,t=>{
    const snap=exp(-t*34)+.81*exp(-abs(t-.089)*76)+.45*exp(-abs(t-.192)*39);
    return tanh(1.87*metal()*snap+.28*frag()*snap+3.13*shock()*pulse(t,.016,.089,.31)+
      .52*bend(t,35,154,35)*exp(-t*6.1)+.23*bend(t,87,173,14)*exp(-t*7.7));
  });
  const claws=band(140,1670),sub=band(30,188);
  add('stomp',.97,t=>tanh(.8*bend(t,42,99,38)*exp(-t*8)+.47*osc(t*84)*exp(-t*10)+
    sub()*3.75*exp(-t*5.3)+claws()*1.56*(exp(-t*36)+.4*exp(-abs(t-.071)*72))));
  // Slowing cross-modulated glottal voices and turbulent exhaust through a steel throat.
  const throat=band(104,1160), snort=band(550,3490);
  add('bellow',2.79,t=>{
    const phase=t*34-42*exp(-1.38*t)+5.3*exp(-10*t)+.058*osc(10.17*t)+.61*osc(.79*t);
    const r=throat(), a=phase+.063*osc(phase*.51)+r*.018;
    const power=pulse(t,.097,.84,.49)*(.84+.12*osc(15.23*t)+.094*osc(5.2*t));
    const jaw=.71*osc(a)+.78*osc(a*2.006)+.56*osc(a*3.04)+.38*osc(a*5.11);
    const grind=.47*osc(a*7.17+.14*osc(a*.61))+.29*osc(a*12.15);
    return tanh(jaw+grind+1.53*r+snort()*.218)*power+
      .38*bend(t,33,38,3.6)*pulse(t,.055,.43,.61);
  });
  const strain=band(153,3410);
  add('load',.79,t=>{
    const a=104*t+194*t*t;
    return (osc(a)+.49*osc(a*2.019)+.27*osc(a*3.011)+strain()*1.36)*
      (.73+.24*osc(19*t))*pulse(t,.29,.54,.043);
  });
  // The three weapons occupy different registers. The warning and the
  // travelling sound of a weapon are distinct so their timing can vary.
  const dart=band(530,6620),snap=band(96,790)
  add('cartridge',.34,t=>tanh(.79*bend(t,156,377,86)*exp(-42*t)+
    1.14*dart()*exp(-49*t)+1.75*snap()*exp(-14*t)+.28*osc(1012*t)*exp(-68*t)));
  const air=band(246,3540),fuel=band(67,730)
  add('rocket',1.25,t=>{
    const peak=.18+1.26*t*t
    return pulse(t,.044,.84,.072)*(tanh(fuel()*3)*.65+air()*peak+
      .25*osc(t*490+277*t*t+1.3*osc(52*t))+.24*bend(t,123,540,5));
  })
  add('rayCharge',.96,t=>{
    const a=171*t+257*t*t+87*t*t*t
    return (osc(a)+.6*osc(a*1.512)+.44*osc(a*1.023))*(.13+t)*pulse(t,.097,.86,.04);
  })
  const arcJet=band(850,4400)
  add('ray',1.1,t=>pulse(t,.011,.29,.107)*(arcJet()+.4*osc(93*t)+
    tanh(1.7*bend(t,132,1610,6.5)+.69*bend(t,126,1100,7.35))));
  const low=band(21,163),wash=band(119,1764)
  add('firestorm',5.1,t=>{
    const p=1+.34*osc(.85*t)+.22*osc(3.19*t)
    return pulse(t,.011,.61,1.14)*(tanh(low()*5.37*p)+
      wash()*(.82*exp(-.9*t)+.16)+.45*bend(t,30,115,9)*exp(-1.42*t));
  })
  // A distorted bass pulse and singing forged bar for the ostinato.
  add('grind',.67,t=>{
    const a=73.416*t+.23*exp(-51*t);
    return tanh(1.18*osc(a)+.72*osc(a*1.497)+.49*osc(a*2.02)+
      .24*osc(a*5)*exp(-t*12))*pulse(t,.009,.063,.088);
  });
  modes('hammer',1.37,293.66,[[1,.71,.24],[1.003,.52,.26],[2.015,.57,.15],
    [2.983,.19,.13],[5.25,.23,.045],[6.1,.16,.043]],.23);
}

const roots=[2,2,-2,-2,7,5,3,3,2,3,-2,7,2,3,-3,-3];
const maw=[2,2,3,2,2,-2,3,-3];
const line=[0,12,7,0,12,7,0,7], chase=[0,0,12,0,7,0,12,7];
export const forgeTempo=[149,155,161,171];

// E Phrygian pedal with split percussion in the shaft. A flat second announces the beast.
export function foundryScore(note,bar,k,chapter,drive,boss) {
  const root=boss?maw[bar%8]:roots[bar];
  const third=root+([2,7].includes(root)?3:4), fifth=root+7;
  const n=k%8, down=n===0;
  if(!k) {
    note('swell','strings',root,.27,-.41);
    note('swell','strings',third,.21,.47,.029);
    note('brass','horns',root,boss?.77:.57,.17);
    note('brass','horns',fifth,.4,-.31,.036);
  }
  if(down||k===5||k===13||n===3&&boss) {
    note('kick','pulse',-1,down?.53:.36);
    note('drum','pulse',-4,down?.38:.27,-.37,.024);
    note('bass','bass',root,down?.54:.37);
  }
  if(n===4||chapter===1&&n===7) {
    note('chain','pulse',-2,.24,.37);
    note('steel','pulse',-9,.142,-.56,.032);
  }
  if(k%2===0) {
    const v=root+(boss?chase:line)[(k>>1)+(bar%2)*3&7];
    note('bow','strings',v,.278,-.35);
    if(chapter>=2||n===0) note('bow','strings',v+12,.151,.39,.021);
    if(n!==4||boss) note('grind','bass',n===6?fifth:root,.379);
  }
  if(k%4===2||k%2===1&&drive>.72) note('hat','pulse',k%4===2?-3:1,k%2?.059:.12,k%2?.55:-.52);
  if(k===0||k===6||k===11||chapter===1&&n===2){
    const tone=k===0?root+12:k===6?third:fifth;
    note('hammer','glint',tone,.51,n===0?-.46:.43);
    if(chapter===2||boss) note('hammer','glint',tone+12,.22,-.38,.13);
    if(boss) note('brass','horns',tone,.43,.48);
  }
  if(boss&&n===7) note('grind','bass',root+12,.23,-.3);
  if((boss||bar%4===3)&&k>12) note('drum','pulse',k-14,.21,(k-14)*.51);
}
