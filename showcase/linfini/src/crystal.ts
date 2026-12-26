import * as T from 'three'

type Section = [height: number, inset: number, angle: number, radius?: number]

// Successive horizontal cuts of a perfume flacon, not a box with a normal map.
// Preserve long planar facets by concentrating samples at the glazier's arrises.
export function cutCrystal(kind: 'shell' | 'well' | 'juice', fine: boolean) {
  const shell = kind === 'shell',
    fluid = kind === 'juice'
  const x = shell ? 1.2 : fluid ? 0.989 : 1.0
  const z = shell ? 0.67 : fluid ? 0.507 : 0.518
  const r = shell ? 0.186 : 0.232
  const profile: Section[] = []
  if (shell) {
    // Shallow moulded push-up, rolling out onto the bearing ring. The inner
    // flank of this ring faces inward, hence normals steeper than -90°.
    const punt: Section[] = [
      [0.068, 0.482, -90],
      [0.066, 0.433, -95],
      [0.058, 0.397, -111],
      [0.042, 0.37, -129],
      [0.021, 0.35, -135],
      [0.008, 0.332, -117],
      [0.002, 0.311, -99],
      [0, 0.285, -90],
    ]
    const heel: Section[] = [
      [0, 0.176, -90],
      [0.002, 0.157, -76],
      [0.009, 0.142, -55],
      [0.022, 0.126, -45],
      [0.117, 0.031, -45],
      [0.135, 0.014, -37],
      [0.153, 0.004, -14],
      [0.174, 0, -1],
      [0.198, 0, 0],
    ]
    for (const [h, d, a] of [...punt, ...heel]) profile.push([h - 2.44, d, a])
    for (const [h, d, a] of [...heel].reverse()) profile.push([-h, d, -a])
  } else {
    const bottom = fluid ? -2.053 : -2.064
    for (let i = 0; i <= 12; i++) {
      const a = (i * Math.PI) / 24
      profile.push([bottom + 0.195 * (1 - Math.cos(a)), 0.145 * (1 - Math.sin(a)), i * 7.5 - 90])
    }
    if (fluid) {
      // Raised wetting edge and curved, tessellated free surface.
      profile.push(
        [-0.46, 0, 0],
        [-0.328, 0, 0],
        [-0.315, 0.002, 64],
        [-0.32, 0.008, 122],
        [-0.343, 0.023, 121],
        [-0.35, 0.044, 94],
      )
      for (let i = 0; i < 18; i++) profile.push([-0.352, 0.052, 90, 1 - i / 18])
    } else {
      for (let i = 0; i <= 10; i++) {
        const a = (i * Math.PI) / 20
        profile.push([-0.325 + 0.178 * Math.sin(a), 0.152 * (1 - Math.cos(a)), i * 9])
      }
    }
  }
  const vert: number[] = [],
    normals: number[] = [],
    indices: number[] = []
  const arc = shell
    ? [0, 7, 34, 44, 46, 56, 83, 90]
    : Array.from({ length: fine ? 17 : 9 }, (_, i) => i * (fine ? 5.625 : 11.25))
  const edge = fluid ? (fine ? 24 : 12) : 1
  const count = (arc.length + edge - 1) * 4
  for (const [h, inset, a, scale = 1] of profile) {
    const slope = T.MathUtils.degToRad(a)
    const radius = Math.max(0.055, r - inset * 0.73)
    const hw = x - inset - radius,
      hd = z - inset - radius
    const place = (px: number, pz: number, nx: number, nz: number) => {
      vert.push(px * scale, h, pz * scale)
      normals.push(nx * Math.cos(slope), Math.sin(slope), nz * Math.cos(slope))
    }
    for (let k = 0; k < 4; k++) {
      const sx = k === 0 || k === 3 ? 1 : -1,
        sz = k < 2 ? 1 : -1
      for (const angle of arc) {
        const b = T.MathUtils.degToRad(k * 90 + angle)
        const nx = Math.cos(b),
          nz = Math.sin(b)
        let dx = nx,
          dz = nz
        if (shell) {
          // Broaden the 45° cut and round just its two edges.
          if (angle === 34 || angle === 44) {
            dx = Math.cos((k * Math.PI) / 2 + 0.125)
            dz = Math.sin((k * Math.PI) / 2 + 0.125)
          }
          if (angle === 56 || angle === 46) {
            dx = Math.cos((k * Math.PI) / 2 + 1.446)
            dz = Math.sin((k * Math.PI) / 2 + 1.446)
          }
          const shift = angle === 34 || angle === 56 ? 0.992 : 0.961
          if (angle > 7 && angle < 83) {
            dx *= shift
            dz *= shift
          }
        }
        place(sx * hw + radius * dx, sz * hd + radius * dz, nx, nz)
      }
      for (let j = 1; j < edge; j++) {
        const t = 1 - (2 * j) / edge
        if (k % 2 === 0) place(sx * hw * t, sz * (hd + radius), 0, sz)
        else place(sx * (hw + radius), sz * hd * t, sx, 0)
      }
    }
  }
  for (let i = 1; i < profile.length; i++) {
    for (let j = 0; j < count; j++) {
      const a = i * count + j,
        b = i * count + ((j + 1) % count)
      indices.push(a - count, a, b, a - count, b, b - count)
    }
  }
  for (const top of [false, true]) {
    const start = top ? (profile.length - 1) * count : 0
    const center = vert.length / 3
    vert.push(0, vert[start * 3 + 1], 0)
    normals.push(0, top ? 1 : -1, 0)
    for (let j = 0; j < count; j++) {
      const a = start + j,
        b = start + ((j + 1) % count)
      indices.push(center, top ? b : a, top ? a : b)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vert, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geo.setIndex(indices)
  return geo
}

// Gold leaf masks are rasterised only at variant/volume changes. The finish,
// raised edge, specular response and reverse engraving are shaded in 3D.
export function foil() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1536
  const ctx = canvas.getContext('2d')!
  const texture = new T.CanvasTexture(canvas)
  texture.anisotropy = 8
  function word(text: string, y: number, font: string, tracking: number) {
    ctx.font = font
    const letters = Array.from(text)
    const widths = letters.map((c) => ctx.measureText(c).width)
    let x = 768 - (widths.reduce((a, b) => a + b, 0) + tracking * (letters.length - 1)) / 2
    letters.forEach((c, i) => {
      ctx.fillText(c, x, y)
      x += widths[i] + tracking
    })
  }
  function write(name: string, volume: number) {
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, 1536, 1536)
    ctx.fillStyle = '#f00'
    word('L’INFINI', 564, '182px "Bodoni Moda", serif', 22)
    word('PARIS', 685, '500 44px Montserrat, sans-serif', 20)
    word(name.toUpperCase(), 936, '500 61px Montserrat, sans-serif', 19)
    word('EAU DE PARFUM', 1095, '500 35px Montserrat, sans-serif', 14)
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = '#0f0'
    word('L’INFINI', 725, '112px "Bodoni Moda", serif', 12)
    word('PARFUMS   •   PARIS', 835, '500 32px Montserrat, sans-serif', 10)
    word(
      volume + ' ml    ℮    ' + (volume === 50 ? '1.7' : '3.4') + ' FL.OZ.',
      1110,
      '500 29px Montserrat, sans-serif',
      6,
    )
    ctx.globalCompositeOperation = 'source-over'
    texture.needsUpdate = true
  }
  return { texture, write }
}
