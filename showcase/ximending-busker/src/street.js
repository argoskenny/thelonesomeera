import * as T from 'three'
import { lightProbe } from './surfaces.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const pi = Math.PI
const v = (x, y, z) => new T.Vector3(x, y, z)
const standard = (roughness, metalness = 0) =>
  new T.MeshStandardMaterial({ vertexColors: true, roughness, metalness })
const paint = standard(0.67)
const metal = standard(0.24, 0.76)
const enamel = standard(0.32, 0.15)
const lamps = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
const unit = new T.BoxGeometry()

// Vary the surface finish on the inexpensive steel and painted fixtures.
// The noise follows object-space positions, including the passing scooter.
for (const mat of [metal, paint, enamel])
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 fixture;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    fixture = position;
  `,
      )
    shader.fragmentShader =
      `
    varying vec3 fixture;
    float speckle(vec3 p) {
      vec3 s = fract(floor(p)*vec3(.143,.131,.128));
      s += dot(s,s.yzx+19.1);
      return fract((s.x+s.y)*s.z);
    }
  ` +
      shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
    #include <roughnessmap_fragment>
    float grain = speckle(fixture*302.)-.5;
    float scratch = speckle(fixture*vec3(29.,786.,34.))-.5;
    float fade = 1.-smoothstep(.004,.013,length(fwidth(fixture)));
    roughnessFactor += (grain*.16+scratch*.125)*fade;
    diffuseColor.rgb *= (1.+(grain*.23+scratch*.12)*fade)
                       *mix(.53,1.,smoothstep(0.,.41,fixture.y));
  `,
      )
  }

function place(parent, item, x, y, z, turn = 0) {
  item.position.set(x, y, z)
  item.rotation.y = turn
  parent.add(item)
  return item
}

function panel(parent, material, x, y, z, w, h, turn = 0) {
  return place(parent, new T.Mesh(new T.PlaneGeometry(w, h), material), x, y, z, turn)
}

// Consolidate small fixtures into a handful of draw calls, including their bevels.
function batch(parent, cast = false) {
  const list = new Map()
  function add(geometry, material, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    g.deleteAttribute('uv')
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z)
    const c = new T.Color(color)
    const vertex = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    for (let i = 0; i < vertex.count; i++) vertex.setXYZ(i, c.r, c.g, c.b)
    g.setAttribute('color', vertex)
    if (!list.has(material)) list.set(material, [])
    list.get(material).push(g)
  }
  function box(x, y, z, w, h, d, c, mat = paint, bevel = 0, rx = 0, ry = 0, rz = 0) {
    const g = bevel ? new RoundedBoxGeometry(w, h, d, 1, bevel) : unit.clone().scale(w, h, d)
    add(g, mat, c, x, y, z, rx, ry, rz)
  }
  function cylinder(x, y, z, r, h, c, mat = paint, rx = 0, rz = 0, bottom = r) {
    add(new T.CylinderGeometry(r, bottom, h, 24), mat, c, x, y, z, rx, 0, rz)
  }
  function finish() {
    for (const [mat, parts] of list) {
      const mesh = new T.Mesh(mergeGeometries(parts), mat)
      mesh.castShadow = cast && mat !== lamps
      mesh.receiveShadow = cast
      parent.add(mesh)
    }
    list.clear()
  }
  return { add, box, cylinder, finish }
}

function canvas(w, h, draw) {
  const image = document.createElement('canvas')
  image.width = w
  image.height = h
  const ctx = image.getContext('2d')
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  draw(ctx)
  const texture = new T.CanvasTexture(image)
  texture.anisotropy = 4
  texture.colorSpace = T.SRGBColorSpace
  return texture
}

function halo(shadow = false) {
  return canvas(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    const stops = shadow
      ? [
          [0, 1],
          [0.32, 0.91],
          [0.62, 0.54],
          [0.8, 0.13],
          [1, 0],
        ]
      : [
          [0, 1],
          [0.16, 0.55],
          [0.45, 0.16],
          [1, 0],
        ]
    for (const [t, a] of stops) g.addColorStop(t, `rgba(255,255,255,${a})`)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
  })
}
let soft, contact
function shade(parent, x, z, w, h, opacity = 0.96) {
  contact ??= halo(true)
  const mat = new T.MeshBasicMaterial({
    map: contact,
    color: 0x07040c,
    transparent: true,
    opacity,
    depthWrite: false,
  })
  const mesh = panel(parent, mat, x, 0.004, z, w, h)
  mesh.rotation.x = -pi / 2
  mesh.renderOrder = -2
}
function glow(parent, x, y, z, w, h, color, opacity) {
  soft ??= halo()
  const material = new T.SpriteMaterial({
    map: soft,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    color,
    opacity,
    toneMapped: false,
  })
  const sprite = place(parent, new T.Sprite(material), x, y, z)
  sprite.scale.set(w, h, 1)
  return sprite
}

