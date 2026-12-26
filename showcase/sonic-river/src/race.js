import { clamp, frame } from './course.js'
import { updateTraffic } from './traffic.js'

const gravity = 18
export const crestWindow = 38
export const step = 1 / 120

export function newRace() {
  return {
    d: 0, x: 0, dx: 0, speed: 0, peak: 0, air: 0, dy: 0, lean: 0, turn: 0,
    power: 60, time: 0, taken: new Set(), count: 0, hits: 0, shortcuts: 0,
    bases: 0, waves: 0, links: 0, warp: 0, magnetic: false, bufferedJump: 0,
    alt: false, boost: 0, jet: false, pad: 0, lock: false,
    recoil: 0, cooldown: 0, flash: 0, recovery: 0, launch: false, finished: false,
    notice: '', ttl: 0, next: 0, brake: false, nextTraffic: 0, traffic: []
  }
}

// Render between the last two fixed ticks. All transforms use the same
// fraction, even on displays faster than the simulation. Hits and pickups
// still use the authoritative race state.
export function createMotionSampler() {
  const fields = ['time', 'd', 'x', 'air', 'dy', 'lean', 'boost', 'speed', 'warp']
  const previous = {}, view = {}
  let race
  return {
    capture(r) {
      race = r
      for (const key of fields) previous[key] = r[key]
      previous.launch = r.launch
      previous.alt = r.alt
    },
    sample(r, alpha) {
      if (race !== r || r.finished || r.d < previous.d || r.alt !== previous.alt) return r
      Object.assign(view, r)
      for (const key of fields) view[key] = previous[key] + (r[key] - previous[key]) * alpha
      if (previous.launch && view.air > 0) view.launch = true
      return view
    }
  }
}

const here = frame(), ahead = frame()
const damp = (from, to, rate) => from + (to - from) * (1 - Math.exp(-rate * step))

