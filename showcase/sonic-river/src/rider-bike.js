import { assembly, mix, tau, vec } from './rider-forms.js'

const carbon = 0x101620, rubber = 0x101012, graphite = 0x283347
const titanium = 0x93a1b2, silver = 0xd1d7e1, blue = 0x1249e8
const cyan = 0x07d7ff, white = 0xf2f3ff
const sides = [-1, 1]
const crank = vec(0, .28, .09)
export const pedalLength = .17
const hub = (side) => vec(0, .342, side * .505)

function wheel(parent, { metal, trim }, side) {
  const { rod, ring, cable, finish } = assembly(parent)
  const polar = (x, r, theta) => vec(x, Math.cos(theta) * r, Math.sin(theta) * r)
  const origin = vec()
  ring(trim, rubber, origin, .327, .015, 80, undefined, 12)
  ring(trim, 0x463f38, origin, .324, .01535, 72)
  ring(trim, rubber, origin, .331, .011, 80)
  // Bladed deep-section carbon hoops with reflective sponsor stripes.
  for (const s of sides) {
    const outer = .315, inner = .269
    const points = [
      [s * .014, outer], [s * .013, .298], [s * .007, inner]
    ]
    for (let j = 1; j < points.length; ++j) {
      const [a, r] = points[j - 1], [b, r2] = points[j]
      rod(metal, carbon, vec(b, 0, 0), vec(a, 0, 0), r2, r, 80, true)
    }
    ring(metal, graphite, vec(s * .0115, 0, 0), .299, .002, 72)
    ring(metal, silver, vec(s * .014, 0, 0), .311, .00065, 72, undefined, 4)
    for (let k = 0; k < 3; ++k) {
      const angle = k * tau / 3
      for (const [a, b, col] of [[0, .34, white], [.37, .45, cyan], [.48, .56, blue]]) {
        cable(trim, col, [a, (a + b) / 2, b].map(t => polar(.011 * s, .293, angle + t)), .005, 8, 5)
      }
    }
  }
  rod(metal, graphite, vec(-.007, 0, 0), vec(.007, 0, 0), .269, .269, 80, true)
  for (let k = 0; k < 20; ++k) {
    const a = k * tau / 20
    rod(metal, k % 2 ? graphite : titanium,
      polar(k % 2 ? .031 : -.031, .019, a + (k % 4 < 2 ? .34 : -.34)),
      polar(0, .271, a), .00145, .001, 5)
  }
  rod(metal, graphite, vec(-.043, 0, 0), vec(.043, 0, 0), .018, .018, 16)
  ring(metal, silver, vec(-.04, 0, 0), .075, .004, 42)
  ring(metal, titanium, vec(-.04, 0, 0), .065, .005, 42)
  for (let j = 0; j < 6; ++j) {
    const a = j * tau / 6
    rod(metal, titanium, polar(-.04, .015, a), polar(-.04, .066, a + .44), .0048, .004, 5)
  }
  if (side === 1) {
    for (let i = 0; i < 7; ++i) {
      const p = vec(.046 + i * .003, 0, 0)
      const r = .062 - i * .0057
      rod(metal, i % 2 ? titanium : graphite, p, p.clone().add(vec(.002, 0, 0)), r, r, 24)
    }
  }
  const node = finish()
  node.position.copy(hub(side))
  return node
}

function transmission(parent, { metal }) {
  const { ring, rod, finish } = assembly(parent)
  const center = vec(.056, 0, 0)
  ring(metal, silver, center, .103, .005)
  ring(metal, carbon, center, .092, .01)
  ring(metal, graphite, center, .078, .006)
  rod(metal, carbon, vec(-.068, 0, 0), vec(.068, 0, 0), .025)
  for (let i = 0; i < 5; ++i) {
    const a = tau * i / 5
    const end = vec(.056, .086 * Math.sin(a), .086 * Math.cos(a))
    rod(metal, graphite, center, end, .02, .008, 8)
    rod(metal, silver, end, end.clone().add(vec(.008, 0, 0)), .004)
  }
  for (const s of sides) {
    const joint = vec(s * .091, s * pedalLength, 0)
    rod(metal, graphite, vec(s * .064, 0, 0), joint, .0185, .012)
    rod(metal, titanium, joint, vec(.116 * s, s * pedalLength, 0), .008)
  }
  const obj = finish()
  obj.position.copy(crank)
  return obj
}

