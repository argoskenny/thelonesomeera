import * as THREE from 'three'

const sides = [-1, 1]
const chalk = 0xf3f3eb, steel = 0x72818c, graphite = 0x343f47
const spanStart = -430, spanEnd = 150
const spanLength = spanEnd - spanStart
const mid = (spanStart + spanEnd) * .5

// Eight metres of cast concrete with form-tie holes, mineral runoff and
// a hierarchy of aggregate scales. The piers and decks share one tile.
function concreteFinish() {
  const canvas = document.createElement('canvas')
  const size = canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')
  let seed = 725
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  c.fillStyle = '#eeeae2'
  c.fillRect(0, 0, size, size)
  const grain = document.createElement('canvas')
  for (const scale of [8, 16, 32, 128, 512]) {
    grain.width = grain.height = scale
    const ctx = grain.getContext('2d')
    const pixels = ctx.createImageData(scale, scale)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const v = rand() * 255
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = v
      pixels.data[i + 3] = 255
    }
    ctx.putImageData(pixels, 0, 0)
    c.globalAlpha = scale === 512 ? .14 : .055
    c.drawImage(grain, 0, 0, size, size)
  }
  c.globalAlpha = 1
  for (let i = 0; i < 160; i++) {
    const x = rand() * size, y = Math.floor(rand() * 4) * 128, length = 6 + rand() * 122
    const drip = c.createLinearGradient(0, y, 0, y + length)
    drip.addColorStop(0, '#503c2324')
    drip.addColorStop(1, '#43382200')
    c.fillStyle = drip
    c.fillRect(x, y, 1 + rand() ** 3 * 16, length)
  }
  for (let u = 0; u < size; u += 64) {
    c.fillStyle = '#201e161b'
    c.fillRect(u, 0, .7, size)
    if (u % 128 === 0) c.fillRect(0, u, size, 1.2)
    for (let v = 0; v < size; v += 64) {
      c.fillStyle = '#fbfbefa8'
      c.fillRect(u + 15, v + 16, 3, 3)
      c.fillStyle = '#322f276b'
      c.fillRect(u + 15, v + 15, 3, 3)
    }
  }
  const map = new THREE.CanvasTexture(canvas)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return new THREE.MeshStandardMaterial({
    vertexColors: true, map, bumpMap: map, bumpScale: .018, roughness: .88
  })
}

// A span is swept from profiles and combined by finish, including the
// crossbeams and all its fixtures. Horizontal slices wind about +Y.
function slice(x, y, z, width, depth, bevel = 0) {
  const l = x - width / 2, r = x + width / 2, a = z - depth / 2, b = z + depth / 2
  if (!bevel) return [[l, y, b], [r, y, b], [r, y, a], [l, y, a]]
  return [
    [l + bevel, y, b], [r - bevel, y, b], [r, y, b - bevel], [r, y, a + bevel],
    [r - bevel, y, a], [l + bevel, y, a], [l, y, a + bevel], [l, y, b - bevel]
  ]
}

function batch() {
  const positions = [], colors = [], uv = [], indices = []
  const pigment = new THREE.Color()
  function face(points, tint) {
    const base = positions.length / 3
    pigment.setHex(tint)
    const [a, b, c] = points
    const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1])
    const nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    for (const [x, y, z] of points) {
      positions.push(x, y, z)
      colors.push(pigment.r, pigment.g, pigment.b)
      uv.push((Math.abs(nx) > Math.abs(nz) ? z : x) / 8, (nx || nz ? y : z) / 8)
    }
    for (let i = 2; i < points.length; i++) indices.push(base, base + i - 1, base + i)
  }
  function sweep(rings, tint, caps = true) {
    const n = rings[0].length
    for (let k = 1; k < rings.length; k++) {
      const a = rings[k - 1], b = rings[k]
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n
        face([a[i], a[j], b[j], b[i]], tint)
      }
    }
    if (caps) {
      face(rings[0].slice().reverse(), tint)
      face(rings.at(-1), tint)
    }
  }
  function box(x, y, z, w, h, d, tint) {
    sweep([slice(x, y - h / 2, z, w, d), slice(x, y + h / 2, z, w, d)], tint)
  }
  function run(start, end, profile, tint) {
    sweep([start, end].map(x => profile.map(([y, z]) => [x, y, z])), tint)
  }
  function rod(start, end, radius, tint, segments = 8) {
    const axis = new THREE.Vector3().fromArray(end).sub(new THREE.Vector3().fromArray(start)).normalize()
    const u = new THREE.Vector3(0, 1, 0)
    if (Math.abs(axis.y) > .95) u.set(1, 0, 0)
    u.cross(axis).normalize()
    const v = axis.clone().cross(u)
    const ring = point => Array.from({ length: segments }, (_, i) => {
      const t = Math.PI * 2 * i / segments
      return new THREE.Vector3().fromArray(point).addScaledVector(u, radius * Math.cos(t))
        .addScaledVector(v, radius * Math.sin(t)).toArray()
    })
    sweep([ring(start), ring(end)], tint, false)
  }
  function add(group, material, cast = false) {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    if (material.map) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    const mesh = new THREE.Mesh(geometry, material)
    mesh.castShadow = cast
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
  return { face, sweep, box, run, rod, add }
}

