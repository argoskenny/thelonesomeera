import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { PITCH, CAPACITY } from './game.js'
import { moltenMetal, glow } from './materials.js'

function batch(group) {
  const batches = new Map()
  return {
    add(mat, geometry, x, y, z) {
      if (!batches.has(mat)) batches.set(mat, [])
      geometry.translate(x, y, z)
      batches.get(mat).push(geometry.index ? geometry.toNonIndexed() : geometry)
    },
    bake() {
      for (const [mat, parts] of batches) {
        const mesh = new T.Mesh(mergeGeometries(parts), mat)
        mesh.receiveShadow = true
        mesh.castShadow = true
        group.add(mesh)
      }
    },
  }
}

const bar = (w, h, d, r = 0.004) => new RoundedBoxGeometry(w, h, d, 1, r)
const bolt = (r, h) => new T.CylinderGeometry(r, r, h, 6)
const dark = new T.MeshStandardMaterial({ color: 0x100f0e, roughness: 0.92 })
const ochre = new T.Color(0xe2a044)
function frame({ iron, steel }) {
  const group = new T.Group()
  const { add, bake } = batch(group)
  add(iron, bar(0.755, 0.107, 0.997, 0.018), 0, -0.273, 0)
  add(iron, bar(0.78, 0.055, 1.028), 0, -0.314, 0)
  add(dark, bar(0.78, 0.014, 1.02), 0, -0.204, 0)
  for (const s of [-1, 1]) {
    const side = s * 0.37,
      end = s * 0.495
    add(iron, bar(0.043, 0.3, 1.007), side, -0.15, 0)
    add(iron, bar(0.763, 0.3, 0.043), 0, -0.15, end)
    add(iron, bar(0.034, 0.06, 1.004), side, -0.175, 0)
    add(iron, bar(0.78, 0.056, 0.029), 0, -0.175, end + 0.007 * s)
    for (const x of [-0.31, 0.31]) {
      add(iron, bar(0.084, 0.262, 0.032), x, -0.145, end + 0.019 * s)
      add(iron, bar(0.095, 0.026, 0.065), x, -0.006, end - 0.006 * s)
      add(steel, bolt(0.017, 0.019), x, 0.012, end - 0.009 * s)
      for (const y of [-0.235, -0.06])
        add(steel, bolt(0.014, 0.019).rotateX(Math.PI / 2), x, y, end + 0.04 * s)
    }
    add(iron, bar(0.23, 0.031, 0.04), 0, -0.101, end + 0.11 * s)
    for (const x of [-0.1, 0.1]) {
      add(iron, bar(0.033, 0.031, 0.118), x, -0.101, end + 0.056 * s)
      add(iron, bar(0.06, 0.071, 0.029), x, -0.1, end + 0.025 * s)
    }
    for (const z of [-0.35, 0, 0.35]) {
      add(iron, bar(0.035, 0.265, 0.064), side + 0.019 * s, -0.14, z)
      add(steel, bolt(0.011, 0.009), side, 0.003, z)
    }
  }
  bake()
  return group
}

// Sweep a slightly chipped, recessed sprue out to the rectangular flask.
// Each successive contour also carries a baked-in ambient occlusion value.
function sandBlock() {
  const n = 100
  const rows = [
    [0.001, -0.189, 0.05],
    [0.066, -0.185, 0.06],
    [0.068, -0.14, 0.12],
    [0.081, -0.093, 0.19],
    [0.093, -0.056, 0.35],
    [0.119, -0.009, 0.56],
    [0.122, -0.002, 0.73],
    [0.127, 0.002, 0.98],
    [0.137, 0.002, 1.16],
    [0.148, 0.001, 0.91],
    [0.151, 0.0, 0.82],
    [0.158, 0.002, 1.11],
    [0.167, 0.002, 1],
  ]
  for (let i = 1; i <= 17; i++)
    rows.push([0.167, 0.001 - (i === 17 ? 0.011 : 0), 1 - Math.pow(i / 17, 10) * 0.66, i / 17])
  const geom = new T.BufferGeometry()
  const verts = new T.BufferAttribute(new Float32Array(n * rows.length * 3), 3)
  const uv = new T.BufferAttribute(new Float32Array(n * rows.length * 2), 2)
  const color = new T.BufferAttribute(new Float32Array(n * rows.length * 3), 3)
  const indices = []
  for (let r = 1; r < rows.length; r++)
    for (let i = 0; i < n; i++) {
      const a = r * n + i,
        b = r * n + ((i + 1) % n)
      indices.push(a - n, a, b, b, b - n, a - n)
    }
  geom.setIndex(indices)
  geom.setAttribute('position', verts)
  geom.setAttribute('uv', uv)
  geom.setAttribute('color', color)
  function shape(m) {
    let seed = 420 + m.id
    const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    const base = rand()
    for (let i = 0; i < n; i++) {
      // Distribute samples around all four edges so the corner vertices match.
      const p = i / (n / 4),
        q = (p % 1) * 2 - 1
      const edgeX = [1, -q, -1, q][Math.floor(p)] * 0.357
      const edgeZ = [-q, -1, q, 1][Math.floor(p)] * 0.483
      const a = 2 * Math.PI * (0.125 - i / n)
      const dx = Math.cos(a),
        dz = Math.sin(a)
      const wear = (rand() - 0.5) * 0.006
      for (let j = 0; j < rows.length; j++) {
        const [radius, h, ao, f = 0] = rows[j]
        const rad = radius + wear + (rand() - 0.5) * 0.002
        const x = dx * rad * (1 - f) + f * edgeX
        const z = (dz * rad + m.z) * (1 - f) + f * edgeZ
        const v = ao * (0.82 + rand() * 0.32)
        const idx = j * n + i
        verts.setXYZ(idx, x, h + (rand() - 0.5) * 0.005, z)
        color.setXYZ(idx, v, v, v)
        uv.setXY(idx, x + base, z + base)
      }
    }
    verts.needsUpdate = uv.needsUpdate = color.needsUpdate = true
    geom.computeVertexNormals()
    geom.computeBoundingSphere()
  }
  return { geom, shape }
}

