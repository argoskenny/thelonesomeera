import * as T from 'three'
import { Wood } from './wood.ts'
import { clamp, smooth, floorAt, waterY, type Obstacle } from './terrain.ts'
const V = T.Vector3,
  pi = Math.PI
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
export const damp = (x: number, y: number, r: number, dt: number) =>
  x + (y - x) * (1 - Math.exp(-r * dt))
export const bodyHeight = 0.135
export class Controls {
  turned = false
  down = new Set<string>()
  once = new Set<string>()
  yaw = 0
  pitch = -0.105
  has = (key: string) => this.down.has(key)
  press(key: string) {
    if (!this.has(key)) this.once.add(key)
    this.down.add(key)
  }
  take(key: string) {
    return this.once.delete(key)
  }
  lift(key: string) {
    this.down.delete(key)
  }
  clear() {
    this.turned = false
    this.down.clear()
    this.once.clear()
  }
  turn(dx: number, dy: number) {
    if (Math.abs(dx) > 550 || Math.abs(dy) > 450) return
    if (Math.abs(dx) + Math.abs(dy) > 0) this.turned = true
    this.yaw = wrap(this.yaw + dx * 0.00262)
    this.pitch = clamp(this.pitch - dy * 0.00242, -1.492, 1.36)
  }
}
// First time along a finite segment entering a vertical cylinder. Used by camera
// and flight paths, including vertical rays and rays through the end caps.
export function cylinder(a: T.Vector3, d: T.Vector3, len: number, o: Obstacle, pad = 0) {
  let near = 0,
    far = len
  if (Math.abs(d.y) < 1e-7) {
    if (a.y < o.bottom - pad || a.y > o.top + pad) return Infinity
  } else {
    const y0 = (o.bottom - pad - a.y) / d.y,
      y1 = (o.top + pad - a.y) / d.y
    near = Math.max(0, Math.min(y0, y1))
    far = Math.min(len, Math.max(y0, y1))
    if (far < near) return Infinity
  }
  const x = a.x - o.x,
    z = a.z - o.z,
    aa = d.x * d.x + d.z * d.z,
    c = x * x + z * z - (o.r + pad) ** 2
  if (aa < 1e-10) return c <= 0 ? near : Infinity
  const b = x * d.x + z * d.z,
    disc = b * b - aa * c
  if (disc < 0) return Infinity
  const sq = Math.sqrt(disc)
  near = Math.max(near, (-b - sq) / aa)
  far = Math.min(far, (-b + sq) / aa)
  return near <= far ? near : Infinity
}
export class Flight {
  pos = new V()
  vel = new V()
  heading = 0
  pitch = 0
  bank = 0
  roll = 0
  rollDir = 1
  rollCD = 0
  airborne = false
  sprint = false
  tired = false
  stamina = 100
  launch = 0
  ceiling = 74
  speed = 0
  alt = 0
  flap = 0
  dive = 0
  edge = false
  landing = 0
  splash = 0
  wood = new Wood()
  contact = false
  private before = new V()
  private frameStart = new V()
  private displacement = new V()
  private steer = 0
  private slip = 0
  obs: Obstacle[]
  constructor(obs: Obstacle[]) {
    this.obs = obs
    this.reset()
  }
  reset() {
    this.pos.set(0, floorAt(0, 5) + bodyHeight, 5)
    this.vel.set(0, 0, 0)
    this.heading =
      this.pitch =
      this.bank =
      this.roll =
      this.rollCD =
      this.speed =
      this.alt =
      this.flap =
      this.dive =
      this.launch =
      this.landing =
      this.splash =
        0
    this.airborne = this.sprint = this.edge = this.tired = false
    this.stamina = 100
    this.contact = false
    this.resetTurn()
  }
  resetTurn() {
    this.steer = this.slip = 0
  }
  update(dt: number, c: Controls) {
    const h = c.has,
      lift = h('Space') || c.take('Space'),
      down = h('ControlLeft') || h('ControlRight') || h('KeyC')
    if (h('Space')) c.take('Space')
    let f = +h('KeyW') - +h('KeyS'),
      r = +h('KeyD') - +h('KeyA')
    const brake = h('KeyS')
    const rudder = r
    const mag = Math.max(1, Math.hypot(f, r))
    f /= mag
    r /= mag
    const sx = Math.sin(c.yaw),
      cz = Math.cos(c.yaw),
      v = this.vel,
      p = this.pos
    this.rollCD -= dt
    this.launch -= dt
    this.landing -= dt
    this.splash -= dt
    if (this.stamina < 0.5) this.tired = true
    if (this.stamina > 21) this.tired = false
    if (lift && !this.airborne) {
      this.airborne = true
      this.launch = 0.36
      v.y = 3.65
      v.x += 1.2 * sx
      v.z -= 1.2 * cz
    }
    const slipBefore = this.slip
    if (c.take('KeyQ') && this.airborne && this.rollCD <= 0 && this.stamina >= 14) {
      this.rollDir = r ? Math.sign(r) : 1
      this.roll = 0.52
      this.rollCD = 1.12
      this.stamina -= 14
      this.slip = 6 * this.rollDir
    }
    this.roll = Math.max(0, this.roll - dt)
    this.contact = false
    this.sprint =
      (h('ShiftLeft') || h('ShiftRight')) && !this.tired && (this.airborne ? !brake : !!(f || r))
    this.stamina = clamp(
      this.stamina +
        dt * (this.sprint ? -16 : this.airborne ? (lift ? 2.2 : 11.5) : f || r ? 14 : 25),
      0,
      100,
    )
    if (!this.airborne) {
      this.resetTurn()
      const pace = this.sprint ? 2.5 : 1.08
      v.x = damp(v.x, (f * sx + r * cz) * pace, 16, dt)
      v.z = damp(v.z, (-f * cz + r * sx) * pace, 16, dt)
      v.y = 0
      this.dive = 0
      this.flap = 0
    } else {
      // Throttle and braking change the magnitude of airspeed. A bank
      // changes its direction, never the sign of forward thrust.
      f = h('KeyW') && !brake ? 1 : 0
      this.steer = damp(this.steer, rudder, rudder ? 10 : 15, dt)
      const carry = Math.hypot(v.x, v.z)
      // Hand-off from a guided flight or rebound keeps the actual course.
      if (
        carry > 1 &&
        !this.slip &&
        v.x * Math.sin(this.heading) - v.z * Math.cos(this.heading) < 0
      )
        this.heading = Math.atan2(v.x, -v.z)
      const fast = smooth(3, 16, carry)
      c.yaw = wrap(c.yaw + this.steer * (2.57 - 0.84 * fast) * dt)
      const turn = wrap(c.yaw - this.heading)
      const rate = (5.85 - 2.65 * fast) * dt
      const arc = clamp(turn * (1 - Math.exp(-9.4 * dt)), -rate, rate)
      this.heading = wrap(this.heading + arc)
      this.bank = damp(this.bank, clamp((-arc / dt) * (0.26 + 0.061 * fast), -0.94, 0.94), 7.6, dt)
      const dive = down && !lift ? 1 : clamp(-c.pitch * 1.17 - 0.12) * f
      this.dive = damp(this.dive, dive, 6, dt)
      const cruise = (this.sprint ? 15.8 : 8.75) + this.dive * 4.7
      const thrust = brake
        ? 0
        : f || this.sprint
          ? 1
          : rudder
            ? 0.61
            : down
              ? 0.24
              : lift
                ? 0.22
                : 0.21
      const drive =
        thrust *
        cruise *
        (1 - 0.44 * Math.sin(c.pitch) ** 2) *
        (1 - 0.72 * smooth(0.55, 2.5, Math.abs(turn)))
      const k = brake ? 5.9 : thrust < 0.35 ? 2.55 : 4.45
      const forward = damp(
        Math.sqrt(Math.max(0, carry * carry - slipBefore * slipBefore)),
        drive,
        k,
        dt,
      )
      this.slip = damp(this.slip, 0, this.roll > 0.22 ? 1.9 : 8, dt)
      const along = Math.sin(this.heading),
        across = Math.cos(this.heading)
      v.x = along * forward + across * this.slip
      v.z = -across * forward + along * this.slip
      const horizontal = Math.hypot(v.x, v.z)
      const automatic =
        clamp((2.9 - horizontal) * 0.3) + clamp((1.9 - this.alt) * 0.56) * (down ? 0 : 1)
      const wingLift = clamp(horizontal / 8.3) * 8.25 + automatic * 3.65
      const input = lift
        ? this.sprint
          ? 9
          : 6.4
        : down
          ? -(this.sprint ? 13 : 7.1)
          : Math.sin(c.pitch) * cruise * Math.max(f, 0)
      const sink = lift || down ? 0 : clamp((wingLift - 9.8) * 0.21, -1.36, 0.12)
      // Flaring trades part of the remaining glide for lift, then settles
      // into a shallow descent. An explicit climb or dive always overrides it.
      const targetVY =
        brake && !lift && !down ? -0.48 + 1.86 * smooth(1.5, 9, horizontal) : input + sink
      v.y = damp(v.y, targetVY, lift || down ? 5.4 : 3.8, dt)
      this.flap = damp(
        this.flap,
        lift || this.launch > 0 || (brake && !down)
          ? 1
          : down || dive > 0.42
            ? 0.04
            : clamp(0.86 - horizontal * 0.094 + input * 0.11 + (this.sprint ? 0.58 : 0), 0.06, 1),
        6,
        dt,
      )
    }
    this.speed = Math.hypot(v.x, v.z)
    if (!this.airborne) {
      const facing = this.speed > 0.12 ? Math.atan2(v.x, -v.z) : c.yaw
      this.heading = wrap(this.heading + wrap(facing - this.heading) * (1 - Math.exp(-13 * dt)))
      this.bank = damp(this.bank, 0, 6, dt)
    }
    this.pitch = damp(
      this.pitch,
      this.airborne
        ? clamp(
            Math.atan2(v.y, Math.max(3.5, this.speed)) * 0.86 +
              (brake && !down && !lift ? 0.29 : 0),
            -1.24,
            0.83,
          )
        : 0,
      7,
      dt,
    )
    this.frameStart.copy(p)
    let touchedProp = false
    const n = Math.max(1, Math.ceil((v.length() * dt) / 0.083))
    for (let j = 0; j < n; j++) {
      this.before.copy(p)
      p.addScaledVector(v, dt / n)
      const rad = Math.hypot(p.x, p.z)
      this.edge = rad > 49.5
      if (rad > 55) {
        const x = p.x / rad,
          z = p.z / rad,
          l = Math.max(0, v.x * x + v.z * z)
        p.x = x * 55
        p.z = z * 55
        v.x -= x * l
        v.z -= z * l
      }
      let floor = floorAt(p.x, p.z)
      if (p.y < 20)
        for (const o of this.obs) {
          if (o.profiled || p.y < o.bottom - 0.105 || p.y > o.top + 0.18) continue
          const dx = p.x - o.x,
            dz = p.z - o.z,
            r = o.r + (o.kind === 'tree' ? 0.506 : 0.098),
            d2 = dx * dx + dz * dz
          if (d2 > r * r) continue
          if (this.before.y <= o.bottom - 0.103 && v.y > 0) {
            p.y = o.bottom - 0.104
            v.y = 0
            continue
          }
          if (o.top <= p.y - 0.015) {
            floor = Math.max(floor, o.top)
            continue
          }
          touchedProp = true
          const d = Math.max(0.0001, Math.sqrt(d2)),
            x = dx / d,
            z = dz / d
          p.x += x * (r - d)
          p.z += z * (r - d)
          const dot = Math.min(0, v.x * x + v.z * z)
          v.x -= dot * x
          v.z -= dot * z
        }
      const wet = floor === waterY
      if (wet && !this.airborne) {
        this.airborne = true
        v.y = 1.4
      }
      const bottom = floor + bodyHeight + (wet ? 0.11 : 0)
      if (!this.airborne && p.y > bottom + 0.165) this.airborne = true
      if (p.y <= bottom || !this.airborne) {
        if (
          this.airborne &&
          !wet &&
          (down || this.speed < 3 || h('KeyS')) &&
          this.launch < 0 &&
          v.y <= 0
        ) {
          this.airborne = false
          this.landing = 0.25
          v.multiplyScalar(0.27)
        }
        if (wet && v.y < -1.5 && this.splash < 0) this.splash = 0.28
        p.y = bottom
        v.y = Math.max(0, v.y)
      }
      if (p.y > this.ceiling) {
        p.y = this.ceiling
        v.y = Math.min(0, v.y)
      }
      if (this.wood.slide(this.before, p, v)) {
        this.contact = true
        floor = Math.max(floor, floorAt(p.x, p.z))
        if (p.y < floor + bodyHeight - 0.0001) {
          p.copy(this.before)
          v.set(0, 0, 0)
          floor = floorAt(p.x, p.z)
        }
      }
      this.alt = Math.max(0, p.y - floor - bodyHeight)
    }
    if (this.contact || touchedProp) {
      // A slide can bend around a narrow limb in one frame. Check the
      // rendered chord too so no interpolation cuts inside the corner.
      const path = this.displacement.subVectors(p, this.frameStart)
      const len = path.length()
      if (len > 0) {
        let hit = this.wood.trace(this.frameStart, path.divideScalar(len), len)
        if (touchedProp)
          for (const ob of this.obs) {
            if (
              ob.profiled ||
              Math.abs(ob.x - this.frameStart.x) > len + ob.r + 0.1 ||
              Math.abs(ob.z - this.frameStart.z) > len + ob.r + 0.1
            )
              continue
            const distance = cylinder(this.frameStart, path, len, ob, 0.095)
            if (distance > 0) hit = Math.min(hit, distance)
          }
        if (hit <= len) p.copy(this.frameStart).addScaledVector(path, Math.max(0, hit - 0.0002))
      }
    }
    if (
      (this.airborne || this.contact) &&
      v.x * Math.sin(this.heading) - v.z * Math.cos(this.heading) < 0
    ) {
      v.x = v.z = this.slip = 0
    }
    this.speed = Math.hypot(v.x, v.z)
  }
  get spin() {
    return this.roll ? -this.rollDir * 2 * pi * smooth(0, 1, 1 - this.roll / 0.52) : 0
  }
}

