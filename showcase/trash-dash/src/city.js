import * as T from 'three'
import { neighbourhood } from './life.js'
import { box, panel, cyl, rod, flat, lit, group, vec, place, point, paper, patch, pi, rng, contact, bake, mesh, loft } from './kit.js'
import { district, track, needsClearCurb, curbWidth, parkingAllowed } from './chase.js'

const shops = [
  ['阿雄鹹酥雞','金牌雞排','香酥雞翅','現炸甜不辣'],
  ['便利商店','超商','便利商店','日用百貨'],
  ['光明機車行','順風車業','機車修理','機車材料'],
  ['古早味滷味','牛肉麵','阿珠滷肉飯','老地方滷味'],
  ['五金百貨','華光水電','明德藥局','美美髮廊'],
  ['水果行','南北雜貨','永豐蔬果','新鮮水果']
]
const signs = [
  ['#cf1815','#fff6bf'],['#e3f3ea','#107061'],['#1249a0','#ffefc9'],
  ['#c92510','#ffe595'],['#f7bf29','#40131c'],['#08766b','#fcffd9']
]
const lampColors = [0xff5924,0x69ffe6,0x74aaff,0xff3614,0xffab3d,0xff6f2c]

function lightBox(type,n) {
  const name = shops[type][n], [bg,ink]=signs[type]
  const map=paper(192,768,(c,w,h)=>{
    c.fillStyle=bg
    c.fillRect(0,0,w,h)
    c.strokeStyle=ink
    c.lineWidth=3
    c.strokeRect(8,9,w-16,h-18)
    c.strokeRect(14,15,w-28,h-30)
    c.font='900 '+Math.min(151,Math.floor(690/name.length))+'px "PingFang TC",sans-serif'
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillStyle=ink
    c.shadowColor=ink
    c.shadowBlur=5
    for(let j=0;j<name.length;j++) c.fillText(name[j],96,37+(j+.52)*682/name.length,148)
    const g=c.createLinearGradient(0,0,w,0)
    g.addColorStop(0,'#1c080850')
    g.addColorStop(.47,'#fff4ba17')
    g.addColorStop(1,'#19070545')
    c.fillStyle=g
    c.fillRect(0,0,w,h)
  })
  return flat(0xffffff,type===1?1.6:2.36,map)
}