function pylon(masonry, metal, center, direction, h, edge) {
  // The inclined forks join above the traffic at the heads of the stay fans.
  const foot = center
  const neck = center - direction * 12
  const head = center - direction * 17
  const skirt = edge + 1.05
  masonry.sweep([
    slice(foot, -3, 0, 11.6, skirt * 2 + 6, 2.3),
    slice(foot, 1.4, 0, 11.6, skirt * 2 + 6, 2.3),
    slice(foot, 2.3, 0, 9, skirt * 2 + 4.8, 1.6)
  ], 0xb3b8b6)
  for (const s of sides) {
    metal.sweep([
      slice(foot, 2.3, s * (skirt - 1), 7.5, 6, .8),
      slice(foot, h + 1, s * skirt, 6.1, 3.5, .68),
      slice(foot - direction * 4, h + 22, s * skirt * .72, 5.7, 3.3, .62),
      slice(neck, h + 53, s * 1.4, 5, 3.1, .56),
      slice(head, h + 71, s * .82, 3.9, 1.7, .48)
    ], chalk)
    // Dark ferrules and a second, finer set of terminal collars at the deck.
    for (let side of sides) {
      for (let i = 0; i < 12; i++) {
        const x = foot + side * (18 + i * 7.55)
        const top = [neck - direction * (i * .42), h + 53 + i * 1.5, s * (2.53 - .07 * i)]
        const bottom = [x, h - .1, s * edge]
        const collar = top.map((v, k) => bottom[k] + (v - bottom[k]) * .038)
        metal.rod(top, bottom, .165, 0xe5edf1, 6)
        metal.rod(bottom, collar, .268, 0x607e95, 8)
        metal.box(x, h - .46, s * edge, 1.75, 1.4, .87, 0xc7d6db)
      }
    }
  }
  metal.sweep([
    slice(head, h + 70, 0, 4.25, 3.55, .52),
    slice(head - direction * 1.6, h + 75, 0, 4.3, 3.55, .56),
    slice(head - direction * 4, h + 81, 0, 1.4, 2.6, .44)
  ], chalk)
  metal.rod([head - direction * 4, h + 81, 0], [head - direction * 4, h + 85, 0], .12, steel)
  metal.box(head - direction * 4, h + 85, 0, .49, .66, .49, 0xf33b18)
}

function pier(masonry, metal, x, soffit, edge) {
  const width = 3.4, depth = edge * .72, cap = edge * 1.62
  masonry.sweep([
    slice(x, -2.5, 0, 5.6, depth + 2.2, .65),
    slice(x, .42, 0, 5.6, depth + 2.2, .65),
    slice(x, .68, 0, 5.1, depth + 1.7, .58)
  ], 0x96938a)
  masonry.sweep([
    slice(x, .68, 0, width, depth, .46),
    slice(x, soffit - 3.6, 0, width, depth, .46),
    slice(x, soffit - 2.9, 0, 3.5, depth + .78, .44),
    slice(x, soffit - 1.18, 0, 4.1, cap, .31),
    slice(x, soffit - .41, 0, 4.1, cap, .31)
  ], 0xece9df)
  for (const s of sides) {
    metal.box(x, soffit - .2, s * edge * .51, 2.6, .44, 1.48, graphite)
    masonry.box(x, soffit - 1.13, s * (cap / 2 + .01), 3.52, .065, .09, 0x7b766f)
  }
  if (Math.abs(x) > 55) return
  const z = depth / 2
  // Service drain, stainless bands and striped retroreflective markings.
  const pipe = x + Math.sign(x) * 1.83
  metal.rod([pipe, .48, .47], [pipe, soffit - 2.1, .47], .144, 0xb6b8b8, 12)
  metal.rod([pipe, soffit - 2.1, .47], [pipe + Math.sign(x) * .69, soffit - 1.45, .47], .144, steel)
  for (let y = .78; y < soffit - 2.1; y += 1.31) {
    metal.box(pipe, y, .47, .35, .087, .34, steel)
  }
  metal.box(x, 1.89, z + .015, 2.29, 1.7, .083, 0x252728)
  for (let i = 0; i < 4; i++) {
    const a = x - 1.13 + i * .496, b = a + .55, f = z + .058
    metal.face([[a, 1.05, f], [a + .22, 1.05, f], [b + .22, 2.73, f], [b, 2.73, f]], 0xffbb12)
  }
  metal.box(x, 3.87, z + .016, .68, .35, .036, 0x075a67)
  metal.box(x, 3.87, z + .036, .51, .048, .014, 0xfeffea)
}

