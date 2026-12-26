import * as T from 'three'
import { frame } from './course.js'
import { cyclistGroups, shoulder } from './traffic.js'
import { contactShadow } from './fx.js'
import { createRider, createShoe, limb } from './rider.js'
import { assembly, tau, vec } from './rider-forms.js'

const skin = 0xce8258, tan = 0xa3563b, hair = 0x211c21
const navy = 0x162439, denim = 0x324663, white = 0xfff9ee, coral = 0xff4b28
const sides = [-1, 1]
const outfits = {
  backpacker: { shirt: coral, pants: denim, hair, height: 1, width: 1 },
  runner: { shirt: 0x28f2ce, pants: 0x192038, hair: 0x381e18, height: .93, width: .87 },
  hiker: { shirt: 0xffbb25, pants: 0x535b3e, hair: 0x88817a, height: .97, width: 1.1 },
  commuter: { shirt: 0x9771ea, pants: 0x2c3857, hair: 0x231821, height: .9, width: .94 }
}
const shorts = [
  [-.18, .025, .028, navy], [-.08, .085, .103, denim], [.15, .091, .105, denim],
  [.48, .084, .097, navy], [.64, .084, .091, denim], [.68, .082, .09, navy],
  [.69, .061, .069, tan], [.86, .049, .054, skin], [1, .047, .053, skin],
  [1.12, .045, .048, tan], [1.35, .051, .055, skin], [1.55, .039, .043, skin],
  [1.79, .028, .031, skin], [1.8, .031, .034, white], [2.04, .032, .032, white]
]
const sleeve = [
  [-.17, .026, .024, coral], [-.07, .072, .077, coral], [.25, .071, .077, coral],
  [.53, .064, .067, coral], [.56, .064, .067, white], [.61, .062, .064, coral],
  [.62, .046, .048, tan], [.81, .042, .042, skin], [1, .035, .037, tan],
  [1.24, .041, .043, skin], [1.64, .028, .029, skin], [1.96, .022, .024, skin],
  [2.11, .027, .036, skin], [2.28, .023, .03, tan], [2.34, .006, .01, skin]
]

function bodySections(loft, mat) {
  return rings => loft(mat, rings.map(([y, w, d, z, tint]) => [vec(0, y, z), w, d, tint]),
    20, null, vec(0, 1, 0))
}

