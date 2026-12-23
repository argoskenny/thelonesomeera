import * as T from 'three'
import { floorAt, pond, clamp, rng } from './terrain.ts'
import type { Obstacle } from './terrain.ts'
import { species } from './flock/anatomy.ts'
import { FlockView } from './flock/view.ts'
export { species } from './flock/anatomy.ts'

const TAU = Math.PI * 2,
  N = 158,
  CELLS = 64,
  CELL = 2.25,
  center = CELLS >> 1
const gridKey = (x: number, z: number) =>
  Math.floor(x / CELL) + center + CELLS * (Math.floor(z / CELL) + center)
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt))
const V = T.Vector3
// Feeding parties share a patch, not a path. Each row is X, Z, radius, dominant species.
// Keep a clear circle beneath the nest. The eastern patches skirt the pond and boardwalk.
const patches = [
  [-2.9, 1.5, 1.62, 2],
  [3.5, 0.3, 2.16, 0],
  [0.4, -5.2, 2.1, 3],
  [5.1, 8.8, 2.25, 4],
  [-6.8, 9, 2.5, 1],
  [-9.7, -5.3, 2.7, 5],
  [2.5, -13.6, 2.35, 2],
  [-12.2, 5.6, 2.16, 3],
  [13.6, 3.8, 2.95, 1],
  [18.7, -2.3, 2.3, 4],
  [3.1, 15.6, 2.1, 3],
  [-16.2, -9.8, 2.7, 0],
  [6.1, -20.8, 2.1, 5],
  [-22.7, 11.9, 2.8, 2],
  [22.4, 16.8, 3.3, 3],
  [-4.6, 28.8, 3.0, 4],
  [30.8, -20.7, 2.72, 1],
  [-24.4, -23.5, 3.2, 2],
  [-33.8, 8.3, 3.2, 5],
  [12.5, 33.6, 2.8, 0],
] as const

// A shared moving landmark gives a small group a destination during a flyover.
type Circuit = {
  origin: number
  angle: number
  direction: number
  radius: number
  altitude: number
  duration: number
}
type Mode = 'feed' | 'walk' | 'rest' | 'perch' | 'cruise' | 'flee' | 'land'

export class Bird {
  id: number
  pos = new V()
  vel = new V()
  home = new V() // remembered feeding patch or perch
  target = new V() // walking destination or centre of a short flight
  desired = new V()
  steer = new V()
  escape = new V()
  species = 0
  size = 1
  radius = 0.1
  patch = 0
  tone = 1
  warmth = 0
  active = true
  flying = false
  perched = false
  roost = false
  mode: Mode = 'feed'
  timer = 0
  pending = -1
  alarm = 0
  alarmPower = 0
  floor = 0
  speed = 0
  alt = 0
  circuit: Circuit | null = null
  depart = 0
  yaw = 0
  tilt = 0
  bank = 0
  phase = 0
  stride = 0
  effort = 0
  spread = 0
  tuck = 0
  beat = 0
  walk = 0
  peck = 0
  look = 0
  gaze = 0
  headTilt = 0
  glance = 0
  hop = 0
  sign = 1
  distanceSq = 0
  constructor(id: number) {
    this.id = id
  }
}

// Linked lists of bird IDs in 2.25 m squares. Altitude is resolved by a sphere test.
// Static colliders are cached into every cell touched by the inflated shape.
export class Flock {
  birds: Bird[] = Array.from({ length: N }, (_, i) => new Bird(i))
  view: FlockView
  private obstacleCells: Obstacle[][] = Array.from({ length: CELLS * CELLS }, () => [])
  private perches: T.Vector3[] = []
  private heads = new Int16Array(CELLS * CELLS)
  private next = new Int16Array(N)
  private rand = rng(382961)
  private frame = 0
  private elapsed = 0
  private peace = true
  private player = new V()
  private nextCircuit = 7