// All movement and object crossings are resolved on a fixed clock. d is course
// progress, so taking the shorter express line advances it by the arc ratio.
export function tick(r, input, course, sound = () => {}) {
  if (r.finished) return
  function cue(name, seconds = 1) {
    r.notice = name
    r.ttl = seconds
    sound(name)
  }
  function recover(s) {
    r.hits++
    r.recovery = .9
    r.retry = s.start - (s.kind === 'gap' ? 300 : 205)
    r.speed = r.air = r.dy = r.pad = 0
    r.launch = false
    cue('retry', 2.1)
  }
  r.time += step
  for (const key of ['ttl', 'pad', 'cooldown', 'recoil', 'flash']) r[key] = Math.max(0, r[key] - step)
  if (r.recovery > 0) {
    r.recovery -= step
    if (r.recovery <= 0) {
      r.d = r.retry
      r.x = r.dx = r.lean = r.boost = 0
      r.speed = 64
      r.power = Math.max(60, r.power)
      r.lock = r.alt = false
      r.next = course.events.findIndex(e => e.d >= r.d)
    }
    return
  }
  const s = course.find(r.d)
  const type = s.kind
  const pipe = type === 'tube'
  const special = pipe || type === 'dive' || type === 'loop' || type === 'wall' || type === 'roll' || type === 'ascent'
  const lowGravity = type !== 'ascent' && (s.surface === 'ion' || s.surface === 'orbital')
  const injected = type === 'ascent' && r.d >= s.ignition
  r.warp = injected ? clamp((s.end - r.d) / 485, 0, 1) : 0
  const pos = course.at(r.d, r.alt, here)
  course.at(r.d + 4, r.alt, ahead)
  const curvature = ahead.f.dot(pos.right) / 4
  const normalCurve = ahead.f.dot(pos.up) / 4
  const contact = r.speed ** 2 * normalCurve + gravity * pos.up.y
  if ((type === 'dive' && pos.f.y > .45 && r.speed < 38) ||
    (type === 'loop' && (r.speed < 39 || (pos.up.y < -.6 && contact < -1))) ||
    (type === 'roll' && r.speed < 44 && pos.up.y < .75) ||
    (type === 'wall' && r.speed < 38 && pos.up.y < .7)) return recover(s)

  r.brake = input.brake
  // Restart sustained thrust in bursts instead of pulsing on every regen tick.
  if (!input.boost || (r.power >= 20 && !r.flash)) r.lock = false
  const jet = !injected && input.boost && !input.brake && r.power > 0 && !r.lock
  if (jet && !r.jet) sound('jet')
  r.jet = jet
  // The outer magnetic bands give sustained drive only while the rider
  // holds a high line. Releasing the steering gradually drops to the floor.
  const high = pipe && Math.min(r.d - s.start, s.end - r.d) > 195 && Math.abs(r.x) > 3
  if (high && !r.magnetic && !input.brake) cue('induction', .78)
  r.magnetic = high && !input.brake
  // Riding the induction strip powers the motor directly. Holding Shift
  // here still charges the battery for the sprint off the tube.
  const recharge = r.magnetic ? 12 : jet ? -19 : 1.65
  r.power = clamp(r.power + step * recharge, 0, 100)
  if (!r.power) r.lock = true
  const turbo = !input.brake && (injected || jet || r.pad > 0 || r.magnetic)
  r.boost = damp(r.boost, turbo ? 1 : 0, 6)
  const target = turbo ? 113 : input.boost ? 91 : 78
  const drive = input.brake ? -46 : clamp((target - r.speed) * (turbo ? 2.3 : .85), -12, turbo ? 46 : 22)
  const drag = Math.min(5, Math.abs(curvature) * r.speed ** 2 * .035)
  if (injected) {
    // The injector supplies its own thrust. Brake to coast, then blend back
    // into the normal limit before the rider reaches the orbital chicane.
    const cap = 114 + 158 * r.warp
    r.speed = clamp(r.speed + step * (input.brake ? -100 : 325), 0, cap)
  } else {
    r.speed = clamp(r.speed + step * (r.air ? (jet ? 12 : 0)
      : drive - gravity * pos.f.y - drag), 0, 114)
  }
  r.peak = Math.max(r.peak, r.speed)
  const inertia = clamp(curvature * r.speed ** 2, -100, 100)
  const steering = input.right - input.left
  // The bank of the helix carries most of the lateral load. Without this
  // compensation one sustained turn pushes an unsteered rider into the rail.
  const outward = inertia * (type === 'spiral' ? .0024 : .009)
  const rail = steering || r.air ? 0 : pipe ? r.x * .57 : Math.sign(r.x) * Math.max(0, Math.abs(r.x) - 2.92)
  const vx = steering * (pipe ? 3.75 : 8.7) - outward - rail
  r.dx = damp(r.dx, vx * Math.min(1, r.speed / 12), r.air ? 3 : 10)
  r.x += step * r.dx
  r.turn = damp(r.turn, clamp(inertia / 75, -1, 1), 7)
  r.lean = damp(r.lean, clamp(r.dx * .074 + r.turn * .65, -1, 1), 9)
  if (Math.abs(r.x) > 4.05) {
    r.x = Math.sign(r.x) * 4.05
    r.dx *= pipe ? 0 : -.34
    if (!pipe && !r.air && !r.cooldown && Math.abs(steering)) {
      r.speed *= .87
      r.cooldown = .75
      r.flash = .18
      sound('rub')
    }
  }
  // A fast rider can reach the following blue strip just before touchdown.
  // Keep that single tap for the first grounded tick, never auto-repeat.
  if (type !== 'pontoon') r.bufferedJump = 0
  else if (input.jump && r.air && r.dy < 0) r.bufferedJump = .18
  else r.bufferedJump = Math.max(0, r.bufferedJump - step)
  if ((input.jump || r.bufferedJump) && !r.air && !special && type !== 'lip' && type !== 'gap') {
    r.bufferedJump = 0
    const wave = type === 'pontoon' && course.events.find(e =>
      e.kind === 'crest' && e.d >= r.d && e.d - r.d <= crestWindow && !r.taken.has(e))
    r.dy = lowGravity ? 7.45 : 8.1
    if (wave) {
      r.taken.add(wave)
      r.waves++
      r.dy = 7
      r.power = Math.min(100, r.power + 12)
      r.pad = 1.75
      r.speed = Math.min(114, r.speed + 15)
      cue('skim', .65)
    } else sound('jump')
  }
  input.jump = false
  if (r.dy || r.air) {
    r.dy -= step * (lowGravity ? 8.1 : gravity)
    r.air += r.dy * step
    if (r.air <= 0) {
      if (type === 'gap') return recover(s)
      if (r.launch) cue('land')
      else sound('down')
      r.recoil = r.launch ? .45 : .26
      r.launch = false
      r.air = r.dy = 0
    }
  }
  const ratio = r.alt && s.alt ? s.main.size / s.alt.size : 1
  r.d += r.speed * step * ratio / clamp(1 - curvature * r.x, .92, 1.08)
  if (r.d >= s.end) {
    const next = course.find(r.d)
    r.alt = next.kind === 'fork' && r.x * next.side > .85
    if (r.alt) {
      r.shortcuts++
      cue('short')
    }
    if (next.kind === 'gap') {
      r.air = .01
      r.dy = r.speed * next.impulse
      r.launch = true
      cue('fly')
    } else if ((next.kind === 'dive' && r.speed < 215 / 3.6) ||
      (next.kind === 'loop' && r.speed < 50) ||
      (next.kind === 'roll' && r.speed < 54.16) ||
      (next.kind === 'wall' && r.speed < 44.45)) return recover(next)
  }
  updateTraffic(r, course, step, cue)
  while (r.next < course.events.length && course.events[r.next].d <= r.d) {
    const item = course.events[r.next++]
    if (r.taken.has(item) || Boolean(item.alt) !== r.alt) continue
    const x = Math.abs(item.x - r.x)
    if (item.kind === 'ignition') {
      r.taken.add(item)
      r.power = 100
      r.lock = false
      cue('liftoff', 2.3)
    } else if (item.kind === 'uplink') {
      if (x < 1.9 && r.air > 1.92) {
        r.taken.add(item)
        r.links++
        r.power = Math.min(100, r.power + 25)
        r.pad = 2.65
        cue('linked', .95)
      } else cue('lostLink', .75)
    } else if (item.kind === 'relay') {
      if (x <= 1.76) {
        r.bases++
        r.taken.add(item)
        r.power = Math.min(100, r.power + 12)
        const full = r.bases === 4
        r.pad = Math.max(r.pad, full ? 3.4 : .8)
        cue(full ? 'homeRun' : 'baseHit', full ? 1.25 : .47)
      } else cue('missedBase', .4)
    } else if (item.kind === 'charge' && x < (pipe ? .56 : 1.24) && r.air < 1.75) {
      r.taken.add(item)
      r.power = Math.min(100, r.power + 7)
      r.count++
      sound('charge')
    } else if (item.kind === 'pad' && x < (item.width ?? 3.3) / 2 && r.air < .34) {
      r.pad = 1.72
      cue('burst')
    } else if (!r.cooldown && r.air < 1.09 &&
      ((item.kind === 'gate' && x < 2.34) || (item.kind === 'post' && x < .64))) {
      r.hits++
      r.flash = .43
      r.cooldown = 1.2
      r.speed *= .53
      r.pad = 0
      r.dx = Math.sign(r.x - item.x) * 6
      cue('hit')
    }
  }
  if (r.d >= course.length) {
    r.d = course.length
    r.finished = true
    sound('finish')
  }
}
