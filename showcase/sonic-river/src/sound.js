// Wind and tyre hiss use filtered noise. Pickup transients bypass the wind
// filter and briefly dip the continuous layers, even at full throttle.
export function createSound() {
  let context, bus, engine, noise, wind, motor, skid, muted = false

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
    if (duration) source.stop(at + duration)
    return { level: level.gain, frequency }
  }

  function start() {
    if (!window.AudioContext || muted) return
    if (!context) {
      context = new AudioContext()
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

  function dip(seconds) {
    const t = context.currentTime
    engine.gain.cancelScheduledValues(t)
    engine.gain.setTargetAtTime(.36, t, .008)
    engine.gain.setTargetAtTime(1, t + seconds, .065)
  }
  function cue(name) {
    if (!context || muted) return
    if (name === 'charge') {
      dip(.076)
      voice('sine', 680, .165, 1490, .107)
      voice('sine', 1860, .085, 2180, .165, .038)
      voice('noise', 8700, .08, 1250, .054)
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
    } else if (name === 'avoid') {
      voice('noise', 4700, .34, 820, .39)
      voice('sine', 1370, .055, 380, .31)
    } else if (['hit', 'down', 'land', 'retry', 'rub'].includes(name)) {
      voice('noise', 2400, .44, 240, .28)
      voice('sine', 101, .38, 32, .3)
    } else if (name === 'jump') voice('noise', 400, .24, 2300, .34)
    else if (name === 'tick') voice('sine', 620, .14, 620, .21)
    else if (name === 'go' || name === 'finish' || name === 'short') voice('sine', 890, .18, 1400, .46)
  }
  function update(r, playing) {
    if (!context) return
    const t = context.currentTime
    const speed = playing ? Math.min(1.32, r.speed / 114) : 0
    wind.frequency.setTargetAtTime(170 + 1300 * speed, t, .12)
    wind.level.setTargetAtTime(.3 * speed, t, .064)
    skid.level.setTargetAtTime((r.brake ? .21 : r.air ? 0 : .033) * speed, t, .08)
    motor.frequency.setTargetAtTime(38 + speed * 105 + r.boost * 86, t, .045)
    motor.level.setTargetAtTime(speed * (.026 + .041 * r.boost), t, .048)
  }
  return { start, cue, update, toggle() {
    muted = !muted
    if (!muted) start()
    if (bus) bus.gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, .008)
    return muted
  } }
}
