import * as T from 'three'

// Project a branching fracture onto the impacted face. The collider has a
// narrow solver margin, so snap back to the visible surface before drawing.
export function fractureMarks(scene) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const c = canvas.getContext('2d')
  const g = c.createRadialGradient(128, 128, 3, 128, 128, 48)
  g.addColorStop(0, '#130e09f0')
  g.addColorStop(0.46, '#35261ab9')
  g.addColorStop(1, '#48352300')
  c.fillStyle = g
  c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 14; i++) {
    let x = 128, y = 128
    const a = i * Math.PI / 7
    const n = 3 + Math.random() * 9
    for (let j = 0; j < n; j++) {
      const xx = x + 9 * Math.cos(a) + Math.random() * 13 - 6.5
      const yy = y + 9 * Math.sin(a) + Math.random() * 13 - 6.5
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(xx, yy)
      c.lineWidth = 1.5 + 4 * (1 - j / n)
      c.strokeStyle = '#211910e3'
      c.stroke()
      c.fillStyle = '#837871da'
      c.fillRect(x, y, Math.random() * 7, 4)
      x = xx
      y = yy
    }
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  const marks = new T.InstancedMesh(new T.PlaneGeometry(), new T.MeshBasicMaterial({
    map: tex, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, transparent: true
  }), 70)
  marks.frustumCulled = false
  marks.count = 0
  scene.add(marks)
  const entries = []
  const axis = ['x', 'y', 'z']
  function add(p, point) {
    const q = point.clone().sub(p.pos)
    const sides = [...axis].sort((a, b) => Math.abs(q[b] / p.half[b]) - Math.abs(q[a] / p.half[a]))
    const face = sides[0]
    const normal = new T.Vector3()
    normal[face] = Math.sign(q[face]) || 1
    q[face] = normal[face] * (p.half[face] + 0.008)
    const size = Math.min(1.14, Math.max(0.32, 1 - p.hp / p.max), 2 * p.half[sides[1]], 2 * p.half[sides[2]])
    for (const a of sides.slice(1)) q[a] = T.MathUtils.clamp(q[a], -p.half[a] + size / 2, p.half[a] - size / 2)
    const transform = new T.Matrix4().compose(q.add(p.pos),
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), normal), new T.Vector3(size, size, 1))
    if (entries.length === 70) entries.shift()
    entries.push({ p, transform })
  }
  function update() {
    let n = 0
    for (let i = entries.length - 1; i >= 0; --i) {
      const e = entries[i]
      if (e.p.loose) entries.splice(i, 1)
      else marks.setMatrixAt(n++, e.transform)
    }
    marks.count = n
    if (n) marks.instanceMatrix.needsUpdate = true
  }
  return { add, update, reset: () => { entries.length = marks.count = 0 } }
}
