import * as T from 'three'
import { paint, rng, Surface, vec } from './bank-geometry.js'

const clay = 0xbd8d70, tile = 0xd8aa89, reveal = 0x714e3c, granite = 0x887568
const ivory = 0xf2dfbc, frame = 0x57433a, bronze = 0x886449
const glass = [0x405567, 0x677788, 0x3c4c57, 0x425863, 0x6f8088, 0xb89e76]

// The red characters sit individually on the dark clerestory. The shadow
// and the illuminated face share a cutout so there is no rectangular board.
function stationName(group) {
  const map = paint(1536, 256, (g, w, h) => {
    g.font = '900 222px "Kaiti TC", "BiauKai", "Noto Serif TC", serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (const [i, name] of [...'台北車站'].entries()) {
      const x = (i + .5) * w / 4
      g.fillStyle = '#471a12'
      g.fillText(name, x + 7, h * .55)
      g.fillStyle = '#fa241b'
      g.fillText(name, x, h * .51)
    }
  })
  map.anisotropy = 8
  const sign = new T.Mesh(new T.PlaneGeometry(28.5, 4.85),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  sign.name = '台北車站'
  sign.position.set(0, 28.13, 38.72)
  group.add(sign)
}

// Repeating ochre ceramic screens between the concrete spandrels. The
// chamfered openings keep their dark recesses when seen across the plaza.
function fretwork(group, panels) {
  const map = paint(512, 256, g => {
    g.fillStyle = '#3c291f'
    g.fillRect(0, 0, 512, 256)
    for (const [offset, color, width] of [[6, '#63351d', 13], [0, '#d79b61', 9], [-3, '#ffe0a2', 2]]) {
      g.strokeStyle = color
      g.lineWidth = width
      g.beginPath()
      for (let j = 0; j <= 4; j++) for (let i = 0; i <= 8; i++) {
        const x = 64 * i, y = 64 * j + offset
        g.moveTo(x - 32, y)
        g.lineTo(x, y - 32)
        g.lineTo(x + 32, y)
        g.lineTo(x, y + 32)
        g.closePath()
        g.rect(x - 10, y - 10, 20, 20)
      }
      g.stroke()
    }
  }, true)
  map.anisotropy = 8
  group.add(new T.Mesh(panels.geometry(), new T.MeshStandardMaterial({
    map, roughness: .68, side: T.DoubleSide, bumpMap: map, bumpScale: .07
  })))
}

function entrance(m) {
  const info = paint(1024, 128, g => {
    g.fillStyle = '#1a303a'
    g.fillRect(0, 0, 1024, 128)
    g.font = 'bold 71px system-ui'
    g.textAlign = 'center'
    g.fillStyle = '#ffdd8c'
    g.fillText('南 2 門    SOUTH 2', 512, 90)
  })
  const sign = new T.Mesh(new T.PlaneGeometry(7.8, .98), new T.MeshBasicMaterial({ map: info }))
  sign.position.set(0, 5.15, 41.02)
  m.group.add(sign)
  for (const side of [-1, 1]) {
    // Stone flower beds and the floodlights aimed at the facade.
    for (const x of [17, 43, 62]) {
      const center = x * side
      m.stone.block(center, .42, 48.5, 10.8, .84, 2.36, granite)
      m.stone.block(center, .92, 48.5, 11.1, .18, 2.59, 0xbfab97)
      m.stone.block(center, 1.01, 48.5, 10.54, .04, 2.03, 0x45382d)
      for (let i = 0; i < 9; i++) {
        const x = center + (i - 4) * 1.14
        m.stone.tube([vec(x, 1, 48.48), vec(x, 1.52, 48.48), vec(x, 1.84 + .1 * Math.sin(i), 48.48)],
          [.76, .91, .21], i % 2 ? 0x657d37 : 0x4d672f, 10)
      }
    }
    for (let i = 1; i <= 4; i++) {
      const x = side * i * 8
      m.metal.block(x, 7.03, 41.48, .09, 1.33, .11, frame)
      m.metal.block(x - side * .43, 7.69, 41.48, .93, .096, .13, frame)
      m.metal.block(x - side * .84, 7.81, 41.48, .4, .28, .42, 0x322e26)
    }
  }
}

// Darken the reveals under the sills and deep eaves. The moving shadow map
// only spans the rider's immediate surroundings, far short of the building.
function recesses(m) {
  for (const layer of [m.stone, m.glass, m.metal]) {
    const { positions, colors } = layer
    for (let i = 0; i < positions.length; i += 3) {
      const h = positions[i + 1]
      const inset = Math.max(Math.abs(positions[i]) - 72, Math.abs(positions[i + 2]) - 36)
      const factor = h < 6 ? .36 + .59 * T.MathUtils.smoothstep(inset, -2, 4)
        : h > 25 ? .89 - .62 * T.MathUtils.smoothstep(h, 26, 30.4)
        : .58 + .42 * T.MathUtils.smoothstep(inset, .08, 2)
      const light = layer === m.glass && h > 7 && h < 18.5 ? (h % 4 < 2 ? 1.02 : 2.82) : factor
      for (let k = 0; k < 3; k++) colors[i + k] *= light
    }
  }
}