  constructor(scene: T.Scene, obstacles: Obstacle[]) {
    this.view = new FlockView(scene, N)
    for (const o of obstacles) {
      const perch = (o as Obstacle & { perch?: T.Vector3 }).perch
      if (perch) this.perches.push(perch)
      const r = (o.r + 2.8) / CELL
      const x0 = Math.max(0, Math.floor(o.x / CELL - r) + center),
        x1 = Math.min(CELLS - 1, Math.floor(o.x / CELL + r) + center)
      const z0 = Math.max(0, Math.floor(o.z / CELL - r) + center),
        z1 = Math.min(CELLS - 1, Math.floor(o.z / CELL + r) + center)
      for (let j = z0; j <= z1; j++)
        for (let i = x0; i <= x1; i++) this.obstacleCells[i + j * CELLS].push(o)
    }
    this.reset()
  }
  reset() {
    this.rand = rng(382961)
    this.elapsed = this.frame = 0
    this.peace = true
    this.nextCircuit = 7
    this.heads.fill(-1)
    const perchCount = Math.min(29, this.perches.length)
    const groundCount = N - perchCount - 10
    for (const b of this.birds) {
      const i = b.id
      b.patch = i < groundCount ? Math.floor((i * patches.length) / groundCount) : i % patches.length
      const [cx, cz, radius, dominant] = patches[b.patch]
      const onPerch = i >= N - perchCount
      const passing = !onPerch && i >= groundCount
      b.species = onPerch
        ? [5, 2, 0, 1, 5, 4][i % 6]
        : i % 7 < 5
          ? dominant
          : Math.floor(this.rand() * species.length)
      const sp = species[b.species]
      b.size = sp.size * (0.91 + 0.18 * this.rand())
      b.radius = 0.105 * b.size
      const shade = ((i * 73) % 47) / 47
      b.tone = b.species === 3 ? (i % 11 === 0 ? 2.31 : 0.42 + 1.18 * shade) : 0.69 + 0.63 * shade
      b.warmth = (((i * 103) % 53) / 53 - 0.5) * (b.species === 3 || b.species === 4 ? 0.39 : 0.18)
      b.beat = sp.beat * (0.87 + 0.24 * this.rand())
      b.speed = sp.speed * (0.9 + 0.21 * this.rand())
      b.active = true
      b.flying = b.perched = b.roost = false
      b.mode = 'feed'
      b.peck = b.spread = b.tuck = b.effort = b.tilt = b.bank = b.walk = b.look = b.gaze = b.hop = 0
      b.timer = b.alarm = b.glance = b.alarmPower = b.headTilt = 0
      b.pending = -1
      b.circuit = null
      b.depart = 0
      b.yaw = this.rand() * TAU
      b.stride = this.rand() * TAU
      b.phase = this.rand() * TAU
      b.sign = this.rand() > 0.5 ? 1 : -1
      b.vel.setScalar(0)
      b.steer.setScalar(0)
      b.desired.setScalar(0)
      b.target.setScalar(0)
      b.escape.setScalar(0)
      if (onPerch) {
        const o = this.perches[Math.floor(((N - 1 - i) * this.perches.length) / perchCount)]
        b.floor = o.y
        b.perched = b.roost = true
        b.pos.set(o.x, o.y + 0.1 * b.size, o.z)
      } else {
        // Enlarge the search only if this particular patch is crowded or obstructed.
        for (let trial = 0; trial < 160; trial++) {
          const a = this.rand() * TAU
          const spread = radius + Math.max(0, trial - 32) * 0.086
          const r = Math.sqrt(this.rand()) * spread
          const x = cx + r * Math.sin(a),
            z = cz + r * Math.cos(a)
          if (x * x + (z - 4) ** 2 < 2.56 || pond(x, z) < 1 || this.blocked(x, z)) continue
          if (this.crowded(x, z, b.radius)) continue
          b.floor = floorAt(x, z)
          b.pos.set(x, b.floor + 0.1 * b.size, z)
          break
        }
      }
      b.home.copy(b.pos)
      if (passing) {
        this.cruise(b)
        b.pos.y = b.alt = 8 + this.rand() * 12
        b.spread = b.tuck = 1
        b.vel.set(-Math.sin(b.yaw) * b.speed, 0, -Math.cos(b.yaw) * b.speed)
      } else this.foraging(b)
      this.insert(b)
    }
  }
  private blocked(x: number, z: number) {
    for (const o of this.obstacleCells[gridKey(x, z)])
      if (o.bottom < 0.58 && (o.x - x) ** 2 + (o.z - z) ** 2 < (o.r + 0.225) ** 2) return true
    return false
  }
  private crowded(x: number, z: number, r: number) {
    const key = gridKey(x, z)
    for (let cell = key - CELLS; cell <= key + CELLS; cell += CELLS)
      for (let j = cell - 1; j <= cell + 1; j++)
        for (let i = this.heads[j]; i >= 0; i = this.next[i]) {
          const b = this.birds[i]
          if ((b.pos.x - x) ** 2 + (b.pos.z - z) ** 2 < (0.24 + r + b.radius) ** 2) return true
        }
    return false
  }
  private insert(b: Bird) {
    const key = gridKey(b.pos.x, b.pos.z)
    this.next[b.id] = this.heads[key]
    this.heads[key] = b.id
  }
  private foraging(b: Bird) {
    b.flying = false
    b.tilt = 0
    if (b.perched) {
      b.mode = 'perch'
      b.timer = 16 + this.rand() * 39
      return
    }
    const r = this.rand()
    if (r < (b.species === 3 ? 0.63 : 0.49) && b.mode !== 'walk') {
      b.mode = 'walk'
      b.timer = 0.58 + this.rand() * 1.86
      const a = this.rand() * TAU
      const reach = 0.61 + this.rand() * 1.66
      b.target.set(b.home.x + reach * Math.cos(a), 0, b.home.z + reach * Math.sin(a))
      if (pond(b.target.x, b.target.z) < 0.83 || this.blocked(b.target.x, b.target.z)) {
        b.target.copy(b.home)
      }
    } else {
      b.mode = r > 0.83 ? 'rest' : 'feed'
      b.timer = 0.67 + this.rand() * 2.51
    }
  }
  private cruise(b: Bird) {
    b.mode = 'cruise'
    b.flying = true
    b.perched = false
    b.timer = 2.8 + this.rand() * 4.8
    b.alt = 2.1 + this.rand() * 5.6
    const a = this.rand() * TAU
    b.target.set(b.home.x + 7 * Math.sin(a), b.alt, b.home.z + 7 * Math.cos(a))
  }
  private alarm(b: Bird, source: T.Vector3, delay: number, power: number) {
    if (!b.active || (b.pending >= 0 && b.pending <= delay) || b.alarm > 0) return
    b.circuit = null
    b.pending = delay
    b.alarmPower = power
    b.escape.subVectors(b.pos, source)
    b.escape.y = 0
    if (b.escape.lengthSq() < 0.02) b.escape.set(-Math.sin(b.yaw), 0, -Math.cos(b.yaw))
    b.escape.normalize()
    const a = (this.rand() - 0.5) * 1.32,
      x = b.escape.x,
      z = b.escape.z
    b.escape.x = x * Math.cos(a) - z * Math.sin(a)
    b.escape.z = x * Math.sin(a) + z * Math.cos(a)
  }
  private flee(b: Bird) {
    const power = b.alarmPower
    b.pending = -1
    b.alarm = 2.4 + 1.5 * power
    b.mode = 'flee'
    b.timer = 0.67 + 0.55 * power + this.rand() * 0.78
    b.alt = Math.max(b.pos.y + 1.1, (1.8 + 4.2 * this.rand()) * (0.5 + 0.68 * power))
    const lift = (1.8 + this.rand() * 2.4) * (0.57 + 0.59 * power)
    if (!b.flying) {
      b.vel.copy(b.escape).multiplyScalar(1.1 + 1.3 * this.rand())
      b.vel.y = lift
      b.peck = 0
      b.phase = 1.82 + this.rand() * 1.68
      b.effort = 1
      b.flying = true
      b.perched = false
    } else b.vel.y += 1.3
  }
  scare(origin: T.Vector3, radius: number) {
    const radiusSq = radius * radius
    for (const b of this.birds) {
      if (!b.active || b.alarm > 0 || b.pending >= 0) continue
      const d = b.pos.distanceToSquared(origin)
      if (d <= radiusSq) this.alarm(b, origin, 0.044 + 0.094 * this.rand() + Math.sqrt(d) * 0.027, 0.73)
    }
  }
  /** Passing pedestrians, with positions measured at their feet. */
  warnWalkers(positions: readonly T.Vector3[]) {
    for (const foot of positions) {
      for (const b of this.birds) {
        if (!b.active || b.pending >= 0 || b.alarm > 0) continue
        const y = b.pos.y - foot.y
        if (y < -0.34 || y > 2.15) continue
        const dx = b.pos.x - foot.x,
          dz = b.pos.z - foot.z
        const d = dx * dx + dz * dz
        const radius = (b.species === 3 ? 0.97 : 1.54) * (b.perched ? 0.72 : 1)
        if (d < radius * radius) this.alarm(b, foot, 0.04 + 0.14 * this.rand(), 0.72)
      }
    }
  }

