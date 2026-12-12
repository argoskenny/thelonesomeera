import * as T from 'three'

// The whole figure is one indexed, rigidly skinned mesh. Each section is
// authored in its joint's own coordinates so the bind matrices are identities.
const parts = {
  hips: null, chest: 'hips', head: 'chest', prop: 'chest',
  lSleeve: 'chest', lCuff: 'chest', rSleeve: 'chest', rCuff: 'chest',
  lThigh: null, lShin: null, lBoot: null, rThigh: null, rShin: null, rBoot: null
}
const keys = Object.keys(parts)
const up = new T.Vector3(0, 1, 0)
const down = new T.Vector3(0, -1, 0)
const v = (x, y, z) => new T.Vector3(x, y, z)
const tau = Math.PI * 2
const { sin, cos, max, min, abs, sqrt } = Math
const { lerp, damp, clamp, smoothstep } = T.MathUtils

function weave() {
  const size = 256
  const data = new Uint8Array(size * size * 4)
  let state = 714
  const random = () => ((state = Math.imul(state, 1664525) + 1013904223 | 0) >>> 0) / 4294967296
  const noise = new Float32Array(65536).map(random)
  for (let y = 0; y < size; ++y) for (let x = 0; x < size; ++x) {
    let n = 0
    for (let f = 8; f <= 128; f *= 2) {
      const u = x * f / size, w = y * f / size
      const xx = Math.floor(u), yy = Math.floor(w)
      const g = (i, j) => noise[((yy + j) % f) * size + (xx + i) % f]
      n += lerp(lerp(g(0, 0), g(1, 0), u - xx), lerp(g(0, 1), g(1, 1), u - xx), w - yy) - .5
    }
    const i = (y * size + x) * 4
    const p = clamp(205 + random() * 38 + ((x + y) % 2 ? 6 : -6) + n * 32, 145, 255)
    const patch = n < -.39 ? .53 : n < .05 ? .85 : 1
    data[i] = p * patch
    data[i + 1] = p * patch
    data[i + 2] = min(255, p * patch * (n < -.39 ? 1.08 : 1))
    data[i + 3] = 255
  }
  const t = new T.DataTexture(data, size, size)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}