function makeCup() {
  const g = new T.RingGeometry(0.0001, 1, 84, 5).rotateX(-Math.PI * 0.5)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const r = 0.98 + Math.random() * 0.036
    pos.setXYZ(i, pos.getX(i) * r, Math.random() * 0.018, pos.getZ(i) * r)
  }
  return g
}

export function makeLine(scene, materials) {
  const { iron, steel, sand, clock } = materials
  const rail = new T.Group()
  const { add, bake } = batch(rail)
  const paint = iron.clone()
  paint.color.copy(ochre).multiplyScalar(4)
  const railMat = iron.clone()
  railMat.color.set(0x8ba69d)
  for (const s of [-1, 1]) {
    add(railMat, bar(8, 0.17, 0.072), 0, -0.405, 0.59 * s)
    add(iron, bar(8, 0.03, 0.095), 0, -0.32, 0.59 * s)
    add(iron, bar(8, 0.028, 0.095), 0, -0.484, 0.59 * s)
    add(dark, bar(8, 0.15, 0.31), 0, -0.48, 0.32 * s)
    for (let x = -3.5; x < 3.51; x += 0.167) {
      add(iron, new T.CylinderGeometry(0.052, 0.052, 0.57, 16).rotateX(Math.PI / 2), x, -0.395, 0.286 * s)
      add(steel, bolt(0.023, 0.022).rotateX(Math.PI / 2), x, -0.399, 0.632 * s)
    }
    for (let x = -3; x <= 3; x += 0.75) {
      add(railMat, bar(0.12, 1, 0.1), x, -0.99, 0.57 * s)
      add(steel, bar(0.15, 0.03, 0.12), x, -0.506, 0.57 * s)
    }
  }
  add(iron, bar(8, 0.058, 0.065), 0, -0.42, 0.85)
  add(iron, bar(8, 0.09, 0.18), 0, -0.55, 0.98)
  for (let x = -3; x <= 3; x += 0.15)
    add(paint, new T.BoxGeometry(0.076, 0.007, 0.18).rotateY(-0.37), x, -0.504, 0.98)
  bake()
  scene.add(rail)

  const template = frame(materials)
  const disc = makeCup()
  const views = Array.from({ length: 11 }, () => {
    const root = template.clone()
    const block = sandBlock()
    const top = new T.Mesh(block.geom, sand)
    top.receiveShadow = true
    const mat = moltenMetal(clock, true)
    const pool = new T.Mesh(disc, mat)
    const halo = glow(0xff5905, 0.62, 0.75)
    root.add(top, pool, halo)
    scene.add(root)
    return { root, pool, halo, mat, block }
  })
  const embers = Array.from({ length: 3 }, () => {
    const l = new T.PointLight(0xff520c, 0, 0.55, 2)
    scene.add(l)
    return l
  })
  function update(game, limit) {
    let light = 0
    for (const m of game.molds) {
      const v = views[(m.id + views.length) % views.length]
      const { root, pool, halo, mat, block } = v
      root.visible = Math.abs(m.x) < limit + 0.65
      if (!root.visible) continue
      root.position.x = m.x
      if (v.mold !== m) {
        block.shape(m)
        v.mold = m
      }
      const f = Math.min(1, m.kg / CAPACITY)
      pool.visible = halo.visible = f > 0
      if (!f) continue
      const active = game.target === m ? game.flow : 0
      const spilled = m.status === 'spoiled'
      const y = -0.126 * (1 - f) ** 1.25 + 0.002
      const radius = spilled ? 0.177 : 0.068 + 0.054 * f
      pool.scale.set(radius, 0.14, spilled ? 0.136 : radius)
      pool.position.set(0, spilled ? 0.008 : y, m.z)
      mat.uniforms.heat.value = m.heat
      mat.uniforms.pressure.value = active
      halo.position.set(0, 0.026, m.z + 0.015)
      halo.material.opacity = (0.09 + 0.55 * f) * m.heat
      if (light < embers.length && f > 0.05 && Math.abs(m.x) < limit + 0.1) {
        const l = embers[light++]
        l.position.set(m.x, 0.054, m.z)
        l.intensity = (0.006 + 0.042 * f * f) * m.heat
      }
    }
    for (; light < embers.length; light++) embers[light].intensity = 0
  }
  return update
}
