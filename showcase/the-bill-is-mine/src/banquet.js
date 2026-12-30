// Original procedural banquet assets. All dimensions in cm, converted at the scene boundary.
import * as T from 'three'

const TAU = Math.PI * 2
const { sin, cos, abs, pow, sqrt, PI } = Math
const v3 = (x, y, z) => new T.Vector3(x, y, z)
const tau = i => i * TAU
const grain = (x, y, z) => sin(x * 2 + sin(y * 3 + z)) * cos(z * 2.3 - y * .54 + sin(x * 3))
const sq = (x, p = .38) => Math.sign(x) * pow(abs(x), p)

function paint(w, h, f) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  const ctx = el.getContext('2d')
  f(ctx, w, h)
  const map = new T.CanvasTexture(el)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function tabletopMaterials(rnd) {
  const ceramic = (roughness, opts) => new T.MeshStandardMaterial({
    vertexColors: true, roughness, ...opts,
  })
  // Multiple scales of ridges and pits in glazed batter, skin, ginger & herbs.
  const pores = paint(256, 256, (c, w, h) => {
    c.fillStyle = '#d7d7d7'
    c.fillRect(0, 0, w, h)
    for (let s = 12; s >= 1; s /= 2) {
      for (let i = 0; i < 71000 / (s * s); i++) {
        c.fillStyle = rnd() > .42 ? '#fff6' : '#8e8e8e42'
        c.beginPath()
        c.arc(rnd() * w, rnd() * h, s * rnd(), 0, TAU)
        c.fill()
      }
    }
  })
  pores.wrapS = pores.wrapT = T.RepeatWrapping
  const rice = paint(384, 384, (c, w, h) => {
    c.fillStyle = '#a4794e'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 2300; i++) {
      c.save()
      c.translate(rnd() * w, rnd() * h)
      c.rotate(rnd() * TAU)
      const grain = c.createLinearGradient(0, -5, 0, 5)
      grain.addColorStop(0, '#5e2e11')
      grain.addColorStop(.32, '#dea75a')
      grain.addColorStop(.73, '#ffe4a0')
      grain.addColorStop(1, '#954c18')
      c.globalAlpha = rnd() * .55 + .45
      c.fillStyle = grain
      c.beginPath()
      c.ellipse(0, 0, rnd() * 4 + 6, 4.8, 0, 0, TAU)
      c.fill()
      c.restore()
    }
  })
  rice.wrapS = rice.wrapT = T.RepeatWrapping
  const velvet = paint(768, 768, (c, w, h) => {
    c.fillStyle = '#6a1616'
    c.fillRect(0, 0, w, h)
    c.translate(w / 2, h / 2)
    for (let i = 0; i < 30; i++) {
      c.rotate(TAU / 30)
      c.strokeStyle = '#cc8a419e'
      c.lineWidth = 2.4
      c.beginPath()
      c.ellipse(0, 315, 20, 39, 0, 0, TAU)
      c.stroke()
      for (let j = 0; j < 3; j++) {
        c.beginPath()
        c.ellipse(0, 315, 11, 25, j * PI / 3, 0, TAU)
        c.stroke()
      }
    }
    for (const radius of [241, 256, 269, 365, 374]) {
      c.beginPath()
      c.arc(0, 0, radius, 0, TAU)
      c.stroke()
    }
  })
  const porcelain = paint(512, 512, (c, w, h) => {
    // Hand-painted border, crossed foliage and 福 medallions.
    c.fillStyle = '#fffdf4'
    c.fillRect(0, 0, w, h)
    c.translate(w / 2, h / 2)
    function ring(r, col, width) {
      c.beginPath()
      c.lineWidth = width
      c.strokeStyle = col
      c.arc(0, 0, r, 0, TAU)
      c.stroke()
    }
    ring(251, '#b58640', 6)
    ring(243, '#812428', 2)
    ring(211, '#88282b', 2)
    ring(206, '#d7a050', 3)
    ring(145, '#e8c785', 1.3)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 24px serif'
    for (let i = 0; i < 24; i++) {
      c.rotate(TAU / 24)
      if (i % 3 === 0) {
        c.fillStyle = '#a32b23'
        c.fillText('福', 0, -226)
        continue
      }
      for (const s of [-1, 1]) {
        c.save()
        c.scale(s, 1)
        c.beginPath()
        c.strokeStyle = '#b88238'
        c.lineWidth = 2.3
        c.moveTo(-1, -226)
        c.bezierCurveTo(19, -209, 39, -238, 20, -232)
        c.stroke()
        c.beginPath()
        c.ellipse(10, -230, 7, 3.2, -.4, 0, TAU)
        c.fillStyle = '#a82321'
        c.fill()
        c.restore()
      }
    }
  })
  const contact = paint(80, 80, c => {
    const g = c.createRadialGradient(40, 40, 1, 40, 40, 40)
    for (const [r, col] of [[0, '#1e0c04d4'], [.42, '#341808a6'], [.63, '#39160665'], [.79, '#4f16082b'], [1, '#744c2900']]) {
      g.addColorStop(r, col)
    }
    c.fillStyle = g
    c.fillRect(0, 0, 80, 80)
  })
  const label = (name, subtitle, bg, fg, accent, juices) => ceramic(.34, {
    map: paint(768, 256, (c, w, h) => {
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
      for (let i = -4; i < 40; i++) {
        c.beginPath()
        c.strokeStyle = '#ffffff25'
        c.lineWidth = 3
        c.moveTo(i * 24, 0)
        c.lineTo(i * 24 + 95, h)
        c.stroke()
      }
      for (const y of [7, 19, 237, 249]) {
        c.fillStyle = accent
        c.fillRect(0, y, w, 4)
      }
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      for (let i = 0; i < (juices ? 3 : 4); i++) {
        const x = juices ? 128 + i * 256 : 96 + i * 192
        c.fillStyle = accent
        if (juices) {
          c.beginPath()
          c.ellipse(x, 79, 39, 39, 0, 0, TAU)
          c.fill()
          c.beginPath()
          c.ellipse(x + 20, 41, 21, 9, -.5, 0, TAU)
          c.fillStyle = '#366631'
          c.fill()
          c.fillStyle = '#fff'
          c.font = 'bold 31px serif'
          c.fillText('鮮', x, 81)
        }
        c.fillStyle = fg
        c.font = juices ? '900 54px serif' : '900 72px KaiTi, DFKai-SB, serif'
        c.fillText(name, x, juices ? 164 : 114, juices ? 224 : 177)
        c.font = 'bold 25px serif'
        c.fillText(subtitle, x, juices ? 212 : 183, 155)
      }
    }),
  })
  return {
    clay: ceramic(.2), matte: ceramic(.57),
    gold: ceramic(.23, { metalness: .65 }),
    steel: ceramic(.27, { metalness: .83, side: T.DoubleSide }),
    print: ceramic(.2, { map: porcelain }),
    velvet: ceramic(.41, { map: velvet }),
    rice: ceramic(.29, { map: rice, bumpMap: rice, bumpScale: .0016 }),
    glass: ceramic(.09, {
      transparent: true, depthWrite: false, opacity: .24, side: T.DoubleSide, forceSinglePass: true,
    }),
    rim: ceramic(.1, { metalness: .38 }),
    oil: ceramic(.145), herbs: ceramic(.32, { side: T.DoubleSide }),
    roast: ceramic(.34, { map: pores, bumpMap: pores, bumpScale: .0028 }),
    wet: ceramic(.21, { map: pores, bumpMap: pores, bumpScale: .0013 }),
    grain: ceramic(.36, { bumpMap: pores, bumpScale: .0024 }),
    shadow: new T.MeshBasicMaterial({
      vertexColors: true, transparent: true, depthWrite: false, map: contact, polygonOffset: true, polygonOffsetFactor: -1,
    }),
    jar: label('佛跳牆', '御品精燉', '#591a13', '#f6cc76', '#c89742', false),
    guava: label('芭樂汁', '台灣鮮果', '#eff1c6', '#28522f', '#95bb42', true),
    apple: label('蘋果汽水', '經典原味', '#c92213', '#ffefbb', '#ffb61c', true),
    tea: label('烏龍茶', '高山原葉', '#37281a', '#f4dc9e', '#8f9e36', true),
    paper: label('金滿樓', '海鮮餐廳', '#a51913', '#f3be60', '#fcd683', false),
  }
}

// A small height field local to each platter assembly bakes contact shading
// into the folds of food and crockery. No per-frame shadow map for morsels.
function bakeContacts(batches) {
  const maps = new Map()
  const cell = (x, z) => Math.round(x * 2) + 320 + (Math.round(z * 2) + 320) * 640
  const target = [...batches.values()].filter(b => b.group.name && !['shadow', 'glass', 'rim'].includes(b.m))
  for (const { group, xyz } of target) {
    if (!maps.has(group)) maps.set(group, new Float32Array(640 * 640))
    const map = maps.get(group)
    for (let i = 0; i < xyz.length; i += 3) {
      const j = cell(xyz[i], xyz[i + 2])
      const y = xyz[i + 1]
      map[j] = Math.max(map[j], y)
      map[j + 1] = Math.max(map[j + 1], y)
      map[j + 640] = Math.max(map[j + 640], y)
      map[j + 641] = Math.max(map[j + 641], y)
    }
  }
  for (const { group, xyz, rgb } of target) {
    const map = maps.get(group)
    for (let i = 0; i < xyz.length; i += 3) {
      const j = cell(xyz[i], xyz[i + 2])
      const y = xyz[i + 1]
      let hits = 0
      for (const offset of [-2, 3, -1280, 1920, -1282, -1277, 1918, 1923, 2565, -3196, -2564, 3195]) {
        if (map[j + offset] > y + .52) hits++
      }
      const ao = Math.max(.34, 1 - hits * .048 - (map[j] > y + .51 ? .13 : 0))
      rgb[i] *= ao
      rgb[i + 1] *= ao * (.94 + .06 * ao)
      rgb[i + 2] *= ao * (.87 + .13 * ao)
    }
  }
}

