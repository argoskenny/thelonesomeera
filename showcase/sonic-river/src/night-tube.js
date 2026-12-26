import * as T from 'three'
import { Surface, vec, tau } from './bank-geometry.js'
import { tubeMouth } from './course.js'

const { sin, cos, min } = Math
const runningRadius = 8
const ice = new T.Color(.07, 1.83, 3.75)
const rose = new T.Color(3.2, .058, 1.26)
const gold = new T.Color(3.15, 1.24, .093)
const point = (a, radius, d) => vec(sin(a) * radius, -cos(a) * radius, -d)

// The flat 9 m wide approach initially has its corners 9.18 m from the
// axis. Follow the deck's blend into the wall without cutting those corners.
function bore(length, d) {
  const t = T.MathUtils.smoothstep(min(d, length - d), 0, tubeMouth)
  // Leave 8 mm beyond the tyre path for the chord error of the glass.
  return runningRadius + .088 + 1.47 * (1 - t)
}

// Draw the entire inner lining in one pass. The lower panes are laminated
// with a denser traction layer. Above eye level the city shows through.
function lining(length, time) {
  const positions = [], uvs = [], faces = []
  const segments = 128
  const stations = []
  for (let d = 0; d < length; d += 5) {
    if (min(d, length - d) <= tubeMouth || d % 40 === 0) stations.push(d)
  }
  stations.push(length)
  for (const d of stations) {
    const radius = bore(length, d)
    for (let i = 0; i <= segments; i++) {
      const a = tau * (i / segments - .5)
      const ix = positions.length / 3
      positions.push(sin(a) * radius, -cos(a) * radius, -d)
      uvs.push(a, d)
      if (i && d) {
        const prev = ix - segments - 1
        faces.push(prev - 1, prev, ix, prev - 1, ix, ix - 1)
      }
    }
  }
  const wall = new T.BufferGeometry()
  wall.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  wall.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  wall.setIndex(faces)
  return new T.Mesh(wall, new T.ShaderMaterial({
    transparent: true, depthWrite: true, uniforms: { time },
    vertexShader: `
      varying vec2 pane;
      varying float rangeZ;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.);
        rangeZ = -eye.z;
        pane = uv;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      uniform float time;
      varying vec2 pane;
      varying float rangeZ;
      float border(float d, float halfWidth, float filterWidth) {
        return 1. - smoothstep(halfWidth - filterWidth, halfWidth + filterWidth, abs(d));
      }
      // Signed distance to the nearest cell of a hexagonal contact mesh.
      float cell(vec2 p) {
        vec2 size = vec2(1., 1.73205);
        vec2 a = mod(p, size) - size * .5;
        vec2 b = mod(p + size * .5, size) - size * .5;
        vec2 v = abs(dot(a, a) < dot(b, b) ? a : b);
        return .5 - max(v.x, dot(v, vec2(.5, .866025)));
      }
      void main() {
        float a = pane.x;
        float s = pane.y;
        float arc = a * 8.;
        float width = 8.37758;
        float seam = abs(mod(arc, width) - .5 * width);
        float seamAA = max(.004, fwidth(arc) * .62);
        float layer = smoothstep(.06, .78, cos(a));
        float fine = 1. - smoothstep(10., 38., rangeZ);
        float detail = 1. - smoothstep(42., 145., rangeZ);
        float port = smoothstep(-.24, .24, sin(a));
        vec3 strip = mix(vec3(1.74, .032, .60), vec3(.023, 1.01, 2.07), port);
        float mesh = cell(vec2(arc, s) * 2.38732);
        float line = border(mesh, .028, max(.006, fwidth(mesh))) * fine;
        float rib = abs(mod(s + 18.75, 37.5) - 18.75);
        float pulse = abs(mod(s - 24. * time + 36., 72.) - 36.);
        float run = exp2(-pulse * .44);
        float rail = border(seam, .064, seamAA);
        float bevel = border(seam, .21, seamAA);
        float glow = exp2(-seam * 1.78);
        float hash = abs(mod(s + 4., 8.) - 4.);
        float mark = border(seam - .42, .045, seamAA)
          * border(hash, 1.1, max(.01, fwidth(s))) * detail;
        vec3 base = mix(vec3(.022,.074,.131), vec3(.015,.027,.063), layer);
        base += vec3(.03,.05,.073) * line;
        base *= .77 + .23 * smoothstep(.8, 3., rib);
        base += strip * (.024 + .047 * detail) * glow;
        base += vec3(.021,.043,.071) * (1. - smoothstep(0., 3., rib));
        base = mix(base, vec3(.009,.015,.029), bevel * .72);
        base += strip * (rail * (.78 + run * 1.72) + run * glow * .31) * (.21 + .79 * detail);
        base += vec3(.33,.55,.68) * mark;
        float alpha = mix(.215, .934, layer);
        alpha = max(alpha, max(bevel * .9, mark * .84));
        float haze = smoothstep(85., 385., rangeZ);
        gl_FragColor = vec4(mix(base, vec3(.009,.017,.054), haze), alpha);
      }`
  }))
}

