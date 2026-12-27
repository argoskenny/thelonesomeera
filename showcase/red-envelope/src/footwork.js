import { Euler, MathUtils, Vector3 } from 'three'

const { clamp, lerp, smoothstep } = MathUtils
const { sin, cos, atan2, abs, hypot, exp, PI } = Math
const angle = (a) => atan2(sin(a), cos(a))
const follow = (dt, rate) => 1 - exp(-dt * rate)
const ease = (u) => u * u * (3 - 2 * u)
const HIP_OFFSET = 10.45
const PLANTED_REACH = 28.4
const clearance = (z) => 6.6 - 4.1 * smoothstep(abs(z), 12, 20)

function shoe(side) {
  return {
    side,
    position: new Vector3(),
    rotation: new Euler(0, 0, 0, 'YXZ'),
    // Footprint and the endpoints of a step are in world metres. Only the
    // pose returned to the two-bone leg solver is in tailoring centimetres.
    print: new Vector3(),
    from: new Vector3(),
    to: new Vector3(),
    home: new Vector3(),
    yaw: 0,
    u: 1,
    lift: 0,
    forward: 0,
    direction: 0,
    bank: 0,
    height: 0,
  }
}

export class Footwork {
  constructor(size, primarySide) {
    this.scale = 0.01 * size
    this.feet = [shoe(primarySide), shoe(-primarySide)]
    this.root = new Vector3()
    this.velocity = new Vector3()
    this.delta = new Vector3()
    this.landing = new Vector3()
    this.yaw = this.turn = this.timeSinceStep = 0
    this.sway = this.bob = this.swing = 0
    this.hipYaw = this.hipTilt = this.ahead = this.lateral = 0
  }

