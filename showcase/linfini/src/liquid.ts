import { BufferAttribute, BufferGeometry, Quaternion, Vector3, Vector4 } from 'three'

// The straight side walls end at -1.858. Even under a hard reversal, leave
// room for the curved lip and keep the surface above the heel fillet.
export const minRise = -1.46

// Each standing wave is excited by a change of velocity. Integrate in short
// steps so a quick flick behaves the same on a phone and a high-refresh display.
class Wave {
  height = 0
  private velocity = 0
  private drive = 0

  constructor(private frequency: number, private damping: number, private limit: number) {}

  step(dt: number, drive: number, equilibrium = 0) {
    if (!dt) {
      this.drive = this.velocity = this.height = 0
      return 0
    }
    const steps = Math.ceil(dt * 180)
    const h = dt / steps
    const response = 1 - Math.exp(-28 * h)
    for (let i = 0; i < steps; i++) {
      const impulse = (drive - this.drive) * response
      this.drive += impulse
      this.velocity += impulse + h * (this.frequency ** 2 * (equilibrium - this.height) - this.damping * this.velocity)
      this.height += this.velocity * h
    }
    return this.limit * Math.tanh(this.height / this.limit)
  }
}

// Basis for the wide and narrow axes, twisting flow and centrifugal bowl.
// Bake these once on the actual liquid mesh, including the curved meniscus.
// Projected triangle areas give each vertex its share of the fill volume.
function prepareSurface(geometry: BufferGeometry) {
  const points = geometry.getAttribute('position')
  const indices = geometry.getIndex()!.array
  const basis = new BufferAttribute(new Float32Array(points.count * 4), 4)
  const roof = new BufferAttribute(new Float32Array(points.count * 4), 4)
  const area = new Float32Array(points.count)
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), z = points.getZ(i)
    const sx = Math.sin(x * Math.PI / 1.978), sz = Math.sin(z * Math.PI / 1.014)
    basis.setXYZW(i, sx, sz, sx * sz, x * x + z * z - 0.4)
    // Rounded inner shoulder from cutCrystal, inset by the glass/liquid gap.
    const dx = Math.abs(x) - 0.757, dz = Math.abs(z) - 0.275
    const r = Math.hypot(Math.max(0, dx), Math.max(0, dz))
    const edge = Math.max(0, Math.min(1, (r - 0.08) / 0.152))
    const up = Math.sqrt(1 - edge * edge)
    const scale = edge / (r || 1)
    roof.setXYZW(i, Math.sign(x) * Math.max(0, dx) * scale, up, Math.sign(z) * Math.max(0, dz) * scale, -0.317 + 0.157 * up)
  }
  geometry.setAttribute('basis', basis)
  geometry.setAttribute('roof', roof)
  for (let j = 0; j < indices.length; j += 3) {
    const a = indices[j], b = indices[j + 1], c = indices[j + 2]
    if (points.getY(a) < -0.4) continue
    const dx = points.getX(b) - points.getX(a), dz = points.getZ(b) - points.getZ(a)
    const weight = Math.abs(dx * (points.getZ(c) - points.getZ(a)) - dz * (points.getX(c) - points.getX(a))) / 6
    area[a] += weight
    area[b] += weight
    area[c] += weight
  }
  const columns: {
    x: number
    z: number
    area: number
    modes: Vector4
    ripple: number
    clearance: number
    rise: number
  }[] = []
  for (let i = 0; i < points.count; i++) {
    if (!area[i]) continue
    const modes = new Vector4().fromBufferAttribute(basis, i)
    columns.push({
      x: points.getX(i), z: points.getZ(i), area: area[i],
      modes, ripple: (3 - 4 * modes.x ** 2) * modes.x * modes.y,
      clearance: roof.getW(i) - points.getY(i), rise: 0,
    })
  }
  // When a crest reaches the shoulder, redistribute the displaced volume
  // over just the part of the surface still in contact with air.
  return (slope: Vector4, modes: Vector4) => {
    for (const c of columns) c.rise = slope.x * c.x + slope.y * c.z + modes.dot(c.modes) + c.ripple * slope.w
    let offset = 0
    for (let i = 0; i < 6; i++) {
      let volume = 0, open = 0
      for (const c of columns) {
        const rise = c.rise + offset
        volume += c.area * Math.max(minRise, Math.min(rise, c.clearance))
        if (rise < c.clearance && rise > minRise) open += c.area
      }
      if (Math.abs(volume) < 1e-6 || !open) break
      offset -= volume / open
    }
    slope.z = offset
  }
}

export function createLiquid(geometry: BufferGeometry) {
  const balance = prepareSurface(geometry)
  // slope.xy is the gravity plane, z the fill correction, w the third harmonic.
  const slope = new Vector4(0, 0, 0, 0), modes = new Vector4(0, 0, 0, 0)
  const across = new Wave(13.5, 5.8, 0.21), along = new Wave(18, 7, 0.14)
  const twist = new Wave(19.5, 6.4, 0.175), bowl = new Wave(17, 7.2, 0.13)
  const ripple = new Wave(26, 8.5, 0.036)
  const inverse = new Quaternion(), delta = new Quaternion(), previous = new Quaternion()
  const up = new Vector3(), velocity = new Vector3(), last = new Vector3()
  let previousTime = -1

  function update(time: number, orientation: Quaternion, center: Vector3, still: boolean) {
    const elapsed = time - previousTime
    const dt = still || elapsed <= 0 || elapsed > 0.12 ? 0 : elapsed
    inverse.copy(orientation).invert()
    up.set(0, 1, 0).applyQuaternion(inverse)

    // Measure in the vessel's axes. A relative quaternion gives the short
    // rotation even when a collection turn wraps from 2π back to zero.
    delta.copy(previous).invert().multiply(orientation)
    const rate = dt ? (delta.w < 0 ? -2 : 2) / dt : 0
    velocity.subVectors(center, last).applyQuaternion(inverse).multiplyScalar(dt ? 1 / dt : 0)
    const vx = velocity.x - 0.3 * delta.z * rate
    const vz = velocity.z + 0.3 * delta.x * rate
    const spin = Math.tanh(delta.y * rate / 7)
    slope.set(-up.x / up.y, -up.z / up.y, 0, ripple.step(dt, -0.85 * spin))
    modes.set(
      across.step(dt, -3.8 * Math.tanh(vx / 3.5)),
      along.step(dt, -3.4 * Math.tanh(vz / 3)),
      twist.step(dt, 4.5 * spin),
      bowl.step(dt, 0, 0.15 * spin * spin),
    )
    balance(slope, modes)
    previousTime = time
    previous.copy(orientation)
    last.copy(center)
  }
  return { slope, modes, update }
}