function lightPoles(metal, edge, h) {
  for (let x = -421; x < spanEnd; x += 29.5) {
    for (let s of sides) {
      const z = s * (edge - .52)
      metal.rod([x, h + .8, z], [x, h + 7.66, z], .092, steel)
      metal.rod([x, h + 7.66, z], [x, h + 8.57, z - s * .55], .092, steel)
      metal.rod([x, h + 8.57, z - s * .55], [x, h + 9.15, z - s * 2.25], .082, steel)
      metal.box(x, h + 9.14, z - s * 2.45, .41, .15, .96, graphite)
      metal.box(x, h + 9.05, z - s * 2.45, .36, .058, .84, 0xfffae4)
    }
  }
}

function centerPiers(type) {
  if (type === 'cable') return [-17, 13]
  if (type === 'guandu') return [-36, 36]
  return type === 'road' ? [-12.5, 12.5] : [-10.75, 10.75]
}

// Sloping approach roads and wing walls meet the floodplain at each end.
// The long side drops to the raised western bank, the short side to the city.
function abutments(concrete, metal, h, edge) {
  for (const side of sides) {
    const x = side < 0 ? spanStart : spanEnd
    const ground = side < 0 ? 1.98 : .12
    const profile = []
    for (let i = 0; i <= 12; i++) {
      const u = i / 12, t = side > 0 ? u : 1 - u
      const px = x + side * t * (h - ground) * 13
      const y = h - (h - ground) * t * t * (3 - 2 * t)
      profile.push([[px, -1, edge + 2], [px, -1, -edge - 2], [px, y, -edge], [px, y, edge]])
      if (i) for (let k = 0; k < 2; k++) {
        const a = profile[i - 1][2 + k], b = profile[i][2 + k]
        metal.rod([a[0], a[1] + .7, a[2]], [b[0], b[1] + .7, b[2]], .113, steel)
        for (const f of [0, .33, .67]) {
          const base = a.map((v, n) => v + (b[n] - v) * f)
          metal.box(base[0], base[1] + .29, base[2], .14, .85, .14, graphite)
        }
      }
    }
    concrete.sweep(profile, 0xa29e94)
  }
}

// The industrial crossing has two low, weathered Warren trusses with
// exposed pin plates and a maintenance pipe outside the downstream chord.
function steelTruss(metal, edge, h) {
  const frame = 0x467776
  for (const s of sides) {
    const z = s * edge
    metal.box(mid, h + 3.71, z, spanLength, .39, .56, frame)
    metal.box(mid, h + .12, z, spanLength, .5, .56, frame)
    for (let i = 0; i < 116; i++) {
      const x = spanStart + i * 5, y = h + (i % 2 ? 3.66 : .22)
      metal.rod([x, y, z], [x + 5, h + (i % 2 ? .22 : 3.66), z], .196, frame, 5)
      metal.box(x, y, z, .82, .58, .59, 0x3c6263)
      if (i % 4 === 0) metal.box(x, h + 1.84, z, .16, 3.6, .26, graphite)
    }
  }
  metal.rod([spanStart, h - .18, edge + .52], [spanEnd, h - .18, edge + .52], .28, 0x947354)
}

