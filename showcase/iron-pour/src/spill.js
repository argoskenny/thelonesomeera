import * as T from 'three'

// A miss leaves iron on the moving surface. It cools from yellow, through
// cherry red, into dark beads. Reuse a fixed pool even on long shifts.
export function makeSpills(scene) {
  const capacity = 192
  const geometry = new T.IcosahedronGeometry(1, 1)
  const facets = []
  const normals = geometry.attributes.normal
  for (let i = 0; i < normals.count; i++) {
    const up = Math.max(0, normals.getY(i))
    const highlight = (0.6 * normals.getX(i) + 0.8 * up) ** 12
    facets.push(0.63 + 0.49 * up, 0.24 + 0.8 * up + highlight, 0.15 + 0.9 * up + highlight)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(facets, 3))
  const material = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  const beads = new T.InstancedMesh(geometry, material, capacity)
  beads.frustumCulled = false
  beads.count = 0
  scene.add(beads)
  const position = new T.Object3D()
  const hot = new T.Color('#ffefac'),
    warm = new T.Color('#ff5505'),
    cold = new T.Color('#261b16')
  const tint = new T.Color()
  const marks = Array.from({ length: capacity }, () => ({}))
  let cursor = 0,
    total = 0,
    stamp = -1

  function update(game) {
    const { target, x, z, elapsed, level, flow } = game
    if (flow > 0.1 && elapsed - stamp > 0.04 && (!target || target.status === 'spoiled')) {
      const angle = Math.random() * Math.PI * 2
      const overflow = target?.status === 'spoiled'
      const distance = overflow ? 0.135 + Math.random() * 0.08 : 0
      const px = overflow ? target.x + Math.cos(angle) * distance : x
      const pz = overflow ? target.z + Math.sin(angle) * distance : z
      const onSand = game.molds.some(
        (m) => Math.abs(px - m.x) < 0.33 && Math.hypot(px - m.x, pz - m.z) > 0.12,
      )
      if (onSand) {
        stamp = elapsed
        for (let i = 0; i < 4; i++) {
          const p = marks[cursor]
          cursor = (cursor + 1) % capacity
          total = Math.min(capacity, total + 1)
          p.time = elapsed
          p.size = i ? 0.002 + Math.random() * 0.008 : 0.015 + Math.random() * 0.016
          p.x = px + (i ? Math.random() - 0.5 : 0) * 0.135
          p.z = pz + (i ? Math.random() - 0.5 : 0) * 0.135
          p.angle = angle + i
        }
      }
    }
    let n = 0
    for (let i = 0; i < total; i++) {
      const p = marks[i]
      const age = elapsed - p.time
      if (age > 7) continue
      const s = p.size * Math.min(1, 0.54 + age * 6)
      position.position.set(p.x + level.speed * age, 0.004, p.z)
      position.rotation.y = p.angle
      position.scale.set(1.14 * s, 0.26 * s, 0.81 * s)
      position.updateMatrix()
      beads.setMatrixAt(n, position.matrix)
      if (age < 0.52) tint.lerpColors(hot, warm, age / 0.52)
      else tint.lerpColors(warm, cold, Math.min(1, (age - 0.52) / 2.2))
      beads.setColorAt(n++, tint)
    }
    beads.count = n
    if (n) beads.instanceMatrix.needsUpdate = beads.instanceColor.needsUpdate = true
  }
  return {
    update,
    reset() {
      cursor = total = beads.count = 0
      stamp = -1
    },
  }
}
