import { opponents, validLevel } from './roster.js'
// All distances are metres. The simulation uses a fixed step independently of rendering.
export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))
export const distance = (a, b) => Math.hypot(b.x - a.x, b.z - a.z)
export const phaseAt = (t) => (t < 20 ? 0 : t < 40 ? 1 : t < 55 ? 2 : 3)
export const specials = ['kid', 'palm', 'shake', 'threat', 'family']
// contact time, duration, reach at impact, stamina cost, advance speed
const moves = {
  attack: [0.235, 0.53, 1.24, 13, 1.25],
  heavy: [0.33, 0.79, 1.37, 28, 1.8],
  palm: [0.52, 1.16, 1.53, 24, 1],
  shake: [0.73, 1.1, 1.39, 24, 0.74],
  kid: [0.97, 1.44, 1.7, 24, 0.85],
  threat: [0.68, 1.1, 2.45, 22, 0],
  family: [1.19, 1.72, 2.42, 0, 1.6],
}
export const beatTimes = [0.43, 0.89, 1.35, 1.81, 2.27]
export function seeded(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
function fighter(id) {
  return {
    id,
    x: id ? 0.69 : -0.69,
    z: 0,
    vx: 0,
    vz: 0,
    kx: 0,
    kz: 0,
    fx: id ? -1 : 1,
    fz: 0,
    stamina: 100,
    meter: 0,
    action: 'idle',
    age: 0,
    duration: 0,
    contact: 0,
    used: false,
    cool: 0,
    chain: 0,
    chainTime: 0,
    slipper: true,
    exposed: 0,
    tired: 0,
    combo: 0,
    parries: 0,
    passes: 0,
    dodges: 0,
    blocks: 0,
    buffer: 0,
  }
}
function set(a, action, duration = 0, contact = 0) {
  Object.assign(a, { action, duration, contact, age: 0, used: false })
}
const free = (a) => ['idle', 'walk', 'guard'].includes(a.action)
const pre = (a) => a.contact && !a.used
const award = (a, n) => {
  a.meter = Math.min(100, a.meter + n)
}
const push = (a, b, force) => {
  b.kx = a.fx * force
  b.kz = a.fz * force
}
const spend = (a, n) => {
  if (a.stamina < n) return false
  a.stamina -= n
  a.tired = 0.64
  return true
}
export class Fight {
  constructor(level = 0, rand = Math.random) {
    this.p = [fighter(0), fighter(1)]
    this.t = this.phase = this.owner = 0
    this.level = validLevel(level)
    this.opponent = opponents[this.level]
    this.rand = rand
    this.events = []
    this.tug = null
    this.slow = 0
    this.ai = { next: 0.6, watch: null, bait: 0, plan: 'circle', side: 1, mood: 'smile', change: 2 }
    this.hitTime = -5
    this.table = -5
    this.sofa = -5
    this.done = false
  }
  emit(type, id, extra = {}) {
    this.events.push({ type, id, t: this.t, ...extra })
  }
  face() {
    const [a, b] = this.p
    const d = distance(a, b)
    if (d < 0.001) return
    a.fx = (b.x - a.x) / d
    a.fz = (b.z - a.z) / d
    b.fx = -a.fx
    b.fz = -a.fz
  }
  move(a, input, dt) {
    const { x = 0, z = 0 } = input
    const length = Math.hypot(x, z)
    const active = free(a)
    const pace = (a.id === this.owner ? 2.18 : 1.46) * (1 + this.phase * 0.1)
    const speed =
      (active ? (a.action === 'guard' ? 0.53 : pace) : a.action === 'charge' ? 0.87 : 0) / Math.max(1, length)
    const ease = 1 - Math.exp(-dt * 19)
    a.vx += (x * speed - a.vx) * ease
    a.vz += (z * speed - a.vz) * ease
    if (active && a.action !== 'guard') a.action = length > 0.1 ? 'walk' : 'idle'
    const reach = pre(a) && distance(...this.p) > 1.02 ? moves[a.action][4] : 0
    a.x += (a.vx + a.kx + reach * a.fx) * dt
    a.z += (a.vz + a.kz + reach * a.fz) * dt
    const drag = Math.exp(-dt * (a.action === 'dodge' ? 6 : 5))
    a.kx *= drag
    a.kz *= drag
  }
  walls(a) {
    if (a.z < -1.93 && Math.abs(a.x) < 1.49 && this.sofa + 0.55 < this.t) {
      this.sofa = this.t
      a.kz = 5.7
      this.emit('sofa', a.id)
    }
    a.x = clamp(a.x, -3.35, 3.35)
    a.z = clamp(a.z, -1.96, 1.7)
    const dx = a.x - clamp(a.x, -0.825, 0.825)
    const dz = a.z - clamp(a.z, -1.9, -1.14)
    const d = Math.hypot(dx, dz)
    if (d < 0.26) {
      const approach = -((a.vx + a.kx) * dx + (a.vz + a.kz) * dz) / Math.max(0.01, d)
      if (approach > 1.04 && this.table + 0.95 < this.t) {
        this.table = this.t
        this.emit('table', a.id)
      }
      if (d < 0.001) a.z = -0.88
      else {
        a.x += dx * (0.26 / d - 1)
        a.z += dz * (0.26 / d - 1)
      }
    }
  }
  separate() {
    const [a, b] = this.p
    for (let i = 0; i < 3; i++) {
      const overlap = (0.79 - distance(a, b)) / 2
      if (overlap > 0) {
        a.x -= a.fx * overlap
        a.z -= a.fz * overlap
        b.x += a.fx * overlap
        b.z += a.fz * overlap
      }
      this.p.forEach((p) => this.walls(p))
      if (distance(a, b) > 0.788) break
    }
  }
  start(a, name) {
    const [contact, duration, , cost] = moves[name]
    if (!spend(a, cost)) {
      if (a.action === 'charge') set(a, 'idle')
      this.emit('tired', a.id)
      return
    }
    const rate = specials.includes(name) ? 1 : 1 + 0.085 * this.phase
    set(a, name, duration / rate, contact / rate)
    if (name === 'family') a.meter = 0
    else if (specials.includes(name)) a.cool = 6.4
    this.emit(name, a.id)
  }
  act(a, i, dt) {
    a.age += dt
    for (const k of ['tired', 'cool', 'chainTime', 'exposed', 'buffer']) a[k] = Math.max(0, a[k] - dt)
    if (!a.chainTime) a.chain = 0
    if (a.duration && a.age >= a.duration) set(a, 'idle')
    if (a.action === 'guard' && !i.guard && a.age >= 0.135) set(a, 'idle')
    if (a.action !== 'guard' && a.action !== 'charge' && !a.tired) a.stamina = Math.min(100, a.stamina + dt * 21)
    if (a.action === 'charge') {
      if (i.release || a.age > 1.45) this.start(a, a.age >= 0.42 && a.stamina >= 28 ? 'heavy' : 'attack')
      else if (!i.dodge && !i.feint && !i.guard) return
      else set(a, 'idle')
    }
    if (!free(a)) {
      if (i.press && a.duration - a.age < 0.15) a.buffer = 0.16
      return
    }
    if (i.dodge && spend(a, 22)) {
      let dx = i.x || 0,
        dz = i.z || 0
      if (Math.hypot(dx, dz) < 0.1) {
        dx = -a.fx
        dz = -a.fz
      }
      const dash = 8.3 / Math.hypot(dx, dz)
      a.kx = dx * dash
      a.kz = dz * dash
      set(a, 'dodge', 0.48)
      this.emit('dodge', a.id)
      if (a.slipper && this.rand() < 0.36) {
        a.slipper = false
        this.emit('slipper', a.id)
      }
    } else if (i.ultimate && a.meter === 100) this.start(a, 'family')
    else if (i.special && !a.cool) {
      const direction = (i.x || 0) * a.fx + (i.z || 0) * a.fz
      this.start(
        a,
        direction < -0.38 ? 'threat' : direction > 0.38 ? 'shake' : this.owner === a.id ? 'kid' : 'palm',
      )
    } else if (i.feint && spend(a, 8)) {
      set(a, 'feint', 0.28)
      this.emit('feint', a.id)
      const b = this.p[1 - a.id]
      if (['guard', 'charge'].includes(b.action) && distance(a, b) < 1.95) {
        set(b, 'stun', 0.64)
        b.exposed = 0.85
        this.emit('fooled', a.id)
      }
    } else if ((i.press || a.buffer) && a.stamina >= 13) {
      a.buffer = 0
      if (i.release || !i.press) this.start(a, 'attack')
      else {
        set(a, 'charge')
        this.emit('charge', a.id)
      }
    } else if (i.guard && a.stamina > 0 && !a.exposed) {
      if (a.action !== 'guard') set(a, 'guard')
      a.stamina = Math.max(0, a.stamina - dt * 16)
      a.tired = 0.3
      if (!a.stamina) set(a, 'stun', 0.55)
    } else if (i.press) this.emit('tired', a.id)
  }
  counter(b, type) {
    b.chainTime = 5
    b.combo = Math.max(b.combo, ++b.chain)
    award(b, { block: 18, parry: 39, evade: 24 }[type])
    this.emit(type, b.id, { combo: b.chain })
    this.hitTime = this.t
  }
  impact(a, b) {
    const name = a.action
    a.used = true
    const dist = distance(a, b)
    if (b.action === 'dodge' && b.age < 0.355 && dist < moves[name][2] + 1.45) {
      this.counter(b, 'evade')
      b.dodges++
      return
    }
    if (dist > moves[name][2]) {
      this.emit('miss', a.id)
      return
    }
    const guarding = b.action === 'guard'
    if (guarding && b.age <= 0.14 && name !== 'threat') {
      this.owner = a.id
      set(b, 'parry', 0.52)
      b.parries++
      set(a, 'stun', 0.77)
      push(b, a, 4.8)
      this.slow = 0.26
      this.counter(b, 'parry')
      return
    }
    if (name === 'threat') {
      if (guarding) {
        b.blocks++
        this.counter(b, 'block')
        return
      }
      set(b, 'stun', 1.43)
      award(a, 12)
      this.emit('awkward', b.id)
      return
    }
    if (!specials.includes(name) && pre(b) && ['attack', 'heavy'].includes(b.action) && b.contact - b.age < 0.19) {
      this.tug = { age: 0, points: [0, 0], seen: [-1, -1], beats: [] }
      for (const p of this.p) {
        set(p, 'tug')
        p.vx = p.vz = p.kx = p.kz = 0
      }
      this.emit('tug', this.owner)
      return
    }
    const breaker = ['heavy', 'shake', 'family', 'kid'].includes(name)
    if (guarding && !breaker) {
      b.stamina = Math.max(0, b.stamina - 8)
      if (!b.stamina) set(b, 'stun', 0.55)
      b.blocks++
      this.counter(b, 'block')
      push(b, a, 2.65)
      set(a, 'stun', 0.39)
      return
    }
    // An empty-handed shove buys distance. Only a hand carrying the envelope can pass it.
    const pass = this.owner === a.id
    if (pass) {
      this.owner = b.id
      a.passes++
      b.chain = 0
    }
    const force = { palm: 9.5, family: 7, heavy: 5.5, kid: 3.5, shake: 2.6, attack: 2.1 }[name]
    push(a, b, force)
    set(b, 'stun', name === 'palm' ? 0.85 : breaker ? 0.68 : 0.46)
    this.emit(pass ? 'hit' : 'push', a.id, { move: name, broken: guarding })
    this.hitTime = this.t
    this.slow = name === 'attack' ? 0.055 : 0.135
  }
  pull(inputs, dt) {
    const tug = this.tug
    tug.age += dt
    this.p.forEach((p) => {
      p.age = tug.age
    })
    beatTimes.forEach((at, k) => {
      if (tug.age >= at && !tug.beats[k]) {
        tug.beats[k] = true
        this.emit('beat', this.owner)
        if (!inputs[1] && this.rand() < [0.37, 0.54, 0.69, 0.85][this.level]) tug.points[1]++
      }
      for (let i = 0; i < 2; i++) {
        if (!inputs[i]?.press || Math.abs(tug.age - at) > 0.155 || tug.seen[i] === k) continue
        tug.seen[i] = k
        tug.points[i]++
        this.emit('pull', i)
      }
    })
    if (tug.age < 2.58) return
    const id = tug.points[0] === tug.points[1] ? 1 - this.owner : Number(tug.points[1] > tug.points[0])
    const a = this.p[id],
      b = this.p[1 - id]
    if (this.owner === id) a.passes++
    this.owner = b.id
    this.tug = null
    set(a, 'parry', 0.4)
    set(b, 'stun', 0.74)
    award(a, 30)
    push(a, b, 6.2)
    this.slow = 0.18
    this.emit('tugWin', id)
    this.hitTime = this.t
  }
  decide() {
    const {
      t,
      level: l,
      rand: r,
      ai,
      p: [b, a],
      phase,
    } = this
    const d = distance(a, b),
      own = this.owner === 1
    const i = {}
    const tactics = this.opponent.style
    // More experienced relatives keep their distance once the clock
    // turns red. Re-evaluate on possession changes, never on each frame.
    if (phase === 3 && ai.lastOwner !== this.owner) {
      ai.lastOwner = this.owner
      ai.focus = tactics.focus > 0 && r() < tactics.focus
      if (ai.focus) {
        ai.bait = 0
        ai.next = Math.min(ai.next, t + 0.24)
        ai.hold = 0
      }
    }
    a.leaving = ai.bait > t && d < 2 && a.action === 'walk'
    a.mood = ai.mood
    if (t >= ai.change) {
      ai.change = t + 1.7 + r() * 2.4
      ai.plan = r() < tactics.bait ? 'bait' : r() < tactics.rush ? 'rush' : 'circle'
      ai.side = r() < 0.5 ? -1 : 1
      ai.mood = a.meter >= 88 ? 'angry' : this.t >= 40 ? 'panic' : ai.plan === 'bait' ? 'smug' : 'smile'
      if (ai.plan === 'bait' && !ai.focus) ai.bait = t + 0.74
    }
    if (a.action === 'charge') return { release: a.age >= ai.wind }
    if (!free(a)) return i
    const stride = own ? (d > 1.07 ? 1 : 0) : d < 1.17 ? -0.49 : d > 2.27 ? 0.65 : 0
    const sign = ai.focus && !own ? (d < 2.14 ? -0.86 : 0) : ai.bait > t && d < 2 ? -0.79 : stride
    const lateral = ai.plan === 'circle' && d > 1.1 ? ai.side * tactics.circle : 0
    i.x = a.fx * sign - a.fz * lateral
    i.z = a.fz * sign + a.fx * lateral
    if (Math.abs(a.z) > 1.34) i.z = -Math.sign(a.z) * 0.6
    if (Math.abs(a.x) > 2.92) i.x = -Math.sign(a.x) * 0.7
    // Walk around the two front corners of the tea table.
    if (a.z < -0.85 && Math.abs(a.x) > 1 && Math.sign(i.x) !== Math.sign(a.x)) i.z = 1
    if (b.action === 'feint' && b.age > 0.12 && ai.seen !== 'feint') {
      ai.seen = 'feint'
      if (r() > 0.1 + l * 0.17) {
        ai.next = t + 0.78
        ai.caught = t + 0.68
        ai.hold = 0
      }
    }
    if (ai.caught > t) return i
    if (ai.hold > t) i.guard = true
    const threat = pre(b) || b.action === 'charge'
    if (!threat && b.action !== 'feint') ai.seen = ''
    if (threat && ai.seen !== b.action && d < 2.75) {
      ai.seen = b.action
      ai.react = t + [0.185, 0.142, 0.103, 0.065][l] + r() * 0.075
      ai.defend = r() < [0.39, 0.62, 0.77, 0.89][l]
      ai.waitForParry = tactics.parry > 0 && !own && b.action !== 'charge' && r() < tactics.parry
    }
    if (threat && d < 2.4 && ai.defend && t >= ai.react && !a.exposed) {
      const eta = b.contact - b.age
      if (ai.waitForParry && eta > 0.105) return i
      if (b.action === 'charge' && b.age < 0.39) {
        ai.hold = t + 0.53
        i.guard = true
      } else if (eta < 0.27 && eta > 0) {
        if (
          r() < (b.action === 'heavy' || specials.includes(b.action) ? 0.5 : 0.13) + 0.05 * l &&
          a.stamina >= 22
        ) {
          i.dodge = true
          i.x = -a.fx
          i.z = -a.fz
        } else if (eta < 0.13 || r() > 0.33 + l * 0.14) {
          ai.hold = t + 0.36
          i.guard = true
        } else return i
        ai.defend = false
      }
      return i
    }
    if (ai.focus && !own) return i
    if (t < ai.next || i.guard || a.stamina < 13 || ai.bait > t) return i
    const close = d < 1.34
    if (ai.focus) {
      // Let the last action land before the bell. Avoid winding up
      // the family move or stopping to talk with no time to follow up.
      if (t > 59.1 || (b.action === 'stun' && b.duration - b.age > 0.26)) {
        if (d < 1.32) i.press = i.release = true
        return i
      }
      if (close && (b.action === 'guard' || b.action === 'charge') && a.stamina >= 22 && !b.exposed && t < 58.97) {
        ai.next = t + 0.32
        return { feint: true }
      }
    }
    if (a.meter === 100 && d < 2.15 && (!ai.focus || t < 58.6) && (own || phase >= 2)) i.ultimate = true
    else if ((!ai.focus || t < 58) && !a.cool && a.stamina >= 25 && d < 1.8 && r() < 0.2 + 0.1 * phase) {
      i.special = true
      // Signature moves use ordinary inputs. They can still be dodged
      // or parried and share the same cooldown as the player's moves.
      const favorite = tactics.signature
      const ready = favorite === 'threat' || (own ? favorite !== 'palm' : favorite === 'palm')
      const mode =
        ready && r() < 0.71
          ? favorite === 'threat'
            ? -1
            : favorite === 'shake'
              ? 1
              : 0
          : r() < 0.52
            ? 0
            : own && r() < 0.5
              ? 1
              : -1
      i.x = a.fx * mode
      i.z = a.fz * mode
    } else if (close && own) {
      if (r() < (b.action === 'guard' && l > 0 ? 0.34 + tactics.feint : tactics.feint) && this.t < 58)
        i.feint = true
      else {
        i.press = true
        ai.wind =
          a.stamina >= 28 && ((l > 0 && b.action === 'guard') || r() < tactics.heavy) ? 0.45 + r() * 0.25 : 0.04
      }
    } else if (close && !own) {
      if (r() < 0.48) ai.hold = t + 0.33 + r() * 0.27
      else if (r() < 0.55) {
        i.press = i.release = true
      } else i.dodge = true
    } else return i
    ai.next = t + ((0.88 + r() * 0.98) * [1.18, 0.93, 0.75, 0.59][l]) / (1 + 0.16 * phase)
    // Don't waste a successful feint by waiting through the opening.
    if (l > 0 && i.feint) ai.next = Math.min(ai.next, t + 0.32 + r() * (l === 1 ? 0.19 : 0.08))
    return i
  }
  // Optional second controller lets tests drive exact timing without touching hit logic.
  step(dt, human = {}, opponent) {
    if (this.done) return
    const phase = this.phase
    this.t = Math.min(60, this.t + dt)
    this.phase = phaseAt(this.t)
    if (phase !== this.phase) this.emit('phase', this.phase)
    this.slow = Math.max(0, this.slow - dt)
    const motion = this.slow > 0 ? dt * 0.3 : dt
    if (this.tug) this.pull([human, opponent], motion)
    else {
      this.face()
      const inputs = [human, opponent ?? this.decide()]
      this.p.forEach((a, i) => this.act(a, inputs[i], motion))
      this.p.forEach((a, i) => this.move(a, inputs[i], motion))
      this.separate()
      this.face()
      const first = this.owner
      for (const i of [first, 1 - first]) {
        const a = this.p[i]
        if (pre(a) && a.age >= a.contact) this.impact(a, this.p[1 - i])
      }
    }
    if (this.t >= 60) {
      this.done = true
      this.emit('end', 1 - this.owner)
    }
  }
}
