import * as T from 'three'
import { Surface, vec, tau, rng } from './bank-geometry.js'

const { cos, sin } = Math
export const cyan = new T.Color(.11, 2.9, 5.1), amber = new T.Color(4.6, 1.42, .16)
export const polar = (angle, radius, z) => vec(radius * cos(angle), radius * sin(angle), z)

// Revolved panels with individually bevelled forward/back faces. The
// coordinates are local to the ring axis, not the horizontal world plane.
export function band(surface, radius, thickness, z, depth, tint, start = 0, length = tau, count = 64) {
  const inner = radius - thickness, back = z - depth
  let a = start
  for (let i = 1; i <= count; i++) {
    const b = start + length * i / count
    const A = polar(a, radius, z), B = polar(b, radius, z)
    const C = polar(b, inner, z), D = polar(a, inner, z)
    const E = polar(a, radius, back), F = polar(b, radius, back)
    const G = polar(b, inner, back), H = polar(a, inner, back)
    surface.quad(A, B, C, D, tint)
    surface.quad(H, G, F, E, tint)
    surface.quad(A, E, F, B, tint)
    surface.quad(D, C, G, H, tint)
    if (i === 1 && length < tau) surface.quad(D, H, E, A, tint)
    if (i === count && length < tau) surface.quad(C, B, F, G, tint)
    a = b
  }
}

export function assemble(metal, lights, materials) {
  const group = new T.Group()
  for (const [surface, mat] of [[metal, materials.hull], [lights, materials.emitter]]) {
    if (!surface.faces.length) continue
    const mesh = new T.Mesh(surface.geometry(), mat)
    mesh.receiveShadow = surface === metal
    group.add(mesh)
  }
  return group
}

function rotor(materials, radius, signal, count) {
  const shell = new Surface(), light = new Surface()
  band(shell, radius + 1.8, 1.8, .5, 2.4, 0x253249)
  band(light, radius, .23, .5, 2.66, signal)
  band(light, radius + 1.8, .15, .51, 2.4, signal)
  for (let i = 0; i < count; i++) {
    const a = tau * i / count, seg = tau / count
    band(shell, radius + 3.4, 2.78, .95, 3.4, i % 4 ? 0xbecfe6 : 0xf27c28, a, seg * .91, 5)
    band(shell, radius + 2.9, 1.76, 1.12, .21, 0x182538, a + seg * .1, seg * .72, 5)
    band(light, radius + 2.48, .43, 1.16, .13, signal, a + seg * .16, seg * .59, 5)
    if (i % 3 !== 0) continue
    for (const offset of [.12, .74]) {
      const t = a + seg * offset
      shell.tube([polar(t, radius + 2.7, -1), polar(t, radius + 6.5, -3)], [.49, .23], 0xd2def4)
      light.tube([polar(t, radius + 6.5, -3), polar(t, radius + 7.1, -3.4)], .26, signal)
    }
  }
  return assemble(shell, light, materials)
}