// The vanishing point in the far street plate sits on the camera horizon.
// Only the ground and the street beyond the traffic lane crossfade.
const farZ = -21
const farW = 32
const farX = -1.51
const horizon = 0.521
function plaza(scene, city, stone, grain, renderer) {
  const farH = (farW * city.image.height) / city.image.width
  const farY = 1.4 + (horizon - 0.5) * farH
  const plate = panel(
    scene,
    new T.MeshBasicMaterial({ map: city, toneMapped: false }),
    farX,
    farY,
    farZ,
    farW,
    farH,
  )
  plate.renderOrder = -10
  plate.material.name = 'Ximen skyline'
  // A shifted menu lens, taller trick shots and ultrawide monitors should
  // reveal more skyline, never the edge of the plate.
  const dir = v()
  function frameSkyline(camera) {
    let left = Infinity,
      right = -Infinity,
      top = -Infinity
    for (const x of [-1, 1])
      for (const y of [-1, 1]) {
        dir.set(x, y, 0).unproject(camera).sub(camera.position)
        dir.multiplyScalar((farZ - camera.position.z) / dir.z).add(camera.position)
        left = Math.min(left, dir.x)
        right = Math.max(right, dir.x)
        top = Math.max(top, dir.y)
      }
    const w = Math.max(farW, (right - left) * 1.004)
    const h = Math.max(farH * (w / farW), ((top - 1.4) / horizon) * 1.004)
    const cx = T.MathUtils.clamp(farX, right - w / 2 + 0.02, left + w / 2 - 0.02)
    const cy = 1.4 + (horizon - 0.5) * h
    plate.position.set(cx, cy, farZ)
    plate.scale.set(w / farW, h / farH, 1)
    plate.updateMatrixWorld()
  }
  const dusk = { value: new T.Vector2() }
  plate.material.onBeforeCompile = (shader) => {
    shader.uniforms.dusk = dusk
    shader.fragmentShader =
      'uniform vec2 dusk;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 p = vMapUv;
      float ledClock = dusk.x;
      float night = dusk.y;
      // Keep the lettering readable and throw the distant retail floors
      // just out of focus, leaving a crisp near stage at every pixel ratio.
      diffuseColor *= texture2D(map,p,.65);
      // Continue the matte finish past the traffic lane. The bottom
      // of each shop follows the vanishing point of the far street.
      float lane=1.-smoothstep(.445,.472,p.y+.105*abs(p.x-.512));
      float stoneValue=dot(diffuseColor.rgb,vec3(.26,.63,.11));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.067,.065,.08)+stoneValue*.125,lane);
      // Keep the busy shop lights out of the performer's focal plane.
      vec2 stage = (p - vec2(.512,.53)) * vec2(4.1,3.7);
      diffuseColor.rgb *= .81 + .19*smoothstep(.1,1.,length(stage));
      float luma = dot(diffuseColor.rgb,vec3(.299,.587,.114));
      float sky = smoothstep(.66,.94,p.y)*(1.-smoothstep(.01,.168,abs(p.x-.512)));
      float glow = smoothstep(.12,.58,luma);
      diffuseColor.rgb *= 1. - night * (1.-glow) * vec3(.48,.38,.28);
      diffuseColor.rgb *= mix(vec3(1.),vec3(.071,.12,.33),sky*night);
      float text = smoothstep(.73,.75,p.x)*smoothstep(.62,.66,p.y);
      float sweep = pow(max(0.,cos(20.*p.x-2.*ledClock)),9.);
      diffuseColor.rgb *= 1. + text*(sweep*.28-.06);
      diffuseColor.rgb += vec3(.12,.035,.06)*sweep*text;
      // Reconstruct radiance of bright lettering and light boxes from
      // the sRGB plate. Keep the sky and the pavement out of this mask.
      float peak=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
      float sign = smoothstep(.18,.74,peak)*smoothstep(.46,.55,p.y)*(1.-sky);
      vec3 ambient = vec3(.48,.48,.60)-vec3(.335,.24,.14)*night;
      diffuseColor.rgb *= mix(ambient,vec3(2.44,2.25,2.8),sign);
      diffuseColor.rgb *= 1.+.03*sin(2.1*ledClock+11.*p.x);
    `,
      )
  }
  scene.background = new T.Color(0x24243c)
  for (const map of [stone, grain]) {
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
    map.repeat.set(20, 7)
  }
  const material = new T.MeshStandardMaterial({
    map: stone,
    normalMap: grain,
    name: 'Dry pavers',
    normalScale: new T.Vector2(0.44, 0.44),
    transparent: true,
    roughness: 0.98,
    envMap: scene.environment,
    envMapIntensity: 0.08,
    color: 0x9c9288,
  })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 pavement;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      pavement = (modelMatrix * vec4(position,1.)).xyz;
    `,
      )
    shader.fragmentShader =
      `
      varying vec3 pavement;
    ` +
      shader.fragmentShader
        .replace(
          '#include <shadowmap_pars_fragment>',
          `
      #include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>
    `,
        )
        .replace(
          '#include <map_fragment>',
          `
      #include <map_fragment>
      vec2 p = pavement.xz;
      vec2 brick = vec2(p.x * 1.83, p.y * 3.66);
      brick.x += .5 * mod(floor(brick.y),2.);
      vec2 lip = abs(fract(brick) - .5);
      vec2 edge = (.5 - lip) * vec2(.546,.273);
      vec2 aa = max(vec2(.001), fwidth(p)*.55);
      float fade = smoothstep(.009,.044,aa.y);
      // Integrate the narrow grout line across the projected width of a
      // pixel, before alternating row offsets can affect derivatives.
      vec2 limit = vec2(.0036);
      vec2 seam = max(vec2(0.),min(edge + aa,limit) - max(edge-aa,-limit))/(2.*aa);
      float mortar = 1.-max(seam.x,seam.y);
      float fleck = fract(sin(dot(floor(brick),vec2(7.235,43.3))) * 218.04);
      float stripe = 1. - step(1.,mod(floor(brick.y)+1.,9.));
      vec3 tint = mix(vec3(.92,.94,1.),vec3(1.12,.72,.56),smoothstep(.69,.96,fleck));
      diffuseColor.rgb *= mix(tint,vec3(1.17,.64,.43),stripe) * (.67+fleck*.32) * (.44+.56*mortar);
      diffuseColor.a *= smoothstep(-20.5,-13.,p.y);
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      vec2 slope = sign(fract(brick) - .5) * (1.-smoothstep(vec2(.003),vec2(.009),edge));
      slope *= (1.-fade);
      normal = normalize(normal + tbn * vec3(slope.x,-slope.y,0.) * mortar * .27);
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      outgoingLight *= mix(.72,1.,mortar);
      outgoingLight *= mix(.66,1.,getShadowMask());
      #include <opaque_fragment>
    `,
        )
  }
  const ground = panel(scene, material, 0, 0, -7, 80, 28)
  ground.rotation.x = -pi / 2
  ground.receiveShadow = true
  ground.renderOrder = -5
  return {
    frameSkyline,
    update(time, night) {
      dusk.value.set(time, night)
      plate.material.color.setRGB(0.79 - night * 0.09, 0.81 - night * 0.08, 0.89 - night * 0.06)
    },
  }
}