  update({ matrixWorld, inverse, dt, reset, action, progress = 0, windup = 0, thrust = 0, evade = 0, stun = 0 }) {
    const e = matrixWorld.elements
    const scale = this.scale
    const yaw = atan2(e[8], e[10])
    const root = this.root
    const delta = this.delta.set(e[12], e[13], e[14]).sub(root)
    root.set(e[12], e[13], e[14])
    // Use actual travel, including attack lunges and impacts. Holding a move
    // against the tea table shouldn't make either character jog in place.
    reset ||= delta.length() > 0.58 || this.previous === undefined
    if (reset) {
      this.velocity.set(0, 0, 0)
      this.turn = this.sway = this.bob = this.swing = 0
      this.hipYaw = this.hipTilt = this.ahead = this.lateral = 0
      this.timeSinceStep = 1
      this.previous = 1
    } else if (dt > 0) {
      const filter = follow(dt, 32)
      this.velocity.lerp(delta.multiplyScalar(1 / dt), filter)
      this.turn = lerp(this.turn, clamp(angle(yaw - this.yaw) / dt, -9, 9), filter)
    }
    this.yaw = yaw
    const vx = this.velocity.x
    const vz = this.velocity.z
    const speed = hypot(vx, vz)
    const lateral = (vx * cos(yaw) - vz * sin(yaw)) / Math.max(0.33, speed)
    const ahead = (vx * sin(yaw) + vz * cos(yaw)) / Math.max(0.33, speed)
    const moving = smoothstep(speed, 0.06, 0.98)
    const strafe = abs(lateral) * moving
    const run = smoothstep(speed, 1.48, 2.58)
    const pivot = smoothstep(abs(this.turn), 0.46, 5.2)
    const dodge = action === 'dodge' ? 1 - smoothstep(progress, 0.28, 0.7) : 0
    const rush = Math.max(dodge, smoothstep(speed, 2.9, 4.7))
    const activity = Math.max(moving, pivot)
    this.ahead = lerp(this.ahead, moving * ahead, follow(dt, 18))
    this.lateral = lerp(this.lateral, moving * lateral, follow(dt, 18))

    // A foot can support ~48 cm of forward travel or ~28 cm of lateral
    // travel. The rest of its cycle is toe-off, recovery and heel strike.
    // Only overlapping swings can lift both feet during a run or dodge.
    const stride = lerp(48, 27.5, strafe)
    const interval = clamp((stride * scale) / (speed + 0.11), 0.19 - 0.045 * strafe, 0.426)
    const pace = lerp(0.218, interval, moving)
    const cadence = lerp(lerp(pace, 0.193, pivot), 0.108, rush)
    const flight = cadence * (0.86 + 0.386 * run - 0.038 * strafe + 0.057 * rush)
    const width = 15.4 - moving * 5.45 + strafe * 7.85 + evade * 0.9 + windup * 3.1
    const split = 10.7 - moving * 9.1 + strafe * 6.2 + windup * 4 + thrust * 3.6 + stun * 2.2
    const feet = this.feet
    this.timeSinceStep += dt

    // Decide which foot is unloaded. Normally the support foot stays fixed
    // until its partner lands. Turns and abrupt reversals can break contact
    // early, before reaching the limit of the hip or crossing the other leg.
    let next = -1
    let best = 0
    for (let i = 0; i < 2; i++) {
      const foot = feet[i]
      foot.home.set(foot.side * width, 0, (i === 0 ? split : -split) + thrust * 3).applyMatrix4(matrixWorld)
      foot.heading = yaw + foot.side * (0.135 - moving * 0.08) + lateral * moving * 0.118
      if (reset) {
        foot.print.copy(foot.home)
        foot.yaw = foot.heading
        foot.u = 1
        foot.forward = 0
      }
      if (foot.u < 1) continue
      const dx = foot.home.x - foot.print.x
      const dz = foot.home.z - foot.print.z
      const error = hypot(dx, dz) / scale
      const twist = abs(angle(foot.heading - foot.yaw))
      const planted = foot.position.copy(foot.print).applyMatrix4(inverse)
      const span = hypot(planted.x - foot.side * HIP_OFFSET, planted.z)
      const gap = planted.x * foot.side - clearance(planted.z)
      const edge = Math.max(smoothstep(span, 19, 26), 1 - smoothstep(gap, 0, 6), smoothstep(twist, 0.52, 1))
      const release = span > PLANTED_REACH - 0.8 || gap < 0.3
      // During a stop, settle the first heel before correcting the stance.
      if (activity < 0.48 && feet[1 - i].u < 0.94 && span <= PLANTED_REACH && gap >= 0) continue
      // With a sideways shuffle the trailing foot closes the gap a
      // little sooner, before the stance splits too far apart.
      const trailing = Math.max(0, -foot.side * lateral) * moving
      const since = this.timeSinceStep / (cadence * (1 - 0.12 * trailing))
      const ready = release || (since >= 1 - edge * 0.195 && (i !== this.previous || feet[1 - i].u === 1))
      if (!ready || (error < 4.6 - 2.3 * activity && twist < 0.27)) continue
      const trail = (dx * vx + dz * vz) / (scale * Math.max(speed, 0.1))
      const score =
        error + trail * 0.72 + twist * 18 + (i === this.previous ? 0 : activity * 6) + edge * 13 + (release ? 100 : 0)
      if (score > best) {
        best = score
        next = i
      }
    }
    if (next >= 0) {
      const foot = feet[next]
      foot.from.copy(foot.print)
      foot.startYaw = foot.yaw
      foot.u = 0
      const pushOff = smoothstep(hypot(delta.x, delta.z) - speed, 0.42, 1.13)
      foot.duration = Math.min(lerp(0.218, flight, activity), 0.412 - 0.21 * pushOff)
      foot.direction = ahead
      foot.bank = lateral
      foot.height = 2.15 + moving * 2.25 + run * 3.65 - strafe * 0.72
      this.timeSinceStep = 0
      this.previous = next
    }

    let swing = 0
    let weight = 0
    let recovery = 0
    for (const foot of feet) {
      const inFlight = foot.u < 1
      if (inFlight) {
        // Aim half a support phase ahead. Follow the turn into a step,
        // decelerate with the dash and lock just before the heel lands.
        const duration = Math.min(foot.duration, flight)
        const remain = Math.max(0, duration * (1 - foot.u) - dt)
        const halfStep = Math.min(
          Math.max(0, cadence - 0.5 * flight),
          ((23.4 - 14.3 * strafe) * scale) / Math.max(speed, 0.1),
        )
        const lead = Math.min(0.43, (remain + halfStep) * (1 - 0.18 * rush))
        const chase = 0.41 * rush * (1 - foot.u)
        const turn = clamp(this.turn * lead, -0.57, 0.57)
        const x = foot.home.x - root.x
        const z = foot.home.z - root.z
        this.landing.set(
          root.x + x * cos(turn) + z * sin(turn) + lerp(vx, delta.x, chase) * lead,
          root.y,
          root.z + z * cos(turn) - x * sin(turn) + lerp(vz, delta.z, chase) * lead,
        )
        const k = foot.u === 0 ? 1 : follow(dt, 24) * (1 - smoothstep(foot.u, 0.48, 0.85))
        foot.to.lerp(this.landing, k)
        foot.endYaw = foot.u === 0 ? foot.heading + turn : foot.endYaw + angle(foot.heading + turn - foot.endYaw) * k
        foot.u = Math.min(1, foot.u + dt / duration)
        const travel = ease(foot.u)
        foot.print.lerpVectors(foot.from, foot.to, travel)
        foot.yaw = foot.startYaw + angle(foot.endYaw - foot.startYaw) * travel
      }
      const u = foot.u
      const step = u < 1 ? sin(PI * u) ** 2 : 0
      const position = foot.position.copy(foot.print).applyMatrix4(inverse)
      const localYaw = clamp(angle(foot.yaw - yaw), -0.72, 0.72)
      // Roll off the ball of the foot, then present the heel for contact.
      // The outside of a sliding sandal tilts away during a sidestep.
      const pitch = step * foot.direction * (0.099 + 0.242 * sin(2 * PI * u))
      const bank = step * foot.bank * 0.073
      const pivotZ = pitch >= 0 ? 19.4 : -8
      const roll = 9 * sin(pitch) + pivotZ * (1 - cos(pitch))
      position.x += roll * sin(localYaw) - 9 * sin(bank) * cos(localYaw)
      position.z += roll * cos(localYaw) + 9 * sin(bank) * sin(localYaw)
      const height = step * foot.height
      position.y = 9 * cos(pitch) + pivotZ * sin(pitch) + height + abs(sin(bank)) * 6.3
      foot.rotation.set(pitch, localYaw, bank, 'YXZ')
      const side = foot.side
      const dx = Math.max(clearance(position.z), position.x * side) - HIP_OFFSET
      const radius = hypot(dx, position.z)
      const reach =
        PLANTED_REACH +
        Math.min(8, height + 4 * (windup + thrust + evade + stun)) -
        (inFlight ? 7.15 * strafe * smoothstep(u, 0.41, 0.85) : 0)
      const ratio = radius > reach ? reach / radius : 1
      position.x = side * (HIP_OFFSET + dx * ratio)
      position.z *= ratio
      // If a turn or impact shortened this step, lock the reached
      // heel for the next stance.
      if (inFlight && u === 1) {
        foot.print.set(position.x, 0, position.z).applyMatrix4(matrixWorld)
      }
      foot.lift = step
      const front = clamp((position.z - (foot === feet[0] ? split : -split)) / 21, -1, 1)
      foot.forward = lerp(foot.forward, front * moving, follow(dt, 26))
      swing -= side * foot.forward * 0.5
      weight -= side * step
      recovery += step
    }
    // The free hip drops, the planted leg bears the weight. Walking
    // peaks at mid-stance, running peaks in the short flight phase.
    const transfer = weight * (1 - 0.25 * rush)
    this.sway = lerp(this.sway, transfer * (3.5 - 1.38 * run), follow(dt, 23))
    this.bob = lerp(this.bob, lerp((recovery - 0.48 * moving) * 2.5, (0.58 - recovery) * 3.25, run), follow(dt, 37))
    this.hipTilt = lerp(this.hipTilt, 0.041 * transfer, follow(dt, 19))
    this.hipYaw = lerp(this.hipYaw, 0.107 * swing, follow(dt, 22))
    this.swing = swing
    return this
  }
}