// Tile-by-tile colour variance, missing grout and rain marks on shop columns.
function tileSheet(palette,nx,ny) {
  const tex=paper(512,512,(c,w,h)=>{
    const r=rng(4348)
    c.fillStyle='#38393a'
    c.fillRect(0,0,w,h)
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const x=i*w/nx,y=j*h/ny,a=w/nx,b=h/ny
      c.fillStyle=palette[Math.floor(r()*palette.length)]
      c.fillRect(x+1,y+1,a-2,b-2)
      c.fillStyle='#fff6d42f'
      c.fillRect(x+1,y+1,a-2,1.6)
      c.fillStyle='#221a1950'
      c.fillRect(x+a-3,y+1,1.6,b-2)
      for(let k=0;k<24;k++){
        c.fillStyle=k%2?'#2d110d19':'#fffbdd18'
        c.fillRect(x+r()*a,y+r()*b,1+r()*2,1+r()*2)
      }
    }
    for(let k=0;k<160;k++){
      c.fillStyle='#1e0b0012'
      c.fillRect(r()*w,r()*h,1+r()*3,8+r()*100)
    }
  })
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  const m=lit(0xf4ece3,.54,.08,tex)
  m.bumpMap=tex
  m.bumpScale=.002
  return m
}
function streetDetails() {
  const sidewalk=tileSheet(['#87817b','#8f8b80','#726f66','#777670'],16,6)
  sidewalk.map.repeat.set(.79,1.58)
  const pillars=tileSheet(['#cdc4ac','#c6bcaf','#c2b8ae','#b8b6a5'],4,29)
  const fittings=tileSheet(['#868377','#76796f','#666c63'],5,4)
  const plates=Array.from({length:14},(_,i)=>flat(0xffffff,1.03,paper(192,128,c=>{
    c.fillStyle='#214f41'
    c.fillRect(0,0,192,128)
    c.fillStyle='#eae5d6'
    c.fillRect(6,40,180,82)
    c.font='bold 26px sans-serif'
    c.textAlign='center'
    c.fillText('臺 北 市',96,32)
    c.fillStyle='#1b3c32'
    c.font='bold 83px sans-serif'
    c.fillText(String(36+i*11),96,111)
  })))
  const vent=lit(0xb4b4ac,.62,.052,paper(256,256,c=>{
    c.fillStyle='#191d1d'
    c.fillRect(0,0,256,256)
    c.translate(128,128)
    for(let k=0;k<5;k++){
      c.fillStyle='#41403a'
      c.beginPath()
      c.ellipse(-28,62,34,74,.83,0,pi*2)
      c.fill()
      c.rotate(2*pi/5)
    }
    c.strokeStyle='#aca699'
    c.lineWidth=3.5
    for(let j=24;j<=128;j+=9){
      c.beginPath()
      c.arc(0,0,j,0,pi*2)
      c.stroke()
    }
    for(let j=0;j<10;j++){
      c.fillStyle='#88887a'
      c.fillRect(-1,0,2,128)
      c.rotate(pi/5)
    }
  }))
  const flyers=['家庭水電','租屋','通水管','搬家'].map((text,i)=>lit(0xfff9eb,.79,0,paper(128,196,(c,w,h)=>{
    c.fillStyle=['#d7ccc0','#e0a3a2','#c5ce97','#f3dc6e'][i]
    c.fillRect(0,0,w,h)
    c.fillStyle='#602218'
    c.font='900 48px sans-serif'
    c.textAlign='center'
    c.fillText(text,64,57,118)
    c.fillStyle='#222025'
    c.font='bold 26px monospace'
    c.fillText('歡迎洽詢',64,92,106)
    c.fillRect(10,106,108,4)
    for(let x=9;x<w;x+=16)c.fillRect(x,132,1,h)
  })))
  const curb=lit(0x998f82,.66)
  return {sidewalk,pillars,plates,vent,flyers,curb,fittings}
}

