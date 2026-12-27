// The three slots circulate independently. Each catch books the same object
// for the opposite side three beats later. Nothing is quantized to frames.
export const acts = ['tour', 'balls', 'torches', 'taiwan', 'clubs', 'cycle', 'finale']
export const gates = [0, 0, 0, 0, 60, 150, 280]
export const wardrobe = [0, 40, 120, 240]
export const grades = ['Perfect', 'Great', 'Good', 'Bad', 'Miss']
const sets = {
  balls: ['ball'],
  torches: ['torch'],
  cycle: ['ball'],
  clubs: ['club'],
  taiwan: ['tea', 'pineapple', 'sandal', 'melon', 'chicken', 'rice'],
  finale: ['club', 'tea', 'torch', 'melon', 'sandal', 'rice', 'pineapple', 'ball'],
}
// mass in kg, offset from the palm, intended spin and timing accent in beats
const spec = {
  ball: [0.15, 0.081, 1, 0],
  club: [0.31, 0.036, 1, 0],
  torch: [0.4, 0.04, 1, 0],
  tea: [0.65, 0.052, 0.1, 0],
  pineapple: [1, 0.052, 1, -0.15],
  sandal: [0.12, 0.043, 2, 0.1],
  melon: [2.5, 0.137, 0.55, -0.145],
  chicken: [0.24, 0.054, 1, 0.116],
  rice: [3, 0.052, 1, -0.03],
}
const TAU = Math.PI * 2
export const clamp = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x))
const ease = (t) => ((t = clamp(t)), t * t * (3 - 2 * t))
const mix = (a, b, t) => a + (b - a) * t
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const xyz = (x, y, z) => ({ x, y, z })
const blend = (a, b, f) => xyz(mix(a.x, b.x, f), mix(a.y, b.y, f), mix(a.z, b.z, f))
const wrap = (radians) => Math.atan2(Math.sin(radians), Math.cos(radians))
const handle = (kind) => kind === 'torch' || kind === 'club'
// Move one catch by a triplet subdivision, then land back on the original
// grid. A late catch makes a long-short pair, an early one a short-long pair.
// Keep an even count-in after every restart, independent of the prop cycle.
const phrases = {
  balls: { 6: 1, 14: -1, 22: 1, 26: -1, 30: 1 },
  torches: { 5: 1, 9: 1, 14: -1, 21: -1, 25: -1, 30: 1 },
  taiwan: { 5: 1, 10: -1, 15: -1, 19: 1, 22: -1 },
}
function beatOffset(act, index, accent) {
  const pattern = phrases[act] || phrases.balls
  const subdivision = pattern[index % (act === 'taiwan' ? 24 : 32)] || 0
  if (index < 4) return 0
  // Weight still affects timing in the Taiwan set. Do not stack two
  // full accents on adjacent catches of a heavy prop and a light one.
  return subdivision ? subdivision / 3 : accent * 0.6
}
const clearance = {
  ball: 0.085,
  melon: 0.15,
  pineapple: 0.096,
  tea: 0.076,
  sandal: 0.094,
  chicken: 0.103,
  rice: 0.119,
  torch: 0.078,
  club: 0.085,
}
const centers = { tea: 0.04, chicken: 0.081, pineapple: 0.07, rice: 0.041, club: 0.17, torch: 0.156 }

// The flight clock is almost linear. Only the short wrist zones ease the
// impulse. Past the target the hand has another 20 cm of travel to recover.
const edge = 0.11,
  softness = 0.016
const endRate = 1 + 2 * softness - (3 * softness) / edge
function flightClock(f) {
  if (f > 1) return 1 + 0.048 * (1 - Math.exp(((1 - f) * endRate) / 0.048))
  return f * (1 + 2 * softness) - softness + softness * (clamp(1 - f / edge) ** 3 - clamp(1 - (1 - f) / edge) ** 3)
}

// Hermite stroke with independent tangent velocities at the two ends.
function stroke(a, b, v, w, f, duration) {
  return mix(a, b, ease(f)) + duration * f * (1 - f) * ((1 - f) * v - f * w)
}

export function evaluation(s) {
  if (s.laughs >= 6 && s.laughs * 4 >= s.hits) return 'viral'
  if (s.best >= 60 && s.score > 54000) return 'legend'
  if (s.best >= 22 || s.score >= 26000) return 'pro'
  if (s.tips >= 100) return 'lunch'
  return s.spills ? 'broke' : 'work'
}

export class Show {
  constructor(emit = () => {}) {
    this.emit = emit
    this.start('menu')
  }

