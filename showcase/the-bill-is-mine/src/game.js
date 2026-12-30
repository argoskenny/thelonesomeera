import { lines } from './script.js'
import { clamp, dist, angle, wrap } from './navigation.js'
import { diningSpots, launch, advanceFlight, tableContact } from './knockback.js'

export const roles = ['player', 'uncle', 'aunt', 'glasses', 'dad', 'granny']
export const limit = 30
export const desk = { x: 0, z: -7.68 }
export const cooldown = { dash: 1.45, spin: 5.5 }
const radius = 0.33
// Starting X, Z, pace, weight, time between attempts to swat, first charge delay.
const lineup = [
  [0, -0.15, 4.25, 1.24, 0.54, 0],
  [-1.65, 0.015, 3.32, 1.2, 1.83, 0.8],
  [1.68, 0.22, 3.14, 0.95, 1.64, 1.9],
  [2.28, -5.46, 2.44, 1, 2.38, 3.4],
  [-2.4, -5.28, 2.62, 1.18, 2.28, 2.6],
  [0.62, -2.27, 2.15, 0.84, 2.07, 3.1],
]
function person(id, index) {
  const [x, z, pace, mass, gap, charge] = lineup[index]
  return {
    id,
    index,
    x,
    z,
    pace,
    mass,
    gap,
    yaw: angle({ x, z }, desk),
    vx: 0,
    vz: 0,
    kx: 0,
    kz: 0,
    speed: 0,
    swing: 0,
    spin: 0,
    dash: 0,
    stun: 0,
    flight: null,
    immune: 0,
    reach: 0,
    pay: 0,
    cd: 0,
    charge,
    spinCD: 0,
    retreat: 0,
    turn: 0,
    delay: 0,
    contacted: new Set(),
  }
}
export const atReader = (p) => Math.hypot(p.x, p.z - desk.z) <= 0.43
const face = (p, aim, dt) => (p.yaw += clamp(wrap(aim - p.yaw), -dt * 19, dt * 19))
const travel = (game, p, x, z) => {
  p.x = clamp(p.x + x, -4.66, 4.66)
  p.z = clamp(p.z + z, desk.z, 2.55)
  // The two screens leave an opening in the middle. Slide along their faces
  // and the round pots instead of allowing curved knockback through the wood.
  const side = p.x < 0 ? -1 : 1
  if (Math.abs(p.x) > 2.4 - radius && Math.abs(p.z + 3.4) < radius + 0.09) {
    if (Math.abs(p.x - x) <= 2.4 - radius + 1e-7) p.x = side * (2.4 - radius)
    else p.z = -3.4 + (p.z - z < -3.4 ? -1 : 1) * (radius + 0.09)
  }
  const dx = p.x - side * 3.68,
    dz = p.z - 2.139,
    d = Math.hypot(dx, dz)
  if (d < 0.395 + radius) {
    p.x += dx * ((0.395 + radius) / Math.max(0.001, d) - 1)
    p.z = Math.min(2.55, p.z + dz * ((0.395 + radius) / Math.max(0.001, d) - 1))
  }
  if (Math.abs(p.x) > 1.85) tableContact(game, p)
  p.x = clamp(p.x, -4.66, 4.66)
  p.z = clamp(p.z, desk.z, 2.55)
}
export function separatedByScreen(a, b) {
  if ((a.z + 3.4) * (b.z + 3.4) >= 0) return false
  const t = (-3.4 - a.z) / (b.z - a.z)
  return Math.abs(a.x + t * (b.x - a.x)) >= 2.4
}
const towards = (a, b) => {
  const d = Math.max(0.001, dist(a, b))
  return { x: (b.x - a.x) / d, z: (b.z - a.z) / d }
}

