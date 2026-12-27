import * as T from 'three'

const tau = 2 * Math.PI
const page = () => {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 896
  return canvas.getContext('2d')
}
function texture(ctx, srgb = true) {
  const map = new T.CanvasTexture(ctx.canvas)
  if (srgb) map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
function plum(ctx, x, y, r) {
  ctx.save()
  ctx.translate(x, y)
  for (let i = 0; i < 5; i++) {
    ctx.rotate(tau / 5)
    ctx.beginPath()
    ctx.moveTo(0, -0.21 * r)
    ctx.bezierCurveTo(-r * 0.98, -r * 0.69, -0.064 * r, -r * 1.47, 0, -r * 0.93)
    ctx.bezierCurveTo(r * 0.064, -r * 1.47, r * 0.98, -r * 0.69, 0, -0.21 * r)
    ctx.fill()
  }
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.122, 0, tau)
  ctx.fill()
  ctx.restore()
}

function stock() {
  const c = page()
  const red = c.createLinearGradient(0, 0, 512, 896)
  red.addColorStop(0, '#f42b17')
  red.addColorStop(0.47, '#c50612')
  red.addColorStop(1, '#98051a')
  c.fillStyle = red
  c.fillRect(0, 0, 512, 896)
  // Tone-on-tone linked coin damask, overlaid with uneven paper fibres.
  c.lineWidth = 1.55
  c.strokeStyle = '#ffc07a28'
  for (let j = 0; j < 23; j++)
    for (let i = 0; i < 13; i++) {
      const x = 44 * i,
        y = 44 * j
      c.beginPath()
      c.arc(x, y, 30.9, 0, tau)
      c.stroke()
      c.strokeRect(x - 3, y - 3, 6, 6)
    }
  let seed = 5121
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 64000; i++) {
    c.fillStyle = rand() < 0.52 ? '#5100151b' : '#ffcf9b16'
    c.fillRect(rand() * 512, rand() * 896, 0.51 + rand() * 2, 1.36)
  }
  return c
}
function imprint(g) {
  g.lineWidth = 4
  g.strokeRect(18, 18, 476, 860)
  g.lineWidth = 1.8
  g.strokeRect(29, 29, 454, 838)
  for (let i = 0; i < 4; i++) {
    g.save()
    g.translate(i % 2 ? 483 : 29, i < 2 ? 29 : 867)
    g.scale(i % 2 ? -1 : 1, i < 2 ? 1 : -1)
    g.lineWidth = 3.6
    g.strokeRect(0, 0, 49, 49)
    g.strokeRect(27, 27, 48, 48)
    g.lineWidth = 2.4
    g.strokeRect(7, 7, 15, 15)
    g.strokeRect(53, 53, 15, 15)
    g.beginPath()
    g.moveTo(80, 29)
    g.lineTo(120, 29)
    g.quadraticCurveTo(185, 29, 200, 47)
    g.stroke()
    plum(g, 29, 109, 12)
    g.restore()
  }
  plum(g, 256, 87, 32)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '273px Brush,serif'
  g.fillText('大', 256, 288)
  g.fillText('吉', 256, 571)
  g.font = '41px Brush,serif'
  g.fillText('歲 歲 平 安', 256, 776)
  for (const sign of [-1, 1]) {
    g.save()
    g.translate(256, 87)
    g.scale(sign, 1)
    for (let i = 0; i < 3; i++) {
      g.beginPath()
      g.moveTo(45, 8 * i)
      g.bezierCurveTo(80, 6 * i, 89, -16 + 5 * i, 144, -8 + 5 * i)
      g.stroke()
    }
    g.restore()
    plum(g, sign * 163 + 256, 776, 10)
  }
}
export function envelope() {
  const root = new T.Group()
  const front = stock(),
    back = page(),
    relief = page()
  back.drawImage(front.canvas, 0, 0)
  const gold = front.createLinearGradient(0, 0, 433, 721)
  for (const [t, c] of [
    [0, '#ffc74b'],
    [0.26, '#fff2ab'],
    [0.38, '#ffbe45'],
    [0.63, '#ffdf78'],
    [0.87, '#ffe494'],
    [1, '#ffba44'],
  ])
    gold.addColorStop(t, c)
  front.strokeStyle = front.fillStyle = gold
  front.shadowColor = '#601006'
  front.shadowBlur = 2
  front.shadowOffsetY = 2.2
  imprint(front)
  // Pack height, roughness and metalness in R, G and B. Only the foil
  // picks up hard reflections, even where a hand covers part of a glyph.
  relief.fillStyle = 'rgb(18,215,5)'
  relief.fillRect(0, 0, 512, 896)
  relief.strokeStyle = relief.fillStyle = 'rgb(246,67,167)'
  imprint(relief)
  const foil = texture(relief, false)
  const design = new T.MeshStandardMaterial({
    map: texture(front),
    metalness: 0.87,
    roughness: 1,
    envMapIntensity: 1.12,
    bumpMap: foil,
    bumpScale: 0.00026,
    roughnessMap: foil,
    metalnessMap: foil,
    emissive: 0x570805,
    emissiveIntensity: 0.162,
  })
  back.fillStyle = '#6c041b99'
  back.fillRect(244, 123, 3, 773)
  back.fillRect(0, 852, 512, 2)
  const paper = new T.MeshStandardMaterial({ map: texture(back), roughness: 0.81 })
  const edge = new T.MeshStandardMaterial({ color: 0x9f0918, roughness: 0.82 })
  const box = new T.BoxGeometry(0.143, 0.25, 0.005, 18, 32, 1)
  const [, , , , obverse, reverse] = box.groups
  box.clearGroups()
  box.addGroup(0, obverse.start, 0)
  box.addGroup(obverse.start, obverse.count, 1)
  box.addGroup(reverse.start, reverse.count, 2)
  // The reverse flap is a separate folded sheet with rounded shoulders,
  // curling slightly away from the seam at its free edge.
  const flap = new T.PlaneGeometry(0.143, 0.052, 18, 10)
  const attr = flap.attributes.position
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i),
      t = T.MathUtils.clamp(0.5 - attr.getY(i) / 0.052, 0, 1)
    attr.setXYZ(
      i,
      x * (1 - 0.137 * t ** 1.95),
      0.125 - t * (0.044 - 0.012 * (x / 0.0715) ** 4),
      -0.00252 - 0.00051 * t - 0.00057 * Math.sin(Math.PI * t),
    )
  }
  const lid = new T.MeshStandardMaterial({ color: 0xd21317, roughness: 0.7, side: T.DoubleSide })
  const surfaces = []
  for (const [geo, material] of [
    [box, [edge, design, paper]],
    [flap, lid],
  ]) {
    const mesh = new T.Mesh(geo, material)
    root.add(mesh)
    mesh.castShadow = true
    surfaces.push({ geo, base: geo.attributes.position.array.slice() })
  }
  root.bend = (time, power) => {
    for (const { geo, base } of surfaces) {
      const pos = geo.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3],
          y = base[i * 3 + 1]
        pos.setZ(
          i,
          base[i * 3 + 2] +
            power *
              T.MathUtils.smoothstep(Math.abs(y), 0.074, 0.125) *
              (0.008 * Math.sin(y * 27 + time * 17) + 0.004 * Math.sin(x * 28 + time * 15)),
        )
      }
      pos.needsUpdate = true
      geo.computeVertexNormals()
    }
  }
  return root
}
