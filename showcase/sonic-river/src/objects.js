import * as T from 'three'
import { paint, Surface, vec } from './bank-geometry.js'

const steel = new T.MeshStandardMaterial({ vertexColors: true, metalness: .33, roughness: .56 })
const bright = map => new T.MeshBasicMaterial({ map, toneMapped: false })

function mesh(group, geometry, mat, x, y, z = 0) {
  const m = new T.Mesh(geometry, mat)
  m.position.set(x, y, z)
  group.add(m)
  return m
}
function finish(group, parts) {
  const m = mesh(group, parts.geometry(), steel, 0, 0)
  m.castShadow = m.receiveShadow = true
  return group
}

function roadSign(title, en, wide = false, arrow = '↑', finishLine = false, orbital = false) {
  const group = new T.Group(), posts = new Surface()
  const w = wide ? 10.8 : 4.35
  const y = orbital ? 8.55 : wide ? 5.8 : 3.16
  const h = wide ? 1.76 : 1.58
  for (const sign of [-1, 1]) {
    const x = sign * (w * .5 - (wide ? .16 : 1))
    posts.tube([vec(x, -.24, -.14), vec(x, y + h / 2, -.14)], wide ? .14 : .081, 0xb5bbb7, 12)
    posts.block(x, .17, -.14, .38, .38, .38, 0xb3a994)
    for (let i = 0; i < 6; i++) posts.block(x, .45 + i * .18, -.14, .29, .18, .3, i % 2 ? 0xffbd19 : 0x252522)
  }
  if (wide) posts.block(0, -.26, -.14, w, .28, .44, 0x657582)
  posts.block(0, y, -.116, w + .04, h + .04, .19, 0xaeb7bc)
  const map = paint(wide ? 1536 : 768, 268, (g, width) => {
    g.fillStyle = wide ? '#0a2544' : '#006d58'
    g.fillRect(0, 0, width, 268)
    g.strokeStyle = 'white'
    g.lineWidth = 6
    g.beginPath()
    g.roundRect(9, 9, width - 18, 250, 18)
    g.stroke()
    g.textAlign = 'center'
    if (finishLine) {
      for (const offset of [24, width - 236]) {
        for (let i = 0; i < 16; i++) if ((i + (i >> 2)) % 2) {
          g.fillStyle = '#fff'
          g.fillRect(offset + i % 4 * 53, 28 + (i >> 2) * 53, 53, 53)
        }
      }
    } else {
      g.font = '900 156px Arial'
      g.fillStyle = wide ? '#e0ff49' : '#fff'
      g.fillText(arrow, wide ? 185 : 110, 186)
      if (wide) g.fillText(arrow, width - 185, 186)
    }
    g.fillStyle = 'white'
    g.font = '900 104px system-ui'
    g.fillText(title, width * .5 + (wide ? 0 : 74), 132, wide ? 930 : 500)
    g.fillStyle = wide ? '#dfff4f' : '#fff'
    g.font = '700 54px Arial'
    g.fillText(en, width * .5 + (wide ? 0 : 74), 213, wide ? 930 : 530)
  })
  mesh(group, new T.PlaneGeometry(w, h), bright(map), 0, y)
  return finish(group, posts)
}

function obstacle(kind, night) {
  const group = new T.Group(), part = new Surface()
  if (kind === 'post') {
    const tube = (y, h, r, color) => part.tube([vec(0, y, 0), vec(0, y + h, 0)], r, color, 18)
    tube(0, .11, [.28, .19], 0x323238)
    tube(.1, .97, .155, 0xffbb09)
    for (const h of [.55, .84]) tube(h, .12, .159, 0x242124)
    tube(1.07, .08, [.155, .08], 0xffce13)
    tube(1.15, .02, [.08, 0], 0xfdfbd3)
    if (night) {
      const beacon = new T.MeshBasicMaterial({ color: new T.Color(3.45, .82, .12) })
      mesh(group, new T.CylinderGeometry(.16, .16, .095, 16), beacon, 0, 1)
    }
  } else {
    const w = 4.1
    for (const x of [w * .42, -w * .42]) {
      part.block(x, .12, 0, .35, .21, .88, 0x363435)
      part.block(x, .6, 0, .18, 1, .22, 0xff6e08)
      part.tube([vec(x, 1, 0), vec(x, 1.21, 0)], .117, 0xffbc29, 12)
    }
    part.block(0, .68, 0, w, .67, .2, 0xff5211)
    const stripes = paint(768, 160, (g, width) => {
      g.fillStyle = '#fa430e'
      g.fillRect(0, 0, width, 160)
      g.strokeStyle = '#fffbeb'
      g.lineWidth = 59
      for (let i = -1; i < 7; i++) {
        g.beginPath()
        g.moveTo(i * 135, 160)
        g.lineTo(i * 135 + 98, 0)
        g.stroke()
      }
    })
    mesh(group, new T.PlaneGeometry(w, .54), bright(stripes), 0, .68, .115)
  }
  return finish(group, part)
}

