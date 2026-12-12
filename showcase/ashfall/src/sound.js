const random = (a, b) => a + (b - a) * Math.random()
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const hz = midi => 440 * 2 ** ((midi - 69) / 12)
const TAU = Math.PI * 2

// Render short one-shots once. Repeated events only need a buffer source and a pan.
function makeClip(ctx, name) {
  const rate = 32000
  const samples = new Float32Array(rate * 4)
  let end = 0
  let peak = 0.35
  function layer(start, seconds, attack, amplitude, signal) {
    const offset = Math.floor(start * rate)
    const count = Math.min(samples.length - offset, Math.ceil(seconds * rate))
    end = Math.max(end, offset + count)
    const decay = Math.exp(-5 / count)
    for (let i = 0; i < count; i++) {
      const fade = Math.min(1, i / (attack * rate), (count - i) / 80)
      samples[offset + i] += signal() * amplitude * fade
      amplitude *= decay
    }
  }
  function tone(start, from, to, seconds, amp, attack = .002) {
    let phase = 0, pitch = from - to
    const fall = Math.exp(-10 / (seconds * rate))
    layer(start, seconds, attack, amp, () => {
      phase += (to + pitch) * TAU / rate
      pitch *= fall
      return Math.sin(phase)
    })
  }
  function noise(start, low, high, seconds, amp, attack = .0008) {
    const a = 1 - Math.exp(-TAU * low / rate)
    const b = 1 - Math.exp(-TAU * high / rate)
    let slow = 0, fast = 0
    layer(start, seconds, attack, amp, () => {
      const x = Math.random() * 2 - 1
      slow += (x - slow) * a
      fast += (x - fast) * b
      return fast - slow
    })
  }
  function tick(at, amp, pitch) {
    noise(at, 1400, 9800, .052, amp)
    tone(at, pitch, pitch * .85, .044, amp * .21, .0006)
    tone(at + .007, 510, 270, .076, amp * .36)
  }
  function chime(at, midi, amp, length = 1) {
    const f = hz(midi)
    tone(at, f, f, length, amp, .009)
    tone(at, f * 2.01, f * 2, length * .5, amp * .28)
    tone(at, f * 3.52, f * 3.5, length * .26, amp * .09)
  }
  function thump(at, amp) {
    tone(at, 176, 47, .48, amp)
    noise(at, 45, 480, .33, amp * 2)
  }
  switch (name) {
    case 'hover':
    case 'click':
    case 'empty':
      peak = {hover: .09, click: .19, empty: .24}[name]
      tick(0, .7, name === 'hover' ? 2600 : 1350)
      if (name !== 'hover') tick(.038, .45, 2150)
      break
    case 'shot':
    case 'enemy': {
      const near = name === 'shot'
      peak = near ? .92 : .57
      noise(0, 1800, near ? 14100 : 5400, .056, 1.9, .0002)
      noise(.002, 170, near ? 6200 : 2900, .24, 1.55)
      noise(.012, 44, 940, .52, 2.5)
      tone(.002, near ? 246 : 312, near ? 65 : 88, .21, .9)
      noise(.05, 400, 2700, .6, near ? .34 : .68, .018)
      noise(.13, 62, 960, .89, .63, .024)
      if (near) tick(.066, .37, 1420)
      break
    }
    case 'blast':
    case 'start':
      peak = .84
      if (name === 'start') noise(0, 72, 3600, .79, 1.7, .12)
      thump(.01, 1.4)
      tone(.05, 93, 34, 2, .7, .025)
      noise(.002, 88, 3500, .68, 1.7)
      noise(.044, 21, 370, 2.9, 5.5, .036)
      noise(.15, 145, 1610, 2.15, .86, .065)
      for (let i = 0; i < 10; i++) tick(random(.24, 1.38), random(.02, .12), random(800, 2800))
      break
    case 'impact':
      peak = .28
      noise(0, 95, 4700, .18, 1.2)
      tone(0, 1750, 640, .15, .23)
      for (let i = 0; i < 5; i++) tick(random(.02, .23), random(.08, .32), random(1400, 3800))
      break
    case 'hit':
    case 'kill':
      peak = name === 'hit' ? .33 : .47
      tick(0, .9, 3600)
      tone(.009, 1780, 1150, .086, .42)
      noise(.005, 270, 1850, .118, 1.2)
      if (name === 'kill') {
        thump(.035, .56)
        chime(.045, 86, .17, .42)
      }
      break
    case 'hurt':
      peak = .52
      noise(0, 89, 3500, .267, 1.53)
      thump(0, .82)
      thump(.176, .53)
      tone(.03, 1974, 1887, .95, .076, .028)
      break
    case 'reload':
      peak = .34
      noise(0, 310, 3400, .46, .55, .05)
      tick(.078, 1, 1680)
      tick(.16, .55, 950)
      noise(.42, 110, 2900, .69, .6, .107)
      tick(.72, .75, 1750)
      tick(.78, 1.1, 1350)
      tone(.78, 266, 119, .19, .45)
      noise(1, 440, 6800, .265, .48, .065)
      tick(1.134, .8, 1270)
      tick(1.2, 1, 2150)
      break
    case 'step':
    case 'sprint':
      peak = name === 'sprint' ? .26 : .18
      noise(0, 230, 3250, .255, .55, .024)
      noise(.023, 45, 415, .26, 2.9)
      tone(.028, 130, 60, .16, .31)
      for (let i = 0; i < 13; i++) noise(random(.019, .167), 850, 9100, random(.01, .07), random(.08, .28))
      break
    case 'objective':
    case 'pickup':
      peak = .23
      tick(0, .52, 1240)
      chime(.03, 74, .42, .62)
      chime(.13, name === 'pickup' ? 77 : 81, .37, .96)
      break
    case 'win':
    case 'lose': {
      peak = .52
      thump(0, .68)
      const notes = name === 'win' ? [50, 57, 62, 66, 69] : [50, 48, 45, 41]
      notes.forEach((midi, i) => chime(.18 * i, midi, .35, 2.86))
      break
    }
    default: return null
  }
  let max = .001
  for (let i = 0; i < end; i++) {
    samples[i] = Math.tanh(samples[i])
    max = Math.max(max, Math.abs(samples[i]))
  }
  const rendered = ctx.createBuffer(1, end, rate)
  const out = rendered.getChannelData(0)
  for (let i = 0; i < end; i++) out[i] = samples[i] * peak / max
  return rendered
}

