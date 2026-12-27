import { playerVoice, opponents } from './roster.js'
import { readSpeech, quiet } from './performance.js'
// Original music, dialogue, room tone and foley produced for this game with Sound.
// Each cue has Uncle's offset, Aunt's offset, duration in seconds, and both captions.
// A null offset skips that speaker. Background remarks are captioned over room ambience.
const lines = {
  start: [
    [0.3, null, 1.7, '新年快樂！來！', 'Happy New Year! Here!'],
    [null, 0.3, 2.2, '大年初二，發紅包囉！', 'Day two! Red envelope time!'],
  ],
  chase: [
    [2.8, 3.3, 1.5, '你給我站住！', 'Get back here!'],
    [5.1, 5.6, 1.8, '欸欸欸！不要跑！', 'Hey, hey, hey! Don’t run!'],
    [null, 58.3, 2.05, '麥擱走啊啦！', 'Quit running away!'],
  ],
  hit: [
    [7.7, 8.2, 1.8, '拿去買糖果吃啦！', 'Go buy some candy!'],
    [10.3, 10.8, 2, '收著啦！小小心意！', 'Take it! It’s just a little something!'],
  ],
  block: [
    [13.1, 13.6, 1.7, '唉唷！不用啦！', 'Oh, you really shouldn’t!'],
    [15.6, 16.1, 2.3, '你這樣我很不好意思捏！', 'You’re embarrassing me!'],
    [18.7, 19.2, 1.8, '你不要再塞了啦！', 'Stop shoving it at me!'],
    [null, 52.1, 2.1, '足歹勢捏！', 'You’re making me blush!'],
    [null, 61.4, 2.06, '毋通啦！毋通啊！', 'Oh no, don’t! Please!'],
  ],
  parry: [
    [21.3, 21.8, 1.5, '免啦！免啦！', 'No need! Really!'],
    [23.6, 24.1, 1.8, '你比我還需要啦！', 'You need it more than I do!'],
    [null, 49.24, 1.86, '歹勢，歹勢啦！', 'Sorry! So sorry!'],
  ],
  dodge: [
    [26.2, null, 1.5, '我去倒個茶！', 'Just getting some tea!'],
    [null, 26.7, 1.5, '我去上廁所！', 'Bathroom break!'],
    [null, 55.2, 2.16, '麥擱追啊啦！', 'Stop chasing me!'],
  ],
  tug: [
    [28.5, null, 1.2, '放手啦！', 'Let go!'],
    [null, 29, 1.7, '欸！要破了啦！', 'Hey! It’s tearing!'],
    [null, 64.5, 2.3, '麥鬧啦，有夠歹勢！', 'Cut it out! You’re embarrassing me!'],
  ],
  kid: [[30.5, 31.5, 1.7, '給小孩子的啦！', 'It’s for the kids!']],
  palm: [[33, 34, 1.5, '真的不用啦！', 'Seriously, no thanks!']],
  shake: [[35.3, 36.3, 1.5, '改天換你請！', 'You can treat me next time!']],
  threat: [[37.6, 38.6, 2.7, '你這樣我下次真的不來了喔！', 'Keep this up and I won’t come next year!']],
  family: [[41.1, 42.1, 1.7, '大家來幫忙啊！', 'Everybody, help me out!']],
  crowd: [
    [null, null, 2.05, '好了啦！收一收就好了啦！', 'Enough! Just take it!'],
    [null, null, 2.05, '哎唷，又開始了！', 'Oh boy, here they go again!'],
    [null, null, 2.05, '阿嬤，妳看！', 'Grandma, look!'],
  ],
  table: [
    [null, null, 2.05, '小心那個茶几！', 'Watch the coffee table!'],
    [null, null, 2.05, '不要把阿嬤的東西弄壞啦！', 'Don’t break Grandma’s things!'],
  ],
  win: [[43.6, 44.6, 1.5, '恭喜發財啦！', 'Here’s to good fortune!']],
  lose: [[45.9, 46.9, 1.3, '明年再來！', 'Just wait till next year!']],
}

const clips = {
  flick: [0.23, 0.34],
  crinkle: [2.28, 1.5],
  shoe: [4.46, 0.33],
  slap: [5.97, 0.53],
  clatter: [9.18, 0.58],
  dishes: [10.12, 1.28],
  slam: [12.28, 0.95],
}

