import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const { PI, abs, min, max, sin, cos } = Math
const cx = 0.59
const axisY = -0.223

// Bake each rigid assembly into one draw per material. Keep the sling, vessel
// and free surface separate: the pivots follow the pot but the sling hangs plumb.
function batch(group) {
  const byMaterial = new Map()
  return {
    add(mat, geometry, x = 0, y = 0, z = 0) {
      if (!byMaterial.has(mat)) byMaterial.set(mat, [])
      geometry.translate(x, y, z)
      byMaterial.get(mat).push(geometry.index ? geometry.toNonIndexed() : geometry)
    },
    finish() {
      for (const [mat, pieces] of byMaterial) {
        const mesh = new T.Mesh(mergeGeometries(pieces), mat)
        mesh.receiveShadow = true
        mesh.castShadow = true
        group.add(mesh)
      }
    },
  }
}

function strip(rows) {
  const g = new T.BufferGeometry()
  const verts = [],
    uv = [],
    indices = []
  const n = rows[0].length
  rows.forEach((ring, j) => {
    let length = 0
    const lengths = ring.map((p, i) => (i ? (length += p.distanceTo(ring[i - 1])) : 0))
    ring.forEach((p, i) => {
      const index = verts.length / 3
      verts.push(p.x, p.y, p.z)
      uv.push(lengths[i] / (length || 1), j / (rows.length - 1))
      if (i && j) indices.push(index - n - 1, index - n, index, index - n - 1, index, index - 1)
    })
  })
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

const angles = []
for (let i = -94; i <= 94; i++) {
  // Tighter tessellation around the mouth than at the back of the bucket.
  angles.push(abs(i) < 40 ? i * 0.01 : Math.sign(i) * (0.4 + ((abs(i) - 40) * (PI - 0.4)) / 54))
}

// A circular cross section with the union of a tapered channel (the beak).
// The same contours are used to clip the iron, including inside the spout.
function ring(radius, y, tipX = cx, width = 0, slope = 0, rough = 0.001) {
  return angles.map((a) => {
    const c = cos(a),
      s = sin(a)
    const reach = cx - tipX
    const beak = reach > 0 && c > 0 ? min(reach / c, (width + slope * reach) / (abs(s) + slope * c)) : 0
    const wear = rough * (0.77 * sin(13 * a + 6 * y) + 0.42 * cos(27 * a - 10 * y) + 0.51 * sin(71 * a))
    const r = max(beak, radius) + wear
    const x = cx - r * c
    const z = r * s
    // The channel walls dip on the way into the bowl, so an operator can
    // see the path of the molten metal over the near side of the beak.
    const fade =
      (1 - T.MathUtils.smoothstep(x, 0.267, 0.47)) *
      (1 - T.MathUtils.smoothstep(abs(z), 0.144, 0.28)) *
      T.MathUtils.smoothstep(y, -0.27, 0.016)
    const dip = (0.024 + 0.188 * x) * fade
    return new T.Vector3(x, y - dip + rough * (sin(52 * a) + 0.6 * sin(91 * a)), z)
  })
}

function shell({ add }, { steel, iron, refractory }, random) {
  const base = ring(0.287, -0.505)
  const foot = ring(0.295, -0.49)
  const heel = ring(0.296, -0.463)
  const shoulder = ring(0.325, -0.043, 0.022, 0.04, 0.407)
  const band = ring(0.33, -0.038, 0.015, 0.039, 0.415)
  const rim = ring(0.33, 0.008, 0.005, 0.042, 0.413, 0.002)
  add(iron, strip([ring(0.001, -0.505), base, foot, heel, ring(0.292, -0.459)]))
  add(
    steel,
    strip([
      ring(0.292, -0.46),
      ring(0.297, -0.391),
      ring(0.301, -0.325),
      ring(0.306, -0.265, 0.241, 0.043, 0.3),
      ring(0.311, -0.211, 0.17, 0.041, 0.34),
      ring(0.316, -0.153, 0.113, 0.044, 0.369),
      ring(0.318, -0.099, 0.072, 0.043, 0.394),
      shoulder,
    ]),
  )
  const lip = ring(0.309, 0.04, 0, 0.033, 0.36, 0.0036)
  const inner = ring(0.267, 0.035, 0.002, 0.023, 0.319, 0.0028)
  // Cut down the rolled leading edge into a V for a narrow stream.
  for (const row of [rim, lip, inner]) {
    for (const p of row) {
      const t = min(1, abs(p.z) / 0.052 + p.x * 6)
      p.y = T.MathUtils.lerp(row === rim ? -0.03 : 0, p.y, t * t)
    }
  }
  add(iron, strip([shoulder, band, rim]))
  const wall = [
    inner,
    ring(0.26, -0.011, 0.021, 0.02, 0.294),
    ring(0.259, -0.061, 0.097, 0.02, 0.282),
    ring(0.255, -0.112, 0.182, 0.02, 0.29),
    ring(0.251, -0.173, 0.274, 0.021, 0.297),
    ring(0.248, -0.218),
    ring(0.243, -0.28),
    ring(0.233, -0.38),
    ring(0.215, -0.434),
  ]
  add(refractory, strip([rim, lip, ...wall, ring(0.001, -0.434)]))

  // Fused islands of old refractory and frozen iron on the high-wear edge.
  for (let i = 0; i < 195; i++) {
    const j = Math.floor(random() * (rim.length - 1))
    const p = rim[j].clone().lerp(lip[j], random() * 1.18 - 0.1)
    if (p.x < 0.032) continue
    const size = 0.003 + random() ** 2 * 0.012
    const chip = new T.IcosahedronGeometry(size, 0)
      .scale(1.25, 0.7, 1)
      .rotateY(random() * PI)
      .rotateZ(random() - 0.5)
    add(random() > 0.28 ? refractory : iron, chip, p.x, p.y, p.z)
  }
  return wall
}

function hardware(pot, sling, { iron, steel }) {
  const bar = (w, h, d, r = 0.003) => new RoundedBoxGeometry(w, h, d, 1, r)
  const pin = (r, l, n = 24) => new T.CylinderGeometry(r, r, l, n).rotateX(PI / 2)
  const rod = (r, l, n = 24) => new T.CylinderGeometry(r, r, l, n).rotateZ(PI / 2)
  for (const sign of [-1, 1]) {
    // Reinforcement, bearing and pivot at each side of the pot.
    const z = (v) => v * sign
    pot.add(iron, bar(0.162, 0.166, 0.031, 0.013), cx, axisY, z(0.305))
    pot.add(steel, pin(0.075, 0.026, 32), cx, axisY, z(0.328))
    pot.add(iron, pin(0.065, 0.035, 32), cx, axisY, z(0.343))
    for (const x of [-0.059, 0.059])
      for (const y of [-0.059, 0.059]) {
        pot.add(steel, pin(0.009, 0.011, 6), cx + x, axisY + y, z(0.324))
      }
    pot.add(steel, pin(0.034, 0.102), cx, axisY, z(0.39))
    // Thick forged upright with a stepped shoulder at the axle.
    sling.add(iron, bar(0.053, 1.55, 0.031, 0.005), 0, 0.9, z(0.395))
    sling.add(iron, bar(0.068, 0.145, 0.046, 0.007), 0, 0.08, z(0.395))
    sling.add(steel, bar(0.065, 0.021, 0.04), 0, 0.246, z(0.395))
    sling.add(iron, bar(0.065, 0.015, 0.04), 0, 0.267, z(0.395))
    sling.add(iron, pin(0.065, 0.063, 32), 0, 0, z(0.395))
    sling.add(steel, pin(0.049, 0.009, 32), 0, 0, z(0.428))
    sling.add(iron, pin(0.042, 0.009), 0, 0, z(0.437))
    sling.add(steel, pin(0.035, 0.03, 6).rotateZ(0.23), 0, 0, z(0.45))
    sling.add(iron, pin(0.021, 0.011), 0, 0, z(0.469))
    sling.add(steel, bar(0.035, 0.005, 0.004, 0.001).rotateZ(0.56), 0, 0, z(0.474))
  }
  const y = axisY + 0.056
  pot.add(iron, bar(0.043, 0.16, 0.147, 0.009), cx + 0.311, y, 0)
  pot.add(steel, rod(0.064, 0.061), cx + 0.349, y, 0)
  pot.add(iron, rod(0.052, 0.088), cx + 0.392, y, 0)
  pot.add(steel, rod(0.031, 1.1), cx + 0.975, y, 0)
  pot.add(iron, rod(0.037, 0.58), cx + 1.13, y, 0)
  for (const dx of [0.435, 0.83, 0.866]) pot.add(iron, rod(0.044, 0.022), cx + dx, y, 0)
}

// Hinged partial heat shield. Leave the left half of the pool open.
function shield({ add }, { steel, iron }) {
  const arc = (r, y) =>
    Array.from({ length: 49 }, (_, i) => {
      const a = (i / 48 - 0.5) * PI
      return new T.Vector3(r * cos(a), y, r * sin(a)).applyAxisAngle(Y, 0.16).add(center)
    })
  const Y = new T.Vector3(0, 1, 0)
  const center = new T.Vector3(cx, 0, 0)
  const edge = arc(0.304, 0.05)
  const dome = strip([arc(0.0001, 0.113), arc(0.073, 0.111), arc(0.15, 0.102), arc(0.236, 0.082), edge])
  // Planar texture coordinates prevent the scorch marks from converging at the hinge.
  const { position, uv } = dome.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, 0.3 + (position.getX(i) - cx) / 0.66, 0.5 + position.getZ(i) / 0.66)
  }
  add(steel, dome)
  add(iron, strip([edge, arc(0.307, 0.041), arc(0.297, 0.034), arc(0.001, 0.034)]))
  const rail = []
  for (let i = -12; i <= 12; i++) {
    const z = (0.304 * i) / 12
    rail.push(new T.Vector3(cx + z * sin(0.16), 0.111 - 0.062 * (i / 12) ** 2, z * cos(0.16)))
  }
  add(iron, strip([rail.map((p) => new T.Vector3(p.x, 0.032, p.z)), rail]))
  add(iron, new T.TubeGeometry(new T.CatmullRomCurve3(rail), 32, 0.007, 8, false))
  add(iron, new T.TorusGeometry(0.048, 0.009, 10, 24, PI).rotateY(0.32), cx + 0.137, 0.103, 0.02)
  for (const z of [-0.083, 0.083]) {
    add(iron, new RoundedBoxGeometry(0.094, 0.026, 0.041, 1, 0.004).rotateZ(-0.29), cx + 0.275, 0.06, z)
    add(steel, new T.CylinderGeometry(0.014, 0.014, 0.058, 16).rotateX(PI / 2), cx + 0.309, 0.052, z)
  }
}