function surfaces(a) {
  const steel=lit(0x59636c,.44,.42,a.metal)
  const wall=lit(0xc4bbad,.88,0,a.wall)
  const dark=lit(0x302f32,.74,.12)
  const windows=Array.from({length:4},(_,i)=>flat(0xffffff,.82,patch(a.flats,2,2,i)))
  const facades=shops.map((_,i)=>flat(0xffffff,i===4?.78:1.13,patch(a.shops,2,3,i)))
  const blades=shops.map((names,i)=>names.map((_,j)=>lightBox(i,j)))
  const temple=flat(0xffffff,1.36,a.temple)
  const light=flat(0xffdc9c,6)
  const red=flat(0xff5018,2.8)
  const mirror=lit(0xffffff,.075,.95)
  const tile=lit(0x74757a,.41,.1,a.wall)
  const additional=[['古早味冰店','#0e68be','#ffeec1'],['自助洗衣','#e56410','#fff7e5'],['出租套房','#c7eff0','#106f69'],
    ['藥燉排骨','#501208','#faca4e'],['仁愛藥局','#e8fffd','#1e7242'],['金香舖','#9a100a','#ffd55c']]
  const alternatives=additional.map(([text,bg,fg],i)=>{
    const tex=paper(192,768,(c,w,h)=>{
      c.fillStyle=bg
      c.fillRect(0,0,w,h)
      c.strokeStyle=fg
      c.lineWidth=5
      c.strokeRect(8,8,w-16,h-16)
      c.fillStyle=fg
      c.textAlign='center'
      c.textBaseline='middle'
      c.font='900 130px sans-serif'
      for(let j=0;j<text.length;j++)c.fillText(text[j],96,42+(j+.5)*684/text.length,146)
    })
    return {sign:flat(0xffffff,1.9,tex),face:flat(0xffffff,i===2?.79:1.08,patch(a.shops2,2,3,i))}
  })
  const lamps=paper(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#fffc')
    g.addColorStop(.23,'#fff5')
    g.addColorStop(.55,'#fff1')
    g.addColorStop(1,'#fff0')
    c.fillStyle=g
    c.fillRect(0,0,128,128)
  })
  const aura=lampColors.map(color=>new T.MeshBasicMaterial({map:lamps,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.52}))
  const lanternMap=paper(128,128,c=>{
    const gr=c.createLinearGradient(0,0,0,128)
    gr.addColorStop(0,'#8f1307')
    gr.addColorStop(.5,'#ff621c')
    gr.addColorStop(1,'#9c1703')
    c.fillStyle=gr
    c.fillRect(0,0,128,128)
    c.fillStyle='#4f100965'
    for(let j=0;j<128;j+=7)c.fillRect(0,j,128,1.8)
  })
  const lantern=flat(0xffffff,3.2,lanternMap)
  const foliage=plant(), chair=stool()
  const drum=new T.SphereGeometry(1,12,10)
  const stencil=[['民生路二段','Sec. 2, Minsheng Rd.'],['和平夜市','Heping Night Market'],['青雲巷','Qingyun Lane'],['中正路','Zhongzheng Rd.'],['福安宮','Fuan Temple']].map(([zh,en])=>flat(0xffffff,1,paper(512,128,(c,w,h)=>{
    c.fillStyle='#073e2a'
    c.fillRect(0,0,w,h)
    c.lineWidth=5
    c.strokeStyle=c.fillStyle='#fffbec'
    c.strokeRect(5,5,w-10,h-10)
    c.font='bold 64px sans-serif'
    c.fillText(zh.split('').join(' '),24,75,465)
    c.font='bold 28px sans-serif'
    c.fillText(en,28,111)
  })))
  return {...streetDetails(),steel,wall,dark,windows,facades,blades,temple,light,red,tile,lantern,aura,drum,mirror,foliage,chair,roadSign:stencil,alternatives}
}

function plant() {
  const g=group(), r=rng(152)
  mesh(g,new T.CylinderGeometry(.195,.144,.31,14),0xab4f30,0,.155,0)
  cyl(g,0x743824,0,.292,0,.213,.064)
  cyl(g,0x281c17,0,.33,0,.172,.02)
  const leaf=loft([[-1,.1,.03],[-.45,.71,.48],[0,.96,.83],[.41,1,.78],[.87,.47,.38],[1,.01,.01]],8,(p,t,v)=>{p.z+=v*v*4})
  for(let j=0;j<23;j++) {
    const t=r()*2*pi, h=.22+r()**2*.79, reach=.08+r()*.24
    const p=vec(Math.sin(t)*reach,h,Math.cos(t)*reach)
    const f=mesh(g,leaf,[0x276228,0x387c43,0x73863d][j%3],p.x*.8,.3+h*.68,p.z*.8)
    f.scale.set(.027+r()*.049,h*.56,.024)
    f.quaternion.setFromUnitVectors(vec(0,1,0),p.multiply(vec(1.9,1,1.9)).normalize())
  }
  return bake(g,lit(0xffffff,.64))
}
function stool() {
  const g=group()
  box(g,0xc61c0f,0,.415,0,.33,.068,.33)
  for (const i of [-1,1]) for(const j of [-1,1]) {
    rod(g,0xed2817,[i*.176,0,j*.176],[i*.117,.41,j*.117],.026)
    box(g,0xe32212,i*.148,.13,0,.027,.037,.3)
  }
  return bake(g,lit(0xffffff,.39))
}

