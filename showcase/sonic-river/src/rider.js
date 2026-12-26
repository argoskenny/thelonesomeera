import * as T from 'three'
import { assembly, jerseyPrint, sweep, tau, vec } from './rider-forms.js'
import { createBike, pedalLength } from './rider-bike.js'

const sides = [-1, 1]
const white = 0xf7f8ff, ink = 0x0a0e19, bib = 0x10162b, azure = 0x0d3be0
const sky = 0x37dbff, skin = 0xc78257, tan = 0xaa6243, shadow = 0x87482e
const smooth = (k) => T.MathUtils.smoothstep(k, 0, 1)
const rx = vec(1, 0, 0)
const up = vec(0, 1, 0)

function createHead(parent, { trim, metal, shield }) {
  const { loft, cable, oval, rod, finish } = assembly(parent)
  loft(trim, [
    [vec(0, -.107, -.059), .009, .022, shadow],
    [vec(0, -.099, -.044), .035, .046, skin],
    [vec(0, -.083, -.025), .051, .067, skin],
    [vec(0, -.065, -.008), .064, .084, tan],
    [vec(0, -.035, -.003), .068, .091, skin],
    [vec(0, -.016, 0), .074, .095, skin],
    [vec(0, .005, 0), .072, .093, tan],
    [vec(0, .037, 0), .076, .091, skin],
    [vec(0, .068, 0), .066, .084, tan]
  ], 24, null, up)
  oval(trim, skin, vec(0, -.033, -.095), [.014, .026, .016], [.35, 0, 0])
  oval(trim, 0x823f31, vec(0, -.068, -.091), [.022, .003, .004])
  oval(trim, 0x19141a, vec(0, .01, .046), [.076, .077, .067], [-.17, 0, 0], 24)
  for (const s of sides) {
    const at = (x, y, z) => vec(s * x, y, z)
    oval(trim, skin, at(.072, -.02, .01), [.012, .031, .018], [-.28, 0, 0])
    oval(trim, shadow, at(.082, -.019, .01), [.004, .019, .011], [-.28, 0, 0])
    cable(trim, ink, [at(.084, .048, .075), at(.075, -.038, .045),
      at(.069, -.069, -.005), at(.039, -.096, -.024), at(0, -.101, -.035)], .005, 12)
    cable(trim, ink, [at(.082, .033, -.031), at(.073, -.045, -.018),
      at(.069, -.069, -.005)], .004, 8)
    cable(metal, white, [at(.042, .013, -.102), at(.084, .013, -.056),
      at(.086, .012, .019), at(.074, -.008, .043)], .006, 12)
    oval(shield, 0xc9edff, at(.036, -.011, -.085), [.052, .032, .023], [0, -.48 * s, -.11 * s])
  }
  // EPS under-shell visible in the longitudinal cooling ducts.
  oval(trim, ink, vec(0, .063, .021), [.095, .068, .14], [0, 0, 0], 32)
  for (let j = -3; j <= 3; ++j) {
    const stations = []
    const side = Math.abs(j)
    for (let i = 0; i <= 22; ++i) {
      const t = i * Math.PI / 22
      const x = j * (.016 + .014 * Math.sin(t) ** .7)
      const y = .051 + (.091 - .005 * side * side) * Math.sin(t) - .018 * i / 22
      const z = .023 - (.143 - .005 * side * side) * Math.cos(t)
      const width = (.0128 + .002 * Math.cos(3 * t)) * (.62 + .38 * Math.sin(t) ** .33)
      const tip = i === 0 || i === 22
      stations.push([vec(x, y, z), tip ? .002 : width, tip ? .002 : .014,
        i > 18 && side === 1 ? azure : white])
    }
    loft(metal, stations, 10)
  }
  for (const s of sides) {
    cable(metal, white, [vec(0, .046, -.118), vec(.067 * s, .048, -.092),
      vec(.093 * s, .046, -.023), vec(.097 * s, .046, .042), vec(.074 * s, .038, .109),
      vec(.036 * s, .029, .146), vec(0, .032, .155)], .012, 22, 10)
  }
  cable(trim, ink, [vec(-.069, .003, .067), vec(0, -.009, .117), vec(.069, .003, .067)], .007)
  rod(trim, ink, vec(0, -.01, .106), vec(0, -.01, .126), .015)
  rod(metal, 0xe2e4f0, vec(0, -.01, .126), vec(0, -.01, .128), .009)
  return finish()
}

