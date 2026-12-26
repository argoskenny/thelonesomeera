import * as T from 'three'
import { Surface, rng, tau, vec } from './bank-geometry.js'
import { createNightEmbankment } from './night-embankment.js'

const middle = -10450, shore = 330, archSpan = 156, deckX = 35
const concrete = 0x445170, footing = 0x232e4a, beam = 0x384462, silver = 0x89aacc
const gold = 0xffb053, ice = 0x54deff, blue = 0x3686ff, white = 0xfff2ce

// A periodic slope field made from two families of short wind waves.
// Sampling it at different angles and speeds keeps the glints from swimming
// with the chase camera, while mipmaps soften the distant ripples.
function rippleField() {
  const random = rng(701)
  const data = new Uint8ClampedArray(256 * 256 * 4)
  const sine = Float32Array.from({ length: 256 }, (_, i) => Math.sin(tau * i / 256))
  const waves = Array.from({ length: 22 }, (_, i) => {
    const k = 5 + i * 2, a = tau * random()
    return [Math.round(k * Math.cos(a)), Math.round(k * Math.sin(a)), Math.floor(random() * 256)]
  })
  for (let z = 0; z < 256; z++) for (let x = 0; x < 256; x++) {
    let dx = 0, dz = 0, h = 0
    for (let j = 0; j < waves.length; j++) {
      const w = waves[j], phase = w[0] * x + w[1] * z + w[2]
      const gain = 1 / (j + 2.5)
      const s = sine[phase & 255] * gain
      dx += s * w[0]
      dz += s * w[1]
      h += sine[(phase + 64) & 255] * gain
    }
    const idx = 4 * (z * 256 + x)
    data[idx] = 128 + dx * 10
    data[idx + 1] = 128 + dz * 10
    data[idx + 2] = 128 + h * 95
    data[idx + 3] = 255
  }
  const texture = new T.DataTexture(new Uint8Array(data.buffer), 256, 256)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = texture.needsUpdate = true
  return texture
}