function lantern(g,m,x,y,z) {
  const body=mesh(g,m.drum,m.lantern,x,y,z)
  body.scale.set(.216,.273,.216)
  cyl(g,m.dark,x,y,z,.093,.58)
  cyl(g,0xed3821,x,y-.37,z,.021,.18)
  panel(g,m.aura[0],x,y,z+.19,1.3,1.6)
}
function shrine(g,m,w) {
  box(g,0x451716,0,2.26,-2,w,4.5,4)
  panel(g,m.temple,0,3.55,.03,w,7.1)
  for(const side of [-1,1]) {
    cyl(g,0xad2117,side*w*.37,2.0,.32,.184,4)
    for(const y of [.44,3.92])cyl(g,0xd99636,side*w*.37,y,.32,.207,.127)
    for(let j=0;j<3;j++)lantern(g,m,side*(.73+1.03*j),3.44,.81)
  }
  for(let j=0;j<3;j++)box(g,m.tile,0,.065+j*.13,.82-j*.23,w-1,.14,1.3)
  for(let tier=0;tier<2;tier++) {
    const half=w*(tier?.375:.505),y=4.08+tier*1.27
    for(let j=-14;j<=14;j++){
      const t=j/14, h=y+Math.pow(t,6)*.65
      const tile=box(g,0x9c3813,t*half,h,.39,half/13,.126,1.4)
      tile.rotation.x=.24
      box(g,m.light,t*half,h-.11,1.09,.085,.062,.075)
      box(g,0x641910,t*half,h-.25,.82,half/13,.19,.31)
    }
  }
}