// Four linked vermilion steel arches. Each rib has two swept box chords,
// triangular web plates, deck hangers and lateral cross-braces.
function guandu(metal, h, edge) {
  const red = 0xf04424, rust = 0xa72c1b, light = 0xff6240
  for (const [x0, x1, rise, count] of [
    [-392, -304, 27, 16], [-304, -128, 54, 32], [-128, -36, 29, 16], [-36, 36, 21, 14]
  ]) {
    const y0 = h - 2.32
    const x = t => x0 + (x1 - x0) * t
    const y = t => y0 + 4 * t * (1 - t) * rise
    const z = t => edge + 1.34 - 2.4 * t * (1 - t)
    const depth = rise * .112
    for (const side of sides) {
      const rib = (t, lift) => [x(t), y(t) + lift, side * z(t)]
      for (const lift of [0, depth]) {
        const rings = []
        for (let i = 0; i <= count; i++) {
          const [a, b, c] = rib(i / count, lift)
          rings.push([[a, b - .63, c + .5], [a, b - .63, c - .5],
            [a, b + .63, c - .5], [a, b + .63, c + .5]])
        }
        metal.sweep(rings, red)
      }
      for (let i = 0; i < count; i++) {
        const t = i / count, u = (i + 1) / count
        metal.rod(rib(t, i % 2 ? depth : 0), rib(u, i % 2 ? 0 : depth), .29, rust, 6)
        if (i === 0) continue
        metal.rod(rib(t,0), rib(t,depth), .132, light, 6)
        const hanger = rib(t,0)
        if (hanger[1] > h + 1) {
          metal.rod([x(t), h - .53, side * (edge + .6)], hanger, .146, red, 6)
          metal.box(x(t), h - .48, side * (edge + .39), .69, 1.46, .96, rust)
        }
        if (i % 2 === 0 && y(t) > h + 7) {
          if (side > 0) metal.rod(rib(t,depth), [x(t), y(t) + depth, -side * z(t)], .31, red, 6)
          metal.rod(rib(t,depth), [x(u), y(u) + depth, -side * z(u)], .19, rust, 6)
        }
      }
    }
  }
  for (const x of [-392, -304, -128, -36, 36]) {
    metal.box(x, h - 1.7, 0, 3.72, 1.8, 2 * edge + 4, rust)
    for (const side of sides) metal.box(x, h + .57, side * (edge + 1.34), 2.64, 5.9, 1.76, red)
  }
  for (const s of sides) {
    metal.box(mid, h - .77, s * (edge + .04), spanLength, 1.51, .27, red)
    metal.box(mid, h + .054, s * (edge + .04), spanLength, .146, .41, light)
  }
}

export function bridgeProfile({ z, type: crossing }) {
  const type = crossing !== 'road' ? crossing : z < -7000 ? 'guandu' : z < -3000 ? 'truss' : 'road'
  const [edge, h] = {
    mrt: [4.46, 11.42], cable: [10.5, 14.6], road: [10.5, 12.25],
    truss: [3.91, 10.12], guandu: [8.72, 13.65]
  }[type]
  return { type, z, edge, h }
}