// Indexed material batches. Edible submeshes are ordered last so that taking
// a bite changes only the draw range, not scene graph size or GPU buffers.
function kitchen(mat, rnd) {
  const batches = new Map()
  const colorCache = new Map()
  const bodies = []
  let group, order = 0
  let frame = new T.Matrix4()
  const r = (lo, hi) => lo + rnd() * (hi - lo)
  function at(x, y, z, yaw, f, pitch = 0, roll = 0) {
    const prev = frame
    const next = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, 'YXZ'))
    frame = prev.clone().multiply(next.setPosition(x, y, z))
    f()
    frame = prev
  }
  const around = (a, radius, f, y = 0) => at(radius * sin(a), y, radius * cos(a), a, f)
  const place = (g, f) => {
    const prev = group
    group = g
    f()
    group = prev
  }
  const bite = (n, f) => {
    const prev = order
    order = n
    f()
    order = prev
  }
  // Keep a span for each movable object in the shared buffers so a bump
  // can rattle dishes without splitting them into separate draw calls.
  function movable(radius, frequency, amplitude, draw) {
    const pivot = v3().setFromMatrixPosition(frame)
    const starts = new Map()
    for (const [key, b] of batches) starts.set(key, b.xyz.length)
    draw()
    const parts = []
    for (const [key, b] of batches) {
      const start = starts.get(key) ?? 0
      if (b.xyz.length > start && b.m !== 'shadow') parts.push({ key, start, end: b.xyz.length })
    }
    bodies.push({ pivot, parts, radius, frequency, amplitude, age: -1 })
  }
  function batch(m) {
    const key = group.id + ':' + m
    if (!batches.has(key)) {
      batches.set(key, { group, m, xyz: [], rgb: [], uv: [], indices: [], chunks: [], coarse: [] })
    }
    return batches.get(key)
  }
  // u follows the meridian; v goes up, or along the tangent of a strand.
  function net(m, c, n, rows, sample, wrap = true) {
    const b = batch(m)
    const idx = b.xyz.length / 3
    const stride = wrap ? n : n + 1
    if (b.chunks.at(-1)?.order !== order) b.chunks.push({ start: b.indices.length, order })
    const p = v3()
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i < stride; i++) {
        const [x, y, z, l = 1, shade = c, s, t] = sample(i / n, j / rows, j)
        p.set(x, y, z).applyMatrix4(frame)
        if (!colorCache.has(shade)) colorCache.set(shade, new T.Color(shade))
        const color = colorCache.get(shade)
        b.xyz.push(p.x, p.y, p.z)
        b.rgb.push(color.r * l, color.g * l, color.b * l)
        const size = m === 'rice' ? 19 : 7
        b.uv.push(s ?? (p.x + .24 * p.y) / size, t ?? (p.z + .67 * p.y) / size)
        if (i < n && j < rows) {
          const a = idx + j * stride + i, d = idx + j * stride + (i + 1) % stride
          b.indices.push(a, a + stride, d, a + stride, d + stride, d)
        }
      }
    }
    // Reuse positions, normals, colors and textures. Sample the original
    // parametric grid more sparsely for views from across the restaurant.
    if (n * rows < 23 && (m === 'wet' || m === 'herbs' || m === 'oil' || m === 'roast')) return
    const stepX = n >= 10 ? 3 : n >= 6 ? 2 : 1
    const stepY = rows >= 10 && m === 'wet' ? 3 : rows > 3 && !['clay', 'print', 'jar'].includes(m) ? 2 : 1
    if (b.coarse.at(-1)?.order !== order) b.coarse.push({ order, elements: [] })
    const elements = b.coarse.at(-1).elements
    for (let j = 0; j < rows; j += stepY) {
      const delta = Math.min(stepY, rows - j) * stride
      for (let i = 0; i < n; i += stepX) {
        const a = idx + j * stride + i
        const d = idx + j * stride + Math.min(n, i + stepX) % stride
        elements.push(a, a + delta, d, a + delta, d + delta, d)
      }
    }
  }
  function orb(m, col, x, y, z, rx, ry, rz, bump = 0, n = 9, h = 5, deform) {
    net(m, col, n, h, (u, v) => {
      const a = tau(u), b = PI * (v - .5)
      const k = cos(b), dx = k * cos(a), dy = sin(b), dz = k * sin(a)
      const f = grain(dx * 2.7 + x, dy * 2 + y, dz * 2.1 + z)
      const s = 1 + bump * f
      const o = [x + rx * dx * s, y + ry * dy * s, z + rz * dz * s, .78 + dy * .23 + f * bump]
      return deform ? deform(o, dx, dy, dz) : o
    })
  }
  function pot(m, c, profile, n = 36, scaleZ = 1, print = false) {
    const R = Math.max(...profile.map(e => e[0]))
    net(m, c, n, profile.length - 1, (u, v, j) => {
      const a = tau(u), [radius, y, l = 1, color = c] = profile[j]
      const x = radius * cos(a), z = radius * sin(a)
      return [x, y, z * scaleZ, l, color, print ? .5 + x / (2 * R) : 1 - u, print ? .5 + z / (2 * R) : v]
    }, print)
  }
  function hoop(m, c, radius, y, width, scaleZ = 1, n = 32) {
    pot(m, c, [[radius, y - width], [radius + width, y], [radius, y + width], [radius - width, y], [radius, y - width]], n, scaleZ)
  }
  function tube(m, color, coords, thickness, n = 6) {
    const p = coords.map(([x, y, z]) => v3(x, y, z))
    const last = p.length - 1
    let axis = v3(0, 1, 0)
    const stages = []
    for (let i = 0; i <= last; i++) {
      const tangent = p[Math.min(last, i + 1)].clone().sub(p[Math.max(0, i - 1)]).normalize()
      if (abs(axis.dot(tangent)) > .97) axis = v3(1, 0, 0)
      const right = tangent.clone().cross(axis).normalize()
      axis = right.clone().cross(tangent)
      stages.push([right, axis])
    }
    net(m, color, n, last, (u, v, j) => {
      const [x, y, z, radius = thickness, l = 1, c = color, height = radius] = coords[j]
      const [right, up] = stages[j]
      const a = cos(tau(u)) * radius, b = sin(tau(u)) * height
      return [x + a * right.x + b * up.x, y + a * right.y + b * up.y, z + a * right.z + b * up.z, l * (.83 + .17 * sin(tau(u))), c]
    })
  }
  function box(m, c, x, y, z, rx, ry, rz, bump = 0, n = 10, power = .27) {
    net(m, c, n, 6, (u, v) => {
      const a = tau(u), b = PI * (v - .5)
      const s = sq(cos(b), power), f = 1 + bump * grain(x + cos(a), y + sin(b) * 3, z + sin(a))
      return [x + rx * sq(cos(a), power) * s * f, y + ry * sq(sin(b), power) * f, z + rz * sq(sin(a), power) * s * f, .82 + sin(b) * .18]
    })
  }
  function shadow(x, y, z, rx, rz = rx) {
    net('shadow', 0xffffff, 1, 1, (u, v) => [x + (u * 2 - 1) * rx, y, z + (v * 2 - 1) * rz, 1, undefined, u, v], false)
  }
  function bake() {
    const edible = []
    const levels = []
    const orders = new Set()
    bakeContacts(batches)
    for (const [key, { m, group, xyz, rgb, uv, indices, chunks, coarse }] of batches) {
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
      geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
      for (let i = 0; i < chunks.length; i++) chunks[i].end = chunks[i + 1]?.start ?? indices.length
      if (chunks.some(ch => ch.order)) {
        const sorted = []
        const ranges = []
        for (const ch of chunks.sort((a, b) => (b.order || Infinity) - (a.order || Infinity))) {
          if (ch.order && ranges.at(-1)?.order !== ch.order) {
            ranges.push({ order: ch.order, length: sorted.length })
            orders.add(ch.order)
          }
          for (let k = ch.start; k < ch.end; k++) sorted.push(indices[k])
        }
        geometry.setIndex(sorted)
        edible.push({ geometry, ranges })
      } else geometry.setIndex(indices)
      geometry.computeVertexNormals()
      geometry.computeBoundingSphere()
      for (const body of bodies) {
        for (const part of body.parts) {
          if (part.key !== key) continue
          part.pos = geometry.attributes.position
          part.rest = part.pos.array.slice(part.start, part.end)
          part.pos.setUsage(T.DynamicDrawUsage)
        }
      }
      const mesh = new T.Mesh(geometry, mat[m])
      mesh.name = '宴席・' + m
      if (m !== 'shadow' && m !== 'glass') mesh.receiveShadow = true
      if (m === 'shadow') mesh.renderOrder = 1
      group.add(mesh)
      const simple = new T.BufferGeometry()
      simple.attributes = geometry.attributes
      simple.boundingSphere = geometry.boundingSphere
      const indicesLow = [], ranges = []
      for (const ch of coarse.sort((a, b) => (b.order || Infinity) - (a.order || Infinity))) {
        if (ch.order && ranges.at(-1)?.order !== ch.order) ranges.push({ order: ch.order, length: indicesLow.length })
        for (const i of ch.elements) indicesLow.push(i)
      }
      simple.setIndex(indicesLow)
      if (ranges.length) edible.push({ geometry: simple, ranges })
      levels.push({ mesh, geometry, simple })
    }
    batches.clear()
    const sequence = [...orders].sort((a, b) => a - b)
    let bites = 0
    function bump(index) {
      const a = index * PI / 4
      const source = v3(sin(a) * 123, 0, cos(a) * 123)
      for (const body of bodies) {
        const force = Math.exp(-source.distanceTo(body.pivot) / 62)
        if (force < .1) continue
        body.force = force
        body.age = 0
      }
    }
    function settle(dt, clear = false) {
      for (const b of bodies) {
        if (b.age < 0) continue
        const t = b.age += dt
        const complete = clear || t > 1.38
        // Underdamped angular response with a no-penetration tabletop contact.
        const angle = complete ? 0 : b.force * b.amplitude * sin(b.frequency * t) * Math.exp(-4.5 * t)
        const c = cos(angle), s = sin(angle), h = abs(s) * b.radius
        for (const { pos, start, rest } of b.parts) {
          if (complete) pos.array.set(rest, start)
          else for (let j = 0; j < rest.length; j += 3) {
            const x = rest[j] - b.pivot.x, y = rest[j + 1] - b.pivot.y
            pos.array[start + j] = b.pivot.x + c * x - s * y
            pos.array[start + j + 1] = b.pivot.y + s * x + c * y + h
          }
          if (pos.updateRanges.length < 32) pos.addUpdateRange(start, rest.length)
          else {
            pos.clearUpdateRanges()
            pos.addUpdateRange(0, pos.array.length)
          }
          pos.needsUpdate = true
        }
        if (complete) b.age = -1
      }
    }
    function consume() {
      if (bites >= sequence.length) return false
      const key = sequence[bites++]
      for (const { geometry, ranges } of edible) {
        const range = ranges.find(c => c.order === key)
        if (range) geometry.setDrawRange(0, range.length)
      }
      return true
    }
    function refill() {
      settle(0, true)
      for (const { geometry } of edible) geometry.setDrawRange(0, Infinity)
      bites = 0
    }
    let coarse = false
    function lod(distance) {
      if (coarse ? distance >= 4.2 : distance < 4.75) return
      coarse = !coarse
      for (const { mesh, geometry, simple } of levels) mesh.geometry = coarse ? simple : geometry
    }
    return { consume, refill, lod, bump, settle }
  }
  return { at, around, place, bite, movable, net, orb, pot, hoop, tube, box, shadow, bake, r }
}