function createTorso(parent, { jersey, trim }) {
  const { loft, finish } = assembly(parent)
  const sections = [
    // spine, lateral and sagittal radii, posterior offset
    [0, .106, .091, .006], [.042, .147, .108, .002], [.096, .146, .109, .004],
    [.13, .139, .108, .006], [.182, .127, .102, .008], [.238, .133, .102, .012],
    [.301, .152, .112, .008], [.39, .176, .124, .002], [.437, .187, .122, .003],
    [.484, .205, .108, .009], [.514, .208, .096, .015], [.546, .181, .082, .013],
    [.57, .142, .071, .012], [.593, .091, .065, .01], [.61, .07, .058, .01]
  ]
  // Subdivide between the anatomical landmarks to model the jersey folds.
  const rings = []
  for (let j = 0; j < sections.length - 1; ++j) {
    const a = sections[j], b = sections[j + 1]
    for (let i = 0; i < 4; ++i) {
      const [y, w, d, z] = a.map((k, l) => T.MathUtils.lerp(k, b[l], i / 4))
      rings.push([vec(0, y, z), w, d, white, y / .61])
    }
  }
  loft(jersey, rings, 48, (x, z, i, p) => {
    const stretch = Math.exp(-(((p.y - .17) / .108) ** 2))
    const shoulder = Math.exp(-(((p.y - .445) / .104) ** 2))
    const blade = .046 * shoulder * Math.cos(6.5 * Math.abs(x) - Math.PI) * Math.max(z, 0)
    return 1 + blade + stretch * (.016 * Math.sin(i * 1.52 + x * 5) + .008 * Math.sin(i * 2.3 - x * 9))
  }, up)
  loft(trim, [[vec(0, .579, .011), .101, .067, azure], [vec(0, .596, .01), .092, .069, azure],
    [vec(0, .613, .01), .084, .066, white], [vec(0, .62, .01), .081, .066, ink]], 28)
  // Neck passes through the collar toward the occiput.
  loft(trim, [[vec(0, .55, .006), .079, .061, shadow], [vec(0, .628, .013), .067, .06, tan],
    [vec(0, .686, .039), .064, .064, skin], [vec(0, .705, .058), .064, .06, tan]])
  return finish()
}

function createBibs(parent, { trim }) {
  const { loft, finish } = assembly(parent)
  loft(trim, [
    [vec(0, -.09, .015), .051, .062, ink], [vec(0, -.078, .03), .105, .09, ink],
    [vec(0, -.04, .028), .147, .115, bib], [vec(0, .007, .021), .163, .125, bib],
    [vec(0, .052, .001), .157, .122, bib], [vec(0, .096, -.031), .145, .092, bib],
    [vec(0, .112, -.052), .125, .082, ink]
  ], 36, (x, z) => 1 - .15 * Math.exp(-((x / .19) ** 2)) * Math.max(z, 0), up)
  return finish()
}

export function createShoe(parent, { trim, metal }) {
  const { loft, rod, cable, oval, finish } = assembly(parent)
  const profile = [
    [-.097, .006, .004, .038], [-.09, .031, .017, .039], [-.067, .044, .024, .037],
    [-.023, .049, .027, .038], [.03, .046, .034, .046], [.08, .037, .045, .059],
    [.115, .035, .044, .063], [.152, .036, .036, .059], [.17, .028, .031, .063],
    [.178, .006, .008, .061]
  ]
  loft(trim, profile.map(([z, x, y, offset]) => [vec(0, offset, z), x, y, white]), 20, null, vec(0, 0, 1))
  loft(metal, profile.map(([z, x, y, offset]) => [vec(0, offset - y + .002, z), x, .008, ink]), 14, null, vec(0, 0, 1))
  for (const z of [.012, .046]) {
    const y = .068 + z * .39
    cable(trim, 0x88a4c4, [vec(-.043, .04, z), vec(0, y, z), vec(.043, .04, z)], .003, 8)
    rod(metal, ink, vec(0, y - .004, z), vec(0, y + .005, z), .011)
  }
  oval(trim, azure, vec(0, .065, .173), [.02, .008, .005])
  return finish()
}