  /** Test the near future of a flyby so even a quick dive can disturb the lawn. */
  private noticePlayer(b: Bird, speedSq: number, velocity: T.Vector3) {
    if (b.alarm > 0 || b.pending >= 0) return
    const x = b.pos.x - this.player.x
    const y = b.pos.y - this.player.y
    const z = b.pos.z - this.player.z
    const t = clamp((x * velocity.x + y * velocity.y + z * velocity.z) / (speedSq + 0.001), 0, 0.14)
    const distance = (x - t * velocity.x) ** 2 + (y - t * velocity.y) ** 2 + (z - t * velocity.z) ** 2
    const radius = (b.flying ? 0.45 : 0.66) + clamp(speedSq / 65) * (b.flying ? 0.61 : 1.18)
    if (distance < radius * radius) {
      this.alarm(b, this.player, 0.026 + 0.067 * this.rand(), 0.71 + 0.25 * clamp(speedSq / 80))
    }
  }

  private scheduleCircuit() {
    this.nextCircuit = this.elapsed + 8.2 + this.rand() * 5.6
    const first = Math.floor(this.rand() * N)
    let leader: Bird | undefined
    for (let i = 0; i < N; i++) {
      const candidate = this.birds[(first + i) % N]
      if (
        candidate.active &&
        !candidate.flying &&
        !candidate.perched &&
        !candidate.circuit &&
        candidate.pending < 0
      ) {
        leader = candidate
        break
      }
    }
    if (!leader) return
    const route: Circuit = {
      origin: this.elapsed,
      angle: Math.atan2(leader.pos.z, leader.pos.x),
      direction: this.rand() > 0.5 ? 1 : -1,
      radius: clamp(Math.hypot(leader.pos.x, leader.pos.z) + this.rand() * 6, 10, 35),
      altitude: this.rand() < 0.36 ? 15 + this.rand() * 12 : 5.1 + this.rand() * 6.3,
      duration: 8 + this.rand() * 7,
    }
    let seats = 4 + Math.floor(this.rand() * 5)
    for (const b of this.birds) {
      if (!b.active || b.flying || b.pending >= 0 || b.perched || b.circuit) continue
      const d = b.pos.distanceTo(leader.pos)
      if (b.patch !== leader.patch && (b.species !== leader.species || d > 4.5)) continue
      b.circuit = route
      b.depart = route.origin + 0.092 * d + this.rand() * 0.39
      if (--seats <= 0) break
    }
  }
  private followCircuit(b: Bird, route: Circuit) {
    const t = this.elapsed - route.origin
    const a =
      route.angle + route.direction * (((t - 0.91) * 8.15) / route.radius + 0.083 * Math.sin(b.id))
    const c = Math.cos(a),
      s = Math.sin(a),
      r = route.radius + 3.4 * Math.sin(b.id * 1.54 + t * 0.27)
    const altitude = route.altitude + 2.4 * Math.sin(a * 1.98) + 1.8 * Math.sin(b.id * 5.81)
    // Steering velocity combines error to a moving landmark with its tangent.
    // This avoids pinning the birds to the ellipse or resetting their momentum.
    b.desired.set(
      (r * c - b.pos.x) * 1.24 - s * route.direction * 8.15,
      clamp(altitude - b.pos.y, -3.38, 5.4),
      (0.76 * r * s - b.pos.z) * 1.24 + c * route.direction * 6.2,
    )
    b.desired.clampLength(0, b.speed * 1.11)
  }