function building(m,id,side,r,kind,wide,alternate) {
  const g=group(), type=kind, w=wide
  const variant=alternate?m.alternatives[type]:null
  const levels=2+Math.floor(r()*3)
  const h=levels*3.12, front=1.04+r()*.91
  const deck=.183
  if (type===6) { shrine(g,m,w); return g }
  box(g,m.wall,0,1.78,-2.64,w,3.56,5.25)
  panel(g,variant?.face??m.facades[type],0,1.84+deck*.4,.02,w-.06,3.55)
  // Set the second storey forward over a shaded, walkable arcade.
  box(g,m.wall,0,3.57+h/2,front-3.02,w,h,6)
  const flatId=Math.floor(r()*4)
  const sections=levels>3?2:1
  for(let j=0;j<sections;j++)panel(g,m.windows[(flatId+j)%4],0,3.59+h*(j+.5)/sections,front+.006,w,h/sections)
  box(g,m.steel,0,h+3.63,front-1.05,w+.21,.19,2.77)
  if(r()<.72) {
    cyl(g,m.steel,-2,h+4.63,front-1.65,.85,1.98)
    for(let i=0;i<4;i++)cyl(g,m.dark,-2,h+3.82+i*.5,front-1.65,.87,.047)
  }
  for (const j of [-1,1]) {
    const pier=j*(w*.5-.17)
    box(g,m.pillars,pier,1.86,front-.14,.32,3.72,.32)
    box(g,m.fittings,pier,.414,front-.14,.342,.468,.342)
    if(j===1)panel(g,m.plates[id%m.plates.length],pier,2.36,front+.028,.296,.205)
    if((id+j)%3!==0)panel(g,m.flyers[(id+2+j)%4],pier,1.45,front+.028,.214,.29).rotation.z=j*.049
    cyl(g,m.steel,j*(w*.5-.27),h*.5+2.3,front+.14,.056,h+4)
    if(r()>.48)box(g,m.dark,j*(w*.5-.24),1.69,front+.113,.43,.57,.19)
  }
  box(g,m.dark,0,3.54,front*.5,w,.26,front+.28)
  const awning = box(g,[0xb93625,0x257261,0x244672,0x952a16,0x525460,0x7d1d1a][type],0,3.37,front+.22,w*.964,.082,1.26)
  awning.rotation.x=.26
  box(g,awning.material,0,3.13,front+.82,w*.964,.23,.06)
  for(let k=-1;k<=1;k++){
    rod(g,m.steel,[k*w*.438,3.46,front-.11],[k*w*.438,3.068,front+.758],.026)
    rod(g,m.steel,[k*w*.438,2.87,front+.036],[k*w*.438,3.068,front+.758],.018)
  }
  for(let k=0;k<16;k++)box(g,m.dark,(k-7.5)*w*.06,3.116,front+.853,.012,.221,.015)
  if(type!==4) {
    box(g,m.light,0,3.345,front*.41,w*.61,.039,.069)
    for(const x of [-2.35,2.35])panel(g,m.aura[type],x,2.12,.42,4,3.5)
  }
  // Balconies, security bars, sheet-metal rain hoods and AC brackets.
  for(let i=0;i<levels;i++) {
    const y=3.81+i*3.07
    const side=flatId%2===0?1:-1
    box(g,m.steel,0,y,front+.17,w-.06,.088,.58)
    if(i>2&&r()>.5) continue
    const x=side*(w*.309)
    box(g,0x928f87,x,y+.58,front+.26,.96,.67,.48)
    panel(g,m.vent,x-.108,y+.59,front+.507,.555,.562)
    for(let k=-2;k<=2;k++)box(g,m.dark,x+.31,y+.46+.048*k,front+.508,.197,.023,.013)
    box(g,m.steel,x+.316,y+.779,front+.513,.145,.059,.013)
    for(const j of [-1,1]){
      box(g,m.steel,x+.316*j,y+.193,front+.294,.038,.082,.502)
      rod(g,m.steel,[x+.316*j,y+.033,front+.08],[x+.316*j,y+.176,front+.491],.024)
    }
    rod(g,m.wall,[x+side*.48,y+.48,front+.34],[x+side*.61,y+.28,front+.28],.045)
    cyl(g,m.wall,x+side*.61,y-.07,front+.28,.042,.726)
    const xx=-side*1.3
    for(let j=0;j<3;j++)box(g,m.steel,xx,y+.1+j*.46,front+.51,4.48,.044,.047)
    for(let j=0;j<=10;j++)box(g,m.steel,xx-2.2+j*.44,y+.55,front+.51,.028,1,.027)
    if(i===0 && r()>.52) {
      const p=m.foliage.clone()
      p.position.set(xx,y+.058,front+.28)
      g.add(p)
    }
  }

  if (variant&&type!==2 || !variant&&(type!==4 || r()>.54)) {
    const x=side*(w*.31-r()*1.3), y=5.54+r()*1.78, ht=2.55+r()*1.41, z=front+1.05
    for(let k of [-1,1])box(g,m.steel,x,y+k*ht*.4,front+.41,.071,.084,.93)
    box(g,m.dark,x,y,z,.24,ht+.1,1.04)
    const sign=variant?.sign??m.blades[type][(id+Math.floor(r()*4))%4]
    panel(g,sign,x+.123*side,y,z,.97,ht,side*pi/2)
    panel(g,m.aura[type],x+.16*side,y,z,2.41,ht*1.4,side*pi/2)
    box(g,m.red,x,y,z+.525,.071,ht,.025)
  }
  if (type===0 || type===3) {
    for (let i=-1;i<=1;i++) {
      lantern(g,m,i*1.95,2.74,front+.62)
      const chair=m.chair.clone()
      chair.position.set(i*1.2+1,deck,1.6+r()*.29)
      chair.rotation.y=r()*pi
      g.add(chair)
    }
    cyl(g,0x969b94,-.5,.64,1.52,.07,.89)
    cyl(g,0xdd4521,-.5,1.08,1.52,.57,.058)
  }
  for(let j=0;j<(type===4?5:2);j++){
    const p=m.foliage.clone()
    p.position.set(-w*.41+j*.47,deck,1.68+r()*.215)
    p.scale.setScalar(.72+r()*.8)
    g.add(p)
  }
  if (!variant && (type===5 || type===0 || type===3)) {
    box(g,m.steel,1,.57,.67,1.93,.9,.75)
    box(g,m.light,1,1.8,.67,1.98,.07,.81)
    for(let i of [-1,1])cyl(g,m.steel,1+i*.91,1.4,.97,.024,.83)
    for(let i=0;i<9;i++)mesh(g,m.drum,i%3===0?0xdb5724:0xeaa94d,.22+i*.19,1.067,.87).scale.set(.102,.104,.137)
  }
  return g
}

