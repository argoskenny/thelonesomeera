import * as T from 'three'
import { point, yaw, stations, benchOffsets, ease, clamp } from './route.js'
import { formatTime } from './simulation.js'
import { Works, halo, sign } from './rail-parts.js'

const grey = 0x727b7d
const ivory = 0xe3e1d4
const dark = 0x2f3533
const amber = 0xe7b249

function nameplate(m, index) {
  return sign(m, 'nameplate' + index, 1024, 424, (ctx, text) => {
    const actual = stations[index]
    ctx.fillStyle = '#faf9ee'
    ctx.fillRect(0, 0, 1024, 424)
    ctx.fillStyle = '#266e59'
    ctx.fillRect(0, 218, 1024, 46)
    ctx.fillStyle = '#fbf9eb'
    ctx.beginPath()
    ctx.arc(512, 241, 27, 0, 2 * Math.PI)
    ctx.fill()
    ctx.fillStyle = '#bc3725'
    ctx.beginPath()
    ctx.arc(512, 241, 18, 0, 2 * Math.PI)
    ctx.fill()
    text(actual.name.split('').join('  '), 512, 91, 138, '#101819', 700)
    text(actual.en, 512, 181, 54, '#101819', 600)
    text('東 海 岸 線', 512, 344, 36, '#52756a', 600)
    for (const dir of [-1,1]) {
      const neighbor = stations[index + dir]
      if (!neighbor) continue
      const x = 512 + 342 * dir
      text(neighbor.name.split('').join(' '), x, 321, 71)
      text(neighbor.en, x, 385, 41, '#263539', 500)
      ctx.fillStyle = '#f9f9f0'
      ctx.beginPath()
      ctx.moveTo(512 + dir * 387, 225)
      ctx.lineTo(512 + dir * 416, 241)
      ctx.lineTo(512 + dir * 387, 257)
      ctx.fill()
    }
  })
}

function tactile(m) {
  const tile = sign(m, 'warning-tiles', 256, 256, ctx => {
    ctx.fillStyle = '#8d6931'
    ctx.fillRect(0, 0, 256, 256)
    ctx.fillStyle = '#e0ab32'
    ctx.fillRect(3, 3, 250, 250)
    for (let x = 26; x < 256; x += 51) {
      for (let y = 26; y < 256; y += 51) {
        const g = ctx.createLinearGradient(x - 13, y - 13, x + 13, y + 13)
        g.addColorStop(0, '#ffe395')
        g.addColorStop(.53, '#efb843')
        g.addColorStop(.92, '#966824')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(x, y, 17, 0, 2 * Math.PI)
        ctx.fill()
      }
    }
  })
  tile.map.wrapS = tile.map.wrapT = T.RepeatWrapping
  return tile
}