  private neighbours(b: Bird) {
    const p = b.pos,
      key = gridKey(p.x, p.z),
      air = b.flying
    const avoid = b.steer.setScalar(0)
    let x = 0,
      y = 0,
      z = 0,
      vx = 0,
      vy = 0,
      vz = 0,
      count = 0
    // Alignment and attraction only within compatible flight groups. A local alarm
    // has a refractory period, so a returning flock cannot frighten itself forever.
    for (let cell = key - CELLS; cell <= key + CELLS; cell += CELLS)
      for (let j = cell - 1; j <= cell + 1; j++)
        for (let i = this.heads[j]; i >= 0; i = this.next[i]) {
          const other = this.birds[i]
          if (other === b) continue
          const q = other.pos,
            dx = p.x - q.x,
            dy = p.y - q.y,
            dz = p.z - q.z,
            d = dx * dx + dy * dy + dz * dz
          if (d > 4.9) continue
          if (air && other.flying && count < 12) {
            x -= dx
            y -= dy
            z -= dz
            vx += other.vel.x
            vy += other.vel.y
            vz += other.vel.z
            count++
          }
          const safe = (b.radius + other.radius) * (air ? 3.2 : 1.82)
          if (d < safe * safe) {
            const inv = 1 / Math.sqrt(0.00001 + d)
            const force = (inv - 1 / safe) * (air ? 4.8 : 0.71)
            avoid.x += force * dx
            avoid.z += force * dz
            if (air) avoid.y += force * dy
          }
          if (
            !this.peace &&
            !air &&
            b.pending < 0 &&
            b.alarm <= 0 &&
            other.alarm > 2.1 &&
            other.alarmPower > 0.31 &&
            other.mode === 'flee' &&
            d < (other.patch === b.patch ? 2.86 : 1.13)
          ) {
            this.alarm(b, q, 0.106 + this.rand() * 0.22, other.alarmPower * 0.65)
          }
        }
    if (count && air) {
      const align = b.mode === 'flee' ? 0.165 : b.mode === 'land' ? 0.044 : 0.36
      const gather = b.mode === 'cruise' ? 1.51 : 0.16
      avoid.x += (vx / count - b.vel.x) * align + (x / count) * gather
      avoid.y += (vy / count - b.vel.y) * align + (y / count) * gather
      avoid.z += (vz / count - b.vel.z) * align + (z / count) * gather
    }
    avoid.clampLength(0, air ? 5.64 : 0.61)
    if (!this.peace && b.distanceSq < 1.45) {
      const repel = 1.18 / Math.sqrt(0.005 + b.distanceSq)
      avoid.x += (p.x - this.player.x) * repel
      avoid.z += (p.z - this.player.z) * repel
    }
    // Anticipatory collision avoidance at the current velocity.
    const horizon = air ? 0.205 : 0.63
    if (p.y < 18 && !(b.roost && b.mode === 'land' && p.distanceToSquared(b.home) < 2)) {
      for (const o of this.obstacleCells[key]) {
        if (p.y > o.top + 0.26 || p.y < o.bottom - 0.4) continue
        const dx = p.x + b.vel.x * horizon - o.x,
          dz = p.z + b.vel.z * horizon - o.z
        const range = o.r + (air ? 0.97 : 0.53)
        const d = dx * dx + dz * dz
        if (d > range * range) continue
        const f = (air ? 12 : 1.2) * (1 / Math.sqrt(d + 0.001) - 1 / range)
        avoid.x += dx * f
        avoid.z += dz * f
        if (air && o.top - p.y < 1.8) avoid.y += 4
      }
    }
  }