// Station parameters are measured consecutively along each limb. Values
// around 1 interpolate through a quadratic bend instead of a rigid hinge.
const leg = [
  [-.11, .048, .049, ink], [-.02, .073, .082, bib], [.08, .081, .095, bib],
  [.18, .085, .093, bib], [.34, .081, .09, bib], [.49, .075, .084, bib],
  [.59, .069, .079, ink], [.595, .069, .079, azure], [.63, .068, .077, azure],
  [.633, .068, .077, white], [.644, .068, .077, white], [.647, .068, .077, ink],
  [.683, .065, .073, bib], [.69, .062, .071, shadow], [.73, .061, .069, skin],
  [.82, .054, .061, skin], [.94, .049, .057, tan], [1, .05, .057, skin],
  [1.06, .048, .053, skin], [1.15, .045, .052, skin], [1.27, .05, .057, tan],
  [1.37, .05, .057, skin], [1.49, .044, .052, skin], [1.53, .042, .049, skin],
  [1.536, .043, .05, white], [1.565, .043, .049, white], [1.57, .043, .049, azure],
  [1.604, .042, .047, azure], [1.61, .042, .047, white], [1.72, .035, .039, white],
  [1.88, .028, .032, 0xd9dce3], [1.95, .031, .036, white], [2.04, .029, .032, white],
  [2.09, .015, .019, ink]
]
const arm = [
  [-.18, .018, .019, azure], [-.11, .057, .057, azure], [.006, .071, .073, azure],
  [.16, .067, .069, azure], [.3, .056, .062, azure], [.48, .051, .056, azure],
  [.5, .051, .056, white], [.536, .051, .056, white], [.54, .051, .056, azure],
  [.61, .051, .055, azure], [.62, .051, .055, sky], [.675, .049, .052, sky],
  [.68, .049, .052, ink], [.698, .049, .052, ink], [.704, .047, .05, shadow],
  [.76, .043, .046, skin], [.9, .037, .042, tan], [1, .037, .043, tan],
  [1.07, .039, .043, skin], [1.15, .042, .046, tan], [1.25, .042, .047, skin],
  [1.35, .04, .042, skin], [1.47, .036, .038, skin], [1.6, .031, .033, skin],
  [1.78, .024, .029, tan], [1.84, .024, .03, tan], [1.85, .027, .034, ink],
  [1.93, .027, .034, bib], [1.94, .027, .034, white], [1.96, .027, .034, white],
  [1.97, .027, .034, ink], [2.04, .025, .033, ink]
]

export function limb(parent, mat, profile, side, upper, lower, isLeg = profile === leg) {
  const stations = profile.map(([t, w, d, c]) => [vec(0, t, 0), w, d, c])
  const { geo, reshape } = sweep(stations, 18)
  const mesh = new T.Mesh(geo, mat)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  parent.add(mesh)
  const axis = vec(), pole = vec(), joint = vec(), before = vec(), after = vec()
  return (start, end) => {
    const length = axis.subVectors(end, start).length()
    axis.normalize()
    const h = (length ** 2 + upper ** 2 - lower ** 2) / (2 * length)
    const reach = Math.sqrt(Math.max(0, upper ** 2 - h ** 2))
    pole.set(side * (isLeg ? .04 : .17), isLeg ? -axis.z : axis.z, isLeg ? axis.y : -axis.y)
    pole.addScaledVector(axis, -axis.dot(pole)).normalize()
    joint.copy(start).addScaledVector(axis, h).addScaledVector(pole, reach)
    const width = isLeg ? .16 : .13
    before.copy(joint).lerp(start, width)
    after.copy(joint).lerp(end, width)
    for (let i = 0; i < stations.length; ++i) {
      const t = profile[i][0]
      const p = stations[i][0]
      if (t <= 1 - width) p.copy(start).lerp(joint, t)
      else if (t >= 1 + width) p.copy(joint).lerp(end, t - 1)
      else {
        const f = .5 + (t - 1) / (2 * width)
        p.copy(before).multiplyScalar((1 - f) ** 2)
          .addScaledVector(joint, 2 * f * (1 - f)).addScaledVector(after, f * f)
      }
    }
    reshape()
  }
}