const ivory = 0xfff9eb, brass = 0xedb55f
const chili = 0xd92411, garlic = 0xf6d77e
const leek = [0x48791e, 0x7ea92a, 0x256028, 0xc6d964, 0x46942a]
const pearl = 0xffefbf
const pick = (p, i) => p[i % p.length]

function garnish(k) {
  const { pot, at, shadow, hoop, orb, tube, net, r, around } = k
  function platter(radius, stretch = 1, sauce = 0, height = 4.1) {
    const a = radius * .53, b = radius * .69
    shadow(.59, .1, .81, radius * 1.4, radius * 1.4 * stretch)
    shadow(.12, .11, .24, radius * .98, radius * stretch)
    pot('print', ivory, [
      [0, .22, .5], [a, .18, .62], [a + .7, .61, .64], [b, .78, .78],
      [radius - .25, height - .62], [radius, height - .25], [radius - .14, height + .07],
      [radius - 1.7, height - .19], [radius * .8, height - .83], [b, 1.23, .78], [0, 1.22, .75],
    ], 48, stretch, true)
    hoop('gold', brass, radius - .08, height - .07, .14, stretch, 48)
    if (sauce) {
      const profile = [[0, 1.32], [radius * .68, 1.43, .42], [radius * .747, 2.29]]
      for (let i = 8; i >= 0; i--) profile.push([radius * i * .082, 2.265, .59 + .04 * i])
      pot('oil', sauce, profile, 40, stretch)
      for (let i = 0; i < 19; i++) {
        const t = tau(i / 19)
        const s = r(.13, .64)
        orb('oil', 0xaf6823, sin(t) * radius * .7, 2.295, cos(t) * radius * .7 * stretch, s, .035, s * .75, .2, 6, 2)
      }
    }
  }
  // A torn coriander leaf with serrated lobes and central vein.
  function leaf(x, y, z, scale = 1, yaw = 0, color = 0x408e24) {
    at(x, y, z, yaw, () => {
      const s = scale
      net('herbs', color, 4, 8, (u, v, j) => {
        const d = 2 * u - 1
        const w = sin(PI * v) ** .65 * (1.04 + .39 * v) * (j % 2 ? 1 : .71)
        return [
          d * s * w, (.4 * abs(d) + sin(v * 2.8) - .64 * v * v) * s, (3.7 * v - .46 * abs(d)) * s,
          .67 + .42 * v + .24 * abs(d), u === .5 ? 0x9dbb35 : color,
        ]
      }, false)
      tube('herbs', 0x91ab27, [[0, -.36 * s, -1.48 * s, .13 * s], [0, .68 * s, 1.3 * s, .09 * s], [0, .34 * s, 2.7 * s, .02]], .12, 4)
    }, r(-.47, .21), r(-.55, .55))
  }
  function cilantro(x, y, z, scale = 1) {
    for (let i = 0; i < 6; i++) leaf(x, y, z, r(.65, 1.18) * scale, tau(i / 6), pick(leek, i))
  }
  function threads(x, y, z, width, count) {
    for (let i = 0; i < count; i++) {
      const col = pick([0xf5d98b, 0xd31e09, 0xecf9b8, ...leek], i)
      const len = r(3.4, 7.1)
      const mid = r(-.77, .8)
      const arc = r(.36, 1.71)
      at(x + r(-width, width), y + r(-.7, 1.14), z + r(-2.32, 2.32), r(-1.3, 1.3), () => {
        tube('herbs', col, [
          [-len, -2.2, -1.32, .04], [-len * .65, -.25, mid, .18],
          [0, arc, -.4, .17], [len * .57, .21, mid * 1.8, .14], [len, -1.71, .71, .05],
        ], .12, 4)
      }, r(-.22, .22), r(-.31, .34))
    }
  }
  function slicedOnion(x, y, z, s = 1) {
    at(x, y, z, r(-2, 2), () => {
      pot('herbs', 0x55a623, [[.51 * s, -.26], [.53 * s, .31], [.38 * s, .34, 1, 0xc4e15a], [.36 * s, -.28, .67]], 7, .87)
    }, r(-.8, .75))
  }
  function pepper(x, y, z) {
    at(x, y, z, r(-1.2, 1.2), () => {
      pot('herbs', chili, [[.8, -.28], [.81, .29], [.56, .3, 1, 0xfd6e28], [.56, -.29, .69]], 9, .6)
      orb('oil', garlic, .45, .07, 0, .13, .12, .19, 0, 5, 3)
    }, r(-.32, .51))
  }
  function broccoli(x, y, z) {
    tube('grain', 0x9fbc42, [[x, y - 2.4, z, 1.14], [x, y, z, .78], [x, y + .67, z, 1.34]], 1)
    for (let i = 0; i < 7; i++) {
      const t = i * TAU / 7
      orb('roast', pick(leek, i), x + sin(t) * 1.1, y + r(.18, 1.26), z + cos(t) * 1.1, 1.1, 1.24, 1.12, .45, 6, 4)
    }
  }
  function radishRose(x, y, z, size) {
    // Traditional carrot flower carved in thin, overlapping curls.
    for (let i = 0; i < 18; i++) {
      const rad = (.5 + .12 * i) * size
      at(x, y, z, i * 2.399, () => {
        net('herbs', pick([0xff8c1e, 0xf3530e, 0xfd7420], i), 5, 2, (u, v) => {
          const a = (u - .5) * 2.12
          const q = (.48 + .63 * v) * rad
          return [q * sin(a), size * (v * (4 - 1.15 * abs(a) - .09 * i)), q * cos(a), .58 + .62 * v]
        }, false)
      })
    }
    cilantro(x - 1.2, y + .13, z + 1.1, size * .96)
  }
  function lime(x, y, z, yaw) {
    at(x, y, z, yaw, () => {
      const rind = 0x86a723
      pot('wet', rind, [[0, -.47], [3.86, -.45], [3.81, .45], [3.56, .51], [3.31, .53, 1, ivory], [0, .54, 1, 0xf3ffc2]], 24)
      for (let i = 0; i < 9; i++) {
        at(0, .54, 0, tau(i / 9), () => {
          net('wet', 0xcedd5f, 5, 4, (u, v) => {
            const a = (u - .5) * .62, radius = .22 + 3.09 * v
            return [radius * sin(a), .09 * sin(PI * v) + .012, radius * cos(a), r(.81, 1.17)]
          }, false)
        })
      }
    }, .22)
  }
  return { platter, leaf, cilantro, threads, slicedOnion, pepper, broccoli, radishRose, lime }
}

function grouper(k, g) {
  const { net, tube, at, orb, r, shadow } = k
  g.platter(29.1, .68, 0x8b3812)
  shadow(-2.42, 2.33, .37, 24.17, 10.46)
  shadow(-7.65, 2.32, 1.67, 17.2, 8.33)
  const dark = 0x624526
  function body(u, v) {
    const theta = tau(u)
    const slope = Math.max(.04, sin(PI * pow(v, .72))) ** .57
    const base = .4 + .6 * slope
    const wave = sin(theta * 4 + 10 * v) * .236
    const d = grain(cos(theta) * 2.1, v * 12, sin(theta) * 3)
    const p = -22.5 + 39.4 * v
    const thickness = (slope + .024 * d) * (1.15 - .31 * v)
    const z = 1.31 * sin(v * 5.9) - 6.15 * thickness * sin(theta)
    const y = 2.83 + 3.98 * base + (4.53 * thickness + wave) * cos(theta)
    const scales = .12 * sin(123 * v + 3 * sin(theta * 14)) + .2 * cos(theta * 16 - 2 * v)
    const spot = cos(101 * v + 4 * sin(theta * 7.1)) * sin(23 * theta - 4 * v) + d
    const color = spot > .73 ? 0x463828 : spot < -.69 ? 0xd2b288 : (sin(theta) < -.2 ? 0xc4a376 : 0x79604b)
    return [p, y, z, .83 + scales + .21 * cos(theta) + .14 * d, color]
  }
  net('wet', dark, 56, 90, body)
  // Mouth, gill plates, lips and a rounded protruding eye.
  orb('wet', 0x95755b, -18.1, 6.72, 1.53, 4.71, 3.98, 5.1, .09, 36, 17, (point, x, y, z) => {
    const skin = grain(x * 4.64, y * 3.35, z * 4.86)
    point[3] *= .94 + skin * .35
    point[4] = skin > .41 ? 0x4d3826 : z > .63 ? 0xd4ad84 : 0x90705b
    return point
  })
  orb('oil', 0x34140e, -21.7, 6.08, 1.48, 1.5, .82, 3.64, .06, 12, 6)
  for (const s of [-1, 1]) {
    at(-21.56, 6.13 + s * .66, 1.5, 0, () => {
      tube('wet', 0xca9067, [[.5, .1, -3.74, .4], [-1.3, 0, -2, .67], [-1.56, -.25, 0, .59], [-1.4, 0, 2, .68], [.5, .15, 3.74, .25]], .6)
    })
    const y = s > 0 ? 10.59 : 3.04
    orb('wet', 0x513d20, -18.71, y, 2.32, 1.58, .58, 1.55, .09, 16, 6)
    orb('oil', 0xeac88a, -18.71, y + .19, 2.32, 1.14, .58, 1.16, 0, 14, 6)
    orb('oil', 0x422e13, -18.96, y + .53, 2.34, .69, .37, .68, 0, 14, 6)
    orb('oil', pearl, -18.78, y + .84, 2.11, .19, .08, .18, 0, 6, 3)
  }
  tube('wet', 0x624322, [[-15, 7.41, -3.75, .2], [-13.38, 10.4, -2.3], [-12.71, 11.21, 1.1], [-13.6, 10.94, 4.43], [-15.4, 7.81, 6.47, .23]], .34)
  // Fan tail, translucent lateral fin and dorsal rays.
  function fin(x, y, z, w, h, yaw, tilt) {
    at(x, y, z, yaw, () => {
      net('herbs', 0x8f4b25, 24, 5, (u, v) => {
        const d = 2 * u - 1, wav = cos(u * 12 * TAU)
        return [
          v * w * (.9 + .31 * d * d + .049 * wav), (wav * .22 + d * .74) * v + sin(v * 4) * .49,
          h * (.29 + v * .7) * d, .69 + .43 * v + .22 * wav, v > .77 ? 0xd79b5f : 0x8e552e,
        ]
      }, false)
    }, .26, tilt)
  }
  fin(14.2, 5.8, -1.24, 9.7, 6.73, -.13, -.18)
  fin(-12.31, 10.68, 3.6, 8.36, 2.57, -.4, -.25)
  fin(-5.89, 7.56, -4.95, 15.2, 2.81, .13, -.14)
  // Exposed white flesh in diagonal knife scores.
  for (let i = 0; i < 5; i++) {
    const v = .31 + i * .117
    const path = []
    for (let j = 0; j <= 8; j++) {
      const [x, y, z] = body(j * .045 - .18, v + .019 * (j - 4))
      path.push([x, y + .04, z, j === 0 || j === 8 ? .09 : .46, r(.68, 1.15)])
    }
    tube('wet', 0xffe9c2, path, .6, 7)
  }
  g.threads(-.17, 10.94, .31, 9.42, 53)
  g.cilantro(-5.45, 13, .62, 1.24)
  g.cilantro(6.43, 11.54, -.62, .9)
  // Chopped scallion and curled chili float on the edges of the soy braise.
  for (let i = 0; i < 69; i++) {
    const x = r(-16, 15), z = (i % 2 ? -1 : 1) * sqrt(1 - x * x / 432) * r(5.1, 12)
    const size = r(.22, .67)
    orb('wet', pick([0xd8943a, 0xfbe89d, 0x9e6c2c, 0x8c480c], i), x, 2.33, z, size, size * .52, size * .81, .23, 5, 3)
  }
  for (let i = 0; i < 21; i++) {
    const x = r(-11.81, 12.25), z = (i % 2 ? -1 : 1) * r(5.37, 10.19)
    const col = pick([0xfe3514, 0xf9d485, 0xabcf43, 0x62751f], i)
    tube('herbs', col, [
      [x - 2.15, 2.36, z - .46, .04], [x - .7, 2.53, z + .15, .22],
      [x + .58, 2.74, z + .51, .19], [x + 2.04, 2.38, z - .17, .06],
    ], .16, 4)
  }
  for (let i = 0; i < 31; i++) {
    const fn = i % 5 ? g.slicedOnion : g.pepper
    fn(r(-14, 14), r(2.34, 2.57), (i % 2 ? 1 : -1) * r(7.8, 11.3))
  }
  g.radishRose(-16.24, 2.76, -7.54, 1.4)
  g.lime(16.16, 3.49, 7.47, -.21)
  g.lime(12.08, 3.18, 9.02, .26)
}

