// The score is performed on the audio clock. All excitation, including the
// reflections of the stone chamber, is synthesized locally at first contact.
const D = 73.41619198
const tau = Math.PI * 2
const note = n => D * 2 ** (n / 12)
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(x, hi))
const rand = (a, b) => a + Math.random() * (b - a)
const fade = (a, b, x) => {
  const y = clamp((x - a) / (b - a))
  return y * y * (3 - 2 * y)
}

// Semitones relative to D2. The same E is suspended between all four spaces.
const voicings = [
  [[-3, 9, 16, 24, 26], [5, 12, 19, 21, 26], [0, 12, 16, 23, 26], [7, 14, 19, 24, 26]],
  [[2, 9, 17, 24, 26], [-3, 9, 16, 23, 26], [5, 12, 21, 26, 28], [7, 12, 19, 24, 26]],
  [[5, 12, 17, 21, 26], [2, 9, 17, 24, 26], [-4, 8, 15, 24, 26], [7, 14, 19, 23, 26]],
  [[0, 7, 16, 24, 26], [5, 12, 16, 21, 26], [-3, 9, 16, 24, 26], [7, 14, 19, 24, 26]]
]

function buffer(ctx, seconds, channels, rate, fill) {
  const buf = ctx.createBuffer(channels, Math.ceil(seconds * rate), rate)
  for (let c = 0; c < channels; c++) fill(buf.getChannelData(c), c)
  return buf
}

function room(ctx) {
  const rate = ctx.sampleRate
  return buffer(ctx, 4.2, 2, rate, (data, ch) => {
    let low = 0, decay = 1, brightness = 0.66
    const fall = Math.exp(-1.64 / rate), dull = Math.exp(-3.7 / rate)
    let energy = 0
    for (let i = 0; i < data.length; i++) {
      const t = i / rate
      // Diffuse tail. High frequencies fall away faster than bass.
      low += (rand(-1, 1) - low) * (0.13 + brightness)
      const value = low * decay * (t > 0.18 ? 1 : fade(0.045, 0.18, t))
      decay *= fall
      brightness *= dull
      data[i] = value
      energy += value * value
    }
    const scale = 1 / Math.sqrt(energy)
    for (let i = 0; i < data.length; i++) data[i] *= scale
    for (const arrival of [0.035, 0.066, 0.089, 0.136, 0.171]) {
      data[Math.floor((arrival + rand(0, 0.012) + 0.003 * ch) * rate)] += rand(0.11, 0.23)
    }
  })
}

// Clusters of tiny air cavities at the edge of the water. Each is a damped
// resonator rising slightly in pitch as its volume contracts.
function shallows(ctx) {
  const rate = 16000
  return buffer(ctx, 11.3, 1, rate, data => {
    for (let k = 0; k < 134; k++) {
      const start = rand(0, data.length)
      const volume = rand(0.025, 0.20)
      for (let b = 0; b < 17; b++) {
        const offset = Math.floor(start + rate * rand(0, 0.28))
        const hz = 580 + 2750 * Math.random() ** 2
        const amp = volume * Math.random() ** 2 * Math.sqrt(630 / hz)
        const decay = Math.exp(-hz / (rand(6, 19) * rate))
        let v = 1
        let phase = 0
        for (let i = 0; v > 0.001; i++) {
          phase += tau * hz / rate * (1.09 - 0.09 * v)
          data[(offset + i) % data.length] += amp * Math.sin(phase) * v * Math.min(i / 20, 1)
          v *= decay
        }
      }
    }
  })
}

export class Sound {
  constructor() {
    this.muted = false
    this.lastRipple = this.lastCrack = this.lastBloom = -100
    this.lastAccent = this.lastDawn = this.lastDive = this.lastBeat = -100
    this.lastMeasure = this.lastEffect = -100
    this.diveReady = this.dawnReady = true
    this.measure = this.accent = 0
    this.part = -1
    this.p = this.x = this.time = this.phrase = 0
  }