function sculpt() {
  const points = [], uv = [], tint = [], joint = [], weight = [], faces = []
  const local = new T.Vector3()
  let origin, rotation, part
  const attach = name => {
    part = keys.indexOf(name)
    origin = rotation = null
  }
  function vertex(x, y, z, color, ao, fabric) {
    local.set(x, y, z)
    if (rotation) local.applyQuaternion(rotation)
    if (origin) local.add(origin)
    points.push(local.x, local.y, local.z)
    const scale = fabric ? 2.1 : .73
    uv.push((local.x + local.z * .44) * scale, (local.y + local.z * .81) * scale)
    tint.push(color.r * ao, color.g * ao, color.b * ao)
    joint.push(part, 0, 0, 0)
    weight.push(1, 0, 0, 0)
    return points.length / 3 - 1
  }

  // Cross sections from bottom to top: elevation, x/z radii, x/z offset, occlusion.
  function loft(color, rings, count = 12, exponent = 1, cloth = false) {
    const c = new T.Color(color)
    const start = points.length / 3
    const shape = x => Math.sign(x) * abs(x) ** exponent
    for (let j = 0; j < rings.length; ++j) {
      const [y, a, b, x = 0, z = 0, ao = 1] = rings[j]
      for (let i = 0; i < count; ++i) {
        const t = tau * (i + .5) / count
        const wave = cloth ? sin(t * 5 + y * 40) * .036 + cos(t * 3 - y * 30) * .031 : 0
        const r = 1 + wave
        vertex(x + a * shape(sin(t)) * r, y + wave * .065, z + b * shape(cos(t)) * r, c, ao * (1 + wave * 3), cloth)
        if (j) {
          const a0 = start + (j - 1) * count + i, a1 = i === count - 1 ? a0 - i : a0 + 1
          faces.push(a0, a1, a0 + count, a1, a1 + count, a0 + count)
        }
      }
    }
    for (const top of [false, true]) {
      const j = top ? rings.length - 1 : 0
      const [y, , , x = 0, z = 0, ao = 1] = rings[j]
      const mid = vertex(x, y, z, c, ao, cloth)
      for (let i = 0; i < count; ++i) {
        const m = start + j * count
        const a = m + i, b = m + (i + 1) % count
        if (top) faces.push(mid, a, b)
        else faces.push(mid, b, a)
      }
    }
  }
  function pad(color, x, y, z, w, h, d, bevel = .004) {
    const a = w * .515, b = d * .515, u = y - h / 2, t = y + h / 2
    const r = min(bevel, h * .25, a * .3, b * .3)
    loft(color, [
      [u, a - r, b - r, x, z, .49], [u + r, a, b, x, z, .8],
      [t - r, a, b, x, z], [t, a - r, b - r, x, z, 1.24]
    ], 8, .27)
  }
  function band(color, a, b, width, depth) {
    rotation = new T.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize())
    origin = a
    pad(color, 0, a.distanceTo(b) / 2, 0, width, a.distanceTo(b), depth)
    rotation = origin = null
  }
  const grey = 0x515650, dark = 0x2c302e, black = 0x1c2022, trim = 0x747970
  const field = 0x6e715e, webbing = 0x625f4f, olive = 0x525344, red = 0xd84027
  attach('hips')
  loft(olive, [
    [-.091, .153, .077, 0, -.015, .4], [-.05, .196, .127, 0, -.012, .7],
    [.04, .196, .143, 0, -.018], [.153, .176, .127, 0, -.014, .69]
  ], 16, .78, true)
  loft(dark, [[.047, .20, .154], [.1, .197, .148]], 16, .8)
  pad(trim, 0, .075, .151, .082, .046, .018)
  pad(black, 0, .075, .161, .052, .025, .008)
  for (const s of [-1, 1]) {
    pad(olive, s * .193, .038, .025, .082, .157, .117, .012)
    pad(webbing, s * .2, .086, .025, .087, .066, .125)
    pad(webbing, s * .103, .044, .122, .082, .136, .082, .014)
    pad(olive, s * .103, .079, .16, .086, .051, .026)
    pad(dark, s * .103, .05, .175, .019, .064, .012)
    pad(dark, s * .08, .051, -.144, .14, .12, .082, .015)
  }
  attach('chest')
  loft(field, [
    [.036, .165, .127, 0, 0, .45], [.073, .192, .145], [.096, .181, .134, 0, 0, .58],
    [.118, .19, .141], [.21, .185, .126], [.338, .222, .134], [.438, .24, .145],
    [.481, .217, .129], [.516, .104, .101]
  ], 16, .77, true)
  loft(olive, [
    [.115, .176, .145, 0, 0, .5], [.13, .199, .164], [.305, .199, .169],
    [.422, .17, .164], [.454, .135, .134]
  ], 16, .64, true)
  pad(webbing, 0, .32, .156, .286, .169, .041, .01)
  for (const s of [-1, 1]) {
    band(olive, v(s * .108, .347, .171), v(s * .145, .501, .077), .078, .039)
    band(dark, v(s * .135, .395, .153), v(s * .15, .435, .122), .083, .052)
    pad(webbing, s * .157, .397, -.104, .065, .174, .103, .012)
  }
  for (let i = -2; i <= 2; ++i) {
    const x = i * .069, z = .203 - i * i * .009
    pad(dark, x, .224, z, .064, .167, .064)
    pad(olive, x, .204, z + .009, .068, .134, .069, .009)
    pad(webbing, x, .242, z + .039, .07, .056, .021)
    pad(dark, x, .223, z + .053, .018, .04, .011)
  }
  pad(dark, 0, .347, .183, .14, .05, .008)
  for (let i = -1; i <= 1; ++i) pad(trim, .028 * i, .347, .188, .015, .027, .005)
  pad(olive, 0, .287, -.213, .334, .358, .158, .026)
  pad(webbing, 0, .251, -.293, .304, .19, .069, .018)
  pad(dark, 0, .403, -.278, .324, .085, .049, .015)
  for (const s of [-1, 1]) {
    pad(dark, s * .097, .28, -.32, .034, .332, .026)
    pad(trim, s * .097, .321, -.334, .042, .044, .014)
    pad(grey, s * .164, .279, -.201, .058, .181, .123, .014)
    pad(webbing, s * .165, .295, -.201, .069, .028, .128)
    pad(webbing, s * .165, .231, -.201, .069, .028, .128)
  }
  pad(dark, .143, .428, -.209, .079, .156, .089, .009)
  band(black, v(.147, .474, -.212), v(.174, .778, -.25), .009, .009)
  pad(olive, .143, .419, -.209, .087, .092, .098)
  for (let i = 0; i < 3; ++i) pad(trim, .143, .394 + i * .019, -.259, .058, .006, .006)
  loft(dark, [[.457, .086, .079, 0, .05], [.632, .082, .082, 0, .084]], 12)
  loft(red, [
    [.424, .092, .125, 0, .04, .47], [.454, .143, .153, 0, .026],
    [.477, .149, .143, 0, .023, .68], [.493, .156, .146, 0, .023],
    [.528, .132, .123, 0, .028], [.558, .091, .079, 0, .049, .59]
  ], 16, .85, true)

  attach('head')
  loft(dark, [
    [-.129, .066, .072, 0, .026, .65], [-.094, .089, .097, 0, .021],
    [-.044, .098, .111, 0, .009], [.01, .096, .105], [.085, .09, .094],
    [.127, .057, .055]
  ], 16, .85, true)
  // A cloth face covering with a warm reflective visor.
  loft(0x2f302d, [[-.084, .069, .071, 0, .057], [-.055, .094, .083, 0, .067], [-.017, .076, .06, 0, .082]], 12, .67)
  pad(black, 0, .009, .095, .211, .081, .071, .014)
  for (const s of [-1, 1]) {
    pad(0x543c2c, s * .049, .005, .128, .088, .047, .022, .009)
    pad(0xb2814c, s * .049, .018, .14, .075, .006, .004)
    pad(black, s * .11, 0, -.019, .043, .118, .084, .014)
    pad(olive, s * .125, -.006, -.024, .036, .089, .076, .014)
    pad(black, s * .126, .061, -.014, .029, .067, .162)
    pad(grey, s * .141, .064, -.014, .015, .028, .138)
  }
  loft(grey, [
    [.018, .123, .141, 0, -.019, .48], [.045, .134, .157, 0, -.012],
    [.094, .129, .144, 0, -.011], [.139, .103, .109, 0, -.009],
    [.159, .065, .074], [.166, .024, .021]
  ], 20, .86, true)
  loft(dark, [[.037, .136, .158, 0, -.006], [.063, .135, .155, 0, -.006]], 20, .86)
  pad(olive, 0, .05, .126, .206, .028, .062, .006)
  pad(black, 0, .087, .141, .067, .076, .029)
  pad(trim, 0, .09, .154, .035, .033, .01)

  for (const s of ['l', 'r']) {
    const side = s === 'l' ? 1 : -1
    attach(s + 'Sleeve')
    loft(field, [
      [-.33, .059, .059], [-.302, .075, .079], [-.273, .069, .068, 0, 0, .56],
      [-.25, .081, .076], [-.22, .084, .08], [-.17, .077, .085],
      [-.069, .094, .098], [-.023, .101, .101], [.023, .086, .079],
      [.06, .05, .051], [.073, .02, .024]
    ], 12, .94, true)
    loft(red, [[-.202, .089, .094, 0, 0, .84], [-.183, .091, .096], [-.13, .095, .099]], 14, .92)
    pad(olive, side * .069, -.062, 0, .069, .119, .137, .016)
    pad(dark, side * .101, -.062, 0, .018, .075, .088)
    attach(s + 'Cuff')
    loft(field, [
      [-.311, .045, .049], [-.262, .055, .062], [-.233, .05, .054, 0, 0, .57],
      [-.199, .066, .065], [-.135, .078, .072], [-.073, .077, .081],
      [-.045, .071, .062, 0, 0, .56], [-.014, .074, .076], [.03, .054, .059]
    ], 12, .88, true)
    loft(dark, [[-.33, .047, .051], [-.275, .06, .062]], 12)
    pad(black, 0, -.363, 0, .106, .117, .113, .021)
    pad(grey, side * .039, -.369, .006, .051, .083, .093, .011)
    for (let j = 0; j < 4; ++j) pad(dark, 0, -.331 - j * .023, .05, .091, .022, .037, .005)
    pad(dark, -side * .046, -.352, -.011, .051, .081, .04, .01)
    attach(s + 'Thigh')
    loft(field, [
      [-.441, .065, .071], [-.404, .084, .089], [-.368, .086, .088, 0, 0, .6],
      [-.344, .094, .1], [-.299, .096, .107], [-.273, .088, .098, 0, 0, .59],
      [-.224, .103, .117], [-.166, .108, .119], [-.12, .105, .122, 0, 0, .69],
      [-.083, .106, .126], [-.016, .108, .123, 0, -.01, .64], [.05, .08, .083]
    ], 14, .92, true)
    pad(olive, side * .095, -.192, -.013, .076, .17, .147, .017)
    pad(webbing, side * .125, -.149, -.014, .035, .073, .158)
    pad(dark, side * .144, -.168, -.014, .021, .079, .033)
    loft(dark, [[-.369, .103, .109], [-.327, .108, .114]], 12)
    attach(s + 'Shin')
    loft(field, [
      [-.341, .063, .065], [-.287, .074, .079], [-.249, .067, .063, 0, 0, .59],
      [-.226, .074, .082], [-.184, .076, .089, 0, -.01], [-.136, .078, .089, 0, -.012],
      [-.084, .073, .078, 0, 0, .81], [-.041, .084, .086], [.015, .081, .08], [.058, .069, .069]
    ], 12, .85, true)
    pad(dark, 0, -.018, .074, .132, .158, .066, .018)
    pad(grey, 0, -.018, .101, .109, .112, .035, .016)
    loft(dark, [[-.414, .07, .07], [-.32, .072, .077], [-.291, .074, .075]], 12)
    attach(s + 'Boot')
    loft(dark, [
      [-.076, .079, .154, 0, .056], [-.046, .082, .155, 0, .058],
      [-.008, .077, .147, 0, .054], [.019, .069, .124, 0, .04],
      [.052, .071, .083], [.093, .071, .079]
    ], 12, .68)
    loft(black, [[-.101, .078, .155, 0, .06], [-.069, .083, .16, 0, .06]], 12, .63)
    for (let n = 0; n < 3; ++n) pad(olive, 0, .02 + n * .019, .132 - n * .022, .095, .014, .022)
  }

  attach('prop')
  // A compact, fictional silhouette for the character animation.
  pad(black, 0, .006, -.13, .091, .132, .283, .016)
  pad(0x393b3a, 0, 0, .105, .089, .134, .27, .011)
  pad(black, 0, -.114, .134, .067, .181, .087)
  pad(dark, 0, .008, .369, .081, .089, .292)
  pad(black, 0, .014, .55, .044, .044, .126)
  pad(black, 0, .093, .161, .059, .069, .098)
  pad(0xb74726, 0, .093, .212, .026, .026, .005)
  pad(black, 0, .062, .288, .054, .025, .413)
  for (let i = 0; i < 5; ++i) pad(grey, 0, .009, .32 + i * .034, .086, .098, .012)

  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(joint, 4))
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(weight, 4))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

