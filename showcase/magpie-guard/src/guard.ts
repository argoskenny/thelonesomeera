import { Vector3 } from 'three'
import { ReturnPath, blocked } from './returnPath.ts'
import { bodyHeight, Flight, Controls, wrap, damp } from './flight.ts'
import { clamp, floorAt, smooth } from './terrain.ts'
import { paths, walkway } from './walkways.ts'

export const perch = new Vector3(-4.05, 3.56 + bodyHeight, 4.96)
export const nest = new Vector3(-4.39, 3.56, 5.03)
export const length = 90,
  boundary = 12.6,
  close = 2.38
export type Type = 'walker' | 'student' | 'runner' | 'umbrella'
export const typeName: Record<Type, string> = {
  walker: '散步客',
  student: '背包客',
  runner: '慢跑者',
  umbrella: '撐傘客',
}
export interface Actor {
  show(on: boolean): void
  move(
    p: Vector3,
    yaw: number,
    dt: number,
    speed: number,
    fright: number,
    shield: number,
    head: Vector3,
    reaction: number,
  ): void
}
export type Cue =
  | 'slap'
  | 'canopy'
  | 'approach'
  | 'warn'
  | 'disturb'
  | 'dive'
  | 'call'
  | 'land'
  | 'wing'
  | 'start'
  | 'win'
  | 'fail'
  | 'return'
  | 'water'
type Signal = (cue: Cue, v?: Vector3, visitor?: Visitor) => void
// Protect the crown, crouch, startled hop, sprint. Delays match the pedestrian's foot contacts.
export const reactions = [
  { name: '抱頭', wait: 0.68, ramp: 0.42, pace: 3.97 },
  { name: '蹲低', wait: 1.13, ramp: 0.46, pace: 4.33 },
  { name: '嚇跳', wait: 0.53, ramp: 0.31, pace: 4.63 },
  { name: '狂奔', wait: 0.15, ramp: 0.27, pace: 5.56 },
] as const
const responses = [0, 1, 3, 2, 1, 0, 2, 3, 0, 3, 1, 2, 3, 1, 0, 2]
const v = () => new Vector3()
const area = (p: Vector3) => Math.hypot(p.x - nest.x, p.z - nest.z)
const tmp = v(),
  ray = v(),
  spare = v()
const segment = v(),
  probe = v(),
  destination = v(),
  direction = v()
