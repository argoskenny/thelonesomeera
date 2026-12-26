import * as T from 'three'
import { frame } from './course.js'
import { Surface, vec } from './bank-geometry.js'

// Braced ribs run along the back of the inverted decks. All the load-bearing
// paths follow the deck frame, not world Y, including through the barrel roll.
function spine(s, metal) {
  const n = Math.ceil(s.main.size / 5)
  const rail = (f, x, drop) => f.p.clone().addScaledVector(f.right, x).addScaledVector(f.up, -drop)
  const arch = [], sides = [[], []]
  const tone = s.kind === 'loop' ? 0xa63822 : 0x357086
  for (let j = 0; j <= n; j++) {
    const f = s.main.sample(s.main.size * j / n, frame())
    const height = .5 + 2.6 * Math.min(1, j / 7, (n - j) / 7)
    const root = rail(f, 0, height)
    arch.push(root)
    for (let i = 0; i < 2; i++) {
      const anchor = rail(f, i ? -3.59 : 3.59, .52)
      sides[i].push(anchor)
      if (height > 1) {
        metal.tube([anchor, root], .2, tone, 8)
        metal.tube([anchor, arch[j - 1]], .145, 0xa4abab, 6)
      }
    }
  }
  metal.tube(arch, .51, tone, 12)
  for (const a of sides) metal.tube(a, .31, 0x838990, 10)
  if (s.kind === 'loop') {
    // Tangent supports outside the loop leave the running surface unobstructed.
    for (const sign of [-1, 1]) {
      for (const u of [.14, .225, .27]) {
        const head = arch[Math.round((sign === 1 ? u : 1 - u) * n)]
        const foot = head.clone().setY(.6)
        foot.z -= 12 * sign
        const knee = foot.clone().lerp(head, .44)
        knee.z -= 3 * sign
        metal.block(foot.x, -.8, foot.z, 3.26, 3.12, 4.1, 0xa4a19c)
        metal.tube([foot, knee, head], [1.05, .85, .49], 0x9ea7ad, 12)
        metal.tube([head, head.clone().lerp(knee, .12)], .71, 0x6d747a, 10)
      }
    }
  } else {
    // Cantilever the wall ride from the outer edge. For the full roll,
    // carry the spine from a series of twin arch gantries.
    for (let j = 16; j < n - 13; j += 10) {
      const root = arch[j]
      if (s.kind === 'wall') {
        const f = s.main.sample(s.main.size * j / n, frame())
        const outer = f.p.clone().addScaledVector(f.up, -8.7)
        const foot = outer.clone().setY(-2)
        metal.tube([foot, outer, root], [1.35, .94, .55], 0x908f88, 12)
        metal.tube([outer.clone().add(vec(0, -6, 0)), root], .47, 0x7b7c7c, 10)
      } else {
        const f = s.main.sample(s.main.size * j / n, frame())
        const path = []
        const radial = a => f.p.clone().addScaledVector(f.right, 15 * Math.cos(a)).addScaledVector(f.up, 15 * Math.sin(a))
        for (let i = 0; i <= 48; i++) path.push(radial(Math.PI * i / 24))
        metal.tube(path, .56, tone, 12)
        for (const i of [32, 40]) metal.tube([path[i], root], .21, 0xbdc5c4, 8)
        for (const side of [-1, 1]) {
          const point = path.reduce((a, b) => side * a.x > side * b.x ? a : b)
          const base = point.clone().setY(-2)
          metal.tube([base, point], [1.46, .75], 0xb9bebd, 12)
          metal.tube([base.clone().setY(1.5), base], 2.08, 0x807e79, 12)
        }
      }
    }
  }
}

// Each landing has a distinct silhouette that can be read from the lip.
// Keep even the uppermost parts outside the boosted flight envelope.
function landingFrame(label, metal, point, tone) {
  if (label === 'portalJump') {
    // Twin tied arches pick up the bronze ribs inside the tunnel.
    const arch = [], trim = []
    for (let i = 0; i <= 32; i++) {
      const d = -16 + i * 2.75
      const h = 13.5 * Math.sin(i * Math.PI / 32) - .24
      arch.push(point(5.55, h, d))
      trim.push(point(5.42, h + .56, d))
      if (i % 2 === 0) metal.tube([point(4.7, -.36, d), arch[i]], .089, 0xffe6bf, 8)
    }
    metal.tube(arch, .46, tone, 12)
    metal.tube(trim, .13, 0xffce69, 8)
    metal.tube([point(5.55, -.4, -16), point(5.55, -.4, 72)], .44, 0x644742, 10)
    return true
  }
  if (label === 'islandJump') {
    // Swept launch fins and graduated cyan bands point into the ascent.
    for (let i = 0; i < 4; i++) {
      const d = i * 25, h = 23 - i * 4.5
      const root = point(5.7, -1.3, d), tip = point(5.9 + h * .42, h, d + 12)
      metal.tube([point(2.2, -1.3, d), root, tip], [1.1, 1, .41], tone, 10)
      metal.tube([point(5.15, -.55, d - 3), tip], [.58, .26], 0xc7e3f4, 10)
      metal.tube([root.clone().lerp(tip, .8), tip], [.62, .49], 0x42edff, 10)
      metal.tube([tip, point(4.94, -.2, d + 22)], .12, 0x9ddfff, 8)
    }
    return true
  }
  return false
}