// Sweep the chamfered collars, insulating gaskets and emitter lenses
// around a common centre. All coordinates are outside the riding surface.
function band(batch, d, r, nextD, nextR, tint, from = 0, to = tau) {
  const n = Math.ceil((to - from) * 96 / tau)
  for (let i = 0; i < n; i++) {
    const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n
    batch.quad(point(a, r, d), point(b, r, d), point(b, nextR, nextD), point(a, nextR, nextD), tint)
  }
}

function collar(steel, leds, r, d, index, portal) {
  const heavy = portal || index % 2 === 1
  const half = portal ? 1.18 : heavy ? .68 : .31
  const gauge = portal ? 1.37 : heavy ? .86 : .39
  const inner = r + .14, outer = inner + gauge
  band(steel, d - half, inner, d + half, inner, 0x35435c)
  band(steel, d - half + .15, outer, d + half - .15, outer, 0x3c526d)
  for (const side of [-1, 1]) {
    const z = d + side * half
    band(steel, z, inner, z + side * .11, inner + .15, 0xb8d7ee)
    band(steel, z + side * .11, inner + .15, z + side * .11, outer - .13, 0x4b607d)
    band(steel, z + side * .11, outer - .13, z - side * .15, outer, 0x8595a7)
  }

  for (let j = 0; j < 6; j++) {
    const a = tau * (j + .5) / 6
    const color = !heavy && index % 4 === 2 ? gold : j < 3 ? ice : rose
    const spread = portal ? .45 : heavy ? .32 : .16
    const depth = portal ? .29 : heavy ? .13 : .063
    band(leds, d - depth, inner - .025, d + depth, inner - .025, color, a - spread, a + spread)
    if (!heavy) continue
    const trim = d - half - .136
    band(leds, trim, inner + .16, trim, inner + gauge * .49, color, a - spread, a + spread)
    for (const side of [-1, 1]) {
      const u = a + side * (spread + .012)
      band(leds, trim, inner + .16, trim, outer - .18, gold, u - .01, u + .01)
    }
    // Raised housings for the individual induction coils.
    const span = portal ? .26 : .18
    const z = d - half * .83, z2 = d + half * .83
    band(steel, z, outer, z + .21, outer + .26, 0xc0d8e6, a - span, a + span)
    band(steel, z + .21, outer + .26, z2 - .21, outer + .26, 0x1c2f4a, a - span, a + span)
    band(steel, z2 - .21, outer + .26, z2, outer, 0x7995b1, a - span, a + span)
  }
}

function pier(steel, lights, r, d, y) {
  const p = (x, h) => vec(x, h, -d)
  const foot = -y - .75
  const top = -r - 1.39
  steel.tube([p(0, foot), p(0, foot + 2.6), p(0, foot + 3.7), p(0, top - 14),
    p(0, top - 11), p(0, top - .41), p(0, top + .56)],
    [2.13, 2.13, 1.59, 1.22, 1.59, 1.59, 2.4], 0x9ba8bf, 16)
  for (const side of [-1, 1]) {
    const anchor = point(side * .87, r + .54, d)
    const bend = p(side * 4.63, top - 2.65)
    steel.tube([p(0, top - 13), p(side * 2.4, top - 8.23), bend, anchor],
      [1.31, 1.02, .68, .51], 0x6d84a5, 10)
    lights.tube([p(side * 1.61, foot + 4), p(side * 1.35, top - 14)], .072, side > 0 ? ice : rose)
  }
  for (const h of [foot + 2.3, top - 10.4, top - .51]) {
    steel.tube([p(0, h), p(0, h + .39)], h > top - 11 ? 1.67 : 2.17, 0x294068, 16)
  }
}

export function createNightTube(scene, course) {
  const { size: length, end } = course.sections.find(s => s.kind === 'tube').main
  const start = -end.z - length, y = end.y + runningRadius
  const group = new T.Group()
  group.position.set(end.x, y, -start)
  group.name = 'Electromagnetic skyway'
  const steel = new Surface(), leds = new Surface()
  const time = { value: 0 }
  const glass = lining(length, time)
  // Composite the pane over exterior architecture before rider effects.
  glass.renderOrder = -3
  group.add(glass)

  const count = Math.round(length / 37.5)
  for (let i = 0; i <= count; i++) {
    const portal = i === 0 || i === count
    const d = T.MathUtils.clamp(i * length / count, 1.42, length - 1.42)
    const r = bore(length, d)
    collar(steel, leds, r, d, i, portal)
    if (i % 2) pier(steel, leds, r, d, y)
  }
  for (const angle of [0, .87, -.87, 2.55, -2.55]) {
    const rail = []
    for (let d = 0; d <= length; d += 5) rail.push(point(angle, bore(length, d) + .41, d))
    steel.tube(rail, angle ? .156 : .29, 0x253851, 8)
  }
  group.add(new T.Mesh(steel.geometry(), new T.MeshStandardMaterial({
    vertexColors: true, side: T.DoubleSide, metalness: .55, roughness: .37
  })))
  group.add(new T.Mesh(leds.geometry(), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })))
  scene.add(group)
  return (pose, race) => {
    const d = -pose.p.z - start
    group.visible = d > -885 && d < length + 40
    if (group.visible) time.value = race.time
  }
}