export function createBike(parent, mats) {
  const { trim, metal, led } = mats
  const frame = assembly(parent)
  const { rod, oval, cable, ring, loft } = frame
  const steer = vec(0, .812, -.375)
  const lower = vec(0, .649, -.423)
  const seat = vec(0, .771, .215)
  const post = vec(0, .962, .262)
  const tube = (start, end, sections) => loft(metal,
    sections.map(([t, a, b, c]) => [mix(start, end, t), a, b, c]), 12)
  tube(seat, steer, [
    [0, .024, .028, carbon], [.26, .021, .013, graphite],
    [.75, .023, .018, carbon], [.85, .024, .02, blue], [1, .032, .037, blue]
  ])
  tube(crank, lower, [
    [0, .044, .051, carbon], [.16, .033, .046, blue],
    [.22, .03, .045, blue], [.222, .03, .045, cyan], [.24, .03, .045, cyan],
    [.242, .03, .045, carbon], [.69, .026, .042, graphite],
    [.692, .026, .042, white], [.77, .026, .042, white], [.773, .026, .042, blue],
    [.95, .029, .042, blue], [1.03, .029, .04, blue]
  ])
  tube(crank, post, [[0, .043, .039, carbon], [.23, .024, .036, graphite],
    [.74, .022, .038, carbon], [.76, .016, .029, silver], [1, .014, .025, carbon]])
  tube(lower, steer, [[-.04, .028, .04, carbon], [.3, .031, .042, blue],
    [1, .029, .043, blue], [1.06, .026, .026, graphite]])
  oval(trim, rubber, vec(0, .976, .249), [.078, .023, .086], [-.13, 0, 0])
  oval(trim, rubber, vec(0, .976, .153), [.032, .018, .098], [-.03, 0, 0])
  rod(metal, carbon, steer, vec(0, .878, -.36), .021)
  rod(metal, graphite, vec(0, .872, -.36), vec(0, .89, -.468), .02, .016)
  // Carbon fork, dropped stays, hydraulic calipers and quick releases.
  for (const s of sides) {
    const front = vec(s * .056, .342, -.505)
    const rear = vec(s * .074, .342, .505)
    loft(metal, [[front, .009, .015, carbon], [vec(s * .052, .438, -.482), .009, .019, graphite],
      [vec(s * .046, .599, -.436), .017, .032, blue], [lower, .028, .038, blue]], 12)
    loft(metal, [[rear, .009, .019, carbon], [vec(s * .068, .422, .44), .01, .017, cyan],
      [vec(s * .055, .601, .271), .009, .014, graphite], [mix(crank, seat, .735), .017, .02, carbon]], 10)
    loft(metal, [[rear, .01, .011, graphite], [vec(s * .056, .295, .254), .011, .015, carbon],
      [vec(s * .027, .28, .09), .016, .024, blue]], 10)
    for (const p of [front, rear]) {
      rod(metal, titanium, p, p.clone().add(vec(.008 * s, 0, 0)), .012, .01)
      if (s === -1) oval(metal, graphite, p.clone().add(vec(.013, .062, .028)), [.012, .018, .04])
    }
    const at = (x, y, z) => vec(x * s, y, z)
    cable(trim, rubber, [at(0, .89, -.468), at(.15, .887, -.459), at(.205, .895, -.486),
      at(.205, .886, -.567), at(.21, .818, -.576), at(.214, .761, -.529),
      at(.216, .76, -.428)], .0145, 24, 10)
    oval(trim, carbon, at(.205, .911, -.585), [.02, .027, .058], [.56, 0, 0])
    cable(metal, carbon, [at(.205, .917, -.61), at(.207, .876, -.625), at(.213, .799, -.59)], .007)
    cable(trim, rubber, [at(.2, .891, -.536), at(.095, .884, -.556), at(.041, .745, -.481),
      at(.03, .688, -.43)], .0025)
    // Half-finger gloves folded around the brake hoods.
    oval(trim, carbon, at(.205, .93, -.548), [.041, .037, .064], [.04, 0, s * .18])
    for (let j = 0; j < 4; ++j) {
      oval(trim, 0xb06b44, at(.229 - .003 * j, .896, -.583 + .017 * j),
        [.013, .024, .011], [.12, 0, -.31 * s], 10)
    }
    if (!led) continue
    // Finned hub drive with dual ceramic exhaust collars.
    loft(metal, [
      [at(.064, .45, .35), .004, .008, carbon], [at(.064, .45, .406), .029, .033, blue],
      [at(.064, .45, .48), .026, .031, graphite], [at(.064, .45, .532), .022, .024, carbon],
      [at(.064, .45, .57), .028, .029, titanium], [at(.064, .45, .583), .028, .028, carbon]
    ], 16)
    for (const z of [.46, .479, .498, .517, .536, .578]) {
      ring(metal, z === .578 ? white : titanium, at(.064, .45, z), .026, .002, 18, [0, 0, 0], 5)
    }
    oval(led, cyan, at(.064, .45, .584), [.023, .023, .009])
    ring(led, cyan, at(.064, .45, .557), .027, .003, 24, [0, 0, 0])
    cable(led, cyan, [at(.067, .457, .404), at(.057, .564, .308), at(.021, .625, .221)], .0025)
  }
  // Return run and derailleur jockey wheels.
  const p = vec(.061, .343, .506), q = vec(.061, .191, .541)
  rod(metal, carbon, p, q, .023, .009)
  ring(metal, silver, q, .022, .004, 18)
  const link = (a, b) => {
    rod(metal, titanium, a, b, .004, .004, 5)
    const count = a.distanceTo(b) / .013
    for (let i = 0; i < count; ++i) {
      rod(metal, graphite, mix(a, b, i / count), mix(a, b, (i + .49) / count), .0048, .0048, 4)
    }
  }
  link(vec(.056, .383, .09), vec(.06, .39, .506))
  link(vec(.056, .177, .09), vec(.06, .169, .541))
  link(q, vec(.06, .344, .55))
  const chassis = frame.finish()
  const wheels = sides.map(side => wheel(chassis, mats, side))
  const pedals = transmission(chassis, mats)
  let angle = 0
  const update = (dt, speed, cycle) => {
    // Limit temporal aliasing of the spoke pattern at high road speed.
    angle = (angle + dt * 30 * Math.tanh(speed / 10.26)) % tau
    for (const w of wheels) w.rotation.x = -angle
    pedals.rotation.x = -cycle
  }
  return { update, crank }
}