  private ground(b: Bird, dt: number) {
    if (b.circuit && this.elapsed >= b.depart) {
      b.flying = true
      b.mode = 'cruise'
      b.timer = b.circuit.duration + this.rand() * 3
      b.vel.y = 2.57
      b.peck = 0
      b.effort = 1
      return
    }
    if (b.timer <= 0) {
      if (
        !b.circuit &&
        b.mode !== 'walk' &&
        (b.perched || this.rand() < (b.species === 5 ? 0.036 : 0.011))
      ) {
        this.cruise(b)
        b.vel.y = 2.54
        return
      }
      this.foraging(b)
    }
    if (b.mode === 'walk') {
      const a = b.target.x - b.pos.x,
        z = b.target.z - b.pos.z
      if (a * a + z * z < 0.055) b.timer = 0
      b.desired
        .set(a, 0, z)
        .normalize()
        .multiplyScalar(b.species === 3 ? 0.39 : b.species === 2 ? 0.43 : 0.32)
    } else b.desired.setScalar(0)
    if (!b.perched) b.desired.add(b.steer)
    b.vel.lerp(b.desired, 1 - Math.exp(-dt * 12))
    if (b.vel.lengthSq() > 0.00018) {
      const x = b.pos.x + b.vel.x * dt,
        z = b.pos.z + b.vel.z * dt
      if (pond(x, z) > 0.46) {
        b.pos.x = x
        b.pos.z = z
        b.floor = floorAt(x, z)
      } else {
        b.timer = 0
        b.vel.setScalar(0)
        b.target.copy(b.home)
      }
    }
    const speed = b.vel.length(),
      walking = clamp(speed * 4.15)
    if (walking > 0.27) b.yaw += wrap(Math.atan2(-b.vel.x, -b.vel.z) - b.yaw) * Math.min(1, dt * 7.8)
    const skip = b.species === 2 || b.species === 5
    b.walk = damp(b.walk, skip ? 0 : walking, 13, dt)
    b.stride += (dt * speed * (skip ? 28 : 43)) / b.size
    b.hop = skip ? Math.max(0, Math.sin(b.stride)) * 0.051 * walking : 0
    b.pos.y = b.floor + b.size * 0.1 + b.hop
    const cycle = b.timer * (b.species === 2 ? 10.5 : b.species === 3 ? 8.4 : 7.66) + b.id
    const dip =
      b.mode === 'feed' && b.timer > 0.15 && walking < 0.31 ? clamp((Math.sin(cycle) - 0.08) * 1.15) : 0
    b.peck = damp(b.peck, dip, 26, dt)
    b.tilt = damp(b.tilt, walking * 0.056 * Math.sin(b.stride * 2), 11, dt)
    b.bank = damp(b.bank, 0, 12, dt)
    b.effort = damp(b.effort, 0, 11, dt)
    if ((b.glance -= dt) < 0) {
      b.glance = 0.19 + this.rand() * 0.82
      b.gaze = (this.rand() - 0.5) * (b.mode === 'rest' || b.perched ? 2.23 : 1.54)
    }
    b.look = damp(b.look, b.gaze * (1 - b.peck), 18, dt)
    const observing = b.perched || b.mode === 'rest'
    const cock = observing && b.glance > 0.27 ? 0.43 * b.gaze : 0.032 * b.gaze
    b.headTilt = damp(b.headTilt, cock * (1 - b.peck), 12, dt)
  }
  private fly(b: Bird, dt: number) {
    const p = b.pos,
      v = b.vel,
      aim = b.desired
    if (b.timer <= 0) {
      b.circuit = null
      if ((b.mode === 'cruise' && this.rand() > 0.08) || b.mode === 'land') {
        b.mode = 'land'
        b.timer = 9
      } else this.cruise(b)
    }
    if (b.mode === 'flee') {
      aim.copy(b.escape).multiplyScalar(b.speed * (0.57 + 0.19 * Math.sin(b.phase * 0.08)))
      aim.y = clamp((b.alt - p.y) * 2, 1.06, b.speed * 0.71)
    } else if (b.mode === 'cruise' && b.circuit) {
      this.followCircuit(b, b.circuit)
    } else if (b.mode === 'cruise') {
      const x = p.x - b.target.x,
        z = p.z - b.target.z,
        range = Math.sqrt(x * x + z * z + 0.01)
      const radial = clamp((8 - range) * 0.16, -1, 1)
      const turn = b.sign * clamp(1 - Math.abs(radial) * 0.47, 0.58, 1)
      const speed = (b.speed * 0.78) / range
      aim.set(
        (x * radial - z * turn) * speed,
        clamp(b.alt - p.y + Math.sin(b.phase * 0.041), -3, 2.54),
        (z * radial + x * turn) * speed,
      )
    } else {
      aim.subVectors(b.home, p)
      const dist = Math.sqrt(aim.x * aim.x + aim.z * aim.z)
      const k = Math.min(2.9, b.speed / (dist + 0.01))
      aim.x *= k
      aim.z *= k
      aim.y = clamp((aim.y + Math.min(2.31, dist * (b.roost ? 0.86 : 0.35))) * 2.5, -3.9, 2.6)
      if (
        dist < (b.roost ? 0.041 : 0.58) &&
        Math.abs(p.y - b.home.y) < 0.094 &&
        (b.roost || pond(p.x, p.z) > 0.56)
      ) {
        b.floor = floorAt(p.x, p.z)
        if (b.roost) {
          b.floor = b.home.y - 0.1 * b.size
          b.perched = true
          p.copy(b.home)
        }
        b.vel.setScalar(0)
        b.pos.y = b.floor + 0.1 * b.size
        this.foraging(b)
        return
      }
    }
    const gain = b.mode === 'land' ? (b.roost ? 0.03 : 0.34) : 1
    aim.addScaledVector(b.steer, gain)
    const d = p.x * p.x + p.z * p.z
    if (d > 53 ** 2) {
      const m = 1 / Math.sqrt(d)
      aim.x = -p.x * m * b.speed
      aim.z = -p.z * m * b.speed
      if (b.mode === 'flee') b.timer = 0
    }
    const response = b.mode === 'land' ? 7.1 : b.mode === 'flee' ? 4.2 : 3.17
    v.lerp(aim, 1 - Math.exp(-dt * response))
    p.addScaledVector(v, dt)
    if (p.y < 1.54) {
      b.floor = floorAt(p.x, p.z)
      const minimum = b.floor + 0.1 * b.size + clamp((0.62 - pond(p.x, p.z)) * 0.56, 0, 0.63)
      if (p.y < minimum) {
        p.y = minimum
        v.y = Math.max(0, v.y)
      }
    } else b.floor = 0
    if (p.y > 80) {
      p.y = 80
      v.y = Math.min(0, v.y)
    }
    const horizontal = Math.sqrt(v.x * v.x + v.z * v.z)
    const angle = horizontal > 0.17 ? Math.atan2(-v.x, -v.z) : b.yaw
    const turn = wrap(angle - b.yaw)
    const pitch = clamp(Math.atan2(v.y, horizontal + 0.12), -1.15, 0.95) - 0.178
    b.yaw += turn * (1 - Math.exp(-dt * 8.6))
    b.bank = damp(b.bank, clamp(turn * 0.91, -1.18, 1.18), 9, dt)
    b.tilt = damp(b.tilt, pitch, 10, dt)
    b.look = damp(b.look, clamp(-turn * 0.4, -0.61, 0.61), 11, dt)
    b.headTilt = damp(b.headTilt, -0.3 * b.bank, 8, dt)
    const effort =
      b.mode === 'flee' || v.y > 1.05
        ? 1
        : v.y < -2
          ? 0.08
          : Math.sin(0.052 * b.phase + b.id) > (b.species === 3 ? 0.17 : -0.11)
            ? 0.18
            : 0.84
    b.effort = damp(b.effort, effort, 12, dt)
    b.walk = damp(b.walk, 0, 9, dt)
    b.peck = damp(b.peck, 0, 22, dt)
    b.phase += dt * b.beat * TAU * (0.64 + 0.44 * b.effort)
  }