function pitch(scene) {
  const chalk = canvas(1024, 1024, (c) => {
    c.strokeStyle = '#f4e1ae'
    c.translate(512, 512)
    for (let i = 0; i < 30; i++) {
      c.lineWidth = 1 + Math.random() * 3.2
      c.globalAlpha = 0.12 + Math.random() * 0.27
      c.beginPath()
      c.arc(
        Math.random() * 4,
        Math.random() * 4,
        420 + Math.random() * 5,
        Math.random() * pi * 2,
        Math.random() * pi * 2,
      )
      c.stroke()
    }
    c.lineWidth = 6
    for (let i = 0; i < 32; i++) {
      c.rotate(pi / 16)
      c.globalAlpha = 0.73
      c.beginPath()
      c.moveTo(444, 0)
      c.lineTo(i % 4 === 0 ? 471 : 456, 0)
      c.stroke()
    }
  })
  const circle = panel(
    scene,
    new T.MeshBasicMaterial({ map: chalk, opacity: 0.84, transparent: true, depthWrite: false }),
    0,
    0.006,
    0,
    3.35,
    3.35,
  )
  circle.rotation.x = -pi / 2
  circle.renderOrder = -3
}

function speaker(scene) {
  const group = place(scene, new T.Group(), -2.12, 0.012, -0.23, 0.49)
  const { box, cylinder, add, finish } = batch(group, true)
  shade(group, 0, 0, 1.17, 0.91)
  box(0, 0.348, 0, 0.46, 0.69, 0.395, 0x25282d, paint, 0.044)
  box(0, 0.348, 0.192, 0.416, 0.638, 0.031, 0x090b10, paint, 0.018)
  box(0, 0.691, 0, 0.214, 0.03, 0.057, 0x14151c, paint, 0.01)
  for (const [r, y] of [
    [0.18, 0.239],
    [0.09, 0.519],
  ]) {
    cylinder(0, y, 0.21, r, 0.022, 0x1c2126, paint, pi / 2)
    add(new T.TorusGeometry(r * 0.91, 0.008, 6, 36), metal, 0x747576, 0, y, 0.221)
    add(new T.TorusGeometry(r * 0.77, 0.016, 8, 36), paint, 0x22212a, 0, y, 0.22)
    cylinder(0, y, 0.227, r * 0.39, 0.023, 0x42474e, metal, pi / 2)
  }
  const grill = canvas(32, 32, (c) => {
    c.fillStyle = '#222730'
    c.fillRect(0, 0, 32, 32)
    c.globalCompositeOperation = 'destination-out'
    for (const q of [0, 1]) {
      c.beginPath()
      c.arc(8 + q * 16, 8 + q * 16, 9, 0, 2 * pi)
      c.fill()
    }
  })
  grill.wrapS = grill.wrapT = T.RepeatWrapping
  grill.repeat.set(27, 40)
  panel(
    group,
    new T.MeshStandardMaterial({ map: grill, transparent: true, roughness: 0.5 }),
    0,
    0.347,
    0.24,
    0.393,
    0.615,
  )
  for (let i = 0; i < 7; i++) {
    cylinder(-0.132 + i * 0.044, 0.632, 0.249, 0.012, 0.024, i === 0 ? 0xd85328 : 0x939588, metal, pi / 2)
  }
  const display = canvas(256, 64, (c) => {
    c.fillStyle = '#080b14'
    c.fillRect(0, 0, 256, 64)
    for (let i = 0; i < 13; i++)
      for (let j = 1; j <= 4; j++) {
        c.fillStyle = j === 4 ? '#ff7c2d' : j === 3 ? '#eaff6f' : '#48ffff'
        c.fillRect(5 + i * 19, 64 - j * 15, 14, 10)
      }
  })
  const amp = new T.MeshBasicMaterial({ map: display, toneMapped: false })
  const beat = { value: 0 }
  amp.onBeforeCompile = (shader) => {
    shader.uniforms.beat = beat
    shader.fragmentShader =
      'uniform float beat;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      float i = floor(vMapUv.x*13.);
      float level = .52+.22*sin(i*5.+beat*2.)+.25*sin(beat*3.2+i*2.);
      diffuseColor.rgb *= mix(.032,1.,step(floor(vMapUv.y*4.),floor(level*4.)));
    `,
      )
  }
  panel(group, amp, 0, 0.56, 0.248, 0.298, 0.054)
  const cable = new T.CatmullRomCurve3([
    v(0.21, 0.44, 0.12),
    v(0.27, 0.1, 0.086),
    v(0.38, 0, 0.1),
    v(0.66, 0, -0.16),
    v(1.1, 0, 0.12),
    v(0.56, 0, 0.41),
  ])
  add(new T.TubeGeometry(cable, 48, 0.008, 6), paint, 0x191823)
  finish()
  return (time) => {
    beat.value = time * 4.3
  }
}

function suitcase(scene) {
  const group = place(scene, new T.Group(), -1.45, 0, 0.04, 0.22)
  shade(group, 0, 0, 1.57, 1.12)
  const { box, add, cylinder, finish } = batch(group, true)
  const oxblood = 0x652930,
    brass = 0xe6b36c,
    piping = 0xc68249
  box(0, 0.088, 0, 0.823, 0.161, 0.473, oxblood, paint, 0.027)
  box(0, 0.15, 0, 0.833, 0.017, 0.477, brass, metal, 0.008)
  box(0, 0.166, 0, 0.776, 0.029, 0.434, 0x210e18, paint, 0.009)
  box(0, 0.36, -0.292, 0.823, 0.44, 0.114, oxblood, paint, 0.026, -0.25)
  box(0, 0.367, -0.238, 0.763, 0.386, 0.024, 0x2d1929, paint, 0.012, -0.25)
  for (const d of [-1, 1]) {
    box(d * 0.25, 0.094, 0.235, 0.052, 0.149, 0.018, piping, paint, 0.004)
    box(d * 0.25, 0.137, 0.25, 0.067, 0.047, 0.02, brass, metal, 0.006)
    box(d * 0.38, 0.031, 0.22, 0.06, 0.041, 0.038, brass, metal, 0.009)
    box(d * 0.38, 0.36, -0.22, 0.013, 0.413, 0.016, piping, paint, 0.005, -0.25)
    box(d * 0.085, 0.083, 0.271, 0.018, 0.023, 0.063, brass, metal, 0.004)
  }
  box(0, 0.085, 0.302, 0.183, 0.032, 0.024, 0x441d1f, paint, 0.011)
  for (const [i, c] of [0xdc4424, 0x16a39a, 0xefad15, 0xe1d4be].entries()) {
    add(new T.SphereGeometry(0.071, 20, 14), enamel, c, -0.276 + 0.144 * i, 0.211, 0.085)
  }
  for (let i = 0; i < 2; i++) {
    const z = -0.09 + i * 0.054
    cylinder(0.1, 0.214 + i * 0.064, z, 0.024, 0.452, 0xffe8ce, enamel, 0, pi / 2)
    add(
      new T.SphereGeometry(0.069, 20, 12).scale(1.77, 1, 1),
      enamel,
      i ? 0xf28424 : 0xcb3738,
      -0.058,
      0.214 + i * 0.064,
      z,
    )
  }
  finish()
  const crest = canvas(768, 384, (c) => {
    c.translate(384, 192)
    c.fillStyle = '#f6c084'
    c.font = 'bold 39px Georgia, serif'
    c.fillText('★    X I M E N    ★', 0, -102)
    c.font = 'italic 900 117px Georgia, serif'
    c.fillStyle = '#ffe7be'
    c.fillText('BUSKER', 0, -4)
    c.font = 'bold 38px Georgia, serif'
    c.fillStyle = '#f19a68'
    c.fillText('T A I P E I   •   T W', 0, 92)
  })
  panel(
    group,
    new T.MeshBasicMaterial({ map: crest, transparent: true }),
    0,
    0.372,
    -0.218,
    0.704,
    0.356,
  ).rotation.x = -0.25
}

function tips(scene) {
  const group = place(scene, new T.Group(), 1.12, 0, 0.6, -0.28)
  shade(group, 0, 0, 0.79, 0.54)
  const { add, cylinder, box, finish } = batch(group, true)
  const profile = [
    [0, 0.004],
    [0.097, 0.004],
    [0.123, 0.01],
    [0.13, 0.032],
    [0.136, 0.144],
    [0.157, 0.145],
    [0.206, 0.16],
    [0.211, 0.17],
    [0.207, 0.176],
    [0.152, 0.159],
    [0.125, 0.158],
    [0.119, 0.145],
    [0.109, 0.136],
    [0, 0.136],
  ]
  add(
    new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      48,
    ),
    paint,
    0x322433,
  )
  cylinder(0, 0.116, 0, 0.138, 0.043, 0xae2928, enamel, 0, 0, 0.135)
  cylinder(0, 0.133, 0, 0.14, 0.005, 0xe8b15f, metal)
  add(new T.TorusGeometry(0.208, 0.006, 6, 48), enamel, 0xba7d45, 0, 0.169, 0, pi / 2)
  box(0, 0.115, 0.136, 0.049, 0.031, 0.01, 0xe7bd65, metal, 0.004)
  for (let i = 0; i < 7; i++)
    cylinder(
      0.085 * Math.sin(i),
      0.139,
      0.071 * Math.cos(i),
      0.017,
      0.004,
      i % 2 ? 0xa7b9bc : 0xd6a74f,
      metal,
      0.13,
      0.08,
    )
  const board = canvas(960, 480, (c) => {
    c.fillStyle = '#cc995f'
    c.fillRect(0, 0, 960, 480)
    for (let i = 0; i < 960; i += 8) {
      c.fillStyle = i % 3 ? '#e7c18656' : '#76552b3e'
      c.fillRect(i, 0, 2, 480)
    }
    c.fillStyle = '#f4deae43'
    c.fillRect(0, 218, 960, 48)
    c.translate(480, 240)
    c.rotate(-0.042)
    c.fillStyle = '#442426'
    c.font = '900 170px "Kaiti TC", "標楷體", "PingFang TC", serif'
    c.strokeStyle = c.fillStyle
    c.lineWidth = 6
    c.fillText('自由打賞', 0, -74)
    c.strokeText('自由打賞', 0, -74)
    c.font = '900 italic 69px Georgia, serif'
    c.fillStyle = '#a52423'
    c.fillText('♥   T H A N K   Y O U   ♥', 0, 112)
    c.strokeStyle = '#ac3223'
    c.beginPath()
    c.moveTo(-371, 28)
    c.quadraticCurveTo(-43, 14, 365, 36)
    c.stroke()
  })
  const sign = place(scene, new T.Group(), 1.495, 0, -0.11, -0.24)
  const parts = batch(sign, true)
  parts.box(0, 0.193, 0, 0.777, 0.39, 0.018, 0xb18350, paint, 0.005, -0.24)
  parts.box(0, 0.161, -0.122, 0.065, 0.357, 0.027, 0x614124, paint, 0, 0.54)
  parts.finish()
  shade(sign, 0, -0.015, 1.24, 0.41)
  panel(
    sign,
    new T.MeshStandardMaterial({ map: board, roughness: 0.91 }),
    0,
    0.196,
    0.011,
    0.773,
    0.387,
  ).rotation.x = -0.24
  finish()
  const bills = []
  for (let i = 0; i < 4; i++) {
    const note = place(group, new T.Group(), 0.065 * Math.sin(4 * i), 0.172, 0.015 * Math.cos(i), i * 1.65)
    const strip = batch(note)
    strip.box(0, 0, 0, 0.131, 0.069, 0.003, i === 3 ? 0x688bb5 : 0xd88078, paint, 0.002)
    strip.box(0, 0, 0.002, 0.11, 0.051, 0.001, 0xe3c3a2)
    strip.cylinder(0.03, 0, 0.003, 0.018, 0.002, i === 3 ? 0x476597 : 0xb1564a, paint, pi / 2)
    strip.finish()
    note.rotation.x = (i % 2 ? 1 : -1) * 0.3
    note.rotation.z = 0.58 - i * 0.35
    note.visible = false
    bills.push(note)
  }
  return (total) =>
    bills.forEach((note, i) => {
      note.visible = total >= [10, 60, 200, 1000][i]
    })
}

function streetLights(scene) {
  const { cylinder, box, finish } = batch(scene)
  const halos = []
  for (const [x, z] of [
    [-4.17, -4.88],
    [4.76, -4.88],
  ]) {
    const steel = 0x334558
    cylinder(x, 1.73, z, 0.045, 3.46, steel, metal, 0, 0, 0.069)
    cylinder(x, 0.316, z, 0.091, 0.636, steel, metal, 0, 0, 0.107)
    cylinder(x, 0.054, z, 0.164, 0.107, steel, metal)
    cylinder(x, 0.635, z, 0.109, 0.049, 0xb9ad97, metal)
    cylinder(x, 3.53, z, 0.29, 0.169, steel, metal, 0, 0, 0.074)
    cylinder(x, 3.748, z, 0.202, 0.34, 0xffdfac, lamps, 0, 0, 0.162)
    cylinder(x, 3.96, z, 0.126, 0.134, steel, metal, 0, 0, 0.33)
    for (const d of [-1, 1]) box(x + 0.21 * d, 3.74, z, 0.028, 0.35, 0.03, steel, metal, 0, 0, 0, -d * 0.095)
    halos.push(glow(scene, x, 3.73, z + 0.33, 2.63, 2.63, 0xff994b, 0.82))
    shade(scene, x, z, 1.14, 0.89)
    for (let i = 0; i < 3; i++) {
      const bx = x + Math.sign(x) * (i + 1) * 0.886
      cylinder(bx, 0.42, z, 0.081, 0.84, steel, metal)
      cylinder(bx, 0.71, z, 0.085, 0.079, 0xffedb3)
      cylinder(bx, 0.78, z, 0.084, 0.019, 0xf1ac51, lamps)
      shade(scene, bx, z, 0.62, 0.53, 0.81)
    }
  }
  finish()
  return (night) => {
    for (const halo of halos) halo.material.opacity = 0.85 + 0.13 * night
  }
}

// Two illuminated shop fronts at the other side of the first scooter lane.
// The signs are physical signs in the street and retain their local spelling.
function storefronts(scene, vendor) {
  const kiosk = place(scene, new T.Group(), 5.1, 0, -9.68, -0.42)
  const machines = place(scene, new T.Group(), -5.02, 0, -9.68, 0.57)
  shade(kiosk, 0, 0, 3.48, 1.61)
  shade(machines, 0, 0, 2.41, 1.17)
  function sign(parent, label, background, ink, width, height, y, z) {
    const map = canvas(768, 160, (c) => {
      c.fillStyle = background
      c.fillRect(0, 0, 768, 160)
      c.strokeStyle = ink
      c.lineWidth = 4
      c.strokeRect(8, 9, 752, 142)
      c.fillStyle = ink
      c.font = '900 103px "PingFang TC", sans-serif'
      c.fillText(label, 384, 87, 706)
    })
    // Backlit lettering is brighter in the middle of the box. The frame
    // and the return surfaces stay on the metallic fixture material.
    const mat = new T.MeshBasicMaterial({ map, toneMapped: false })
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\n diffuseColor.rgb*=1.-.42*pow(length((vMapUv-.5)*1.38),2.);',
      )
    }
    panel(parent, mat, 0, y, z, width, height)
    return mat
  }
  const paper = canvas(256, 128, (c) => {
    const fill = c.createLinearGradient(0, 0, 0, 128)
    fill.addColorStop(0, '#771219')
    fill.addColorStop(0.45, '#ff863e')
    fill.addColorStop(1, '#8f0a18')
    c.fillStyle = fill
    c.fillRect(0, 0, 256, 128)
    c.fillStyle = '#3c051756'
    for (let i = 0; i < 128; i += 8) c.fillRect(0, i, 256, 2)
    c.font = '900 50px "PingFang TC",sans-serif'
    c.fillStyle = '#51111c'
    for (let i = 0; i < 256; i += 64) c.fillText('福', i, 63)
  })
  const lantern = new T.MeshStandardMaterial({
    map: paper,
    roughness: 0.67,
    emissiveMap: paper,
    emissive: 0xffba78,
    emissiveIntensity: 1.7,
  })
  const cart = batch(kiosk)
  const steel = 0xb3ada3
  cart.box(0, 0.51, 0, 2.18, 0.84, 0.84, 0x4d2022)
  cart.box(0, 0.48, 0.416, 2.11, 0.65, 0.019, 0x852422)
  cart.box(0, 0.945, 0, 2.23, 0.077, 0.951, steel, metal)
  cart.box(0, 2.2, 0, 2.33, 0.427, 1.01, 0x892b1c)
  cart.box(0, 1.973, 0, 1.98, 0.049, 0.75, 0xffdd94, lamps)
  for (const d of [-1, 1]) {
    cart.cylinder(d * 1.04, 1.15, 0.387, 0.034, 2.08, steel, metal)
    cart.cylinder(d * 0.82, 0.113, 0.212, 0.113, 0.065, 0x292229, paint, pi / 2)
    cart.box(d * 0.666, 1.863, 0, 0.047, 0.319, 0.036, 0x3c3031)
    place(kiosk, new T.Mesh(new T.SphereGeometry(0.127, 24, 16).scale(1, 1.33, 1), lantern), d * 0.666, 1.67, 0)
    for (const side of [-1, 1]) cart.cylinder(d * 0.666, 1.67 + 0.158 * side, 0, 0.073, 0.035, 0x442422, metal)
    glow(kiosk, d * 0.666, 1.67, 0.14, 0.55, 0.65, 0xff5411, 0.25)
    cart.cylinder(d * 0.666, 1.48, 0, 0.043, 0.165, 0xa0211c)
  }
  for (let i = 0; i < 20; i++) {
    cart.box((i - 9.5) * 0.117, 1.94, 0.529, 0.118, 0.119, 0.064, i % 2 ? 0xb9291c : 0xeebd87, paint, 0.021)
  }
  for (const x of [-0.721, -0.303, 0.13, 0.55]) {
    cart.box(x, 1.023, 0.222, 0.39, 0.103, 0.36, steel, metal, 0.017)
    for (let i = 0; i < 5; i++) {
      cart.add(
        new T.SphereGeometry(0.065, 7, 6).scale(1, 0.93, 1.48),
        paint,
        i % 2 ? 0xc88138 : 0xf8b450,
        x + Math.sin(i * 2.31) * 0.116,
        1.09 + 0.013 * i,
        0.223 + Math.cos(i * 2.31) * 0.083,
      )
    }
  }
  cart.cylinder(0.904, 1.092, 0.194, 0.076, 0.246, 0xba1a12)
  cart.cylinder(0.904, 1.24, 0.194, 0.024, 0.058, 0xf1b93e)
  cart.finish()
  sign(kiosk, '脆皮雞排  ・  滷味', '#8d291e', '#ffdb98', 2.284, 0.398, 2.207, 0.515)
  sign(kiosk, '現 點  現 炸', '#e49654', '#742312', 1.76, 0.398, 0.5, 0.441)
  glow(kiosk, 0, 1.503, 0.49, 2.9, 1.94, 0xff9641, 0.095)
  glow(kiosk, 0, 2.134, 0.59, 3.01, 1.17, 0xfe4d22, 0.24)
  vendor.traverse((mesh) => {
    if (mesh.isSkinnedMesh) mesh.frustumCulled = false
  })
  for (const [side, k] of [
    ['Left', 1],
    ['Right', -1],
  ]) {
    directBone(vendor, side + 'Arm', side + 'ForeArm', v(k * 0.38, -1, 0.27))
    directBone(vendor, side + 'ForeArm', side + 'Hand', v(-k * 0.37, 0.17, 1))
  }
  place(kiosk, vendor, -0.164, 0, -0.654, 0.11)
  const neck = vendor.getObjectByName('Neck')
  const base = neck.quaternion.clone()

  const arcade = batch(machines)
  const prizes = [0xfac780, 0xd46364, 0x80bab9, 0xddc5e9, 0xa3bdd3]
  for (const k of [-1, 1]) {
    const x = k * 0.4
    const trim = k === 1 ? 0x198279 : 0xba3568
    arcade.box(x, 0.446, 0, 0.776, 0.8, 0.78, trim, enamel, 0.03)
    arcade.box(x, 0.069, 0.029, 0.739, 0.129, 0.732, 0x23212a)
    arcade.box(x, 0.415, 0.397, 0.665, 0.587, 0.033, 0x503854, enamel, 0.016)
    arcade.box(x, 0.376, 0.415, 0.484, 0.284, 0.056, 0x171725, enamel, 0.021)
    arcade.box(x, 0.55, 0.438, 0.507, 0.048, 0.037, 0xc9b493, metal)
    arcade.box(x, 0.652, 0.415, 0.086, 0.096, 0.031, 0xa2a0a9, metal, 0.01)
    arcade.box(x, 0.652, 0.434, 0.022, 0.073, 0.014, 0x19141c)
    arcade.box(x, 1.369, -0.381, 0.78, 1.132, 0.073, 0x372044)
    arcade.box(x, 0.842, 0.32, 0.806, 0.151, 0.442, trim, enamel, 0.021)
    arcade.cylinder(x - 0.12, 0.978, 0.478, 0.024, 0.133, 0x453833, metal)
    arcade.add(new T.SphereGeometry(0.044, 12, 8), enamel, 0xf32644, x - 0.12, 1.024, 0.478)
    arcade.cylinder(x + 0.108, 0.926, 0.478, 0.041, 0.037, 0xfdd496, lamps)
    arcade.box(x, 1.892, -0.005, 0.706, 0.05, 0.715, 0xffd7be, lamps)
    for (const d of [-1, 1]) {
      arcade.box(x + d * 0.36, 1.382, 0.33, 0.079, 1.144, 0.08, 0x4e3b59)
      arcade.box(x + d * 0.36, 1.382, 0.375, 0.028, 1.13, 0.02, 0x8ae8f6, lamps)
      arcade.box(x + d * 0.333, 1.382, -0.333, 0.031, 1.13, 0.02, 0xf964b4, lamps)
      arcade.box(x + d * 0.062, 1.649, 0.06, 0.016, 0.193, 0.022, 0xddddf1, metal, 0, 0, 0, d * 0.41)
    }
    arcade.cylinder(x, 1.822, 0.059, 0.025, 0.255, 0x29232c)
    for (let i = 0; i < 12; i++) {
      const px = x + 0.203 * Math.sin(i * 2.33)
      const py = 0.973 + (i % 4) * 0.067
      const pz = 0.084 + 0.164 * Math.cos(i * 3.31)
      arcade.add(new T.SphereGeometry(0.129, 8, 6), paint, prizes[i % 5], px, py, pz)
      for (const d of [-1, 1]) {
        arcade.add(new T.SphereGeometry(0.044, 6, 4), paint, prizes[i % 5], px + d * 0.077, py + 0.093, pz)
      }
    }
  }
  arcade.box(0, 2.068, 0, 1.64, 0.352, 0.86, 0x842c66)
  arcade.finish()
  const glass = new T.MeshStandardMaterial({
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
    metalness: 0.66,
    roughness: 0.13,
    color: 0x82caff,
  })
  panel(machines, glass, 0, 1.39, 0.372, 1.46, 0.99)
  panel(machines, glass, -0.748, 1.39, 0, 0.69, 0.99, -pi / 2)
  panel(machines, glass, 0.748, 1.39, 0, 0.69, 0.99, pi / 2)
  const lights = sign(machines, '★ 夾娃娃 ★', '#db3273', '#fff8d6', 1.612, 0.319, 2.063, 0.442)
  glow(machines, 0, 1.55, 0.57, 2.1, 1.93, 0x76c7ff, 0.27)
  return (time) => {
    lights.color.setScalar(0.84 + 0.16 * Math.sin(3.57 * time))
    neck.quaternion.copy(base)
    neck.rotateX(0.17 + 0.15 * Math.sin(time * 2.3))
    neck.rotateY(0.31 * Math.cos(time * 1.13))
  }
}

function cab(scene, sedan) {
  const group = place(scene, new T.Group(), 0, 0.005, -11.7)
  shade(group, 0, 0, 6.4, 2.98)
  const wheels = []
  sedan.rotation.y = pi / 2
  group.add(sedan)
  sedan.traverse((mesh) => {
    if (!mesh.isMesh) return
    if (mesh.name.includes('Wheel')) {
      mesh.geometry.computeBoundingBox()
      mesh.geometry.boundingBox.getCenter(mesh.position)
      mesh.geometry.center()
      wheels.push(mesh)
      return
    }
    const body = (mesh.material = mesh.material.clone())
    body.roughness = 0.23
    body.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        #include <map_fragment>
        float paint = smoothstep(.067,.32,diffuseColor.g);
        diffuseColor.rgb *= mix(vec3(.48,.57,.72),vec3(1.26,.51,.027),paint);
      `,
      )
    }
  })
  const { box, finish } = batch(group)
  box(-0.161, 1.515, 0, 0.452, 0.14, 0.521, 0xffefb3, lamps, 0.027)
  box(2.096, 0.689, 0.797, 0.289, 0.113, 0.156, 0xffefcd, lamps, 0.051, 0, 0.4)
  box(-2.146, 0.844, 0.817, 0.31, 0.107, 0.147, 0xf23429, lamps, 0.043, 0, -0.26)
  finish()
  const badge = canvas(256, 96, (c) => {
    c.fillStyle = '#403239'
    c.font = 'bold 72px Arial, sans-serif'
    c.fillText('TAXI', 128, 51)
  })
  panel(group, new T.MeshBasicMaterial({ map: badge, transparent: true }), -0.161, 1.515, 0.267, 0.37, 0.138)
  glow(group, 2.193, 0.718, 0.954, 1.68, 0.67, 0xffb44d, 0.9)
  glow(group, -2.18, 0.855, 0.984, 1.1, 0.47, 0xff2721, 0.92)
  return (x) => {
    group.position.x = x
    group.visible = Math.abs(x) < 18
    for (const wheel of wheels) wheel.rotation.x = x / 0.344
  }
}