function shrimp(k, g, peeled = false) {
  const { tube, orb, at, r, net } = k
  const color = peeled ? 0xffa02d : 0xff6c27
  // Segmented, tapering abdomen and tail fan.
  const seg = (u, v) => {
    const a = v * 6
    const scute = sin(PI * (a % 1))
    const rad = 1.77 * (1 - .59 * v ** 1.5) + scute * .22
    const bend = v * (peeled ? 3.95 : 1.34)
    const radius = peeled ? 2.02 : 6.26
    const x = (1 - cos(bend)) * radius
    const z = sin(bend) * radius
    const skin = abs(sin(tau(u))) < .26 && cos(tau(u)) < 0
    return [
      x + rad * cos(bend) * cos(tau(u)), rad * sin(tau(u)) + .48 * sin(bend),
      z - rad * sin(bend) * cos(tau(u)), .87 + .21 * sin(tau(u)) + .12 * scute,
      peeled ? color : skin ? 0xffe4bd : scute > .45 ? 0xff814a : 0xffc59a,
    ]
  }
  net(peeled ? 'roast' : 'wet', color, 10, 18, seg)
  const x = peeled ? 3.46 : 4.62, z = peeled ? -1.42 : 6
  for (let i = 0; i < 3; i++) {
    at(x, .14, z, (peeled ? 3.79 : 1.29) + (i - 1) * .47, () => {
      orb('wet', 0xed471b, 0, 0, 1.12, .72, .36, 1.63, .11, 7, 4)
    })
  }
  if (peeled) return
  orb('wet', color, .11, 0, -2.13, 1.93, 1.97, 3.53, .085, 18, 10, (p, x, y, z) => {
    p[0] *= 1 + .22 * z
    p[1] = p[1] * (1 + .24 * z) + .16 * z
    p[3] *= .9 + .14 * cos(z * 19) + .07 * sin(x * 22)
    p[4] = abs(x) > .6 && y < .5 ? 0xffb66d : z < -.63 ? 0xe13e0b : 0xff701e
    return p
  })
  tube('wet', 0xe0380d, [[0, 1.49, -2, .61], [.13, 1.23, -4.94, .39], [0, 1.34, -7.56, .05]], .4)
  for (const s of [-1, 1]) {
    orb('oil', 0x311711, .95 * s, .57, -4.61, .36, .38, .39, 0, 8, 4)
    tube('wet', 0xfba85d, [[1.09 * s, .22, -4.23, .13], [1.68 * s, .39, -3.17], [1.79 * s, .41, -1.66], [1.65 * s, .48, -.21, .03]], .11, 5)
    tube('herbs', 0xce3f14, [[s * .82, .54, -4.52, .07], [s * 1.32, .11, -7], [s * r(2, 3.2), -.47, -9], [s * 4.34, -1, -8.73, .02]], .051, 3)
    for (let j = 0; j < 4; j++) {
      const t = j * .65
      tube('herbs', 0xf89557, [[s * 1.32, -.36, -1.62 + t], [s * 2.63, -.61, -1.47 + t], [s * 2.44, -1.61, -.45 + t, .03]], .12, 3)
    }
  }
  for (let i = 0; i < 16; i++) {
    orb('wet', i % 3 ? garlic : 0xc08b3a, r(-1.1, 1.34), r(1.52, 2.11), r(-2.6, 2.2), .42, .29, .48, .36, 5, 3)
  }
  g.slicedOnion(r(-.7, .6), 2.28, .32)
}

function garlicPrawns(k, g) {
  const { around, bite, tube, r, orb, at } = k
  g.platter(23.67, .95, 0xb86b22)
  orb('wet', 0xe5b973, 0, 2.17, 0, 16.97, 1.91, 15.98, .15, 29, 7)
  for (let i = 0; i < 28; i++) {
    const line = []
    for (let j = 0; j < 20; j++) {
      const t = j * .35 + i
      const rad = 14.09 + 2.26 * cos(t * 4 + i) + r(-1, 1)
      line.push([sin(t) * rad, r(2.21, 3.49), cos(t) * rad])
    }
    tube('oil', i % 3 ? 0xffdf94 : 0xf4c978, line, r(.11, .21), 4)
  }
  for (let i = 0; i < 12; i++) {
    bite(1 + (i * 19 % 12) * 6, () => around(tau(i / 12), 11.64, () => {
      at(0, r(4.91, 5.57), 0, r(2.61, 2.84), () => shrimp(k, g), r(-.08, .073), .18)
    }))
  }
  g.cilantro(0, 6.24, -.23, 1.76)
  for (let i = 0; i < 8; i++) around(tau(i / 8), 6.14, () => g.pepper(0, 7.2, 0))
}

function crabRice(k, g) {
  const { r, orb, at, tube, net, bite, pot, hoop } = k
  g.platter(23.8)
  // Thin bamboo steamer, green lotus leaf and oil rice.
  pot('roast', 0xbe7932, [[18.47, 1.81], [19.22, 2.18], [19.34, 5.79], [18.76, 6.03], [18.48, 2.05]], 36)
  hoop('wet', 0xe8a44e, 19.26, 5.47, .21)
  hoop('wet', 0xd69a55, 19.17, 2.44, .23)
  net('herbs', 0x657320, 72, 8, (u, v) => {
    const a = tau(u), rad = v * (19 + 1.79 * sin(7 * a))
    return [rad * cos(a), 2.03 + v ** 2.21 * (5.05 + .65 * cos(a * 8) + .72 * sin(a * 17)), rad * sin(a), .83 + sin(a * 23) * .19]
  })
  orb('rice', 0xffebbe, 0, 4.97, 0, 18.43, 4.06, 18.51, .053, 52, 16)
  for (let i = 0; i < 608; i++) {
    const a = tau(i * .618), radius = sqrt(r(.13, .99)) * 18.3
    const x = radius * sin(a), z = radius * cos(a)
    const y = 5.09 + 4.01 * sqrt(1 - (radius / 18.6) ** 2)
    at(x, y + r(-.26, .44), z, r(-3, 3), () => {
      const c = pick([0xdf8e32, 0xffcd66, 0x974611, 0xe59142, 0xe4963e, 0x5b2a0a, 0xd87728], i)
      orb('wet', c, 0, 0, 0, .39, .41, r(.6, 1), .17, 6, 4)
    }, r(-.56, .47))
    if (i % 27 === 0) g.slicedOnion(x, y + .36, z)
  }
  const vermilion = 0xe9440b
  // Swimming crab. Raised spines at the shoulders, relief in the shell and ridged legs.
  at(0, 10.37, .5, .13, () => {
    orb('wet', 0xe87522, 0, -1.38, 0, 8.87, 2.52, 5.89, .09, 21, 8)
    const shell = (u, v) => {
      const theta = tau(u), sx = cos(theta), sz = sin(theta)
      const width = (1 - v * v) ** .58
      const prongs = .24 * (1 - abs(sz)) ** 9 + .036 * cos(theta * 36) * Math.max(0, 1 - 1.8 * v)
      const x = 9.97 * sx * width * (1 + prongs + .09 * sz)
      const z = 6.54 * sz * width * (1 - .05 * cos(theta * 5))
      const y = .06 + v * 4.36 + .32 * sin(x * .69) * cos(z * .73) + .37 * sin(theta * 4) * width
      const s = grain(x * .39, y, z * .46)
      const glaze = .89 + .16 * v + .12 * s + .09 * sin(x * 4)
      return [x, y, z, glaze, v < .03 ? 0xff9442 : s > .55 ? 0xfa6d0f : s < -.61 ? 0xce3107 : 0xff4c0a]
    }
    net('wet', vermilion, 88, 14, shell)
    for (let j = 0; j < 5; j++) {
      const d = j * .41 - .82
      tube('wet', j % 2 ? 0xf77b29 : 0xffbc53, [
        [d, -1.23, 5.71, .18], [d * 1.34, -.71, 6.34, .24], [d * 1.42, -.09, 6.49, .17], [d * 1.29, .21, 5.91, .06],
      ], .18, 5)
    }
    for (const side of [-1, 1]) {
      orb('wet', 0xcf4813, side * 3.51, .3, 5.74, 2.47, 1.22, 1.37, .15, 10, 5)
      orb('oil', 0x31170b, side * 4.67, .73, 5.99, .76, .68, .78, 0, 10, 6)
      orb('oil', 0xfcede0, side * 4.89, 1.18, 6.43, .13, .12, .19, 0, 6, 3)
      for (let j = 0; j < 4; j++) {
        const a = (.09 - j * .39), s = side
        const z = j * -1.16
        const bx = s * (8 + 6.13 * cos(a)), bz = z + 5.8 * sin(a)
        const cx = bx + 1.7 * s * cos(a), cz = bz + 5.7 * sin(a) - 2.98
        bite(28 + j * 6 + (side > 0 ? 24 : 0), () => {
          tube('wet', 0xef651e, [
            [s * 5.71, -.81, z, 1.58], [bx * .87, -.81, bz * .8, 1.51],
            [bx, .29, bz, .69, 1, 0xffcb79], [bx + s * .58, -.14, bz - .78, 1.15],
            [cx, -2.17, cz, .71], [cx, -2.81, cz - .6, .51, 1, 0xffc582],
            [cx * .9, -3.47, cz - 1.93, .71], [cx * .73, -4.08, cz - 3.16, .04],
          ], .71, 8)
        })
      }
      const s = side
      bite(s > 0 ? 16 : 10, () => {
        tube('wet', vermilion, [
          [6.27 * s, -1, 1.78, 1.84], [10.5 * s, -.85, 3.88, 2.07],
          [13.14 * s, -.83, 6.72, 1.43, 1, 0xffb557], [12.8 * s, -.23, 8.61, 1.85],
          [10.12 * s, .54, 10.5, 1.3],
        ], 1.5, 10)
        at(8.41 * s, .53, 10.86, s * .32, () => {
          orb('wet', 0xff5211, 0, 0, 0, 4.26, 2.09, 2.56, .073, 17, 8)
          for (const direction of [-1, 1]) {
            tube('wet', 0xf46410, [
              [-1.7 * s, 0, direction * 1.16, 1.53],
              [-3.74 * s, .11, direction * 1.46, 1.31],
              [-6.04 * s, -.31, direction * 1.22, .67, 1, 0x6d2310],
              [-7.22 * s, -.3, direction * .47, .04, 1, 0x401608],
            ], 1, 8)
          }
        })
      })
    }
  }, -.094)
  g.cilantro(-4, 8.17, -11.16, 1.36)
  g.radishRose(10.38, 6.53, -11.9, 1.22)
}