function shelter(b, s, length, paint, full) {
  const m = b.m
  const center = s - length / 2
  const width = full ? 5.92 : 4.91
  const ridge = 1.54 + width / 2
  const angle = full ? .123 : .084
  const crown = 5.53
  // A shallow pitched, ribbed metal roof with turned-down fascia and drain pipes.
  for (const side of [-1, 1]) {
    const edge = ridge + side * width / 2
    b.at(center, ridge + side * width / 4, crown - width * angle / 4, width / 2 + .04,
      .13, length, 0xd1d3cd, m.paint, 0, -side * angle)
    b.at(center, edge, crown - width * angle / 2 - .117, .148, .39, length + .03, paint)
    b.at(center, edge - side * .037, crown - width * angle / 2 - .29, .235, .04, length, 0xadad9b)
    for (let off = .2; off <= width / 2; off += .39)
      b.at(center, ridge + off * side, crown - off * angle + .071, .063, .074, length, 0xb0bbb6)
  }
  b.at(center, ridge, crown + .087, .337, .135, length, grey)
  b.at(center, ridge, 4.92, .343, .36, length, paint)
  const bays = Math.round(length / 7.7)
  for (let k = 0; k <= bays; k++) {
    const pos = s - k * (length - .86) / bays - .43
    b.at(pos, ridge, 3.13, .221, 3.93, .31, paint)
    b.at(pos, ridge, 1.413, .426, .505, .48, 0xcac9bc, m.cast)
    b.at(pos, ridge, 2.06, .257, .792, .356, 0xb5c5b1)
    b.at(pos, ridge, 4.895, width, .138, .175, paint)
    for (const side of [-1, 1]) {
      b.at(pos, ridge + side * width / 4, crown - width * angle / 4 - .12,
        width / 2, .147, .202, paint, m.paint, 0, -side * angle)
      b.beam(point(pos, ridge, 4.03), point(pos, ridge + side * 1.62, 4.91), .11, .13, paint)
    }
    if (k % 3 === 0) {
      b.post(pos + .245, ridge + .13, 3.075, .112, 3.85, grey)
      b.at(pos + .245, ridge + 1.06, 4.938, 1.92, .101, .108, grey)
    }
    if (k === bays) break
    b.at(pos - 3.32, ridge - 1.27, 4.971, .245, .108, 2.88, 0x707777)
    b.at(pos - 3.32, ridge - 1.27, 4.881, .171, .086, 2.72, 0xf5f7de, m.bulb)
    if (k % 3 === 0) {
      const side = sign(m, 'platform-1', 512, 256, (ctx, text) => {
        ctx.fillStyle = '#173d54'
        ctx.fillRect(0, 0, 512, 256)
        text('1', 83, 130, 208, 'white')
        text('月  台', 332, 92, 96, 'white')
        text('Platform', 332, 183, 54, 'white', 500)
      })
      b.at(pos + .25, ridge - .997, 4.198, 1.22, .651, .117, dark)
      b.board(pos + .183, ridge - .997, 4.198, 1.176, .588, side)
      b.board(pos + .317, ridge - .997, 4.198, 1.176, .588, side, Math.PI)
      for (const dx of [-1.32, -.62])
        b.at(pos + .25, ridge + dx, 4.727, .045, .423, .041, grey)
    }
  }
}

function serviceDisplay(b, stop, index) {
  const terminal = index === stations.length - 1
  const panel = sign(b.m, 'service' + index, 1024, 256, (ctx, text) => {
    ctx.fillStyle = '#101515'
    ctx.fillRect(0, 0, 1024, 256)
    ctx.fillStyle = '#294448'
    ctx.fillRect(0, 0, 1024, 92)
    text('東海岸線   East Coast Line', 299, 48, 42, '#dfe2df')
    text('408', 121, 178, 102, '#f7e18c')
    text('自強號', 422, 153, 77, '#ff7854')
    text('TZE-CHIANG', 422, 219, 36, '#ff9966')
    text(terminal ? '終點站' : '海   岬', 802, 153, 78, '#ffcd5b')
    text(terminal ? 'Terminal' : 'Haijia', 802, 218, 39, '#ffcc66')
  })
  panel.emissiveIntensity = .77
  for (const offset of [30.2, 81.3]) {
    const s = stop.s - offset
    b.at(s, 4.166, 3.887, 3.586, .957, .218, 0x333c39)
    b.at(s, 4.166, 4.369, 3.651, .066, .295, 0x707471)
    for (const x of [2.952, 5.383]) b.post(s, x, 4.728, .055, .756, 0x727c7c)
    b.board(s - .119, 4.166, 3.887, 3.488, .872, panel)
    b.board(s + .119, 4.166, 3.887, 3.488, .872, panel, Math.PI)
  }
  const ctx = panel.map.image.getContext('2d')
  let last = -1
  return (time, s) => {
    if (Math.floor(time) === last || s < stop.s - 230 || s > stop.s + 85) return
    last = Math.floor(time)
    ctx.fillStyle = '#294448'
    ctx.fillRect(601, 0, 423, 92)
    ctx.fillStyle = '#e9f1e8'
    ctx.font = 'bold 64px monospace'
    ctx.fillText(formatTime(time), 815, 48)
    panel.map.needsUpdate = true
  }
}

