// Speech articulation is sampled on the dialogue source's own clock. It
// continues to work with music, a suspended AudioContext and slowed gameplay.
const { PI, sin, cos, exp, sqrt } = Math
const clamp = (x) => Math.min(1, Math.max(0, x))
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const mix = (a, b, t) => a + (b - a) * t
export const quiet = Object.freeze({ level: 0, open: 0, round: 0, spread: 0 })

// Measure the vowel body, upper formants and fricative energy on the dry
// actor track. Never sample the room, music or the microphone. The jaw
// leads the sound slightly and the tapered window bridges audio blocks.
export function readSpeech(buffer, time) {
  const rate = buffer.sampleRate
  const channel = buffer.getChannelData(0)
  const half = Math.round(0.027 * rate)
  const frame = Math.round((time + 0.042) * rate)
  if (frame < 0 || frame >= channel.length) return quiet
  const a = 1 - exp((-2 * PI * 370) / rate),
    b = 1 - exp((-2 * PI * 1100) / rate),
    c = 1 - exp((-2 * PI * 3100) / rate)
  let low = 0,
    mid = 0,
    high = 0,
    bass = 0,
    body = 0,
    vowel = 0,
    hiss = 0,
    power = 0
  const last = Math.min(channel.length, frame + half)
  for (let i = Math.max(frame - half, 0); i < last; i++) {
    const x = channel[i],
      u = (i - frame) / half,
      w = (1 - u * u) ** 2
    low += a * (x - low)
    mid += b * (x - mid)
    high += c * (x - high)
    power += w * x * x
    bass += w * low * low
    body += w * (mid - low) ** 2
    vowel += w * (high - mid) ** 2
    hiss += w * (x - high) ** 2
  }
  const amp = sqrt(power / ((half * 16) / 15))
  if (amp <= 0.005) return quiet
  const level = smooth((amp - 0.005) / 0.031) * clamp(0.39 + sqrt(amp) * 1.77)
  const pitch = body / (bass + body + 1e-7)
  const bright = vowel / (body + vowel + 1e-7)
  const consonant = smooth((hiss / (hiss + body + vowel + 1e-7) - 0.11) / 0.48)
  const open = level * (0.24 + 0.76 * smooth((pitch - 0.104) / 0.57)) * (1 - 0.78 * consonant)
  const round = smooth((0.354 - bright) / 0.28) * smooth((0.75 - pitch) / 0.58)
  return { level, open, round: level * round, spread: level * clamp(0.8 * consonant + 0.76 * bright) }
}

// Silent attract-mode phrases, including the anticipatory breath and a
// closed-lip break between clauses. Each character takes their own turn.
export function greeting(time, woman) {
  const t = (time + (woman ? 2.34 : 0)) % 4.78
  const beats = woman
    ? [
        [0.14, 0.23, 0.55, 0.34],
        [0.44, 0.32, 0.58, 0.97],
        [0.98, 0.16, 0.4, 0.92],
        [1.22, 0.23, 0.5, 0.81],
        [1.63, 0.44, 0.91, 0.14],
      ]
    : [
        [0.16, 0.16, 0.32, 0.08],
        [0.42, 0.21, 0.62, 0.3],
        [0.73, 0.24, 0.88, 0.27],
        [1.06, 0.23, 0.62, 0.3],
        [1.65, 0.33, 0.96, 0.04],
      ]
  let open = 0,
    round = 0
  for (const [peak, width, size, purse] of beats) {
    const w = smooth(1 - Math.abs((t - peak) / width))
    open += size * w
    round += purse * w
  }
  const level = smooth(t / 0.14) * smooth((2.18 - t) / 0.31)
  return { level, open, round, spread: Math.max(0, 0.54 * open - 0.44 * round) }
}

export function eyelids(t, woman) {
  // Blinks have a quick sweep, a few frames in contact and a slower return.
  const cycle = 11.83
  const p = (((t + (woman ? 1.82 : 0)) % cycle) + cycle) % cycle
  const shut = (at, scale = 1) =>
    smooth((p - at) / (0.076 * scale)) * smooth((at + 0.228 * scale - p) / (0.116 * scale))
  return Math.max(shut(1.78), shut(4.97, 0.91), shut(5.292, 0.72) * 0.81, shut(9.33, 1.06))
}

