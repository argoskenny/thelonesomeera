import { clamp } from './course.js'

const approach = 322
const behind = 9
export const shoulder = 6.65
const smooth = t => t * t * (3 - 2 * t)

// Reserve one bike rig until its rider can no longer be seen, even if the
// player stopped long enough for that rider to reach the end of the lane.
export function cyclistGroups(traffic) {
  const groups = []
  for (const a of traffic) {
    if (a.kind !== 'cyclist') continue
    let group = groups.find(g => g.until < a.d - approach)
    if (!group) {
      group = { bibs: [] }
      groups.push(group)
    }
    group.until = a.end + behind
    group.bibs.push(a.bib)
  }
  return groups.map(g => g.bibs)
}

// Encounters run on the race clock. A slow approach lets a pedestrian finish
// crossing, or a cyclist reach the shoulder before the player catches up.
function move(a, dt) {
  if (a.kind === 'walker') {
    a.x = clamp(a.x + a.vx * dt, -shoulder, shoulder)
    if (Math.abs(a.x) === shoulder) a.vx = 0
  } else {
    const left = a.end - a.d
    a.speed = Math.min(a.speed, Math.sqrt(6 * left))
    a.d = Math.min(a.end, a.d + a.speed * dt)
    const exit = smooth(clamp(1 - left / 42, 0, 1))
    a.x = a.lane + (Math.sign(a.lane) * 3.92 - a.lane) * exit
  }
}

export function trafficHint(r, before = Infinity) {
  for (const a of r.traffic) {
    const gap = a.d - r.d
    if (a.dodge || gap <= 0 || gap >= before || gap > 16 + (r.speed - a.speed) * 1.47) continue
    if (a.kind === 'walker') {
      if (a.x * Math.sign(a.vx) < 4.8 && a.vx) return a.vx > 0 ? 'walkRight' : 'walkLeft'
    } else if (r.speed > a.speed) return a.x > 0 ? 'passLeft' : 'passRight'
  }
}

export function updateTraffic(r, course, dt, cue) {
  const plans = course.traffic
  while (r.nextTraffic < plans.length && plans[r.nextTraffic].d <= r.d + approach) {
    const plan = plans[r.nextTraffic++]
    if (plan.d >= r.d) r.traffic.push({ ...plan, lane: plan.x, dodge: 0 })
  }
  for (let i = r.traffic.length - 1; i >= 0; i--) {
    const a = r.traffic[i]
    // A pedestrian waits if the bike has come to rest on the crossing.
    const blocked = a.kind === 'walker' && Math.abs(a.d - r.d) < 1.3 && r.speed < 4 &&
      (r.x - a.x) * a.vx > 0 && Math.abs(r.x - a.x) < 1.07
    if (a.kind === 'walker') {
      // Keep the walking cadence independent of the display frame rate, even
      // while settling into a two-foot stance for a bike on the crossing.
      a.rest = clamp((a.rest ?? 0) + (blocked ? dt : -dt) / .24, 0, 1)
    }
    if (!blocked) move(a, dt)
    const gap = a.d - r.d
    if (gap < -behind) {
      r.traffic.splice(i, 1)
      continue
    }
    const cyclist = a.kind === 'cyclist'
    const length = cyclist ? 1.85 : 1.16
    const width = cyclist ? .88 : .81
    const closing = r.speed - a.speed
    if (gap < -length || (!a.dodge && gap > length + .085 * Math.max(0, closing))) continue
    if (r.air > (cyclist ? 1.65 : 1.77)) continue

    // Test relative motion over the final few metres. An imminent contact
    // costs speed and guides the bike around the person, never through them.
    const eta = clamp((gap - length) / Math.max(1, closing), 0, .085)
    const side = r.x - a.x + (r.dx - a.vx) * eta
    if (!a.dodge && Math.abs(side) < width) {
      a.dodge = Math.sign(side) || -Math.sign(a.vx || a.x)
      if (Math.abs(a.x + a.dodge * width) > 4.05) a.dodge *= -1
      a.warnAt = gap
      a.offset = (r.x - a.x) * a.dodge
      r.dx = 0
      if (closing > 0) {
        r.hits++
        r.speed *= .56
        r.flash = .38
        r.pad = 0
        r.lock = true
        cue('avoid')
      }
    }
    if (a.dodge) {
      const progress = clamp((a.warnAt - gap) / Math.max(.01, a.warnAt - length), 0, 1)
      const clearance = gap <= length ? width : a.offset + (width - a.offset) * smooth(progress)
      const push = clearance - (r.x - a.x) * a.dodge
      if (push > 0) r.x = clamp(r.x + a.dodge * push, -4.05, 4.05)
    }
  }
}