function benches(b, s, paint) {
  b.at(s, 4.81, 1.45, .315, .116, 3.44, grey)
  for (const dz of [-1.43, 1.43]) {
    b.at(s + dz, 4.81, 1.307, .137, .347, .118, grey)
    b.at(s + dz, 4.81, 1.18, .517, .064, .171, dark)
  }
  for (let k = 0; k < 6; k++) {
    const pos = s - 1.47 + k * .587
    b.at(pos, 4.81, 1.57, .483, .083, .505, paint)
    b.at(pos, 5.078, 1.841, .079, .481, .501, paint, b.m.paint, 0, -.13)
    b.at(pos, 4.58, 1.524, .079, .091, .507, paint)
    for (let i = 0; i < 4; i++) b.at(pos, 5.004, 1.715 + i * .051, .014, .018, .289, 0x4a5e5e)
  }
}

function hall(b, stop, index, paint) {
  const m = b.m
  const s = stop.s - 59
  const length = index === 1 ? 21 : 33
  b.at(s, 8.676, 2.107, 3.35, 5.32, length, 0xe1dbd1, m.cast)
  b.at(s, 8.67, 4.829, 3.78, .258, length + 1, 0xcecfc4, m.cast)
  b.at(s, 8.67, 5.066, 3.83, .239, length + 1.15, paint)
  b.at(s, 6.933, 3.126, .164, 2.469, length - .902, 0x253b41)
  b.at(s, 6.802, 1.893, .33, .109, length - .58, grey)
  b.at(s, 6.829, 3.976, .21, .071, length - .5, 0x828782)
  for (let d = -length / 2; d <= length / 2; d += 1.5) {
    const thick = (d + length / 2) % 6 === 0
    b.at(s + d, 6.82, 2.901, thick ? .42 : .11, thick ? 3.47 : 2.29,
      thick ? .358 : .091, thick ? ivory : grey)
  }
  for (const dir of [-1, 1]) {
    b.at(s + dir * .729, 6.7, 2.526, .156, 2.722, 1.378, 0x193037)
    b.at(s + dir * .136, 6.586, 2.41, .099, .633, .041, 0xbababa)
    b.at(s + dir * .729, 6.61, 2.229, .04, .082, 1.365, amber)
  }
  b.at(s, 6.58, 4.21, .56, .631, 3.15, 0x223b4a)
  const exit = sign(m, 'exit', 768, 140, (ctx, text) => {
    ctx.fillStyle = '#193749'
    ctx.fillRect(0, 0, 768, 140)
    text('↑   出  口     Exit', 384, 72, 87, '#ffda76')
  })
  b.board(s, 6.277, 4.21, 3.08, .573, exit, -Math.PI / 2)
  for (let i = 0; i < 3; i++) {
    b.at(s + i * 1.55 + 3, 9.14, 5.62, .972, .962, 1.41, 0xb1ada1)
    for (let j = 0; j < 8; j++) b.at(s + i * 1.55 + 3, 8.637, 5.33 + .064 * j, .065, .032, 1.28, grey)
  }
}

