import * as T from 'three'
import { PI, tau, paint, rng, vec, Surface } from './bank-geometry.js'

const { sin, cos, abs } = Math
const ceramic = 0xf5f7f9, alloy = 0xa3acb7, shield = 0x1c222a, graphite = 0x465365
const glazing = 0x122e4b, azure = 0x095ab3, copper = 0xbb7840
const ice = new T.Color(.32, 2.1, 4.2)
const hot = new T.Color(3.9, .08, .017)
const plain = { vertexColors: true, side: T.DoubleSide }

function add(group, surface, options = {}, smooth = false) {
  const geometry = surface.geometry()
  if (smooth) geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ ...plain, roughness: .52, ...options }))
  group.add(mesh)
  return mesh
}

function emit(group, surface, additive = false) {
  const mesh = new T.Mesh(surface.geometry(), new T.MeshBasicMaterial({
    ...plain, transparent: additive, depthWrite: !additive, forceSinglePass: true,
    blending: additive ? T.AdditiveBlending : T.NormalBlending
  }))
  group.add(mesh)
  return mesh
}

// Revolve the same axial conventions for the optics, dishes and engines.
// The vehicles fly along -Z, with the rider looking at their +Z faces.
function lathe(surface, x, y, profile, tint, sides = 24) {
  const p = (a, r, z) => vec(x + r * cos(a), y + r * sin(a), z)
  for (let i = 0; i < sides; i++) {
    const a = i * tau / sides, b = (i + 1) * tau / sides
    for (let j = 1; j < profile.length; j++) {
      const [z1, r1] = profile[j - 1], [z2, r2] = profile[j]
      surface.quad(p(a,r1,z1), p(b,r1,z1), p(b,r2,z2), p(a,r2,z2), tint)
    }
  }
}

function panelMap() {
  const random = rng(4018)
  return paint(512, 768, ctx => {
    ctx.fillStyle = '#d7bf8f'
    ctx.fillRect(0, 0, 512, 768)
    for (let y = 0; y < 768; y += 32) {
      for (let x = 0; x < 512; x += 32) {
        const g = ctx.createLinearGradient(x, y, x + 32, y + 32)
        g.addColorStop(0, random() < .5 ? '#0d2c78' : '#1a429a')
        g.addColorStop(1, '#2372ca')
        ctx.fillStyle = g
        ctx.fillRect(x + .5, y + .5, 31, 31)
        ctx.fillStyle = '#9cbbdb88'
        for (let n = 6; n < 32; n += 7) ctx.fillRect(x + n, y + 1, .62, 30)
      }
    }
    ctx.fillStyle = '#f4d793'
    for (let y = 128; y < 768; y += 128) ctx.fillRect(0, y - 1, 512, 2)
  })
}