function directBone(root, name, child, direction) {
  const b = root.getObjectByName(name)
  const toward = root.getObjectByName(child).getWorldPosition(v()).sub(b.getWorldPosition(v())).normalize()
  const rotation = new T.Quaternion().setFromUnitVectors(toward, direction.normalize())
  const goal = rotation.multiply(b.getWorldQuaternion(new T.Quaternion()))
  b.quaternion.copy(b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(goal))
}

// Pose an independent copy of the commuter skeleton on the scooter once.
// The bike is one rigid group moving across the far road.
function bike(scene, model, rider) {
  const group = place(scene, new T.Group(), 0, 0.005, -8.05, -pi / 2)
  model.updateMatrixWorld()
  const { add, finish } = batch(group)
  model.traverse((mesh) => {
    if (!mesh.isMesh || mesh.name.includes('Side_stand')) return
    const tint = /^0[12]/.test(mesh.material.name) ? 0x566076 : mesh.material.color
    add(mesh.geometry.clone().applyMatrix4(mesh.matrixWorld), enamel, tint)
  })
  const bone = (name) => rider.getObjectByName(name)
  const pos = (name) => bone(name).getWorldPosition(v())
  rider.position.sub(pos('Hips')).add(v(0, 0.877, -0.329))
  const orient = (name, child, to) => directBone(rider, name, child, to)
  orient('Spine', 'Spine1', v(0, 1, 0.214))
  for (const [side, k] of [
    ['Left', 1],
    ['Right', -1],
  ]) {
    orient(side + 'UpLeg', side + 'Leg', v(0.22 * k, -0.6, 1))
    orient(side + 'Leg', side + 'Foot', v(0.015, -1, 0.18))
    orient(side + 'Foot', side + 'ToeBase', v(0.02, -0.41, 1))
    orient(side + 'Arm', side + 'ForeArm', v(k * 0.35, -0.8, 1))
    orient(side + 'ForeArm', side + 'Hand', v(k * 0.09, 0.12, 1))
  }
  const head = pos('Head').add(v(0, 0.136, 0))
  add(new T.SphereGeometry(0.157, 20, 14).scale(1, 0.92, 1.1), enamel, 0xedd7a0, ...head.toArray())
  add(
    new T.SphereGeometry(0.133, 18, 12).scale(1, 0.6, 0.93),
    enamel,
    0x292c3b,
    head.x,
    head.y - 0.043,
    head.z + 0.078,
  )
  finish()
  group.add(rider)
  shade(group, 0, 0, 1.18, 2.84)
  glow(group, -0.06, 1.114, 0.9, 1.36, 0.4, 0xffcf85, 0.61)
  return group
}