function waterLily(k, g) {
  const { tube, around, r, orb, bite } = k
  g.platter(23.4, .83, 0x996326)
  const shades = [0x47750b, 0x9cb729, 0x738a15, 0x497b11, 0x74940a, 0x9eaf23]
  for (let i = 0; i < 122; i++) {
    const d = r(-11.92, 11.92), w = sqrt(1 - (d / 13.2) ** 2)
    const y = 2.6 + i / 122 * w * 6.79
    const x = r(-3.87, 2.84), len = w * r(7.81, 15.03), bend = r(-1.16, 1.28)
    const line = []
    for (let j = 0; j <= 7; j++) {
      const u = j / 7, q = u * 2 - 1
      line.push([x + len * q, y + r(-.57, .64) - abs(q) * (y - 2.78) * .63, d + bend * q * 2.29 + .6 * sin(u * 8 + i), r(.23, .46)])
    }
    bite(i < 42 ? 0 : 2 + Math.floor((121 - i) / 14) * 12, () => {
      around(r(-.53, .53), 0, () => {
        tube('wet', i % 15 === 0 ? 0xf8dfb6 : pick(shades, i), line, .35, 5)
        if (i > 78 && i % 3 === 0) g.leaf(x, y - .25, d, 1.21, r(-2, 2), 0x3b670e)
      })
    })
  }
  for (let i = 0; i < 39; i++) {
    const x = r(-12, 11), z = r(-9.31, 9.31)
    const y = 9.47 - abs(x) * .24 - .022 * z * z
    bite(2 + (i % 6) * 12, () => {
      if (i % 4 === 0) g.pepper(x, y + .41, z)
      else orb('wet', pick([0xfce397, 0xbd5714, 0xfbc673], i), x, y, z, .66, .37, .51, .36, 7, 4)
    })
  }
}

function chicken(k, g) {
  const { r, box, at, orb, net, bite, tube } = k
  g.platter(24.33, .91, 0xe3b056)
  // Golden skin, white meat, bone cavities and ginger-scallion relish.
  for (let i = 0; i < 14; i++) {
    const lane = Math.floor(i / 7), n = i % 7
    const m = n - 3
    const cx = m * 3.77 + r(-.42, .32), cz = (lane ? 5.57 : -5.4) + r(-.42, .68)
    const h = (3.37 - .32 * abs(m)) * (lane ? .87 : 1)
    const w = 4.91 - .43 * abs(m)
    bite(3 + (i * 5 % 14) * 6, () => {
      at(cx, 2.37 + h, cz, r(-.14, .17), () => {
        box('grain', 0xffeacc, 0, 0, 0, 1.86, h, w, .13, 16, .43)
        net('wet', 0xf9bd50, 14, 7, (u, v) => {
          const a = PI * (v - .5) * .93
          const x = (u - .5) * 3.94 + .14 * sin(v * 19)
          const y = h * (.16 + 1.08 * cos(a)) + .24 * grain(x, v, i)
          return [x, y, (w + .22) * sin(a), .78 + .29 * cos(a) + .12 * sin(x * 9 + v), v < .22 ? 0xe99a32 : 0xffca54]
        }, false)
        if (lane) {
          orb('wet', 0xc78e69, -.37, -.34, w - .03, .87, .78, .41, .26, 9, 5)
          orb('wet', 0x946043, -.39, -.34, w + .17, .54, .59, .32, .24, 8, 4)
        }
      }, r(-.15, .22), r(.21, .52))
    })
  }
  bite(15, () => {
    at(4.77, 9.34, -.48, -.21, () => {
      tube('wet', 0xf1bb51, [
        [-8, 0, 0, .16], [-7.07, .29, 0, 2.97], [-3.88, .87, 0, 3.54], [-.19, .67, 0, 2.48],
        [3.63, .37, 0, 1.53], [6.71, -.43, 0, 1.08], [8.43, -.42, 0, 1.6], [9.81, -.5, 0, .1, 1, 0xce9455],
      ], 2.47, 16)
    }, -.1, -.19)
  })
  g.cilantro(-.24, 9.37, 2.17, 1.06)
  g.threads(-3.81, 8.27, .65, 6.14, 17)
  g.radishRose(-14.87, 3.82, -5.49, 1.23)
  for (let i = 0; i < 4; i++) g.broccoli(15.16, 4.61, (i - 1.45) * 3.14)
}

function mulletRoe(k, g) {
  const { bite, around, at, box, tube, r, orb } = k
  g.platter(22.13)
  for (let i = 0; i < 16; i++) {
    const angle = tau(i / 16)
    bite(5 + (i * 5 % 16) * 6, () => around(angle, 11.35, () => {
      at(0, 2.94, 0, .22, () => {
        box('wet', 0xfff9dd, 0, .22, -.31, 2.56, .81, 5.26, .04, 12)
        tube('grain', 0xbcd847, [[0, 1.74, -6.11, .64], [0, 1.53, -.17, 1.17, 1, 0xdce79b], [0, 1.24, 4.96, .82, 1, 0xfffbea]], 1.13, 8)
        box('wet', 0x943407, 0, 2.59, .77, 1.86, .83, 3.93, .072, 14, .51)
        box('grain', i % 2 ? 0xf18a0c : 0xef6509, 0, 2.86, .77, 1.77, .63, 3.88, .038, 16, .5)
        for (let j = 0; j < 3; j++) orb('roast', 0xb54506, r(-1.44, 1.24), 3.48, r(-2.27, 3.38), .14, .06, .34, .24, 5, 2)
      }, .014, .34)
    }))
  }
  g.cilantro(0, 3.11, -.3, 1.72)
  g.radishRose(0, 4.82, 0, 1.58)
}

function pineapple(k, g) {
  const { around, bite, tube, r, orb, at, box } = k
  g.platter(22.64)
  for (let i = 0; i < 18; i++) {
    around(tau(i / 18), 13.2, () => g.leaf(0, 3.81, 0, 1.43, .29, 0x85ac21))
  }
  function fritter() {
    at(-2.41, .28, -1.22, -.29, () => shrimp(k, g, true))
    orb('roast', 0xf1a231, -.12, -.37, .03, 4.13, 2.42, 3.79, .23, 14, 8)
    for (let i = 0; i < 23; i++) {
      const a = tau(i / 23), d = r(1.04, 3.7)
      orb('roast', i % 3 ? 0xf8b535 : 0xdb740c, d * sin(a), 2.04 - d * .31, d * cos(a), .81, .62, .74, .36, 5, 3)
    }
    for (let j = 0; j < 2; j++) {
      const path = []
      for (let i = 0; i < 8; i++) {
        const d = i - 3.5
        path.push([d, 2.51 - .13 * d * d, (j - .5) * 2.32 + sin(d * 1.1) * .88, r(.32, .53)])
      }
      tube('oil', 0xfff5ca, path, .35, 6)
    }
    for (let i = 0; i < 6; i++) {
      const x = r(-2.09, 2.09)
      orb('oil', pick([chili, 0x337ac7, 0xe8c31e, 0x6fc72c], i), x, 2.71 - .12 * x * x, r(-1.91, 1.87), .14, .19, .32, .04, 5, 3)
    }
  }
  for (let i = 0; i < 11; i++) {
    const edge = i < 8
    bite(6 + i * 6, () => around(tau(i / (edge ? 8 : 3)), edge ? 11.16 : 4.2, () => {
      at(0, edge ? 5.64 : 9.04, 0, r(-1.9, 2.19), fritter, r(-.26, .42))
      box('wet', 0xffd737, edge ? 4.8 : .54, edge ? 4.97 : 3.72, edge ? 1.91 : -.41, 1.82, 1.74, 2.96, .18)
    }))
  }
  g.cilantro(-2.14, 10.39, -3.23, .94)
}