function createWalkerTorso(parent, mat, style) {
  const { loft, oval, cable, finish } = assembly(parent)
  const { shirt, pants } = outfits[style]
  const shape = bodySections(loft, mat)
  shape([
    [-.055, .12, .091, .02, navy], [-.014, .173, .133, .01, navy],
    [.01, .179, .132, 0, pants], [.057, .18, .131, 0, shirt],
    [.11, .155, .121, .01, shirt], [.14, .163, .123, .01, shirt],
    [.22, .146, .117, .01, shirt], [.37, .175, .125, 0, shirt],
    [.48, .211, .112, 0, shirt], [.52, .206, .102, .004, shirt],
    [.56, .139, .085, .01, shirt], [.585, .095, .076, 0, white],
    [.593, .068, .062, 0, white], [.662, .064, .062, -.012, tan]
  ])
  if (style === 'backpacker') {
    shape([
      [.087, .084, .032, .148, navy], [.135, .152, .083, .158, navy],
      [.26, .155, .099, .165, denim], [.398, .139, .084, .167, denim],
      [.506, .121, .061, .139, navy], [.54, .078, .035, .117, navy]
    ])
    for (const side of sides) {
      const at = (x, y, z) => vec(x * side, y, z)
      cable(mat, navy, [at(.12, .39, .17), at(.121, .563, .056), at(.126, .545, -.063),
        at(.118, .43, -.105), at(.144, .286, -.066), at(.158, .18, .06), at(.11, .16, .183)], .022)
      cable(mat, white, [at(.12, .478, -.098), at(.119, .435, -.126), at(.123, .387, -.118)], .006)
    }
  } else if (style === 'runner') {
    // High-visibility piping and a zipped running belt.
    shape([[.065, .176, .135, 0, navy], [.103, .167, .131, .004, navy],
      [.106, .167, .131, .004, white], [.112, .166, .13, .004, white]])
    oval(mat, navy, vec(0, .085, .134), [.105, .045, .032])
    cable(mat, white, [vec(-.145, .49, .088), vec(0, .42, .128), vec(.145, .49, .088)], .007)
  } else if (style === 'hiker') {
    cable(mat, navy, [vec(0, .02, -.134), vec(0, .21, -.111), vec(0, .42, -.127),
      vec(0, .578, -.083)], .006)
    for (const side of sides) {
      const pocket = (y, width, tint) => [vec(side * .083, y, -.104), width, .024, tint]
      loft(mat, [pocket(.111, .038, 0xa96a20), pocket(.12, .062, 0xe69c20),
        pocket(.215, .062, 0xe69c20), pocket(.218, .064, 0x886838),
        pocket(.223, .065, 0xffdb79), pocket(.248, .062, 0xffca52)], 16)
      oval(mat, navy, vec(side * .083, .23, -.128), [.006, .006, .004])
      cable(mat, white, [vec(0, .58, .088), vec(side * .109, .577, 0),
        vec(side * .086, .504, -.109), vec(side * .075, .344, -.134)], .031)
    }
  } else if (style === 'commuter') {
    // A canvas sling sits on the lower back, clear of both swinging arms.
    cable(mat, 0x59352d, [vec(.105, .167, .122), vec(0, .322, .138),
      vec(-.138, .527, .083), vec(-.132, .548, -.069), vec(.017, .292, -.117),
      vec(.154, .152, -.043), vec(.145, .15, .092)], .021)
    oval(mat, 0xdfae70, vec(.054, .155, .14), [.153, .104, .056], [0, .23, .19])
    oval(mat, 0xfbe0b3, vec(.06, .185, .163), [.151, .064, .046], [0, .23, .19])
    oval(mat, 0x59352d, vec(.07, .14, .206), [.014, .015, .008])
  }
  return finish()
}

function createWalkerHead(parent, mat, style) {
  const { hair } = outfits[style]
  const { loft, oval, cable, finish } = assembly(parent)
  const shape = bodySections(loft, mat)
  shape([
    [.613, .032, .043, -.047, skin], [.638, .054, .074, -.035, skin],
    [.69, .076, .09, -.025, skin], [.752, .079, .098, -.021, skin],
    [.813, .074, .086, -.014, hair], [.841, .042, .064, -.01, hair]
  ])
  oval(mat, hair, vec(0, .737, .034), [.082, .099, .064])
  oval(mat, skin, vec(0, .69, -.116), [.014, .023, .016])
  oval(mat, tan, vec(0, .66, -.109), [.019, .003, .005])
  if (style === 'backpacker') {
    // Canvas sun cap, stitched brim and wraparound glasses.
    oval(mat, white, vec(0, .793, -.018), [.097, .078, .115])
    oval(mat, navy, vec(0, .764, -.132), [.095, .009, .088], [-.13, 0, 0])
    oval(mat, white, vec(0, .767, -.131), [.096, .009, .088], [-.13, 0, 0])
    oval(mat, navy, vec(0, .872, -.008), [.011, .005, .011])
  } else if (style === 'runner') {
    oval(mat, hair, vec(0, .779, -.012), [.092, .086, .109])
    oval(mat, white, vec(0, .76, -.018), [.096, .024, .112])
    oval(mat, coral, vec(0, .812, .09), [.039, .034, .029])
    loft(mat, [[vec(0, .809, .091), .024, .018, hair], [vec(0, .836, .14), .041, .033, hair],
      [vec(0, .782, .194), .049, .046, hair], [vec(0, .664, .215), .036, .028, hair],
      [vec(0, .615, .241), .017, .009, hair]], 16)
  } else if (style === 'hiker') {
    shape([[.731, .175, .192, -.01, 0x94815b], [.741, .176, .19, -.01, 0xdbc28b],
      [.774, .105, .121, -.01, 0xf1e3b5], [.798, .106, .12, -.01, 0x5e5539],
      [.827, .097, .104, -.01, 0xdbc28b], [.854, .078, .094, -.01, 0xe8d399],
      [.857, .002, .002, -.01, 0xe8d399]])
    cable(mat, 0x473322, [vec(-.1, .757, 0), vec(-.08, .624, -.04),
      vec(0, .58, -.101), vec(.08, .624, -.04), vec(.1, .757, 0)], .004)
  } else {
    oval(mat, hair, vec(0, .762, .008), [.102, .104, .128])
    for (const side of sides) {
      oval(mat, hair, vec(.077 * side, .712, .021), [.033, .119, .085], [.17, 0, .06 * side])
      oval(mat, hair, vec(.034 * side, .792, -.087), [.056, .044, .042], [0, 0, -.32 * side])
    }
  }
  for (const side of sides) {
    const at = (x, y, z) => vec(x * side, y, z)
    oval(mat, skin, at(.075, .701, -.001), [.013, .027, .017])
    if (style === 'backpacker' || style === 'runner') {
      oval(mat, navy, at(.037, .721, -.107), [.049, .027, .017], [0, -.43 * side, 0])
      cable(mat, navy, [at(.07, .723, -.087), at(.083, .732, -.045), at(.081, .727, .013)], .005)
    } else {
      oval(mat, hair, at(.034, .719, -.108), [.009, .005, .005])
      oval(mat, hair, at(.036, .735, -.105), [.019, .004, .006], [0, -.32 * side, 0])
    }
  }
  const head = finish()
  // Rotate about the neck rather than the base of the shirt.
  for (const mesh of head.children) mesh.geometry.translate(0, -.64, 0)
  head.position.y = .64
  return head
}

