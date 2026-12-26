import * as T from 'three'
import { Surface, paint, rng, vec } from './bank-geometry.js'

const sides = [-1, 1]
const teal = 0x348683, edge = 0x66b2a7, web = 0x285f62, joint = 0x285456
const grey = 0xc5beae, shade = 0x998f81, lamp = 0xfff5bf
const black = 0x25292a, yellow = 0xffb516, steelColor = 0x9c9f9a

// Project the finish in metre units onto each face. Tie holes, run-off
// streaks and the steel's paint chips retain their scale on sloped beams.
class Structure extends Surface {
  quad(a, b, c, d, color) {
    const i = this.positions.length / 3
    const n = vec().subVectors(b, a).cross(vec().subVectors(d, a)).normalize()
    const side = Math.abs(n.x) > Math.abs(n.z)
    const flat = Math.abs(n.y) > .7
    const tint = new T.Color(color)
    for (const p of [a, b, c, d]) {
      this.vertex(p, n, tint, (side && !flat ? p.z : p.x) / 4, (flat ? p.z : p.y) / 4)
    }
    this.faces.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
}

function finish(steel) {
  const rand = rng(steel ? 97 : 78)
  const map = paint(512, 512, (g, w, h) => {
    const base = g.createImageData(w, h)
    for (let i = 0; i < base.data.length; i += 4) {
      const color = (steel ? 235 : 220) + (rand() - .5) * 42
      base.data[i] = base.data[i + 1] = base.data[i + 2] = color
      base.data[i + 3] = 255
    }
    g.putImageData(base, 0, 0)
    for (const size of [12, 48, 132]) {
      for (let i = 0; i < 5200 / size; i++) {
        const x = w * rand(), y = h * rand()
        const stain = g.createRadialGradient(x, y, 0, x, y, size)
        stain.addColorStop(0, rand() > .5 ? '#68584c29' : '#ffffff3f')
        stain.addColorStop(1, '#b4ad9c00')
        g.fillStyle = stain
        g.fillRect(x - size, y - size, size * 2, size * 2)
      }
    }
    for (let i = 0; i < (steel ? 225 : 113); i++) {
      const x = rand() * w, y = steel ? rand() * h : Math.floor(rand() * 4) * 128
      const size = 3 + rand() ** 3 * (steel ? 42 : 176)
      const rust = g.createLinearGradient(0, y, 0, y + size)
      rust.addColorStop(0, steel ? '#bd4113cc' : '#92321275')
      rust.addColorStop(1, '#5c271100')
      g.fillStyle = rust
      g.fillRect(x, y, rand() ** 3 * 11 + 1, size)
    }
    if (!steel) {
      for (let i = 0; i < w; i += 128) {
        g.fillStyle = '#342e1f52'
        g.fillRect(0, i, w, 1.25)
        if (!(i % 256)) g.fillRect(i, 0, 1.25, h)
        g.fillStyle = '#ffffef5a'
        g.fillRect(0, i + 1.25, w, 1.3)
        for (let j = 0; j < w; j += 64) {
          g.fillStyle = '#73665c'
          g.fillRect(j + 19, i + 26, 4, 4)
          g.fillRect(j + 19, i + 98, 4, 4)
        }
      }
    }
  }, true)
  return new T.MeshStandardMaterial({ vertexColors: true, map, side: T.DoubleSide,
    roughness: steel ? .48 : .88, metalness: steel ? .34 : .02, bumpMap: map, bumpScale: steel ? .006 : .021 })
}

function hazard(s, x, y, z, width, side) {
  s.block(x, y + .96, z, width, 1.92, .055, black)
  const a = x - width * .5, b = a + width
  for (let i = 0; i < 4; i++) {
    const h = y + i * .48
    const p = (u, v) => vec(u, v + (u === a ? side === 1 : side === -1) * .255, z + .031)
    s.quad(p(a, h), p(b, h), p(b, h + .215), p(a, h + .215), yellow)
  }
}

// Build a flanged I section on the line joining two panel points. The
// transverse vector fixes the axes on the overhead and vertical bracing.
function girder(s, a, b, transverse, depth, width) {
  const up = vec().subVectors(b, a).normalize().cross(transverse).normalize()
  const p = (origin, u, v) => origin.clone().addScaledVector(transverse, u).addScaledVector(up, v)
  const h = depth * .5, w = width * .5
  s.quad(p(a, 0, -h), p(a, 0, h), p(b, 0, h), p(b, 0, -h), web)
  for (const side of sides) {
    const v = side * h
    s.quad(p(a, -w, v), p(a, w, v), p(b, w, v), p(b, -w, v), teal)
    for (const u of [-w, w]) {
      s.quad(p(a, u, v), p(a, u, v - side * .046), p(b, u, v - side * .046), p(b, u, v), edge)
    }
  }
}

function steelPanel(length) {
  const s = new Structure(), marks = new Surface()
  const xAxis = vec(1, 0, 0), yAxis = vec(0, 1, 0), zAxis = vec(0, 0, 1)
  const top = 9.14
  for (const sign of sides) {
    const x = sign * 6.06
    const p = (y, z = 0) => vec(x, y, z)
    s.block(x, .26, -length / 2, 1.61, .45, length, shade)
    s.block(sign * 5.11, .105, -length / 2, .45, .2, length, grey)
    for (const y of [.72, top]) girder(s, p(y), p(y, -length), xAxis, .78, .62)
    girder(s, p(.48), p(top), xAxis, .68, .57)
    girder(s, p(.65), p(top, -length / 2), xAxis, .48, .44)
    girder(s, p(top, -length / 2), p(.65, -length), xAxis, .48, .44)
    // A triangular knee brace meets the portal at its lower flange.
    girder(s, p(6.22), vec(sign * 3.07, top, 0), zAxis, .42, .4)
    girder(s, vec(x, top + .35, 0), vec(-x, top + .35, -length), yAxis, .28, .28)
    s.block(sign * 5.32, .87, -length / 2, .21, .29, length, 0xb9c5bf)
    s.block(sign * 5.32, 1.33, -length / 2, .16, .145, length, edge)
    for (let i = 0; i < 4; i++) {
      const z = -length * i / 4
      s.block(sign * 5.48, .88, z, .19, 1.36, .16, joint)
      marks.block(sign * 5.46, 1.37, z + .09, .2, .14, .056, i % 2 ? lamp : yellow)
    }
    for (const [y, z] of [[.98, 0], [top, 0], [top, -length * .5]]) {
      s.block(x - sign * .33, y, z, .092, 1.24, 1.15, teal)
      // Hexagonal rivet heads and the dark washer behind each row.
      for (const k of sides) {
        s.block(x - sign * .385, y, z + k * .4, .032, 1.15, .16, joint)
        for (let j = -1; j <= 1; j++) {
          const axis = v => vec(x - sign * v, y + j * .43, z + k * .4)
          s.tube([axis(.4), axis(.45)], [.067, .044], 0xa0bdb3, 6)
        }
      }
    }
    hazard(marks, x, .49, .39, .58, sign)
  }
  girder(s, vec(-6.34, top, 0), vec(6.34, top, 0), zAxis, .89, .69)
  s.block(0, 8.66, .14, 2.74, .23, .28, joint)
  marks.block(0, 8.52, .15, 2.27, .06, .2, lamp)
  return { s, marks }
}

function concretePanel(length) {
  const s = new Structure(), marks = new Surface()
  for (const sign of sides) {
    const x = sign * 6.13
    s.block(x, 3.86, 0, 1.18, 7.86, 1.56, grey)
    s.block(x, .74, 0, 1.44, 1.49, 1.81, shade)
    s.block(x, 7.87, -length / 2, 1.39, 1.67, length, grey)
    s.block(sign * 5.87, .35, -length / 2, 1.83, .72, length, shade)
    s.block(sign * 5.88, .76, -length / 2, 1.85, .18, length, grey)
    s.block(sign * 5.34, 1.17, -length / 2, .16, .16, length, 0xa8a8a1)
    hazard(marks, x, .85, .96, .97, sign)
    marks.block(sign * 5.35, 1.02, .967, .14, .39, .061, yellow)
    for (let i = 0; i < 4; i++) {
      s.block(sign * 5.35, .98, -i * length / 4, .12, .44, .13, steelColor)
    }
    // Streaked pilasters and a landward retaining wall with light wells.
    if (sign === 1) {
      s.block(6.58, 1.71, -length / 2, .65, 3.44, length, shade)
      s.block(6.38, 3.46, -length / 2, 1.14, .23, length, grey)
    }
    for (const h of [6.33, 6.55]) {
      s.tube([vec(sign * 5.39, h, 0), vec(sign * 5.39, h, -length)], .069, 0x584b3e, 8)
    }
  }
  // Shallow segmental arch. The clerestory slots between roof slabs
  // pass real sunlight from ahead-right across the full cycle lane.
  const at = (i, z, cap = false) => {
    const t = i / 9 - 1
    return vec(6 * t, cap ? 8.55 : 6.14 + 1.57 * Math.sqrt(1 - t * t), z)
  }
  for (let i = 0; i < 18; i++) {
    for (const z of [-.78, .78]) {
      s.quad(at(i, z), at(i + 1, z), at(i + 1, z, true), at(i, z, true), grey)
    }
    s.quad(at(i, -.78), at(i, .78), at(i + 1, .78), at(i + 1, -.78), 0xa9a594)
  }
  s.block(0, 8.57, 0, 13.74, .32, 1.74, grey)
  for (let i = 1; i < 4; i++) s.block(0, 8.41, -length * i / 4, 13.48, .57, 1.26, grey)
  for (const x of [-2.96, 2.96]) {
    s.block(x, 7.49, 0, .49, .26, 1.44, 0x5b6466)
    marks.block(x, 7.337, 0, .39, .071, 1.28, lamp)
  }
  return { s, marks }
}

function entranceSign(z) {
  const map = paint(1024, 256, g => {
    g.fillStyle = '#076044'
    g.fillRect(0, 0, 1024, 256)
    g.strokeStyle = '#f4f8ee'
    g.lineWidth = 8
    g.strokeRect(9, 9, 1006, 238)
    g.fillStyle = '#f8fffa'
    g.textAlign = 'center'
    g.font = 'bold 117px sans-serif'
    g.fillText('山 麓 明 隧 道', 512, 139)
    g.font = 'bold 61px sans-serif'
    g.fillText('Hillside Gallery     260 m', 512, 214)
  })
  const sign = new T.Mesh(new T.PlaneGeometry(7.46, 1.865), new T.MeshLambertMaterial({ map }))
  sign.position.set(0, 8.06, z + .98)
  sign.castShadow = sign.receiveShadow = true
  return sign
}

// Share the two panel meshes between bays. Stop traversing a structure
// outside the fog range, including when the course resets to the start.
export function createGallery(scene, course) {
  const sections = []
  for (const section of course.sections) {
    if (!section.structure) continue
    const steel = section.structure === 'truss'
    const count = steel ? 18 : 26
    const length = 10
    const start = section.main.end.z + (steel ? 211 : 287)
    const group = new T.Group()
    const { s, marks } = steel ? steelPanel(length) : concretePanel(length)
    const transform = new T.Matrix4()
    function repeat(surface, mat, cast) {
      const mesh = new T.InstancedMesh(surface.geometry(), mat, count)
      for (let j = 0; j < count; j++) {
        mesh.setMatrixAt(j, transform.makeTranslation(0, 0, start - j * length))
      }
      mesh.castShadow = mesh.receiveShadow = cast
      mesh.computeBoundingSphere()
      group.add(mesh)
    }
    const material = finish(steel)
    repeat(s, material, true)
    const end = new Structure()
    for (const side of sides) {
      if (steel) {
        end.block(side * 6.06, 4.57, 0, .59, 9.14, .68, teal)
        end.block(side * 6.06, .26, 0, 1.61, .45, 1.2, shade)
        girder(end, vec(side * 6.06, 6.22, 0), vec(side * 3.07, 9.14, 0), vec(0, 0, 1), .42, .4)
      } else {
        end.block(side * 6.13, 3.98, 0, 1.18, 8.01, 1.56, grey)
        end.block(side * 6.13, .74, 0, 1.44, 1.49, 1.81, shade)
      }
    }
    if (steel) girder(end, vec(-6.34, 9.14, 0), vec(6.34, 9.14, 0), vec(0, 0, 1), .89, .69)
    else end.block(0, 8.09, 0, 13.74, 1.28, 1.74, grey)
    const portal = new T.Mesh(end.geometry(), material)
    portal.position.z = start - count * length
    portal.castShadow = portal.receiveShadow = true
    group.add(portal)
    repeat(marks, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), false)
    if (!steel) group.add(entranceSign(start))
    scene.add(group)
    sections.push({ group, center: start - count * length / 2, reach: 690 + count * length / 2 })
  }
  return z => {
    for (const { group, center, reach } of sections) group.visible = Math.abs(z - center) < reach
  }
}
