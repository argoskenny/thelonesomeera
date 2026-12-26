import * as T from 'three'
import { frame, tubeMouth, tubePosition } from './course.js'
import { paint, Surface, vec } from './bank-geometry.js'
import { crestWindow } from './race.js'

const aqua = new T.Color(.12, 1.77, 3.4)
const rose = new T.Color(2.85, .082, .88)
const ivory = new T.Color(2.8, 2.15, 1.1)
const material = () => new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })

function place(group, surface, mat) {
  const mesh = new T.Mesh(surface.geometry(), mat)
  mesh.receiveShadow = true
  group.add(mesh)
  return mesh
}

// Roll a flat nine-metre strip into the bore at each end. Sample the full
// contact profile laterally as well as along the road, including its normals.
function mouths(group, s) {
  const panels = new Surface(), edge = new Surface()
  const point = (d, x) => {
    const f = tubePosition(s, s.start + d, x, s.main.sample(d, frame()))
    f.p.addScaledVector(f.right, x)
    return f
  }
  for (const start of [0, s.main.size - tubeMouth]) {
    const n = 36
    for (let j = 0; j <= tubeMouth; j++) {
      const d = start + j
      for (let i = 0; i <= n; i++) {
        const f = point(d, i * 9 / n - 4.5)
        const k = panels.positions.length / 3
        panels.vertex(f.p, f.up, new T.Color(0x374259), i / n, d / 9)
        if (i && j) panels.faces.push(k-n-2, k-n-1, k-1, k-1, k-n-1, k)
      }
    }
    for (const side of [1, -1]) {
      const line = []
      for (let d = start; d <= start + tubeMouth; d++) line.push(point(d, side * 4.38).p)
      edge.tube(line, .057, side > 0 ? aqua : rose)
    }
  }
  place(group, panels, new T.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .36 }))
  // Two high lines in the glass are marked by split chevrons, one on each
  // side. Their centres match the physical magnetic drive threshold.
  for (const side of [1, -1]) {
    const strip = side > 0 ? aqua : rose
    for (let d = 213; d < s.main.size - 202; d += 11) {
      const p = (a, z) => {
        const f = point(d + z, side * a)
        return f.p.addScaledVector(f.up, .05)
      }
      for (const sign of [-1, 1]) {
        edge.quad(p(3.56, 0), p(3.56 + sign * .44, -2), p(3.56 + sign * .44, -.75), p(3.56, 1.25), strip)
      }
    }
  }
  place(group, edge, material())
}

// A thin illuminated scoring plane, with all solid uprights outside the
// playing surface. The roof of the light arch is above a full manual jump.
function gates(parent, course) {
  const gates = course.events.filter(e => e.kind === 'relay')
  const colors = [aqua, rose, aqua, ivory]
  const points = new Surface()
  for (const e of gates) {
    const p = course.at(e.d).p
    const color = colors[e.index]
    const loc = (x, y, z = 0) => p.clone().add(vec(e.x + x, y, z))
    const path = [[-1.76,.02],[-1.76,3.1],[-.95,4],[.95,4],[1.76,3.1],[1.76,.02]]
    for (const gain of [1, 1.09]) {
      points.tube(path.map(([x,y]) => loc(x * gain,y * gain)), gain === 1 ? .085 : .032, color, 8)
    }
    for (const side of [-1, 1]) {
      const x = side * 1.67
      for (let i = 0; i < 4; i++) {
        points.tube([loc(x, .18 + i*.3), loc(x, .33 + i*.3)], .052, ivory)
      }
      // Paint the two edges of the approach in the same hue as the base.
      for (let i = 0; i < 6; i++) {
        const z = i * 5
        points.quad(loc(x,.027,z),loc(x-.17*side,.027,z),loc(x-.17*side,.027,z+3),loc(x,.027,z+3),color)
      }
      points.quad(loc(0,.024,1),loc(x,.024,3),loc(x,.024,4.1),loc(0,.024,2.1),color)
    }
    const tex = paint(256, 256, ctx => {
      ctx.beginPath()
      ctx.moveTo(128, 6)
      ctx.lineTo(250, 128)
      ctx.lineTo(128, 250)
      ctx.lineTo(6, 128)
      ctx.closePath()
      ctx.lineWidth = 12
      ctx.fillStyle = '#07172e'
      ctx.fill()
      ctx.strokeStyle = 'white'
      ctx.stroke()
      ctx.font = '900 136px Arial'
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'
      ctx.fillText(e.index === 3 ? 'H' : String(e.index + 1),128,175)
    })
    const badge = new T.Mesh(new T.PlaneGeometry(1.54,1.54), new T.MeshBasicMaterial({
      map: tex, alphaTest: .5, color
    }))
    badge.position.copy(loc(0,4.1,.1))
    parent.add(badge)
  }
  place(parent, points, material())
}

function boardwalk(group, s, events) {
  const beams = new Surface(), led = new Surface(), marks = new Surface()
  const local = (f, x, y) => f.p.clone().addScaledVector(f.right, x).addScaledVector(f.up, y)
  const at = d => s.main.sample(d, frame())
  const amber = new T.Color(2.3, .52, .06)
  for (let d = 2; d < s.main.size - 2; d += 7) {
    const f = at(d)
    // Articulated steel cradles sit on pairs of transverse flotation cells.
    for (const side of [-1,1]) {
      const center = local(f, side*3.8, -.51), base = center.clone().setY(-1.52)
      beams.tube([center,base],.29,0xa5bccc,8)
      const end = offset => base.clone().addScaledVector(f.f,offset).setY(-1.53)
      beams.tube([end(-3.25),end(-2.7),end(2.7),end(3.25)], [.38,1.06,1.06,.38], 0xfe8120, 12)
      for (const band of [-2, 2]) beams.tube([end(band), end(band+.22)], 1.09, 0x15283d, 12)
      if (d % 14 === 2) {
        led.tube([local(f,side*4.71,.81),local(f,side*4.71,1.08)], .11, amber,8)
      }
    }
    beams.tube([local(f,-4.7,-.52),local(f,4.7,-.52)], .18, 0x849cb7,8)
  }
  for (const e of events.filter(e => e.kind === 'crest')) {
    const end = e.d - s.start
    const p = (d,x) => local(at(d),x,.052)
    for (let i = 0; i < crestWindow; i++) {
      const d = end - i
      for (const side of [-1,1]) {
        const x = 4.12 * side
        marks.quad(p(d,x), p(d,0), p(d-1,0), p(d-1,x), 0x095681)
        if (i % 5 === 0) {
          const high = (z,w) => local(at(z),w,.087)
          led.quad(high(d,x), high(d+1.4,0), high(d+.51,0),high(d-.89,x),i < 5 ? ivory : aqua)
        }
      }
    }
  }
  place(group, beams, new T.MeshStandardMaterial({ vertexColors: true, roughness: .55 }))
  place(group, marks, material())
  place(group, led, material())
}

export function createNightChallenges(scene, course) {
  const groups = []
  const insert = (s, build, distance) => {
    const group = new T.Group()
    build(group)
    scene.add(group)
    groups.push({ group, s, distance })
  }
  for (const s of course.sections) {
    if (s.kind === 'tube') insert(s, g => mouths(g,s), 590)
    if (s.kind === 'pontoon') insert(s, g => boardwalk(g,s,course.events), 630)
    if (s.arena) insert(s, g => gates(g,course), 320)
  }
  return (pose, r) => {
    for (const { group, s, distance } of groups) group.visible = r.d > s.start - distance && r.d < s.end + 35
  }
}