  private resolve(b: Bird) {
    const p = b.pos,
      key = gridKey(p.x, p.z)
    // Hard core beneath soft steering. Each pair is projected at most once.
    if (!b.perched) {
      for (let cell = key - CELLS; cell <= key + CELLS; cell += CELLS)
        for (let j = cell - 1; j <= cell + 1; j++)
          for (let i = this.heads[j]; i > b.id; i = this.next[i]) {
            const other = this.birds[i]
            const dx = p.x - other.pos.x,
              dy = p.y - other.pos.y,
              dz = p.z - other.pos.z
            const range = (b.radius + other.radius) * 0.957,
              sq = dx * dx + dy * dy + dz * dz
            if (sq >= range * range || sq < 0.0000001) continue
            const k = 0.503 * (range / Math.sqrt(sq) - 1)
            p.x += dx * k
            p.z += dz * k
            if (b.flying) p.y += dy * k
            if (!other.perched) {
              other.pos.x -= dx * k
              other.pos.z -= dz * k
              if (other.flying) other.pos.y -= dy * k
            }
          }
    }
    if (
      p.y < 18 &&
      !b.perched &&
      !(b.roost && b.mode === 'land' && p.distanceToSquared(b.home) < 0.025)
    ) {
      for (const o of this.obstacleCells[key]) {
        const dx = p.x - o.x,
          dz = p.z - o.z,
          r = o.r + 0.76 * b.radius,
          d = dx * dx + dz * dz
        if (d >= r * r || p.y > o.top + 0.04 * b.size || p.y < o.bottom - 0.04 * b.size) continue
        const dist = Math.sqrt(d)
        if (dist < 0.0001) {
          p.x += r
          continue
        }
        p.x = o.x + (dx * r) / dist
        p.z = o.z + (dz * r) / dist
        const dot = b.vel.x * dx + b.vel.z * dz
        if (dot < 0) {
          b.vel.x -= (1.21 * dot * dx) / d
          b.vel.z -= (1.21 * dot * dz) / d
        }
      }
    }
  }

