import { MathUtils, Vector3 } from 'three'

const { sin, cos, abs, exp, max } = Math
const ease = (a, b, x) => MathUtils.smoothstep(x, a, b)
const cap = (x, n = 1) => MathUtils.clamp(x, -n, n)
const jackets = [0xb91f38, 0x068686, 0xffecce, 0xf08e14]
const spare = new Vector3()
const mixGrip = (x, target, dt) => x + (target - x) * (1 - exp(-25 * dt))
const blink = (t) => 1 - ease(0.012, 0.086, abs((t % 3.81) - 2.6))
const impactDelay = { bonk: 0.315, burn: 0.246, slip: 0.326, spill: 0.18, flinch: 0.165, dodge: 0.19, trip: 0.36 }

// A loose chain of angular springs. Impacts propagate down the torso and
// into the arms. The IK layer takes over again as the performer recovers.
class Hinge {
  angle = 0
  velocity = 0
  step(dt, k, drag, target = 0) {
    this.velocity += dt * ((target - this.angle) * k - this.velocity * drag)
    this.angle += dt * this.velocity
    return this.angle
  }
  reset() {
    this.angle = this.velocity = 0
  }
}

export function performer(actor) {
  const { root, pose: p, expression, reaction, grip, coat, shadow } = actor
  const scale = root.scale.x
  const shoulder = new Hinge(),
    neck = new Hinge(),
    torso = new Hinge(),
    arm = new Hinge()
  const hinges = [shoulder, neck, torso, arm]
  let clock = 0,
    crash = null,
    stumble = 0,
    impact = false,
    lookX = 0,
    lookY = 0
  let contact = 0,
    press = 0,
    smile = 0,
    twist = 0,
    relish = 0,
    side = 1,
    catchSide = 1,
    speed = 1
  const hands = [new Vector3(), new Vector3()]
  const hip = new Vector3()
  function react(e) {
    if (e.type === 'reset') {
      for (const hinge of hinges) hinge.reset()
      crash = null
      contact = press = twist = smile = relish = stumble = lookX = lookY = 0
      grip.set(0, 0)
    } else if (e.type === 'miss') {
      crash = e.gag || 'flinch'
      side = crash === 'trip' ? 1 : e.side || 1
      clock = -impactDelay[crash]
      speed = 0.96 + Math.random() * 0.08
      impact = false
    } else if (e.type === 'hit' || e.type === 'rescue') {
      contact = e.type === 'rescue' ? 1.65 : 1
      catchSide = e.side || 1
      relish = e.grade === 'Perfect' ? 1 : 0.2
      if (clock > 0.1 && crash) clock = max(clock, 0.64)
    }
  }
  function update(dt, t, s) {
    const n = Math.max(1, Math.ceil(dt * 90))
    for (let i = 0; i < n; i++) {
      const step = dt / n
      if (crash) {
        clock += step * (impact ? speed : 1)
        if (!impact && clock >= 0) {
          impact = true
          const strength = crash === 'flinch' ? 0.38 : 1
          const forward = crash === 'trip' || crash === 'spill' ? 1 : -1
          neck.velocity += forward * strength * 10.6
          shoulder.velocity += side * strength * 3.7
          arm.velocity += strength * 10
          torso.velocity += forward * strength * 4.8
        }
        if (clock > 1.28) crash = null
      }
      torso.step(step, 97, 9)
      shoulder.step(step, 81, 8)
      neck.step(step, 162, 11, torso.angle * 0.68)
      arm.step(step, 95, 6, -0.39 * torso.angle)
    }
    const q = crash ? clock : -1
    // Three beats of acting. Anticipate the accident, react to contact,
    // then play to the audience for a moment before collecting the props.
    const pulse = ease(-0.042, 0.18, q) * (1 - ease(0.48, 0.94, q))
    const startle = ease(-0.17, -0.03, q) * (1 - ease(0.04, 0.17, q))
    const hold = ease(0.49, 0.79, q) * (1 - ease(0.99, 1.245, q))
    const inspect = crash === 'burn' || crash === 'spill'
    const checkGlove = inspect ? hold : 0
    const steady = crash === 'slip' || crash === 'trip'
    const wave = steady ? hold : 0
    const acting = ease(-0.18, 0.035, q) * (1 - ease(1, 1.25, q))
    const glance = ease(0.15, 0.32, q) - 2 * ease(0.4, 0.57, q) + ease(0.63, 0.78, q)
    const squeeze = ease(-0.028, 0.042, q) * (1 - ease(0.119, 0.191, q))
    const wince = 1 - ease(0.01, 0.071, abs(q - 0.53)) + (1 - ease(0.01, 0.065, abs(q - 0.69)))
    const bonk = crash === 'bonk' ? pulse : 0
    const trip = crash === 'trip' ? pulse : 0
    const burn = crash === 'burn' ? pulse : 0
    const slip = crash === 'slip' ? pulse : 0
    const spill = crash === 'spill' ? pulse : 0
    const dodge = crash === 'dodge' ? pulse : 0
    const flinch = crash === 'flinch' ? pulse : 0
    const panic = slip + burn + trip + spill
    const rhythm = ((s.time - s.epoch) * Math.PI) / s.beat
    const beat = sin(rhythm + 1)
    const flail = sin(q * 19)
    const weight = 0.5 + 0.5 * cos(2 * rhythm - 1.11)
    const { low = 0, lean = 0, bow = 0, lift = 0, spin = 0 } = s
    const liftMix = ease(0, 0.27, lift)
    const duck = low * (1 - liftMix * 0.82)
    coat.setHex(jackets[s.outfit] || jackets[0])
    contact *= exp(-dt * 8)
    relish *= exp(-dt * 1.64)
    // Ease into a catch impulse over several frames. Applying the impulse
    // directly to the shoulder or pelvis creates a one-frame body snap.
    press += (contact - press) * (1 - exp(-dt * 18))
    twist += (catchSide * contact - twist) * (1 - exp(-dt * 13))
    smile += (relish - smile) * (1 - exp(-dt * 12))
    stumble += (-beat * 0.042 + lean * 0.103 + twist * 0.041 - stumble) * (1 - exp(-dt * 9))
    const aim = s.look || { x: 0, y: 1.5, z: 2 }
    const gaze = Math.atan2(aim.x, Math.max(0.41, aim.z))
    const pitch = Math.atan2(1.61 + lift - 0.31 * duck - aim.y, Math.hypot(aim.x, Math.max(0.34, aim.z)))
    lookX += (cap(gaze * 0.49, 0.43) - lookX) * (1 - exp(-dt * 10))
    lookY += (cap(pitch * 0.33, 0.39) - lookY) * (1 - exp(-dt * 10))
    const turnTime = s.time - s.turnAt
    const arc = s.turnPhase
    const turn = ease(0, 0.32, arc) * (1 - ease(0.62, 1, arc))
    const jump = 4 * arc * (1 - arc)
    const load = ease(-0.16, -0.052, turnTime) * (1 - ease(-0.052, 0.03, turnTime))
    const land = ease(-0.016, 0.064, turnTime - s.turnLength) * (1 - ease(0.064, 0.24, turnTime - s.turnLength))
    const pad = pulse * (1 - ease(0.1, 1.5, press))
    const hop = 0.1 * burn * sin(q * 10) ** 2 + jump * 1.226 * s.turnLength ** 2
    root.position.x = -0.683 * trip
    root.position.y = lift * (1 - trip) + hop
    root.position.z = s.wheelZ * (1 - trip)
    root.rotation.y = spin
    p.pedals = liftMix > 0.5 && trip < 0.06
    p.breath = sin(t * 2.4)
    p.hip = 0.072 * beat + 0.2 * lean - side * (0.23 * trip - 0.47 * burn) - 0.18 * load
    p.tilt = shoulder.angle * 0.37 + side * 0.27 * slip
    p.stance = 0.179 - 0.034 * liftMix + 0.025 * trip - 0.079 * jump
    p.x = stumble * (1 - liftMix * 0.6) - side * (0.133 * dodge + 0.093 * trip + 0.105 * slip)
    p.y =
      -0.29 * duck -
      0.049 * s.weight -
      0.129 * s.recover -
      0.021 * weight -
      0.031 * press -
      0.074 * (load + land) -
      0.33 * slip -
      0.397 * trip -
      0.294 * dodge -
      0.069 * flinch -
      0.066 * spill -
      0.043 * bow +
      0.032 * liftMix
    p.z = -0.103 * duck - 0.044 * bow - 0.137 * slip + 0.06 * trip
    p.yaw =
      -0.093 * beat + 0.12 * lookX + 0.16 * twist - 0.27 * load + 0.12 * land + side * (0.63 * burn - 0.186 * trip)
    p.lean =
      shoulder.angle -
      0.32 * lean -
      0.045 * beat +
      side * (1.334 * trip + 0.26 * dodge + 0.18 * burn * flail + 0.096 * hold)
    p.bend =
      0.114 +
      0.09 * s.weight +
      0.32 * s.recover +
      0.22 * duck +
      torso.angle +
      0.988 * bow +
      0.748 * trip -
      0.494 * slip +
      0.36 * burn +
      0.39 * dodge +
      0.29 * spill +
      0.22 * flinch -
      0.085 * hold
    p.turn =
      lookX * (1 - turn) * (1 - acting) +
      p.yaw * 0.26 -
      0.41 * sin(arc * Math.PI * 2) +
      side *
        (0.22 * startle -
          0.18 * bonk +
          0.81 * burn +
          0.33 * spill * flail +
          0.38 * dodge +
          (0.43 * flinch + 0.16 * pulse) * glance +
          0.41 * checkGlove -
          0.24 * wave)
    p.roll =
      shoulder.angle * 1.6 +
      1.33 * trip +
      side * (0.28 * slip - 0.28 * bonk + 0.18 * hold + 0.16 * spill * flail - 0.22 * dodge) +
      sin(t * 2.31) * 0.026
    p.pitch =
      lookY * (1 - turn) * (1 - acting) +
      0.65 * s.recover * (1 - acting) +
      neck.angle +
      1.064 * bow +
      0.79 * trip +
      0.19 * spill +
      0.23 * checkGlove +
      0.45 * flinch +
      0.14 * dodge +
      0.1 * burn -
      0.18 * slip -
      0.13 * bonk -
      0.063 * hold -
      0.064 * smile
    // Blink on impact, shake off the dizziness, then force a grin while
    // one eyebrow stays raised. All channels fade into the normal gaze.
    const surprise = cap(startle + pulse * (1 - squeeze) + 0.54 * checkGlove)
    reaction.set(surprise, side * hold, bonk * (1 - squeeze), cap(0.61 * panic + 0.9 * hold + 0.55 * bonk))
    expression.set(
      max(blink(t) * (1 - acting), squeeze, wince * 0.93),
      cap(lookX * 2.5 * (1 - acting) + side * (glance * 0.98 + checkGlove * 0.78)),
      cap(
        0.27 * smile + 0.61 * bow - 0.76 * panic - 0.54 * (flinch + dodge) - 0.31 * bonk + hold - checkGlove * 1.33,
      ),
      cap(0.59 * startle + 0.92 * pulse + 0.2 * panic + 0.5 * hold),
    )
    for (let i = 0; i < 2; i++) {
      const sign = 1 - 2 * i
      const f = p.feet[i],
        h = p.hands[i],
        d = p.directions[i]
      const near = side === sign
      const x = near ? 1 : 0
      f.set(
        sign * slip * 0.141,
        (0.17 * trip * x + 0.19 * burn * max(0, flail * sign) + 0.187 * slip * x) * (1 - liftMix) +
          jump * (i ? 0.106 : 0.024),
        slip * (near ? 0.32 : -0.072) +
          0.09 * burn * sign * flail +
          trip * (near ? -0.27 : 0.19) -
          (i ? jump * 0.143 : 0),
      )
      if (p.pedals) {
        f.z = (sign * 0.116 * cos(s.pedal)) / scale
        f.y = (-sign * (0.116 * sin(s.pedal) + 0.0156 * lean)) / scale
      }
      const target = s.hands[1 - i]
      h.set(target.x, target.y - lift - hop, target.z - root.position.z).divideScalar(scale)
      h.lerp(spare.set(sign * 0.152, 1.146, 0.212), turn)
      h.lerp(spare.set(sign * 0.28, 0.824, 0.239), bow)
      h.lerp(spare.set(sign * 0.24, 0.67, 0.3), s.recover)
      if (pad > 0) {
        if (bonk && near) {
          // Follow the temple through the recoil and rub the sore spot.
          spare.set(
            p.x - 0.53 * sin(p.lean) + sign * (0.135 + 0.019 * flail),
            1.535 + p.y + 0.033 * flail,
            0.108 + p.z + 0.49 * sin(p.bend),
          )
        } else if (trip) spare.set(sign * 0.276 - 0.392, 0.189 + 0.047 * flail, 0.524)
        else if (burn && near)
          spare.set(sign * (0.235 + 0.082 * flail), 0.89 + 0.111 * flail, 0.044 - 0.075 * flail)
        else if (burn) spare.set(sign * 0.34, 1.47 + 0.14 * flail, 0.49)
        else if (slip)
          spare.set(
            sign * (0.48 + 0.124 * cos(q * 15)),
            1.134 + sign * 0.38 * sin(q * 15),
            0.102 + sign * 0.211 * cos(q * 15),
          )
        else if (spill) spare.set(sign * (0.21 - 0.078 * flail), 1.17 + sign * 0.221 * flail, 0.418)
        else if (dodge) spare.set(sign * 0.181 - side * 0.247, 1.319 + sign * 0.025 * flail, 0.425)
        else if (flinch) spare.set(sign * 0.275, 1.255 + sign * side * 0.114 * glance, 0.477)
        else spare.set(sign * 0.497, 1.081, 0.254)
        h.lerp(spare, pad)
      }
      h.y += arm.angle * (near ? 0.39 : 0.22) * (1 - press * 0.38)
      if (hold) {
        if (inspect && near) spare.set(sign * 0.266, 1.481 + 0.042 * flail, 0.491)
        else if (inspect) spare.set(sign * 0.32, 0.926, 0.245)
        else if (steady && near) spare.set(sign * 0.16, 1.283, 0.263)
        else if (steady) spare.set(sign * (0.495 + 0.07 * flail), 1.51, 0.399)
        else spare.set(sign * 0.479, 1.332 + sign * side * 0.105, 0.338)
        h.lerp(spare, hold)
      }
      d.set(-sign * 0.37, 0.046 + 0.052 * beat + 0.14 * press + 0.155 * s.wrists[1 - i], 0.94)
      p.normals[i].set(-sign * 0.1, 1, -0.07)
      const curl = mixGrip(grip.getComponent(1 - i), s.handles[1 - i] * (1 - pad), dt)
      grip.setComponent(1 - i, curl)
      p.arms[i].nominal.x = sign * (0.032 - 0.026 * curl)
      p.normals[i].lerp(spare.set(-sign, 0.08, -0.24), curl)
      d.lerp(spare.set(-sign * 0.18, 0.053, 0.984), curl)
      if (pad > 0) {
        if (trip || spill || (burn && near)) {
          d.lerp(spare.set(-sign * 0.27, -0.846, trip ? 0.26 : -0.34), pad)
          p.normals[i].lerp(spare.set(-sign * 0.72, 0, 0.38), pad)
        } else if (!flinch && !(bonk && !near)) {
          d.lerp(spare.set(sign * 0.068, 0.983, 0.228), pad * 0.82)
          p.normals[i].lerp(spare.set(-sign * 0.6, 0.167, -0.72), pad)
        }
      }
      if (hold) {
        if (inspect && near) {
          d.lerp(spare.set(sign * 0.23, 0.93, 0.12), hold)
          p.normals[i].lerp(spare.set(-sign * 0.42, 0.21, -0.87), hold)
        } else if (steady) {
          d.lerp(near ? spare.set(-sign, 0.21, 0) : spare.set(0.24 * flail, 0.97, 0.19), hold)
          p.normals[i].lerp(spare.set(0, 0.08, near ? -1 : 1), hold)
        } else {
          d.lerp(spare.set(sign * 0.79, 0.35, 0.49), hold)
          p.normals[i].lerp(spare.set(-sign * 0.34, 0.86, 0.2), hold)
        }
      }
    }
    p.commit()
    hip
      .set(p.x, p.y + 0.835, p.z)
      .multiplyScalar(scale)
      .add(root.position)
    for (let i = 0; i < 2; i++)
      hands[1 - i].copy(p.arms[i].contact).multiplyScalar(scale).applyQuaternion(root.quaternion).add(root.position)
    shadow.position.set(p.x, 0.009 - root.position.y / scale, p.z)
  }
  return { react, update, hands, hip }
}