function satellite() {
  const group = new T.Group()
  const frame = new Surface(), foil = new Surface(), arrays = new Surface(), lamps = new Surface()
  const random = rng(813)
  // Faceted folds in the multilayer insulation catch sharp glints as the
  // spacecraft changes attitude. Hold both ends against the retaining bands.
  const sides = 48
  for (let j = 0; j <= 20; j++) {
    for (let i = 0; i < sides; i++) {
      const a = i * tau / sides
      const radius = 3.34 / cos((i % 6 - 3) * tau / sides) + random() * .135
      const ix = foil.positions.length / 3
      const p = vec(radius * cos(a), radius * sin(a), -3 + .3 * j + (j && j < 20 ? random() * .18 : 0))
      foil.vertex(p, vec(cos(a), sin(a), 0), new T.Color(0xffbd44).multiplyScalar(.65 + random() * .81), i / sides, j / 20)
      if (!j) continue
      const k = i ? ix - 1 : ix + sides - 1
      foil.faces.push(k - sides, ix - sides, ix, k - sides, ix, k)
    }
  }
  lathe(frame, 0, 0, [[-3.4,0],[-3.4,3.63],[-2.89,3.63]], graphite, 8)
  lathe(frame, 0, 0, [[2.94,3.71],[3.28,3.71],[3.28,0]], alloy, 8)
  lathe(foil, 0, 0, [[3.29,3.28],[3.47,3.19],[3.5,1.27]], 0xfcbc43, 24)
  for (const z of [-2.78, 0, 2.78]) lathe(frame, 0, 0, [[z,3.68],[z+.12,3.68]], graphite, 8)
  for (const sign of [-1, 1]) {
    const local = u => vec(sign * u, 0, 0)
    frame.tube([local(3), local(4.52), local(4.56), local(6)], [.68,.68,.31,.31], alloy, 14)
    for (let k = 0; k < 3; k++) {
      const a = 5.74 + 5.28 * k, b = a + 5.1
      const x = sign * (a + b) / 2
      arrays.quad(vec(sign*a,-4,0), vec(sign*b,-4,0), vec(sign*b,4,0), vec(sign*a,4,0), 0xffffff)
      for (const t of [-1, 1]) {
        frame.block(x, 4 * t, 0, 5.29, .158, .22, alloy)
        frame.block(x + t * 2.56, 0, 0, .132, 8.14, .187, graphite)
        if (!k) frame.tube([local(4.53), vec(sign * 5.78, 2.95 * t, 0)], .087, copper)
      }
      frame.block(x, 0, -.17, 5.3, .29, .22, alloy)
    }
    frame.block(sign * 2.96, -.88, 1.88, 1.8, 2, 2.35, graphite)
    for (let k = 0; k < 5; k++) frame.block(sign * 3.37, -1.61 + k * .34, 1.86, 1.12, .13, 2.2, ceramic)
    const base = vec(sign * 1.83, 2.24, 2.18)
    const tip = vec(sign * 4.5, 7.42, 3.97)
    frame.tube([base, tip], [.173,.087], alloy, 8)
    frame.tube([tip, vec(sign * 4.74, 8, 4.17)], .17, graphite, 9)
    lamps.tube([tip, vec(sign * 4.53, 7.65, 4.07)], .2, sign > 0 ? ice : hot)
  }

  function dish(x, y, z, r) {
    const rings = [[z - .3, .02]]
    for (let i = 0; i <= 10; i++) {
      const u = 1 - i / 10
      rings.push([z + .41 * r * u * u, .01 + r * u])
    }
    lathe(frame, x, y, rings, ceramic, 40)
    lathe(frame, x, y, [[z + .39*r, r+.05], [z + .422*r, r+.05], [z + .42*r, r-.13]], graphite, 40)
    for (let i = 0; i < 3; i++) {
      const a = i * tau / 3
      frame.tube([vec(x + cos(a) * r, y + sin(a) * r, z + .4*r), vec(x,y,z+1.12*r)], .026 * r, alloy)
    }
    lathe(frame, x, y, [[z+.95*r, .18*r], [z+1.21*r,.12*r], [z+1.21*r,.01]], copper, 16)
  }
  lathe(frame, 0, 0, [[2.8, 1.4], [3.84, 1.24]], graphite)
  dish(.54, .42, 3.85, 3.19)
  frame.tube([vec(-1, -1, 2.8), vec(-3.65,-3.5,4.6)], .25, graphite)
  dish(-3.65,-3.5,4.6,1.61)
  frame.block(1.54,-3.41,1.37, 2.2, 2.26, 3.82, ceramic)
  for (const x of [1, 2.07]) {
    lathe(frame, x,-3.78, [[3.24,.49],[3.97,.43],[3.97,.33]], graphite, 16)
    lathe(lamps, x,-3.78, [[3.9,.34],[3.91,.01]], new T.Color(.11,.36,1.52), 16)
  }
  add(group, foil, { metalness: .62, roughness: .29, flatShading: true })
  add(group, frame, { metalness: .28 })
  add(group, arrays, { map: panelMap(), metalness: .27, roughness: .26 })
  emit(group, lamps)
  return group
}

function insignia() {
  return paint(768, 192, ctx => {
    ctx.fillStyle = '#eb1529'
    ctx.fillRect(0, 0, 288, 192)
    ctx.fillStyle = '#051989'
    ctx.fillRect(0, 0, 144, 96)
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    for (let i = 0; i < 24; i++) {
      const r = i % 2 ? 22 : 36
      ctx.lineTo(72 + r * cos(tau * i / 24), 48 + r * sin(tau * i / 24))
    }
    ctx.fill()
    for (const [r, color] of [[21,'#051989'], [18,'#fff']]) {
      ctx.beginPath()
      ctx.arc(72, 48, r, 0, tau)
      ctx.fillStyle = color
      ctx.fill()
    }
    ctx.fillStyle = '#102854'
    ctx.font = '900 163px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('TW', 516, 103)
  })
}