function vending(b, s) {
  const art = sign(b.m, 'drinks', 384, 768, (ctx, text) => {
    ctx.fillStyle = '#a52e25'
    ctx.fillRect(0, 0, 384, 768)
    ctx.fillStyle = '#f3eedc'
    ctx.fillRect(13, 62, 358, 351)
    text('山 海 冰 飲', 192, 34, 42, 'white')
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 9; i++) {
        const x = 22 + i * 38, y = 74 + j * 108
        ctx.fillStyle = ['#427d7f','#d48745','#a22a25','#58723b','#5d7b95'][Math.floor((i + j) / 2) % 5]
        ctx.fillRect(x, y + 14, 29, 61)
        ctx.fillRect(x + 6, y + 7, 16, 8)
        ctx.fillStyle = 'white'
        ctx.fillRect(x + 1, y + 38, 27, 13)
        ctx.fillStyle = '#6c7880'
        ctx.fillRect(x, y + 87, 29, 14)
      }
    }
    ctx.fillStyle = '#2f3334'
    ctx.fillRect(28, 620, 325, 78)
    ctx.fillRect(279, 448, 70, 112)
    ctx.fillStyle = '#faf9ef'
    ctx.fillRect(292, 472, 45, 9)
    text('涼', 147, 515, 136, 'white')
  })
  b.at(s, 6.112, 2.105, .75, 1.89, .971, 0xb44233)
  b.at(s, 6.106, 1.168, .701, .098, .94, dark)
  b.board(s, 5.727, 2.11, .94, 1.86, art, -Math.PI / 2)
}

export function station(m, stop, index) {
  const b = new Works(m, stop.en + ' station')
  const s = stop.s
  const begin = s - 135, end = s + 20, mid = (begin + end) / 2
  const paint = [0x366c74, 0x8a5144, 0x42596c][index]
  b.at(mid, 4.886, .173, 6.212, 1.49, 155, 0xc3bfb5, m.cast)
  b.at(mid, 4.833, 1.032, 6.371, .237, 155, 0xbaafa0)
  const tiles = tactile(m)
  for (let a = begin; a < end; a += 5) {
    b.strip(a, a + 5, 1.651, 1.158, 8, 1.158, 0xfdf5e3, m.slab, 3.7)
    b.strip(a, a + 5, 1.782, -.52, 1.782, .891, 0xb4afa5, m.slab, 2.6, 0x74706b)
    b.at(a + 2.5, 1.684, 1.011, .119, .121, 4.98, ivory)
    b.at(a + 2.5, 1.789, 1.171, .276, .041, 4.976, ivory)
    b.at(a + 2.5, 2.14, 1.173, .116, .028, 4.993, amber)
    b.strip(a, a + 5, 2.34, 1.18, 2.67, 1.18, 0xffffff, tiles, .33)
    b.at(a, 4.961, 1.164, 5.89, .011, .021, grey)
    b.at(a, 1.783, .537, .175, .825, .318, 0xccc7bb, m.cast)
    for (let i = 0; i < 4; i++) b.at(a + .3 + i * 1.25, 1.67, 1.111, .061, .081, .183, amber)
    if (Math.abs(a - s + 59) > 19) {
      b.at(a + 2.5, 7.452, 1.32, .225, .37, 5, 0xc9c5b6, m.cast)
      for (let j = 0; j < 10; j++) b.at(a + .5 * j, 7.46, 1.93, .062, 1.2, .062, grey)
      for (const y of [1.568, 2.451]) b.at(a + 2.5, 7.46, y, .092, .084, 5.02, grey)
    }
  }
  if (index === 1) shelter(b, s - 20, 82, paint, false)
  else shelter(b, s + 13, 136, paint, true)
  hall(b, stop, index, paint)
  for (const [i, offset] of benchOffsets.entries()) benches(b, s - offset, i % 2 ? 0x708e99 : 0x446e79)
  vending(b, s - 54)
  vending(b, s - 93)
  const signboard = nameplate(m, index)
  const direction = sign(m, 'stop-marker', 256, 256, (ctx, text) => {
    ctx.fillStyle = '#1f373e'
    ctx.fillRect(0, 0, 256, 256)
    ctx.lineWidth = 10
    ctx.strokeStyle = '#ede7cb'
    ctx.strokeRect(7, 7, 242, 242)
    text('6', 128, 144, 212, '#fff9eb')
  })
  b.post(s, 1.949, 1.655, .081, 1.025, 0x5b6764)
  b.at(s, 1.949, 2.171, .46, .46, .118, dark)
  b.board(s - .069, 1.949, 2.171, .45, .45, direction)
  b.board(s + .069, 1.949, 2.171, .45, .45, direction, Math.PI)
  for (const offset of [8.7, -130.4]) {
    const pos = s + offset
    b.at(pos, 3.81, 3.09, 2.986, 1.314, .171, 0x435557)
    b.board(pos - .098, 3.81, 3.09, 2.875, 1.186, signboard)
    b.board(pos + .098, 3.81, 3.09, 2.875, 1.186, signboard, Math.PI)
    for (const dx of [-1.19,1.19]) {
      b.post(pos, 3.81 + dx, 1.814, .098, 1.31, grey)
      b.at(pos, 3.81 + dx, 1.205, .223, .092, .243, grey)
    }
    b.at(pos, 3.81, 3.8, 3.12, .121, .419, 0x627d7f)
    b.at(pos - .147, 3.81, 3.718, 2.89, .042, .123, 0xfff7db, m.bulb)
  }
  for (const d of [28, 67, 115]) {
    b.at(s - d, 5.699, 3.147, .139, 1.06, 2.55, grey)
    b.board(s - d, 5.622, 3.147, 2.418, 1.012, signboard, -Math.PI/2)
    for (const dz of [-.949, .949]) b.post(s - d + dz, 5.699, 1.932, .091, 1.6, grey)
  }
  // End railings, service stairs and a weathered utility cabinet.
  for (const dir of [-1,1]) {
    const anchor = dir === 1 ? end : begin
    for (let j = 0; j < 10; j++) {
      const y = 1.135 - j * .164
      b.at(anchor + dir * (.13 + .274 * j), 3.19, y - .098, 1.38, .197, .299, 0xe3e3d9, m.cast)
      if (j % 3 === 0) b.post(anchor + dir * (.13 + .274 * j), 3.842, y + .477, .052, .954, grey)
    }
    b.beam(point(anchor, 3.842, 2.09), point(anchor + 2.81 * dir, 3.842, .516), .068, .068, grey)
    for (let j = 0; j < 8; j++) b.at(anchor, 3.851 + j * .526, 1.628, .063, .953, .063, grey)
    for (const y of [1.657, 2.08]) b.at(anchor, 5.667, y, 3.771, .058, .058, grey)
    b.at(anchor - dir * 1.83, 6.067, 1.806, .665, 1.329, 1.228, 0x9ea294)
    b.at(anchor - dir * 1.83, 6.067, 2.484, .719, .098, 1.296, grey)
  }
  const update = serviceDisplay(b, stop, index)
  return { group: b.finish(), update }
}