function crosswalk() {
  const stripes = new Surface()
  for (let i = -5; i <= 5; i++) {
    const x = i * .78
    stripes.quad(vec(x - .22, .018, 1.6), vec(x + .22, .018, 1.6),
      vec(x + .22, .018, -1.6), vec(x - .22, .018, -1.6), 0xf9f4e8)
  }
  const mark = new T.Mesh(stripes.geometry(), new T.MeshLambertMaterial({ vertexColors: true }))
  mark.receiveShadow = true
  return mark
}

function padMaterial() {
  const map = paint(256, 768, (g, w, h) => {
    g.fillStyle = '#102555'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#00dafa'
    g.lineWidth = 10
    g.strokeRect(4, 4, w - 8, h - 8)
    g.shadowColor = '#00ddff'
    g.shadowBlur = 22
    for (let j = 1; j <= 5; j++) {
      g.beginPath()
      g.moveTo(26, j * 145)
      g.lineTo(128, j * 145 - 80)
      g.lineTo(230, j * 145)
      g.lineWidth = 40
      g.stroke()
      g.strokeStyle = 'white'
    }
  })
  return bright(map)
}

// Sample across the actual launch ramp, including the shortcut's arc ratio.
// A single tangent plane can disappear into either end of a curved deck.
function pad(course, e, material) {
  const geometry = new T.PlaneGeometry(e.width, 10, 1, 10)
  const pos = geometry.getAttribute('position')
  const anchor = course.at(e.d, e.alt)
  const inverse = anchor.q.clone().invert()
  for (let i = 0; i < pos.count; i++) {
    const f = course.at(e.d + pos.getY(i), e.alt)
    f.p.addScaledVector(f.right, pos.getX(i) + e.x).addScaledVector(f.up, .046)
      .sub(anchor.p).applyQuaternion(inverse)
    pos.setXYZ(i, f.p.x - e.x, f.p.y, f.p.z)
  }
  return new T.Mesh(geometry, material)
}

function cell() {
  const group = new T.Group()
  const hex = new T.Shape()
  for (let j = 0; j <= 6; j++) {
    const x = .52 * Math.sin(Math.PI * j / 3), y = .52 * Math.cos(Math.PI * j / 3)
    if (j === 0) hex.moveTo(x, y)
    else hex.lineTo(x, y)
  }
  const shape = new T.ExtrudeGeometry(hex, { depth: .077, bevelSize: .036, bevelThickness: .04, bevelSegments: 3 })
  shape.center()
  mesh(group, shape, new T.MeshStandardMaterial({ color: 0x095e92, emissive: 0x01b4e2, emissiveIntensity: .85,
    roughness: .18, metalness: .75 }), 0, 0)
  const map = paint(256, 256, g => {
    g.beginPath()
    for (let i = 0; i <= 6; i++) g.lineTo(128 + 115 * Math.sin(i * Math.PI / 3), 128 + 115 * Math.cos(i * Math.PI / 3))
    g.strokeStyle = '#fff'
    g.lineWidth = 10
    g.stroke()
    g.fillStyle = '#fff'
    g.fill(new Path2D('M155 39 L73 141 H119 L98 216 L185 114 H138 Z'))
  })
  mesh(group, new T.PlaneGeometry(1.12, 1.12), new T.MeshBasicMaterial({ map, transparent: true, toneMapped: false }), 0, 0, .092)
  return group
}

