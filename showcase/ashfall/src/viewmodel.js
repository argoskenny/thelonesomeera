import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { sin, cos, min, max, abs, PI } = Math
const { lerp, clamp, smoothstep } = T.MathUtils
const vec = (x, y, z) => new T.Vector3(x, y, z)
const turn = PI / 2

// Grayscale surface atlas. The channels hold scratches, roughness, and
// relief respectively. These textures are shared across every panel.
function surface(fabric) {
  let seed = 427
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296
  const n = 512
  const data = new Uint8Array(n * n * 4)
  const field = new Float32Array(n * n).map(random)
  for (let y = 0; y < n; y++) {
    const brush = random() * 11
    for (let x = 0; x < n; x++) {
      const i = 4 * (y * n + x)
      let noise = 0
      for (let s = 4; s <= 64; s *= 2) {
        const u = x / s, v = y / s
        const fetch = (a, b) => field[((v + b) & (n / s - 1)) * n + ((u + a) & (n / s - 1))]
        noise += lerp(lerp(fetch(0, 0), fetch(1, 0), u % 1), lerp(fetch(0, 1), fetch(1, 1), u % 1), v % 1) - .5
      }
      const weave = fabric ? sin((x + y + (x % 4 < 2 ? 0 : 2)) * turn) * .65 + sin((x - y) * turn) * .3 : 0
      const grain = random() - .5
      const c = fabric
        ? clamp(183 + noise * 44 + grain * 78 + weave * 67, 55, 252)
        : clamp(196 + brush + noise * 25 + grain * 61, 65, 246)
      data[i] = c
      data[i + 1] = clamp(191 + noise * 35 + grain * 60, 88, 255)
      data[i + 2] = clamp(115 + noise * 18 + grain * 57 + weave * 67, 0, 255)
      data[i + 3] = 255
    }
  }
  if (!fabric) for (let j = 0; j < 950; j++) {
    const a = random() ** 3 * PI * (random() > .5 ? 1 : -1)
    const x = random() * n, y = random() * n
    const length = random() ** 6 * 64 + 1
    for (let k = 0; k < length; ++k) {
      const i = (((x + cos(a) * k) & 511) + n * ((y + sin(a) * k) & 511)) * 4
      if (random() > .18) {
        data[i] = 255
        data[i + 1] = 95
        data[i + 2] = 60
      }
    }
  }
  const t = new T.DataTexture(data, n, n)
  t.generateMipmaps = true
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  t.minFilter = T.LinearMipmapLinearFilter
  t.magFilter = T.LinearFilter
  t.needsUpdate = true
  return t
}