function fruit(k, g) {
  const { at, net, orb, box, bite, r, around } = k
  g.platter(24.13, .89)
  for (let i = 0; i < 7; i++) {
    bite(48 + i * 6, () => at((i - 3) * 3.91, 2.78, -5.1 + abs(i - 3) * .74, .07 * (i - 3), () => {
      // Arced watermelon slice with two-tone rind and embedded dark seeds.
      net('wet', 0xf32a32, 20, 13, (u, v) => {
        const a = tau(u), w = sq(cos(a), .21), d = sq(sin(a), .18)
        const h = sin(PI * v) ** .09
        const color = v < .13 ? 0x286023 : v < .19 ? 0x96bc49 : v < .25 ? ivory : 0xff3541
        return [w * 1.57 * h, 11 * v + 2.24 * d * d * h, d * 6.45 * h * (1 - .91 * v), .96 + .151 * sin(13 * v + i), color]
      })
      for (let j = 0; j < 4; j++) {
        orb('oil', 0x311e17, 1.55, r(4.2, 7.7), r(-1.86, 1.95), .14, .42, .21, .07, 6, 3)
      }
    }, .24, -.22))
  }
  for (let i = 0; i < 10; i++) {
    bite(51 + i * 6, () => around((i - 4.5) * .306, 12.39, () => {
      at(0, 4.6, 0, .21, () => {
        box('wet', 0x99c037, 0, 0, 0, 2.13, 1.74, 4.5, .09, 12, .62)
        box('grain', 0xebf4be, 0, .48, 0, 2.06, 1.56, 4.61, .1, 12, .51)
        box('wet', 0xf6e3b2, 0, 1.32, 0, .92, .91, 2.74, .13, 9, .68)
      }, -.18, .34)
    }))
  }
  for (let i = 0; i < 6; i++) {
    bite(70 + i * 6, () => at((i - 2.5) * 4.66, 5.13, 3.46 + r(-.6, .46), r(-.37, .28), () => {
      box('wet', 0xe41858, 0, 0, 0, 2.61, 2.81, 3.24, .095)
      box('grain', ivory, 0, .53, 0, 2.52, 2.74, 3.16, .069)
      for (let j = 0; j < 18; j++) orb('oil', 0x191017, r(-2.11, 2.11), 3.21, r(-2.6, 2.61), .112, .12, .18, 0, 5, 2)
    }))
  }
}

function hotpots(k, g) {
  const { at, r, around, pot, hoop, orb, tube, box, net, shadow } = k
  const chestnut = 0x4a2119
  function broth(height, radius) {
    pot('oil', 0x9d3e08, [[0, height - .6], [radius, height - .3], [radius, height], [0, height, .87]], 36)
    for (let i = 0; i < 57; i++) {
      const d = sqrt(r(.04, .98)) * radius, a = tau(i * .618)
      const size = r(.11, .74)
      orb('oil', i % 3 ? 0xf9a42d : 0xffe2a4, d * sin(a), height, d * cos(a), size, size * .31, size, .1, 6, 3)
    }
  }
  function mushroom(x, y, z, s) {
    at(x, y, z, r(-1.41, 1.43), () => {
      orb('wet', 0x6e2c0d, 0, .1, 0, 2.74 * s, 1.66 * s, 2.49 * s, .12, 13, 7)
      for (let i = 0; i < 3; i++) {
        at(0, .04, 0, PI * i / 3, () => {
          tube('wet', 0xffd183, [[-2.43 * s, .83 * s, 0, .04], [-1.31 * s, 1.43 * s, 0, .24], [0, 1.68 * s, 0, .38], [1.38 * s, 1.47 * s, 0, .24], [2.26 * s, .92 * s, 0, .09]], .21, 5)
        })
      }
    }, r(-.26, .47))
  }
  function abalone(x, y, z) {
    at(x, y, z, r(-2, 2), () => {
      orb('wet', 0xe78d33, 0, .25, 0, 2.44, 1.49, 3.36, .09, 14, 7)
      net('wet', 0x7e380b, 34, 5, (u, v) => {
        const a = tau(u), w = 2.53 + .42 * sin(PI * v) + .27 * sin(17 * a)
        return [w * sin(a), .19 + .87 * v + .18 * sin(a * 13), 1.22 * w * cos(a), .61 + .39 * v]
      })
    }, .26)
  }
  function handles(x, y) {
    for (const s of [-1, 1]) {
      const arc = []
      for (let i = 0; i < 12; i++) {
        const a = i * PI / 11
        arc.push([s * (x + 4 * sin(a)), y + 1.16 * sin(a), 5.87 * cos(a)])
      }
      tube('clay', chestnut, arc, 1.29, 9)
    }
  }
  at(-23, 0, 0, -.34, () => {
    // Traditional lidded clay jar with a raised lip, lacquer and a gold band.
    shadow(1.38, .13, 1.74, 29.2)
    shadow(.41, .15, .62, 19.36)
    pot('clay', chestnut, [
      [0, .25], [12.11, .2, .44], [12.6, 1.28], [12.97, 2.31], [16.94, 7.24], [17.84, 9.17],
      [18.46, 12.06], [18.61, 18.01], [17.39, 22.7], [15.66, 24.87], [15.4, 25.76],
      [16.68, 26.93], [16.31, 27.93], [15.54, 28.26], [14.47, 27.79], [14.37, 26.99],
      [14.83, 25.27, .66], [16.59, 21.19, .42], [0, 20.62, .36],
    ], 48)
    pot('jar', ivory, [[17.33, 7.36], [18.02, 9.17], [18.67, 12.06], [18.75, 18.21], [18.21, 20.67], [17.29, 23.1]], 64)
    for (const [R, y] of [[17.16, 7.3], [17.28, 23.07], [16.43, 27.71]]) hoop('gold', brass, R, y, .21, 1, 48)
    handles(16.22, 21.85)
    broth(25.23, 14.88)
    for (let i = 0; i < 9; i++) {
      around(tau(i / 9), 10.78, () => {
        if (i % 3 === 0) mushroom(0, 25.91, 0, 1.14)
        if (i % 3 === 1) abalone(-.18, 26.22, 0)
        if (i % 3 === 2) {
          orb('oil', 0xffe7a8, .21, 25.7, -.59, 1.92, 1.76, 2.37, .03, 12, 7)
          orb('oil', 0xa8200d, 2.33, 25.65, .31, 1.03, 1.56, 1.62, .18, 9, 5)
        }
      })
    }
    for (let i = 0; i < 13; i++) {
      around(tau(i * .618), r(1.27, 7.11), () => {
        box('roast', pick([0x82330f, 0xd4833b, 0xeeb880, 0xce6622], i), 0, r(25, 27.23), 0, 2.47, 2.27, 2.94, .37, 10, .56)
      })
    }
    mushroom(3.34, 29.35, -1.29, 1.37)
    abalone(-2.15, 29.11, 1.26)
    g.cilantro(-2.61, 30.38, -3.61, 1.15)
  })
  at(22, 0, .69, .32, () => {
    shadow(1.39, .1, .83, 30.21)
    shadow(.25, .13, .28, 21.61)
    pot('clay', 0xad4f27, [
      [0, .16], [13.51, .16, .5], [13.99, 1.31, .62], [14.17, 2.38],
      [18.42, 4.83], [20.18, 7.44], [20.57, 9.16], [20.04, 11.03], [19.03, 12.79],
      [20.47, 13.44, 1, chestnut], [20.83, 14.13, 1, chestnut], [20.34, 14.8, 1, chestnut],
      [18.9, 14.91, 1, chestnut], [18.06, 14.23, .94, chestnut], [17.92, 9.81, .5, chestnut], [0, 7.62],
    ], 48)
    for (let i = 0; i < 3; i++) hoop('clay', 0xe18b55, 20.53 - (i - 1) ** 2 * .19, 8.47 + .89 * i, .18, 1, 40)
    handles(18.07, 11.91)
    broth(12.83, 18.15)
    for (let i = 0; i < 16; i++) {
      around(tau(i / 16), 13.95, () => {
        if (i % 4 === 0) mushroom(0, 13.53, .18, 1.06)
        else if (i % 4 === 1) box('roast', 0xffb937, 0, 13.46, 0, 2.24, 2.31, 2.17, .17)
        else {
          g.leaf(0, 13.94, -1.16, 1.61, -.14, 0x96ae27)
          g.leaf(.34, 13.82, -.56, 1.16, .76, 0xdced79)
          g.pepper(.47, 15.09, -.78)
        }
      })
    }
    // Fried fish head, opaque cornea, open jaw and a torn fin.
    at(-1.47, 15.4, -1.72, .91, () => {
      orb('roast', 0xaa570e, 0, 0, 0, 9.54, 5.18, 6.54, .28, 27, 14)
      orb('roast', 0x7a3b14, .57, 1.53, 5.72, 5.12, 2.94, 4.65, .17, 17, 8)
      orb('wet', 0x362012, .54, .98, 8.54, 4.46, 1.67, 2.28, .19, 16, 8)
      orb('wet', 0x3d2414, -3.62, 4.39, 3.02, 2.34, .91, 2.22, .08, 14, 7)
      orb('oil', 0xcf8a2b, -3.62, 4.6, 3.02, 1.81, 1.17, 1.74, .07, 14, 6)
      orb('oil', 0x57391c, -3.62, 5.44, 3.28, 1.04, .61, 1.23, .04, 12, 5)
      for (let i = 0; i < 8; i++) tube('roast', 0x96461b, [[i - 4, 1, -3, 1.1], [i - 4.3, 4, -5.83, .83], [i - 6, 7.7 + sin(i * .37) * 3.4, -7.17, .04]], .66)
    }, -.08, -.2)
    g.threads(.31, 20.34, -.53, 6.1, 18)
    g.cilantro(-.63, 21.1, .46, 1.17)
  })
}

function center(k, g, tray, table) {
  const { place, around, pot, hoop, shadow } = k
  place(table, () => {
    shadow(.52, .087, .34, 120)
    pot('rim', 0x726755, [[0, .1], [43, .1], [43.7, .66], [43.25, 1.42], [40, 1.72], [40, 3.32], [43, 3.52], [0, 3.57]], 64)
    pot('velvet', ivory, [[42.9, 3.62], [0, 3.62]], 64, 1, true)
    hoop('gold', brass, 42.6, 1.68, .41, 1, 64)
  })
  place(tray, () => {
    pot('glass', 0x9bc8bb, [[0, -1.22], [102.7, -1.22], [103.02, -.96], [103.01, -.17], [102.67, 0], [0, 0]], 96)
    hoop('rim', 0x54938b, 102.96, -.68, .47, 1, 96)
    hoop('rim', 0xcde9dd, 102.88, -.18, .157, 1, 96)
    hoop('gold', brass, 101.84, -.17, .093, 1, 96)
    const food = [grouper, crabRice, waterLily, chicken, fruit, mulletRoe, pineapple, garlicPrawns]
    food.forEach((draw, i) => around(i * PI / 4, 74, () => draw(k, g)))
    hotpots(k, g)
  })
}

