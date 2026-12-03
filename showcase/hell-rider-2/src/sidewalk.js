// Box dimensions and offsets are in metres, relative to the existing walking rig.
// Each routine describes the pace and a recurring action between walking stretches.
const paper = '#efe6cc', teal = '#518e90', red = '#be6758', wood = '#ae845d',
  navy = '#48566b', metal = '#a6bab9', yellow = '#e0b364', green = '#789467';

export const sidewalkPeople = [
  // id, label, preferred stages, body, width, depth, activity, walk seconds,
  // activity seconds, walk speed multiplier, active speed multiplier, prop boxes
  ['tea-carrier','手搖飲客','235','adult',.59,.49,'sip',4,1.8,.96,.18,[
    [.22,1.22,.14,.13,.19,.13,teal],[.22,1.33,.14,.15,.035,.15,paper],[.23,1.41,.15,.019,.15,.02,red]]],
  ['breakfast-tray','送早餐店員','13','adult',.72,.65,'balance',3.5,2.4,1.1,.53,[
    [0,.99,.25,.54,.035,.32,wood],[-.1,1.08,.27,.14,.16,.14,paper],[.13,1.045,.26,.18,.08,.15,yellow]]],
  ['phone-commuter','看手機通勤族','256','adult',.54,.52,'scroll',4.3,2.7,1.15,.26,[
    [.18,1.18,.17,.11,.19,.035,navy],[.18,1.18,.191,.085,.145,.012,teal],[.17,.76,-.07,.13,.23,.19,wood]]],
  ['bus-pass','持卡等車乘客','246','adult',.54,.5,'lookForBus',3,4,.96,0,[
    [.22,1.12,.15,.13,.09,.025,paper],[.23,1.12,.166,.06,.05,.01,teal],[0,1,-.18,.26,.28,.16,red]]],
  ['broom','騎樓清掃員','123','adult',.69,.68,'sweep',2,3.4,.75,.09,[
    [.29,.66,.15,.035,1.18,.035,wood],[.29,.12,.15,.27,.16,.1,yellow],[.29,.21,.15,.24,.05,.1,red]]],
  ['cane','拄杖散步長者','124','short',.61,.48,'plantCane',1.9,1,.64,.1,[
    [.25,.46,.09,.045,.84,.045,wood],[.22,.89,.09,.14,.05,.06,wood],[.25,.05,.09,.07,.08,.07,navy]]],
  ['postbag','投遞郵件人員','125','adult',.66,.55,'deliver',3,1.8,1.25,0,[
    [-.2,.85,-.05,.24,.33,.27,green],[.21,1.09,.14,.22,.14,.04,paper],[0,1.69,.035,.3,.07,.3,green]]],
  ['bouquet','花束取貨客','235','adult',.63,.62,'smellFlowers',4.4,1.7,.9,0,[
    [.16,1.1,.18,.16,.28,.14,green],[.13,1.27,.17,.18,.12,.13,red],[.24,1.3,.19,.13,.13,.14,yellow]]],
  ['guitar-case','背吉他街頭樂手','35','tall',.64,.59,'keepBeat',2.8,2.4,1,.45,[
    [-.08,1.04,-.23,.34,.43,.16,wood],[-.08,1.49,-.23,.1,.56,.12,wood],[-.08,1.78,-.23,.15,.14,.14,navy]]],
  ['map-reader','攤開地圖的旅客','235','adult',.66,.62,'orientMap',3.2,3.3,.87,0,[
    [0,1.14,.21,.42,.24,.025,paper],[.08,1.14,.23,.035,.23,.018,teal],[-.09,1.16,.23,.11,.055,.018,green]]],
  ['fish-crate','搬魚箱攤商','13','adult',.72,.75,'lowerCrate',2.7,1.6,.83,0,[
    [0,.86,.26,.54,.24,.32,teal],[0,.99,.26,.57,.045,.34,paper],[.08,1.02,.25,.18,.045,.07,metal]]],
  ['helmet-bag','提安全帽騎士','256','adult',.7,.52,'checkHelmet',3.6,1.5,1.17,.16,[
    [.29,.72,.03,.27,.24,.26,red],[.29,.74,.17,.22,.09,.04,navy],[.29,.86,.03,.19,.04,.21,red]]],
  ['clipboard','抄表員','246','tall',.56,.54,'takeReading',2.6,2.9,1,0,[
    [.17,1.12,.18,.2,.25,.04,wood],[.17,1.12,.208,.16,.2,.02,paper],[.17,1.24,.22,.09,.04,.02,metal]]],
  ['pennant','舉旗導覽員','23','adult',.66,.5,'signalGroup',3.8,2.4,.86,.13,[
    [.23,1.36,.08,.03,1.12,.03,wood],[.36,1.81,.08,.26,.19,.025,yellow],[.47,1.83,.08,.11,.13,.03,red]]],
  ['rice-sack','扛米送貨員','136','tall',.72,.63,'shiftLoad',3,1,.85,.3,[
    [-.15,1.43,-.02,.34,.28,.48,paper],[-.15,1.48,-.24,.22,.15,.1,wood],[-.15,1.56,-.02,.27,.04,.1,red]]],
  ['running-belt','河濱練跑者','125','tall',.52,.48,'intervalRun',2.7,3.5,.92,1.98,[
    [0,1.58,.04,.28,.05,.23,teal],[0,.87,0,.37,.09,.25,navy],[.16,.94,.07,.07,.19,.08,yellow]]],
  ['newspaper','讀報長者','12','adult',.67,.56,'turnPage',2.4,3,.69,.07,[
    [0,1.17,.2,.48,.29,.035,paper],[-.11,1.22,.224,.15,.09,.012,navy],[.12,1.16,.224,.16,.025,.012,metal]]],
  ['lantern','提燈逛街小孩','3','short',.58,.5,'skip',2.2,1.6,1.13,1.42,[
    [.22,.79,.09,.027,.29,.027,wood],[.22,.59,.09,.19,.2,.17,red],[.22,.45,.09,.045,.1,.05,yellow]]],
  ['rain-boots','穿雨靴的學生','4','short',.56,.52,'stepOver',2.8,1.1,.95,1.35,[
    [0,1.65,.035,.32,.08,.32,yellow],[0,1.55,-.09,.33,.16,.19,yellow],[0,1,-.18,.27,.32,.17,teal]]],
  ['thermos','帶保溫壺散步客','145','adult',.56,.5,'stretch',4.7,2.6,.78,0,[
    [.24,.92,.08,.105,.29,.11,metal],[.24,1.09,.08,.11,.06,.12,navy],[.31,.97,.08,.045,.13,.04,teal]]],
].map(([id,name,routes,frame,width,length,action,walk,active,pace,activePace,boxes]) =>
  ({id: 'pavement-' + id,name,routes,frame,width,length,action,walk,active,pace,activePace,boxes}));