const clamp = (n) => Math.max(0, Math.min(1, n))
const random = (a, b) => a + Math.random() * (b - a)
const special = new Set(['kid', 'palm', 'shake', 'threat', 'family', 'win', 'lose'])

export class Sound {
  constructor() {
    this.buffers = {}
    this.rivalVoice = opponents[0].voice
    this.nodes = new Set()
    this.mixes = [0.65, 0.85, 1]
    this.cooldown = new Map()
    this.recent = new Map()
    this.elapsed = 0
    this.lastLine = 0
    this.duration = 0
    // Fetch before the first gesture. Decode inside the unlocked audio context.
    this.assets = ['uncle', 'aunt', 'reunion', 'room', 'foley'].map((name) => [
      name,
      fetch(new URL('./audio/' + name + '.mp3', document.baseURI))
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .catch(() => null),
    ])
  }

  start() {
    const Context = window.AudioContext || window.webkitAudioContext
    if (!Context) return
    if (!this.ctx) {
      const ctx = (this.ctx = new Context())
      const limiter = ctx.createDynamicsCompressor()
      limiter.threshold.value = -10
      limiter.ratio.value = 6
      limiter.attack.value = 0.003
      limiter.release.value = 0.14
      limiter.connect(ctx.destination)
      this.bus = this.mixes.map((volume) => {
        const gain = ctx.createGain()
        gain.gain.value = volume
        gain.connect(limiter)
        return gain
      })
      this.duck = ctx.createGain()
      this.duck.connect(this.bus[0])
      const noise = (this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate))
      const samples = noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = random(-1, 1)
      this.loaded = Promise.all(
        this.assets.map(
          ([name, bytes]) =>
            bytes
              .then((data) => data && ctx.decodeAudioData(data))
              .then((buffer) => {
                if (!buffer) return
                this.buffers[name] = buffer
                if (this.live) this.bed(name)
                if (this.pending?.name === name) this.startVoice(this.pending)
              })
              .catch(() => {}), // A missing clip mustn't suppress the other audio channels.
        ),
      )
      this.assets = []
    }
    this.pause(false)
  }

  set(music, fx, voice) {
    this.mixes = [music, fx, voice].map(clamp)
    this.bus?.forEach((bus, i) => bus.gain.setTargetAtTime(this.mixes[i], this.ctx.currentTime, 0.025))
    this.audition?.bus.forEach((bus, i) => bus.gain.setTargetAtTime(this.mixes[i], bus.context.currentTime, 0.025))
    if (!voice) this.cancelSpeech()
  }

  // Keep the paused round's playhead and voice cooldowns untouched during a sound check.
  async preview() {
    if (!this.ctx) this.start()
    if (!this.ctx) return
    this.endPreview()
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    const bus = this.mixes.map((level) => {
      const gain = ctx.createGain()
      gain.gain.value = level
      gain.connect(ctx.destination)
      return gain
    })
    const mix = (this.audition = { ctx, bus })
    await Promise.all([this.loaded, ctx.resume().catch(() => {})])
    if (this.audition !== mix) return
    const start = ctx.currentTime
    const cue = (name, index, offset, delay, length, volume, rate = 1) => {
      if (!this.buffers[name]) return
      const source = ctx.createBufferSource()
      source.buffer = this.buffers[name]
      source.playbackRate.value = rate
      const level = ctx.createGain()
      const at = start + delay
      level.gain.setValueAtTime(0, at)
      level.gain.linearRampToValueAtTime(volume, at + 0.025)
      level.gain.setTargetAtTime(0, at + length / rate - 0.15, 0.035)
      source.connect(level)
      level.connect(bus[index])
      source.start(at, offset, length)
    }
    cue('reunion', 0, 6.7, 0, 3.2, 0.51)
    cue('foley', 1, 12.28, 0.18, 0.95, 0.88)
    const { track, rate } = this.rivalVoice
    cue(track ? 'aunt' : 'uncle', 2, lines.block[0][track] - 0.115, 0.74, 2.08, 1.14, rate)
    mix.timer = setTimeout(() => this.endPreview(), 3250)
  }

  endPreview() {
    if (!this.audition) return
    clearTimeout(this.audition.timer)
    this.audition.ctx.close().catch(() => {})
    this.audition = null
  }

  pause(paused) {
    this.endPreview()
    if (this.ctx) {
      if (paused) this.ctx.suspend().catch(() => {})
      else this.ctx.resume().catch(() => {})
    }
  }

  cancelSpeech() {
    this.pending = null
    if (this.voice) {
      const now = this.ctx.currentTime
      this.voice.gain.gain.cancelScheduledValues(now)
      this.voice.gain.gain.setTargetAtTime(0, now, 0.009)
      this.voice.source.stop(now + 0.045)
      this.voice = null
    }
  }

  stop() {
    this.endPreview()
    this.live = false
    this.cancelSpeech()
    for (const source of this.nodes) source.stop()
    this.nodes.clear()
    this.score = null
  }

  reset() {
    this.stop()
    this.start()
    this.live = true
    this.elapsed = 0
    this.nextPulse = 55
    this.lastLine = 0
    this.duration = 0
    this.cooldown.clear()
    this.recent.clear()
    if (!this.ctx) return
    this.duck.gain.cancelScheduledValues(this.ctx.currentTime)
    this.duck.gain.value = 1
    this.bed('reunion')
    this.bed('room')
  }

  bed(name) {
    if (!this.buffers[name] || !['reunion', 'room'].includes(name)) return
    const music = name === 'reunion'
    if (music && this.elapsed >= 60) return
    const node = this.ctx.createBufferSource()
    node.buffer = this.buffers[name]
    node.loop = !music
    const gain = this.ctx.createGain()
    gain.gain.value = music ? 0.58 : 0.14
    gain.connect(music ? this.duck : this.bus[1])
    node.connect(gain)
    node.start(0, music ? this.elapsed : random(0, 10))
    this.track(node)
    if (music) this.score = { node, start: this.ctx.currentTime, offset: this.elapsed }
  }

  update(elapsed) {
    if (!this.live || !this.ctx) return
    this.elapsed = elapsed
    const now = this.ctx.currentTime
    // Follow slow-motion exchanges without restarting the score for every hit stop.
    if (this.score) {
      const score = this.score
      score.offset += (now - score.start) * score.node.playbackRate.value
      score.start = now
      score.node.playbackRate.value = 1 + Math.max(-0.09, Math.min(0.09, (elapsed - score.offset) / 5))
    }
    if (elapsed >= this.nextPulse && elapsed < 60) {
      this.nextPulse = elapsed + 0.54 - (elapsed - 55) * 0.037
      this.tone(124, 43, 0.18, 0.48)
      this.tone(91, 47, 0.15, 0.28, 0.15)
    }
  }

  track(node) {
    this.nodes.add(node)
    node.onended = () => this.nodes.delete(node)
  }

  // Use the same envelope for a filtered air burst or a pitched impact transient.
  tone(from, to, duration, level, delay = 0, air = false) {
    const ctx = this.ctx
    const start = ctx.currentTime + delay
    const end = start + duration
    const source = air ? ctx.createBufferSource() : ctx.createOscillator()
    const pitch = air ? ctx.createBiquadFilter() : source
    if (air) {
      source.buffer = this.noise
      source.loop = true
      pitch.type = 'bandpass'
      pitch.Q.value = 0.85
      source.connect(pitch)
    }
    pitch.frequency.setValueAtTime(from, start)
    pitch.frequency.exponentialRampToValueAtTime(to, end)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(level, start + (air ? duration * 0.23 : 0.006))
    gain.gain.exponentialRampToValueAtTime(0.0001, end)
    pitch.connect(gain)
    gain.connect(this.bus[1])
    source.start(start)
    source.stop(end)
    this.track(source)
  }

  sample(clip, actor, level, rate = 1, delay = 0) {
    if (!this.buffers.foley) return
    const ctx = this.ctx
    const source = ctx.createBufferSource()
    source.buffer = this.buffers.foley
    source.playbackRate.value = rate * random(0.95, 1.05)
    const gain = ctx.createGain()
    gain.gain.value = level
    source.connect(gain)
    if (ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner()
      pan.pan.value = actor === 0 ? -0.22 : actor === 1 ? 0.22 : 0
      gain.connect(pan)
      pan.connect(this.bus[1])
    } else gain.connect(this.bus[1])
    source.start(ctx.currentTime + delay, ...clips[clip])
    this.track(source)
  }

  duckMusic(depth, duration) {
    const now = this.ctx.currentTime
    const gain = this.duck.gain
    gain.cancelScheduledValues(now)
    gain.setTargetAtTime(depth, now, 0.035)
    gain.setTargetAtTime(1, now + duration, 0.16)
  }

  play(type, actor) {
    if (!this.ctx || this.ctx.state === 'closed' || !this.mixes[1]) return
    const key = type + actor
    const now = this.ctx.currentTime
    if (now < this.cooldown.get(key)) return
    this.cooldown.set(key, now + (type === 'step' ? 0.13 : 0.06))
    const foley = (clip, vol, rate, delay) => this.sample(clip, actor, vol, rate, delay)
    const air = (from, to, length, vol, delay) => this.tone(from, to, length, vol, delay, true)
    const ring = (hz, length, vol, delay) => {
      this.tone(hz, hz * 0.99, length, vol, delay)
      this.tone(hz * 2.61, hz * 2.6, length * 0.38, vol * 0.4, delay)
    }
    const punch = (vol, delay = 0) => {
      foley('slap', vol, 0.9, delay)
      this.tone(178, 41, 0.24, vol * 0.52, delay)
      air(2200, 380, 0.18, vol * 0.5, delay)
    }
    switch (type) {
      case 'step':
        foley('slap', 0.19, random(1.32, 1.65))
        foley('shoe', 0.19, random(0.56, 0.78), 0.033)
        this.tone(120, 67, 0.09, 0.09)
        break
      case 'slipper':
        this.tone(620, 1740, 0.2, 0.13)
        this.tone(1600, 150, 0.36, 0.09, 0.17)
        foley('slap', 0.59, 1.3, 0.52)
        break
      case 'chair':
        foley('clatter', 1.2)
        foley('clatter', 0.43, 1.35, 0.31)
        break
      case 'table':
        foley('dishes', 1.27)
        foley('clatter', 0.58, 1.35, 0.36)
        break
      case 'sofa':
        this.tone(73, 310, 0.31, 0.36)
        this.tone(340, 75, 0.27, 0.26, 0.09)
        foley('slap', 0.65, 0.55)
        break
      case 'charge':
        foley('crinkle', 0.93)
        air(350, 3500, 0.7, 0.37)
        this.tone(110, 490, 0.74, 0.13)
        break
      case 'attack':
      case 'heavy':
        foley('flick', 1.4, type === 'attack' ? 1.15 : 0.75)
        air(2600, 350, 0.33, 0.49)
        if (type === 'heavy') foley('slam', 0.79, 0.87, 0.12)
        break
      case 'hit':
        punch(0.92)
        foley('crinkle', 1, 1.7, 0.04)
        ring(1240, 0.45, 0.12, 0.05)
        break
      case 'push':
        punch(0.71)
        break
      case 'tired':
        air(1000, 390, 0.29, 0.22)
        break
      case 'fooled':
        this.tone(690, 213, 0.24, 0.13)
        break
      case 'awkward':
        foley('shoe', 0.35, 0.43, 0.24)
        break
      case 'block':
        foley('clatter', 0.95, 1.44)
        this.tone(195, 89, 0.15, 0.3)
        ring(730, 0.29, 0.12)
        break
      case 'parry':
        foley('slam', 1.2, 0.83)
        ring(1965, 1.03, 0.21)
        air(5300, 110, 0.86, 0.51)
        this.duckMusic(0.26, 0.5)
        break
      case 'dodge':
        air(4200, 150, 0.36, 0.53)
        foley('shoe', 0.59, 0.72)
        break
      case 'evade':
        air(520, 5100, 0.3, 0.28)
        break
      case 'feint':
        foley('flick', 1.23, 1.27)
        air(1900, 280, 0.18, 0.23)
        break
      case 'tug':
        foley('crinkle', 1.34, 0.81)
        foley('crinkle', 1, 1.32, 1.63)
        break
      case 'beat':
        this.tone(345, 142, 0.14, 0.28)
        foley('flick', 1.4, 1.45)
        break
      case 'pull':
        ring(1190, 0.18, 0.1)
        break
      case 'tugWin':
        punch(0.76)
        foley('crinkle', 1.25, 1.35)
        break
      case 'kid':
        foley('crinkle', 1.25, 1.36)
        air(360, 5800, 0.41, 0.38)
        this.tone(620, 1740, 0.34, 0.21, 0.11)
        ring(1120, 0.59, 0.17, 0.49)
        break
      case 'palm':
        for (let i = 0; i < 6; i++) punch(0.48 + i * 0.06, i * 0.098)
        break
      case 'shake':
        foley('flick', 1.18)
        foley('slap', 1, 1.15, 0.28)
        ring(1740, 0.78, 0.16, 0.34)
        break
      case 'threat':
        air(4400, 170, 0.28, 0.55)
        this.tone(480, 31, 0.53, 0.27)
        this.duckMusic(0.04, 1.4)
        break
      case 'family':
        foley('slam', 1.32, 0.68)
        air(500, 4200, 1.2, 0.32)
        for (let i = 0; i < 10; i++) foley('shoe', 0.8, random(0.66, 1.52), i * 0.079)
        break
      case 'tick':
        ring(840, 0.21, 0.19)
        foley('clatter', 0.48, 1.9)
        break
      case 'start':
        foley('slam', 1.03)
        ring(432, 1.13, 0.19)
        break
      case 'win':
        foley('slam', 1.24, 1.03)
        ring(961, 1.5, 0.16)
        for (let i = 0; i < 16; i++) {
          const delay = 0.15 + i * 0.069
          air(random(1200, 5000), 290, 0.13, 0.32, delay)
          foley('slap', 0.24, random(1.3, 2), delay)
        }
        break
      case 'lose':
        foley('slam', 1.15, 0.62)
        this.tone(320, 58, 0.89, 0.25, 0.13)
        foley('crinkle', 1.21, 0.68, 0.77)
        break
    }
  }

  startVoice({ name, actor, rate, offset, length, now, event }) {
    const ctx = this.ctx
    this.pending = null
    if (ctx.currentTime - now > 0.6 || !this.mixes[2]) return
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    source.buffer = this.buffers[name]
    source.playbackRate.value = rate
    source.connect(gain)
    gain.connect(this.bus[2])
    const start = ctx.currentTime
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(1.24, start + 0.035)
    gain.gain.setTargetAtTime(0, start + (length + 0.26) / rate, 0.017)
    // Include the pickup breath and the release of the last syllable.
    source.start(start, offset - 0.115, length + 0.38)
    this.track(source)
    this.voice = { source, gain, name, actor, rate, start, offset: offset - 0.115, duration: length + 0.38 }
    this.duckMusic(event === 'threat' ? 0.04 : 0.48, length / rate)
  }

  mouth(actor) {
    if (actor !== 0 && actor !== 1) return null
    if (this.pending?.actor === actor) return quiet
    const line = this.voice
    if (!line || line.actor !== actor || !this.mixes[2]) return null
    const name = line.name
    const elapsed = (this.ctx.currentTime - line.start) * line.rate
    if (elapsed < 0 || elapsed > line.duration) return quiet
    return readSpeech(this.buffers[name], line.offset + elapsed)
  }

  speak(event, actor, lang = 'zh') {
    const choices = lines[event]
    if (!choices) return ''
    const now = this.ctx?.currentTime ?? performance.now() / 1000
    const priority = special.has(event)
    if (!priority && now < this.lastLine) return ''
    const crowd = event === 'crowd' || event === 'table'
    const { track: role, rate } = actor === 1 && !crowd ? this.rivalVoice : playerVoice
    const available = choices.filter((row) => (crowd || row[role] !== null) && !(this.recent.get(row[3]) > now))
    if (!available.length) return ''
    const cue = available[Math.floor(Math.random() * available.length)]
    const [, , length, zh, en] = cue
    this.duration = (length + 0.28) / rate
    this.lastLine = now + length / rate + random(0.42, 1.06)
    this.recent.set(zh, now + (priority ? 6 : 11))
    if (this.ctx && this.mixes[2] && !crowd) {
      this.cancelSpeech()
      const name = role ? 'aunt' : 'uncle'
      const voice = { name, actor, rate, offset: cue[role], length, now, event }
      if (this.buffers[name]) this.startVoice(voice)
      else this.pending = voice
    }
    return lang === 'en' ? en : zh
  }
}