  // Build the long impulse and granular bed before the first gesture. The
  // live audio device is still opened only by user input.
  prepare() {
    if (this.ctx || !window.OfflineAudioContext) return
    const bank = new OfflineAudioContext(2, 1, 48000)
    this.ir = room(bank)
    this.shallows = shallows(bank)
    this.noise = buffer(bank, 7.3, 1, 24000, data => {
      for (let i = 0; i < data.length; i++) data[i] = rand(-1, 1)
    })
  }

  async start() {
    if (!this.ctx) {
      const ctx = new AudioContext({ latencyHint: 'interactive' })
      const ready = ctx.resume()
      this.build(ctx)
      await ready
    } else if (this.ctx.state !== 'running') {
      await this.ctx.resume()
    }
  }

  mute(value) {
    this.muted = !!value
    if (this.ctx) this.out.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, this.muted ? 0.055 : 0.31)
  }

  gain(to, value) {
    const g = this.ctx.createGain()
    g.gain.value = value
    g.connect(to)
    return g
  }

  pan(to, x) {
    const p = this.ctx.createStereoPanner()
    p.pan.value = clamp(x, -1, 1)
    p.connect(to)
    return p
  }

  filter(to, type, hz, q) {
    const f = this.ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = hz
    f.Q.value = q
    f.connect(to)
    return f
  }

  source(to, buf, speed, at, loop = true) {
    const src = this.ctx.createBufferSource()
    src.buffer = buf
    src.loop = loop
    src.playbackRate.value = speed
    src.connect(to)
    src.start(at, loop ? rand(0, buf.duration) : rand(0, 1))
    return src
  }

  // An exponential tail with a short, click-free release to digital zero.
  envelope(to, at, amp, rise, fall) {
    const g = this.gain(to, 0)
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(amp, at + rise)
    g.gain.exponentialRampToValueAtTime(amp * 0.001, at + rise + fall)
    g.gain.linearRampToValueAtTime(0, at + rise + fall + 0.03)
    return g
  }

  tone(to, at, hz, amp, rise, fall, startRatio = 1, wave = null) {
    const osc = this.ctx.createOscillator()
    if (wave) osc.setPeriodicWave(wave)
    osc.frequency.setValueAtTime(hz * startRatio, at)
    osc.frequency.exponentialRampToValueAtTime(hz, at + Math.max(rise, fall * 0.15))
    osc.connect(this.envelope(to, at, amp, rise, fall))
    osc.start(at)
    osc.stop(at + rise + fall + 0.05)
    return osc
  }

  breath(to, at, hz, amp, rise, fall, q = 0.75) {
    const f = this.filter(this.envelope(to, at, amp, rise, fall), 'bandpass', hz, q)
    const src = this.source(f, this.noise, 1, at, false)
    src.stop(at + rise + fall + 0.05)
    return f
  }

  build(ctx) {
    this.ctx = ctx
    const t = ctx.currentTime
    this.out = this.gain(ctx.destination, 0)
    this.out.gain.setTargetAtTime(this.muted ? 0 : 1, t, 0.45)
    const safety = ctx.createWaveShaper()
    safety.curve = Float32Array.from({ length: 4097 }, (_, i) => 0.97 * Math.tanh((i / 2048 - 1) * 1.15))
    safety.connect(this.out)
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -13
    comp.knee.value = 9
    comp.ratio.value = 4
    comp.attack.value = 0.004
    comp.release.value = 0.48
    comp.connect(safety)
    const mix = this.filter(this.filter(comp, 'highpass', 24, 0.7), 'lowpass', 8700, 0.68)
    const space = ctx.createConvolver()
    space.normalize = false
    space.buffer = this.ir && ctx.sampleRate===this.ir.sampleRate ? this.ir : room(ctx)
    space.connect(this.filter(this.filter(mix, 'lowpass', 4100, 0.67), 'highpass', 94, 0.59))
    this.near = this.gain(mix, 0.93)
    this.near.connect(this.gain(space, 0.23))
    this.far = this.gain(mix, 0.71)
    this.far.connect(this.gain(space, 0.59))
    this.noise ||= buffer(ctx, 7.3, 1, 24000, data => {
      for (let i = 0; i < data.length; i++) data[i] = rand(-1, 1)
    })
    const water = this.shallows || shallows(ctx)
    this.shore = this.gain(this.near, 0)
    this.air = this.gain(mix, 0)
    this.wind = [-1, 1].map((side, i) => {
      const channel = this.pan(this.air, side * 0.73)
      const gust = this.filter(this.gain(channel, 0.175), 'bandpass', 230, 1.12)
      const spray = this.filter(this.gain(channel, 0.031), 'bandpass', 1440, 0.68)
      this.source(gust, this.noise, 0.82 + i * 0.13, t)
      this.source(spray, this.noise, 1.04 - i * 0.09, t)
      this.source(this.pan(this.shore, side * 0.74), water, 0.79 + i * 0.12, t)
      return { gust, spray }
    })
    this.bow = ctx.createPeriodicWave(new Float32Array(10), Float32Array.of(0, 1, 0.42, 0.31, 0.09, 0.045, 0.08, 0.022, 0.01, 0.032))
    this.voices = this.gain(this.far, 0)
    this.choir = this.pan(this.voices, 0)
    this.root = this.gain(this.near, 0)
    this.parts = voicings.map(() => this.gain(this.far, 0))
    this.heart = this.gain(this.near, 0)
    for (const [pitch, amp, pan] of [[-12, 0.62, 0], [0, 0.84, -0.1], [0.028, 0.41, 0.21], [12, 0.19, 0.13]]) {
      const osc = ctx.createOscillator()
      osc.frequency.value = note(pitch)
      if (pitch >= 0) osc.setPeriodicWave(this.bow)
      osc.connect(this.gain(this.pan(this.root, pan), amp))
      osc.start(t)
    }
    this.nextPhrase = t + 0.16
    this.nextCall = t + 4.1
    this.nextMix = 0
    this.armed = this.p < 0.64
    this.update(this.time, this.p, this.x)
  }

  // Two detuned bows share a breath, but arrive from different directions.
  strings(to, at, pitch, volume, rise, fall, pan) {
    for (const side of [-1, 1]) {
      const g = this.pan(to, pan + side * 0.34)
      this.tone(g, at + rand(0, 0.16), note(pitch + side * 0.021), volume, rise, fall, 0.997, this.bow)
    }
  }

  bell(to, at, pitch, amplitude, x) {
    const g = this.pan(to, x)
    for (const [ratio, gain, release] of [[1, 1, 7.3], [1.002, 0.31, 6.8], [2.004, 0.38, 4.4], [3.012, 0.13, 2.2], [4.28, 0.034, 0.84]]) {
      this.tone(g, at, note(pitch) * ratio, amplitude * gain, 0.025, release)
    }
  }

  opening(t) {
    this.lastBloom = t
    this.breath(this.far, t, 370, 0.34, 0.53, 4.8)
    this.tone(this.near, t + 0.33, D / 2, 0.16, 0.23, 6.2, 1.6)
    for (const [i, pitch] of [0, 7, 16, 26, 31].entries()) {
      this.strings(this.voices, t + i * 0.14, pitch, 0.081 / (1 + 0.32 * i), 1.3 + i * 0.36, 12 + i, 0.47 * Math.sin(i * 2))
    }
    this.bell(this.voices, t + 0.61, 24, 0.077, -0.08)
    this.bell(this.voices, t + 2.37, 31, 0.041, 0.44)
    this.nextPhrase = t + 6
    this.nextCall = t + 10
  }

  update(timeSeconds, progress, pointerX = 0) {
    this.p = clamp(progress, 0, 3)
    this.x = clamp(pointerX, -1, 1)
    this.time = timeSeconds
    if (!this.ctx) return
    const t = this.ctx.currentTime
    const p = Math.min(1, this.p)
    if (p < 0.47) this.armed = true
    if (this.armed && p >= 0.64) {
      if (t - this.lastBloom > 10) this.opening(t)
      this.armed = false
    }
    if (t < this.nextMix) return
    this.nextMix = t + 1 / 30
    const set = (param, value, lag = 0.18) => param.setTargetAtTime(value, t, lag)
    // The chord must finish opening even if the wheel comes to rest on the light.
    const release = p >= 0.64 ? fade(0, 0.88, t - this.lastBloom) : 0
    const inside = fade(0.42, 0.54, p) - Math.max(release, fade(0.635, 0.73, p))
    const beyond = fade(0.63, 0.74, p)
    const hush = 1 - 0.96 * (fade(0.565, 0.63, p) - Math.max(release, fade(0.64, 0.69, p)))
    const breath = Math.sin(timeSeconds * 0.58) + 0.57 * Math.sin(t * 0.93)
    const depth = fade(1.012, 1.143, this.p)
    const open = fade(1.87, 2.062, this.p)
    const dawn = fade(2.465, 2.61, this.p)
    const still = 1 - .966 * (fade(2.374, 2.452, this.p) - fade(2.49, 2.581, this.p))
    set(this.voices.gain, (1 - 0.95 * inside) * hush * (1 - depth), 0.24)
    set(this.choir.pan, -this.x * 0.37 + 0.15 * Math.sin(t * 0.34))
    const breeze = 1 - .83 * depth + .56 * open - .51 * dawn
    set(this.air.gain, (0.79 + 0.13 * breath) * (1 - 0.82 * inside) * hush * breeze * still)
    set(this.shore.gain, (1 - fade(0.07, 0.4, p) + 0.81 * beyond - .81 * depth + .56 * dawn) * (0.21 - 0.056 * breath))
    set(this.root.gain, (0.088 + 0.014 * breath + 0.058 * inside - 0.023 * beyond) * hush * (1 - .7 * depth + .23 * dawn) * still)
    for (const [i, w] of this.wind.entries()) {
      set(w.gust.frequency, 194 + 48 * Math.sin(t * 0.39 + i * 2) + 23 * breath + 72 * p - 105 * (depth - open))
      set(w.spray.frequency, 1240 + 530 * Math.sin(t * 0.32 + i) + 310 * this.x * (i ? 1 : -1) + 1150 * open - 380 * (depth - open))
    }
    if (depth || this.part !== -1) this.afterEclipse(t, set, depth, open, dawn, still)
    if (depth === 1) return
    if (t >= this.nextPhrase) {
      // D minor opens into D major as the threshold is crossed.
      const line = p < 0.64 ? [7, 15, 14, 7, 10, 19, 14, 12] : [16, 19, 26, 12, 9, 24, 19, 14]
      const n = this.phrase++ % line.length
      this.strings(this.choir, t, line[n], 0.064, rand(2.2, 4), rand(9, 15), rand(-0.38, 0.38))
      if (n % 3 === 1) this.bell(this.choir, t + 0.55, line[n] + 12, 0.034, rand(-0.74, 0.74))
      this.nextPhrase = t + rand(4.1, 6.7)
    }
    if (t >= this.nextCall) {
      const x = rand(-0.76, 0.76)
      const g = this.pan(this.voices, x)
      const hz = note(Math.random() < 0.5 ? 7 : 12)
      for (const partial of [1, 2.01, 3.02]) {
        const song = this.tone(g, t, hz * partial, 0.058 / partial ** 1.7, 2.4, 7, 0.76)
        song.frequency.exponentialRampToValueAtTime(hz * partial * 0.85, t + 6.8)
      }
      this.nextCall = t + rand(17, 29)
    }
  }

  // Three formants give the submerged choir an "o" that stays in place
  // while the vocal folds change pitch. Cache each voicing on first use.
  vowel(pitch) {
    if (!this.vowels) this.vowels = new Map()
    if (!this.vowels.has(pitch)) {
      const imaginary = new Float32Array(36)
      for (let i = 1; i < imaginary.length; i++) {
        const f = i * note(pitch)
        const peak = (hz, width) => Math.exp(-(((f - hz) / width) ** 2))
        imaginary[i] = (.24 + 1.3 * peak(434, 132) + .65 * peak(865, 154) + .21 * peak(2260, 264)) / i ** 1.26
      }
      this.vowels.set(pitch, this.ctx.createPeriodicWave(new Float32Array(36), imaginary))
    }
    return this.vowels.get(pitch)
  }

  chord(t, part, index) {
    const to = this.parts[part]
    const pitches = voicings[part][index]
    const opening = part === 3 && index === 0
    // Low to high, like staggered inhalations. The sub bass remains centred.
    this.tone(to, t, note(pitches[0]), part === 1 ? .065 : .112, .94, 16, .998)
    for (let i = 1; i < pitches.length; i++) {
      const pitch = pitches[i]
      const at = t + (i - 1) * (opening ? .23 : .28)
      const level = [.071, .042, .061, .056][part] * (1.15 - i * .124)
      const pan = (i % 2 ? -1 : 1) * (.13 + .06 * i) + .07 * this.x
      if (part >= 2) {
        this.strings(to, at, pitch, level, opening ? 1.53 : 2.85, 14, pan)
      } else {
        const wave = part === 0 ? this.vowel(pitch) : null
        for (const side of [-1, 1]) {
          const hz = note(pitch + side * .032)
          const voice = this.pan(to, pan + side * .29)
          const tone = this.tone(voice, at, hz, level, 2.1, 16, .988, wave)
          tone.frequency.exponentialRampToValueAtTime(hz * .997, at + 3.84 + side * .163)
          tone.frequency.exponentialRampToValueAtTime(hz, at + 5.64)
        }
      }
    }
    if (part === 1 || part === 3) {
      this.bell(to, t + .3, pitches[3], .038, -.56)
      this.bell(to, t + 1.22, pitches[2] + 12, .027, .57)
    }
  }

  plunge(t, pan, level) {
    const g = this.pan(this.far, pan * .61)
    this.tone(g, t, 42, .18 * level, .054, 3.7, 3.2)
    const rush = this.breath(g, t, 588, .42 * level, .28, 3.65, .59)
    rush.frequency.exponentialRampToValueAtTime(85, t + 1.27)
    for (let i = 0; i < 14; i++) {
      const at = t + rand(0, 1.48)
      const side = this.pan(this.far, pan * .38 + rand(-.66,.66))
      this.tone(side, at, rand(320, 1170), .028 * level, .006, rand(.09, .36), .67)
    }
  }

  // A double pressure wave followed by the ringing membrane.
  pulse(to, t, pan, level) {
    const p = this.pan(to, pan * .45)
    this.tone(p, t, 57, .205 * level, .032, .74, 1.7)
    this.tone(p, t + .219, 74, .133 * level, .024, .595, 1.42)
    this.breath(p, t + .04, 310, .063 * level, .08, .94, .74)
    this.tone(p, t + .115, note(26), .014 * level, .28, 1.9, .984)
  }

  wings(to, t, x, level) {
    // A brief passing flock, with opposing motions on the two channels.
    for (let i = 0; i < 7; i++) {
      const pan = this.pan(to, x * .34 + (i / 6 - .5) * 1.1)
      const at = t + .218 * i + rand(0,.046)
      this.breath(pan, at, rand(514,1038), .052 * level, .06, .34, .58)
      this.breath(pan, at + .094, rand(1137, 2810), .016 * level, .025, .26, .76)
    }
    const from = this.pan(to, -.67 * x)
    for (const [offset, hz, ratio] of [[.23, 1504, .78], [.42, 1348, 1.25], [.67, 1672, .76]]) {
      this.tone(from, t + offset, hz, .022 * level, .043, .29, ratio)
    }
  }

  afterEclipse(t, set, depth, open, dawn, still) {
    const p = this.p
    const glass = fade(1.415, 1.621, p)
    const rise = fade(2.141, 2.394, p)
    const gains = [depth - glass, glass - open, (open - dawn) * still * (1 + .38 * rise), dawn]
    this.parts.forEach((bus, i) => set(bus.gain, gains[i], .153))
    set(this.heart.gain, glass - open, .18)
    if (p < 1.05) this.diveReady = true
    if (p < 2.26) this.dawnReady = true
    if (!depth) {
      this.part = -1
      return
    }
    if (this.diveReady && p >= 1.099) {
      if (p < 1.5 && t - this.lastDive > 6) {
        this.plunge(t, this.x, 1)
        this.lastDive = t
      }
      this.diveReady = false
    }
    if (this.dawnReady && p >= 2.48) {
      if (p < 2.72 && t - this.lastDawn > 7) {
        this.breath(this.far, t, 1230, .143, .43, 3.3, .5)
        this.tone(this.near, t + .08, D / 2, .195, .36, 9.8, 1.12)
        // D–E–A resolves to F sharp with the very last expansile breath.
        for (const [offset, pitch, level, pan] of [[.24, 24, .082, -.21], [1.52, 26, .061, .18], [2.17, 33, .054, .35], [3.52, 28, .065, .04]]) {
          this.bell(this.far, t + offset, pitch, level, pan)
        }
        this.lastDawn = t
      }
      this.dawnReady = false
    }
    const part = p < 1.52 ? 0 : p < 1.98 ? 1 : p < 2.48 ? 2 : 3
    if (this.part !== part) {
      this.part = part
      this.measure = 0
      this.nextMeasure = Math.max(t, this.lastMeasure + 1.26)
      this.nextEffect = Math.max(t + .58, this.lastEffect + 1)
    }
    if (t >= this.nextMeasure) {
      this.chord(t, part, this.measure++ % 4)
      this.lastMeasure = t
      this.nextMeasure = t + [4.74, 4.06, 3.36 - .59 * rise, 5.68][part]
    }
    // The bell contracts every 1.6 s on the visual clock. Schedule slightly
    // ahead to compensate for the pressure wave's attack and DAC latency.
    const toCrest = Math.ceil(this.time / 1.6) * 1.6 - this.time
    if (part === 1 && t >= this.lastBeat + .84 && toCrest < .18) {
      this.lastBeat = t + Math.max(0, toCrest - .055)
      this.pulse(this.heart, this.lastBeat, this.x, .8 + .19 * Math.sin(t * .78))
    }
    if (t < this.nextEffect) return
    const to = this.parts[part]
    if (part === 0) {
      // Drawn-out glissando echoing down the ribbed nave.
      const g = this.pan(to, this.x * .3 - .47)
      g.pan.linearRampToValueAtTime(.64, t + 4.6)
      for (const h of [1, 2.01, 3.04]) {
        const hz = h * note(14)
        const call = this.tone(g, t, hz, .059 / h ** 2, 1.37, 7.27, .646)
        call.frequency.exponentialRampToValueAtTime(hz * .762, t + 4.4)
      }
    } else if (part === 1) {
      this.bell(to, t, [28, 33, 38][this.measure % 3], .021, rand(-.8,.8))
    } else if (part === 2) {
      const g = this.pan(to, rand(-.56, .56))
      this.breath(g, t, 1370 + 880 * rise, .042 + .029 * rise, .72, 3.8, .95)
      this.strings(g, t, 26, .026 + .019 * rise, 1.53, 7, .04)
    } else this.wings(to, t, rand(-1,1), .53)
    this.lastEffect = t
    this.nextEffect = t + [13, 3.54, 3.03, 13.8][part] * rand(.84,1.3)
  }

  awaken(stage, pan = 0) {
    if (!this.ctx || this.muted) return
    const t = this.ctx.currentTime
    const gap = t - this.lastAccent
    if (gap < .35) return
    this.lastAccent = t
    const level = .27 + .73 * fade(.35, 1.85, gap)
    const g = this.pan(this.far, pan * .67)
    const n = this.accent++ % 4
    if (stage === 4) {
      this.plunge(t, pan, .68 * level)
      this.bell(g, t + .057, [9, 16, 24, 26][n], .073 * level, .085)
    } else if (stage === 5) {
      this.pulse(this.near, t, pan, level)
      this.lastBeat = t
      this.bell(g, t, [26, 28, 33, 38][n], .075 * level, .11)
    } else if (stage === 6) {
      this.tone(this.near, t, D / 2, .168 * level, .025, 3.5, 3)
      this.breath(g, t, 724, .26 * level, .045, 2.4)
      this.breath(g, t + .18, 1990, .066 * level, .32, 2.21)
      this.strings(g, t, 26, .074 * level, .37, 6.8, .04)
    } else if (stage === 7) {
      this.wings(g, t, pan, level)
      this.bell(g, t, [24, 28, 31, 38][n], .071 * level, -.18)
      this.bell(g, t + .48, [31, 33, 38, 40][n], .032 * level, .25)
    }
  }

  ripple(pan = 0, intensity = 0.5) {
    if (!this.ctx || this.muted) return
    const t = this.ctx.currentTime
    if (t - this.lastRipple < 0.185) return
    this.lastRipple = t
    const a = 0.29 + 0.71 * clamp(intensity)
    const g = this.pan(this.near, pan * 0.88)
    this.breath(g, t, 760, 0.105 * a, 0.046, 0.56)
    this.breath(g, t + 0.034, 1660, 0.042 * a, 0.078, 0.43)
    for (let i = 0; i < 8; i++) {
      const hz = i ? rand(510, 1790) : rand(144, 284)
      this.tone(g, t + i * rand(0.007, 0.039), hz, a * 0.038 / (1 + 0.82 * i), 0.004, i ? 0.09 : 0.22, 0.75)
    }
  }

  crack(strength = 1, pan = 0) {
    if (!this.ctx || this.muted) return
    const t = this.ctx.currentTime
    const gap = t - this.lastCrack
    if (gap < 0.26) return
    if (t < 0.6) this.out.gain.setTargetAtTime(1, t, 0.012)
    this.lastCrack = t
    const a = (0.48 + 0.52 * clamp(strength)) * (0.3 + 0.7 * fade(0.26, 1.9, gap))
    const g = this.pan(this.near, pan * 0.65)
    this.tone(g, t, D / 2, 0.24 * a, 0.032, 3.45, 2.15)
    this.tone(g, t, D, 0.16 * a, 0.012, 2.04, 3.3)
    this.breath(g, t, 240, 0.95 * a, 0.004, 1.3)
    this.breath(g, t, 1510, 0.37 * a, 0.002, 0.12)
    this.breath(this.far, t, 540, 0.23 * a, 0.26, 3.4)
    for (let i = 0; i < 19; i++) {
      const at = t + 0.025 + 1.54 * Math.random() ** 2.8
      const pos = this.pan(this.near, 0.35 * pan + rand(-0.71, 0.71))
      const amp = rand(0.08, 0.35) * a * Math.exp((t - at) * 1.46)
      this.breath(pos, at, rand(370, 3120), amp, 0.001, rand(0.036, 0.26), 1.9)
      this.tone(pos, at, rand(136, 720), amp * 0.18, 0.002, rand(0.083, 0.35), 1.34)
    }
    if (gap > 1) this.bell(this.far, t + 0.29, 19, 0.065 * a, -pan * 0.5)
  }
}