// Nested stainless shells slide past one another over the dessert course.
// The pivot moves with the lazy Susan, including while the lid is opening.
function fruitCover(k, tray) {
  const { place, net, orb, tube } = k
  const lid = new T.Group()
  lid.name = '季節水果盤・伸縮蓋'
  tray.add(lid)
  lid.position.set(0, 4.24, -74)
  const segments = []
  const arc = PI / 5
  for (let i = 0; i < 5; i++) {
    const section = new T.Group()
    segments.push(section)
    lid.add(section)
    const width = 23.94 - .25 * i
    const height = 21.21 - .25 * i
    place(section, () => {
      net('steel', 0xc6b9a1, 9, 34, (u, v) => {
        const a = (arc + .018) * u, b = (v - .5) * PI, radius = height * cos(b)
        return [width * sin(b), radius * sin(a), radius * cos(a), .84 + .16 * sin(PI * u)]
      }, false)
      const rim = []
      for (let j = 0; j <= 23; j++) {
        const a = (j / 23 - .5) * PI
        rim.push([width * sin(a), 0, height * cos(a)])
      }
      tube('gold', brass, rim, .16, 5)
      if (!i) {
        tube('gold', brass, [[-4.6, 3.18, 20.11], [-5.32, 3.52, 22.46], [-4.73, 3.64, 23.79], [4.73, 3.64, 23.79], [5.32, 3.52, 22.46], [4.6, 3.18, 20.11]], .51, 8)
        for (const s of [-1, 1]) orb('gold', brass, s * 23.71, 0, 0, .83, 1.42, 1.42, 0, 10, 5)
      }
    })
  }
  let elapsed = -1
  function update(dt, menu) {
    lid.visible = !menu
    if (elapsed >= 0) elapsed += dt
    const u = T.MathUtils.clamp(elapsed / 1.37, 0, 1)
    const open = u * u * (3 - 2 * u)
    for (let i = 0; i < segments.length; i++) segments[i].rotation.x = -arc * (i + (4 - i) * open)
  }
  return {
    update,
    open() {
      if (elapsed < 0) elapsed = 0
    },
    reset() {
      elapsed = -1
      update(0, true)
    },
  }
}

function service(k, table, glasses, liquids, puddles) {
  const { at, around, place, net, pot, hoop, shadow, orb, box, tube, movable, r } = k
  function teapot() {
    shadow(.34, .08, .41, 11.38)
    pot('clay', ivory, [
      [0, .19], [5.88, .12, .61], [6.47, .9], [8.16, 2.23], [9.07, 5.38],
      [8.74, 8.86], [7.82, 11.07], [5.8, 12.97], [5.36, 13.77], [5.76, 14.32], [0, 14.32],
    ])
    pot('print', ivory, [[0, 14.36], [6.02, 14.39], [6.32, 14.72], [5.64, 15.37], [2.4, 16.19], [0, 16.31]], 30, 1, true)
    hoop('gold', brass, 5.88, 14.31, .15)
    hoop('gold', brass, 8.88, 8.39, .16)
    orb('clay', ivory, 0, 17.01, 0, 1.42, 1.61, 1.42, 0, 12, 7)
    tube('clay', ivory, [
      [6.94, 6.32, 0, 3.01], [9.61, 6.21, 0, 2.32], [11.43, 7.43, 0, 1.66],
      [12.87, 11.63, 0, 1.31], [14.59, 13.36, 0, 1.15], [15.56, 13.7, 0, 1.49],
    ], 1.42, 16)
    tube('clay', ivory, [
      [-6.18, 11.09, 0], [-9.72, 12.67, 0], [-12.63, 12.31, 0],
      [-13.92, 10.16, 0], [-13.48, 6.94, 0], [-11.38, 4.86, 0], [-7.11, 4.07, 0],
    ], 1.18, 9)
  }
  function bottle(key, c, cap) {
    shadow(.47, .09, -.11, 7.19)
    pot('oil', c, [
      [0, .23, .41], [4.08, .16, .63], [4.68, .93], [4.87, 2.11], [4.7, 4.73],
      [4.97, 5.32], [4.86, 6.27], [4.81, 17.44], [5, 18.18], [4.66, 18.94],
      [4.76, 21.03], [4.53, 22.52], [3.52, 24.26], [2.28, 25.38], [1.75, 26.12], [1.75, 27.31],
    ], 24)
    pot(key, 0xffffff, [[4.94, 6.43], [4.91, 17.37]], 32)
    pot('glass', 0xeafffb, [[4.76, 20.53], [4.69, 22.64], [3.64, 24.31], [2.36, 25.42], [1.81, 26.21], [1.8, 29.21]], 20)
    for (const h of [2.63, 3.43, 4.23, 19.57, 20.33]) hoop('oil', c, 4.78, h, .18, 1, 20)
    pot('matte', cap, [[1.73, 27.11], [2.17, 27.18], [2.12, 29.87], [1.86, 30.14], [0, 30.21]], 20)
    hoop('rim', cap, 2.12, 27.52, .17, 1, 20)
    for (let i = 0; i < 12; i++) around(tau(i * .618), 4.81, () => {
      orb('glass', 0xe2f7ff, 0, r(2, 21.44), 0, .21, r(.24, .56), .23, 0, 5, 3)
    })
  }
  function tissues() {
    shadow(.27, .13, .29, 13.1, 7.91)
    box('matte', 0x9b1c17, 0, 3.9, 0, 10.61, 3.91, 5.81, .01, 16, .14)
    box('gold', brass, 0, 7.47, 0, 10.69, .19, 5.87, 0, 16, .12)
    orb('matte', 0x40100c, 0, 7.86, 0, 6.9, .23, 1.64, 0, 16, 4)
    net('herbs', ivory, 16, 5, (u, v) => {
      const x = (u - .5) * (11.91 + 5.67 * v), h = 7.65 + v * (8.03 + 1.14 * sin(u * 7))
      return [x, h - abs(x) * .56 * v, (.34 + v * 2.14) * sin(16 * u + 1.46 * v) - 1.31 * v, .82 + .18 * sin(u * 17)]
    }, false)
  }
  function toothpicks() {
    shadow(0, .11, 0, 3.89)
    pot('paper', ivory, [[2.28, .18], [2.58, 5.97]], 24)
    pot('clay', 0x5b261b, [[2.58, 6.01], [0, 6.01]], 20)
    for (let i = 0; i < 27; i++) {
      const a = 2.39996 * i, d = sqrt(i / 26) * 1.67
      tube('matte', 0xe3b672, [[d * sin(a), 5.85, d * cos(a)], [1.7 * d * sin(a), r(7.41, 8.4), 1.67 * d * cos(a)], [1.87 * d * sin(a), r(8.43, 9.54), 1.87 * d * cos(a), .02]], .17, 4)
    }
  }
  function towel() {
    shadow(0, .12, 0, 9.47, 4.46)
    box('clay', ivory, 0, .78, 0, 8.62, .69, 3.24, 0, 12)
    tube('matte', 0xffede2, [[-7.31, 3.46, 0, .21], [-6.87, 3.51, .31, 2.16], [-4.07, 3.46, .27, 2.04], [4.84, 3.5, -.17, 2.13], [6.81, 3.42, 0, 2.01], [7.13, 3.37, 0, .1]], 2.12, 12)
    for (let i = 0; i < 3; i++) {
      tube('matte', 0xf5d8d1, [[-7 + i * .29, 3.87, 1.92], [-1, 3.55, 2.11], [6.88, 3.63, 2.06]], .13, 4)
    }
    for (const s of [-1, 1]) at(s * 6.99, 3.41, 0, 0, () => {
      hoop('matte', 0xe1c7be, 1.25, 0, .19, 1, 13)
      hoop('matte', 0xf3d4c5, .64, 0, .14, 1, 10)
    }, 0, PI * .5)
  }
  place(table, () => {
    around(PI * 3 / 8, 116.43, () => movable(6, 18, .2, teapot))
    around(-PI * 3 / 8, 117.45, () => {
      at(-5.75, 0, 0, .17, () => movable(4.8, 15, .31, () => bottle('guava', 0xd8db94, 0x699014)))
      at(5.87, 0, -.39, -.23, () => movable(4.8, 14, .29, () => bottle('apple', 0x8f3707, chili)))
      at(0, 0, 10.74, .12, () => movable(4.8, 16, .28, () => bottle('tea', 0x54260c, 0xe48c19)))
    })
    around(PI * 7 / 8, 116.62, tissues)
    around(-PI / 8, 117.3, toothpicks)
    around(-PI * 7 / 8, 118.3, toothpicks)
    for (const i of [1, 5, -5]) around(PI * i / 8, 124.82, towel)
    for (let i = 0; i < 8; i++) around(i * PI / 4, 123.31, () => {
      movable(7.8, 23, .13, () => {
        // Charger, rice bowl with a blue underglaze line, and scattered rice.
        shadow(.32, .13, .63, 13.81)
        pot('print', ivory, [[0, .18], [7.47, .26, .68], [10.14, 1.19], [10.42, 1.97], [10.17, 2.19], [7.35, 1.01], [0, .89]], 28, 1, true)
        at(.67, .92, -1.31, 0, () => {
          shadow(.24, .15, -.11, 7.35)
          pot('clay', ivory, [
            [0, .07], [2.82, .1, .52], [3.02, 1.11, .7], [4.61, 2.32, .91], [5.83, 4.41],
            [6.41, 6.83], [6.23, 7.04], [5.91, 6.98], [5.24, 4.59, .92], [3.71, 2.54, .77], [0, 2.07, .62],
          ], 26)
          hoop('clay', 0x283e6e, 6.41, 6.67, .14, 1, 26)
          hoop('clay', 0x416d98, 6.27, 6.14, .09, 1, 26)
          const full = r(2.63, 6.11)
          orb('grain', 0xffedc4, 0, 2.67, 0, 4.72, full - 2.58, 4.37, .19, 14, 5)
          for (let j = 0; j < 14; j++) {
            const d = sqrt(r(.02, 1)) * 4.37
            orb('wet', j % 3 ? ivory : 0xdda260, d * sin(j * 2.4), full - d * .27, d * cos(j * 2.4), .27, .29, .43, .31, 5, 3)
          }
        })
        // Ceramic spoon with a concave basin.
        at(-7.35, 2.14, .51, .24, () => {
          pot('clay', ivory, [[0, 0], [1.51, .34], [2.22, 1.54], [2.13, 1.76], [1.79, 1.14], [.71, .51], [0, .44]], 15, 1.44)
          tube('clay', ivory, [[0, 1.07, 1.16, 1.36, 1, ivory, .43], [0, 1.72, 3.31, .87, 1, ivory, .38], [0, 3.14, 7.61, .98, 1, ivory, .41], [0, 3.23, 9.64, 1.16, 1, ivory, .46], [0, 3.14, 10.56, .27]], 1.08, 8)
        })
      })
      at(13.91, 0, .15, r(-.24, .27), () => movable(10.8, 29, .22, () => {
        shadow(0, .13, 0, 2.47, 13.6)
        box('clay', 0xdcd4c4, 0, .67, -5.34, 2.53, .67, .99)
        for (const s of [-1, 1]) {
          tube('clay', 0x34170e, [
            [.49 * s, 1.77, -10.61, .04], [.49 * s, 1.76, -10.5, .23],
            [.66 * s, 1.34, -1.58, .27], [.71 * s, .52, 9.1, .39],
            [.71 * s, .5, 9.46, .4, 1, brass], [.71 * s, .48, 9.81, .39, 1, brass],
            [.74 * s, .42, 10.1, .39], [.75 * s, .4, 11.52, .39], [.75 * s, .39, 11.74, .06],
          ], .4, 6)
        }
      }))
      at(21.36, .13, -10.81, 0, () => {
        shadow(0, .04, 0, 6.14)
        pot('clay', ivory, [[0, .02], [3.32, .19], [4.67, 1.84], [4.43, 2.13], [3.28, .82], [0, .54]], 20)
        pot('oil', 0x59200c, [[0, .74], [3.11, .91], [3.81, 1.49], [0, 1.52]], 17)
        for (let j = 0; j < 7; j++) orb('wet', pick([chili, 0xe6821c, 0xf9e48c], j), r(-2.32, 2.31), 1.56, r(-1.97, 1.98), .27, .17, .41, .19, 5, 3)
      })
      at(-18.89, .01, 4.17, 0, () => movable(2.52, 24, .34, () => {
        shadow(.34, .12, -.11, 5.41)
        pot('clay', ivory, [[0, .02], [2.32, .12], [2.62, 1.21], [3.77, 3.64], [4.17, 5.64], [4.01, 5.87], [3.83, 5.58], [3.31, 3.62], [1.97, 1.52], [0, 1.41]], 19)
        hoop('gold', brass, 4.16, 5.51, .14, 1, 20)
        const h = r(3.31, 5.16)
        pot('oil', 0xac4f0e, [[0, 1.53], [3.4 + (h - 3.31) * .29, h], [0, h]], 18)
      }))
      // Rings of condensation on white cloth.
      at(-17.71, .19, -10.61, 0, () => {
        hoop('matte', 0xcbbfac, 3.52, 0, .091, 1, 21)
        shadow(0, .07, 0, 4.87)
        for (let j = 0; j < 5; j++) orb('glass', 0xe4e7e3, r(-4.29, 5.76), .14, r(-4.26, 5.64), .26, .17, .31, .03, 5, 3)
      })
      if (i % 3 === 0) {
        at(22.91, .68, 3.41, .65, () => {
          shadow(.24, -.49, .47, 6.24, 4.71)
          tube('wet', 0xec6b27, [[-3.19, 0, .21, .2], [-2.68, .23, -1.67, 1.31], [-.47, .42, -1.66, 1.22, 1, 0xffae81], [1.17, .19, -.41, .84], [1.41, .07, 1.27, .41]], 1, 7)
          for (const s of [-1, 1]) orb('wet', 0xea5521, 1.61 + s * .54, -.11, 2.22, .66, .31, 1.26, .17, 6, 4)
        })
      } else {
        at(23.21, .26, 3.88, -.31, () => {
          shadow(0, -.07, 0, 7.68, 5.22)
          box('matte', ivory, 0, .32, 0, 6.32, .32, 4.48, .23)
          box('matte', 0xf8f1e2, -.38, .89, -.37, 5.91, .48, 3.21, .37)
        })
      }
    })
  })
  for (let i = 0; i < 8; i++) {
    const a = i * PI / 4
    const mount = new T.Group()
    table.add(mount)
    mount.position.set(112.7 * sin(a) - 17.71 * cos(a), 0, 112.7 * cos(a) + 17.71 * sin(a))
    mount.rotation.y = a
    mount.add(glasses[i], puddles[i])
    glasses[i].add(liquids[i])
    place(glasses[i], () => {
      pot('glass', 0xeaffff, [[0, .26], [3.14, .24], [3.31, .81], [3.72, 10.79], [3.52, 10.78], [3.04, .88], [0, .84]], 19)
      hoop('rim', 0xd9efed, 3.62, 10.83, .104, 1, 20)
      hoop('rim', 0xc3d9cd, 3.19, .53, .164, 1, 20)
    })
    place(liquids[i], () => {
      const h = r(5.31, 9.34)
      const c = i % 3 === 0 ? 0xdd8523 : i % 3 === 1 ? 0xe2df92 : 0xb0540a
      pot('oil', c, [[0, .94], [3.04, .94, .73], [3.31, h - .14], [3.23, h, 1.13], [0, h]], 18)
    })
    place(puddles[i], () => {
      const c = i % 3 === 0 ? 0xd68224 : i % 3 === 1 ? 0xddd891 : 0xb7661c
      orb('oil', c, -11.72, .17, .72, 6.94, .23, 4.81, .28, 22, 6)
      for (let j = 0; j < 17; j++) {
        const s = r(.14, .73)
        orb('oil', c, r(-23.34, -7.32), .13, r(-8.24, 7.62), s, s * .36, s * .81, .18, 5, 3)
      }
    })
  }
}

