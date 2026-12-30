// Score cues are original recordings. Web Audio supplies short game foley.
// Dialogue is read on demand by the browser's local Taiwanese Mandarin voice.
export class Sound {
  constructor() {
    this.on = true
    this.voice = true
    this.tracks = []
    this.cue = -1
    this.silent = 0
    window.speechSynthesis?.getVoices()
  }
  start() {
    if (!this.on) return
    if (!this.ctx && window.AudioContext) {
      this.ctx = new AudioContext()
      this.tracks = ['score0', 'score1', 'score2', 'score3', 'room0'].map((file) => {
        const a = new Audio('./audio/' + file + '.m4a')
        a.loop = true
        a.volume = 0
        return a
      })
    }
    this.ctx?.resume().catch(() => {})
    this.play()
    window.speechSynthesis?.getVoices()
  }
  play() {
    this.tracks.forEach((a, i) => {
      if (this.on && this.cue >= 0 && (i === this.cue || i === 4)) a.play().catch(() => {})
      else a.pause()
    })
  }
  music(cue) {
    if (this.cue !== cue) {
      this.cue = cue
      this.play()
    }
    const mute = performance.now() < this.silent
    this.tracks.forEach((a, i) => {
      const volume = mute
        ? 0
        : [0.64, 0.52, 0.34, 0.32, 0.84][i] * (window.speechSynthesis?.speaking ? 0.48 : 1)
      a.volume = mute ? 0 : a.volume + (volume - a.volume) * 0.12
    })
  }
  speak(id, line) {
    if (!this.on || !this.voice || !window.speechSynthesis || performance.now() < this.silent) return
    const synth = window.speechSynthesis
    const voices = synth.getVoices().filter((v) => v.localService && /zh[-_]TW/i.test(v.lang))
    const cast = {
      player: 'Reed',
      uncle: 'Rocko',
      aunt: 'Flo',
      glasses: 'Eddy',
      dad: 'Grandpa',
      granny: 'Grandma',
      waiter: 'Sandy',
      cashier: 'Meijia',
      cousin: 'Reed',
      mom: 'Shelley',
      child: 'Sandy',
    }
    const voice = voices.find((v) => v.name.includes(cast[id])) || voices[0]
    if (!voice) return
    synth.cancel()
    const s = new SpeechSynthesisUtterance(line[0])
    s.voice = voice
    s.lang = 'zh-TW'
    s.rate = id === 'granny' ? 0.97 : 1.17
    s.volume = 0.87
    s.pitch =
      { aunt: 1.2, dad: 0.74, uncle: 0.89, granny: 0.95, glasses: 0.81, cousin: 1.14, player: 0.92 }[id] || 1
    synth.speak(s)
  }
  tone(freq, end, len, amp = 0.06, delay = 0, type = 'sine') {
    if (!this.on || !this.ctx) return
    const c = this.ctx,
      t = c.currentTime + delay,
      g = c.createGain(),
      o = c.createOscillator()
    o.type = type
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(amp, t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.frequency.setValueAtTime(freq, t)
    o.frequency.exponentialRampToValueAtTime(end, t + len)
    o.connect(g).connect(c.destination)
    o.start(t)
    o.stop(t + len + 0.01)
  }
  // A short broadband transient gives the shoulder, wood and porcelain
  // different attacks. Reuse one buffer for simultaneous impacts.
  noise(freq, end, len, amp, delay = 0) {
    if (!this.on || !this.ctx) return
    const c = this.ctx
    if (!this.impulse) {
      this.impulse = c.createBuffer(1, Math.ceil(0.39 * c.sampleRate), c.sampleRate)
      const data = this.impulse.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    const t = c.currentTime + delay
    const source = c.createBufferSource()
    const gain = c.createGain()
    const filter = c.createBiquadFilter()
    source.buffer = this.impulse
    filter.type = 'bandpass'
    filter.Q.value = 0.66
    filter.frequency.setValueAtTime(freq, t)
    filter.frequency.exponentialRampToValueAtTime(end, t + len)
    gain.gain.setValueAtTime(amp, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + len)
    source.connect(filter).connect(gain).connect(c.destination)
    source.start(t)
    source.stop(t + len)
  }
  fx(id) {
    if (id === 'beep' || id === 'bell') {
      this.silent = performance.now() + 820
      window.speechSynthesis?.cancel()
      this.music(this.cue)
      if (id === 'beep') {
        this.noise(1700, 140, 0.09, 0.17)
        this.tone(1840, 1840, 0.48, 0.13, 0.16)
      } else {
        this.noise(3300, 610, 0.15, 0.17)
        for (const f of [642, 1224, 2095]) this.tone(f, f * 0.994, 1.18, 0.045)
      }
      return
    }
    if (id === 'print') {
      this.noise(5300, 1310, 0.24, 0.21)
      for (let i = 0; i < 7; i++) this.noise(860, 210, 0.037, 0.14, i * 0.022)
      this.noise(2800, 570, 0.084, 0.24, 0.18)
      return
    }
    if (performance.now() < this.silent) return
    if (id === 'crash') {
      this.noise(4300, 172, 0.35, 0.41)
      this.tone(203, 47, 0.29, 0.24, 0, 'triangle')
      for (const [delay, f] of [
        [0.044, 3710],
        [0.108, 1984],
        [0.18, 2720],
        [0.42, 3406],
        [0.58, 1845],
        [0.77, 2912],
      ]) {
        this.tone(f, f * 0.96, 0.22, 0.039, delay)
        this.noise(6520, 913, 0.143, 0.13, delay)
      }
    } else if (id === 'land') {
      this.noise(624, 116, 0.24, 0.32)
      this.tone(102, 37, 0.23, 0.19)
      this.tone(72, 38, 0.17, 0.08, 0.113)
    } else if (id === 'scuffle') {
      this.tone(120, 38, 0.14, 0.033)
    } else if (id === 'dash' || id === 'swish') {
      this.tone(id === 'dash' ? 290 : 555, 60, 0.17, 0.064, 0, 'triangle')
    } else if (id === 'spin') {
      this.tone(120, 1300, 0.36, 0.083, 0, 'triangle')
      this.tone(920, 80, 0.43, 0.07, 0.15)
    } else if (id === 'warn') {
      this.tone(690, 1030, 0.16, 0.06)
      this.tone(850, 1420, 0.15, 0.045, 0.1)
    } else if (id === 'sweep') {
      this.noise(3700, 190, 0.22, 0.41)
      this.tone(160, 42, 0.4, 0.2)
      this.tone(2340, 1860, 0.31, 0.09, 0, 'triangle')
      this.tone(3250, 2910, 0.24, 0.05, 0.05)
    } else if (id === 'cup') {
      this.tone(2370, 2350, 0.38, 0.038)
      this.tone(3130, 3100, 0.2, 0.027, 0.07)
    } else if (id === 'alarm') this.tone(450, 990, 0.82, 0.08, 0, 'triangle')
    else if (id === 'error') this.tone(210, 116, 0.42, 0.08, 0, 'square')
    else if (id === 'step') this.tone(145, 45, 0.12, 0.045)
    else if (id === 'click') this.tone(690, 270, 0.105, 0.035)
    else if (id === 'chair') this.tone(175, 66, 0.33, 0.025, 0, 'sawtooth')
    else {
      this.noise(id === 'strike' ? 5120 : 1820, 114, 0.18, 0.39)
      if (id === 'bump') this.tone(228, 36, 0.22, 0.18, 0, 'triangle')
      this.tone(139, 28, 0.48, 0.24)
      this.tone(id === 'strike' ? 1850 : 650, 76, 0.19, 0.077, 0, 'triangle')
    }
  }
}