// Reflections between the stone facades, followed by a diffuse, darker tail.
function streetImpulse(ctx) {
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(2, Math.floor(rate * .92), rate)
  for (let side = 0; side < 2; side++) {
    const data = buffer.getChannelData(side)
    let filtered = 0
    for (let i = Math.floor(rate * .035); i < data.length; i++) {
      filtered += .36 * (random(-1, 1) - filtered)
      data[i] = filtered * .024 * Math.exp(-5.8 * i / rate)
    }
    for (const t of [.036, .074, .112, .18]) {
      data[Math.floor(rate * (t + random(-.007, .007)))] += .23 * Math.exp(-9 * t)
    }
  }
  return buffer
}

function gainNode(ctx, output, value) {
  const node = ctx.createGain()
  node.gain.value = value
  node.connect(output)
  return node
}

export class Soundscape {
  constructor() {
    this.volume = .78
    this.state = 'menu'
    this.clips = new Map()
    this.voices = 0
  }

  unlock() {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
    if (!Audio) return
    if (!this.ctx) {
      try { this.ctx = new Audio() } catch { return }
      const ctx = this.ctx
      this.master = gainNode(ctx, ctx.destination, this.volume)
      const limiter = ctx.createDynamicsCompressor()
      limiter.threshold.value = -9
      limiter.knee.value = 7
      limiter.ratio.value = 15
      limiter.attack.value = .002
      limiter.release.value = .19
      limiter.connect(this.master)
      const echo = ctx.createConvolver()
      echo.normalize = false
      echo.buffer = streetImpulse(ctx)
      echo.connect(limiter)
      this.mix = gainNode(ctx, limiter, .86)
      this.mix.connect(echo)
      this.air = ctx.createBuffer(1, 32000 * 5, 32000)
      const air = this.air.getChannelData(0)
      for (let i = 0; i < air.length; i++) air[i] = random(-1, 1)
      this.beginScene()
    }
    if (this.ctx.state !== 'running') return this.ctx.resume().catch(() => {})
  }

