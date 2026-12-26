import * as T from 'three'
import { PI, tau, Surface, paint, vec, polar, rng } from './bank-geometry.js'

const observatory = { x: -63, s: 10380, y: 158, radius: 26 }
const lodge = { x: -39, s: 9136, y: 105, radius: 19 }
const springs = [
  [-26, 9242, 106], [32, 9307, 118], [-33, 9379, 123], [27, 9432, 122],
  [4, 9685, 132], [35, 9787, 123], [-14, 9855, 129], [10, 9912, 128],
  [34, 10238, 134], [-31, 10298, 139]
].map(([x, s, y]) => ({ x, s, y, vent: true, radius: 11 }))
export const clearings = [observatory, lodge, ...springs]
const sides = [-1, 1]

function teaHouse(s) {
  const { x, y, s: d } = lodge
  const brick = 0xa95f42, wood = 0x603629, charcoal = 0x3f4c51
  const p = (u, h, z) => vec(x + u, y + h, -d + z)
  s.block(x, y - .82, -d, 26, 3.64, 17, 0x79756e)
  s.block(x, y + 4.44, -d, 20, 6.9, 12, brick)
  s.block(x, y + 1.04, -d, 25, .54, 16, wood)
  for (const side of sides) {
    for (let i = -4; i <= 4; i++) {
      s.block(x + 2.2 * i, y + 4, -d + side * 7.47, .26, 5.75, .26, wood)
      s.block(x + 2.2 * i, y + 3.82, -d + side * 6.04, 1.9, 3.8, .16, 0xcfa473)
      s.block(x + 2.2 * i, y + 3.82, -d + side * 6.15, .087, 3.8, .18, wood)
    }
    for (let i = -2; i <= 2; i++) {
      s.block(x + side * 10.02, y + 3.82, -d + i * 2.19, .17, 3.8, 1.91, 0xcebda5)
      s.block(x + side * 11.7, y + 4, -d + i * 3.1, .28, 5.83, .28, wood)
    }
    const slope = (u, v) => p(u * (9 + 5 * v), 6.5 + 4 * (1 - v) ** 1.7 + u ** 6 * .79, side * 9.7 * v)
    for (let i = 0; i < 68; i++) {
      const u = i / 34 - 1
      const tile = []
      for (let j = 0; j <= 6; j++) {
        const v = j / 6
        tile.push(slope(u, v))
        if (!j) continue
        s.quad(slope(u, v), slope(u + 1 / 34, v), slope(u + 1 / 34, v - 1 / 6), slope(u, v - 1 / 6), charcoal)
      }
      s.tube(tile, .085, 0x72848a, 5)
    }
    for (const dir of sides) {
      s.quad(p(dir * 9, 11.25, 0), p(dir * 14, 7.26, side * 9.7),
        p(dir * 10, 6.1, side * 6), p(dir * 10, 6.1, 0), wood)
    }
  }
  s.tube([p(-10,11.36,0), p(-7,10.68,0), p(0,10.6,0), p(7,10.68,0), p(10,11.36,0)], .3, charcoal, 9)
}

function weatherStation(group, s, lit) {
  const { x, s: d, y } = observatory
  const p = (h, u = 0, z = 0) => vec(x + u, y + h, -d + z)
  const white = 0xe3e2d6, gray = 0x70808c
  s.block(x, y - 1.5, -d, 28, 3.46, 25, gray)
  s.tube([p(0), p(1.7), p(3.3), p(11), p(13), p(17), p(18)],
    [9.5, 9.5, 7.3, 7.3, 10, 10, 6.5], white, 40)
  for (const [h, width, radius, tint] of [[8, .7, 7.47, gray], [12.8, .39, 10.5, gray], [13.45, 2.7, 10.06, 0x314c58], [16.6, .51, 10.38, gray]]) {
    s.tube([p(h), p(h + width)], radius, tint, 40)
  }
  for (let k = 0; k < 40; k++) {
    const v = polar(k * tau / 40, 10.08)
    s.tube([v.clone().add(p(13)), v.clone().add(p(16.76))], .1, white, 5)
  }
  // Triangular composite radome panels over a circular observation deck.
  const hull = new T.IcosahedronGeometry(9.4, 5)
  const shell = new T.Mesh(hull, new T.MeshStandardMaterial({ color: 0xf6f8f2, roughness: .5, flatShading: true }))
  shell.position.copy(p(24.6))
  const seams = new T.LineSegments(new T.WireframeGeometry(hull),
    new T.LineBasicMaterial({ color: 0x596068, transparent: true, opacity: .36 }))
  seams.scale.setScalar(1.001)
  shell.add(seams)
  group.add(shell)

  const leg = (i, h) => p(h, 14, 6).add(polar(tau * i / 3, 2.37 - h * .036))
  for (let level = 0; level < 11; level++) {
    const h = level * 4, tint = level % 2 ? 0xe05431 : white
    for (let i = 0; i < 3; i++) {
      s.tube([leg(i,h),leg(i,h + 4)], .18, tint, 7)
      s.tube([leg(i,h),leg(i + 1,h),leg(i,h + 4)], .11, tint, 6)
    }
  }
  s.tube([p(39,14,6), p(50,14,6)], .16, gray, 8)
  lit.tube([p(50,14,6), p(50.5,14,6)], .25, new T.Color(3.6,.093,.02), 10)
}