// Station, half-width, crown height and keel height of the lifting body.
// The nose flattens into a broader ceramic belly at the wing roots.
const profile = [
  [-21,.07,-.43,-.54], [-20.7,.91,.02,-1.03], [-19.92,1.56,.36,-1.73],
  [-18.4,2.07,.82,-2.18], [-16.48,2.51,1.46,-2.52], [-14.74,2.92,2.62,-2.69],
  [-13.23,3.16,3.47,-2.84], [-11.35,3.36,3.9,-2.96], [-8.2,3.56,4.07,-3.09],
  [-4,3.67,3.91,-3.15], [2,3.7,3.8,-3.18], [8,3.69,3.75,-3.14], [12.32,3.61,3.61,-3.09],
  [15.04,3.53,3.32,-2.97], [16.41,3.17,2.85,-2.74], [16.46,.01,0,0]
]

function skin(z, angle, offset = 0) {
  let j = 1
  while (j + 1 < profile.length && z > profile[j][0]) j++
  const a = profile[j - 1], b = profile[j]
  const f = (z - a[0]) / (b[0] - a[0])
  const value = n => T.MathUtils.lerp(a[n], b[n], f)
  const high = value(2), low = value(3), up = cos(angle)
  const y = (high + low) * .5 + up * ((high - low) * .5 + offset)
  return vec(sin(angle) * (value(1) + offset), y, z)
}

function fuselage(hull, trim, markings) {
  const n = 48
  for (let j = 0; j < profile.length; j++) {
    const z = profile[j][0]
    for (let i = 0; i <= n; i++) {
      const angle = tau * (i / n - .5)
      const black = abs(angle) > 1.99 || z < -19.7 || z > 16.3
      const ix = hull.positions.length / 3
      hull.vertex(skin(z, angle), vec(0,1,0), new T.Color(black ? shield : ceramic), angle, z / 3.4)
      if (i && j) {
        const k = ix - n - 1
        hull.faces.push(k - 1, k, ix, k - 1, ix, ix - 1)
      }
    }
  }
  function strip(z, end, a, b, color, offset = .035) {
    const count = Math.ceil(abs(a - b) * 20)
    for (let j = 0; j < count; j++) {
      const u = T.MathUtils.lerp(a, b, j / count), v = T.MathUtils.lerp(a, b, (j + 1) / count)
      trim.quad(skin(z,u,offset), skin(end,u,offset), skin(end,v,offset), skin(z,v,offset), color)
    }
  }
  for (const sign of [-1,1]) {
    for (let j = 4; j < 8; j++) {
      const start = profile[j][0], end = profile[j + 1][0]
      const a = sign * (.065 + (j - 4) * .29)
      const b = sign * (.98 + (j - 4) * .14)
      strip(start, end, a, b, shield)
      strip(start + .16, end - .12, a + sign * .04, b - sign * .042, glazing, .063)
    }
    for (let i = 0; i < 4; i++) {
      const z = -7.32 + i * 1.25
      strip(z, z + .87, 1.17 * sign, 1.47 * sign, graphite)
      strip(z + .07, z + .8, 1.19 * sign, 1.45 * sign, glazing, .057)
    }
    for (let i = 8; i < 12; i++) {
      strip(profile[i][0], profile[i + 1][0], 1.61 * sign, 1.71 * sign, azure)
      strip(profile[i][0], profile[i + 1][0], .054 * sign, .064 * sign, graphite)
    }
    // Decals conform to the curved fuselage on both sides.
    for (let j = 0; j <= 5; j++) {
      for (let i = 0; i <= 10; i++) {
        const ix = markings.positions.length / 3
        const z = 2.2 - sign * (i - 5) * .73
        markings.vertex(skin(z, sign * (1.56 - .102 * j), .067), vec(sign,0,0), new T.Color(0xffffff), i / 10, j / 5)
        if (i && j) markings.faces.push(ix - 12, ix - 11, ix, ix - 12, ix, ix - 1)
      }
    }
  }
}

