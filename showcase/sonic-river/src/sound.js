// One decoded copy of each Foley recording serves every course. Only the
// continuous road bed ducks under transients, never the preceding pickup.
export function createSound() {
  let context, bus, engine, noise, wind, motor, skid, muted = false
  const clips = new Map(), playing = new Map()
  const vary = () => .94 + Math.random() * .12

  async function load(name) {
    try {
      const response = await fetch(import.meta.env.BASE_URL + 'audio/' + name + '.wav')
      if (!response.ok) throw new Error(response.statusText)
      clips.set(name, await context.decodeAudioData(await response.arrayBuffer()))
    } catch {
      // A missing recording must not interrupt the simulation or other cues.
      console.warn('Audio clip unavailable:', name)
    }
  }
  function watch(source, level) {
    playing.set(source, level.gain)
    source.onended = () => playing.delete(source)
  }
  function clear() {
    if (!context) return
    const t = context.currentTime
    for (const [source, gain] of playing) {
      gain.cancelScheduledValues(t)
      gain.setTargetAtTime(0, t, .004)
      source.stop(t + .025)
    }
    playing.clear()
    engine.gain.cancelScheduledValues(t)
    engine.gain.setTargetAtTime(1, t, .03)
  }
  function play(name, volume, rate = 1, offset = 0, delay = 0) {
    const clip = clips.get(name)
    if (!clip) return false
    const source = context.createBufferSource()
    source.buffer = clip
    source.playbackRate.value = rate
    const level = context.createGain(), at = context.currentTime + delay
    level.gain.setValueAtTime(0, at)
    level.gain.linearRampToValueAtTime(volume, at + .004)
    source.connect(level).connect(bus)
    watch(source, level)
    source.start(at, offset)
    return true
  }

  function voice(wave, hz, gain, end, duration, delay = 0) {
    const at = context.currentTime + delay
    const hiss = wave === 'noise'
    const source = hiss ? context.createBufferSource() : context.createOscillator()
    const level = context.createGain()
    let frequency
    if (hiss) {
      source.buffer = noise
      source.loop = !duration
      const filter = context.createBiquadFilter()
      filter.Q.value = .55
      frequency = filter.frequency
      source.connect(filter).connect(level)
    } else {
      source.type = wave
      frequency = source.frequency
      source.connect(level)
    }
    level.connect(duration ? bus : engine)
    frequency.setValueAtTime(hz, at)
    if (duration) {
      const tail = at + duration
      frequency.exponentialRampToValueAtTime(end, tail - duration * .28)
      level.gain.setValueAtTime(0, at)
      level.gain.linearRampToValueAtTime(gain, at + .007)
      level.gain.exponentialRampToValueAtTime(gain * .54, at + duration * .34)
      level.gain.exponentialRampToValueAtTime(.0001, tail)
    } else level.gain.value = gain
    source.start(at)
    if (duration) {
      watch(source, level)
      source.stop(at + duration)
    }
    return { level: level.gain, frequency }
  }

  function start() {
    if (!window.AudioContext || muted) return
    if (!context) {
      context = new AudioContext()
      for (const name of ['engage', 'tyre', 'frame', 'pass', 'cheer']) load(name)
      engine = context.createGain()
      bus = context.createGain()
      const limiter = context.createDynamicsCompressor()
      limiter.threshold.value = -8
      limiter.knee.value = 4
      limiter.attack.value = .002
      limiter.release.value = .11
      engine.connect(bus).connect(limiter).connect(context.destination)
      noise = context.createBuffer(1, context.sampleRate * 3, context.sampleRate)
      const samples = noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      wind = voice('noise', 500, 0)
      skid = voice('noise', 2600, 0)
      motor = voice('triangle', 57, 0)
    }
    context.resume().catch(() => {})
  }

  function dip(seconds, level = .36) {
    const t = context.currentTime
    engine.gain.cancelScheduledValues(t)
    engine.gain.setTargetAtTime(level, t, .008)
    engine.gain.setTargetAtTime(1, t + seconds, .065)
  }
  function cue(name) {
    if (!context || muted) return
    if (name === 'charge') {
      dip(.065, .61)
      // A short metal strike with inharmonic overtones. Keep the decay
      // short enough for the next cell in a full-speed run.
      const pitch = 1 + (Math.random() - .5) * .048
      play('engage', .46, 1.26 * pitch, .028)
      voice('sine', 1730 * pitch, .09, 1730 * pitch, .144)
      voice('sine', 2910 * pitch, .052, 2910 * pitch, .086)
      voice('sine', 4620 * pitch, .027, 4620 * pitch, .048)
    } else if (name === 'baseHit' || name === 'homeRun') {
      const full = name === 'homeRun'
      dip(full ? .41 : .14)
      voice('noise', 4300, .21, 730, .1)
      voice('sine', 370, .27, 1450, .24)
      voice('sine', 1800, .083, 2560, .31, .05)
      if (full) {
        voice('noise', 650, .43, 4200, 1.15)
        voice('sine', 168, .47, 34, .68)
      }
    } else if (name === 'liftoff') {
      dip(.7)
      voice('noise', 8800, .44, 180, 1.85)
      voice('sine', 225, .51, 27, 1.35)
      voice('triangle', 115, .13, 1810, .92)
      voice('noise', 275, .41, 5600, 2.4, .24)
    } else if (name === 'skim' || name === 'induction' || name === 'linked') {
      voice('noise', 900, .22, 7200, .41)
      voice('sine', 161, .28, 1690, .34)
      voice('triangle', 310, .15, 72, .54)
    } else if (name === 'burst') {
      dip(.27)
      voice('sine', 148, .37, 40, .44)
      voice('noise', 6600, .4, 480, .58)
      voice('triangle', 255, .16, 1730, .39)
      voice('sine', 740, .09, 2290, .42, .094)
    } else if (['jet', 'fly'].includes(name)) {
      voice('noise', 6500, .39, 230, .85)
      voice('sine', 190, .27, 31, .53)
      voice('triangle', 96, .078, 830, .68)
    } else if (name === 'avoid' || name === 'rub') {
      dip(.19)
      voice('noise', 3200, .26, 720, .39)
      if (name === 'rub') {
        play('frame', .5, vary() * 1.2, .04)
        play('pass', .35, vary() * .6, .99)
      } else play('pass', .52, vary() * 1.28, .85)
    } else if (['hit', 'down', 'land', 'retry'].includes(name)) {
      const hit = name === 'hit' || name === 'retry'
      dip(hit ? .24 : .085)
      play('tyre', hit ? .88 : name === 'land' ? .59 : .33, vary() * (hit ? .86 : 1.12), .012)
      play('frame', hit ? .8 : .26, vary(), hit ? .03 : .21, .044)
      voice('noise', hit ? 1700 : 780, hit ? .32 : .18, 140, hit ? .23 : .13)
    } else if (name === 'finish') {
      dip(1.2)
      play('pass', .42, .88, .82)
      play('cheer', 1.08)
      voice('noise', 2900, .29, 220, .87)
    } else if (name === 'jump') voice('noise', 400, .24, 2300, .34)
    else if (name === 'tick') voice('sine', 620, .14, 620, .21)
    else if (name === 'go' || name === 'short') voice('sine', 890, .18, 1400, .46)
  }
  function update(r, playing) {
    if (!context) return
    const t = context.currentTime
    const speed = playing ? Math.min(1.32, r.speed / 114) : 0
    wind.frequency.setTargetAtTime(170 + 1300 * speed, t, .12)
    wind.level.setTargetAtTime(.245 * speed, t, .064)
    skid.level.setTargetAtTime((r.brake ? .21 : r.air ? 0 : .033) * speed, t, .08)
    motor.frequency.setTargetAtTime(38 + speed * 105 + r.boost * 86, t, .045)
    motor.level.setTargetAtTime(speed * (.026 + .041 * r.boost), t, .048)
  }
  return { start, cue, update, clear, toggle() {
    muted = !muted
    if (!muted) start()
    if (bus) bus.gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, .008)
    return muted
  } }
}