function plasma() {
  return new T.Mesh(new T.CylinderGeometry(10.2, 10.2, 49, 64, 1, true).rotateX(Math.PI / 2),
    new T.ShaderMaterial({
      side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      uniforms: { clock: { value: 0 } },
      vertexShader: `varying vec2 v; void main(){
        v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `varying vec2 v; uniform float clock;
        void main(){
          float phase=6.28318*(v.x*5.+v.y*1.9+clock);
          float filaments=pow(abs(sin(phase)),22.);
          float jet=pow(.5+.5*sin(71.*v.y+clock*17.),12.);
          float edge=smoothstep(0.,.2,v.y)*smoothstep(0.,.23,1.-v.y);
          gl_FragColor=vec4(vec3(.17,.74,1.5),(.12+.74*filaments+.48*jet)*edge);
        }`
    }))
}

// The optional challenge uses luminous rings rather than solid obstacles.
// Their lower edge is above a grounded rider and the blue paint marks
// the interval that places the wheels near the top of a low-gravity jump.
function makeLinks(scene, course, materials) {
  const shell = new Surface(), light = new Surface(), strip = new Surface()
  band(light, 2.05, .19, .18, .4, amber)
  for (let i = 0; i < 12; i++) {
    const a = i * tau / 12
    band(shell, 2.32, .25, .19, .4, 0xe69832, a, .416, 6)
    band(light, 2.28, .12, .2, .05, cyan, a + .035, .14, 4)
  }
  const ring = assemble(shell, light, materials)
  for (let i = 0; i < 8; i++) {
    const z = 60 + i * 7
    for (const x of [-1, 1]) {
      strip.quad(vec(0,.026,z), vec(1.6*x,.026,z+2), vec(1.6*x,.026,z+4), vec(0,.026,z+2), cyan)
    }
  }
  const pad = new T.Mesh(strip.geometry(), materials.emitter)
  const links = course.events.filter(e => e.kind === 'uplink').map(e => {
    const base = new T.Group()
    base.position.copy(course.at(e.d).p)
    base.position.x += e.x
    const hoop = ring.clone()
    hoop.position.y = 4.15
    base.add(hoop, pad.clone())
    scene.add(base)
    return { base, hoop, e }
  })
  return r => {
    for (const { base, hoop, e } of links) {
      base.visible = r.d > e.d - 485 && r.d < e.d + 1 && !r.taken.has(e)
      hoop.rotation.z = r.time * .86
    }
  }
}

export function injector(scene, course, materials) {
  const ascent = course.sections.find(s => s.kind === 'ascent')
  const d = ascent.ignition, where = course.at(d)
  const stage = new T.Group()
  stage.position.copy(where.p).addScaledVector(where.up, 2.5)
  stage.quaternion.copy(where.q)
  scene.add(stage)
  const front = rotor(materials, 12.3, cyan, 18)
  const outer = rotor(materials, 19.2, amber, 24)
  const rear = rotor(materials, 14.6, cyan, 15)
  const field = plasma()
  stage.add(front, outer, rear, field)
  front.position.z = 10
  rear.position.z = -13
  const guides = new Surface(), rays = new Surface()
  // Two interleaved copper coils wound along the track frame.
  for (const side of [-1, 1]) {
    const path = [], inner = []
    for (let j = 0; j <= 196; j++) {
      const t = j / 196, a = 3 * tau * t
      const f = course.at(d - 94 + t * 188)
      const p = f.p.clone().addScaledVector(f.up, 2.5)
      const radial = f.right.multiplyScalar(side * cos(a)).addScaledVector(f.up, side * sin(a))
      const r = 11.54 + 13 * (2 * t - 1) ** 2
      path.push(p.clone().addScaledVector(radial, r))
      inner.push(p.addScaledVector(radial, r - .53))
    }
    guides.tube(path, .6, 0xe27531, 10)
    rays.tube(inner, .24, amber, 8)
  }
  const helix = assemble(guides, rays, materials)
  scene.add(helix)
  const ports = [], random = rng(3283)
  for (let n = 0; n * 222 < ascent.main.size; n++) {
    const beams = new Surface(), supports = new Surface()
    const start = ascent.start + n * 222
    for (let i = 0; i < 6; i++) {
      const dist = start + i * 37
      if (dist >= ascent.end || Math.abs(dist - d) < 101) continue
      const f = course.at(dist)
      for (const side of [-1, 1]) {
        const at = (x, h, z) => f.p.clone().addScaledVector(f.right, side * x).addScaledVector(f.up, h).addScaledVector(f.f, z)
        supports.tube([at(3.6,-1,0),at(7.2,-.6,0),at(8.26,2.9,0)], [.9,.62,.31], 0x556a87, 8)
        beams.tube([at(7.56,.35,.2),at(8.26,2.9,.2)], .31, dist < d ? amber : cyan)
      }
    }
    if (start > d - 200) {
      for (let j = 0; j < 130; j++) {
        const f = course.at(start + random() * Math.min(222, ascent.end - start))
        const a = random() * tau, radius = 14 + random() * 75
        const p = f.p.clone().addScaledVector(f.right, radius*cos(a)).addScaledVector(f.up, radius*sin(a))
        beams.tube([p, p.clone().addScaledVector(f.f, 14 + random() * 62)], [.015, .038 + random() * .11],
          j % 13 ? cyan : amber, 3)
      }
    }
    const group = assemble(supports, beams, materials)
    scene.add(group)
    ports.push({ group, start })
  }
  const links = makeLinks(scene, course, materials)
  return r => {
    stage.visible = helix.visible = r.d > d - 1130 && r.d < d + 140
    front.rotation.z = r.time * .43
    outer.rotation.z = -r.time * .27
    rear.rotation.z = r.time * .8
    field.material.uniforms.clock.value = r.time
    for (const { group, start } of ports) group.visible = r.d > start - 670 && r.d < start + 287
    links(r)
  }
}