function wing(frame, lamps, sign) {
  // The taper, camber and leading edge vary independently along the span.
  const point = (u, t, side) => {
    const leading = -11.4 + 32.7 * u - 10.8 * u * u
    const trailing = 15.3 - 1.12 * u
    const h = .12 + (.74 - .66 * u) * sin(t * PI) ** .7
    return vec(sign * (2.15 + u * 12.34), -1.22 + u * u * .86 + h * side, T.MathUtils.lerp(leading, trailing, t))
  }
  for (let i = 0; i < 18; i++) {
    const u = i / 18, v = (i + 1) / 18
    const cuts = [0,.043,.14,.53,.79,.81,.983,1]
    for (const side of [-1,1]) {
      for (let j = 1; j < cuts.length; j++) {
        const a = cuts[j - 1], b = cuts[j]
        const dark = side < 0 || j === 1 || j === 7
        const tint = dark ? shield : j === 5 ? graphite : i === 15 ? azure : ceramic
        frame.quad(point(u,a,side),point(v,a,side),point(v,b,side),point(u,b,side),tint)
      }
    }
    for (const t of [0,1]) frame.quad(point(u,t,-1),point(v,t,-1),point(v,t,1),point(u,t,1),shield)
  }
  frame.tube([point(1,0,0),point(1,.67,0),point(1,1,0)], [.12,.34,.22], graphite, 10)
  lamps.tube([point(1,.76,0),point(1,.91,0)], .35, sign < 0 ? hot : ice, 10)
}

function tail(frame, markings) {
  for (const sign of [-1,1]) {
    const a = vec(sign * .63,3.1,3.2), b = vec(sign * .18,11.82,13.1)
    const c = vec(sign * .14,11.82,16), d = vec(sign * .55,2.6,16.5)
    frame.quad(a,b,c,d,ceramic)
    const nose = vec(0,3.1,2.65), top = vec(0,11.9,12.75)
    frame.quad(nose,top,b,a,shield)
    frame.quad(top,vec(0,11.87,16.01),c,b,azure)
    frame.quad(c,vec(0,11.87,16.01),vec(0,2.65,16.78),d,graphite)
    const p = (u,v) => a.clone().lerp(b,v).lerp(d.clone().lerp(c,v),u).add(vec(sign * .06,0,0))
    frame.quad(p(0,.86),p(0,.97),p(1,.97),p(1,.86),azure)
    const start = sign > 0 ? .9 : .16, end = sign > 0 ? .16 : .9
    markings.quad(p(start,.4),p(end,.4),p(end,.56),p(start,.56),0xffffff)
  }
}

function engine(body, lamps, fire, x, y, radius, z) {
  const part = (surface, rows, tint) => lathe(surface, x, y,
    rows.map(([u,v]) => [z + u * radius,v * radius]), tint)
  part(body, [[-3.3,1.24],[-1.8,1.15],[-1.5,.73],[-1.39,.64],[0,1.02],[.03,.92],[-.74,.58]], shield)
  for (let i = 0; i <= 6; i++) {
    const q = i / 6
    part(body, [[-1.4 + 1.4 * q, .69 + .367 * q],[-1.36 + 1.4 * q,.69 + .367 * q]], alloy)
  }
  part(lamps, [[-.61,.76],[-.49,.57],[-.45,.01]], ice)
  for (const scale of [1,.57]) {
    const p = (a,t) => vec(x + cos(a) * radius * scale * (.85 - .71 * t),
      y + sin(a) * radius * scale * (.85 - .71 * t), z - 18 + t * 9.7 * radius * scale)
    for (let j = 0; j <= 4; j++) {
      const t = j / 4
      const color = new T.Color(.039,.59,2.08).multiplyScalar((1 - t) ** 2 * (scale > .6 ? .48 : 1.34))
      for (let i = 0; i <= 16; i++) {
        const k = fire.positions.length / 3
        fire.vertex(p(i * tau / 16,t),vec(0,0,1),color,0,0)
        if (i && j) fire.faces.push(k-18,k-17,k,k-18,k,k-1)
      }
    }
  }
}

