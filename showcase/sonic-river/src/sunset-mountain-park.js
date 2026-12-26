import * as T from 'three'
import { landscapeBatch } from './sunset-geology.js'
import { PI, tau, Surface, paint, vec, polar, rng } from './bank-geometry.js'

const observatory = { x: -63, s: 9995, y: 158, radius: 26 }
const lodge = { x: -39, s: 9136, y: 105, radius: 19 }
const springs = [
  [-26, 9242, 106], [32, 9300, 118], [-33, 9382, 123], [27, 9490, 122],
  [4, 9548, 132], [35, 9626, 123], [-14, 9689, 129], [10, 9740, 128],
  [34, 9860, 134], [-31, 9918, 139]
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
        float width = 7. + t * 26.;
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
        gl_FragColor = vec4(1.,.94,.88,texture2D(mist,v).a * weight * .17);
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

// Interlocking basalt columns flank the falls. Each stream leaves the lip
// horizontally and accelerates downwards. UVs use flight time so the bright
// streaks accelerate with the water, without updating a mesh each frame.
function ravine(scene, geology, time) {
  const group = new T.Group(), random = rng(4362), slabs = [], thickets = []
  const falls = new Surface(), normal = vec(0, 0, 1), up = vec(0, 1, 0)
  const { lite } = geology
  for (let i = -8; i <= 8; i++) {
    const x = -47 + i*3.4, h = 124 - Math.abs(i)*1.44 + random()*8
    const s = 8961 - 1.7*Math.abs(i) + random()*6
    for (let j = 0; j < 4; j++) {
      const width = 3.7 + random()*3.2
      slabs.push({ x, y: h - 15 - j*20, s: s - j*1.25, size: width, depth: 8 + random()*4, height: 15,
        yaw: random()*.75, tint: new T.Color(0x909991).multiplyScalar(.63 + random()*.57) })
      if (Math.abs(i) >= 3) thickets.push({ x, s: s - 6 - 1.6*j, y: h - j*20 - 3, size: 1.1,
        height: .34 + .48*random(), depth: 1, yaw: i+j, tint: new T.Color(0xd6dbaf) })
    }
  }
  landscapeBatch(group, geology.ledge, slabs)
  landscapeBatch(group, geology.forest, thickets)
  const steps = lite ? 14 : 26
  for (let j = 0; j < (lite ? 8 : 13); j++) {
    const offset = (random() - .5)*14
    const width = .52 + random()**2*1.92
    const tint = new T.Color(0xc0e0e1).lerp(new T.Color(0xfff9ef), random())
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const z = -8966 + 35*t + 1.7*Math.sin(t*4 + j)
      const y = 125.5 - 95*t*t + .27*Math.cos(j*1.8)
      for (const side of [-1, 1]) {
        const x = -47 + offset*(.82 + t*.54) + side*width*(.79 + t*t) + t*Math.sin(j + t*10)
        falls.vertex(vec(x, y, z), normal, tint, side*.5 + .5, t + j)
      }
      const k = falls.positions.length/3
      if (i > 0) falls.faces.push(k-4,k-3,k-1, k-4,k-1,k-2)
    }
  }
  const spray = new T.ShaderMaterial({
    side: T.DoubleSide, transparent: true, depthWrite: false, vertexColors: true,
    uniforms: { time, grain: { value: geology.terrain.map } },
    vertexShader: `
      varying vec2 stream;
      varying vec3 water;
      void main(){
        stream = uv;
        water = color;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D grain;
      uniform float time;
      varying vec2 stream;
      varying vec3 water;
      void main(){
        vec2 flow = stream * vec2(.45,1.9) - vec2(0., time*.42);
        float streak = texture2D(grain,flow).g + texture2D(grain,flow*vec2(1.8,.38)).r;
        float edge = smoothstep(0.,.32,min(stream.x,1.-stream.x));
        float air = smoothstep(.05,.75,fract(stream.y));
        gl_FragColor = vec4(water*(.58 + .44*air + streak),edge*min(.91,.15 + streak*.88));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  group.add(new T.Mesh(falls.geometry(), spray))
  group.add(vapour([{ x: -48, s: 8931, y: 32 }, { x: -40, s: 8938, y: 33 }], time))
  const pool = new Surface()
  for (let i = 0; i <= 36; i++) {
    const a = tau*i/36
    pool.vertex(vec(-47, 36, -8932), up, new T.Color(0xbbe2cc), 0, 0)
    pool.vertex(vec(-47 + Math.cos(a)*21, 36, -8932 + Math.sin(a)*33), up, new T.Color(0x153a3c), 0, 0)
    if (i) pool.faces.push(i*2, i*2+1, i*2-1)
  }
  group.add(new T.Mesh(pool.geometry(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .18 })))
  scene.add(group)
  return group
}

export function geothermalPark(scene, course, rock, time, geology) {
  const falls = ravine(scene, geology, time)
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
  return d => {
    falls.visible = d > 8330 && d < 9030
    group.visible = d > 8360 && d < 10166
  }
}
