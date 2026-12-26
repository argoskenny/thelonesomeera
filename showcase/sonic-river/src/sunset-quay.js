import * as T from 'three'
import { paint, polar, rng, Surface, tau, vec } from './bank-geometry.js'
import { createCourts } from './bank-sports.js'
import { swell, tide } from './sunset-coast-sea.js'

const granite = 0xa69d89, ivory = 0xffefcf, terracotta = 0xb65937, pine = 0x34665b
const blue = 0x207998, navy = 0x224253, gold = 0xffb437, silver = 0xadaea7, timber = 0x9e613b
const step = T.MathUtils.smoothstep
const point = (x, y, s) => vec(x, y, -s)
const levee = s => 4 * step(s, 1250, 1505) * (1 - step(s, 1849, 2090))

function merge(group, surface, material) {
  const mesh = new T.Mesh(surface.geometry(), material)
  mesh.receiveShadow = true
  group.add(mesh)
  return mesh
}

function sunsetRiver(root) {
  const material = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, waves: { value: swell() } },
    fog: true,
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec3 point;
      void main(){
        point = (modelMatrix * vec4(position,1.)).xyz;
        vec4 mvPosition = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      varying vec3 point;
      uniform sampler2D waves;
      uniform float time;
      void main(){
        vec2 p = point.xz;
        vec3 a = texture2D(waves,p*vec2(.058,.025)+vec2(-.012,.026)*time).xyz-.5;
        vec3 b = texture2D(waves,p.yx*vec2(.011,.018)+vec2(.004,-.003)*time).xyz-.5;
        vec3 view = normalize(point-cameraPosition);
        vec2 slope = .24 * a.xy + .13 * b.yx;
        vec3 n = normalize(vec3(slope.x,1.,slope.y));
        vec3 ray = reflect(view,n);
        float glint = max(dot(ray,normalize(vec3(.43,.14,-1.))), 0.);
        float fresnel = .31 + .69 * pow(1. - clamp(-dot(view,n),0.,1.),3.);
        vec3 sky = mix(vec3(.37,.33,.47), vec3(1.04,.362,.123),exp(-abs(ray.y)*2.8));
        float side = ray.x < 0. ? -350. : -15.;
        float reach = abs(side-p.x)/max(.015,abs(ray.x));
        vec2 strike = vec2(p.y + reach*ray.z,reach*ray.y-1.55);
        float block = fract(sin(floor(strike.x/31.)*39.4)*141.7);
        float h = (side < -100. ? 22. + 68.*block : 4.) + 5.*b.z;
        vec3 walls = mix(vec3(.11,.083,.076),vec3(.48,.23,.15),block);
        walls *= .68+.32*smoothstep(.18,.48,fract(strike.y*.29));
        sky = mix(walls,sky,smoothstep(h-2.,h+1.,strike.y));
        vec3 water = mix(vec3(.105,.168,.165)*(1.+a.z*.45+b.z*.34),sky,fresnel);
        water += vec3(1.,.5,.16) * (.6*pow(glint,36.) + 6.*pow(glint,730.));
        water *= .54+.46*smoothstep(.1,6.,-15.-p.x);
        gl_FragColor = vec4(water,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  })
  Object.assign(material.uniforms, T.UniformsUtils.clone(T.UniformsLib.fog))
  const water = new T.Mesh(new T.PlaneGeometry(335, 2150).rotateX(-Math.PI / 2), material)
  water.position.set(-182.5, tide, -2325)
  root.add(water)
  return material.uniforms.time
}