// A compact Taiwanese delivery van. Geometry uses the crossing's local frame,
// so the entire vehicle follows the approach ramp without sliding on the tyres.
function van(m, livery) {
  const b = new Works(m, 'Delivery van')
  const cube = new T.BoxGeometry()
  const wheel = new T.CylinderGeometry(.323, .323, .172, 18).rotateX(Math.PI / 2)
  const box = (x,y,z,w,h,d,c,tilt = 0,mat = m.paint) => {
    const q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1), tilt)
    b.instance(cube, mat, c, new T.Vector3(x,y,z), q, new T.Vector3(w,h,d))
  }
  box(0,.432,0,3.84,.251,1.66,dark)
  box(0,.71,0,4.01,.553,1.711,livery)
  box(-.516,1.279,0,2.976,.953,1.684,livery)
  box(1.224,1.293,0,.898,.659,1.603,0x1b353a)
  box(1.697,1.349,0,.11,.922,1.611,0x376170,.51)
  box(-.258,1.756,0,3.454,.146,1.701,livery)
  box(1.955,.897,0,.14,.293,1.59,livery)
  box(2.036,.779,0,.054,.243,.843,dark)
  box(2.063,.526,0,.158,.131,1.764,0x585d58)
  box(2.153,.551,0,.022,.155,.385,ivory)
  for (const side of [-1,1]) {
    const z = side * .861
    box(.303,1.326,z,.793,.534,.022,0x293f43)
    box(.476,1.412,z,.424,.309,.033,0x35535a)
    box(1.183,1.323,z,.929,.611,.035,0x263d41)
    box(1.72,1.363,z,.105,.859,.071,livery,.508)
    box(1.487,1.223,side * .952,.132,.171,.193,0x263034)
    box(.783,1.319,z,.076,.656,.057,dark)
    box(.883,.899,side * .881,.165,.062,.041,dark)
    box(-1.966,.984,side * .832,.137,.39,.112,0xaa3121)
    box(-.692,.594,side * .867,2.33,.043,.017,grey)
    box(2.024,.823,side * .634,.052,.225,.343,0xffebbf,0,m.bulb)
    for (const x of [-1.327,1.32]) {
      const pos = new T.Vector3(x, .325, side * .814)
      b.instance(wheel, m.paint, 0x1c2022, pos, new T.Quaternion(), new T.Vector3(1,1,1))
      pos.z += side * .026
      b.instance(wheel, m.paint, 0xbfc1ba, pos, new T.Quaternion(), new T.Vector3(.62,.62,1))
      pos.z += side * .032
      b.instance(wheel, m.paint, grey, pos, new T.Quaternion(), new T.Vector3(.28,.28,1))
    }
  }
  return b.finish()
}