function water(parent, archZ, boats) {
  const uniforms = T.UniformsUtils.clone(T.UniformsLib.fog)
  uniforms.ripples = { value: rippleField() }
  uniforms.t = { value: 0 }
  uniforms.archZ = { value: archZ }
  uniforms.boats = { value: boats }
  const material = new T.ShaderMaterial({
    uniforms, fog: true,
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec3 pn;
      void main() {
        pn = (modelMatrix * vec4(position, 1.)).xyz + vec3(0., 0., 10450.);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      varying vec3 pn;
      uniform sampler2D ripples;
      uniform float archZ, t;
      uniform vec2 boats[3];
      float streak(float offset, float spread) {
        float k = offset / spread;
        return 1. / (1. + k * k);
      }
      void main() {
        vec2 p = pn.xz;
        vec3 view = normalize(vec3(p.x, -1.5, p.y - 10450.) - cameraPosition);
        vec2 skew = mat2(.94, -.34, .34, .94) * p;
        vec3 a = texture2D(ripples, p * vec2(.027, .084) + t * vec2(.008, -.022)).rgb - .5;
        vec3 b = texture2D(ripples, skew * vec2(.009, .026) + t * vec2(.006, .011)).rgb - .5;
        vec3 c = texture2D(ripples, p.yx * vec2(.005, .014) - t * vec2(.009, .007)).rgb - .5;
        vec2 slope = .26 * a.xy + .18 * b.xy + .12 * c.yx;
        vec3 ray = reflect(view, normalize(vec3(slope.x, 1., slope.y)));
        float fresnel = .29 + .71 * pow(1. - clamp(abs(view.y), 0., 1.), 3.);
        vec3 tint = vec3(.008, .031, .063) * (1. + b.z * .55 + a.z * .25);
        vec3 sky = vec3(.026, .074, .153) * (.46 + .54 * (1. - abs(ray.y)));
        float moon = max(0., dot(ray, normalize(vec3(-.21,.305,-1.))));
        sky += vec3(.49, .78, 1.) * (2.9 * pow(moon, 360.) + .31 * pow(moon, 32.));

        // Intersect the perturbed reflection with the opposite quay. Street
        // lamps are spaced to match the promenade mesh on both banks.
        float bank = ray.z < 0. ? -330. : 330.;
        float reach = abs(bank - p.y) / max(.025, abs(ray.z));
        float shoreX = p.x + reach * ray.x;
        bool bend = p.y < -330. || (ray.z < 0. && shoreX > 11. && shoreX < 315.);
        if (bend) {
          float recess = smoothstep(1118.,1142.,-p.y) * (1.-smoothstep(1598.,1622.,-p.y));
          float across = ray.x < 0. ? 11. - 17.5 * recess : 315.;
          float along = ray.z < 0. ? -1970. : 330.;
          reach = min(abs(across - p.x) / max(.01,abs(ray.x)),abs(along - p.y) / max(.01,abs(ray.z)));
          shoreX = p.y + reach * ray.z + 10.;
        }
        float height = ray.y * reach - 1.5;
        float lamp = abs(mod(shoreX + 10., 20.) - 10.);
        float tower = floor(shoreX / 17.);
        float wall = fract(sin(tower * 8.47) * 335.34);
        vec3 skyline = mix(vec3(.1,.28,.57),vec3(.76,.34,.14), wall);
        float windows = .14 + .86 * smoothstep(.36,.8,fract(height * .24 + wall));
        sky += skyline * windows * (1. - smoothstep(12. + wall * 96., 24. + wall * 96., abs(height)));
        sky += vec3(1.6,.78,.24) * streak(lamp, 1.8) * streak(height - 5., 2.8);

        // Reflect the two illuminated deck edges and inclined arch crowns
        // analytically, without a second scene render.
        vec2 travel = ray.xz / max(.035, ray.y);
        vec2 deck = p + 12. * travel;
        float lane = abs(deck.x) - 35.;
        float cut = (1. - smoothstep(232., 320., abs(deck.y))) * smoothstep(.01, .12, ray.y);
        vec3 bridge = vec3(.06,.63,1.6) * streak(lane + 4., .68)
                    + vec3(1.,.36,.084) * streak(lane - 4., .63);
        bridge += vec3(1.5,.87,.36) * streak(lane, 2.) * streak(mod(deck.y + 12., 24.) - 12., 1.2);
        sky = mix(sky, vec3(.012,.027,.058), .73 * cut * (1. - smoothstep(3.,5.,abs(lane))));
        sky += cut * bridge;
        vec2 bow = p + 74. * travel;
        float arch = (bow.y - archZ) / 156.;
        float arc = sqrt(max(0., 1. - arch * arch));
        sky += vec3(.18,.78,1.7) * arc * streak(abs(bow.x) - (35. - 20. * arc), 2.1);
        if (bend) {
          // The second bridge crosses the new branch diagonally. Trace its
          // red bow, amber deck lights and the moving cabin reflections.
          vec2 pier = p + 19. * travel;
          float rail = pier.y + 1740. - .29 * pier.x;
          sky += vec3(1.35,.42,.09) * streak(rail, 4.);
          vec2 crown = p + 61. * travel;
          float q = (crown.x - 152.) / 132.;
          sky += vec3(1.95,.055,.018) * max(0., 1. - q*q)
               * streak(crown.y + 1740. - .29 * crown.x, 5.);
          sky += vec3(.07,.57,1.12) * streak(p.x - 11., 1.75) * (.65 + b.z);
          for (int i = 0; i < 3; i++) {
            vec2 hull = p - boats[i];
            vec2 cabin = (hull + 3. * travel) * vec2(.38,.099);
            sky += vec3(1.3,.56,.16) / (1. + dot(cabin,cabin));
            float wake = streak(abs(hull.x) - abs(hull.y) * .23, 1.45);
            sky += vec3(.045,.17,.32) * wake * (1. - smoothstep(6.,29.,abs(hull.y))) * (1. + a.z);
          }
        }
        vec3 color = mix(tint, sky, fresnel);
        if (!bend) color *= .62 + .38 * smoothstep(1., 12., abs(abs(p.x) - 35.));
        gl_FragColor = vec4(color, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(2000, 2 * shore).rotateX(-Math.PI / 2), material)
  mesh.position.y = -1.5
  parent.add(mesh)
  return material
}

function embankment(frame, lights, side) {
  const p = (x, y, bank) => vec(x, y, side * (shore + bank))
  const banks = side > 0 ? [[-970, -40], [-30, 30], [40, 970]] : [[-970, -40], [-30, 11], [315, 970]]
  for (const [start, end] of banks) {
    frame.block((start + end) / 2, -1.02, side * shore, end - start, 2.04, 1.4, footing)
    const band = (a, h, b, H, tint) => frame.quad(p(start, h, a), p(end, h, a), p(end, H, b), p(start, H, b), tint)
    band(0, 0, 5, 2.8, 0x344269)
    band(5, 2.8, 11, 2.8, 0x6c605f)
    band(11, 2.8, 18, .02, 0x163435)
    band(18, .02, 27, .02, 0x2e3446)
    for (let x = start; x < end; x += 10) {
      frame.tube([p(x, 0, 0), p(x, 2.8, 5)], .1, concrete, 4)
      frame.tube([p(x, 2.8, 5), p(x, 4, 5)], .069, silver, 4)
      if (x % 20 !== 0 || Math.abs(x) === 40) continue
      frame.tube([p(x, 2.8, 8), p(x, 7.3, 8), p(x, 7.7, 6.5)], .1, silver)
      lights.block(x, 7.62, side * (shore + 6.4), .48, .24, 1.1, gold)
      lights.block(x, 1.5, side * (shore + 2.5), .25, .45, 1.14, ice)
    }
    frame.tube([p(start, 4, 5), p(end, 4, 5)], .074, silver)
    lights.tube([p(start, 2.92, 5), p(end, 2.92, 5)], .113, gold)
  }
}

function deckHeight(z) {
  const t = T.MathUtils.smoothstep(Math.abs(z), 232, 339)
  return 10.8 - t * 10.74
}

function viaduct(frame, lights, side) {
  const x = deckX * side
  // The eastbound deck curves over the confluence and lands beyond the
  // opposite promenade. Its parapets, lamps and footings share this frame.
  const radius = 144, tangent = 216, turn = radius * Math.PI / 2
  const p = (dx, y, z) => {
    if (side < 0 || z >= -tangent) return vec(x + side * dx, y + deckHeight(z), z)
    const u = -z - tangent, a = Math.min(turn, u) / radius
    const runout = Math.max(0, u - turn)
    const h = 10.8 - 10.74 * T.MathUtils.smoothstep(runout, 107, 176)
    return vec(x + radius - (radius - dx) * Math.cos(a) + runout,
      y + h, -tangent - (radius - dx) * Math.sin(a))
  }
  for (let z = side < 0 ? -354 : -618; z < 354; z += 6) {
    const section = (a, h, b, H, tint, target = frame, length = 6) =>
      target.quad(p(a, h, z), p(a, h, z + length), p(b, H, z + length), p(b, H, z), tint)
    section(-4.25, 0, 4.25, 0, 0x212943)
    section(-3.2, -1.65, 3.2, -1.65, footing)
    section(-.07, .015, .07, .015, 0xd5dadf, frame, 3.4)
    for (const s of [-1, 1]) {
      section(s * 3.2, -1.65, s * 4.25, 0, beam)
      section(s * 4.25, .8, s * 4.25, 0, concrete)
      section(s * 4.25, .8, s * 4.02, .8, silver)
      section(s * 4.02, .8, s * 4.02, 0, footing)
      section(s * 3.65, .02, s * 3.81, .02, 0xe1bc90)
      section(s * 4.3, .31, s * 4.3, .61, s === -1 ? ice : gold, lights)
    }
    if (z % 24 !== 0 || z > 314 || z < (side < 0 ? -314 : -596)) continue
    frame.tube([p(-4, .8, z), p(-4, 5, z), p(-3, 6, z), p(-1.64, 6, z)], .105, silver, 6)
    lights.tube([p(-2.4, 5.95, z), p(-1.42, 5.95, z)], .17, white)
    if (z % 48 !== 0) continue
    const base = p(0, 0, z)
    if (base.y < 3.6) continue
    frame.tube([base.clone().setY(-2), p(0, -3.5, z), p(0, -1.2, z)], [1.39, 1.2, 1.91], concrete, 10)
    frame.tube([p(-3.6, -1.93, z), p(3.6, -1.93, z)], .87, beam, 8)
    frame.block(base.x, -.45, base.z, 4.65, 2.2, 4.85, footing)
    lights.block(base.x, .64, base.z, 4.68, .16, 4.88, blue)
  }
}

// The bow faces lean inward as they rise. Their closest approach is 15m
// from the race axis, with no transom over the rider's flight path.
function suspension(frame, lights, centre, side) {
  const cap = 88
  const rib = (t, offset = 0, dy = 0) => {
    const lift = Math.sin(t)
    // Splay the chords at their feet to straddle the carriageways.
    const spread = (1 - lift) ** 3
    const shift = offset + spread * (1.12 * offset - 2.95)
    return vec(side * (deckX - 20 * lift + shift),
      10.8 + cap * lift + dy, centre + archSpan * Math.cos(t))
  }
  const path = (offset, dy) => Array.from({ length: 73 }, (_, i) => rib(i * Math.PI / 72, offset, dy))
  for (const dir of [-1, 1]) {
    const anchor = centre + dir * archSpan
    const x = side * deckX
    frame.block(x, 3.5, anchor, 11, 11, 9, concrete)
    frame.block(x, -.28, anchor, 14, 2.6, 14, footing)
    lights.block(x, .99, anchor, 14.25, .3, 14.25, gold)
    for (const edge of [-1, 1]) {
      const xx = x + side * edge * 4.9
      frame.block(xx, 10, anchor, 2.3, 4.6, 6.72, beam)
      lights.block(xx, 12.3, anchor, 2.35, .36, 6.76, white)
    }
  }
  // Twin tubular chords and a Warren web form a real three-dimensional arch.
  frame.tube(path(-.9, 0), 1.05, 0x31589c, 12)
  frame.tube(path(3.68, 0), .84, 0x445675, 10)
  lights.tube(path(-1.85, .1), .42, ice)
  lights.tube(path(3.68, .77), .39, gold)
  lights.tube(path(-1.04, -.96), .2, white)
  for (let i = 0; i < 36; i++) {
    const t = i * Math.PI / 36
    const a = rib(t, -.9), b = rib(t + Math.PI / 72, 3.68), c = rib(t + Math.PI / 36, -.9)
    frame.tube([a, b, c], .31, silver)
    if (i % 2 === 0) lights.tube([rib(t, -.9), rib(t, 3.68)], .15, blue, 5)
  }
  for (let i = -17; i <= 17; i++) {
    const d = i * 8
    const t = Math.acos(d * .81 / archSpan)
    const crown = rib(t, 3.68)
    const anchor = vec(side * (deckX + 4.25), 10.64, centre + d)
    frame.tube([anchor, crown], .114, silver, 6)
    frame.tube([anchor, anchor.clone().lerp(crown, .085)], [.45, .22], beam)
    lights.tube([crown, crown.clone().lerp(anchor, i % 2 ? .12 : .23)], .176, i % 2 ? blue : ice)
    if (!(i % 2)) {
      const point = vec(side * (deckX - 4.25), 10.66, centre + d)
      const top = rib(t, -.85)
      frame.tube([point, top], .107, 0x96b4d3, 6)
      lights.tube([point, point.clone().lerp(top, .16)], .184, gold)
    }
  }
  for (const t of [Math.PI * .25, Math.PI * .5, Math.PI * .75]) {
    const tip = rib(t, -.86, 1.37)
    lights.block(tip.x, tip.y, tip.z, .8, .74, .84, 0xff2447)
  }
}

export function createNightRiver(scene, course) {
  const crossing = course.sections.find(s => s.label === 'keelung')
  const centre = crossing.main.end.z + crossing.main.size * .5 - middle
  const root = new T.Group()
  root.position.z = middle
  scene.add(root)
  const boats = Array.from({ length: 3 }, () => new T.Vector2())
  const material = water(root, centre, boats)
  const downstream = createNightEmbankment(scene, course, material, boats)
  const frame = new Surface(), leds = new Surface()
  for (const side of [-1, 1]) {
    embankment(frame, leds, side)
    viaduct(frame, leds, side)
    suspension(frame, leds, centre, side)
  }
  for (const surface of [frame, leds]) {
    const material = new T.MeshBasicMaterial({
      vertexColors: true, side: T.DoubleSide,
      color: new T.Color().setScalar(surface === leds ? 3.8 : 1)
    })
    root.add(new T.Mesh(surface.geometry(), material))
  }
  return (pose, race) => {
    root.visible = pose.p.z > -10960 && pose.p.z < middle + 1500
    material.uniforms.t.value = race.time
    downstream(pose, race)
  }
}
