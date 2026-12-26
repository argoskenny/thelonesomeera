import * as T from 'three'
import { Spray, V, silk, type Skin } from './plant-surface'

const { sin, cos, PI } = Math
const { smoothstep } = T.MathUtils

// Loose material in the extreme foreground. The clusters leave in two
// exposures, but these fragments carry momentum across both cuts.
function specimen(skin: Skin, id: number, fine: boolean) {
  const s = new Spray(skin, fine, 359 + id)
  if (id === 0) s.bead(V(), 0.078, skin.cuts.berry, 0xffd5a7)
  else if (id === 2) s.bead(V(), 0.047, skin.cuts.dew, 0xe6faff)
  else {
    const rose = id === 1
    s.grid(rose ? skin.cuts.petal : skin.cuts.porcelain, silk, 16, 14, (u, v, uv, col) => {
      const x = u * 2 - 1
      const edge = Math.pow(Math.max(0, sin(v * PI)), rose ? 0.58 : 0.77)
      const width = (rose ? 0.174 : 0.067) * edge * (0.54 + v)
      const curl = 0.09 * sin(v * PI) + 0.081 * x * x * edge - 0.04 * v * v + 0.026 * x * v
      const rim = 0.012 * sin(8 * x) * v * v
      uv.x = 0.5 + x * 0.46 * edge
      if (rose) col.setRGB(0.76, 0.085 + 0.82 * v ** 5, 0.36 + v ** 4).multiplyScalar(0.44 + 0.82 * v)
      else col.setRGB(0.88, 0.46 + 0.33 * v, 0.11 + 0.5 * v).multiplyScalar(0.46 + 0.48 * v)
      return V(width * x, (v - 0.5) * 0.36 + rim, curl)
    })
  }
  const original = s.group('fragment').children[0] as T.Mesh
  const count = [6, 6, 21, 5][id]
  const batch = new T.InstancedMesh(original.geometry, original.material, count)
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  batch.frustumCulled = false
  return { batch, count }
}

export function passage(skin: Skin, fine: boolean) {
  const layers = [0, 1, 2, 3].map((id) => specimen(skin, id, fine))
  const root = new T.Group()
  for (const layer of layers) root.add(layer.batch)
  const piece = new T.Object3D()
  function scatter(id: number, arriving: boolean, tick: number, cameraZ: number, portrait: boolean) {
    const { batch, count } = layers[id]
    let n = 0
    for (let i = 0; i < count; i++) {
      const phase = i * 2.39996 + id
      const offset = sin(phase)
      const seed = cos(3.7 * phase + 0.6 + i * 0.18 * i)
      const start = (arriving ? 0.34 : 0.095) + 0.082 * (1 + offset)
      const t = (tick - start) / (0.437 + 0.053 * seed)
      if (t <= 0 || t >= 1) continue
      const wave = sin(t * PI)
      const envelope = smoothstep(t, 0, 0.21) * (1 - smoothstep(t, 0.72, 1))
      const distance = arriving ? 1 - t : t
      let x, y
      if (id === 0) {
        // A small ballistic fan of falling peppercorns.
        x = -1.65 + distance * (1.13 + 1.57 * seed) + 0.31 * offset
        y = -1.03 + (0.87 + 0.52 * offset) * wave - 1.47 * distance ** 2
      } else if (id === 1) {
        // Flutter down with the head of the rose, then drift across the lens.
        x = -1.48 + (0.52 + seed) * wave + 0.67 * offset + 0.34 * sin(phase + 7 * t)
        y = 0.94 + (arriving ? 2.88 : -3.65) * distance + 0.47 * seed
      } else if (id === 2) {
        // A thin breaking wave, moving in the same direction as the fruit.
        x = 1.27 + distance * (arriving ? 1.06 : -3.57) + 0.74 * seed
        y = -1.23 + wave * (0.94 + 1.19 * offset) - 0.59 * distance
      } else {
        x = -1.56 + wave * (0.52 * offset - 0.37) + distance * (1.3 + seed) + 0.21 * seed
        y = 0.31 + (arriving ? -3.3 : 2.81) * distance + 0.36 * offset
      }
      // Keep this layer in front of both optical probes. Scale the
      // offsets by depth to keep the arcs consistent across fields of view.
      const z = 7.25 + distance * 1.96 + 0.28 * seed
      const ratio = 1 - z / cameraZ
      piece.position.set(x * ratio * (portrait ? 0.82 : 1), y * ratio, z)
      piece.rotation.set(phase + t * 4, 1.1 * sin(phase + 5 * t), phase + (i % 2 ? -1 : 1) * 3 * t)
      piece.scale.setScalar(ratio * (0.82 + 0.35 * seed + 0.55 * distance) * envelope * (portrait ? 0.78 : 1))
      piece.updateMatrix()
      batch.setMatrixAt(n++, piece.matrix)
    }
    batch.count = n
    batch.visible = n > 0
    if (n) batch.instanceMatrix.needsUpdate = true
  }
  function update(from: number, to: number, tick: number, cameraZ: number, portrait: boolean) {
    root.visible = tick > 0 && tick < 1 && from !== to
    if (!root.visible) return
    for (const { batch } of layers) batch.visible = false
    scatter(from, false, tick, cameraZ, portrait)
    scatter(to, true, tick, cameraZ, portrait)
  }
  return { root, update }
}