function barrier(m, s, side) {
  const gate = new T.Group()
  gate.position.copy(point(s - side * 3.863, -2.1 + side * 6.43, 1.014))
  gate.rotation.y = yaw(s) + (side > 0 ? 0 : Math.PI)
  const arm = new T.Group()
  const stripes = new T.InstancedMesh(new T.BoxGeometry(.083,.101,.426), m.paint, 10)
  for (let i = 0; i < 10; i++) {
    stripes.setMatrixAt(i, new T.Matrix4().makeTranslation(0,0,-.426 * (i + .5)))
    stripes.setColorAt(i, new T.Color(i % 2 ? amber : 0x212321))
  }
  arm.add(stripes)
  gate.add(arm)
  return { gate, arm }
}

export function crossing(m, s) {
  const b = new Works(m, 'Automatic level crossing')
  const moving = []
  const center = -2.1
  const height = d => -.022 - clamp((Math.abs(d) - 5) / 8) * .394
  const road = (x1, x2, y, z1, z2, color, mat = m.surface) => {
    const from = (x, z) => point(s + z, center + x, height(x) + y)
    b.face(mat, from(x1,z1), from(x2,z1), from(x2,z2), from(x1,z2), color, (x2-x1)/3, (z2-z1)/3)
  }
  for (const side of [-1, 1]) {
    const id = side === 1 ? 1 : 0
    // Leave the two village intersections open to traffic on the parallel roads.
    const junction = 21 - side * center
    for (const [x1,x2] of [[5,13],[13,junction-4],[junction-4,junction+4],[junction+4,30]]) {
      const low = side === 1 ? x1 : -x2
      const high = side === 1 ? x2 : -x1
      road(low, high, 0, -3.68, 3.68, 0xb3afa4, m.road)
      if (x1 === junction - 4) continue
      for (const z of [-3.48, 3.48]) road(low, high, .012, z - .081, z + .081, ivory)
      for (const z of [-.116,.116]) road(low, high, .012, z - .052, z + .052, amber)
      for (const z of [-3.772,3.772])
        b.beam(point(s + z, center + low, height(low) + .04), point(s + z, center + high, height(high) + .04), .186, .178, grey)
    }
    const stop = side * 8.39
    road(stop - .22, stop + .22, .024, id ? -3.48 : .21, id ? -.21 : 3.48, ivory)
    const pos = s - 3.863 * side
    const x = center + side * 6.43
    b.at(pos, x, .462, .592, 1.224, .633, amber)
    b.at(pos, x, .995, .652, .111, .657, dark)
    b.post(pos, x, 2.534, .168, 3.69, dark)
    for (let j = 0; j < 8; j++) b.post(pos, x, 1.25 + j * .396, .183, .213, amber)
    for (const dz of [-.62,.62])
      b.beam(point(pos + dz,x,4.627),point(pos - dz,x,3.57), .178,.178, amber)
    for (const dz of [-.552,.552]) {
      b.at(pos + dz, x, 4.541, .238,.227,.235,dark)
      b.at(pos + dz, x, 3.679, .238,.227,.235,dark)
    }
    b.at(pos, x, 3.169, .327,.595,1.122,dark)
    const lights = []
    for (const d of [-.277, .277]) {
      b.at(pos + d, x + side * .17, 3.328, .394,.074,.48,dark)
      b.at(pos + d, x + side * .174, 3.119, .056,.256,.256,0x923031)
      const p = point(pos + d, x + side * .248, 3.119)
      lights.push(halo(m, b.group, p, 0xff3217, 1.23, .84))
    }
    // A track-facing repeater is visible from the cab.
    b.at(pos, x, 2.33, .468,.283,.414,0x242528)
    b.at(pos - .218, x, 2.33, .134,.141,.039,0xc14024)
    lights.push(halo(m, b.group, point(pos - .249, x, 2.33), 0xff311b, .873, .97))
    const {gate, arm} = barrier(m, s, side)
    const vehicle = van(m, id ? 0x9daab2 : 0x357096)
    arm.userData.motionGroup = vehicle.userData.motionGroup = true
    b.group.add(gate, vehicle)
    moving.push({ arm, side, lights, vehicle, distance: 27 - id * 4 })
  }
  // Segmented rubber deck, leaving a flangeway on the inside of each rail.
  const gaps = [-2.668,-1.532,1.532,2.668]
  for (let i = 0; i <= gaps.length; i++) {
    const left = i === 0 ? -5 : gaps[i-1] + (i % 2 ? .108 : .041)
    const right = i === gaps.length ? 5 : gaps[i] - (i % 2 ? .108 : .041)
    road(left, right, -.009, -3.73, 3.73, 0x777770, m.road)
    b.at(s, center + (left + right) / 2, -.142, right - left, .212, 7.5, 0x343b39)
    for (let k = -3; k < 4; k++) road(left, right, .001, k, k + .025, dark)
    for (const z of [-3.448, 3.448]) road(left, right, .005, z - .064, z + .064, ivory)
  }
  const group = b.finish()
  let last
  return { group, update(time, player, opposing) {
    const proximity = Math.min(Math.max(s - player, player - s - 122), Math.max(opposing - s, s - opposing - 122))
    const danger = proximity < 259
    const closed = Math.max(
      ease(s - 249, s - 158, player) * ease(s + 205, s + 133, player),
      ease(s + 249, s + 158, opposing) * ease(s - 205, s - 133, opposing))
    const dt = clamp(time - (last ?? time), 0, .24)
    last = time
    for (const obj of moving) {
      obj.arm.rotation.x = (1 - closed) * 1.491
      obj.lights.forEach((lamp, index) => {
        lamp.visible = danger && (Math.floor(time * 3.4) + index) % 2 === 0
      })
      const wait = danger && obj.distance >= 10.847
      if (wait) obj.distance = Math.max(10.847, obj.distance - dt * 7.21)
      else obj.distance -= dt * 7.21
      if (obj.distance < -27) obj.distance = 27
      obj.vehicle.position.copy(point(s - 1.841 * obj.side, center + obj.distance * obj.side, height(obj.distance)))
      obj.vehicle.rotation.set(0, yaw(s) + (obj.side > 0 ? Math.PI : 0), 0, 'YXZ')
      if (Math.abs(obj.distance) >= 5 && Math.abs(obj.distance) <= 13)
        obj.vehicle.rotation.z = Math.sign(obj.distance) * .049
    }
  } }
}