function pool(root, wall, molten, iron, random) {
  const spokes = angles.length,
    bands = 10
  const geometry = new T.PlaneGeometry(1, 1, spokes - 1, bands)
  const positions = geometry.attributes.position
  positions.setUsage(T.DynamicDrawUsage)
  const metal = new T.Mesh(geometry, molten)
  metal.frustumCulled = false
  root.add(metal)

  const scum = new T.Group()
  const crust = batch(scum)
  for (let i = 0; i < 53; i++) {
    const a = random() * 2 * PI,
      r = 0.13 + random() ** 0.28 * 0.094
    const size = 0.003 + random() ** 2 * 0.014
    const flake = new T.IcosahedronGeometry(size, 0).scale(0.86, 0.19, 1.94).rotateY(-a)
    crust.add(iron, flake, r * cos(a), 0.001, r * sin(a))
  }
  crust.finish()
  root.add(scum)

  // Intersect each tilted inside-wall profile with the moving liquid plane.
  return function animate(angle, tilt, time) {
    const c = cos(angle),
      s = sin(angle)
    const height = -0.105 * (1 - tilt) ** 2 + 0.015 * (tilt - 0.35)
    const middle = cx / c - (height * s) / c
    scum.position.set(middle, height, 0)
    scum.rotation.y = 0.12 * sin(time * 0.52) - 0.13 * tilt
    for (let i = 0; i < spokes; i++) {
      let j = 0
      while (j < wall.length - 2 && wall[j + 1][i].y * c + wall[j + 1][i].x * s > height) j++
      const a = wall[j][i],
        b = wall[j + 1][i]
      const top = a.y * c + a.x * s
      const t = T.MathUtils.clamp((top - height) / (top - b.y * c - b.x * s), 0, 1)
      const x = a.x + (b.x - a.x) * t,
        y = a.y + (b.y - a.y) * t
      const dx = x * c - y * s - middle,
        dz = a.z + (b.z - a.z) * t
      for (let k = 0; k <= bands; k++) {
        const r = k / bands
        const ripple = 0.002 * sin(19 * dx * r + time * 4) * cos(27 * dz * r - time * 3)
        const meniscus = k === bands ? 0.002 : 0
        positions.setXYZ(i + k * spokes, middle + dx * r, height + ripple + meniscus, dz * r)
      }
    }
    positions.needsUpdate = true
    geometry.computeVertexNormals()
  }
}

export function makeLadle(materials) {
  const root = new T.Group()
  const pot = new T.Group()
  const sling = new T.Group()
  root.add(pot, sling)
  let seed = 58
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const body = batch(pot),
    yoke = batch(sling)
  const wall = shell(body, materials, random)
  hardware(body, yoke, materials)
  shield(body, materials)
  body.finish()
  yoke.finish()
  const animate = pool(root, wall, materials.molten, materials.iron, random)
  function update(tilt, time) {
    const angle = 0.275 * tilt
    pot.rotation.z = angle
    sling.position.set(cx * cos(angle) - axisY * sin(angle), cx * sin(angle) + axisY * cos(angle), 0)
    animate(angle, tilt, time)
  }
  update(0, 0)
  return { root, update }
}