  update(
    dt: number,
    elapsed: number,
    player: T.Vector3,
    velocity: T.Vector3,
    camera: T.PerspectiveCamera,
    peace = false,
  ) {
    this.elapsed = elapsed
    this.player.copy(player)
    this.peace = peace
    if (dt <= 0) {
      this.view.update(this.birds, camera)
      return
    }
    this.frame++
    if (this.elapsed >= this.nextCircuit) this.scheduleCircuit()
    const speedSq = velocity.lengthSq()
    this.heads.fill(-1)
    for (const b of this.birds) {
      b.timer -= dt
      if (!b.active) continue
      if (b.alarm > 0) b.alarm -= dt
      if (b.pending >= 0 && (b.pending -= dt) <= 0) this.flee(b)
      this.insert(b)
      b.distanceSq = b.pos.distanceToSquared(player)
      if (!peace && b.distanceSq < 36) this.noticePlayer(b, speedSq, velocity)
    }
    for (const b of this.birds) {
      if (!b.active) continue
      // Integrate every frame, with fewer neighbourhood samples for distant birds.
      const stride = b.distanceSq < 64 ? 1 : b.distanceSq < 576 ? 2 : 3
      if ((this.frame + b.id) % stride === 0) this.neighbours(b)
      if (b.flying) this.fly(b, dt)
      else this.ground(b, dt)
      if (!b.flying) b.phase += dt * 6.2
      b.spread = damp(b.spread, b.flying ? 1 : 0, b.flying ? 24 : 15, dt)
      b.tuck = damp(
        b.tuck,
        b.flying && !(b.mode === 'land' && b.pos.y - b.home.y < 0.64) ? 1 : 0,
        11,
        dt,
      )
      if (b.pos.x * b.pos.x + b.pos.z * b.pos.z > 64 * 64) {
        b.pos.x *= 0.967
        b.pos.z *= 0.967
        b.vel.x = -b.pos.x * 0.13
        b.vel.z = -b.pos.z * 0.13
      }
    }
    for (const b of this.birds) if (b.active) this.resolve(b)
    this.view.update(this.birds, camera)
  }
}