function finish(map, metalness, roughness, wear) {
  const m = new T.MeshStandardMaterial({
    vertexColors: true, metalness, roughness, map, roughnessMap: map
  })
  if (!wear) {
    m.bumpMap = map
    m.bumpScale = .00028
  }
  m.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float bevel; varying float rim;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nrim = bevel;')
    shader.fragmentShader = 'varying float rim;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', `
        vec3 finishTex = texture2D(map, vMapUv).rgb;
        diffuseColor.rgb *= finishTex.r;
      `)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float bare = smoothstep(.43, .91, rim * (.18 + finishTex.r)) * ${wear.toFixed(3)};
        diffuseColor.rgb += vec3(.30,.28,.25) * bare;
        diffuseColor.rgb += vec3(.078) * smoothstep(.974, 1., finishTex.r) * ${wear.toFixed(3)};
      `)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= 1. - .58 * bare;')
  }
  m.customProgramCacheKey = () => 'ashfall_finish_' + wear
  return m
}

function workshop(parent) {
  const atlas = surface(false)
  const metals = [finish(atlas, .59, .56, .86), finish(atlas, .24, .71, .48), finish(surface(true), .032, 1, 0)]
  const chassis = metals.map(() => [])
  const clothing = metals.map(() => [])
  const arm = new T.Group()
  parent.add(arm)
  let batches = chassis
  const a = vec(), b = vec(), c = vec()
  function piece(mat, color, shape, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, scuff = true) {
    const g = shape.index ? shape.toNonIndexed() : shape
    const { position: p, normal, uv } = g.attributes
    const colors = new Float32Array(p.count * 3), bevel = new Float32Array(p.count)
    const shade = new T.Color(color)
    const repeat = mat === 2 ? 3.2 : 4.6
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i)
      b.fromBufferAttribute(p, i + 1).sub(a)
      c.fromBufferAttribute(p, i + 2).sub(a)
      b.cross(c).normalize()
      const side = abs(b.x) > max(abs(b.y), abs(b.z)), top = abs(b.y) > abs(b.z)
      const edge = scuff && max(abs(b.x), abs(b.y), abs(b.z)) < .978
      for (let j = i; j < i + 3; ++j) {
        a.fromBufferAttribute(p, j)
        const u = side ? a.z : a.x, v = !side && top ? a.z : a.y
        if (mat !== 2 || scuff) uv.setXY(j, (u + z + x) * repeat, (v + y) * repeat)
        const ao = clamp(.96 + normal.getY(j) * .105 + a.y * .8, .53, 1.2)
        colors[j * 3] = shade.r * ao
        colors[j * 3 + 1] = shade.g * ao
        colors[j * 3 + 2] = shade.b * ao
        bevel[j] = edge ? .59 + .28 * sin(j * 1.71 + z * 91) : 0
      }
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    g.setAttribute('bevel', new T.BufferAttribute(bevel, 1))
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z)
    batches[mat].push(g)
  }

  const graphite = 0x34383a, steel = 0x52585a, alloy = 0x85827a, ink = 0x15181b
  const slate = 0x292e2f, sand = 0xac9066, olive = 0x746752, orange = 0xf98225
  const box = (color, x, y, z, w, h, d, r = .002, mat = 0, rx = 0, ry = 0, rz = 0) =>
    piece(mat, color, r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), x, y, z, rx, ry, rz)
  const barrelShape = (color, x, y, z, r, length, axis = 'z', sides = 28, mat = 0) =>
    piece(mat, color, new T.CylinderGeometry(r, r, length, sides), x, y, z,
      axis === 'z' ? turn : 0, 0, axis === 'x' ? turn : 0, false)

  function stud(x, y, z, axis = 'z', r = .005) {
    const dx = axis === 'x' ? -.0014 : 0, dz = axis === 'z' ? .0014 : 0
    barrelShape(ink, x, y, z, r * 1.22, .002, axis, 16)
    barrelShape(steel, x + dx, y, z + dz, r, .002, axis, 16)
    barrelShape(ink, x + dx * 2, y, z + dz * 2, r * .53, .002, axis, 6)
  }

  // Chamfered shells follow a continuous longitudinal profile.
  function shell(color, x, y, z, depth, outline, taper = .002, mat = 0) {
    const shape = new T.Shape(outline.map(([a, b]) => new T.Vector2(a, b)))
    piece(mat, color, new T.ExtrudeGeometry(shape, {
      depth: depth - taper * 2, bevelSize: taper, bevelThickness: taper, bevelSegments: 2
    }), x, y, z - depth * .5 + taper)
  }

  // Broad, angled surfaces catch the cold skylight and amber street reflections.
  shell(graphite, 0, -.142, -.277, .412, [
    [-.044, -.055], [-.06, -.032], [-.06, .021], [-.042, .049], [.042, .049],
    [.06, .021], [.06, -.033], [.044, -.055]
  ], .003)
  shell(steel, 0, -.125, -.171, .234, [
    [-.051, -.012], [-.051, .008], [-.035, .035], [.035, .035], [.051, .008], [.051, -.012]
  ])
  box(ink, 0, -.19, -.316, .116, .062, .341, .009)
  box(olive, 0, -.225, -.352, .117, .09, .216, .014, 1)
  box(slate, 0, -.31, -.403, .084, .218, .113, .012, 1, -.12)
  for (let i = 0; i < 5; ++i) box(ink, 0, -.281 - i * .024, -.401 + i * .003, .086, .011, .119, .003, 1, -.12)

  // Inlaid side plates, shallow relief rails, index marks and rivets.
  box(ink, -.061, -.154, -.293, .012, .071, .311, .005)
  box(olive, -.067, -.155, -.295, .012, .064, .301, .004, 1)
  box(sand, -.073, -.151, -.28, .005, .038, .208, .002, 1)
  box(ink, -.075, -.149, -.281, .004, .03, .163, .001)
  for (const z of [-.16, -.4, -.427]) stud(-.074, -.153, z, 'x', .007)
  for (let i = 0; i < 5; ++i) {
    box(graphite, -.071, -.199, -.26 - i * .022, .018, .017, .011, .002, 0, .33)
    box(ink, -.05, -.104, -.155 - i * .015, .004, .017, .008, .001, 0, 0, 0, -.61)
  }
  box(orange, -.073, -.178, -.226, .003, .004, .141, 0, 1)
  box(ink, 0, -.088, -.422, .081, .016, .72)
  for (let i = 0; i < 29; ++i) {
    const z = -.084 - .025 * i
    box(i % 3 ? graphite : steel, 0, -.078, z, .091, .014, .015, .0025)
    if (i % 4 === 1) box(alloy, -.034, -.0708, z, .009, .0008, .002, 0)
  }

  // Sculpted nose and heat-shield panels.
  shell(olive, 0, -.147, -.644, .345, [
    [-.048, -.034], [-.055, .013], [-.04, .048], [.04, .048], [.055, .013],
    [.048, -.034], [.031, -.053], [-.031, -.053]
  ], .003, 1)
  box(graphite, 0, -.145, -.48, .127, .116, .041, .013)
  for (let i = 0; i < 8; ++i) {
    const z = -.523 - .037 * i
    box(ink, -.055, -.142, z, .007, .018, .027, .003)
    box(ink, -.043, -.108, z, .01, .021, .023, .002, 0, 0, 0, -.39)
  }
  for (const z of [-.531, -.786]) {
    box(graphite, -.055, -.163, z, .016, .028, .048)
    stud(-.065, -.162, z, 'x', .007)
  }
  barrelShape(ink, 0, -.14, -.897, .037, .2)
  barrelShape(graphite, 0, -.14, -.823, .05, .041, 'z', 12)
  barrelShape(steel, 0, -.14, -.874, .042, .024)
  barrelShape(graphite, 0, -.14, -.969, .046, .146, 'z', 16)
  for (let i = 0; i < 7; ++i) barrelShape(i === 1 ? sand : slate, 0, -.14, -.917 - .015 * i, .047, .006, 'z', 18)
  box(slate, 0, -.084, -.808, .082, .032, .051)
  box(ink, 0, -.061, -.808, .034, .026, .022, .006)
  box(orange, 0, -.061, -.796, .014, .006, .003, .001, 1)
  box(ink, 0, -.137, -.089, .128, .114, .041, .012)
  box(olive, 0, -.133, -.048, .134, .107, .061, .017, 1)
  box(slate, 0, -.141, .052, .121, .108, .162, .019)
  box(ink, -.063, -.122, -.072, .018, .043, .085)
  stud(-.072, -.12, -.079, 'x', .008)
  box(orange, 0, -.079, -.043, .123, .003, .006, .001, 1)

  // Layered open optical hood, with rounded corners and a true through-hole.
  function frame(w, h, r) {
    const path = new T.Shape()
    const a = w / 2, b = h / 2
    path.moveTo(-a + r, b)
    path.lineTo(a - r, b)
    path.quadraticCurveTo(a, b, a, b - r)
    path.lineTo(a, -b + r * .5)
    path.quadraticCurveTo(a, -b, a - r * .5, -b)
    path.lineTo(-a + r * .5, -b)
    path.quadraticCurveTo(-a, -b, -a, -b + r * .5)
    path.lineTo(-a, b - r)
    path.quadraticCurveTo(-a, b, -a + r, b)
    return path
  }
  function hood(color, w, h, holeW, holeH, depth, z, bevel, mat) {
    const shape = frame(w, h, .023)
    shape.holes.push(new T.Path(frame(holeW, holeH, .015).getPoints(6).reverse()))
    piece(mat, color, new T.ExtrudeGeometry(shape, {
      depth, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 6
    }), 0, 0, z - depth * .5)
  }
  hood(slate, .132, .106, .108, .085, .053, -.352, .0025, 0)
  hood(olive, .135, .109, .121, .096, .031, -.353, .001, 1)
  hood(steel, .131, .105, .114, .091, .005, -.323, .001, 0)
  hood(ink, .114, .091, .104, .08, .016, -.339, .001, 0)
  hood(0x515859, .114, .091, .101, .077, .002, -.348, .00035, 0)
  box(ink, 0, -.071, -.348, .124, .029, .173, .004)
  box(graphite, 0, -.065, -.34, .142, .044, .149, .008)
  box(slate, 0, -.059, -.314, .135, .039, .114, .006)
  box(ink, 0, -.056, -.275, .108, .023, .051)
  box(steel, 0, -.059, -.252, .089, .016, .01)
  box(slate, 0, -.058, -.246, .081, .014, .006)
  box(ink, 0, -.044, -.282, .072, .006, .044, .001)
  for (const s of [-1, 1]) {
    box(slate, .017 * s, -.04, -.282, .029, .005, .035, .002, 1)
    box(alloy, .017 * s, -.037, -.282, .012, .001, .0025, 0)
    box(orange, .048 * s, -.041, -.303, .003, .004, .031, .001, 1)
  }
  box(alloy, -.017, -.037, -.282, .0025, .001, .012, 0)
  for (const s of [-1, 1]) {
    box(ink, s * .054, -.047, -.303, .026, .035, .057, .006)
    stud(s * .054, -.049, -.274, 'z', .005)
    stud(s * .059, .028, -.319, 'z', .003)
    box(alloy, s * .059, -.012, -.319, .007, .0016, .001, 0)
    box(orange, s * .059, -.006, -.319, .007, .0024, .001, 0)
    stud(s * .056, -.072, -.265, 'z', .005)
  }
  barrelShape(ink, -.074, -.053, -.356, .033, .018, 'x')
  barrelShape(steel, -.084, -.053, -.356, .029, .014, 'x')
  barrelShape(slate, -.094, -.053, -.356, .024, .012, 'x')
  stud(-.1, -.053, -.356, 'x', .013)
  for (let i = 0; i < 24; i++) {
    const a = i * PI / 12
    box(i % 6 ? graphite : sand, -.087, -.053 + sin(a) * .028, -.356 + cos(a) * .028,
      .013, .003, .006, 0, 0, -a)
  }
  box(olive, .067, -.052, -.341, .022, .05, .076, .006, 1)
  box(orange, -.068, .012, -.351, .002, .039, .005, .0007, 1)

  // Sewn forms are swept along curved silhouettes. Changing cross sections
  // let the cloth gather at the wrist and the padded fingers curl separately.
  batches = clothing
  function sewn(color, rings, axis = vec(0, 1, 0), folds = 0, count = 16, mat = 2) {
    const points = [], uv = [], index = []
    const centers = rings.map(([x, y, z]) => vec(x, y, z))
    const circumference = PI * rings.reduce((sum, ring) => sum + ring[3] + ring[4], 0) / rings.length
    let along = 0
    for (let j = 0; j < centers.length; ++j) {
      if (j) along += centers[j].distanceTo(centers[j - 1])
      const t = vec().subVectors(centers[min(j + 1, centers.length - 1)], centers[max(0, j - 1)]).normalize()
      const u = vec().crossVectors(t, axis).normalize()
      const v = vec().crossVectors(u, t).normalize()
      const [, , , w, h] = rings[j]
      for (let i = 0; i <= count; ++i) {
        const angle = i / count * PI * 2
        const wrinkles = folds * (sin(angle * 5 + j * .4) + sin(angle * 3 - j * 1.3) * .55)
        const p = centers[j].clone()
          .addScaledVector(u, w * cos(angle) * (1 + wrinkles))
          .addScaledVector(v, h * sin(angle) * (1 + wrinkles))
          .addScaledVector(t, wrinkles * .073)
        points.push(p.x, p.y, p.z)
        uv.push(i / count * circumference * 3.25, along * 3.25)
        if (j && i < count) {
          const f = (j - 1) * (count + 1) + i, e = f + 1
          index.push(f, f + count + 1, e, f + count + 1, e + count + 1, e)
        }
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(index)
    g.computeVertexNormals()
    piece(mat, color, g, 0, 0, 0, 0, 0, 0, false)
  }
  const cloth = 0x5f6154, leather = 0x3b3832, seam = 0xa88e68
  sewn(cloth, [
    [-.442, -.427, -.087, .125, .114], [-.352, -.364, -.22, .113, .114],
    [-.315, -.337, -.267, .119, .107], [-.297, -.322, -.295, .097, .098],
    [-.278, -.309, -.313, .116, .118], [-.264, -.301, -.334, .101, .095],
    [-.255, -.294, -.354, .095, .093], [-.243, -.287, -.367, .104, .101],
    [-.231, -.279, -.39, .091, .09], [-.224, -.276, -.403, .094, .09],
    [-.209, -.266, -.426, .079, .072], [-.199, -.258, -.441, .087, .083],
    [-.179, -.248, -.465, .065, .07], [-.169, -.241, -.481, .063, .064]
  ], undefined, .061, 26)
  sewn(leather, [
    [-.203, -.26, -.432, .077, .082], [-.2, -.258, -.437, .088, .083],
    [-.188, -.248, -.451, .085, .082], [-.185, -.247, -.457, .079, .075],
    [-.165, -.231, -.487, .076, .074], [-.153, -.224, -.507, .063, .059]
  ], undefined, .021)
  sewn(0x242722, [
    [-.182, -.246, -.461, .081, .08], [-.178, -.243, -.465, .084, .082],
    [-.149, -.224, -.502, .077, .071], [-.143, -.22, -.511, .068, .06]
  ], undefined, .012)
  sewn(0x574f43, [
    [-.153, -.223, -.5, .055, .053], [-.147, -.22, -.51, .063, .057],
    [-.139, -.212, -.516, .059, .051], [-.132, -.208, -.521, .068, .057],
    [-.126, -.205, -.526, .064, .054], [-.12, -.202, -.534, .071, .06],
    [-.112, -.199, -.544, .071, .066], [-.09, -.19, -.569, .077, .072],
    [-.076, -.183, -.598, .073, .067], [-.06, -.182, -.631, .066, .063],
    [-.041, -.196, -.665, .041, .046], [-.036, -.203, -.688, .016, .012]
  ], undefined, .035, 30)
  const around = vec(0, 0, 1)
  for (let i = 0; i < 4; ++i) {
    const z = -.66 + .0345 * i, t = i === 3 ? .88 : 1
    const radius = .019 * t
    sewn(i % 2 ? 0x35342e : 0x403d33, [
      [-.084, -.184, z + .007, .021, radius], [-.057, -.215, z, .026, radius],
      [-.022, -.22, z, .021, radius], [.023, -.218, z, .019, radius],
      [.052, -.202, z, .018, radius], [.063, -.178, z, .017, radius],
      [.061, -.144 - i * .009, z, .015, radius * .84],
      [.056, -.134 - i * .008, z, .004, .006]
    ], around, .032, 12)
    box(leather, -.093 - i * .012, -.186, z, .034, .061, .029, .009, 1, -.1, .23, -.35)
  }
  // Thumb seam and textured knuckle guards, kept below the sightline.
  sewn(olive, [
    [-.105, -.199, -.551, .037, .033], [-.116, -.156, -.589, .042, .041],
    [-.111, -.133, -.607, .038, .034], [-.11, -.127, -.615, .039, .036],
    [-.108, -.124, -.62, .035, .031], [-.104, -.12, -.627, .036, .033],
    [-.101, -.115, -.634, .031, .029], [-.098, -.111, -.64, .032, .03],
    [-.095, -.107, -.649, .029, .027], [-.084, -.1, -.663, .026, .026],
    [-.065, -.097, -.69, .022, .023], [-.058, -.098, -.7, .001, .002]
  ], vec(1, 0, 0), .04, 24)
  sewn(0x302f2b, [
    [-.097, -.11, -.646, .024, .023], [-.095, -.108, -.649, .03, .028],
    [-.092, -.105, -.651, .032, .03], [-.087, -.102, -.66, .033, .032],
    [-.064, -.095, -.691, .029, .027], [-.049, -.092, -.704, .024, .021],
    [-.038, -.094, -.715, .013, .014], [-.036, -.096, -.72, .001, .001]
  ], vec(1, 0, 0), .021, 16)

  // Project the leather welts onto the assembled glove once during construction.
  // This keeps the stitching attached to the folds throughout all hand poses.
  const form = new T.Mesh(mergeGeometries(clothing[2]))
  const outward = vec(0, 1, 1).normalize()
  const probe = new T.Raycaster(vec(), outward.clone().negate())
  const hits = []
  const surfacePoint = (u, v, height = 0) => {
    probe.ray.origin.set(-u, v * Math.SQRT1_2, -v * Math.SQRT1_2)
    hits.length = 0
    probe.intersectObject(form, false, hits)
    return probe.ray.at((hits[0]?.distance ?? .495) - height, vec())
  }
  function welt(path, color, radius, height, stitched = false) {
    const points = path.map(([u, v]) => surfacePoint(u, v, height))
    const curve = new T.CatmullRomCurve3(points)
    const count = max(6, Math.ceil(curve.getLength() / .007))
    piece(2, color, new T.TubeGeometry(curve, count * 2, radius, 6), 0, 0, 0, 0, 0, 0, false)
    if (stitched) {
      for (let i = 0; i < count; ++i) {
        const start = curve.getPointAt((i + .16) / count).addScaledVector(outward, radius * .9)
        const end = curve.getPointAt((i + .8) / count).addScaledVector(outward, radius * .9)
        piece(2, seam, new T.TubeGeometry(new T.LineCurve3(start, end), 1, .00067, 5), 0, 0, 0, 0, 0, 0, false)
      }
    }
  }
  // Each raised strip has rounded ends and a darker recessed edge.
  function pad(color, start, end, width, height, bow = 0, lift = 0) {
    const rings = []
    for (let i = 0; i <= 12; ++i) {
      const t = i / 12
      const taper = min(1, .07 + sin(t * PI) * 3.15)
      const point = surfacePoint(lerp(start[0], end[0], t), lerp(start[1], end[1], t) + bow * sin(t * PI), lift)
      rings.push([...point.toArray(), width * taper, height * taper])
    }
    sewn(color, rings, outward, .002, 14)
  }
  pad(0x252421, [.161, .247], [.079, .306], .015, .006, .004)
  pad(0x3b3830, [.153, .257], [.084, .306], .011, .009, .004)
  pad(0x302e29, [.159, .276], [.095, .324], .011, .008, .003)
  pad(0x413d31, [.149, .299], [.104, .339], .009, .007, .002)
  welt([[.167,.249],[.148,.251],[.134,.261],[.117,.273],[.094,.288],[.079,.299],[.074,.317],[.082,.338],[.091,.351]],
    0x262623, .0016, .0014, true)
  welt([[.155,.299],[.14,.315],[.119,.335],[.101,.352],[.089,.369],[.081,.386],[.07,.407],[.063,.418]],
    leather, .00175, .001, true)
  welt([[.136,.349],[.12,.359],[.108,.361],[.094,.361]], 0x40392e, .0014, .0006)
  welt([[.122,.383],[.111,.391],[.095,.394],[.08,.394],[.073,.392]], 0x222420, .0017, .0008, true)
  welt([[.092,.301],[.074,.293],[.06,.279],[.054,.261],[.051,.245]], 0x292826, .002, .002, true)
  pad(0x22241f, [.213,.193], [.094,.229], .028, .009, .008)
  pad(0x49463b, [.207,.199], [.101,.232], .021, .012, .007)
  pad(0x282b29, [.207,.202], [.133,.226], .017, .009, .005, .008)
  welt([[.198,.217],[.179,.222],[.16,.229],[.141,.235],[.128,.239],[.115,.24]],
    0x22241f, .002, .0165, true)
  for (const u of [.156, .165]) {
    const v = .22 - (u - .156) * .4
    welt([[u+.005,v-.01],[u,v],[u-.005,v+.01]], 0xb4793b, .00145, .0172)
  }
  form.geometry.dispose()
  form.material.dispose()

  for (const [batch, target] of [[chassis, parent], [clothing, arm]]) {
    batch.forEach((group, i) => {
      if (group.length) target.add(new T.Mesh(mergeGeometries(group), metals[i]))
    })
  }

  // In-world printed graphics; packed together into a single batch.
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 512
    const ctx = canvas.getContext('2d')
    const labels = []
    function label(row, text, color, x, y, z, w, h, angle = 0) {
      ctx.fillStyle = color
      ctx.font = 'bold 94px monospace'
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'center'
      ctx.fillText(text, 512, 128 * row + 64, 970)
      const g = new T.PlaneGeometry(w, h)
      const uv = g.getAttribute('uv')
      for (let i = 0; i < uv.count; i++) uv.setY(i, (3 - row + uv.getY(i)) * .25)
      labels.push(g.rotateY(angle).translate(x, y, z))
    }
    label(0, 'A S T R A    //    0 6', '#d1cbbc', 0, -.057, -.2425, .079, .011)
    label(1, 'A-63   |   074 916', '#e2d8bb', -.0772, -.148, -.281, .15, .022, -turn)
    label(2, '◢◢◢   09', '#ffb152', -.069, .011, -.36, .031, .009, -turn)
    label(3, '▲   R - 2   ▲', '#d9d4ca', 0, .047, -.319, .051, .007)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    parent.add(new T.Mesh(mergeGeometries(labels), new T.MeshBasicMaterial({
      map, transparent: true, depthWrite: false
    })))
  }

  const glass = new T.Mesh(new T.ShapeGeometry(frame(.103, .08, .015)), new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 st;
      varying float glance;
      void main(){
        st=position.xy / vec2(.05,.039);
        vec4 eye=modelViewMatrix*vec4(position,1.);
        glance=abs(dot(normalize(-eye.xyz), normalMatrix * normal));
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying vec2 st;
      varying float glance;
      void main(){
        float edge=smoothstep(.5,1.07,max(abs(st.x),abs(st.y)));
        float flare=pow(max(0.,1.-abs(st.y+.67*st.x+.4)),9.);
        float strength=pow(max(0.,1.-glance), .9);
        gl_FragColor=vec4(mix(vec3(.066,.155,.164),vec3(.81,.39,.14),flare*strength*2.),
          .065+edge*.22+strength*.49+flare*.06);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  parent.add(glass)
  glass.position.z = -.35
  glass.renderOrder = 1

  const dot = new T.Mesh(new T.PlaneGeometry(.039, .039), new T.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { strength: { value: 1 } },
    vertexShader: `varying vec2 st; void main(){
      st=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
      varying vec2 st;
      uniform float strength;
      void main(){
        float r=length(st);
        float aa=max(fwidth(r),.005);
        float core=1.-smoothstep(.037-aa,.037+aa,r);
        float ring=1.-smoothstep(.015-aa,.015+aa,abs(r-.31));
        float marks=smoothstep(.046,.093,min(abs(st.x),abs(st.y)));
        float alpha=core+ring*marks*.97+.61*exp(-r*8.);
        gl_FragColor=vec4(1.,.099+.3*core,.042,clamp(alpha,0.,1.)*strength);
      }`
  }))
  dot.position.z = -.348
  dot.renderOrder = 2
  parent.add(dot)
  return { dot, arm }
}

function burst() {
  const n = 128, data = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; ++y) for (let x = 0; x < n; ++x) {
    const u = (x + .5) / n * 2 - 1, v = (y + .5) / n * 2 - 1
    const angle = Math.atan2(v, u), length = Math.hypot(u, v)
    const rays = abs(sin(angle * 4 + sin(angle * 7) * .6)) ** 11
    const grain = .89 + .11 * sin(u * 57 + cos(angle * 13) * 4) * sin(v * 38)
    const r = length * (1 - rays * .44) * grain
    const i = (x + y * n) * 4
    data[i] = 255
    data[i + 1] = min(255, 98 + 157 * max(0, 1 - r * 2) + 40 * rays)
    data[i + 2] = 24 + 219 * max(0, 1 - r * 3)
    data[i + 3] = 255 * min(1, (2.2 * max(0, 1 - r) ** 4 + rays * (1 - length) ** 2) * max(0, min(1, (1 - length) * 6)))
  }
  const t = new T.DataTexture(data, n, n)
  t.magFilter = t.minFilter = T.LinearFilter
  t.needsUpdate = true
  return new T.Sprite(new T.SpriteMaterial({
    map: t, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false
  }))
}

export function createViewmodel() {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(53, 16 / 9, .018, 4)
  const rig = new T.Group()
  scene.add(rig)
  const { dot, arm } = workshop(rig)
  const flash = burst()
  flash.position.set(0, -.14, -1.079)
  rig.add(flash)
  scene.add(new T.HemisphereLight(0xe6eeff, 0x938474, 1.27))
  function key(color, intensity, x, y, z) {
    const light = new T.DirectionalLight(color, intensity)
    light.position.set(x, y, z)
    scene.add(light)
    return light
  }
  key(0xffdcad, 2.7, -4, 4, -3)
  key(0xbbdcff, 1.65, 2, 3, .6)
  key(0xc7ddff, .6, -1, .3, 1.6)
  const hot = key(0xff8735, 0, .2, .3, -1)

  function update(dt, {
    aspect = 16 / 9, aim = 0, kick = 0, reload = 0, run = 0,
    phase = 0, move = 0, swayX = 0, swayY = 0, time = 0
  } = {}) {
    if (camera.aspect !== aspect) {
      camera.aspect = aspect
      camera.updateProjectionMatrix()
    }
    const hip = 1 - aim
    const stamina = run * hip
    const narrow = clamp((1.36 - aspect) * .74, 0, .68)
    const lower = smoothstep(reload, 0, .24) * (1 - smoothstep(reload, .67, 1))
    const snap = sin(smoothstep(reload, .52, .74) * PI)
    const reach = smoothstep(reload, .03, .29) * (1 - smoothstep(reload, .6, .86))
    const arc = sin(reach * PI)
    arm.position.set(-.102 * arc - .041 * reach, -.244 * reach + .065 * snap, .154 * reach)
    arm.rotation.set(-.144 * reach, .056 * arc, .296 * reach)
    const drift = sin(phase) * move * hip
    const step = cos(phase * 2) * move * hip
    const breath = sin(time * 1.85) * hip
    const slide = swayX * hip, lift = swayY * hip
    const recoil = kick * (.64 + .36 * hip)
    rig.rotation.order = 'YXZ'
    rig.position.set(
      hip * .244 * (1 - narrow) + drift * (.008 + .025 * stamina) - .009 * slide + .014 * lower,
      -.16 * hip - .047 * stamina + step * (.005 + .013 * stamina) + .0022 * breath + .006 * lift -
      .061 * lower + .018 * snap + recoil * .004,
      -.112 * hip + recoil * .037 - .038 * lower - .024 * stamina - .05 * narrow * hip
    )
    rig.rotation.set(
      .152 * hip + recoil * .035 - .042 * lift + .006 * step + .002 * breath -
      .164 * stamina + .196 * lower - .055 * snap,
      .19 * hip * (1 - narrow) + .032 * slide + .009 * drift + .45 * stamina - .106 * lower,
      .074 * hip + .024 * drift - .05 * slide + .011 * recoil + .48 * stamina + .93 * lower
    )
    dot.material.uniforms.strength.value = clamp(1 - lower * 3 - stamina * 3, 0, 1)
    flash.visible = kick > .57
    if (flash.visible) {
      flash.material.opacity = min(1, (kick - .57) * 3.4)
      flash.material.rotation = time * 139
      flash.scale.setScalar(.44 + .13 * sin(time * 188))
    }
    hot.intensity = 8 * smoothstep(kick, .36, .95)
  }
  update(0)
  return { scene, camera, update }
}