export class Chase {
  cam = new T.PerspectiveCamera(46, 1, 0.014, 520)
  axis = new V()
  aim = new V()
  right = new V()
  up = new V()
  yaw = 0
  pitch = -0.105
  distance = 0.63
  air = 0
  shake = 0
  punch = 0
  boom = 0.7
  private lag = new V()
  private subject = new V()
  private looking = 0
  private shotAngle = 0
  framing = 0
  private ray = new V()
  private probe = new V()
  private tilt = 0
  update(
    dt: number,
    time: number,
    player: Flight,
    c: Controls,
    attract: boolean,
    portrait = false,
    instant = false,
    strike = 0,
    person: { head: T.Vector3; pos: T.Vector3; ztime: number; reaction: number } | null = null,
    heading = 0,
  ) {
    const cam = this.cam
    const blend = instant ? 1 : 1 - Math.exp(-dt * 31)
    this.yaw += wrap((attract ? 0.035 + Math.sin(time * 0.16) * 0.062 : c.yaw) - this.yaw) * blend
    this.pitch += ((attract ? -0.17 + Math.sin(time * 0.2) * 0.012 : c.pitch) - this.pitch) * blend
    this.air = damp(this.air, player.airborne ? 1 : 0, 5, dt)
    const v = player.vel.length(),
      speed = clamp(v / 17)
    const age = person?.ztime ?? 2
    // Hold the first reaction and the flight path in the same shot until the player steers away.
    if (instant) {
      this.looking = 0
      this.framing = 0
    }
    if (person) {
      this.shotAngle = heading + 0.68 + 0.29 * smooth(0.04, 1.05, age)
      this.subject.set(
        person.pos.x,
        person.head.y * 0.64 + person.pos.y * 0.36 - 0.024,
        person.pos.z,
      )
      if (!this.looking) this.looking = 0.01
      this.looking = smooth(0, 0.335, age) * (1 - smooth(0.956, 1.43, age))
    } else this.looking = damp(this.looking, 0, 15, dt)
    const cut = this.looking
    this.framing = Math.max(cut, strike)
    const pull = person ? Math.min(1.64, 0.43 * person.pos.distanceTo(player.pos)) : 0
    const reach = attract
      ? portrait
        ? 1.05
        : 0.935
      : (0.98 + 0.51 * this.air + 0.32 * speed - 0.12 * strike + cut * (0.58 + pull)) *
        (portrait ? 1.24 : 1)
    this.distance = instant ? reach : damp(this.distance, reach, 7, dt)
    const overhead = 14 * smooth(28, 68, player.alt) * smooth(0.61, 1.34, -this.pitch)
    const lookUp = 23 * smooth(0.22, 0.63, this.pitch) * (1 - smooth(0.085, 1.4, player.alt))
    const fov =
      overhead +
      lookUp +
      (attract
        ? portrait
          ? 47
          : 34
        : 53 + this.air * 5 + speed * 9 - 9.4 * strike - 3.8 * cut + (portrait ? 8 : 0))
    cam.fov = (instant ? fov : damp(cam.fov, fov, 4, dt)) + this.punch
    this.shake = Math.max(0, this.shake - dt * 11.4)
    this.punch *= Math.exp(-dt * 39)
    const drift = this.shake
    const angle = this.yaw + 0.005 * drift * Math.sin(time * 152)
    const pitch =
      this.pitch +
      0.009 * drift * Math.cos(time * 155) +
      (-0.148 - this.pitch) * Math.max(strike * 0.83, cut)
    const base = angle + strike * 0.68
    const orbit = base + wrap(this.shotAngle - base) * cut
    this.aim.set(
      Math.sin(orbit) * Math.cos(pitch),
      Math.sin(pitch),
      -Math.cos(orbit) * Math.cos(pitch),
    )
    this.right.set(Math.cos(orbit), 0, Math.sin(orbit))
    this.up.crossVectors(this.right, this.aim)
    this.axis.copy(player.pos).addScaledVector(this.up, -0.394 * strike)
    if (cut > 0.0001) this.axis.lerp(this.subject, cut * (0.78 + 0.15 * smooth(0.65, 1.05, age)))
    const side = attract
      ? portrait
        ? -0.07
        : -0.19
      : 0.163 + 0.022 * this.air - 0.086 * strike - 0.08 * cut
    const y = attract
      ? portrait
        ? 0.122
        : -0.02
      : 0.081 + 0.114 * this.air + 0.035 * speed - 0.113 * cut - 0.075 * strike
    this.lag
      .copy(this.aim)
      .multiplyScalar(-this.distance)
      .addScaledVector(this.right, side)
      .addScaledVector(this.up, y)
    const length = this.lag.length()
    const dir = this.ray.copy(this.lag).normalize()
    // Looking up while perched often puts the ideal camera directly below
    // the supporting limb. Raise the orbit instead of pushing the lens into
    // the bird. Relax back towards the user's angle once it clears.
    const wood = player.wood
    const minView = Math.min(length, 0.75)
    let tilt = 0
    let reachAt = wood.trace(this.axis, dir, minView, 0.074)
    if (reachAt < minView) {
      const sign = pitch < -0.55 ? 1 : -1
      for (let i = 1; i <= 16 && reachAt < minView; i++) {
        const change = sign * i * 0.106
        if (Math.abs(pitch + change) > 1.54) break
        const d = this.probe.copy(dir).applyAxisAngle(this.right, change)
        const hit = wood.trace(this.axis, d, minView, 0.074)
        if (hit > reachAt) {
          reachAt = hit
          tilt = change
        }
      }
    }
    if (instant || Math.abs(tilt) > Math.abs(this.tilt) || tilt * this.tilt < 0) this.tilt = tilt
    else this.tilt = damp(this.tilt, tilt, 9, dt)
    this.tilt = clamp(this.tilt, -1.54 - pitch, 1.54 - pitch)
    dir.applyAxisAngle(this.right, this.tilt)
    let boom = length
    for (const o of player.obs) {
      if (
        o.profiled ||
        Math.abs(o.x - this.axis.x) > o.r + length ||
        Math.abs(o.z - this.axis.z) > o.r + length
      )
        continue
      boom = Math.min(boom, cylinder(this.axis, dir, boom, o, 0.049) - 0.02)
    }
    boom = Math.min(boom, player.wood.trace(this.axis, dir, length, 0.074) - 0.021)
    this.boom = Math.max(0, instant || boom < this.boom ? boom : damp(this.boom, boom, 12, dt))
    cam.position.copy(this.axis).addScaledVector(dir, this.boom)
    cam.position.y = Math.max(floorAt(cam.position.x, cam.position.z) + 0.075, cam.position.y)
    // The terrain clamp can alter the ray under a low overhang.
    const finalDir = this.probe.subVectors(cam.position, this.axis)
    const dist = finalDir.length()
    if (dist > 0 && Math.abs(dist - this.boom) > 0.0001) {
      const hit = wood.trace(this.axis, finalDir.divideScalar(dist), dist, 0.056)
      if (hit < dist)
        cam.position.copy(this.axis).addScaledVector(finalDir, Math.max(0, hit - 0.012))
    }
    cam.rotation.set(
      pitch + this.tilt,
      -orbit,
      player.bank * 0.085 + 0.009 * drift * Math.sin(time * 87),
      'YXZ',
    )
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
}