function arcHeight(p: Flight) {
  return Math.max(p.airborne ? 0.39 : 0.78, 0.64 + Math.max(0, 1.4 - p.pos.y) * 0.22)
}
// The timed round is staged once. Practice keeps a rolling queue so
// replacements first appear beyond the camera's fade range.
const practiceStep = 6.2
const practiceLead = practiceStep * 21
const poolLimit = 48
const remote = (a: Vector3, b: Vector3) => Math.hypot(a.x - b.x, a.z - b.z) > 79
const pattern: Type[] = [
  'student',
  'walker',
  'runner',
  'walker',
  'umbrella',
  'student',
  'runner',
  'walker',
  'umbrella',
  'runner',
  'student',
  'umbrella',
  'walker',
  'runner',
  'student',
  'walker',
  'umbrella',
  'runner',
  'student',
  'umbrella',
  'runner',
  'walker',
  'student',
  'runner',
  'umbrella',
]
export class Visitor {
  active = false
  head = v()
  pos = v()
  lastHead = v()
  dir = v()
  origin = v()
  depart = v()
  phase: 'arrive' | 'wait' | 'flee' | 'pass' = 'arrive'
  age = 0
  ztime = 0
  fright = 0
  reaction = 0
  incoming = 0
  shield = 0
  held = 0
  radius = 99
  yaw = 0
  delay = 0
  speed = 0
  stride = 0
  marked = false
  serial = -1
  atGate = false
  entry = 0
  curve = 0
  private lane = 0
  private side = 1
  private leadSpeed = 0
  private inset = 0
  private walked = -1
  model?: Actor
  id: number
  type: Type
  constructor(id: number, type: Type) {
    this.id = id
    this.type = type
  }
  get facing() {
    return this.dir
  }
  get targetable() {
    return this.active && this.marked && (this.phase === 'arrive' || this.phase === 'wait')
  }
  get urgent() {
    return this.phase === 'wait'
      ? Math.max(0, this.delay - this.ztime)
      : Math.max(0, this.radius - close) / this.stride + this.delay
  }
  get cover() {
    return this.shield > 0.48
  }
  exit(startled: boolean, reaction = 0) {
    this.reaction = reaction
    this.incoming = this.yaw
    this.phase = startled ? 'flee' : 'pass'
    this.ztime = 0
    this.fright = startled ? 1 : 0
    this.depart.copy(this.pos).sub(nest)
    this.depart.y = 0
    this.depart.normalize().applyAxisAngle(up, (this.id % 2 ? 1 : -1) * 0.215)
    this.depart.lerp(tmp.copy(this.origin).sub(this.pos).setY(0).normalize(), 0.86).normalize()
    this.dir.copy(this.depart)
    if (startled) this.speed = 0
    this.held = 0
  }
  dispose() {
    this.active = false
    this.model?.show(false)
  }
  // Negative age is the actual approach from the park's perimeter. Age
  // zero is the original start of the lawn approach, not model creation.
  private approach(age: number, out: Vector3) {
    const d = -age * this.leadSpeed - this.inset
    if (d >= 0) return walkway(this.lane, this.serial).at(d, this.side, out)
    return out.copy(this.origin).lerp(tmp.copy(nest).setY(0), -d / area(this.origin))
  }
  spawn(
    serial: number,
    lane: number,
    skip: number,
    make?: (id: number, t: Type) => Actor,
    lead = 0,
    observer?: Vector3,
  ) {
    this.serial = serial
    this.reaction = this.incoming = 0
    this.active = true
    this.phase = 'arrive'
    this.marked = false
    this.atGate = false
    this.shield = this.fright = this.ztime = this.entry = this.held = 0
    this.lane = lane
    this.side = serial % 2 ? 1 : -1
    this.age = -lead
    this.walked = -1
    this.stride =
      (this.type === 'runner'
        ? 1.94
        : this.type === 'student'
          ? 1.16
          : this.type === 'umbrella'
            ? 0.98
            : 1.04) *
      (1 + Math.min(0.21, serial * 0.009))
    this.delay = this.type === 'runner' ? 1.55 : 2.08
    const [x, z, bias] = paths[lane]
    this.origin.set(x, 0, z)
    this.inset = skip * area(this.origin)
    this.leadSpeed = this.stride
    this.approach(this.age, this.pos)
    if (observer && lead > 0 && !remote(observer, this.pos)) {
      // The player may be watching this entrance. Start on the more
      // distant of two opposite perimeter arcs, preserving the gate time.
      this.leadSpeed = (walkway(lane, serial).length + 130 + this.inset) / lead
      this.approach(this.age, this.pos)
      if (!remote(observer, this.pos)) {
        this.side *= -1
        this.approach(this.age, this.pos)
      }
    }
    this.approach(this.age + 0.04, this.dir)
      .sub(this.pos)
      .setY(0)
      .normalize()
    this.radius = area(this.pos)
    this.yaw = Math.atan2(this.dir.x, this.dir.z)
    this.curve = bias
    this.speed = this.leadSpeed
    this.model ??= make?.(this.id, this.type)
    this.model?.show(true)
    this.pose(0)
    this.lastHead.copy(this.head)
  }
  pose(dt: number) {
    this.pos.y = floorAt(this.pos.x, this.pos.z) + 0.005
    if (this.model)
      this.model.move(
        this.pos,
        this.yaw,
        dt,
        this.speed,
        this.fright,
        this.shield,
        this.head,
        this.reaction,
      )
    else this.head.copy(this.pos).addScaledVector(up, 1.7)
  }
  step(dt: number, park: Flight['obs'] = [], observer: Vector3 = nest) {
    this.lastHead.copy(this.head)
    this.age += dt
    this.ztime += dt
    const fleeing = this.phase === 'flee'
    const leaving = fleeing || this.phase === 'pass'
    const act = reactions[this.reaction]
    this.fright = fleeing ? Math.max(0, 1 - this.ztime / 2.15) : 0
    this.held = Math.max(0, this.held - dt)
    let pace = this.stride
    if (this.age < 0) {
      this.approach(this.age, this.dir).sub(this.pos).setY(0).normalize()
      pace = this.leadSpeed
    } else if (this.phase === 'arrive') {
      this.dir.copy(nest).sub(this.pos).setY(0).normalize()
      this.dir.applyAxisAngle(up, this.curve * 0.15 * Math.sin(this.age * 0.88 + this.id))
      pace *= 0.13 + 0.87 * smooth(close, close + 1.08, this.radius)
    } else if (this.phase === 'wait') {
      pace = 0
    } else {
      if (fleeing && this.ztime < 2.95) {
        // Plant the feet for the first reaction. The shoulders turn just before the sprint.
        const turn = smooth(Math.max(0.08, act.wait - 0.2), act.wait + act.ramp * 0.86, this.ztime)
        const side = this.id % 2 ? -1 : 1
        let swing = wrap(Math.atan2(this.depart.x, this.depart.z) - this.incoming)
        if (Math.abs(swing) > 2.86) swing = Math.abs(swing) * side
        const veer = 0.13 * Math.sin(9.5 * this.ztime) * Math.max(0, 1 - this.ztime / 2.4)
        this.yaw = this.incoming + swing * turn + veer * turn
        this.dir.set(Math.sin(this.yaw), 0, Math.cos(this.yaw))
        pace = act.pace * smooth(act.wait, act.wait + act.ramp, this.ztime)
        pace *= 1 - 0.29 * smooth(1.6, 3.45, this.ztime)
        if (this.ztime > 2.25)
          this.dir.lerp(this.depart, smooth(2.25, 2.95, this.ztime)).normalize()
      } else
        pace = fleeing
          ? act.pace * (1 - 0.29 * smooth(1.6, 3.45, this.ztime))
          : 1.73 * smooth(0.18, 0.63, this.ztime)
    }
    if (this.type === 'umbrella') {
      const raised =
        this.held <= 0 &&
        ((fleeing && this.ztime > act.wait + 0.67) ||
          (this.phase === 'arrive' && (((this.age - this.entry) % 4.65) + 4.65) % 4.65 < 2.5))
      this.shield = damp(this.shield, raised ? 1 : 0, 7, dt)
    }
    this.speed = damp(this.speed, pace, this.phase === 'flee' ? 15 : 8, dt)
    const step = this.speed * dt
    if (leaving) {
      // Keep the initial recoil and turn. Then return to the same gap,
      // spending any remaining step distance along the outward pavement.
      const left = Math.hypot(this.origin.x - this.pos.x, this.origin.z - this.pos.z)
      if (this.walked >= 0 || left <= step) {
        this.walked = (this.walked < 0 ? -left : this.walked) + step
        walkway(this.lane, this.serial, true)
          .at(this.walked, this.side, this.dir)
          .sub(this.pos)
          .setY(0)
          .normalize()
      } else if (!fleeing || this.ztime > 1.42 || left < 1.3) {
        this.dir.copy(this.origin).sub(this.pos).setY(0).normalize()
      }
    }
    this.yaw += wrap(Math.atan2(this.dir.x, this.dir.z) - this.yaw) * (1 - Math.exp(-dt * 9))
    this.pos.addScaledVector(this.dir, step)
    // Keep people clear of trunks, lamp posts and benches along the way out.
    for (const o of park) {
      const x = this.pos.x - o.x,
        z = this.pos.z - o.z,
        r = o.r + 0.42
      if (o.bottom > 1.95 || o.top < 0.24 || Math.abs(x) > r || Math.abs(z) > r) continue
      const distance = Math.hypot(x, z)
      if (distance >= r || distance < 0.001) continue
      this.pos.x += x * (r / distance - 1)
      this.pos.z += z * (r / distance - 1)
      if (fleeing || this.phase === 'pass') {
        // Continue past a post on the open side rather than trying to walk through it.
        const s = this.dir.z * x - this.dir.x * z > 0 ? 1 : -1
        this.depart.set((x - s * z * 3.2) / distance, 0, (z + s * x * 3.2) / distance).normalize()
        this.dir.copy(this.depart)
        this.incoming = this.yaw
      }
    }
    this.radius = area(this.pos)
    if (this.phase === 'arrive' && this.radius <= close + 0.02) {
      this.phase = 'wait'
      this.ztime = 0
    }
    if (leaving && this.radius > 65 && remote(observer, this.pos)) {
      this.dispose()
      return
    }
    this.pose(dt)
  }
}
const up = new Vector3(0, 1, 0)
export type Action = 'perch' | 'free' | 'dive' | 'rise' | 'home'
export class Guard {
  visitors: Visitor[] = []
  time = 0
  score = 0
  taps = 0
  combo = 0
  best = 0
  behind = 0
  saves = 3
  blocked = 0
  fled = 0
  practice = false
  result: '' | 'win' | 'fail' = ''
  next = 0
  count = 0
  last = -12
  hint = ''
  notice = 0
  cool = 0
  stun = 0
  strike = 0
  flash = 0
  bounce = 0
  homeBlink = 0
  focusTime = 0
  action: Action = 'perch'
  target: Visitor | null = null
  watched: Visitor | null = null
  victim: Visitor | null = null
  reacting: Visitor | null = null
  encounterYaw = 0
  get reactionTime() {
    return this.reacting?.ztime ?? Infinity
  }
  point = v()
  pop = ''
  added = 0
  feedback = 0
  private start = v()
  private forward = v()
  private end = v()
  private prev = v()
  private coverHeight = 0
  private arc = 0
  private duration = 1
  private clock = 0
  private returning = new ReturnPath()
  private planned = 0
  private route = 0
  private previousLane = -1
  private side = v()
  private lastFocus = -10
  positions: Vector3[] = []
  player: Flight
  input: Controls
  private send: Signal
  private make?: (index: number, kind: Type) => Actor
  constructor(
    player: Flight,
    input: Controls,
    send: Signal = () => {},
    make?: (index: number, kind: Type) => Actor,
  ) {
    this.player = player
    this.input = input
    this.send = send
    this.make = make
    for (let i = 0; i < 12; i++)
      this.visitors.push(
        new Visitor(i, (['walker', 'student', 'runner', 'umbrella'] as Type[])[i % 4]),
      )
  }
  get endTime() {
    return Math.max(0, length - this.time)
  }
  get danger() {
    let risk = 0
    for (const h of this.visitors) if (h.targetable) risk = Math.max(risk, 1 - clamp(h.urgent / 8))
    return risk
  }
  private settle() {
    const p = this.player
    this.returning.reset(perch)
    p.resetTurn()
    p.contact = false
    p.pos.copy(perch)
    p.vel.set(0, 0, 0)
    p.airborne = false
    p.pitch = p.bank = p.flap = p.roll = p.speed = p.alt = p.dive = 0
    p.heading = this.input.yaw
    p.stamina = 100
    p.sprint = false
    p.tired = false
    this.action = 'perch'
    this.strike = 0
  }
  reset(practice = false, route = 0) {
    this.route = route
    this.previousLane = -1
    for (const h of this.visitors) h.dispose()
    this.positions.length = this.added = 0
    this.point.set(0, 0, 0)
    this.time =
      this.next =
      this.score =
      this.count =
      this.taps =
      this.best =
      this.combo =
      this.blocked =
      this.behind =
      this.fled =
        0
    this.strike =
      this.stun =
      this.notice =
      this.flash =
      this.bounce =
      this.cool =
      this.feedback =
      this.homeBlink =
      this.focusTime =
        0
    this.result = ''
    this.pop = this.hint = ''
    this.last = -12
    this.lastFocus = -10
    this.saves = 3
    this.target = this.watched = this.victim = this.reacting = null
    this.practice = practice
    this.player.reset()
    this.input.clear()
    this.input.yaw = 0.247
    this.input.pitch = -0.247
    this.settle()
    this.planned = 0
    const until = practice ? practiceLead : length - 3.5
    // Reserve physical walkers now. Only their later arrivals count.
    while (this.next < until) {
      if (!this.spawn()) break
    }
    this.count = 1
  }
  private spawn() {
    const n = this.planned
    const k = pattern[n % pattern.length]
    const available = this.visitors.filter((p) => p.type === k && !p.active)
    let h = available.length
      ? available[(Math.floor(n / 3) + this.route) % available.length]
      : undefined
    if (!h) {
      // In endless practice, a player following a departing group can
      // keep its members alive. Never steal a visible model to refill.
      if (this.visitors.length >= poolLimit) return false
      h = new Visitor(this.visitors.length, k)
      this.visitors.push(h)
    }
    let lane =
      n === 0
        ? 0
        : [1, 4, 2, 3, 0, 6, 7, 5, 1, 4, 2, 0, 6, 3, 7, 5][
            (n - 1 + (n < 2 ? 0 : this.route * 3)) % 16
          ]
    if (this.previousLane === lane) lane = (lane + 3) % 8
    this.previousLane = lane
    let skip = n === 0 ? 0.512 : 0
    if (n > 0) {
      const [a, b] = paths[lane]
      const len = Math.hypot(a - nest.x, b - nest.z)
      skip = clamp(1 - (boundary + 1.5 + Math.min(2.7, n * 0.123)) / len, 0, 0.5)
    }
    h.spawn(
      n,
      lane,
      skip,
      this.make,
      this.next - this.time,
      this.time > 0 ? this.player.pos : undefined,
    )
    this.planned++
    this.next += this.practice
      ? practiceStep
      : n === 0
        ? 3.1
        : this.next < 27
          ? 5.5
          : this.next < 55
            ? 3.9
            : n % 4 === 0
              ? 1.28
              : n % 4 === 1
                ? 3.65
                : 2.55
    return true
  }
  message(s: string, d = 1.27) {
    this.notice = d
    this.hint = s
  }
  private arrival(dt: number) {
    if (this.practice && this.time + practiceLead >= this.next) {
      // Even if every model stayed in view, preserve a full walk-in
      // from the edge when a pool slot eventually becomes available.
      this.next = Math.max(this.next, this.time + practiceLead - practiceStep)
      this.spawn()
    }
    this.positions.length = 0
    for (const h of this.visitors) {
      if (!h.active) continue
      h.step(dt, this.player.obs, this.player.pos)
      if (!h.active) continue
      this.positions.push(h.pos)
      if (h.phase === 'flee' || h.phase === 'pass') continue
      if (h.age < 0) continue
      this.count = Math.max(this.count, h.serial + 1)
      if (!h.marked && h.radius <= boundary) {
        h.marked = true
        h.entry = h.age
        if (h.type === 'umbrella') h.shield = 1
        this.send('approach', h.head)
      }
      if (h.phase === 'wait') {
        if (!h.atGate) {
          h.atGate = true
          this.send('warn', h.head)
        }
        if (h.ztime >= h.delay) {
          h.exit(false)
          this.fled++
          if (!this.practice) {
            this.saves = Math.max(0, this.saves - 1)
            this.combo = 0
            this.send('disturb')
            this.homeBlink = 1
            this.message('雛鳥受驚　−1', 1.4)
          }
        }
      }
    }
  }
  get active() {
    return this.visitors.filter((h) => h.targetable).sort((a, b) => a.urgent - b.urgent)
  }
  private face(at: Vector3) {
    const d = tmp.copy(at).sub(this.player.pos)
    this.input.yaw = Math.atan2(d.x, -d.z)
    this.input.pitch = clamp(Math.atan2(d.y - 0.17, Math.hypot(d.x, d.z)), -1.28, 1.08)
  }
  private focus() {
    const choices = this.active
    if (!choices.length) {
      this.message('巢邊平靜，稍候再巡視')
      return
    }
    let idx =
      this.time - this.lastFocus < 1.8 && this.watched ? choices.indexOf(this.watched) + 1 : 0
    this.watched = choices[idx % choices.length]
    this.lastFocus = this.time
    this.focusTime = 1.45
    this.face(this.watched.head)
  }
  private choose() {
    const c = this.input,
      p = this.player
    const dx = Math.sin(c.yaw) * Math.cos(c.pitch),
      dy = Math.sin(c.pitch),
      dz = -Math.cos(c.yaw) * Math.cos(c.pitch)
    if (this.watched?.targetable && this.focusTime > 0 && !c.turned) {
      this.target = this.watched
      return
    }
    let best = Infinity
    this.target = null
    for (const h of this.visitors) {
      if (!h.targetable) continue
      const diff = tmp.copy(h.head).sub(p.pos)
      const len = diff.length()
      const dot = (diff.x * dx + diff.y * dy + diff.z * dz) / Math.max(len, 0.01)
      if (dot < 0.71 && len > 2.32) continue
      const merit = 1 - dot + len * 0.003 + (h.cover ? 0.018 : 0)
      if (merit < best) {
        this.target = h
        best = merit
      }
    }
  }
  get reach() {
    return this.target ? this.target.head.distanceTo(this.player.pos) : 100
  }
  get clear() {
    if (!this.target) return false
    const p = this.player,
      h = this.target,
      arc = arcHeight(p)
    direction.subVectors(h.head, p.pos).setY(0).normalize()
    destination
      .copy(h.head)
      .addScaledVector(h.dir, h.speed * 0.86 * (0.31 + this.reach / 15.8))
      .addScaledVector(up, bodyHeight + 0.046 + (h.cover ? 0.544 : 0))
      .addScaledVector(direction, -0.075)
    segment.copy(p.pos)
    // Bound the curved dive by short swept segments, including overhead hazards.
    for (let i = 1; i <= 16; i++) {
      const f = i / 16
      probe.lerpVectors(p.pos, destination, f)
      probe.y += arc * 4 * f * (1 - f)
      if (blocked(segment, probe, p)) return false
      segment.copy(probe)
    }
    return true
  }
  get range() {
    return 14.6
  }
  private beginDive() {
    const h = this.target,
      p = this.player
    if (!h) {
      this.focus()
      if (this.watched?.targetable) this.message('轉向路人，再按一次巴頭', 1)
      return
    }
    if (this.reach > this.range) {
      this.message('再靠近一點　W 往前飛')
      return
    }
    if (!this.clear) {
      this.message('前方有遮擋，轉彎繞過')
      return
    }
    if (this.cool > 0) return
    this.reacting = null
    p.resetTurn()
    this.action = 'dive'
    this.clock = 0
    this.notice = 0
    this.watched = null
    this.victim = h
    this.start.copy(p.pos)
    this.forward.copy(h.head).sub(p.pos).setY(0)
    if (this.forward.length() < 0.2) this.forward.set(Math.sin(p.heading), 0, -Math.cos(p.heading))
    this.forward.normalize()
    this.duration = 0.31 + this.reach / 15.8
    this.arc = arcHeight(p)
    this.coverHeight = h.cover ? 0.544 : 0
    p.airborne = true
    p.roll = 0
    p.launch = 0.33
    p.sprint = false
    p.dive = 0.3
    this.face(h.head)
    this.send('dive')
  }
  private rise() {
    this.action = 'rise'
    this.start.copy(this.player.pos)
    this.duration = this.reacting ? 1.43 : 0.56
    this.clock = 0
    this.cool = 0.79
    this.victim = null
  }
  private impact(h: Visitor, covered: boolean) {
    const p = this.player
    if (!h.targetable || this.cool > 0) return
    this.flash = this.feedback = 1
    this.point.copy(h.head).addScaledVector(up, covered ? 0.55 : 0.018)
    if (covered) {
      this.added = 0
      this.pop = '咚！'
      this.blocked++
      this.bounce = 1
      h.held = 2.75
      this.combo = 0
      this.send('canopy', this.point)
      this.message('雨傘擋住了！　趁收傘再巴一次', 1.65)
      this.forward.multiplyScalar(-0.28)
    } else {
      const rear = this.forward.dot(h.dir) > 0.38
      this.combo = this.time - this.last <= 7.5 ? this.combo + 1 : 1
      this.last = this.time
      this.best = Math.max(this.best, this.combo)
      if (rear) this.behind++
      this.added =
        100 +
        (h.type === 'runner' ? 35 : h.type === 'umbrella' ? 50 : 0) +
        (rear ? 50 : 0) +
        Math.min(100, (this.combo - 1) * 20)
      this.taps++
      this.score += this.added
      this.pop = rear ? '背襲！' : '啪！'
      const style = responses[(this.taps - 1 + this.route * 3) % responses.length]
      h.exit(true, style)
      this.reacting = h
      this.encounterYaw = Math.atan2(this.forward.x, -this.forward.z)
      this.send('slap', this.point, h)
    }
    p.stamina = Math.min(100, p.stamina + 12)
    this.rise()
  }
  private home() {
    if (this.action === 'perch') {
      this.focus()
      return
    }
    if (this.action === 'home') return
    const p = this.player
    if (!this.returning.plan(p, perch)) {
      this.message('樹枝擋住了，轉彎繞開再回巢')
      return
    }
    p.resetTurn()
    this.reacting = null
    this.action = 'home'
    this.watched = this.victim = null
    this.clock = 0
    this.start.copy(p.pos)
    this.forward.copy(perch).sub(p.pos).setY(0).normalize()
    this.duration = 0.49 + this.returning.length / 15.3
    p.airborne = true
    p.roll = 0
    this.strike = 0
    this.face(perch)
    this.send('return')
  }
  private guided(dt: number) {
    const p = this.player,
      c = this.input
    this.prev.copy(p.pos)
    this.clock += dt
    const t = clamp(this.clock / this.duration)
    if (this.action === 'home') {
      const f = t * (1.2 + 0.6 * t - 0.8 * t * t)
      this.returning.sample(f, p.pos)
      if (blocked(this.prev, p.pos, p)) {
        p.pos.copy(this.prev)
        p.vel.set(0, 0, 0)
        p.speed = 0
        this.action = 'free'
        this.home()
        return
      }
      p.flap = 0.54 + 0.36 * Math.sin(t * 9)
      p.dive = 0
      if (t < 0.61) {
        c.yaw = Math.atan2(this.forward.x, -this.forward.z)
        c.pitch = clamp(
          Math.atan2(perch.y - p.pos.y - 0.15, Math.max(0.3, p.pos.distanceTo(perch))),
          -0.64,
          0.66,
        )
      } else {
        const a = this.active[0],
          yaw = c.yaw,
          tilt = c.pitch
        if (a) this.face(a.head)
        else {
          c.yaw = 0.247
          c.pitch = -0.243
        }
        const turning = 1 - Math.exp(-dt * 12 * smooth(0.61, 0.82, t))
        c.yaw = yaw + wrap(c.yaw - yaw) * turning
        c.pitch = tilt + (c.pitch - tilt) * turning
      }
      if (t >= 1) {
        const landingCourse = p.heading
        this.settle()
        p.heading = landingCourse
        this.send('land')
        return
      }
    } else if (this.action === 'dive') {
      const h = this.victim!
      if (!h.targetable) {
        this.rise()
        return
      }
      const f = t * (0.59 + 1.16 * t - 0.75 * t * t)
      const secs = (1 - t) * this.duration
      // Ease the aim up or down while the canopy moves. At contact it must
      // match the current protective surface, even if the umbrella just folded.
      const above = (this.coverHeight +=
        ((h.cover ? 0.544 : 0) - this.coverHeight) *
        Math.min(1, dt / Math.max(0.001, Math.min(0.077, secs))))
      this.end
        .copy(h.head)
        .addScaledVector(h.dir, secs * h.speed * 0.86)
        .addScaledVector(up, bodyHeight + 0.046 + above)
        .addScaledVector(this.forward, -0.075)
      p.pos.lerpVectors(this.start, this.end, f)
      p.pos.y += this.arc * 4 * f * (1 - f)
      if (blocked(this.prev, p.pos, p)) {
        p.pos.copy(this.prev)
        p.vel.set(0, 0, 0)
        p.speed = p.dive = this.strike = 0
        this.victim = null
        this.action = 'free'
        this.message('前方有遮擋，轉彎繞過')
        return
      }
      this.strike = smooth(0.56, 0.965, t)
      p.flap = 0.11 + 0.74 * smooth(0.65, 1, t) + 0.72 * (1 - smooth(0, 0.23, t))
      p.dive = 0.85 * smooth(0.08, 0.48, t) * (1 - this.strike)
      if (t < 0.82) {
        const dir = tmp.copy(this.end).sub(this.start)
        c.yaw = Math.atan2(dir.x, -dir.z)
        c.pitch = clamp(Math.atan2(dir.y - 0.34, Math.hypot(dir.x, dir.z)) - 0.12, -0.77, 0.34)
      }
      if (t >= 1) {
        const claw = tmp
          .copy(p.pos)
          .addScaledVector(this.forward, 0.075)
          .addScaledVector(up, -bodyHeight - 0.046 - above)
        if (h.targetable && claw.distanceTo(h.head) < 0.155) this.impact(h, h.cover)
        else this.rise()
      }
    } else {
      const sec = this.clock
      if (this.reacting) {
        // A short contact hold, then clear the head in a bank, keeping both silhouettes apart.
        const sweep = smooth(0.045, 1.43, sec)
        const lateral = smooth(0.08, 1.08, sec)
        const upstroke = smooth(0.048, 0.46, sec)
        this.side.set(-this.forward.z, 0, this.forward.x)
        p.pos
          .copy(this.start)
          .addScaledVector(this.forward, 0.33 * upstroke + 1.14 * sweep)
          .addScaledVector(this.side, 0.68 * lateral)
        p.pos.y += 0.4 * upstroke + 1.01 * sweep - 0.035 * Math.sin(smooth(0, 0.1, sec) * Math.PI)
        this.strike = 1 - smooth(0.067, 0.3, sec)
        p.flap = 0.82 + 0.17 * Math.cos(13 * sec)
      } else {
        const away = t * t * (2.3 - 1.3 * t)
        p.pos.copy(this.start).addScaledVector(this.forward, 1.28 * away)
        p.pos.y += 1.61 * away
        this.strike = 1 - smooth(0.32, 0.99, t)
        p.flap = 0.97
      }
      if (blocked(this.prev, p.pos, p)) {
        p.pos.copy(this.prev)
        p.vel.set(0, 0, 0)
        p.speed = p.dive = this.strike = 0
        this.reacting = null
        this.action = 'free'
        return
      }
      p.dive = 0
      if (t >= 1) {
        this.action = 'free'
        this.reacting = null
        if (this.input.down.size === 0) {
          const a = this.active[0]
          if (a) {
            this.watched = a
            this.focusTime = 0.88
            this.face(a.head)
          } else c.pitch = -0.24
        }
      }
    }
    p.vel.subVectors(p.pos, this.prev).divideScalar(dt)
    p.speed = Math.hypot(p.vel.x, p.vel.z)
    p.alt = Math.max(0.01, p.pos.y - floorAt(p.pos.x, p.pos.z) - bodyHeight)
    // The look direction is independent during returns and reaction shots.
    const course = p.speed > 0.015 ? Math.atan2(p.vel.x, -p.vel.z) : p.heading
    const turn = wrap(course - p.heading)
    p.heading = wrap(p.heading + turn - clamp(turn * Math.exp(-dt * 13), -0.83, 0.83))
    p.bank = damp(p.bank, clamp(-turn * 0.56, -0.72, 0.72), 8, dt)
    p.pitch = damp(
      p.pitch,
      clamp(Math.atan2(p.vel.y, Math.max(3, p.speed)) * 0.73, -0.91, 0.57) * (1 - this.strike),
      13,
      dt,
    )
  }
  update(dt: number) {
    if (this.result) return
    this.time += dt
    this.cool -= dt
    this.notice -= dt
    this.focusTime -= dt
    this.flash = Math.max(0, this.flash - 4.7 * dt)
    this.feedback = Math.max(0, this.feedback - 1.04 * dt)
    this.bounce = Math.max(0, this.bounce - 2.4 * dt)
    this.homeBlink = Math.max(0, this.homeBlink - 1.4 * dt)
    if (this.time - this.last > 7.5) this.combo = 0
    this.arrival(dt)
    const c = this.input,
      p = this.player
    const focus = c.take('Mouse2') || c.take('Tab')
    const attack = c.take('Mouse0') || c.take('KeyJ')
    const back = c.take('KeyE')
    const move =
      c.has('KeyW') ||
      c.has('KeyD') ||
      c.has('KeyA') ||
      (c.has('KeyS') && this.action !== 'perch') ||
      c.has('Space') ||
      c.once.has('Space')
    if (!this.practice && !this.saves) this.result = 'fail'
    else if (!this.practice && this.time >= length) {
      this.time = length
      this.result = 'win'
    }
    if (this.result) {
      this.send(this.result)
      return
    }
    if (
      this.action === 'rise' &&
      this.reacting &&
      this.clock > 0.115 &&
      (focus ||
        move ||
        c.turned ||
        c.has('KeyC') ||
        c.has('ControlLeft') ||
        c.has('KeyQ') ||
        (attack && this.cool <= 0))
    ) {
      this.action = 'free'
      this.reacting = null
      this.strike = 0
    }
    p.contact = false
    if (back) this.home()
    if (focus && this.action !== 'home') {
      this.focus()
    }
    if (this.action === 'perch' && move) {
      this.action = 'free'
      p.airborne = true
      p.vel.y = 1.66
      p.launch = 0.4
      this.send('wing')
    }
    if (this.action === 'perch' || this.action === 'free') {
      if (this.watched?.targetable && this.focusTime > 0 && !move && !c.turned)
        this.face(this.watched.head)
      if (c.turned || move) this.watched = null
      this.choose()
      if (attack) this.beginDive()
    } else this.target = null
    if (this.action === 'perch') {
      p.heading = wrap(p.heading + clamp(wrap(c.yaw - p.heading), -dt * 5, dt * 5))
    } else if (this.action === 'free') {
      const fly = p.airborne
      this.prev.copy(p.pos)
      p.update(dt, c)
      if (!fly && p.airborne) this.send('wing')
      if (p.splash > 0.258) this.send('water', p.pos)
      if (p.airborne && p.speed > 3 && this.cool <= 0) {
        ray.subVectors(p.pos, this.prev)
        for (const h of this.visitors)
          if (h.targetable) {
            const off = h.cover ? 0.54 : 0
            const q = spare.copy(h.head).addScaledVector(up, bodyHeight + 0.03 + off)
            const blend = clamp(
              tmp.subVectors(q, this.prev).dot(ray) / Math.max(0.00001, ray.lengthSq()),
            )
            tmp.copy(this.prev).addScaledVector(ray, blend)
            if (tmp.distanceTo(q) < 0.258) {
              this.forward.copy(p.vel).setY(0).normalize()
              this.impact(h, h.cover)
              break
            }
          }
      }
    } else this.guided(dt)
    if (this.action !== 'home' && this.action !== 'perch') this.returning.remember(p, this.prev)
    c.turned = false
  }
}