export async function createStreet(scene, renderer) {
  const loader = new T.TextureLoader()
  const gltf = new GLTFLoader()
  const [hdr, city, stone, grain, scooter, driver, cars, vendor] = await Promise.all([
    new HDRLoader().loadAsync('./street/sunset.hdr'),
    loader.loadAsync('./ximen.webp'),
    loader.loadAsync('./street/floor-color.jpg'),
    loader.loadAsync('./street/concrete-normal.jpg'),
    gltf.loadAsync('./street/scooter.glb'),
    gltf.loadAsync('./people/male-02.glb'),
    gltf.loadAsync('./street/parked-cars.glb'),
    gltf.loadAsync('./people/female-01.glb'),
  ])
  scene.environment = lightProbe(renderer, hdr, city.image, -farZ, farW, farX, horizon)
  scene.environmentIntensity = 0.63
  city.colorSpace = stone.colorSpace = T.SRGBColorSpace
  const ground = plaza(scene, city, stone, grain, renderer)
  const sky = new T.HemisphereLight(0x91bfff, 0xee829d, 0.5)
  scene.add(sky)
  const key = place(scene, new T.SpotLight(0xffdfc7, 79, 11, 0.57, 0.78, 2), -2.31, 4.28, 3.25)
  key.target.position.set(0, 0.95, 0)
  scene.add(key.target)
  key.castShadow = true
  key.shadow.mapSize.set(1536, 1536)
  Object.assign(key.shadow.camera, { near: 0.4, far: 11 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.012
  key.shadow.bias = -0.00025
  key.shadow.radius = 3
  place(scene, new T.DirectionalLight(0x20dbff, 4.2), 3.25, 1.81, -4.15)
  const rim = place(scene, new T.DirectionalLight(0xff345b, 2.6), -3.46, 1.38, -3.91)
  // Local shop spill has inverse-square attenuation and disappears
  // naturally into the far lane. It also catches people as they walk by.
  const arcadeLight = place(scene, new T.PointLight(0x26c8ff, 29, 7), -3.85, 2.2, -6.7)
  const cartLight = place(scene, new T.PointLight(0xff8638, 36, 8), 4.32, 2.71, -6.88)
  ground.emitters = [arcadeLight, cartLight]
  const lamps = streetLights(scene)
  const shops = storefronts(scene, vendor.scene)
  pitch(scene)
  suitcase(scene)
  const level = speaker(scene)
  const hat = tips(scene)
  const taxi = cab(scene, cars.scene.getObjectByName('Sedan'))
  const motorcycle = bike(scene, scooter.scene, driver.scene)
  return {
    ground,
    update(_dt, time, { night = 0, tips = 0, mood = 0, quality = 1 }) {
      scene.environmentIntensity = 0.41 - night * 0.14
      sky.intensity = (scene.environment ? 0.41 : 1.45) - night * 0.18
      rim.intensity = 2.61 + mood * 0.005 + night * 0.53
      key.castShadow = quality > 0
      arcadeLight.intensity = 24 + night * 9
      cartLight.intensity = 32 + night * 11
      key.intensity = 86 - 14 * night
      key.color.setRGB(1, 0.805 - 0.088 * night, 0.66 - 0.062 * night)
      ground.update(time, night)
      hat(tips)
      lamps(night)
      shops(time)
      level(time)
      taxi(((time * 6.11 + 38) % 76) - 38)
      motorcycle.position.x = 27 - ((time * 6.7 + 10) % 58)
      motorcycle.visible = Math.abs(motorcycle.position.x) < 15
    },
  }
}