function shuttle() {
  const group = new T.Group()
  const hull = new Surface(), body = new Surface(), labels = new Surface(), lamps = new Surface(), fire = new Surface()
  fuselage(hull, body, labels)
  tail(body, labels)
  for (const side of [-1,1]) {
    wing(body, lamps, side)
    lathe(body, side * 3.44, 1.38, [[7,.07],[8.4,.74],[10.6,1.31],[14.54,1.28],[16.48,.93],[16.48,.1]], ceramic)
    engine(body, lamps, fire, side * 3.51, 1.37, .69, 17.72)
    engine(body, lamps, fire, side * 1.44, -1.03, 1.31, 18.05)
  }
  engine(body, lamps, fire, 0, 1.24, 1.23, 18)
  const tiles = paint(512,512, ctx => {
    const rand = rng(291)
    ctx.fillStyle = '#9b9ca3'
    ctx.fillRect(0,0,512,512)
    for (let x = 0; x < 512; x += 32) {
      for (let y = 0; y < 512; y += 32) {
        ctx.fillStyle = rand() < .24 ? '#efeff2' : '#fbfbfd'
        ctx.fillRect(x + .54,y + .54,31,31)
      }
    }
  }, true)
  add(group, hull, { map: tiles, roughness: .63 }, true)
  add(group, body, { metalness: .22, roughness: .39 })
  add(group, labels, { map: insignia(), alphaTest: .38 })
  emit(group, lamps)
  const plume = emit(group, fire, true)
  plume.name = 'Exhaust'
  plume.position.z = 18
  return group
}

export function createShuttle(scene, course) {
  const arrival = course.sections.find(s => s.kind === 'ascent').main.end
  const orbitalHeight = arrival.y
  const links = -course.at(course.chapters.find(c => c.name === 'zeroG').d).p.z
  const finish = -course.at(course.length).p.z
  const satelliteA = satellite(), shuttleA = shuttle()
  const spacecraft = [satelliteA, satelliteA.clone(), shuttleA, shuttleA.clone()]
  scene.add(...spacecraft)
  // Park on the two raised decks in the finish hall with engines cold.
  const berthed = new T.Group()
  for (const [side, z] of [[1, 121], [-1, 49], [1, -47], [-1, -95]]) {
    const craft = shuttleA.clone()
    craft.getObjectByName('Exhaust').visible = false
    craft.position.set(side * 28.7, 4.16, z)
    craft.rotation.y = side * .11
    craft.scale.setScalar(.75)
    berthed.add(craft)
  }
  berthed.position.copy(course.at(course.length).p)
  scene.add(berthed)
  const plumes = spacecraft.slice(2).map(craft => craft.getObjectByName('Exhaust'))
  const smooth = T.MathUtils.smoothstep
  return (pose, race) => {
    const s = -pose.p.z, t = race.time
    berthed.visible = s > finish - 380
    for (let i = 0; i < 2; i++) {
      const sat = spacecraft[i], ship = spacecraft[i + 2], side = i ? 1 : -1
      sat.position.set(i ? -82 : -36, orbitalHeight + (i ? 92 : 24), i ? -links + 315 : arrival.z + 36)
      sat.visible = s < -sat.position.z + 65 && pose.p.distanceToSquared(sat.position) < 1800 ** 2
      sat.rotation.set(.31 + .11 * sin(t * .17 + i), .36 + .22 * cos(t * .22), side * .41 + .12 * sin(t * .37))
      // Match the escort to progress so that even riders who brake through
      // the low-gravity section see the approach and overtake.
      // Peel away in front of the pressure shell while the rider enters.
      const turn = i ? smooth(s, finish-670, finish-348) : 0
      const station = i ? finish - 564 + 268 * turn : links + 153 + 384 * smooth(s,links-80,links+661)
      ship.position.set(side * (34 + 79 * turn * turn + .84 * sin(t * .52)), orbitalHeight + 19 + 1.2 * sin(t * .57), -station)
      ship.visible = s < station + 62 && station - s < 1350
      ship.rotation.set(.039, side * .082 - .58 * turn, side * .19 + .048 * sin(t * .66))
      plumes[i].scale.z = 1 + .061 * sin(t * 24 + i) + .043 * sin(t * 37)
    }
  }
}