function spriteTexture(flash) {
  const size = 64
  const data = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; ++j) for (let i = 0; i < size; ++i) {
    const x = (i + .5) / size * 2 - 1, y = (j + .5) / size * 2 - 1
    const r = sqrt(x * x + y * y)
    const star = abs(sin(Math.atan2(y, x) * 3)) ** 26
    const a = flash
      ? Math.max(0, 1 - r) ** 4 * 1.95 + star * max(0, 1 - r) ** 2
      : Math.max(0, 1 - r * r) ** 3
    const k = (i + j * size) * 4
    data[k] = 255
    data[k + 1] = flash ? 116 + 139 * max(0, 1 - 4 * r) : 255
    data[k + 2] = flash ? 24 + 210 * max(0, 1 - 7 * r) : 255
    data[k + 3] = min(a, 1) * 255
  }
  const t = new T.DataTexture(data, size, size)
  t.magFilter = t.minFilter = T.LinearFilter
  t.needsUpdate = true
  return t
}

let geometry, uniform, flareTexture, shadowGeometry, shadowMaterial
export async function loadActors() {
  if (geometry) return
  geometry = sculpt()
  uniform = new T.MeshStandardMaterial({
    map: weave(), vertexColors: true, roughness: .87, metalness: .06
  })
  flareTexture = spriteTexture(true)
  shadowGeometry = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  shadowMaterial = new T.MeshBasicMaterial({
    color: 0x080706, transparent: true, opacity: .66, map: spriteTexture(false), depthWrite: false
  })
}