  start(mode, choice = 'tour', difficulty = 0, assisted = this.assisted ?? true) {
    Object.assign(this, {
      mode,
      choice,
      difficulty,
      assisted,
      time: 0,
      elapsed: 0,
      duration: 180,
      step: 0,
      drills: 0,
      combo: 0,
      score: 0,
      hits: 0,
      tips: 0,
      best: 0,
      mood: 24,
      crowd: 3,
      shame: 0,
      laughs: 0,
      spills: 0,
      saves: 0,
      count: [0, 0, 0, 0, 0],
      fame: 0,
      low: 0,
      dipAt: -50,
      dipDepth: 0,
      lift: 0,
      spin: 0,
      lean: 0,
      rescueAt: 0,
      streak: 0,
      speed: 1,
      slow: 0,
      gagAt: -50,
      lastGag: '',
      turnAt: -50,
      turnLength: 0.45,
      turnPhase: 0,
      highUntil: -1,
      lowUntil: -1,
      trickUntil: -1,
      controls: {},
      bow: 0,
      lastEvent: null,
      request: null,
      calls: 0,
      finishAt: 0,
      curtainHit: false,
      peak: 3,
      lastTip: 0,
      lastLaugh: -10,
      nextFlub: 6.4,
      objects: [],
      hands: [xyz(-0.38, 1.05, 0.38), xyz(0.38, 1.05, 0.38)],
      wrists: [0, 0],
      handles: [0, 0],
      pedal: 0,
      wheelZ: 0,
      loadAt: -5,
      loadWeight: 0,
      recover: 0,
      look: xyz(0.2, 1.7, 0.42),
    })
    this.emit({ type: 'reset' })
    this.changeAct(choice === 'tour' ? 'balls' : choice)
  }

  changeAct(act) {
    this.act = act
    this.actEnd =
      this.mode !== 'play'
        ? Infinity
        : this.choice === 'tour'
          ? (Math.floor(this.elapsed / 60) + 1) * 60
          : this.duration
    this.retires = []
    this.restart = Infinity
    this.lean = 0
    this.lift = act === 'cycle' ? 0.38 : 0
    this.beat =
      this.mode === 'menu'
        ? 0.49
        : this.mode === 'learn'
          ? 0.68
          : (this.assisted ? [0.6, 0.5, 0.43] : [0.5, 0.43, 0.38])[this.difficulty]
    this.epoch = this.time + (this.mode === 'menu' ? 0.13 : 0.64) + 1.17
    this.launchBase = 0
    this.deal()
    this.emit({ type: 'act', act })
  }

  deal() {
    this.slots = []
    for (let i = 0; i < 3; i++) {
      const slot = this.plan(this.launchBase + i)
      if (!this.canFinish(slot)) break
      this.slots.push(slot)
    }
    if (!this.slots.length) this.restart = Infinity
  }

  canFinish(slot) {
    return slot.due - this.time + 0.53 < this.actEnd - this.elapsed
  }

  // Choose an inside throw, then a depth lane before launch. Check the
  // shared flight interval against the other live props. No mid-air nudges.
  separate(n) {
    const tests = []
    for (const other of this.slots) {
      const from = Math.max(n.launch, other.launch)
      const to = Math.min(n.due, other.due)
      const radius = clearance[n.kind] + clearance[other.kind] + 0.012
      for (let time = from; time <= to; time += 1 / 90) {
        const a = this.projectile(n, time),
          b = this.projectile(other, time)
        const ha = centers[n.kind] || 0,
          hb = centers[other.kind] || 0
        const dx = a.x - b.x - Math.sin(a.angle) * ha + Math.sin(b.angle) * hb
        const dy = a.y - b.y + Math.cos(a.angle) * ha - Math.cos(b.angle) * hb
        const missing = radius * radius - dx * dx - dy * dy
        if (missing <= 0) continue
        const f = flightClock((time - n.launch) / (n.due - n.launch))
        tests.push([a.z - b.z, Math.sin(Math.PI * f), Math.sqrt(missing)])
      }
    }
    for (const amount of [0, -0.055, 0.08, 0.135, 0.195, 0.26, 0.33, 0.41, 0.49]) {
      if (tests.every(([gap, arc, margin]) => Math.abs(gap + arc * amount) >= margin)) {
        n.lane += amount
        return
      }
    }
    n.lane += 0.5
  }