export const sidewalkById = new Map(sidewalkPeople.map(p => [p.id,p]));

// Body tilt, turn towards the shop (positive) or kerb (negative), vertical offset.
// A stationary action also stops the independent leg walk cycle.
export function sidewalkPose(action, t) {
  const wave = Math.sin(t * 4);
  switch (action) {
    case 'sip': return [-.11, .1, 0];
    case 'balance': return [.07, wave * .16, -.02];
    case 'scroll': return [.19, -.08, 0];
    case 'lookForBus': return [0, -.98 + wave * .3, 0];
    case 'sweep': return [.16, wave * .63, -.055];
    case 'plantCane': return [.09, .14, -.05];
    case 'deliver': return [.13, 1.18, -.035];
    case 'smellFlowers': return [.2, .28, -.055];
    case 'keepBeat': return [wave * .08, .2, Math.abs(wave) * .04];
    case 'orientMap': return [.07, Math.sin(t * 1.8) * .87, 0];
    case 'lowerCrate': return [.27, .15, -.16];
    case 'checkHelmet': return [.16, -.42, -.025];
    case 'takeReading': return [.12, .88, -.08];
    case 'signalGroup': return [-.06, 1.75 + wave * .18, 0];
    case 'shiftLoad': return [-.09, wave * .32, -.06];
    case 'intervalRun': return [.16, 0, .04 * Math.abs(wave)];
    case 'turnPage': return [.1, .22 + wave * .13, 0];
    case 'skip': return [-.06, 0, .12 * Math.abs(Math.sin(6*t))];
    case 'stepOver': return [.07, .14, .095 * Math.abs(wave)];
    case 'stretch': return [-.13, wave * .52, .025];
    case 'retrieve': return [.46, .08, -.23];
    case 'chaseBus': return [.17, -.25, 0];
    default: return null;
  }
}