export function createActor() {
  if (!geometry) loadActors()
  const root = new T.Group()
  const mesh = new T.SkinnedMesh(geometry, uniform)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.boundingSphere = new T.Sphere(v(0, .81, 0), 1.78)
  root.add(mesh)
  const bones = {}
  for (const name of keys) {
    const b = bones[name] = new T.Bone()
    b.name = name
    const parent = bones[parts[name]] ?? mesh
    parent.add(b)
  }
  mesh.bind(new T.Skeleton(Object.values(bones)), new T.Matrix4())
  const { hips, chest, head, prop } = bones
  const flash = new T.Sprite(new T.SpriteMaterial({
    map: flareTexture, blending: T.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false
  }))
  flash.position.set(0, .014, .652)
  prop.add(flash)
  const contact = new T.Mesh(shadowGeometry, shadowMaterial)
  root.add(contact)

  const legs = ['l', 'r'].map((side, i) => ({
    s: i ? -1 : 1, upper: bones[side + 'Thigh'], lower: bones[side + 'Shin'], boot: bones[side + 'Boot'],
    shoulder: bones[side + 'Sleeve'], forearm: bones[side + 'Cuff']
  }))
  const temp = v(), pole = v(), hand = v()
  const faceDown = (bone, end, length) => {
    temp.subVectors(end, bone.position)
    bone.scale.y = temp.length() / length
    bone.quaternion.setFromUnitVectors(down, temp.normalize())
  }

  let time = Math.random() * 30, phase = time, stride = 0, death = 0
  const roll = Math.random() * 2 - 1
  const bias = Math.random() * .035
  function update(dt, { speed = 0, firing = 0, hit = 0, dead = false, aimPitch = 0 } = {}) {
    if (dead && death > 1) return
    time += dt
    death = dead ? death + dt : 0
    stride = damp(stride, clamp(abs(speed) / 2.4, 0, 1), 10, dt)
    phase += dt * (3.2 + min(abs(speed), 4) * 2.1)
    const drop = smoothstep(death, .08, .73)
    const slump = smoothstep(death, 0, .68)
    const bounce = sin(smoothstep(death, .71, .98) * Math.PI) * .036
    const motion = stride * (1 - drop)
    const sway = sin(phase) * motion
    const breath = sin(time * 2.4) * (1 - drop)
    const kick = dead ? 0 : sin(firing * Math.PI)
    const flinch = dead ? 0 : sin(hit * Math.PI)
    const pitch = clamp(aimPitch, -.56, .56) * (1 - slump)

    hips.position.set(.029 * sway, lerp(.881 - bias * .5, .168, drop) +
      bounce + .005 * breath - motion * (.057 + .025 * cos(phase * 2)) - flinch * .043,
    -.25 * drop - .034 * motion)
    hips.rotation.set(-1.52 * slump, -.085 * sway + .32 * roll * drop, .115 * roll * drop)
    chest.position.set(0, .064, 0)
    chest.rotation.set(.14 + .065 * motion - .48 * pitch - .046 * kick - .23 * flinch -
      .12 * sin(Math.PI * slump) + .008 * breath - .13 * drop,
    -.141 * (1 - drop) + .054 * sway, -.045 * sway + .09 * flinch)
    head.position.set(-.045, .685 + .002 * breath, .095)
    head.rotation.set(-.118 - .51 * pitch + .1 * flinch + .2 * drop,
      .137 + .036 * sin(time * 1.55) + roll * .72 * drop, .105 - .22 * roll * drop)
    prop.position.set(lerp(-.089, -.55, drop), lerp(.52 + breath * .004, -.08, drop),
      .246 - kick * .045 - .32 * drop)
    prop.rotation.set(-.135 - .52 * pitch - .052 * kick + .15 * flinch - .03 * motion,
      .144 - sway * .029 - drop * 1.7, -.033 - .032 * sway + drop * 1.38)

    for (const { s, upper, lower, boot, shoulder, forearm } of legs) {
      // Two-link IK keeps each planted sole on the ground. The pole bends
      // knees forward while walking, then out and up as the body falls.
      const reach = s * cos(phase) * motion
      const lift = max(0, -s * sin(phase)) * motion
      upper.position.copy(hips.position)
      upper.position.x += .106 * s
      boot.position.set(s * (.195 + bias + drop * (.121 + roll * .073)),
        .101 + lift * .154 + .007 * drop,
        .162 * s * (1 - motion) * (1 - drop) + reach * .319 + drop * (.474 + roll * s * .055))
      boot.rotation.set(lift * .42 - drop * 1.27, s * (.22 - .14 * motion + .48 * drop), -.22 * s * drop)
      temp.subVectors(boot.position, upper.position)
      const length = temp.length()
      temp.normalize()
      pole.set(s * (.28 + .36 * drop), drop, 1 - drop)
      pole.addScaledVector(temp, -pole.dot(temp)).normalize()
      lower.position.lerpVectors(upper.position, boot.position, .5)
        .addScaledVector(pole, sqrt(max(.0003, .409 ** 2 - length * length * .25)))
      faceDown(upper, lower.position, .409)
      faceDown(lower, boot.position, .409)

      shoulder.position.set(s * .222, .426, 0)
      hand.set(s > 0 ? .029 : -.01, -.072, s > 0 ? .297 : .014)
        .applyQuaternion(prop.quaternion).add(prop.position)
      hand.lerp(pole.set(s * .54, -.085 + .042 * s, -.093), drop)
      temp.subVectors(hand, shoulder.position)
      const span = max(.01, temp.length())
      const elbow = (.319 ** 2 - .363 ** 2 + span * span) / (2 * span)
      temp.normalize()
      pole.set(s * (s > 0 ? .66 : .91), -1, -.23 - .36 * drop)
      pole.addScaledVector(temp, -pole.dot(temp)).normalize()
      forearm.position.copy(shoulder.position).addScaledVector(temp, elbow)
        .addScaledVector(pole, sqrt(max(.0001, .319 ** 2 - elbow * elbow)))
      faceDown(shoulder, forearm.position, .319)
      faceDown(forearm, hand, .363)
    }
    flash.visible = firing > .39 && !dead
    if (flash.visible) {
      flash.material.opacity = min(1, (firing - .39) * 2.4)
      flash.material.rotation = time * 35
      flash.scale.setScalar(.8 + .21 * cos(time * 65))
    }
    contact.position.set(0, .017, -.26 * drop)
    contact.scale.set(1.24 + .46 * drop, 1, 1.09 + 1.77 * drop)
  }
  update(0)
  return { root, update }
}