const signs = {
  station: ['臺北車站', 'Taipei Main Station'], quay: ['大佳河濱', 'Dajia Riverside'],
  grand: ['圓山大飯店', 'Grand Hotel'], metro: ['士林', 'Shilin'],
  palace: ['故宮博物院', 'National Palace Museum'], yangming: ['陽明山', 'Yangmingshan'],
  cape: ['北海岸', 'North Coast'], islets: ['離島航線', 'Island Route'],
  levee: ['基隆河堤頂', 'Keelung Riverside'],
  xinyi: ['信義商圈', 'Xinyi District'], dome: ['臺北大巨蛋', 'Taipei Dome'],
  ridge: ['劍南山', 'Mt. Jiannan'], dazhi: ['大直', 'Dazhi'], market: ['夜市', 'Night Market'],
  wharf: ['大稻埕碼頭', 'Dadaocheng Wharf'], yanping: ['台北橋', 'Taipei Bridge'],
  shezi: ['社子島', 'Shezi Island'], port: ['堤外便道', 'Riverside Access'],
  wetland: ['社子濕地', 'Shezi Wetlands'], reserve: ['關渡自然公園', 'Guandu Nature Park'],
  guandu: ['關渡大橋', 'Guandu Bridge'], estuary: ['紅樹林', 'Hongshulin'],
  town: ['淡水老街', 'Tamsui Old Street'], pier: ['漁人碼頭', 'Fisherman’s Wharf']
}
const warnings = {
  portalJump: ['自強隧道', 'ZIQIANG  /  89 m'], valleyJump: ['飛越山澗', 'RAVINE  /  141 m'],
  islandJump: ['跨島飛躍', 'ISLANDS  /  170 m'],
  marina: ['飛越船塢', 'MARINA  /  161 m'], cove: ['海蝕灣', 'COVE  /  195 m'],
  openSea: ['跨海飛躍', 'OCEAN  /  261 m'], coil: ['噴射線圈', 'ORBITAL INJECTOR'],
  zeroG: ['低重力跳躍', 'LOW GRAVITY'],
  dive: ['天際俯衝', 'SKY DIVE'], tube: ['電磁圓筒', 'MAGNETIC TUBE'],
  pontoon: ['水上浮橋', 'FLOATING BRIDGE'],
  rooftop: ['屋頂飛躍', 'ROOFTOPS  /  140 m'], ravine: ['飛越山谷', 'RAVINE  /  175 m'],
  keelung: ['飛越基隆河', 'KEELUNG RIVER  /  225 m'],
  loop: ['垂直迴圈', 'LOOP  360°'], wall: ['牆面騎行', 'WALL RIDE'],
  inlet: ['碼頭飛躍', 'WHARF  /  88 m'], channel: ['飛越淡水河', 'RIVER  /  146 m'],
  mouth: ['河口大飛躍', 'ESTUARY  /  205 m'], spiral: ['螺旋高架', 'SKY SPIRAL'],
  roll: ['空中翻滾', 'BARREL ROLL'], bends: ['連續彎道', 'SHARP TURNS'], fork: ['高架捷徑', 'EXPRESS']
}

export function createObjects(scene, course) {
  const templates = { charge: cell(), crosswalk: crosswalk() }
  const booster = padMaterial()
  for (const kind of ['post', 'gate']) templates[kind] = obstacle(kind, course.stage === 'night')
  const entries = []
  function place(e, obj, offset = 0) {
    const f = course.ridingFrame(e.d, e.alt, e.x)
    const base = new T.Group()
    base.position.copy(f.p).addScaledVector(f.right, e.x + offset)
    base.quaternion.copy(f.q)
    base.add(obj)
    scene.add(base)
    entries.push({ e, base, obj })
  }
  for (const e of course.events) {
    if (['relay', 'crest', 'ignition', 'uplink'].includes(e.kind)) continue
    if (e.kind === 'sign') place(e, roadSign(...signs[e.name]), -7.12)
    else if (e.kind === 'warning') {
      const arrow = e.label === 'fork' ? (e.x < 0 ? '↖' : '↗') : '↑'
      const high = course.stage === 'sunset' && (e.label === 'zeroG' || course.at(e.d).p.y > 1800)
      place(e, roadSign(...warnings[e.label], true, arrow, false, high), -e.x)
    } else if (e.kind === 'pad') place(e, pad(course, e, booster))
    else place(e, templates[e.kind].clone())
  }
  const title = { night: '霓虹台北', sunset: '暮光軌道', day: '河濱狂飆' }[course.stage]
  const start = course.stage === 'sunset' ? 32 : 10
  for (const [d, text, english] of [[start, title, 'START'], [course.length, '終 點', 'FINISH']]) {
    // The station has its own overhead gantry. Keep the same timing stripe.
    const terminal = course.stage === 'sunset' && d === course.length
    const flag = terminal ? new T.Group() : roadSign(text, english, true, '', true)
    const check = paint(512, 64, g => {
      g.fillStyle = '#112335'
      g.fillRect(0, 0, 512, 64)
      g.fillStyle = '#fff'
      for (let k = 0; k < 16; k++) g.fillRect(k * 32, k % 2 * 32, 32, 32)
    })
    mesh(flag, new T.PlaneGeometry(9, 1.125).rotateX(-Math.PI / 2), bright(check), 0, .023)
    place({ d, x: 0 }, flag)
  }
  return r => {
    for (const { e, obj, base } of entries) {
      const distance = e.d - r.d
      const behind = r.finished && e.d === course.length ? 175 : 5
      base.visible = distance > -behind && distance < 385 && !r.taken.has(e)
      if (!base.visible) continue
      if (e.kind === 'charge') {
        obj.position.y = 1.06 + Math.sin(r.time * 3 + e.d * .083) * .105
        obj.rotation.y = Math.sin(r.time * 2.6 + e.d * .07) * .52
      }
    }
  }
}
