import * as T from 'three'
import type { Wood } from './wood'
import { Batch, vec, rgb, tau, seedRng, type Section } from './grove/batch'
import { addChicks } from './chicks'
import { nest } from './guard'
import { floorAt, smooth } from './terrain'

const point = vec,
  rand = seedRng(774),
  { sin, cos } = Math
function mesh(b: Batch, mat?: T.Material) {
  const geometry = b.geom()
  if (!mat) geometry.computeVertexNormals()
  const m = new T.Mesh(
    geometry,
    mat ?? new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.84 }),
  )
  m.castShadow = m.receiveShadow = true
  return m
}
export async function createNest(scene: T.Scene, solid: Wood) {
  const base = new T.Group()
  base.name = '榕樹上的育雛巢'
  base.position.copy(nest)
  scene.add(base)
  const bounce = new T.PointLight(0xffecd4, 3.45, 2.8, 2)
  bounce.position.set(0.81, 0.91, 0.57)
  base.add(bounce)
  const bark = new Batch(),
    weave = new Batch()
  bark.curved = true
  bark.solid = (rings, flute) => solid.add(rings, flute, nest)
  const barkColor = rgb(0xdeccba)
  bark.sweep(
    [
      [point(-3, -1.69, -0.4), 0.286],
      [point(-2.24, -0.83, -0.34), 0.203],
      [point(-1.25, -0.55, -0.16), 0.156],
      [point(-0.58, -0.23, -0.105), 0.124],
      [point(-0.14, -0.229, -0.023), 0.094],
      [point(0.18, -0.137, -0.04), 0.084],
      [point(0.34, -0.049, -0.07), 0.057],
      [point(0.65, -0.105, -0.095), 0.039],
      [point(1.08, -0.097, -0.31), 0.013],
      [point(1.26, -0.079, -0.39), 0.001],
    ],
    18,
    barkColor,
    0.052,
  )
  bark.sweep(
    [
      [point(-0.72, -0.273, -0.116), 0.061],
      [point(-0.39, -0.19, 0.128), 0.072],
      [point(-0.04, -0.189, 0.171), 0.048],
      [point(0.199, -0.123, 0.112), 0.036],
      [point(0.399, -0.157, 0.196), 0.021],
      [point(0.496, -0.146, 0.19), 0.001],
    ],
    12,
    barkColor,
    0.067,
  )
  for (const s of [-1, 1])
    bark.sweep(
      [
        [point(-0.54, -0.23, -0.12), 0.073],
        [point(-0.31, -0.127, -0.21), 0.045],
        [point(-0.12, -0.062, -0.36), 0.026],
        [point(0.11 + s * 0.35, 0.022, -0.5), 0.008],
        [point(0.07 + s * 0.43, 0.032, -0.66), 0.001],
      ],
      10,
      barkColor,
      0.045,
    )
  const [map, normalMap] = await Promise.all(
    ['camphor-diff', 'camphor-nor_gl'].map((n) =>
      new T.TextureLoader().loadAsync('./park/' + n + '.webp'),
    ),
  )
  for (const m of [map, normalMap]) {
    m.wrapS = m.wrapT = T.RepeatWrapping
    m.anisotropy = 4
    m.repeat.set(0.86, 2.04)
  }
  map.colorSpace = T.SRGBColorSpace
  base.add(
    mesh(
      bark,
      new T.MeshStandardMaterial({
        map,
        normalMap,
        normalScale: new T.Vector2(0.91, 0.91),
        vertexColors: true,
        roughness: 0.89,
      }),
    ),
  )
  // A lined cup. Keep the sweep's longitudinal direction consistent near the lip.
  weave.sweep(
    [
      [point(0, -0.191, 0), 0.08],
      [point(0, -0.161, 0), 0.155],
      [point(0, -0.084, 0), 0.178],
      [point(0, -0.016, 0), 0.192],
    ],
    35,
    rgb(0x372b25),
  )
  weave.sweep(
    [
      [point(0, -0.076, 0), 0.00001],
      [point(0, -0.048, 0), 0.092],
      [point(0, -0.018, 0), 0.142],
      [point(0, -0.009, 0), 0.187],
    ],
    35,
    rgb(0x38271e),
  )
  const wood = [0x795135, 0xa98251, 0x6b402a, 0x84603f, 0x563b28, 0xbca075, 0x544125]
  // Three courses of bent sticks, an inner grass lining, and short crossing ties.
  for (let i = 0; i < 480; i++) {
    const lining = i < 122,
      t = rand(),
      baseR = lining ? 0.157 + t * 0.035 : 0.123 + 0.09 * Math.sqrt(t)
    const a = rand() * tau,
      span = 0.73 + rand() * 2.04
    const thickness = lining ? 0.00085 + rand() * 0.0015 : 0.0015 + rand() ** 2 * 0.0046
    const nodes: Section[] = []
    for (let j = 0; j <= 14; j++) {
      const w = j / 14,
        theta = a + span * w,
        end = Math.pow(Math.abs(2 * w - 1), 9)
      const r =
        baseR +
        0.006 * sin(theta * 7 + i) +
        0.006 * rand() +
        end * (lining ? 0.002 : rand() * 0.056)
      const y =
        (lining ? -0.038 + 0.049 * t : -0.179 + 0.177 * t) +
        0.02 * sin(3.7 * theta + i) +
        0.008 * rand() +
        end * (rand() - 0.54) * 0.043
      nodes.push([
        point(r * cos(theta), y, r * sin(theta)),
        thickness * (1 - 0.48 * end),
        0.63 + 0.35 * rand(),
      ])
    }
    weave.sweep(nodes, 5, rgb(wood[i % wood.length], lining ? 1.36 : 1))
  }
  for (let j = 0; j < 380; j++) {
    const a = rand() * tau,
      r = 0.147 * Math.sqrt(rand()),
      h = -0.046 + 0.034 * (r / 0.147) ** 2 + rand() * 0.009
    const p = point(r * cos(a), h, r * sin(a)),
      blade = 0.018 + rand() * 0.05
    weave.sweep(
      [
        [p.clone().add(point(-blade * sin(a), rand() * 0.014, blade * cos(a))), 0.0001],
        [p, 0.002],
        [p.clone().add(point(blade * sin(a), rand() * 0.022, -blade * cos(a))), 0.0005],
      ],
      3,
      rgb(wood[j % wood.length], 0.32 + r * 3),
    )
  }
  // Reed fibres, thready rootlets and little dark flecks break up the woven rim.
  for (let i = 0; i < 1070; i++) {
    const a = rand() * tau,
      r = 0.139 + rand() * 0.055,
      bright = rand()
    const col = rgb(wood[i % wood.length], (0.72 + 0.94 * bright) * smooth(0.098, 0.179, r))
    const length = 0.024 + rand() * 0.086,
      h = -0.012 + (r - 0.15) * 0.32 + rand() * 0.005
    const lean = (rand() - 0.48) * 0.018
    const nodes: Section[] = []
    for (let j = 0; j < 6; j++) {
      const f = j / 5,
        w = a + (length * f) / r
      const t = r + lean * f + 0.003 * sin(w * 21 + i)
      const y = h + f * 0.004 + Math.sin(13 * w + 1.4 * i) * 0.009 + 0.0016 * rand()
      nodes.push([
        point(t * cos(w), y, t * sin(w)),
        (0.00014 + 0.0006 * bright) * (1.06 - f),
        0.8 + rand() * 0.53,
      ])
    }
    weave.sweep(nodes, 3, col, 0.14)
  }
  const woven = mesh(weave)
  const material = woven.material as T.MeshStandardMaterial
  material.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 twig;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n twig=position;')
    s.fragmentShader =
      'varying vec3 twig;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
       float fibre=sin(4180.*twig.y+23.*sin(168.*twig.x)-91.*twig.z);
       float strand=sin(213.*twig.y+5.*sin(328.*twig.z)+114.*twig.x);
       float under=smoothstep(-.145,.013,twig.y);
       diffuseColor.rgb*=.64+.24*under+.094*fibre+.13*strand;`,
      )
  }
  const detail = new T.LOD()
  detail.addLevel(woven, 0)
  const silhouette = new T.Mesh(
    new T.CylinderGeometry(0.2, 0.107, 0.164, 16),
    new T.MeshStandardMaterial({ color: 0x583c22, roughness: 1 }),
  )
  silhouette.position.y = -0.085
  detail.addLevel(silhouette, 13)
  base.add(detail)
  const family = addChicks(base)
  return (time: number, disturb: number) => {
    bounce.intensity = 3.46 + 0.22 * sin(0.9 * time) + 0.14 * sin(2.83 * time + 0.6)
    family(time, disturb)
  }
}
export function shadow(scene: T.Scene) {
  const tex = document.createElement('canvas')
  tex.width = tex.height = 128
  const g = tex.getContext('2d')!,
    grad = g.createRadialGradient(64, 64, 0, 64, 64, 63)
  grad.addColorStop(0, '#141011b3')
  grad.addColorStop(0.56, '#17120b56')
  grad.addColorStop(1, '#0c090000')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  const m = new T.Mesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      transparent: true,
      map: new T.CanvasTexture(tex),
      depthWrite: false,
    }),
  )
  scene.add(m)
  return (p: T.Vector3, air: boolean) => {
    const floor = floorAt(p.x, p.z),
      d = p.y - floor
    m.visible = d < 3.2
    m.material.opacity = 0.8 * (1 - smooth(0.1, 3.2, d))
    m.position.set(p.x, floor + 0.012, p.z)
    const width = air ? 0.72 : 0.33
    m.scale.set(width + d * 0.15, 1, 0.44 + d * 0.12)
  }
}