// Billboard wisps in view space, depth-tested against the lid, people & plates.
// Only the clock uniform changes. All the strands render in one draw call.
function steam(tray, rnd) {
  const vertices = [], tex = [], ids = [], triangles = []
  for (const [x, y, z, width, n] of [[-23, 27.4, 0, 9.44, 18], [22, 18.39, 0, 12.21, 18], [0, 10.4, 74, 7.2, 7]]) {
    for (let i = 0; i < n; i++) {
      const p = vertices.length / 3
      const id = rnd(), dx = x + (rnd() - .5) * width * 2, dz = z + (rnd() - .5) * width * 1.32
      for (let j = 0; j < 4; j++) {
        vertices.push(dx, y, dz)
        tex.push(j % 2, j < 2 ? 0 : 1)
        ids.push(id)
      }
      triangles.push(p, p + 1, p + 2, p + 1, p + 3, p + 2)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  geometry.setAttribute('seed', new T.Float32BufferAttribute(ids, 1))
  geometry.setIndex(triangles)
  const clock = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { clock },
    transparent: true, depthWrite: false,
    vertexShader: `
      uniform float clock;
      attribute float seed;
      varying vec2 vUv;
      varying float fade;
      varying float noise;
      void main(){
        vUv = uv * 2. - 1.;
        float phase = fract(clock * (.27 + .12 * seed) + seed * 21.66);
        noise = seed * 225. + clock;
        fade = sin(phase * 3.14159);
        vec4 mv = modelViewMatrix * vec4(position, 1.);
        mv.y += phase * .42 + vUv.y * (.124 + .138 * phase);
        mv.x += (.042 + .082 * phase) * vUv.x + .055 * phase * sin(noise * 1.7 + phase * 6.);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec2 vUv;
      varying float fade;
      varying float noise;
      void main(){
        float x = vUv.x + .22 * sin(vUv.y * 4.8 + noise) + .13 * cos(vUv.y * 8.8 - noise);
        float w = max(0., 1. - x*x*1.64 - vUv.y*vUv.y);
        float a = w*w*fade*(.093 + .044 * sin(13. * x + noise * 1.52));
        gl_FragColor = vec4(.98, .92, .84, a);
        #include <colorspace_fragment>
      }`,
  })
  const mist = new T.Mesh(geometry, material)
  mist.name = '熱氣'
  mist.renderOrder = 2
  mist.castShadow = mist.receiveShadow = false
  tray.add(mist)
  return clock
}

export function buildBanquet(scene) {
  let seed = 76594
  const rnd = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
  const table = new T.Group(), tray = new T.Group()
  table.name = '金滿樓・除夕圍爐宴'
  tray.name = '旋轉玻璃餐盤'
  table.scale.setScalar(.01)
  table.position.set(0, .78, 5)
  tray.position.y = 4.7
  scene.add(table)
  table.add(tray)
  const groups = () => Array.from({ length: 8 }, () => new T.Group())
  const glasses = groups(), liquids = groups(), puddles = groups()
  const k = kitchen(tabletopMaterials(rnd), rnd)
  center(k, garnish(k), tray, table)
  service(k, table, glasses, liquids, puddles)
  const dessert = fruitCover(k, tray)
  const food = k.bake()
  const clock = steam(tray, rnd)
  const timers = new Float32Array(8)
  let spin = 0, nextBite = 9
  function reset() {
    food.refill()
    dessert.reset()
    nextBite = 9
    tray.rotation.y = spin = 0
    timers.fill(-1)
    for (let i = 0; i < 8; i++) {
      puddles[i].visible = false
      liquids[i].visible = true
      liquids[i].scale.y = 1
      glasses[i].rotation.z = glasses[i].position.y = 0
    }
  }
  function spill(index = 0) {
    if (index >= 0 && index < 8) food.bump(index)
    if (!(timers[index] < 0)) return false
    timers[index] = 0
    return true
  }
  function turn(speed = 1.25) {
    spin = T.MathUtils.clamp(spin + speed, -3.51, 3.51)
  }
  function update(dt, t, menu = false, camera) {
    clock.value = t
    if (camera?.position) food.lod(camera.position.distanceTo(table.position))
    food.settle(dt)
    dessert.update(dt, menu)
    if (!menu && (nextBite -= dt) <= 0) {
      food.consume()
      nextBite = 8.1 + rnd() * 3
    }
    tray.rotation.y += dt * (spin + (menu ? .013 : 0))
    spin *= Math.exp(-dt * 1.14)
    for (let i = 0; i < 8; i++) {
      if (timers[i] < 0 || timers[i] >= 1.48) continue
      const s = (timers[i] += dt)
      const bounce = Math.max(0, s - .32)
      const theta = PI * .493 * Math.min(1, s * s / .1024) - .27 * abs(sin(bounce * 14)) * Math.exp(-bounce * 5)
      glasses[i].rotation.z = theta
      glasses[i].position.y = 3.62 * sin(theta)
      liquids[i].scale.y = Math.max(.01, 1 - s * 2.11)
      liquids[i].visible = s < .4
      puddles[i].visible = s > .21
      const spread = 1 - Math.exp(-Math.max(0, s - .2) * 4.63)
      puddles[i].scale.set(.61 + .39 * spread, 1, spread)
    }
  }
  reset()
  return { table, tray, update, turn, spill, eat: food.consume, serveFruit: dessert.open, reset }
}
