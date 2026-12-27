import { Vector3, Quaternion, MathUtils } from 'three'

// Exact, critically damped spring for a fixed target over dt. Carry velocity
// across action boundaries, even when an impact interrupts an animation.
export class Follow {
  constructor() {
    this.velocity = new Vector3()
    this.delta = new Vector3()
    this.acc = new Vector3()
  }
  step(value, target, dt, reset, omega, speed) {
    if (reset) {
      this.velocity.setScalar(0)
      return value.copy(target)
    }
    if (dt <= 0) return value
    const k = Math.exp(-omega * dt)
    const delta = this.delta.subVectors(value, target)
    const acc = this.acc.copy(this.velocity).addScaledVector(delta, omega)
    this.velocity
      .addScaledVector(acc, -dt * omega)
      .multiplyScalar(k)
      .clampLength(0, speed)
    delta
      .multiplyScalar(k - 1)
      .addScaledVector(acc, dt * k)
      .clampLength(0, dt * speed)
    return value.add(delta)
  }
}

// Two stages filter the angular velocity at the start and end of a gesture.
// Spherical interpolation follows the short arc, including across ±pi.
export class Turn {
  constructor() {
    this.lead = new Quaternion()
    this.value = new Quaternion()
  }
  step(target, dt, reset, rate, maxRate) {
    if (reset) {
      this.lead.copy(target)
      return this.value.copy(target)
    }
    const k = 1 - Math.exp(-dt * rate)
    this.lead.slerp(target, k)
    return this.value.rotateTowards(this.lead, Math.min(this.value.angleTo(this.lead) * k, dt * maxRate))
  }
}

// Preserve discrete events and ownership on the original frame. Interpolate
// the recorded trajectory on every display tick in the slow-motion replay.
export function inBetween(a, b, t) {
  if (!b || b.t <= a.t || t <= a.t) return a
  if (t >= b.t) return b
  const u = (t - a.t) / (b.t - a.t)
  const mix = (x, y) => MathUtils.lerp(x, y, u)
  const p = a.p.map((v, i) => {
    const w = b.p[i]
    const pose = { ...v }
    for (const key of ['x', 'z', 'vx', 'vz']) pose[key] = mix(v[key], w[key])
    const angle = Math.atan2(v.fx, v.fz)
    const d = Math.atan2(w.fx, w.fz) - angle
    const yaw = angle + u * Math.atan2(Math.sin(d), Math.cos(d))
    pose.fx = Math.sin(yaw)
    pose.fz = Math.cos(yaw)
    if (v.action === w.action && w.age >= v.age) pose.age = mix(v.age, w.age)
    return pose
  })
  const props = a.props.map((v, i) => {
    const w = b.props[i]
    if (!v || !w) return v
    const result = [mix(v[0], w[0]), mix(v[1], w[1]), mix(v[2], w[2])]
    Quaternion.slerpFlat(result, 3, v, 3, w, 3, u)
    return result
  })
  const mouth =
    a.mouth && b.mouth && a.voice === b.voice
      ? Object.fromEntries(Object.keys(a.mouth).map((k) => [k, mix(a.mouth[k], b.mouth[k])]))
      : a.mouth
  return { ...a, t, p, props, mouth, clock: mix(a.clock, b.clock), slow: mix(a.slow, b.slow) }
}