export function facialPerformance({ eye, lipMesh, complexion, irisMap, woman, role }) {
  // How far the cheeks rise before a polite closed smile parts the lips.
  const partAt = role === 'ho' ? 0.55 : role === 'lin' ? 0.586 : woman ? 0.54 : 0.434
  const pose = {}
  return function expression({
    time = 0,
    dt = 1 / 60,
    speechDt = dt,
    reset = false,
    smile = 0.35,
    speech = 0,
    phonation = null,
    blink = 0,
    frown = 0,
    lookX = 0,
    lookY = 0,
    effort = 0,
    surprise = 0,
    appeal = 0,
    glanceDown = 0,
    talk = 0,
    win = false,
    lost = false,
  } = {}) {
    const lag = (key, target, rate, release = rate, step = dt) => {
      const last = pose[key]
      if (reset || last === undefined) return (pose[key] = target)
      return (pose[key] = mix(last, target, 1 - exp(-(last < target ? rate : release) * step)))
    }
    const t = time + (woman ? 1.17 : 0.09)
    const signal = phonation ?? {
      level: talk ? 1 : 0,
      open: speech,
      round: speech * clamp(0.41 + 0.4 * cos(14 * t)),
      spread: 0.33 * speech,
    }
    const articulate = lag('talk', phonation ? signal.level : +!!talk, 26, 15, speechDt)
    const startle = lag('startle', surprise, 32, 9)
    const strict = lag('strict', +frown, 10, 8)
    const lift = lag('lift', appeal, 14, 7)
    const tension = lag('effort', effort, 15, 9)
    const drift = 0.032 * sin(t * 2.12) + 0.017 * sin(t * 4.94 + 0.3)
    const smileMuscle = lag('smile', clamp(smile + drift - 0.21 * startle) * (1 - 0.945 * strict), 9.2, 7.8)
    // The smile pulls sideways before the teeth show. Lip aperture and
    // mandible can close independently, even during a polite broad smile.
    const spread = lag('spread', signal.spread, 26, 18, speechDt)
    const round = lag('round', clamp(1.38 * signal.round), 31, 16, speechDt)
    const jaw = lag('jaw', signal.open, 32, 24, speechDt)
    const breakSmile = clamp(0.49 + 0.36 * sin(t * 2.77) + 0.23 * sin(t * 4.12))
    const grin = clamp(smileMuscle * (0.98 - 0.43 * round - 0.21 * articulate) + 0.15 * spread)
    const rest = smooth((smileMuscle - partAt) * 3.61) * (0.165 + 0.523 * breakSmile) + (win ? 0.165 : 0)
    const opening = clamp(rest * (1 - articulate) + jaw * 0.96 + 0.27 * startle + 0.04 * tension * (1 - articulate))
    const purse = clamp(0.9 * round + 0.38 * strict + 0.08 * +lost)
    const bias = lag(
      'bias',
      (woman ? -0.7 : 0.72) * (0.53 * grin + 0.16 * lift) + 0.18 * sin(2.76 * t) * articulate,
      11,
    )
    const cheek = clamp(0.84 * grin + 0.11 * jaw + 0.13 * tension)
    const squint = clamp(0.225 * cheek + 0.244 * tension + 0.34 * strict - 0.3 * startle)
    const arch = lag(
      'arch',
      0.17 * articulate + 0.19 * jaw + 0.7 * startle + 0.53 * lift + 0.065 * sin(t * 1.74) + 0.07 * +lost,
      16,
      9,
    )
    const wry = lag('wry', (woman ? -1 : 1) * (0.22 * grin + 0.4 * lift + 0.16 * sin(t * 2.47) + 0.24 * spread), 11)
    const knit = clamp(0.48 * tension + 0.84 * strict + 0.23 * +lost - 0.32 * arch)
    lipMesh.morphTargetInfluences[0] = grin
    lipMesh.morphTargetInfluences[1] = opening
    lipMesh.morphTargetInfluences[2] = purse
    lipMesh.morphTargetInfluences[3] = bias
    complexion.morphTargetInfluences[0] = cheek
    complexion.morphTargetInfluences[1] = opening
    complexion.morphTargetInfluences[2] = arch
    complexion.morphTargetInfluences[3] = knit
    // Short fixations separated by fast saccades. Gaze converges a little
    // more on the near packet, and leads the head's turn to the speaker.
    const dart = Math.tanh(13 * sin(t * 2.34 + 0.57 * sin(t * 1.77)))
    const dartY = Math.tanh(9 * cos(t * 3.86 + 0.71 * sin(t * 2.13)))
    const horizontal = lag('eyeX', lookX + 0.032 * dart + 0.009 * sin(8 * t), 46)
    const vertical = lag('eyeY', lookY + 0.032 * dartY + 0.008 * cos(7 * t), 42)
    irisMap.offset.set(-0.14 * horizontal, -0.085 * vertical)
    const close = clamp(blink)
    eye.morphTargetInfluences[0] = close
    eye.morphTargetInfluences[1] = knit
    eye.morphTargetInfluences[2] = arch
    eye.morphTargetInfluences[3] = wry
    eye.morphTargetInfluences[4] = squint * (1 - close)
    eye.morphTargetInfluences[5] = clamp(startle * 0.78 + arch * 0.33) * (1 - close)
    eye.morphTargetInfluences[6] = vertical * (1 - close)
    irisMap.userData.convergence.value = 0.087 * clamp(glanceDown)
  }
}