// Cull by longitudinal cell first. One instance batch per material handles all
// visible blocks. This also keeps the reflected view in sync with the street.
function batch(root,blocks) {
  const pool=new Map(), neutral=lit(0xffffff,.59,.09)
  for (const {node,s} of blocks) {
    node.updateMatrixWorld(true)
    node.traverse(o=>{
      if(!o.isMesh)return
      const original=o.material
      const plain=original.isMeshStandardMaterial&&!original.map&&!original.vertexColors&&original.metalness<.3
      const mat=plain?neutral:original, k=o.geometry.id+'-'+mat.id
      if(!pool.has(k)) pool.set(k,{mat,geo:o.geometry,spans:[]})
      pool.get(k).spans.push({s,m:o.matrixWorld.clone(),color:plain?original.color:null})
    })
  }
  for(const entry of pool.values()) {
    const {geo,mat,spans}=entry
    const part=new T.InstancedMesh(geo,mat,spans.length)
    part.frustumCulled=false
    part.instanceMatrix.setUsage(T.DynamicDrawUsage)
    part.receiveShadow=mat.isMeshStandardMaterial
    part.castShadow=!!mat.vertexColors && geo.attributes.position.count<40000
    entry.part=part
    root.add(part)
  }
  let last=-999
  return distance=>{
    const key=Math.floor(distance/4)
    if(last===key) return
    last=key
    for(const {spans,part} of pool.values()) {
      let n=0
      for(const {s,m,color} of spans) {
        if(s<distance-18||s>distance+94) continue
        part.setMatrixAt(n,m)
        if(color)part.setColorAt(n,color)
        n++
      }
      part.count=n
      part.visible=n>0
      part.instanceMatrix.needsUpdate=true
      if(part.instanceColor)part.instanceColor.needsUpdate=true
    }
  }
}

function wires(g,m,side,s,width) {
  const from=point(s,width*side,0)
  const pole=group(g,...from.toArray())
  pole.rotation.y=track(s).yaw
  cyl(pole,m.tile,0,4.47,0,.117,8.94)
  for(let i=0;i<8;i++)cyl(pole,i%2?0xe8a827:0x10141c,0,.27+i*.165,0,.124,.166)
  for(let k=0;k<2;k++){
    const tape=cyl(pole,m.steel,0,1.69+k*.55,0,.13,.038)
    tape.rotation.z=.09
  }
  box(pole,m.dark,0,2.79,.126,.184,.39,.093)
  for(let j=0;j<3;j++)box(pole,m.steel,0,6.01+j*1.08,0,1.62,.092,.132)
  cyl(pole,m.steel,.37,5.35,0,.276,1)
  rod(pole,m.dark,[0,4.2,0],[-side*1.44,5.1,0],.041)
  rod(pole,m.dark,[-side*1.44,5.1,0],[-side*2.1,5.1,0],.044)
  box(pole,m.light,-side*2.05,5.03,0,.76,.081,.32)
  panel(pole,m.aura[0],-side*2.05,5,.08,3.68,2.54)
  if (s%54===0 && side===1) {
    panel(pole,m.roadSign[district(s)],-.84,3.22,.16,1.93,.48)
    const mirror=group(pole,-.48,2.47,.12)
    mirror.rotation.y=-.38
    mesh(mirror,m.drum,0xff5a18).scale.set(.389,.389,.094)
    mesh(mirror,m.drum,m.mirror,0,0,.05).scale.set(.354,.354,.145)
  }
  for(let j=0;j<9;j++) {
    const h=6.06+Math.floor(j/3)*1.08
    let p=from.clone().add(vec(.56*(j%3-1),h,0))
    for (let k=1;k<=6;k++) {
      const t=k/6
      const q=point(s+27*t,side*width+.56*(j%3-1),h-(.78+.43*Math.sin(j*9))*Math.sin(pi*t))
      rod(g,m.dark,p.toArray(),q.toArray(),j%3===0?.029:.015)
      p=q
    }
    if(j<3)rod(pole,m.dark,[0,h,0],[-side*width*2,h-.57,j*1.72-1],.021)
  }
}