  setVolume(value) {
    this.volume = clamp(value, 0, 1)
    if (this.ctx) this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, .018)
  }

  mode(state) {
    if (this.state === state) return
    this.state = state
    if (this.ctx) this.beginScene()
  }

  fx(name, pan = 0, level = 1) {
    if (!this.ctx || !this.volume || this.voices >= 36 || level <= 0) return
    const speed = ['step', 'sprint', 'impact', 'enemy'].includes(name) ? .145 :
      ['shot', 'blast', 'hurt', 'empty'].includes(name) ? .054 : 0
    this.playClip(name, this.mix, pan, level, 1 + random(-speed, speed), this.ctx.currentTime)
  }

  playClip(name, output, pan, level, speed, when) {
    const ctx = this.ctx
    if (!this.clips.has(name)) this.clips.set(name, makeClip(ctx, name))
    const clip = this.clips.get(name)
    if (!clip) return
    const src = ctx.createBufferSource()
    src.buffer = clip
    src.playbackRate.value = speed
    const gain = gainNode(ctx, output, clamp(level, 0, 1.5))
    if (pan && ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner()
      panner.pan.value = clamp(pan, -1, 1)
      src.connect(panner).connect(gain)
    } else src.connect(gain)
    // Ambient events are scheduled ahead and should never displace player audio.
    if (output === this.mix) this.voices++
    src.onended = () => {
      if (output === this.mix) this.voices--
      src.disconnect()
      gain.disconnect()
    }
    src.start(when)
  }

  beginScene() {
    const ctx = this.ctx
    const now = ctx.currentTime
    clearInterval(this.clock)
    if (this.bed) {
      this.bed.gain.setTargetAtTime(0, now, .098)
      for (const src of this.loops) src.stop(now + .6)
    }
    this.bed = gainNode(ctx, this.mix, 0)
    this.bed.gain.setTargetAtTime(this.state === 'pause' ? .15 : 1, now, .31)
    this.loops = []
    // Two different wind bands drift independently of the score.
    for (const [frequency, depth, speed, level] of [[240, 110, .082, .4], [1450, 635, .129, .038]]) {
      const src = ctx.createBufferSource()
      src.buffer = this.air
      src.loop = true
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = frequency
      filter.Q.value = 1.15
      const lfo = ctx.createOscillator()
      lfo.frequency.value = speed
      lfo.connect(gainNode(ctx, filter.frequency, depth))
      src.connect(filter).connect(gainNode(ctx, this.bed, level))
      lfo.start()
      src.start(now, random(0, 4))
      this.loops.push(lfo, src)
    }
    if (this.state === 'pause') return
    let next = now, bar = 0
    const advance = () => {
      if (ctx.currentTime + .65 < next) return
      next = Math.max(next, ctx.currentTime)
      const playing = this.state === 'play'
      const span = playing ? 4 : 5.6
      const notes = this.state === 'won' ? [38, 45, 54, 61] : this.state === 'lost' ? [33, 40, 48, 53] :
        [[38, 45, 53, 64], [34, 41, 50, 57], [29, 41, 48, 57], [36, 43, 50, 55]][bar % 4]
      notes.forEach((note, i) => {
        const src = ctx.createOscillator()
        src.type = i === 0 ? 'triangle' : 'sine'
        src.frequency.value = hz(note)
        src.detune.value = random(-5, 5)
        const gain = gainNode(ctx, this.bed, 0)
        const t = next + i * .13
        const level = [.094, .039, .027, .018][i] * (playing ? .64 : 1)
        gain.gain.setValueAtTime(0, t)
        gain.gain.linearRampToValueAtTime(level, t + span * .34)
        gain.gain.linearRampToValueAtTime(0, t + span * 1.22)
        src.connect(gain)
        src.start(t)
        src.stop(t + span * 1.23)
      })
      if (playing || this.state === 'menu') {
        this.playClip('blast', this.bed, random(-.96, .96), random(.092, .19), random(.48, .79), next + random(.6, 3.4))
        if (playing) {
          const pan = random(-1, 1)
          for (let i = 0; i < 3; i++) this.playClip('enemy', this.bed, pan, .088, random(.64, .72), next + 1.3 + .132 * i)
          for (let i = 0; i < 12; i++) this.playClip('impact', this.bed, random(-1, 1), random(.02, .08), random(1.45, 2.68), next + random(0, span))
        }
      }
      next += span
      bar++
    }
    advance()
    this.clock = setInterval(advance, 405)
  }

  dispose() {
    clearInterval(this.clock)
    this.ctx?.close()
    this.ctx = this.bed = this.master = this.mix = this.air = null
    this.voices = 0
    this.loops = []
    this.clips.clear()
  }
}
