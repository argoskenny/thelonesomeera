import * as T from 'three'
import { PI, tau, paint, vec, Surface } from './bank-geometry.js'

const fenceBlue = 0x326558

function chainLink() {
  const map = paint(256, 256, g => {
    g.fillStyle = '#000'
    g.fillRect(0, 0, 256, 256)
    g.strokeStyle = '#fff'
    g.lineWidth = 1.55
    for (let i = -8; i <= 8; i++) {
      g.beginPath()
      g.moveTo(i * 32, 0)
      g.lineTo(i * 32 + 256, 256)
      g.moveTo(i * 32, 0)
      g.lineTo(i * 32 - 256, 256)
      g.stroke()
    }
  }, true)
  map.colorSpace = T.NoColorSpace
  return map
}

function fence(frame, net, x, z, xx, zz, h) {
  const a = vec(x, .1, z), b = vec(xx, .1, zz)
  const c = vec(xx, h, zz), d = vec(x, h, z)
  const length = a.distanceTo(b)
  const n = Math.ceil(length / 3)
  net.quad(a, b, c, d, 0xffffff, length * 1.22, 1.22 * h)
  for (let i = 0; i <= n; i++) {
    frame.tube([a.clone().lerp(b, i / n), d.clone().lerp(c, i / n)], .052, fenceBlue)
  }
  for (const t of [.02, .5, 1]) {
    frame.tube([a.clone().lerp(d, t), b.clone().lerp(c, t)], .035, fenceBlue)
  }
}

function floodlights(frame, x, z) {
  frame.tube([vec(x, 0, z), vec(x, 12.8, z)], [.2, .094], 0x808681, 9)
  frame.block(x, 12.9, z, 2.37, .98, .14, 0x484d54)
  for (let i = -2; i <= 2; i++) for (let j = 0; j < 2; j++) {
    const px = x + .46 * i, py = 12.7 + j * .43
    frame.block(px, py, z, .39, .36, .3, 0x586569)
    frame.block(px, py, z - Math.sign(z) * .17, .33, .31, .07, 0xe6e5d9)
  }
}

function basketball(g) {
  g.scale(1024 / 18, 2048 / 34)
  g.translate(9, 17)
  g.fillStyle = '#40887d'
  g.fillRect(-9, -17, 18, 34)
  g.fillStyle = '#457da0'
  g.fillRect(-7.5, -14, 15, 28)
  g.strokeStyle = '#f9f2d9'
  g.lineWidth = .09
  g.strokeRect(-7.5, -14, 15, 28)
  g.beginPath()
  g.moveTo(-7.5, 0)
  g.lineTo(7.5, 0)
  g.stroke()
  g.beginPath()
  g.arc(0, 0, 1.8, 0, tau)
  g.stroke()
  for (let i = 0; i < 2; i++) {
    g.rotate(PI)
    g.fillStyle = '#c6784a'
    g.fillRect(-2.45, -14, 4.9, 5.8)
    g.strokeRect(-2.45, -14, 4.9, 5.8)
    g.beginPath()
    g.arc(0, -8.2, 1.8, 0, tau)
    g.stroke()
    g.beginPath()
    g.moveTo(6.6, -14)
    g.arc(0, -12.4, 6.6, 0, PI)
    g.lineTo(-6.6, -14)
    g.stroke()
  }
}