export function city(scene,a) {
  const m=surfaces(a), blocks=[],r=rng(806), prev=[[],[]]
  const stalls=[]
  const palettes=[[2,0,1,4,3,4,5],[0,3,5,0,1,3],[4,4,2,5,4,1],[1,5,0,3,2,1],[3,5,0,4,2]]
  for(let i=-2;i<107;i++) {
    const s=i*9, zone=district(s), width=curbWidth(s)
    const node=group()
    blocks.push({node,s})
    for(const side of [-1,1]){
      // Lay the curb along the actual turn. Wall depth can vary without
      // making the walking surface jump backwards from one shop to the next.
      for(let j=-4;j<=4;j++){
        const station=s+j, width=curbWidth(station)
        const lane=place(group(node),station,side*width)
        const bend=track(station+.5).yaw-track(station-.5).yaw
        box(lane,m.curb,side*.074,.092,0,.154,.184,1+side*width*bend-.007)
      }
      for(let j=-3;j<=3;j+=3){
        const station=s+j, width=curbWidth(station)
        const floor=place(group(node),station,side*width)
        const bend=track(station+1.5).yaw-track(station-1.5).yaw
        box(floor,m.sidewalk,side*2.148,.09,0,4.017,.18,3.03+side*(width+2)*bend+2.1*Math.abs(bend))
      }
      const arc=track(s+4).yaw-track(s-4).yaw
      const w=9.12+side*arc*(width+1.2)
      const palette=palettes[zone]
      const shrineSite=([15,37,69,71,81,95].includes(i)&&side===1)||([29,50,68,83].includes(i)&&side===-1)
      const history=prev[side===1?0:1]
      const options=palette.filter(t=>!history.includes(t))
      const type=shrineSite?6:options[Math.floor(r()*options.length)]
      history.push(type)
      if(history.length>2)history.shift()
      const variant=type!==6 && (zone===2&&type===2 || (r()<[.31,.39,.62,.51,.58][zone]))
      const buildingRoot=building(m,i+2,side,r,type,w,variant)
      place(buildingRoot,s,(width+2.58+r()*.56)*side,0,-side*pi/2)
      node.add(buildingRoot)
      if((type===0||type===3)&&!variant)stalls.push({s,outlet:buildingRoot.localToWorld(vec(1,1.14,.989))})
      if(i%3===0)wires(node,m,side,s,needsClearCurb(s)?Math.max(width,4.86):width)
      const van=i%7===3 && side===1 && i%3!==0 && parkingAllowed(s,2.62)
      const count=van?0:zone===2?1:r()<.28?0:2+Math.floor(r()*3)
      for(let j=0;j<count;j++) {
        const at= s-2.6+j*1.25
        if(zone===2 || !parkingAllowed(at)|| (i%3===0&&Math.abs(at-s)<1))continue
        const x=(curbWidth(at)-.97+r()*.129)*side
        const p=place(a.scooters[Math.floor(r()*5)].clone(),at,x,0,-side*(1.06+r()*.51))
        node.add(p)
        contact(p,0,0,1.38,2.58)
      }
      if(van && zone!==2) {
        const car=a.cars.scene.getObjectByName('Minivan').clone()
        const bottom=new T.Box3().setFromObject(car).min.y-car.position.y
        place(car,s,(width-1.085)*side, -bottom)
        node.add(car)
        contact(car,0,0,2.84,6.5).position.y=bottom+.013
      }
    }
    if(zone===1 || zone===4) {
      const strand=place(group(node),s,0,0)
      const y=zone===4?5.55:4.99
      for(let j=-5;j<=5;j++) {
        const h=y+.72*(j/5)**2
        rod(strand,m.dark,[j*.99,h,0],[(j+1)*.99,y+.72*((j+1)/5)**2,0],.019)
        if(j%2===0 || zone===4) lantern(strand,m,j*.99,h-.35,0)
      }
    }
  }
  const streets=batch(scene,blocks), life=neighbourhood(scene,a,stalls)
  return game=>{ streets(game.s);life(game) }
}