  plan(n, previous, rank = 0, high = false, trick = false) {
    const side = n % 2 ? 1 : -1
    const set = sets[this.act]
    // Change the Taiwan set between volleys, while the object is in the hand.
    const kind = set[((n % 3) + 3 * Math.floor(n / 12)) % set.length]
    const [mass, offset, turns, accent] = spec[kind]
    const drift = rank * (this.assisted ? 0.012 : 0.019) * (Math.random() * 2 - 1)
    const varied = this.mode === 'play' && this.assisted
    const offsetBeats = varied
      ? beatOffset(this.act, n - this.launchBase, accent)
      : this.assisted
        ? accent * 0.66
        : accent
    const last = this.slots.at(-1)
    const ideal = this.epoch + this.beat * (n + offsetBeats) + drift
    const due = varied && last ? Math.max(ideal, last.scheduled + (this.beat * 2) / 3) : ideal
    const gap = last ? due - last.scheduled : this.beat
    const pace = !varied ? '' : gap < this.beat * 0.8 ? 'quickBeat' : gap > this.beat * 1.2 ? 'slowBeat' : ''
    const low = (kind === 'torch' && n % 4 === 3) || (this.act === 'finale' && n % 5 === 2)
    const variance = (Math.random() - 0.5) * rank * 0.054
    const behind = this.act === 'finale' && !low && n % 6 === 4
    const wide = kind !== 'ball' && !handle(kind)
    const target = xyz(
      side * ((behind ? 0.49 : wide ? 0.47 : 0.445) + variance),
      1.085 + this.lift - (low ? 0.3 : 0) + drift,
      behind ? -0.16 : 0.38,
    )
    const grip = previous?.target ?? xyz(-side * 0.3, 1.11 + this.lift, 0.35)
    const inside =
      kind === 'melon' ? 0.324 : kind === 'chicken' ? 0.253 : high || trick ? 0.258 : wide ? 0.286 : 0.247
    const release = xyz(-side * (inside - variance), 1.175 + this.lift, 0.39)
    // Greater mass changes the release velocity, not the gravitational acceleration.
    const airtime = clamp(
      0.946 +
        (wide ? 0.047 : 0) +
        (high ? 0.195 : 0) -
        rank * 0.027 -
        mass * 0.029 +
        (low ? 0.067 : 0) +
        (trick ? 0.085 : 0),
      0.84,
      1.25,
    )
    // Free both hands before a spin. Reserve a short scoop rather than
    // rotating the held prop across the performer at the moment of release.
    const hang = airtime + 0.148 + (this.beat - 0.5) * 1.8
    const flight = previous?.turning
      ? due - previous.due - 0.157
      : Math.min(hang, due - (previous?.due ?? -2) - 0.214)
    const launch = due - flight
    const v0 = (target.y - release.y + 4.905 * airtime * airtime) / airtime
    const omega = side * TAU * (turns + (trick ? 1 : 0) + drift * 1.45)
    const slot = {
      id: n % 3,
      n,
      kind,
      side,
      mass,
      offset,
      low,
      high,
      trick,
      behind,
      gap,
      pace,
      due,
      launch,
      grip,
      release,
      target,
      airtime,
      v0,
      omega,
      variance,
      lane: 0.065 + variance,
      from: previous?.due ?? launch - 0.3,
      appear: previous?.due ?? (n === this.launchBase + 2 ? launch - 0.18 : this.time),
      oldKind: previous?.kind,
      oldOffset: previous?.offset,
      entry: previous?.caught,
      scheduled: due,
      drift,
      error: '',
      saved: false,
    }
    this.separate(slot)
    return slot
  }

  get next() {
    return this.slots[0]
  }
  get left() {
    return this.next ? this.next.due - this.time : Infinity
  }
  get window() {
    const k = this.next?.kind
    if (this.assisted) {
      if (this.mode === 'learn') return 0.29
      return (this.next?.pace ? [0.174, 0.147, 0.126] : [0.22, 0.185, 0.155])[this.difficulty]
    }
    return (
      (this.mode === 'learn' ? 0.23 : [0.182, 0.148, 0.12][this.difficulty]) *
      (k === 'club' ? 0.72 : k === 'torch' ? 0.88 : 1) *
      (this.flourish ? 0.74 : 1)
    )
  }
  get flourish() {
    return this.trickUntil > this.time || this.controls.trick
  }
  get cueOpen() {
    const t = this.left
    return this.assisted
      ? t <= Math.min(0.165, this.window * 0.85) && t >= -0.89 * this.window
      : Math.abs(t) <= this.window
  }
  get crouching() {
    return (this.assisted && this.next?.low) || this.lowUntil > this.time || this.controls.low
  }
  get canSave() {
    return this.time >= this.rescueAt
  }