function baseball(g) {
  g.scale(1024 / 29, 2048 / 54)
  g.translate(14.5, 46)
  g.fillStyle = '#72934e'
  g.fillRect(-14.5, -46, 29, 54)
  g.fillStyle = '#b66c42'
  g.beginPath()
  g.arc(0, -11, 15, 0, tau)
  g.fill()
  g.save()
  g.translate(0, -11)
  g.rotate(PI / 4)
  g.fillStyle = '#719043'
  g.fillRect(-6.5, -6.5, 13, 13)
  g.fillStyle = '#faf6de'
  for (const x of [-7.78, 7.78]) for (const z of [-7.78, 7.78]) {
    g.fillRect(x - .31, z - .31, .62, .62)
  }
  g.restore()
  g.fillStyle = '#bf7d53'
  g.beginPath()
  g.arc(0, -11, 2.8, 0, tau)
  g.fill()
  g.fillStyle = '#faf6de'
  g.fillRect(-.42, -11, .84, .17)
  g.strokeStyle = '#fff5dc'
  g.lineWidth = .12
  g.strokeRect(-1.48, -1.3, 1, 2)
  g.strokeRect(.48, -1.3, 1, 2)
  g.beginPath()
  g.moveTo(-15, -15)
  g.lineTo(0, 0)
  g.lineTo(15, -15)
  g.stroke()
}

function goal(s, dir) {
  s.tube([vec(0, 0, 15 * dir), vec(0, 2.8, 15 * dir), vec(0, 3.46, 14.5 * dir),
    vec(0, 3.46, 12.8 * dir)], .087, 0x536a69, 9)
  s.tube([vec(0, 2.37, 15 * dir), vec(0, 3.46, 13.95 * dir)], .055, 0x536a69)
  s.block(0, 3.46, 12.8 * dir, 1.8, 1.05, .072, 0xfaf8e8)
  for (const i of [-1, 1]) {
    s.block(i * .3, 3.29, 12.75 * dir, .048, .46, .019, 0xe67038)
    s.block(0, 3.29 + i * .21, 12.75 * dir, .6, .048, .019, 0xe67038)
  }
  const rim = []
  for (let i = 0; i <= 20; i++) {
    const x = Math.cos(i * PI / 10), z = Math.sin(i * PI / 10)
    const p = vec(.224 * x, 3.05, dir * 12.49 + .224 * z)
    rim.push(p)
    if (i % 2) s.tube([p, vec(.154 * x, 2.65, dir * 12.49 + .154 * z)], .009, 0xfaf8f3, 3)
  }
  s.tube(rim, .022, 0xe25024, 5)
}

export function createCourts(pool, solid) {
  // Preserve the wire's fractional coverage in distant mip levels. A hard
  // cutout here causes alternating solid black and invisible fence panels.
  const mesh = new T.MeshLambertMaterial({
    color: 0x527169, alphaMap: chainLink(), opacity: .81, transparent: true,
    side: T.DoubleSide, forceSinglePass: true, depthWrite: false
  })
  function court(isBallpark) {
    const frame = new Surface(), net = new Surface()
    const x = isBallpark ? 14.5 : 9, z = isBallpark ? 27 : 17
    for (const side of [-1, 1]) {
      floodlights(frame, (x - .36) * side, side * (z - .64))
      fence(frame, net, -x, side * z, x, side * z, isBallpark ? 6.12 : 3.86)
      fence(frame, net, side * x, -z, side * x, z - 2, isBallpark ? 3.6 : 2.3)
      if (!isBallpark) goal(frame, side)
    }
    if (isBallpark) {
      for (let j = 0; j < 3; j++) {
        frame.block(0, .38 + j * .39, 24 + j * .84, 13, .16, .77, 0x557484)
        for (let i = -2; i <= 2; i++) frame.block(i * 3, .22 + j * .2, 24 + j * .84, .12, .44 + j * .4, .37, fenceBlue)
      }
      frame.block(0, 3.9, 25, 14, .19, 3.73, 0x5b767c)
      for (const i of [-1, 1]) frame.block(i * 6.2, 2, 25.87, .16, 4, .16, fenceBlue)
    }
    const field = new T.PlaneGeometry(2 * x, 2 * z).rotateX(-PI / 2).translate(0, .046, 0)
    const map = paint(1024, 2048, isBallpark ? baseball : basketball)
    return [
      pool(frame.geometry(), solid, 3, true),
      pool(net.geometry(), mesh, 3),
      pool(field, new T.MeshLambertMaterial({ map }), 3)
    ]
  }
  return { basketball: court(false), baseball: court(true) }
}