const jumpTones = {
  inlet: 0x10808b, channel: 0x165380, valleyJump: 0x108c80, portalJump: 0xb86c31, islandJump: 0x205889
}

function jump(s, metal) {
  const { x, y, z } = s.main.end
  const landing = z
  const height = s.label === 'channel' ? 11.5 : s.label === 'valleyJump' ? 25 : 18
  const tone = jumpTones[s.label] ?? 0xcb3922
  for (const lip of [true, false]) {
    // Terminate the bridge girder with an end plate and a heavy edge beam.
    const p = lip ? z + s.main.size : landing
    const dir = lip ? 1 : -1
    metal.block(x, y - .38, p + dir * .42, 9.6, .74, .84, 0x435565)
    metal.block(x, y - .86, p + dir * 2.8, 8.5, .96, 5.55, 0x747b7c)
    for (const side of [-1, 1]) {
      const foot = x + side * 3.52
      metal.tube([vec(foot, -2, p + dir * 3), vec(foot, y - 1, p + dir * 3)], [1.16, .79], 0x9e9f98, 14)
      metal.block(foot, y - 1.38, p + dir * 3, 1.98, .6, 2.35, 0x465055)
      for (let i = 0; i < 4; i++) {
        const xx = x + side * 4.65, zz = p + dir * (i * 8 + 1)
        const footY = lip ? s.lip.sample(s.lip.size - Math.abs(p - zz), frame()).p.y : y
        const h = lip ? 2.76 : 4.2 - i * .4
        metal.tube([vec(xx, footY - .45, zz), vec(xx, footY + h, zz)], .086, 0x676966, 10)
        metal.block(xx, footY + h - .06, zz, .25, .26, .25, 0xff9735)
        metal.block(xx + side * .39, footY + h - 1.12, zz, .76, 1.84, .087, tone)
        for (let k = 0; k < 2; k++) {
          const cy = footY + h - 1.63 + k * .69
          metal.tube([vec(xx + side * .12, cy, zz + .068), vec(xx + side * .4, cy + .31, zz + .068),
            vec(xx + side * .66, cy, zz + .068)], .063, 0xfff5dc, 6)
        }
      }
    }
  }
  if (s.label === 'inlet') return
  for (const side of [-1, 1]) {
    const point = (out, dy, forward = 0) => vec(x + side * out, y + dy, landing - 19 - forward)
    if (landingFrame(s.label, metal, point, tone)) continue
    const foot = point(7.6, -y - 2)
    const top = point(6.6, height)
    metal.tube([foot, point(7.6, 1), top], [1.3, .96, .69], tone, 12)
    metal.block(top.x, top.y, top.z, 1.5, .37, 1.5, 0xf8e5ba)
    metal.tube([foot, point(7.6, 2 - y)], 1.61, 0xb4b2ab, 16)
    metal.tube([point(7.6, -1), point(3, -1)], .55, 0x636c74, 12)
    for (let i = 0; i < 9; i++) {
      const collar = point(6.6 + i * .051, height - i * height * .044)
      const anchor = point(4.79, -.22, 76 - i * 6.5)
      metal.tube([anchor, collar], .078, 0xdee0db, 6)
      metal.tube([anchor, anchor.clone().lerp(collar, .054)], .155, tone, 8)
      metal.tube([point(4.81, -.21, -17 + i * 1.85), collar], .077, 0xdfdbcd, 6)
    }
  }
}

export function buildSupports(scene, s, chunks, material) {
  const metal = new Surface()
  if (s.kind === 'gap') jump(s, metal)
  else if (['loop', 'wall', 'roll'].includes(s.kind)) spine(s, metal)
  else return
  const group = new T.Mesh(metal.geometry(), material)
  group.castShadow = group.receiveShadow = true
  scene.add(group)
  chunks.push({ group, center: s.main.sample(s.main.size * .5, frame()).p })
}