export class Clash {
  constructor(emit = () => {}, random = Math.random) {
    this.emit = emit
    this.random = random
    this.tables = diningSpots.map((spot, index) => ({ ...spot, index, down: false }))
    this.cast = roles.map(person)
    this.p = this.cast[0]
    this.agents = this.cast.slice(1)
    for (const a of this.agents) {
      a.pace *= 0.9 + random() * 0.18
      a.cd = 1.3 + random() * 1.9
      a.delay = 0.15 + random() * 0.65
      a.turn = a.x < 0 ? -1 : 1
    }
    this.time = 0
    this.bill = 16880
    this.winner = null
    this.payer = null
    this.nextLine = 1.65
    this.reactionAt = 0
    this.stats = {
      hits: 0,
      bumps: 0,
      swings: 0,
      dashes: 0,
      spins: 0,
      displaced: 0,
      taken: 0,
      meters: 0,
      best: 0,
      tables: 0,
    }
  }
  get ended() {
    return this.winner !== null
  }
  get leader() {
    // The crown and the final result use the same tiebreaker.
    return this.cast.reduce((a, b) => {
      if (a.pay !== b.pay) return a.pay > b.pay ? a : b
      return dist(a, desk) <= dist(b, desk) ? a : b
    })
  }
  say(p) {
    if (this.time < this.nextLine) return
    const talk = lines[p.id]
    this.emit('say', { id: p.id, line: talk[Math.floor(this.random() * talk.length)] })
    this.nextLine = this.time + 1.55
  }
  // Relative AI can dash and swat each other. No one owns a fixed lane.
  dash(p, dir) {
    if (p.charge || p.stun || p.spin || p.dash) return
    p.yaw = Math.atan2(dir.x, dir.z)
    p.dash = p === this.p && atReader(p) ? 0.074 : 0.23
    p.charge = p === this.p ? cooldown.dash : 3.3 + this.random() * 2
    p.contacted.clear()
    p.swing = 0
    p.reach = 0
    if (p === this.p) {
      this.stats.dashes++
      this.emit('fx', 'dash')
    } else this.say(p)
  }
  spin() {
    const p = this.p
    if (p.spinCD || p.stun || p.dash) return
    p.spin = 0.56
    p.spinCD = cooldown.spin
    p.swing = 0
    p.reach = 0
    p.contacted.clear()
    this.stats.spins++
    this.emit('fx', 'spin')
    this.emit('say', { id: 'player', line: ['說好了，這攤我請！', 'We agreed! This one’s on me!'] })
    this.nextLine = this.time + 1.5
  }
  swat(p, other) {
    if (p.cd || p.stun || p.spin || p.swing || p.dash) return
    p.contacted.clear()
    p.swing = 0.001
    p.cd = p.gap * (p === this.p ? 1 : 0.83 + this.random() * 0.44)
    if (other) p.yaw = angle(p, other)
    if (p === this.p) {
      this.stats.swings++
      this.emit('fx', 'swish')
    } else this.say(p)
  }
  hit(p, other, kind) {
    if (
      p.contacted.has(other) ||
      other.spin ||
      other.immune ||
      (other.dash && !p.spin) ||
      separatedByScreen(p, other)
    )
      return
    p.contacted.add(other)
    const me = p === this.p,
      victim = other === this.p
    const slam = kind === 'dash',
      spin = kind === 'spin'
    let { x, z } = towards(p, other)
    // A shoulder check against the reader deflects along the countertop.
    if (z < 0 && other.z < desk.z + (slam || spin ? 1.7 : 1.05)) {
      x = Math.sign(x || (other.index % 2 ? 1 : -1)) * 0.91
      z = 0.41
    }
    if (Math.hypot(x, z) < 0.001) {
      x = Math.sin(p.yaw)
      z = Math.cos(p.yaw)
    }
    launch(other, kind, x, z, me, victim)
    other.vx = other.vz = other.swing = other.dash = 0
    other.reach = 0
    if (this.payer === other) {
      if (me) this.stats.displaced++
      this.payer = null
    }
    if (me) {
      if (slam) this.stats.bumps++
      else this.stats.hits++
      this.stats.best = Math.max(this.stats.best, p.contacted.size)
      this.emit('fx', spin ? 'sweep' : slam ? 'bump' : 'strike')
    } else if (victim) {
      this.stats.taken++
      this.emit('fx', 'hit')
    } else this.emit('fx', 'scuffle')
    if (me || victim) {
      this.emit('contact', { kind, x: p.x * 0.36 + other.x * 0.64, z: p.z * 0.36 + other.z * 0.64 })
    }
    if (slam || spin || victim || me) this.emit('toss', other)
  }
  // A collision transfers pressure even if neither fighter is attacking.
  separate(a, b) {
    if (a.flight?.height > 0.55 || b.flight?.height > 0.55) return
    const d = dist(a, b)
    if (d >= 2 * radius) return
    const x = d < 1e-6 ? 1 : (b.x - a.x) / d,
      z = d < 1e-6 ? 0 : (b.z - a.z) / d
    const mass = (p) => p.mass * (p.dash || p.spin ? 5 : p.stun ? 0.5 : p.reach > 0.25 ? 1.65 : 1)
    const fraction = mass(b) / (mass(a) + mass(b))
    const depth = 2 * radius - d
    const beforeA = a.x * x + a.z * z,
      beforeB = b.x * x + b.z * z
    travel(this, a, -x * depth * fraction, -z * depth * fraction)
    travel(this, b, x * depth * (1 - fraction), z * depth * (1 - fraction))
    // Transfer unresolved displacement back when one side hits a solid.
    const lossA = depth * fraction + (a.x * x + a.z * z - beforeA)
    const lossB = depth * (1 - fraction) - (b.x * x + b.z * z - beforeB)
    if (lossA > 1e-6) travel(this, b, x * lossA, z * lossA)
    if (lossB > 1e-6) travel(this, a, -x * lossB, -z * lossB)
  }
  drive(p, dir, dt) {
    const move = Math.hypot(dir.x, dir.z)
    if (move > 0.1 && !p.stun && !p.dash && !p.spin && !p.swing) face(p, Math.atan2(dir.x, dir.z), dt)
    const pace = ((p.stun || p.dash ? 0 : p.pace) * (p.spin ? 0.38 : p.swing ? 0.8 : 1)) / Math.max(1, move)
    const f = 1 - Math.exp(-17 * dt)
    p.vx += (dir.x * pace - p.vx) * f
    p.vz += (dir.z * pace - p.vz) * f
    const step = p.dash ? 9.7 : p.swing > 0 && p.swing < 0.43 ? 1.06 : 0
    travel(this, p, dt * (p.vx + p.kx + step * Math.sin(p.yaw)), dt * (p.vz + p.kz + step * Math.cos(p.yaw)))
    const flying = p.flight && !p.flight.landed
    if (flying && !p.flight.bounced) {
      // Rebound on a screen, the counter or the far edge of the aisle.
      if (Math.abs(p.x - p.x0) < Math.abs(dt * p.kx) * 0.5) p.kx *= -0.23
      if (Math.abs(p.z - p.z0) < Math.abs(dt * p.kz) * 0.5) p.kz *= -0.23
    }
    const drag = Math.exp(-(flying ? (p.flight.heavy ? 0.95 : 2.05) : 10) * dt)
    p.kx *= drag
    p.kz *= drag
  }
  rival(p) {
    const still = { x: 0, z: 0 }
    if (p.delay || p.stun || p.dash) return still
    if (atReader(p) && (!this.payer || this.payer === p)) return towards(p, desk)
    let goal = desk
    const occupant = this.payer
    const range = dist(p, desk)
    const r = this.random
    if (p.z > -3.18 && Math.abs(p.x) > 1.9) goal = { x: Math.sign(p.x) * 1.53, z: -2.85 }
    else if (p.retreat) goal = { x: p.turn * 1.8, z: -5.55 }
    else if (occupant && occupant !== p) goal = occupant
    else if (range > 2.5 && p.id === 'dad' && dist(p, this.p) < 1.6 && this.p.z < p.z) goal = this.p
    else if (range > 1.8 && range < 4.5) goal = { x: Math.sin(this.time * 2 + p.index) * 0.76, z: desk.z }
    const target =
      occupant && occupant !== p && dist(p, occupant) < 1.24
        ? occupant
        : this.cast.find((o) => o !== p && !o.stun && o.z < p.z + 0.05 && dist(p, o) < 0.88)
    if (!p.retreat && !p.swing) {
      if (target && !p.cd && !target.immune) {
        this.swat(p, target)
        p.turn = r() > 0.5 ? 1 : -1
        p.retreat = 0.67 + r() * 0.64
      } else if (!p.charge && range > 1.38 && range < 4.3 && !p.cd && goal !== this.p) {
        this.dash(p, towards(p, desk))
      }
    }
    if (p.swing) return still
    if (dist(p, goal) < 0.07) return still
    const dir = towards(p, goal)
    if (range > 1.2 && !p.retreat) {
      for (const o of this.cast) {
        if (o === p || o === goal || dist(p, o) > 0.95) continue
        dir.x += Math.sign(p.x - o.x || p.turn) * 0.47
      }
    }
    return dir
  }
  control(input) {
    const p = this.p
    const dir = { x: input.x || 0, z: input.z || 0 }
    // Holding forward in the last few steps funnels the card toward the slot.
    // Lateral steering always takes priority.
    if (input.attack && dir.z < -0.55 && Math.abs(dir.x) < 0.11 && p.z < -4.65 && Math.abs(p.x) < 1.05) {
      dir.x = clamp(-p.x * 1.5, -1, 1)
      dir.z = -clamp((p.z - desk.z) * 1.55, 0.1, 1)
    }
    if (input.spin) this.spin()
    if (input.dash) {
      const aim = Math.hypot(dir.x, dir.z) > 0.1 ? dir : towards(p, desk)
      // Against the edge a shoulder check sweeps the front of the register.
      if (atReader(p) && aim.z <= 0 && Math.abs(aim.x) < 0.4) {
        const nearest = this.agents.filter((o) => !o.stun).sort((a, b) => dist(p, a) - dist(p, b))[0]
        const side = nearest ? Math.sign(nearest.x - p.x) || 1 : 1
        this.dash(p, { x: side, z: -0.16 })
      } else this.dash(p, aim)
    }
    if (input.attack && !atReader(p) && !p.swing && !p.cd) {
      const target = this.agents
        .filter((o) => dist(p, o) < 1.31 && !o.stun)
        .sort((a, b) => dist(p, a) - dist(p, b))[0]
      this.swat(p, target)
    }
    if (!p.stun && input.attack && !p.spin && !p.dash && atReader(p) && Math.abs(dir.x) < 0.3 && dir.z <= 0)
      return dist(p, desk) > 0.025 ? towards(p, desk) : { x: 0, z: 0 }
    return dir
  }
  settle(dt, input) {
    const eligible = (p) =>
      atReader(p) && !p.stun && !p.spin && !p.dash && !p.swing && (p !== this.p || input.attack)
    this.payer = this.cast.filter(eligible).sort((a, b) => dist(a, desk) - dist(b, desk))[0] || null
    for (const p of this.cast) {
      if (p !== this.payer) {
        p.reach = Math.max(0, p.reach - dt * 7)
        continue
      }
      face(p, Math.PI, dt)
      p.reach = Math.min(1, p.reach + dt * 5.6)
      if (p.reach === 1) {
        p.pay = Math.min(1, p.pay + dt / (p === this.p ? 3.55 : 3.3))
        if (p.pay >= 1) return this.finish(p)
      }
    }
    if (this.time >= limit) this.finish(this.leader)
  }
  finish(p) {
    if (this.ended) return
    this.winner = p.id
    this.emit('end', p.id)
  }
  update(dt, input = {}) {
    if (this.ended) return
    this.time = Math.min(limit, this.time + dt)
    if (this.reactionAt && this.time >= this.reactionAt) {
      this.reactionAt = 0
      const line =
        this.stats.tables > 1
          ? ['桌子要另外算喔！', 'We charge extra for the tables!']
          : ['那鍋佛跳牆真的跳了！', 'Even the soup is doing backflips!']
      this.emit('say', { id: 'cashier', line })
      this.nextLine = this.time + 1.85
    }
    for (const p of this.cast) {
      p.x0 = p.x
      p.z0 = p.z
      for (const k of ['charge', 'spinCD', 'dash', 'spin', 'stun', 'immune', 'cd', 'retreat', 'delay'])
        p[k] = Math.max(0, p[k] - dt)
      advanceFlight(p, dt, this.emit)
      if (p.swing) {
        p.swing += dt / 0.46
        if (p.swing >= 1) p.swing = 0
      }
    }
    for (const p of this.cast) this.drive(p, p === this.p ? this.control(input) : this.rival(p), dt)
    for (const p of this.cast) {
      const skill =
        p.spin && p.spin < 0.48 ? 'spin' : p.dash ? 'dash' : p.swing > 0.29 && p.swing < 0.58 ? 'strike' : ''
      if (!skill) continue
      for (const o of this.cast) {
        if (p === o || dist(p, o) > (skill === 'spin' ? 1.88 : skill === 'dash' ? 0.82 : 1.26)) continue
        if (skill === 'spin' || Math.cos(angle(p, o) - p.yaw) > (skill === 'dash' ? -0.1 : 0.14))
          this.hit(p, o, skill)
      }
    }
    for (let pass = 0; pass < 10; pass++) {
      for (let i = 1; i < this.cast.length; i++)
        for (let j = 0; j < i; j++) this.separate(this.cast[i], this.cast[j])
    }
    for (const p of this.cast) {
      const moved = Math.hypot(p.x - p.x0, p.z - p.z0)
      p.speed = Math.min(6, moved / dt)
      if (p === this.p) this.stats.meters += moved
    }
    this.settle(dt, input)
  }
}
