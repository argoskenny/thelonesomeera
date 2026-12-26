import * as T from 'three'
import { surface, microFinish } from './surfaces.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { yaw, random } from './route.js'
import { housingMaterials, glazing, windowBay, laundry, condenser } from './housing.js'

const pot = new T.CylinderGeometry(.5, .375, 1, 14)
const rim = new T.CylinderGeometry(.5, .5, 1, 14)

function groundShade() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#181816'
  for (let border = 1; border < 25; border++) {
    ctx.globalAlpha = .045
    ctx.fillRect(border, border, 128 - border * 2, 128 - border * 2)
  }
  return new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas), transparent: true,
    depthWrite: false, opacity: .81, side: T.DoubleSide, forceSinglePass: true,
  })
}

export function streetMaterials(concrete) {
  const loader = new T.TextureLoader()
  const image = (name, light, roughness) => {
    const map = loader.load('./buildings/' + name + '.webp')
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    return new T.MeshStandardMaterial({
      vertexColors: true, ...microFinish(.18), map, emissiveMap: map, emissive: 0xfff4df,
      emissiveIntensity: light, metalness: .035, roughness,
    })
  }
  const cladding = image('ceramic', 0, .73)
  Object.assign(cladding, surface('concrete', .21))
  cladding.vertexColors = false
  cladding.map.wrapS = cladding.map.wrapT = T.RepeatWrapping
  cladding.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
      #include <uv_vertex>
      #ifdef USE_INSTANCING
        vec3 span = vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vec3 metric = position * span;
        vec2 face = abs(normal.x) > .8 ? metric.zy : (abs(normal.z) > .8 ? metric.xy : metric.xz);
        vMapUv = face * .33 + vec2(fract(instanceMatrix[3].x * .174), -.165 * span.y);
        vNormalMapUv = vRoughnessMapUv = vMapUv;
      #endif
    `)
  }
  return {
    ...housingMaterials(cladding, concrete),
    day: glazing(image('day', .037, .44)), apartments: glazing(image('facades', .084, .47)),
    market: image('market', .305, .58),
    linen: new T.MeshStandardMaterial({vertexColors:true, ...microFinish(.16), roughness:.91, side:T.DoubleSide}),
    interiors: image('shops', .236, .69), cladding,
    contact: groundShade(), parking: [],
  }
}

// Crop a single storey, leaving guard texels between floors at oblique angles.
// Eaves darken the top edge. Projecting balconies, awnings and cages are geometry.
function bay(batch, material, a, c, h, rect, tint, shade) {
  const [x, y, right, bottom] = rect
  const top = new T.Vector3(0, h, 0)
  batch.face(material, a, c, c.clone().add(top), a.clone().add(top), tint,
    (right - x) / 1536, (bottom - y) / 1024, 1 - bottom / 1024, tint, x / 1536)
  const {colors} = batch.surfaces.get(material)
  for (let i = colors.length - 6; i < colors.length; i++) colors[i] *= shade
}

export function frontage(b, detail, at, box, s, side, width, floors, shop, balcony) {
  const rng = random(Math.round(s * 83483) ^ (side * 324721))
  const m = b.m
  const style = Math.floor(rng() * 12)
  const column = style % 4
  const left = column * 384
  const west = style < 4
  const tone = [0xe2dfd7, 0xe2d1c2, 0xe2e7dd, 0xe1d9dc, 0xd0dfde, 0xede2d0][Math.floor(rng() * 6)]
  const vertical = (mat, x, y, z, length, h, rect, tint = tone, shade = .71) => {
    bay(b, mat, at(x, y, z + side * length / 2), at(x, y, z - side * length / 2), h, rect, tint, shade)
  }
  const ledge = (x, y, z, w, h, d, colour) => box(x, y, z, w, h, d, colour, m.paint, true)
  const shade = (x, z, w, d) => {
    const corner = (k, l) => at(x + k * w / 2, .211, z + l * d / 2)
    b.face(m.contact, corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1), 0xffffff)
  }
  shade(-.861, 0, shop >= 0 ? 3.3 : 2.613, width + 1.426)
  const planter = (x, y, z, size) => {
    const terra = rng() > .5 ? 0x995138 : 0x696756
    const plant = rng() > .5 ? m.plants.ground.herb : m.plants.ground.scrub
    const angle = rng() * Math.PI * 2
    const height = (.7 + rng() * .39) * size
    const width = (.54 + rng() * .22) * size
    const ring = (h, diameter, depth, colour, shape) => box(x, y + size * h, z,
      size * diameter, size * depth, size * diameter, colour, m.paint, true, 0, 0, shape)
    ring(.156, .432, .312, terra, pot)
    ring(.305, .46, .061, terra, rim)
    ring(.336, .407, .007, 0x3b2e24, rim)
    detail.instance(plant, m.plants.leaf, 0xf2ffdb, at(x, y + .338 * size, z),
      new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), angle),
      new T.Vector3(width, height, width), false)
  }

  // A tiled party wall has real return windows on both ends of the house.
  function sideWindow(x, y, k) {
    const col = (column * 384) + (x < 2 ? 10 : 190)
    const p = d => at(x - d * k * side, y - .671, k * (width / 2 + .071))
    bay(b, m.day, p(-.632), p(.632), 1.34, [col, 61, col + 162, 178], tone, .69)
    const z = k * (width / 2 + .117)
    for (const d of [-1, 1]) ledge(x + d * .635, y, z, .068, 1.399, .13, 0xaaa89a)
    ledge(x, y - .723, z, 1.534, .097, .238, 0x9c9b90)
    ledge(x, y + .319, z, 1.277, .045, .061, 0xa09e96)
    if (style % 2 && x < 2) {
      for (let i = -4; i <= 4; i++) ledge(x + i * .139, y, z + k * .102, .021, 1.414, .022, 0x7f8179)
      for (const d of [-1, 1]) ledge(x, y + d * .564, z + k * .102, 1.341, .034, .039, 0x999c98)
    }
  }

  // The arcade behind the fascia has separate structural piers and shop interiors.
  if (shop >= 0) {
    const item = [0, 2, 2, 3, 4, 0, 5, 2][shop]
    const alt = shop === 2 || shop === 5 || shop === 7
    const start = (item % 4) * 384, y = item >= 4 ? 512 : 0
    const interior = alt ? [start + 9, 793, start + 374, 1015] : [start + 8, y + 5, start + 373, y + 501]
    const market = [[802,477,1491,664], [807,766,1504,1010], [17,441,760,666], null,
      [28,111,719,332], null, [789,112,1509,335], null][shop]
    vertical(market ? m.market : alt ? m.day : m.interiors, -.224, .186, -width * .099,
      width * .67, 2.423, market || interior, 0xc4beba, .619)
    for (const d of [-1, 1]) ledge(-.286, 1.389, (-.099 + d * .327) * width, .192, 2.422, .09, 0x51524b)
    if (shop === 6 || shop === 5) {
      for (const d of [-1, 1]) {
        ledge(-.263, 1.217, (-.099 + d * .087) * width, .066, 2.123, .053, 0xb1afa5)
        ledge(-.331, 1.194, (-.099 + d * .065) * width, .034, .524, .034, 0xb1afa5)
      }
    }
    vertical(m.day, -.225, .186, width * .337, width * .176, 2.39, [431, 802, 557, 1011], 0x937e69, .431)
    ledge(-.761, 2.437, 0, .118, .071, 1.618, 0xece7d6)
    for (const k of [-1, 1]) {
      ledge(-.684, 2.586, k * width * .362, .859, .059, .067, 0x524e49)
      ledge(-.863, 1.261, k * width * .312, .207, .758, .416, 0xaea69b)
    }
    if (rng() < .49) {
      for (let q = 0; q < 3; q++) {
        ledge(-.913, .579, .26 * width - q * .526, .327, .082, .327, 0xc53623)
        for (const k of [-1, 1]) ledge(-.913, .347, .26 * width - q * .526 + k * .126, .264, .383, .042, 0x9a271b)
      }
    }
  } else {
    const col = (column % 2) * 384
    vertical(m.day, -.231, .179, width * .3, width * .172, 2.319, [col + 194, 784, col + 332, 1013], 0x736959, .56)
  }

  const trimmed = width - .462
  const sequence = [3, 2, 1, 0, 1, 2]
  const tenant = random(Math.round(s * 7473) ^ 0x541bc)
  for (let j = 1; j < floors; j++) {
    const y = 3.31 * j
    if (west) {
      const bounds = [6, 205, 396, 545, 717, 887, 1010]
      const band = (style + j + Math.floor(rng() * 3)) % 5
      vertical(m.apartments, -.045, y - .065, 0, trimmed, 3.194,
        [left + 7, bounds[band], left + 376, bounds[band + 1]], tone, .804)
    } else {
      const bounds = [3, 226, 453, 688]
      const band = sequence[(style + j) % 6] % 3
      vertical(m.day, -.045, y - .065, 0, trimmed, 3.194,
        [left + 7, bounds[band], left + 377, bounds[band + 1]], tone, .819)
    }
    windowBay(m, detail, at, box, y, width, style, balcony, j)
    const clothes = balcony && tenant() < .56
    if (clothes) laundry(m, detail, at, box, y, width, tenant)
    if (balcony && rng() < .78) {
      for (let n = 0; n < 3; n++) planter(-.613, y + .687, width * .237 - n * .572, .742 + .43 * rng())
    }
    if (rng() < .52) {
      const z = (rng() < .5 || clothes ? 1 : -1) * width * .293
      const h = y + (balcony ? 1.956 : .637)
      condenser(m, detail, at, box, h, z)
    }
  }
  for (const k of [-1, 1]) {
    const z = k * (width * .5 - .138)
    const pipe = (h, x) => at(x, h, z)
    const height = 3.31 * floors
    detail.beam(pipe(.31,-.385),pipe(height,-.385),.096,.096,0x87837a,m.paint,true,false)
    detail.beam(pipe(.31,-.385),pipe(.142,-.617),.098,.098,0x777569,m.paint,true,false)
    for (let i = 0; i < floors; i++) ledge(-.371, .465 + i * 3.31, z, .154, .069, .135, 0x63635a)
    for (let i = 0; i < 1 + rng() * 3; i++) {
      planter(-1.549 + rng() * .527, .18, z - k * (.217 + .502 * i), .626 + rng() * .837)
    }
  }
  if (shop >= 0 || rng() < .5) {
    const count = 1 + (shop === 2 ? 2 : Number(rng() > .6))
    for (let j = 0; j < count; j++) {
      const z = (j - (count - 1) * .5) * 1.096
      m.parking.push({s, position: at(-1.605, .211, z), angle: yaw(s) + side * (.781 + rng() * .635)})
    }
  }
  return sideWindow
}

// The mobile mesh contains many tiny fasteners. Remove sub-pixel components,
// combine the opaque parts once, and instance only bikes close to the camera.
export function parkedScooters(scene, parking) {
  const step = new T.Object3D()
  let bikes, lastCell
  new GLTFLoader().load('./buildings/scooter.glb', gltf => {
    const bounds = new T.Box3().setFromObject(gltf.scene)
    const center = bounds.getCenter(new T.Vector3())
    const parts = []
    gltf.scene.traverse(o => {
      if (!o.isMesh) return
      const g = o.geometry.clone().applyMatrix4(o.matrixWorld).translate(-center.x, -bounds.min.y, -center.z)
      g.computeBoundingSphere()
      if (g.boundingSphere.radius < .103) return
      g.deleteAttribute('uv')
      const paint = /^0[12]/.test(o.material.name) ? new T.Color(0xbabcbf) : o.material.color
      const colours = new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
      for (let i = 0; i < colours.count; i++) colours.setXYZ(i, paint.r, paint.g, paint.b)
      g.setAttribute('color', colours)
      parts.push(g)
    })
    const mat = new T.MeshStandardMaterial({roughness: .435, ...microFinish(.11), metalness: .24, vertexColors: true})
    bikes = new T.InstancedMesh(mergeGeometries(parts), mat, 7)
    bikes.count = 0
    bikes.castShadow = bikes.receiveShadow = true
    scene.add(bikes)
  })
  return (s, quality) => {
    if (!bikes) return
    const cell = Math.floor(s / 8) * 3 + quality
    if (lastCell === cell) return
    lastCell = cell
    const visible = parking.filter(p => Math.abs(p.s - s) < (quality === 2 ? 84 : 52))
      .sort((a, b) => Math.abs(a.s - s) - Math.abs(b.s - s))
    const count = Math.min(quality === 0 ? 0 : quality === 2 ? 7 : 4, visible.length)
    bikes.visible = count > 0
    bikes.count = count
    if (!count) return
    for (let i = 0; i < count; i++) {
      const bike = visible[i]
      step.position.copy(bike.position)
      step.rotation.set(0, bike.angle, -.068, 'YXZ')
      step.updateMatrix()
      bikes.setMatrixAt(i, step.matrix)
      bikes.setColorAt(i, new T.Color([0xa6afac, 0x698098, 0x93473d, 0x464749, 0xfff1e6][Math.abs(Math.round(bike.s * 7)) % 5]))
    }
    bikes.instanceMatrix.needsUpdate = bikes.instanceColor.needsUpdate = true
    bikes.computeBoundingSphere()
  }
}