  key(action, down = true) {
    this.controls[action] = down
    if (!down || !this.next || this.mode === 'menu' || this.mode === 'ending') return
    if (action === 'high' || action === 'low' || action === 'trick') {
      this[action + 'Until'] = this.time + 0.35
      return
    }
    const n = this.next,
      t = this.left
    if (action === 'save') {
      if (this.canSave && t <= 0.37 && t >= -0.245) {
        n.saved = true
        n.error = ''
        this.rescueAt = this.time + (this.mode === 'learn' ? 1 : 5)
        if (t <= 0) this.accept(2)
        else this.emit({ type: 'armed', side: n.side })
      } else if (!this.canSave) this.emit({ type: 'cooldown' })
      else this.emit({ type: 'wait' })
      return
    }
    if (!['left', 'right'].includes(action) || n.saved || n.tap !== undefined || (n.error && !this.assisted)) return
    const side = action === 'left' ? -1 : 1
    if (t > Math.min(0.33, this.beat * 0.69)) {
      this.emit({ type: 'wait', side })
      return
    }
    if (this.assisted && n.error && side === n.side && Math.abs(t) <= this.window) {
      // A quick correction is a save, with no third button to learn.
      n.error = ''
      n.saved = true
      if (t <= 0) this.accept(2)
      else this.emit({ type: 'armed', side })
      return
    }
    if (side !== n.side) n.error = 'wrong'
    else if (t > this.window) n.error = 'early'
    else if (t < -this.window) n.error = 'late'
    else if (n.low && !this.crouching) n.error = 'stand'
    else {
      const fraction = Math.abs(t) / this.window
      let rank = fraction <= 0.25 ? 0 : fraction <= 0.5 ? 1 : fraction <= 0.78 ? 2 : 3
      if (this.assisted) rank = fraction <= 0.32 ? 0 : fraction <= 0.62 ? 1 : fraction <= 0.89 ? 2 : 3
      if (n.kind === 'club' && !this.assisted) {
        const angle = this.projectile(n, this.time).angle
        const deviation = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)))
        if (deviation > 1.02) n.error = 'grip'
        else if (deviation > 0.48) rank = Math.max(rank, 2)
      }
      if (!n.error) {
        // Keep the falling object physical until it meets the raised palm.
        n.tappedAt = this.time
        const auto = this.assisted && rank < 3
        const run = this.combo + 1
        n.withTrick =
          !!this.flourish || (auto && (run % 12 === 0 || (this.request?.how === 'trick' && run % 4 === 0)))
        n.withHigh =
          this.controls.high ||
          this.highUntil > this.time ||
          (auto && !n.withTrick && (run % 6 === 0 || (this.request?.how === 'high' && run % 3 === 0)))
        n.withLow = !!this.crouching
        n.tap = rank
        if (t <= 0) this.accept(rank)
        return
      }
    }
    this.emit({ type: 'danger', reason: n.error, side: n.side })
  }

  projectile(n, t) {
    const { launch, due, release, target, airtime, side, offset } = n
    const phase = (t - launch) / (due - launch)
    const u = flightClock(phase)
    const sec = u * airtime
    const center = centers[n.kind] || 0
    const angle = n.kind === 'tea' ? n.omega * u + side * TAU * 0.1 * (Math.sin(Math.PI * u) - u) : n.omega * u
    const y = release.y + sec * (n.v0 - 4.905 * sec) + offset + center * (1 - Math.cos(angle))
    const sweep = n.behind ? side * 0.21 * Math.sin(Math.PI * u) : 0
    // High throws pass the preceding prop on the inside. Keep the crossover
    // above the hat even for the broadest load in the Taiwan set.
    const cross =
      n.high || n.trick ? mix(u, ease((u - 0.08) / 0.47), 0.48) : mix(u, ease((u - 0.104) / 0.485), 0.58)
    const x =
      mix(release.x, target.x, cross) + sweep + n.variance * Math.sin(Math.PI * u) + center * Math.sin(angle)
    const z = mix(release.z, target.z, u) + n.lane * Math.sin(Math.PI * u)
    return {
      id: n.id,
      kind: n.kind,
      x,
      y,
      z,
      angle,
      spin: side * u * TAU * (n.kind === 'ball' ? 1 : 0.06),
      vx: (target.x - release.x) / airtime,
      vy: n.v0 - 9.81 * sec,
      vz: 0.12,
      omega: n.omega / airtime,
    }
  }

  accept(rank) {
    const n = this.slots.shift(),
      saved = n.saved
    const canThrow = this.actEnd - this.elapsed > 3 * this.beat + 0.53
    const high = canThrow && !!n.withHigh
    const trick = canThrow && !!n.withTrick
    const stamp = this.time
    const p = this.projectile(n, stamp)
    if (n.low || n.withLow) {
      this.dipAt = stamp
      this.dipDepth = n.low ? 1 : 0.64
    }
    n.caught = p
    this.loadAt = stamp
    this.loadWeight = clamp((n.mass - 0.15) / 2.85)
    n.target = xyz(p.x, p.y - n.offset, p.z)
    n.due = stamp
    this.count[rank]++
    this.hits++
    this.streak = 0
    if (saved) this.saves++
    this.combo = rank === 3 ? 0 : this.combo + 1
    this.best = Math.max(this.best, this.combo)
    let points = Math.round(
      [150, 100, 55, 15][rank] *
        (1 + Math.min(3, this.combo * 0.043)) *
        (1 + this.difficulty * 0.3 + (high ? 0.35 : 0) + (trick ? 0.7 : 0) + (n.low ? 0.4 : 0)) *
        (1 + n.mass * 0.12) *
        (n.pace && rank < 2 ? 1.2 : 1),
    )
    this.score += points
    this.shame = clamp(this.shame - (rank < 2 ? 1.2 : 0), 0, 100)
    this.mood = clamp(this.mood + [4, 2, 1, -4][rank] + (trick ? 2 : 0), 0, 100)
    if (this.combo && (this.combo % 3 === 0 || (trick && rank === 0))) this.crowd = Math.min(20, this.crowd + 1)
    if (this.act === 'cycle') this.lean *= rank > 1 ? 0.93 : 0.68
    this.fame += (rank === 0 ? 1 : 0) + (this.combo % 5 === 0 && this.combo ? 2 : 0)
    if (
      trick &&
      this.slots.length === 2 &&
      rank < 2 &&
      this.time - this.turnAt > 1.7 &&
      this.left > 0.475 &&
      this.act !== 'cycle' &&
      !n.behind &&
      !n.low &&
      !this.next.low &&
      !this.next.behind &&
      this.slots.every((other) => other.launch < stamp + 0.15)
    ) {
      n.turning = true
      this.turnAt = stamp + 0.16
      this.turnLength = Math.min(0.54, this.left - 0.184)
    }
    const request = this.request
    if (request && !saved && rank < 3 && { high, trick, perfect: rank === 0 }[request.how]) {
      if (++request.count >= request.goal) {
        this.request = null
        this.tip(request.prize, n.side)
        this.fame += 5
        this.mood = Math.min(100, this.mood + 10)
        this.emit({ type: 'requestDone' })
      }
    }
    const booked = this.plan(n.n + 3, n, rank, high, trick)
    if (this.canFinish(booked)) this.slots.push(booked)
    else {
      // Bring the last three catches back to the sides in sequence, so a
      // change of act never erases an airborne object or a pending cue.
      const sameHand = this.slots.find((other) => other.side === n.side)
      n.stowTime = sameHand ? clamp(sameHand.due - stamp - 0.39, 0.215, 0.41) : 0.41
      this.retires.push(n)
      this.restart = Infinity
    }
    this.send({
      type: saved ? 'rescue' : 'hit',
      kind: n.kind,
      grade: grades[rank],
      pace: n.pace,
      points,
      side: n.side,
      delta: Math.round(((n.tappedAt ?? stamp) - n.scheduled) * 1000),
      object: p,
      high,
      trick,
      low: n.low,
      behind: n.behind,
    })
    if (this.combo && this.combo % 4 === 0 && this.mode !== 'menu') {
      this.tip(
        Math.round(2 + Math.random() * this.crowd * 0.6 + Math.min(20, this.combo / 4) + (trick ? 8 : 0)),
        n.side,
      )
    }
    if (this.mode === 'learn') {
      const passed = this.assisted || [!saved, high, n.withLow, saved, trick][this.step]
      if (passed && ++this.drills >= (this.assisted ? 2 : this.step === 0 ? 3 : 1)) {
        this.step++
        this.drills = 0
        const complete = this.step === (this.assisted ? 2 : 5)
        this.emit({ type: 'lesson', step: this.step, complete })
        if (complete) this.mode = 'ready'
      }
    }
  }

  send(e) {
    this.lastEvent = e
    this.peak = Math.max(this.crowd, this.peak)
    this.emit(e)
  }
  tip(amount, side) {
    this.tips += amount
    this.lastTip = amount
    this.emit({ type: 'tip', amount, side })
  }

  drop(reason) {
    const n = this.next
    const p =
      this.time < n.launch
        ? this.objects.find((o) => o.id === n.id) || {
            ...n.grip,
            y: n.grip.y + n.offset,
            id: n.id,
            kind: n.kind,
            angle: 0,
            spin: 0,
          }
        : this.projectile(n, this.time)
    const gag =
      reason === 'tilt'
        ? 'trip'
        : {
            club: 'bonk',
            ball: this.lastGag ? pick(['bonk', 'flinch', 'dodge'].filter((g) => g !== this.lastGag)) : 'bonk',
            torch: 'burn',
            tea: 'slip',
            rice: 'spill',
            sandal: 'dodge',
            melon: 'slip',
            pineapple: 'bonk',
            chicken: 'flinch',
          }[n.kind]
    // Repeating the same disaster wears out the gag. Even a friendly
    // audience loses patience by the third consecutive drop.
    const comedy =
      this.time - this.lastLaugh > 3.1 && (this.streak === 0 || (this.streak % 3 !== 2 && Math.random() < 0.41))
    this.combo = 0
    this.count[4]++
    this.streak++
    this.shame = clamp(this.shame + (comedy ? 14 : 7), 0, 100)
    if (n.kind === 'tea') this.spills++
    if (comedy) {
      this.lastLaugh = this.time
      this.laughs++
      this.crowd = Math.min(20, this.crowd + pick([1, 2, 3]))
      this.mood = Math.min(100, this.mood + 9)
      this.fame += 4
    } else {
      this.crowd = Math.max(2, this.crowd - pick([1, 2, 2, 3]))
      this.mood = Math.max(0, this.mood - 12)
    }
    this.lastGag = gag
    this.gagAt = this.time
    this.slow = comedy ? 0.34 : 0
    this.send({
      type: 'miss',
      side: n.side,
      grade: 'Miss',
      reason,
      gag,
      kind: reason === 'tilt' ? 'wheel' : n.kind,
      comedy,
      object: p,
    })
    if (comedy && this.mode === 'play')
      this.tip(5 + Math.floor(Math.random() * Math.min(25, this.crowd * 2)), n.side)
    // A wipeout scatters the other live objects too. Start a fresh pattern
    // after the actor stands back up, rather than charging three misses.
    for (const slot of this.slots.slice(1)) {
      const o = this.objects.find((x) => x.id === slot.id)
      if (o)
        this.emit({
          type: 'scatter',
          kind: o.kind,
          object: { ...o, vx: -slot.side * 1.7, vy: 1.7, vz: 0.48, omega: -8 },
          side: -slot.side,
        })
    }
    this.slots = []
    this.restart = this.time + (this.mode === 'learn' ? 1.26 : comedy ? 1.67 : 1.55)
    this.lean = 0
  }

  tick(dt) {
    if (this.mode === 'ready' || this.mode === 'done') return
    if (this.mode === 'play') {
      this.elapsed += dt
      if (this.request && this.elapsed >= this.request.end) this.request = null
      // Short optional challenges in the gaps between act changes.
      if (this.elapsed >= this.calls * 20 + 9 && this.calls < 9) {
        const how = ['high', 'perfect', 'trick', 'perfect', 'high', 'trick', 'high', 'trick', 'perfect'][
          this.calls++
        ]
        this.request = {
          how,
          count: 0,
          goal: how === 'perfect' ? 4 : 2,
          prize: 20 + 5 * this.calls,
          end: this.elapsed + 9,
        }
      }
      if (this.elapsed >= this.duration) {
        this.mode = 'ending'
        this.curtainGag = this.laughs > 0 && this.laughs * 5 > this.hits
        this.finishAt = this.time
        this.slots = []
        this.emit({ type: 'bow' })
      } else if (this.choice === 'tour') {
        const act = ['balls', 'torches', 'taiwan'][Math.floor(this.elapsed / 60)]
        if (act !== this.act) this.changeAct(act)
      }
    }
    this.slow = Math.max(0, this.slow - dt)
    const practice =
      this.mode === 'learn' && (!this.assisted || this.step === 0) ? ease((0.55 - this.left) / 0.31) : 0
    const tempo = 1 - 0.52 * Math.max(practice, ease(this.slow / 0.17))
    this.speed = mix(this.speed, tempo, 1 - Math.exp(-dt * 16))
    dt *= this.speed
    this.time += dt
    const t = this.time
    if (this.mode === 'ending') {
      const dtBow = t - this.finishAt
      this.bow = Math.sin(Math.PI * clamp(dtBow / (this.curtainGag ? 1.1 : 2.1)))
      this.objects = []
      // The clown's last ball comes down just as the bow finishes. This
      // non-scoring curtain call uses the same head collision as a fumble.
      if (this.curtainGag && dtBow >= 0.62) {
        const ball = {
          kind: 'ball',
          id: 0,
          x: 0.018,
          y: 3.82 - 4.905 * (dtBow - 0.62) ** 2 + this.lift,
          z: 0.13,
          angle: dtBow * 9,
          spin: 0,
        }
        if (dtBow < 0.94) this.objects = [ball]
        else if (!this.curtainHit) {
          this.curtainHit = true
          this.emit({ type: 'curtain', object: ball, kind: 'ball', side: 1, gag: 'bonk', comedy: true })
        }
      }
      if (t - this.finishAt >= 2.1) {
        this.mode = 'done'
        this.fame += 15 + Math.floor(this.tips / 45)
        this.emit({ type: 'done' })
      }
      return
    }
    if (!this.next && t >= this.restart) {
      const base = this.lastNumber + 1
      this.epoch = t + Math.max(1.44, 1.28 + (this.beat - 0.5) * 1.8) - base * this.beat
      this.launchBase = base
      this.emit({ type: 'sync' })
      this.deal()
    }
    const n = this.next
    if (n) {
      if (this.act === 'cycle') {
        const steer = this.assisted
          ? -this.lean * 1.6
          : Number(!!this.controls.balanceR) - Number(!!this.controls.balanceL)
        this.lean = clamp(this.lean + dt * (this.lean * 0.62 + 0.67 * Math.sin(t * 2.4) + steer * 1.85), -1, 1)
      }
      this.lastNumber = n.n
      if (this.mode === 'menu' && this.left <= 0) {
        if (t >= this.nextFlub) {
          this.nextFlub = t + 11
          this.drop('late')
        } else this.accept(0)
      } else if (Math.abs(this.lean) >= 1) this.drop('tilt')
      else if (n.saved && this.left <= 0) this.accept(2)
      else if (n.tap !== undefined && this.left <= 0) this.accept(n.tap)
      else if (this.left < (this.assisted ? -this.window - 0.03 : n.error ? -0.11 : -0.235))
        this.drop(n.error || 'miss')
    }
    this.pose(dt)
    if (this.mode === 'menu') {
      this.crowd = 5
      this.combo = 0
      this.mood = 40
    }
  }

  pose(dt) {
    const t = this.time
    this.pedal = this.lift ? 0.285 * Math.sin(3.72 * t) + 0.075 * Math.sin(1.8 * t) : 0
    this.wheelZ = 0.38 * this.pedal
    const impactTime = t - this.loadAt
    this.weight = this.loadWeight * ease(impactTime / 0.115) * (1 - ease((impactTime - 0.115) / 0.389))
    const resetTime = t - this.restart
    this.recover =
      this.gagAt > 0 && Number.isFinite(this.restart) && this.restart > this.gagAt
        ? ease((resetTime + 0.46) / 0.4) * (1 - ease((resetTime + 0.08) / 0.28))
        : 0
    const upcoming = this.next?.low ? ease((0.53 - this.left) / 0.44) : 0
    const recovery = this.dipDepth * (1 - ease((t - this.dipAt - 0.05) / 0.37))
    const depth = Math.max(
      upcoming * (this.crouching ? 1 : 0.8),
      recovery,
      this.controls.low || this.lowUntil > t ? 0.68 : 0,
    )
    this.low = mix(this.low, depth, 1 - Math.exp(-19 * dt))
    this.turnPhase = clamp((t - this.turnAt) / this.turnLength)
    this.spin = this.turnPhase < 1 ? TAU * ease(this.turnPhase) : 0
    const objects = []
    const rest = [-1, 1].map((side) =>
      xyz(0.36 * side, 1.09 + this.lift - this.low * 0.24 + 0.025 * Math.sin(6 * t + side), 0.35),
    )
    const priority = [0, 0]
    this.handles.fill(0)
    for (const n of this.retires) {
      const age = t - n.due
      if (age > n.stowTime + 0.29) continue
      const f = age / n.stowTime
      const h = n.side < 0 ? 0 : 1
      const tuck = blend(n.target, xyz(0.255 * n.side, 0.82 + this.lift, 0.154), ease(f))
      // Release the empty wrist gradually. At the highest tempo it may
      // already need to reach outward for the last catch of the act.
      rest[h] = blend(tuck, rest[h], ease((age - n.stowTime) / 0.29))
      priority[h] = f < 1 ? 3 : 1
      if (f >= 1) continue
      this.handles[h] = handle(n.kind) ? 1 : 0
      objects.push({
        ...n.caught,
        ...tuck,
        y: tuck.y + n.offset,
        hand: h,
        offset: n.offset,
        scale: 1 - ease((f - 0.35) / 0.65),
      })
    }
    let gaze = 0,
      height = 0,
      weight = 0
    // Leave the wrist moving upward for a few frames after release, then
    // sweep to the outside to meet the next descending object.
    for (const n of this.slots) {
      const elapsed = t - n.launch
      if (elapsed < 0 || elapsed > 0.47) continue
      const h = n.side > 0 ? 0 : 1
      if (priority[h] === 3) continue
      const through = elapsed * Math.exp(-elapsed * 13)
      rest[h] = blend(
        rest[h],
        xyz(n.release.x + n.side * 0.62 * through, n.release.y + 2.15 * through, n.release.z + 0.18 * through),
        1 - ease(elapsed / 0.47),
      )
      priority[h] = 1
    }
    for (const n of this.slots) {
      if (t < n.appear) continue
      let o
      if (t < n.launch) {
        const h = n.side > 0 ? 0 : 1
        const duration = n.launch - n.from
        const f = clamp((t - n.from) / duration)
        const swing = Math.min(duration, 0.43)
        const g = n.grip,
          r = n.release
        const hand = xyz(
          stroke(g.x, r.x, -n.side * 0.31, n.side * 0.47, f, swing),
          stroke(g.y, r.y, n.entry ? -1.69 - 0.27 * Math.min(3, spec[n.oldKind][0]) : -0.68, 1.96, f, swing),
          stroke(g.z, r.z, -0.21, 0.22, f, swing),
        )
        if (g.z < 0) hand.x -= n.side * 0.16 * Math.sin(Math.PI * f)
        const swapping = n.oldKind && n.oldKind !== n.kind
        const old = swapping && f < 0.5
        const kind = old ? n.oldKind : n.kind
        rest[h] = hand
        priority[h] = 3
        this.handles[h] = handle(kind) ? 1 : 0
        const settle = n.entry && (!swapping || old) ? 1 - ease(f / 0.52) : 0
        o = {
          id: n.id,
          kind,
          hand: h,
          offset: old ? n.oldOffset : n.offset,
          ...hand,
          y: hand.y + (old ? n.oldOffset : n.offset),
          angle: settle ? wrap(n.entry.angle) * settle : 0,
          spin: settle ? wrap(n.entry.spin) * settle : 0,
          scale: swapping
            ? 0.08 + 0.92 * ease(Math.abs(f - 0.5) / 0.28)
            : !n.entry
              ? ease((t - n.appear) / Math.min(0.12, n.launch - n.appear))
              : 1,
        }
      } else {
        o = this.projectile(n, t)
        const h = n.side > 0 ? 1 : 0
        const until = n.due - t
        if (until < 0.39 && priority[h] < 2) {
          if (handle(n.kind)) this.handles[h] = ease((0.23 - until) / 0.17)
          const approach = { ...n.target }
          // Meet the ball from above its final resting height, absorb
          // momentum through contact, and follow a late reach down.
          if (until >= 0) {
            approach.y += 1.56 * until * Math.exp(-until * 9)
            approach.x -= n.side * 0.27 * until
          } else {
            approach.x = o.x
            approach.y = o.y - n.offset
            approach.z = o.z
          }
          if (n.low && !this.crouching && !n.saved) approach.y += 0.1
          if (n.error === 'wrong' && !this.assisted) approach.x += n.side * 0.1
          rest[h] = blend(rest[h], approach, ease((0.39 - until) / 0.335))
          priority[h] = 2
        }
        // Focus on the apexes, avoiding a rapid head nod on every switch.
        const attention = Math.sin(Math.PI * clamp((t - n.launch) / (n.due - n.launch))) ** 2
        gaze += attention * o.x
        height += attention * o.y
        weight += attention
      }
      objects.push(o)
    }
    this.objects = objects
    for (let i = 0; i < 2; i++) {
      const previous = this.hands[i]
      const rate = [14, 44, 82, 110][priority[i]]
      const hand = blend(previous, rest[i], 1 - Math.exp(-rate * dt))
      this.wrists[i] = mix(
        this.wrists[i],
        clamp((hand.y - previous.y) / Math.max(0.001, dt), -1.8, 1.8),
        1 - Math.exp(-19 * dt),
      )
      this.hands[i] = hand
    }
    this.look = blend(
      this.look,
      xyz(
        gaze / (0.14 + weight),
        this.next ? mix(1.59 + this.lift, height / Math.max(weight, 0.01), 0.53 * ease(weight / 0.36)) : 0.4,
        0.56,
      ),
      1 - Math.exp(-dt * 8),
    )
  }
}