// Each fumarole is an irregular ring with pale sulphur deposits on the
// inside and a nearly black, recessed centre.
function fumarole(surface, site) {
  const { x, s, y } = site
  const rows = [[8, -.97, 0x77736c], [6.3, .83, 0x9d9279], [4, 1.73, 0xc2b264],
    [3.2, 2.18, 0xf0d85b], [2.62, 2.02, 0xeab642], [1.6, .45, 0x5e5144], [0, .34, 0x302723]]
  for (let j = 0; j < rows.length; j++) {
    for (let i = 0; i <= 36; i++) {
      const a = i * tau / 36
      const [r, h, color] = rows[j]
      const radius = r * (1 + .17 * Math.sin(3 * a + s) + .106 * Math.cos(11 * a + j * .22))
      const p = vec(x + Math.cos(a) * radius, y + h + .05 * r * Math.sin(a * 9 + j * 5), -s + Math.sin(a) * radius * .71)
      const n = surface.positions.length / 3
      surface.vertex(p, vec(0, 1, 0), new T.Color(color), p.x / 4, p.z / 4)
      if (i && j) surface.faces.push(n - 38, n - 37, n, n - 38, n, n - 1)
    }
  }
}

function vapour(sites, time) {
  const random = rng(3360), count = sites.length * 16
  const mist = paint(128, 128, ctx => {
    for (let i = 0; i < 92; i++) {
      const a = random() * tau, distance = random() * 34
      const x = 64 + Math.cos(a) * distance, y = 64 + Math.sin(a) * distance
      const fade = ctx.createRadialGradient(x, y, 0, x, y, 7 + random() * 21)
      fade.addColorStop(0, '#ffffff45')
      fade.addColorStop(1, '#ffffff00')
      ctx.fillStyle = fade
      ctx.fillRect(0, 0, 128, 128)
    }
  })
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { time, mist: { value: mist } },
    vertexShader: `
      uniform float time;
      varying vec2 v;
      varying float weight;
      void main() {
        vec3 base = instanceMatrix[3].xyz;
        float seed = instanceMatrix[0].x;
        float t = fract(seed + time * (.14 + .036 * sin(seed * 8.)));
        float width = 8. + t * 30.;
        vec3 p = base + vec3(-9. * t * t + sin(seed * 9. + t * 3.) * t * 4., 25. * t, cos(seed * 4.) * 3. * t);
        vec4 eye = modelViewMatrix * vec4(p, 1.);
        eye.xy += position.xy * width;
        weight = smoothstep(0., .15, t) * (1. - smoothstep(.32, 1., t)) * (1. - smoothstep(125., 650., -eye.z));
        v = uv;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      varying vec2 v;
      varying float weight;
      uniform sampler2D mist;
      void main() {
        gl_FragColor = vec4(1.42,1.18,.95,texture2D(mist,v).a * weight * .34);
      }`
  })
  const cloud = new T.InstancedMesh(new T.PlaneGeometry(1,1), material, count)
  const matrix = new T.Matrix4()
  let i = 0
  for (const { x, s, y } of sites) {
    for (let j = 0; j < 16; j++) {
      matrix.makeScale((j + random()) / 16, 1, 1).setPosition(x + random() - .5, y + 1.75, -s + random() - .5)
      cloud.setMatrixAt(i++, matrix)
    }
  }
  return cloud
}

export function geothermalPark(scene, course, rock, time) {
  const group = new T.Group()
  const building = new Surface(), light = new Surface(), ground = new Surface()
  const clear = site => course.clearance(site.x, -site.s, site.radius + 2, Infinity)
  if (clear(lodge)) teaHouse(building)
  if (clear(observatory)) weatherStation(group, building, light)
  const sites = springs.filter(clear)
  for (const site of sites) fumarole(ground, site)
  const vents = ground.geometry()
  vents.computeVertexNormals()
  group.add(new T.Mesh(vents, rock))
  group.add(new T.Mesh(building.geometry(), new T.MeshStandardMaterial({
    roughness: .62, metalness: .14, vertexColors: true, side: T.DoubleSide
  })))
  group.add(new T.Mesh(light.geometry(), new T.MeshBasicMaterial({ vertexColors: true })))
  group.add(vapour(sites, time))
  scene.add(group)
  return d => { group.visible = d > 8170 && d < 10500 }
}