const smooth = T.MathUtils.smoothstep
const { sin, cos } = Math

// The shoe mesh faces -Z. During stance roll about the heel, then the
// forefoot. During swing bring the foot forward one full stride, easing
// into the next stationary contact rather than stamping straight down.
function placeFoot(shoe, phase, stride, weight, side) {
  const swing = smooth(phase, .59, 1)
  const heel = .24 * (1 - smooth(phase, 0, .105) + smooth(phase, .83, 1))
  const toe = .93 * smooth(phase, .345, .655) * (1 - smooth(phase, .655, .88))
  const pitch = (heel - toe) * weight
  const c = cos(pitch), s = sin(pitch)
  const pivot = pitch > 0 ? .152 : -.09
  // Lowest points along the curved outsole of createShoe, after rotation.
  const floor = Math.max(-.09 * s - .016 * c, -.067 * s - .007 * c,
    -.023 * s - .005 * c, .08 * s - .008 * c, .152 * s - .017 * c)
  const clearance = .054 * sin(Math.PI * swing) * weight
  const z = (phase - .2 - swing) * stride * weight
  shoe.rotation.x = pitch
  shoe.position.set(side * (.092 - weight * .032),
    .004 + floor + clearance,
    z - .118 + pivot * (1 - c) - (pitch > 0 ? .017 : .016) * s)
}

function trousers(style) {
  if (style === 'backpacker') return shorts
  const { pants, shirt } = outfits[style]
  const loose = style !== 'runner'
  return shorts.map(([t, w, d, colour]) => {
    if (t >= 1.8) return [t, w, d, colour]
    const extra = loose && t > .68 ? .021 : 0
    return [t, w + extra, d + extra, t === 1.79 && !loose ? shirt : pants]
  })
}

