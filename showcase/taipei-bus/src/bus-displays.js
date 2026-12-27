import * as T from 'three'

const TAU = Math.PI * 2
const white = '#e1ebed'
const amber = '#ffb037'
const ice = '#74ebf6'
const green = '#7aefab'
const red = '#ff5648'
function panel(w, h, live=false) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  // Decals, backlit buttons and the LED destination matrix share an atlas,
  // but only the parts with a light source should emit through the glass.
  const mat = new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,roughness:live?.26:.43})
  mat.userData.panel=true
  mat.customProgramCacheKey=()=>live?'live-gauges':'markings'
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      ${live?`
        diffuseColor.rgb*=.085;
        totalEmissiveRadiance*=1.19;
      `:`
        vec2 atlas=vec2(vMapUv.x,1.-vMapUv.y)*2048.;
        bool destination=atlas.y<212. && atlas.x<1550.;
        bool backlit=(atlas.y>1030. && atlas.y<1340. && atlas.x<1160.)
          || (atlas.y>480. && atlas.y<880. && atlas.x<1300.);
        float lit=destination?1.91:backlit?.69:.165;
        totalEmissiveRadiance*=lit;
        diffuseColor.rgb*=destination?.035:backlit?.4:.82;
      `}
    `)
  }
  function rect(x,y,width,height,color) {
    ctx.fillStyle = color
    ctx.fillRect(x,y,width,height)
  }
  function label(str,x,y,px,color=white,align='center',weight=600,maxWidth=w) {
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    ctx.fillStyle = color
    ctx.font = weight + ' ' + px + 'px "Helvetica Neue", "PingFang TC", Arial, sans-serif'
    ctx.fillText(str,x,y,maxWidth)
  }
  function face(x,y,width,height) {
    return (sx,sy) => {
      const geo = new T.PlaneGeometry(sx,sy)
      const uv = geo.attributes.uv
      for (let i=0;i<uv.count;i++) {
        uv.setXY(i,(x+uv.getX(i)*width)/w,1-(y+(1-uv.getY(i))*height)/h)
      }
      return {geo, mat}
    }
  }
  return {ctx,rect,label,map,face}
}

// Separate the bus destination matrices and body markings from the live cab atlas.
// Only the small live atlas is uploaded when a gauge or a door changes state.
export function busDisplays() {
  const still = panel(2048,2048)
  const {ctx:c, rect:r, label:l, face:s} = still
  r(0,0,2048,1024,'#0a1013')
  l('88',159,99,183,'#ffc84a','center',800)
  l('信義幹線',690,82,121,'#fbac28')
  l('X I N Y I    M A I N    L I N E',690,170,34,amber)
  l('台北101',1260,82,113,'#92e663')
  l('T A I P E I   1 0 1',1260,168,38,'#92e663')
  c.fillStyle=amber
  c.beginPath()
  c.moveTo(993,75); c.lineTo(1020,101); c.lineTo(993,127); c.fill()
  for (let i=0;i<1540;i+=5) r(i,0,1.06,203,'#090e0eba')
  for (let i=0;i<204;i+=5) r(0,i,1540,1.06,'#090e0eba')
  r(1616,0,432,193,'#d7e6db')
  r(1624,8,416,177,'#1b362d')
  r(1629,13,406,167,'#e2eee2')
  l('EAB-8816',1832,102,100,'#14352e','center',700,377)
  r(0,232,1430,213,'#006b70')
  l('信  義  客  運',412,341,141,'#f6f5ea')
  l('XINYI TRANSIT',1094,312,74,'#ffffff')
  l('T A I P E I   •   0 8 8',1094,391,43,'#b8e4dc')
  r(1500,224,548,216,'#04468a')
  l('♿',1615,332,171)
  l('低地板公車',1879,306,53)
  l('LOW  FLOOR',1879,368,34)
  r(0,480,2048,177,'#162c2a')
  l('EAB-8816',372,569,135)
  l('保持距離',1062,567,125,amber)
  l('注意內輪差',1702,567,117,amber)
  r(0,697,1270,180,'#171e24')
  l('上下車請刷卡',303,788,84,amber)
  l('TAP ON  &  TAP OFF',921,788,54)
  r(1321,697,696,180,'#e5b13b')
  l('小心車門   KEEP CLEAR',1667,787,57,'#131712')
  r(0,911,2048,113,'#003b41')
  l('市政府  •  松仁路  •  台北101',1024,968,86,'#f3f0df')
  // Pad-printed keys, inspection tags and notices. Keep these on the same
  // atlas as the static route signs so each equipment assembly batches them.
  const ink='#bdc9c8', key='#20272b'
  r(0,1024,2048,1024,key)
  for (let i=0;i<3;i++) {
    r(160*i+4,1036,150,146,'#12191f')
    l(['R','N','D'][i],160*i+80,1112,110,i===2?green:ink)
  }
  const keys=['A/C','❄','☼','△','MIC','⇆','−','＋','AUX']
  keys.forEach((name,i)=>{
    const x=i*128+64
    l(name,x,1269,name.length>1?46:78,i===3?'#fb8a69':ink)
  })
  l('D O O R    C O N T R O L',1298,1081,31,ink)
  l('X I N Y I     •     I T S',1301,1162,35,ink)
  r(1548,1038,476,130,'#873537')
  l('緊 急  釋 放',1788,1080,54,'#f8e9df')
  l('EMERGENCY RELEASE',1788,1139,32,'#f2dacf')
  r(0,1350,1180,195,'#d1cabc')
  r(7,1357,1166,181,'#263a3b')
  r(11,1361,1158,173,'#d1cabc')
  l('信 義 客 運',206,1423,61,'#194341')
  l('XINYI TRANSIT',206,1491,38,'#253e41')
  r(410,1374,2,142,'#625f5c')
  l('車號  EAB-8816',641,1414,45,'#202a29')
  l('C A B   •   0 8 8',640,1486,37,'#414144')
  for (let j=0;j<77;j++) r(893+j*3.1,1386,j%3===0?3:1,82,'#373838')
  l('X Y 0 8 8 1 6',1004,1500,29,'#242623')
  r(1200,1195,832,178,'#ebc052')
  r(1209,1204,814,160,'#413830')
  r(1214,1209,804,150,'#ebc052')
  l('請先下後上　上下車刷卡',1616,1258,63,'#282528')
  l('TAP YOUR CARD WHEN BOARDING AND EXITING',1616,1327,29,'#39322d')
  r(1200,1394,832,156,'#185253')
  l('88    信義幹線',1616,1449,74,'#f8f6ea')
  l('CITY HALL    /    SONGREN    /    TAIPEI 101',1616,1516,29,'#d3d5c5')
  r(0,1578,492,194,'#b8bbb1')
  l('AIR   BRAKE',246,1628,55,'#161c1a')
  l('P U L L   T O   P A R K',246,1712,35,'#343732')
  r(502,1578,670,194,'#19424b')
  l('下車請按鈴',837,1641,76,'#eeece2')
  l('PRESS BELL TO STOP',837,1722,44,'#eeece2')
  r(1200,1578,820,194,'#181e22')
  l('限 速   5 0   km/h',1610,1642,63,'#d8d7c6')
  l('CITY SPEED LIMIT',1610,1720,38,'#d2d0ba')
  r(0,1792,940,243,'#9d2f23')
  l('緊 急 出 口',468,1868,105,'#f2f0e3')
  l('EMERGENCY EXIT',468,1979,65,'#f2f0e3')
  r(967,1792,1050,243,'#134686')
  l('優 先 席',1492,1868,107,'#f2f0e3')
  l('PRIORITY SEATING',1492,1981,63,'#f2f0e3')

  const live = panel(1024,704,true)
  const {ctx,rect,label,map,face} = live
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  function dial(x, max, interval, title, warn) {
    ctx.save()
    ctx.translate(x,164)
    const faceGradient = ctx.createRadialGradient(-12,-19,5,0,0,149)
    faceGradient.addColorStop(0,'#1c282e')
    faceGradient.addColorStop(.74,'#0a1318')
    faceGradient.addColorStop(.92,'#141e25')
    faceGradient.addColorStop(.99,'#020406')
    faceGradient.addColorStop(1,'#657376')
    ctx.fillStyle = faceGradient
    ctx.beginPath()
    ctx.arc(0,0,149,0,TAU)
    ctx.fill()
    const angle = val => Math.PI * (1.235 + 1.53 * val/max)
    ctx.lineWidth=5
    ctx.strokeStyle='#aa2b25'
    ctx.beginPath()
    ctx.arc(0,0,140,angle(warn)-Math.PI/2,angle(max)-Math.PI/2)
    ctx.stroke()
    for (let i=0; i<=max*4/interval;i++) {
      const n = i*interval/4, a = angle(n)
      const dx = Math.sin(a), dy = -Math.cos(a)
      const color = n >= warn ? red : white
      const long = i%4===0
      ctx.strokeStyle = color
      ctx.lineWidth = long ? 4 : 2
      ctx.beginPath()
      ctx.moveTo(dx*136,dy*136); ctx.lineTo(dx*(long?119:127),dy*(long?119:127)); ctx.stroke()
      if (long) label(n,dx*97,dy*97,25,color)
    }
    label(title,0,58,17,ice)
    ctx.restore()
  }
  let last = ''
  function update(state) {
    const {time,signal,blink,speed,brake,front,rear,next,en,bell,riders,hand,power=0} = state
    const frontTap=time-state.frontRead<.69,rearTap=time-state.rearRead<.69
    const kph = Math.round(Math.abs(speed)*3.6)
    const ratio = kph<14 ? 1.24 : kph<27 ? .67 : kph<46 ? .4 : .28
    const rpm = Math.round(Math.max(6.5,kph*ratio)+Math.max(0,power)*3)
    this.driveNeedles?.(rpm,kph)
    const flags = [front>.02,rear>.02,bell,hand||brake>.3,signal===-1&&blink,signal===1&&blink,frontTap,rearTap]
    const key = [kph,rpm,...flags,hand,riders,next,en].join('|')
    if (last === key) return
    last = key
    rect(0,0,1024,512,'#0a0f15')
    dial(159,30,5,'×100 r/min',25)
    dial(861,120,20,'km/h',80)
    rect(333,62,352,171,'#122933')
    label(kph,502,144,137,white,'center',500)
    label(hand?'P':'D',372,103,49,hand?amber:green)
    label('km/h',632,192,29,ice)
    label('88',378,197,33,amber)
    label('◀',368,32,44,flags[4]?green:'#21312c')
    label('▶',649,32,44,flags[5]?green:'#21312c')
    label('X I N Y I',512,34,21,'#8da7b2')
    ;['F','R', en?'STOP':'下車', '(!)'].forEach((txt,i)=>{
      const x = 348+i*87
      rect(x,245,66,48,flags[i]?(i>1?'#9f271d':'#8c560b'):'#162126')
      label(txt,x+33,269,24,flags[i]?white:'#526066')
    })
    rect(0,332,592,180,'#10232b')
    rect(0,332,592,5,'#56c4c5')
    label('88',16,378,48,amber,'left',800)
    label(en?'NEXT STOP':'下 一 站',115,377,29,ice,'left')
    label('●  '+riders,567,377,28,white,'right')
    label(next||'台北101',21,451,60,white,'left',650,550)
    for(const [y,tap] of [[332,frontTap],[520,rearTap]]) {
      rect(604,y,221,180,tap?'#155945':'#033545')
      label(tap?'✓':en?'TAP':'請刷卡',716,y+65,54,tap?green:white)
      label(tap?'NT$ 15':'IC  •  NFC',716,y+138,26,amber)
      for(let i=2;i<180;i+=3) rect(604,y+i,221,1,'#00000018')
    }
    ;[en?'FRONT':'前門', en?'REAR':'後門'].forEach((txt,i)=>{
      const x = 838+i*96
      rect(x,338,88,165,flags[i]?'#fb9f3e':'#1d373c')
      label(txt,x+44,398,33,flags[i]?'#151c23':white,'center',600,82)
      label(i?'G':'F',x+44,463,41,flags[i]?'#151c23':green)
    })
    const sky=ctx.createLinearGradient(330,0,405,290)
    sky.addColorStop(0,'#8eabb326')
    sky.addColorStop(.49,'#d5f0f013')
    sky.addColorStop(.52,'#768ca80a')
    sky.addColorStop(1,'#02101500')
    rect(0,0,1024,322,sky)
    for(let y=334;y<512;y+=3) {rect(0,y,604,1,'#00000018');rect(825,y,199,1,'#00000018')}
    map.needsUpdate=true
  }
  return {
    route:s(2,2,1532,200), plate:s(1621,4,422,184), lettering:s(0,236,1425,203),
    accessible:s(1504,230,538,204), tail:s(759,486,1279,164), number:s(4,486,748,164), tap:s(4,701,1262,172),
    caution:s(1325,701,688,172), line:s(4,916,2036,104),
    gears:[0,1,2].map(i=>s(160*i+9,1042,142,134)),
    keycaps:keys.map((_,i)=>s(128*i+5,1214,118,105)),
    doorControl:s(1051,1043,495,76), terminal:s(1062,1127,479,67),
    emergency:s(1550,1040,472,126), fleet:s(4,1355,1171,185),
    notice:s(1204,1199,824,170), service:s(1205,1397,820,151),
    park:s(4,1582,485,184), bell:s(508,1584,659,182), speedLimit:s(1205,1584,809,182),
    exit:s(7,1801,926,224), priority:s(973,1802,1032,224),
    dials:face(0,0,1024,324), stop:face(2,335,585,176), reader:face(608,334,212,173),rearReader:face(608,522,212,173),
    doors:face(838,340,184,161), update
  }
}