// The fountain's individual drops follow ballistic trajectories. Only their
// phases advance, keeping work off the CPU and off the shadow pass.
function fountain(root, out) {
  const rand = rng(2229), drops = [], seeds = []
  for (let j = 0; j < 3180; j++) {
    const central = j < 1480, a = Math.floor(rand() * 24) / 24 * tau + .14 * (rand() - .5)
    const radius = central ? rand() * 7 : 16 + 4 * rand()
    const height = central ? 39 + rand() * 19 : 8 + 7 * rand()
    drops.push(radius * Math.cos(a), height, radius * Math.sin(a))
    seeds.push(rand(), .47 + .53 * rand())
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(drops, 3))
  g.setAttribute('seed', new T.Float32BufferAttribute(seeds, 2))
  const m = new T.ShaderMaterial({
    uniforms: { t: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec2 seed;
      uniform float t;
      varying float alpha;
      void main(){
        float u = fract(seed.x + t / sqrt(position.y*.82));
        vec3 p = position;
        p.xz *= .14+.86*u;
        p.x -= 5.4*u*u;
        p.y *= 4.*u*(1.-u);
        vec4 mv = modelViewMatrix * vec4(p,1.);
        alpha = seed.y * .69 * (1.-u*.45);
        gl_PointSize = clamp(480.*seed.y/max(1.,-mv.z),1.,10.);
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying float alpha;
      void main(){
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(1.,.95,.85,alpha*(1.-smoothstep(.06,.49,d)));
      }`
  })
  const spray = new T.Points(g, m)
  spray.position.set(-94, tide, -1755)
  root.add(spray)
  for (let i = 0; i < 24; i++) {
    const a = i * tau / 24
    out.block(-94 + 3.4 * Math.sin(a), tide + .02, -1755 + 3.4 * Math.cos(a), .91, .43, .97, pine)
  }
  return m.uniforms.t
}

function cityWindows() {
  const random = rng(4840)
  return paint(512, 512, g => {
    g.fillStyle = '#d1c4b5'
    g.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
      const x = i * 32, y = j * 32
      g.fillStyle = '#928479'
      g.fillRect(x, y, 32, 4)
      g.fillStyle = ['#794938', '#4d5256', '#936b59', '#a99c94', '#c09c75'][Math.floor(random() * 5)]
      g.fillRect(x + 4, y + 4, 24, 23)
      g.fillStyle = '#c7b8a6'
      g.fillRect(x + 14, y + 4, 2, 25)
      g.fillStyle = '#675b59'
      g.fillRect(x, y + 24, 30, 2)
    }
  }, true)
}

function skyline(parent, stone) {
  const wall = new Surface(), roof = new Surface(), random = rng(1401)
  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      for (let s = 1274; s < 3380; s += 40) {
        if (random() < .13) continue
        const x = side * (side < 0 ? 415 + row * 59 : 157 + row * 56)
        const z = -s + random() * 5
        const w = 20 + 15 * random(), d = 20 + 12 * random()
        const height = Math.floor(5 + random() ** 2 * (14 + row * 8))
        const top = height * 3.24
        const tint = [0xffedd2, 0xecb8a7, 0xdbdddd, 0xc1cbce][Math.floor(random() * 4)]
        const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => vec(x + a * w / 2, 0, z + b * d / 2))
        for (let i = 0; i < 4; i++) {
          const a = corners[i], b = corners[(i + 1) % 4]
          wall.quad(a, b, vec(b.x, top, b.z), vec(a.x, top, a.z), tint, (i % 2 ? d : w) / 48, height / 16)
        }
        roof.block(x, top + .3, z, w + .62, .65, d + .62, granite, true)
        roof.block(x, top + 1.9, z, w * .57, 3.15, d * .52, 0x947d69, true)
        if (row === 0 && height > 10) roof.block(x, top + 5.2, z, .38, 6.95, .38, navy, true)
      }
    }
  }
  merge(parent, wall, new T.MeshLambertMaterial({ map: cityWindows(), vertexColors: true }))
  merge(parent, roof, stone)
}

function deck(out, x, z, width, length) {
  out.block(x, -.86, z, width, 1.4, length, timber)
  out.block(x, -.06, z, width + .46, .23, length + .46, granite)
  const n = Math.ceil(Math.max(width, length) / 7)
  for (let i = 0; i < n; i++) {
    const a = (i + .5) / n - .5, u = x + (width > length ? width * a : 0)
    const v = z + (width > length ? 0 : length * a)
    out.tube([vec(u, -2.18, v), vec(u, .92, v)], .23, timber, 6)
    out.block(u, 1.03, v, .56, .23, .56, ivory)
  }
}

// The deployed mainsails are swept in sections so the cloth billows out
// from the stays. Shorter masts stay well below the airborne rider.
function yacht() {
  const model = new Surface()
  const edge = (i, y, side) => {
    const u = i / 16
    return vec((.25 + 2.15 * Math.sin(Math.PI * u) ** .63) * side * (.72 + y * .28),
      -1 + 2.43 * y + u ** 6 * .45, 8 - u * 16)
  }
  for (let j = 0; j < 16; j++) {
    for (const side of [-1, 1]) {
      for (const [a, b, c] of [[0, .57, blue], [.57, .65, terracotta], [.65, 1, ivory]]) {
        model.quad(edge(j, a, side), edge(j + 1, a, side), edge(j + 1, b, side), edge(j, b, side), c)
      }
      model.tube([edge(j, 1, side), edge(j + 1, 1, side)], .058, navy, 4)
    }
    model.quad(edge(j, 1, 1), edge(j + 1, 1, 1), edge(j + 1, 1, -1), edge(j, 1, -1), ivory)
  }
  model.block(0, 1.91, .22, 2.89, .98, 5.85, ivory)
  model.block(0, 2.21, .38, 2.97, .34, 5.1, navy)
  model.tube([vec(0, 1.12, -.82), vec(0, 15, -.82)], [.13, .07], silver, 7)
  for (const sign of [-1, 1]) {
    model.tube([vec(0, 1.6, sign * 7.6), vec(0, 14.86, -.82)], .031, navy, 4)
    const sail = (t, f) => vec(.13 + (1 - t) * (1.13 * Math.sin(Math.PI * f) + .82 * f),
      3 + t * (sign < 0 ? 9.86 : 11.45), -.82 + sign * (.16 + 5.45 * (1 - t) * f))
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
      const tint = j === 1 ? sign < 0 ? terracotta : blue : ivory
      model.quad(sail(j / 5, i / 5), sail(j / 5, (i + 1) / 5),
        sail((j + 1) / 5, (i + 1) / 5), sail((j + 1) / 5, i / 5), tint)
    }
  }
  return model.geometry()
}

function marina(parent, out, material) {
  const sites = []
  deck(out, -22, -2390, 6.8, 351)
  for (const s of [2220, 2304, 2388, 2472, 2556]) {
    deck(out, -76, -s, 102, 3.7)
    for (const sign of [-1, 1]) for (const x of [-37, -48, -73, -85, -97, -109, -121]) {
      if ((s + x + sign) % 3 === 0) continue
      sites.push({ x, s: s + 12.5 * sign, yaw: sign < 0 ? Math.PI : 0 })
    }
  }
  const boats = new T.InstancedMesh(yacht(), material, sites.length)
  parent.add(boats)
  const hull = new T.Object3D()
  for (const [i, { x, s, yaw }] of sites.entries()) {
    hull.position.set(x, tide, -s)
    hull.rotation.set(.018 * Math.cos(x * .73), yaw + .041 * Math.sin(s), .024 * Math.cos(i))
    hull.scale.setScalar(.66 + .32 * (.5 + .5 * Math.sin(3 * i)))
    hull.updateMatrix()
    boats.setMatrixAt(i, hull.matrix)
  }
}

function parkland(parent, stone, grass) {
  const paving = new Surface(), lawn = new Surface()
  // The seam at the descending track is just below the running surface.
  for (let s = 1250; s < 3400; s += 5) {
    const ribbon = (layer, a, h, b, H, tint, repeat = 1) => {
      const p = (x, k, t) => point(x, levee(t) * k, t)
      layer.quad(p(a, h, s), p(b, H, s), p(b, H, s + 5), p(a, h, s + 5), tint, repeat, 1)
    }
    ribbon(lawn, -920, 0, -350, 0, 0xc4d794, 33)
    ribbon(paving, -15, 0, -6.4, 1, granite)
    ribbon(paving, -6.4, 1, 6.4, 1, 0xc3aa91)
    ribbon(lawn, 6.4, 1, 18, 0, 0xd6d391, 2)
    ribbon(lawn, 18, 0, 23, 0, 0xb1c78a)
    ribbon(paving, 23, 0, 27, 0, terracotta)
    ribbon(lawn, 27, 0, 920, 0, 0xbdca9b, 86)
    if (s >= 1260 && s <= 1840) {
      const a = (dx, y, t) => point(dx, levee(t) + y, t)
      paving.tube([point(-15, .01, s), a(-6.41, .013, s)], .052, 0x756f6a, 4)
      paving.tube([a(-5.93, 0, s), a(-5.93, 1.12, s)], .073, pine)
      for (const y of [.32, 1.07]) paving.tube([a(-5.93, y, s), a(-5.93, y, s + 5)], .067, pine)
    }
    if (s % 20 === 0) paving.block(-15, -.77, -s, 1.44, 2.41, .84, granite)
  }
  for (const x of [-350.3, -14.7]) paving.block(x, -.95, -2325, .7, 2.01, 2150, granite)
  for (const s of [1250, 3400]) paving.block(-182.5, -.95, -s, 335, 1.92, .21, granite)
  merge(parent, paving, stone)
  merge(parent, lawn, grass)
}

function lamp(out, x, s, y) {
  const p = (a, b) => point(x + a, y + b, s)
  out.tube([p(0, -.21), p(0, .4), p(0, 5.06), p(-.15, 5.8), p(-.67, 6.24), p(-1.82, 6.44)],
    [.19, .15, .08, .087, .06, .05], pine, 6)
  out.tube([p(-.18, 5.72), p(-1.25, 6.34)], .035, pine, 4)
  out.block(x - 1.66, y + 6.34, -s, 1.07, .21, .31, navy)
  out.block(x - 1.66, y + 6.21, -s, .86, .12, .28, ivory)
  out.block(x, y + .44, -s, .31, .16, .31, gold)
}

function sportsPark(parent, stone) {
  const courts = createCourts((geo, material) => new T.InstancedMesh(geo, material, 3), stone)
  const matrix = new T.Matrix4()
  for (const [key, sites] of [['basketball', [[42, 1367], [43, 1746], [43, 3260]]],
    ['baseball', [[48, 1572], [48, 2050], [47, 2936]]]]) {
    for (const object of courts[key]) {
      for (const [i, [x, s]] of sites.entries()) object.setMatrixAt(i, matrix.makeTranslation(x, 0, -s))
      parent.add(object)
    }
  }
}

function banyans(parent, stone, leafMap, course) {
  const bark = new Surface(), leaf = new Surface(), random = rng(4133)
  const fork = vec(.15, 2.23, .4)
  bark.tube([vec(0, -.16, 0), vec(0, .46, -.13), fork], [.65, .37, .32], 0x60412c, 7)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, end = polar(a, 3.3 - i * .3, 3.7 + i * .34)
    bark.tube([fork, polar(a, 1.58, 2.85 + i * .23), end], [.21, .14, .042], 0x73553a, 5)
    for (let j = 0; j < 4; j++) {
      const angle = a + j * Math.PI / 2
      const base = end.clone().add(polar(angle, .31, -.67)), tip = end.clone().add(polar(angle, 1.88, 1.87))
      const side = polar(angle + Math.PI / 2, 1.93)
      leaf.quad(base.clone().sub(side), base.clone().add(side), tip.clone().add(side), tip.clone().sub(side),
        j % 2 ? 0xc4cc82 : 0xdad8a4, .5, .5)
      const u = leaf.uvs
      for (let i = u.length - 8; i < u.length; i += 2) {
        u[i] += .5 * (j % 2)
        u[i + 1] += .5 * (j >> 1)
      }
    }
  }
  const poses = [], tree = new T.Object3D()
  for (let s = 1270; s < 3384; s += 18) {
    const rows = [19.8]
    if ((s - 1270) % 54 === 0) rows.push(96 + random() * 25, -371 - random() * 12)
    for (const x of rows) {
      if (random() < .29 || !course.clearance(x, -s, 6.1, 12)) continue
      tree.position.set(x, 0, -s + random() * 5)
      tree.scale.setScalar(.92 + .45 * random())
      tree.rotation.y = random() * tau
      tree.updateMatrix()
      poses.push(tree.matrix.clone())
    }
  }
  const leaves = new T.MeshLambertMaterial({ map: leafMap, vertexColors: true, side: T.DoubleSide, alphaTest: .39 })
  for (const [surface, material] of [[bark, stone], [leaf, leaves]]) {
    const mesh = new T.InstancedMesh(surface.geometry(), material, poses.length)
    poses.forEach((m, i) => mesh.setMatrixAt(i, m))
    parent.add(mesh)
  }
}

function welcome(root, out) {
  const label = paint(1024, 256, g => {
    g.fillStyle = '#265341'
    g.fillRect(0, 0, 1024, 256)
    g.strokeStyle = '#f6ecd3'
    g.lineWidth = 8
    g.strokeRect(14, 14, 996, 228)
    g.fillStyle = '#fff0c1'
    g.textAlign = 'center'
    g.font = 'bold 133px system-ui'
    g.fillText('大佳河濱公園', 512, 143)
    g.font = 'bold 51px Arial'
    g.fillText('DAJIA RIVERSIDE PARK', 512, 214)
  })
  const marker = new T.Mesh(new T.PlaneGeometry(10.8, 2.7), new T.MeshBasicMaterial({ map: label }))
  marker.position.set(13.7, 7.24, -1524)
  marker.rotation.y = -.5
  root.add(marker)
  for (const side of [-1, 1]) out.block(13.7 + 3.6 * side, 3.46, -1524 + 1.89 * side, .24, 7.04, .24, pine)
}

export function createSunsetQuay(scene, course) {
  const root = new T.Group()
  scene.add(root)
  const loader = new T.TextureLoader()
  const atlas = name => {
    const map = loader.load(import.meta.env.BASE_URL + 'bank/' + name + '.webp')
    map.colorSpace = T.SRGBColorSpace
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = 4
    return map
  }
  const stone = new T.MeshStandardMaterial({ roughness: .85, vertexColors: true, side: T.DoubleSide })
  const grass = new T.MeshStandardMaterial({ roughness: .91, map: atlas('grass'), vertexColors: true })
  const clock = sunsetRiver(root)
  parkland(root, stone, grass)
  skyline(root, stone)
  sportsPark(root, stone)
  banyans(root, stone, atlas('crown'), course)
  const dock = new T.Group(), wharf = new Surface()
  root.add(dock)
  marina(dock, wharf, stone)
  merge(dock, wharf, stone)
  const park = new T.Group(), posts = new Surface()
  root.add(park)
  for (let s = 1274; s < 3380; s += 32) {
    const x = s <= 1840 ? 7.96 : 22
    if (Math.abs(s - 3272) > 13) lamp(posts, x, s, levee(s) * Math.max(0, (18 - x) / 11.6))
  }
  const spray = fountain(park, posts)
  welcome(park, posts)
  merge(park, posts, stone)
  return (pose, race) => {
    const s = -pose.p.z
    root.visible = s > 112 && s < 3620
    dock.visible = s > 1180 && s < 2780
    clock.value = spray.value = race.time
  }
}