// Build all four facades around a setback concourse. Coordinates here are
// metres from the centre of the hall, with +Z facing the station forecourt.
export function stationHall(m) {
  const rand = rng(1938), panels = new Surface(), lights = new Surface()
  m.group.name = 'Taipei Main Station'
  m.stone.block(0, .36, 0, 148, 1, 83.2, granite, true)
  m.stone.block(0, 15.08, 0, 139.2, 28.4, 67.2, 0x39302b, true)
  for (const side of [-1, 1]) for (const end of [false, true]) {
    const half = end ? 36 : 72, depth = end ? 72 : 36
    const block = (layer, x, y, z, w, h, d, color) => {
      const v = side * (depth + z)
      if (end) layer.block(v, y, x, d, h, w, color)
      else layer.block(x, y, v, w, h, d, color)
    }
    const point = (x, y, z) => end ? vec(side * (depth + z), y, x) : vec(x, y, side * (depth + z))
    const full = (y, h, z, d, color, over = 0) =>
      block(m.stone, 0, y, z, 2 * (half + over), h, d, color)
    full(3.45, 5.44, -2.22, .64, 0x28282a)
    full(5.94, .56, 1.38, 7.1, 0x725443, 4.9)
    full(6.38, .68, 4.85, .52, tile, 5.12)
    full(6.8, .17, 4.86, .64, ivory, 5.18)
    full(13.66, 14.09, -.93, .84, reveal)
    full(19.18, 1.39, .7, 3.64, clay, 2.58)
    full(19.94, .17, 1.91, 1.86, tile, 2.94)
    full(24.94, 1.29, .71, 3.88, clay, 2.7)
    full(25.69, .2, 2.25, 1.19, tile, 2.89)
    full(30.78, 1.52, 1.5, 5.51, 0x593423, 4.28)
    full(31.58, .19, 3.86, 2.46, ivory, 5.1)
    for (const h of [10.4, 14.45, 18.34]) {
      full(h, 1.04, .44, 2.1, clay)
      full(h + .54, .12, 1.47, .19, tile)
    }
    for (let x = -half; x <= half; x += 8) {
      const corner = Math.abs(x) === half
      block(m.stone, x, 3.24, 3.34, 1.25, 5.25, 1.33, tile)
      block(m.stone, x, 1.37, 3.34, 1.44, 1.18, 1.52, granite)
      block(m.stone, x, 12.75, 1.02, corner ? 3.08 : 1.41, 12.08, 2.68, tile)
      block(m.stone, x, 22.1, .9, corner ? 3.1 : 1.42, 4.49, 2.89, clay)
      block(m.stone, x, 27.96, .9, corner ? 3.16 : 1.35, 4.38, 2.58, 0x916448)
      for (const dx of [-.46, 0, .46]) block(m.stone, x + dx, 12.8, 2.41, .14, 12.08, .17, 0xb87957)
      for (let i = -2; i <= 2; i++) block(m.metal, x + i * .24, 28, 2.26, .13, 4.36, .31, bronze)
      if (x >= half) break
      const mid = x + 4
      block(m.glass, mid, 3.2, -1.7, 7.9, 4.7, .14, 0x293436)
      block(lights, mid, 5.62, 2.21, 6.86, .12, .44, 0xffecbe)
      block(m.metal, mid, 4.27, -1.42, 8, .19, .32, bronze)
      for (let i = 0; i < 6; i++) {
        const u = x + i * 8 / 6
        block(m.metal, u, 3.25, -1.5, .1, 4.86, .24, tile)
        block(m.metal, u + .17, 2.34, -1.29, .061, 1.42, .12, ivory)
      }
      for (const y of [8.35, 12.4, 16.42, 27.91]) {
        const top = y > 20, h = top ? 4.42 : 3.08
        for (let j = 0; j < 4; j++) {
          const u = mid + 1.7 * (j - 1.5)
          const tint = glass[Math.floor(rand() * glass.length)]
          block(m.glass, u, y, -.29, 1.72, h, .17, top ? 0x292e30 : tint)
          block(m.metal, u - .85, y, -.08, .12, h, .29, top ? bronze : frame)
        }
        block(m.metal, mid, y + .66, .08, 6.8, .095, .22, frame)
        if (top) continue
        block(m.stone, mid, y - 1.45, .62, 6.83, .25, 2.01, 0xa06e52)
        if (rand() < .43) {
          block(m.metal, x + 1.65, y - 1, .41, 1.1, .67, .77, 0xcac2b7)
          block(m.metal, x + 1.67, y - 1, .81, .76, .43, .07, granite)
        }
      }
      const screen = Math.abs(mid) > (end ? 19 : 30)
      if (screen) {
        panels.quad(point(mid - 3.41, 20, 1.8), point(mid + 3.41, 20, 1.8),
          point(mid + 3.41, 24.4, 1.8), point(mid - 3.41, 24.4, 1.8))
      } else {
        block(m.glass, mid, 22.18, .14, 6.79, 4.31, .32, 0x35373c)
        for (let i = -4; i <= 4; i++) block(m.metal, mid + .73 * i, 22.18, .68, .25, 4.32, .83, bronze)
        for (const y of [21.17, 23.3]) block(m.metal, mid, y, .98, 6.7, .19, .38, bronze)
      }
      for (let i = 0; i < 5; i++) block(m.metal, x + i * 1.6, 30.54, 3.35, .56, .68, 1.84, reveal)
    }
    for (const dir of [-1, 1]) {
      block(m.stone, dir * (half + 1.81), 15.8, 1.39, 1.22, 18.2, 1.66, clay)
      block(m.metal, dir * (half + 1.81), 28, 1.39, 1.22, 4.84, 1.65, bronze)
    }
  }
  stationName(m.group)
  fretwork(m.group, panels)
  entrance(m)
  recesses(m)
  m.group.add(new T.Mesh(lights.geometry(), new T.MeshBasicMaterial({ vertexColors: true })))
}