function span({ type, edge, h }, materials) {
  const group = new THREE.Group()
  const concrete = batch(), metal = batch()
  const metro = type === 'mrt', cable = type === 'cable'
  const arch = type === 'guandu', truss = type === 'truss'
  const soffit = h - 2.21
  concrete.run(spanStart, spanEnd, [
    [h - .94, edge - .88], [h - .94, .88 - edge],
    [h - .59, -edge], [h, -edge], [h, edge], [h - .59, edge]
  ], 0xf1efe7)
  const piers = arch ? [-392, -304, -128, 79, 123] : cable
    ? [-416, -372, -327, 54, 92, 130]
    : Array.from({ length: 16 }, (_, i) => 36 * i - 414).filter(x => Math.abs(x) > 18)
  piers.push(...centerPiers(type))
  for (const x of piers) pier(concrete, metal, x, soffit, edge)
  if (cable) {
    pylon(concrete, metal, -282, -1, h, edge)
    pylon(concrete, metal, -74, 1, h, edge)
  }
  for (let s of sides) {
    // Bridge box girders, bearing seats, drain lines and maintenance rails.
    const center = s * edge * .5
    const w = edge * .323
    concrete.run(spanStart, spanEnd, [
      [soffit, center + w * .66], [soffit, center - w * .66],
      [h - .94, center - w], [h - .94, center + w]
    ], 0xa5a6a5)
    metal.box(mid, h - 1.07, center, spanLength, .29, 2 * w, 0x676f74)
    metal.box(mid, h - .59, s * edge, spanLength, .115, .073, graphite)
    metal.box(mid, h - .27, s * edge, spanLength, .36, .068, cable ? 0x46889b : metro ? 0x26496b : 0x748984)
    metal.rod([spanStart, h - 1.11, s * edge * .855], [spanEnd, h - 1.11, s * edge * .855], .137, steel)
    concrete.box(mid, h + (metro ? .145 : .355), s * (edge - .23), spanLength, metro ? .29 : .71, .46, chalk)
    metal.box(mid, h + (metro ? .64 : 1.13), s * (edge - .21), spanLength, .09, .12, steel)
    if (metro) {
      for (let offset of sides) {
        metal.box(mid, h + .14, s * 2.23 + offset * .72, spanLength, .28, .138, graphite)
      }
    }
    for (let x = spanStart; x < spanEnd; x += 3.2) {
      metal.box(x, h + (metro ? .46 : .91), s * (edge - .21), .091, .41, .09, steel)
    }
  }
  for (let x = spanStart; x < spanEnd; x += 9) {
    concrete.box(x, h - 1.45, 0, .65, 1.1, edge * 1.53, 0xb0afab)
    if (Math.abs(x) < 55) {
      metal.box(x, h - .907, 0, .181, .34, edge * 1.85, steel)
      metal.box(x, h - 1.91, 0, .66, .54, 1.53, graphite)
      metal.box(x, h - 2.21, 0, .58, .086, 1.44, 0xfff3d5)
    }
  }
  if (arch) guandu(metal, h, edge)
  if (truss) steelTruss(metal, edge, h)
  if (!metro && !truss) lightPoles(metal, edge, h)
  abutments(concrete, metal, h, edge)
  concrete.add(group, materials.concrete, true)
  // The long red arches silhouette against the hills. Use the same gentle
  // distance haze as the adjacent valley rather than the close turf fog.
  if (arch) {
    const lacquer = materials.metal.clone()
    lacquer.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', `
        #ifdef USE_FOG
          float veil = smoothstep(62.,1080.,vFogDepth);
          gl_FragColor.rgb = mix(gl_FragColor.rgb,fogColor,veil*.72);
        #endif
      `)
    }
    metal.add(group, lacquer)
  } else metal.add(group, materials.metal)
  return { group, h }
}

// The same six-car consist serves each river crossing. Make window reveals,
// doors, blue waist stripe, gangways, bogies and roof equipment read in profile.
function metroTrain(material) {
  const train = new THREE.Group(), skin = batch(), glass = batch()
  const blue = 0x16559c, cyan = 0x17a9df, dark = 0x122635
  function window(x, z, w, s) {
    function outline(halfW, halfH, depth) {
      const r = .114
      return [
        [-halfW + r, -halfH], [halfW - r, -halfH], [halfW, -halfH + r],
        [halfW, halfH - r], [halfW - r, halfH], [-halfW + r, halfH],
        [-halfW, halfH - r], [-halfW, -halfH + r]
      ].map(([u, v]) => [x + u * s, 2.65 + v, (z + depth) * s])
    }
    glass.face(outline(w, .64, 0), 0x0a1119)
    glass.face(outline(w - .046, .59, .009), dark)
    glass.face(outline(w - .079, .558, .015), 0x345062)
    skin.box(x, 3.04, (z + .025) * s, w * 2 - .09, .041, .027, graphite)
  }
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 21.4
    skin.run(x - 10.4, x + 10.4, [
      [1.03, 1.31], [1.03, -1.31], [1.14, -1.5], [3.46, -1.5],
      [3.66, -1.44], [3.78, -1.33], [3.87, -1.1], [3.9, -.68],
      [3.9, .68], [3.87, 1.1], [3.78, 1.33], [3.66, 1.44], [3.46, 1.5], [1.14, 1.5]
    ], 0xfafbf7)
    skin.box(x, .91, 0, 20.51, .27, 2.74, 0x57616a)
    skin.box(x, .67, 0, 9.8, .43, 2.35, graphite)
    if (i < 5) skin.box(x + 10.7, 2.33, 0, .602, 2.61, 2.32, graphite)
    for (const s of sides) {
      skin.box(x + 7.17 * s, .61, 0, 3.39, .66, 2.7, 0x262c32)
      skin.box(x + 5.8 * s, 3.982, 0, 5.22, .282, 1.92, 0xb0bec7)
      for (let j = -2; j <= 2; j++) {
        skin.box(x + 5.8 * s + .64 * j, 4.131, 0, .34, .043, 1.5, steel)
      }
      skin.box(x, 1.62, s * 1.51, 20.78, .408, .026, blue)
      skin.box(x, 1.899, s * 1.51, 20.78, .069, .026, cyan)
      skin.box(x, 3.48, s * 1.51, 20.78, .123, .045, blue)
      skin.box(x, 1.19, s * 1.51, 20.78, .064, .055, steel)
      for (let j = -2; j <= 2; j++) window(x + j * 4.62, 1.515, .972, s)
      for (let j = 0; j < 4; j++) {
        const door = x + (j - 1.5) * 4.62
        skin.box(door, 2.32, s * 1.514, 1.91, 2.22, .046, 0xd8e1e5)
        skin.box(door, 1.62, s * 1.54, 1.9, .403, .025, blue)
        skin.box(door, 1.899, s * 1.54, 1.9, .067, .025, cyan)
        for (let m = -1; m <= 1; m++) {
          skin.box(door + .93 * m, 2.32, s * 1.56, .045, 2.26, .02, steel)
        }
        for (const k of sides) window(door + k * .436, 1.543, .331, s)
      }
    }
  }
  for (const s of sides) {
    const x = 63.9 * s
    const nose = (t, a, b) => [
      [x + t * s, a, b * s], [x + t * s, a, -b * s],
      [x + (t - .31) * s, 3.58, -b * s], [x + (t - .31) * s, 3.58, b * s]
    ]
    skin.sweep([nose(.06, 1.14, 1.49), nose(.71, 1.32, 1.31)], chalk)
    glass.face(nose(.85, 2.1, 1.286), dark)
    skin.box(x + s * .728, 1.62, 0, .06, .44, 2.61, blue)
    for (const k of sides) skin.box(x + s * .771, 1.72, k * 1.02, .099, .196, .376, s > 0 ? 0xffffd5 : 0xff3326)
  }
  skin.add(train, material, true)
  glass.add(train, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .36, roughness: .14 }))
  return train
}

// Ground-contact attenuation on the turf at the two closest pile caps.
// Keep the cycle lane clear so it can receive real-time shadows directly.
function footprint() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const c = canvas.getContext('2d')
  const fade = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  fade.addColorStop(0, '#101921ec')
  fade.addColorStop(.46, '#1019219c')
  fade.addColorStop(.72, '#1019212e')
  fade.addColorStop(1, '#10192100')
  c.fillStyle = fade
  c.fillRect(0, 0, 64, 64)
  const map = new THREE.CanvasTexture(canvas)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  ground.rotation.x = -Math.PI / 2
  return ground
}

export function createBridges(scene, crossings) {
  const materials = {
    concrete: concreteFinish(),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .49, metalness: .18 })
  }
  const shade = footprint(), types = new Map()
  const train = crossings.some(c => c.type === 'mrt') ? metroTrain(materials.metal) : null
  const bridges = crossings.map(crossing => {
    const { x, z } = crossing
    const profile = bridgeProfile(crossing)
    const { type } = profile
    if (!types.has(type)) types.set(type, span(profile, materials))
    const { group: template, h } = types.get(type)
    const group = template.clone()
    group.name = 'River crossing · ' + type
    group.position.set(x, 0, z)
    group.visible = false
    for (const support of centerPiers(type)) {
      const patch = shade.clone()
      patch.position.set(support, .028, 0)
      patch.scale.set(11.3, type === 'mrt' || type === 'truss' ? 10.6 : 17.5, 1)
      group.add(patch)
    }
    const cars = type === 'mrt' ? train.clone() : null
    if (cars) {
      cars.position.set(0, h, 2.23)
      group.add(cars)
    }
    scene.add(group)
    return { group, z, cars, lastTime: null }
  })

  let previousZ
  return function updateBridges(z, time) {
    // Race recovery can rewind the rider to a nearby checkpoint without
    // resetting the scene clock or leaving this span's visibility radius.
    const repositioned = previousZ !== undefined && Math.abs(z - previousZ) > 80
    previousZ = z
    for (const bridge of bridges) {
      const distance = z - bridge.z
      bridge.group.visible = distance < 935 && distance > -300
      if (!bridge.cars) continue
      if (!bridge.group.visible) {
        bridge.lastTime = null
        continue
      }
      // Allow a range of crossing speeds to account for the approach
      // via the longer river loop. Trains keep moving even under braking.
      const target = 8 - distance * .254
      const car = bridge.cars.position
      const dt = time - bridge.lastTime
      if (bridge.lastTime === null || dt < 0 || dt > 1 || repositioned) car.x = target
      else {
        const speed = THREE.MathUtils.clamp(20 + (target - car.x) * .74, 11, 27)
        car.x += dt * speed
        if (car.x > spanEnd - 65) car.x = spanStart + 65
      }
      bridge.lastTime = time
    }
  }
}