export function createWalker(style = 'backpacker') {
  const root = new T.Group()
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .77 })
  const { shirt, width, height: stature } = outfits[style]
  // Preserve the longitudinal scale so the planted foot stays in place.
  root.scale.set(width, stature, 1)
  const torso = createWalkerTorso(root, mat, style)
  const head = createWalkerHead(torso, mat, style)
  const legs = trousers(style)
  const arms = sleeve.map(([t, w, d, colour]) => {
    if (style === 'hiker' && t < 1.96) return [t, w + .007, d + .007, 0xc0d7e2]
    return [t, w, d, colour === coral ? shirt : colour]
  })
  const limbs = sides.map(side => ({
    side, hip: vec(), ankle: vec(), shoe: createShoe(root, { trim: mat, metal: mat }),
    leg: limb(root, mat, legs, side, .456, .448, true),
    arm: limb(root, mat, arms, side, .312, .287)
  }))
  for (const { shoe, side } of limbs) shoe.name = side < 0 ? 'left-shoe' : 'right-shoe'
  const shoulderPoint = vec(), wrist = vec()
  function update(dt, a) {
    const direction = -Math.sign(a.lane)
    const distance = (a.x - a.lane) * direction
    // Faster walkers take slightly longer steps as well as more of them.
    const stride = 1.48 + .39 * (Math.abs(a.vx) - 1.55)
    const phase = distance / stride
    const moving = smooth(distance, 0, .5) * smooth(shoulder - Math.abs(a.x), 0, .55) *
      (1 - smooth(a.rest ?? 0, 0, 1))
    const cycle = phase * tau
    const transfer = sin(cycle - .25) * moving
    const swing = cos(cycle - .22) * moving
    root.rotation.y = -direction * Math.PI / 2

    // The pelvis moves over the supporting foot while the chest counters
    // the hip rotation. Keep the head level through the weight transfer.
    let height = .980 - .039 * (cos(cycle + .12) * moving) ** 2
    const sway = .031 * transfer
    for (const { side, shoe, ankle, hip } of limbs) {
      placeFoot(shoe, (phase + (side < 0 ? .5 : 0)) % 1, stride, moving, side)
      ankle.set(0, .098, .118).applyQuaternion(shoe.quaternion).add(shoe.position)
      hip.set(sway + .085 * side, .006 * transfer * side, -.012 * swing * side)
      // Leave a little knee flexion even at full extension on longer strides.
      const horizontal = (ankle.x - hip.x) ** 2 + (ankle.z - hip.z) ** 2
      height = Math.min(height, ankle.y - hip.y + Math.sqrt(.901 ** 2 - horizontal))
    }
    torso.position.set(sway, height, 0)
    torso.rotation.set(-.057 - .018 * moving + .009 * sin(2 * cycle) * moving,
      -.106 * swing, .032 * transfer)
    head.rotation.set(.052 - .01 * swing ** 2, .082 * swing, -.027 * transfer)

    for (const { side, leg, arm, hip, ankle } of limbs) {
      hip.y += height
      leg(hip, ankle)
      // Opposite arm leads. The forearm trails the upper arm slightly
      // and the elbow bends more as the hand swings forward.
      const upper = .035 + side * .37 * swing
      const lower = -.31 + side * .46 * cos(cycle - .48) * moving
      shoulderPoint.set(side * .182, .494, 0).applyQuaternion(torso.quaternion).add(torso.position)
      wrist.set(side * .041, -.312 * cos(upper) - .287 * cos(lower),
        .312 * sin(upper) + .287 * sin(lower)).add(shoulderPoint)
      arm(shoulderPoint, wrist)
    }
  }
  return { root, update }
}

// Build once, animate only the rigs currently in sight. Each pedestrian
// keeps the same silhouette on every approach and restart.
export function createTraffic(scene, course) {
  const models = new Map()
  for (const bibs of cyclistGroups(course.traffic)) {
    const rider = createRider(bibs)
    for (const bib of bibs) models.set(bib, rider)
  }
  for (const style of Object.keys(outfits)) models.set(style, createWalker(style))
  const rigs = new Set(models.values())
  const pose = frame()
  for (const model of rigs) {
    model.base = new T.Group()
    const shadow = contactShadow()
    shadow.position.y = .024
    if (!model.jerseys) shadow.scale.set(1.4, 1, .29)
    model.base.add(shadow, model.root)
    scene.add(model.base)
  }
  const update = (r, dt) => {
    for (const model of rigs) model.base.visible = false
    for (const a of r.traffic) {
      const model = models.get(a.style ?? a.bib)
      const { base } = model
      course.at(a.d, false, pose)
      base.visible = true
      const curb = a.kind === 'walker' ? T.MathUtils.smoothstep(Math.abs(a.x), 4.5, 5.12) * .065 : 0
      base.position.copy(pose.p).addScaledVector(pose.right, a.x).addScaledVector(pose.up, .014 - curb)
      base.quaternion.copy(pose.q)
      model.update(dt, a)
    }
  }
  // Scene traversal can only see the last jersey worn by each rig.
  update.jerseys = [...rigs].flatMap(model => model.jerseys ? [...model.jerseys.values()] : [])
  return update
}