export function createRider(bibs = null) {
  const club = Boolean(bibs)
  const root = new T.Group()
  const bike = new T.Group()
  root.add(bike)
  const finish = (roughness, metalness, options = {}) =>
    new T.MeshStandardMaterial({ vertexColors: true, roughness, metalness, ...options })
  const jerseys = club ? new Map(bibs.map(bib => [bib, jerseyPrint(bib)])) : null
  const mats = {
    metal: finish(.28, .48, { side: T.DoubleSide }),
    trim: finish(.63, .035),
    led: club ? null : finish(.18, .15, { emissive: 0x00a6ff }),
    shield: finish(.09, .86),
    jersey: finish(.57, .015, { map: club ? jerseys.get(bibs[0]) : jerseyPrint() })
  }
  const drivetrain = createBike(bike, mats)
  const pelvis = createBibs(bike, mats)
  const torso = createTorso(bike, mats)
  const head = createHead(bike, mats)
  const sleeves = club ? arm.map(([t, w, d, colour]) => [t, w, d, colour === azure ? ink : colour]) : arm
  const limbs = sides.map(side => ({
    side,
    shoe: createShoe(bike, mats),
    legPose: limb(bike, mats.trim, leg, side, .448, .443),
    armPose: limb(bike, mats.trim, sleeves, side, .319, .301),
    grip: vec(side * .205, .936, -.534)
  }))
  let cycle = 1.2
  let cadence = 0
  let crouch = 0
  let roll = 0
  let lift = 0
  let compression = 0
  const damp = T.MathUtils.damp
  function update(dt, { speed = 0, lean = 0, air = 0, boost = 0, time = 0, brake = false, recoil = 0, bib = bibs?.[0] }) {
    const jump = smooth(air / 1.4)
    const effort = smooth(speed / 96)
    const rpm = 56 + 63 * effort + boost * 18
    cadence = damp(cadence, brake || jump > .05 ? 0 : smooth(speed / 6) * rpm, 9, dt)
    cycle = (cycle + dt * tau * cadence / 60) % tau
    // Leave flex in the lower knee when jumping with a pedal near bottom dead centre.
    const extension = Math.cos(cycle) ** 4
    lift = damp(lift, jump * (.093 - .055 * extension) + (brake ? .023 * (1 - jump) : 0), 14, dt)
    compression = damp(compression, air ? 0 : recoil, 18, dt)
    roll = damp(roll, lean * .39, 13, dt)
    crouch = damp(crouch, brake ? 0 : effort * .74 + boost * .26, 7, dt)
    bike.rotation.z = -roll
    bike.rotation.y = -roll * .045
    if (club) mats.jersey.map = jerseys.get(bib)
    else mats.led.emissiveIntensity = 1.25 + 2.8 * boost
    drivetrain.update(dt, speed, cycle)

    const sway = Math.cos(cycle) * cadence / 120
    pelvis.position.set(sway * .009 - roll * .021,
      1.054 + lift - compression * .087 + sway ** 2 * .005, .19 + (brake ? .036 : 0))
    torso.position.copy(pelvis.position).addScaledVector(up, .018)
    torso.rotation.set(-.907 - .266 * crouch - .09 * jump - .14 * compression + .012 * Math.sin(time * 3),
      sway * .027, roll * .113 + .016 * sway)
    head.position.set(0, .737, .079).applyQuaternion(torso.quaternion).add(torso.position)
    head.rotation.set(-.22 - crouch * .17, -.32 * lean, roll * .58)

    for (const { side, shoe, legPose, armPose, grip } of limbs) {
      shoe.position.set(.116 * side, Math.cos(cycle) * side * pedalLength,
        -Math.sin(cycle) * side * pedalLength).add(drivetrain.crank)
      shoe.rotation.x = -.19 + .18 * side * Math.cos(cycle + .41)
      const ankle = vec(0, .098, .117).applyAxisAngle(rx, shoe.rotation.x).add(shoe.position)
      const hip = vec(.087 * side, .012, .014).add(pelvis.position)
      legPose(hip, ankle)
      const shoulder = vec(.173 * side, .494, 0).applyQuaternion(torso.quaternion).add(torso.position)
      armPose(shoulder, grip)
    }
  }
  update(0, {})
  return { root, update, jerseys }
}
