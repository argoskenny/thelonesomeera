import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const vec = (x, y, z) => new T.Vector3(x, y, z)
export const tau = 2 * Math.PI
const X = vec(1, 0, 0), Y = vec(0, 1, 0), Z = vec(0, 0, 1)
export const mix = (a, b, k) => a.clone().lerp(b, k)

// Sweep elliptical cross-sections through a sequence of stations. The seam is
// on the front of a vertical garment, so lettering can run across the back.
// Stations have [centre, half-width, half-depth, colour, optional texture v].
export function sweep(stations, n = 20, sculpt, planeNormal) {
  const geo = new T.BufferGeometry()
  const position = new T.BufferAttribute(new Float32Array(stations.length * (n + 1) * 3), 3)
  const color = new T.BufferAttribute(new Float32Array(position.array.length), 3)
  const uv = new T.BufferAttribute(new Float32Array(stations.length * (n + 1) * 2), 2)
  const indices = []
  const tangent = vec(), wide = vec(), deep = vec(), radial = vec()
  const cos = [], sin = []
  for (let j = 0; j <= n; ++j) {
    cos[j] = -Math.sin(tau * j / n)
    sin[j] = -Math.cos(tau * j / n)
  }
  for (let i = 0; i < stations.length; ++i) {
    const col = new T.Color(stations[i][3] ?? 0xffffff)
    for (let j = 0; j <= n; ++j) {
      const v = i * (n + 1) + j
      color.setXYZ(v, col.r, col.g, col.b)
      uv.setXY(v, j / n, stations[i][4] ?? i / (stations.length - 1))
      if (i && j) indices.push(v - n - 2, v - n - 1, v, v - n - 2, v, v - 1)
    }
  }
  geo.setIndex(indices)
  geo.setAttribute('position', position)
  geo.setAttribute('uv', uv)
  geo.setAttribute('color', color)
  const ref = Math.abs(stations.at(-1)[0].x - stations[0][0].x) >
    stations[0][0].distanceTo(stations.at(-1)[0]) * .85 ? Z : X

  function reshape() {
    for (let i = 0; i < stations.length; ++i) {
      const [p, a, b] = stations[i]
      tangent.subVectors(stations[Math.min(stations.length - 1, i + 1)][0],
        stations[Math.max(0, i - 1)][0]).normalize()
      if (planeNormal) tangent.copy(planeNormal)
      deep.crossVectors(ref, tangent).normalize()
      wide.crossVectors(tangent, deep)
      for (let j = 0; j <= n; ++j) {
        const f = sculpt ? sculpt(cos[j], sin[j], i, p) : 1
        radial.copy(p).addScaledVector(wide, a * cos[j] * f).addScaledVector(deep, b * sin[j] * f)
        position.setXYZ(i * (n + 1) + j, radial.x, radial.y, radial.z)
      }
    }
    position.needsUpdate = true
    geo.computeVertexNormals()
    const normals = geo.getAttribute('normal')
    for (let i = 0; i < position.count; i += n + 1) {
      radial.set(normals.getX(i) + normals.getX(i + n), normals.getY(i) + normals.getY(i + n),
        normals.getZ(i) + normals.getZ(i + n)).normalize()
      normals.setXYZ(i, radial.x, radial.y, radial.z)
      normals.setXYZ(i + n, radial.x, radial.y, radial.z)
    }
  }
  reshape()
  return { geo, reshape }
}

// Batch every rigid assembly by surface finish. An articulated component
// keeps a single transform even if made from dozens of machined details.
export function assembly(parent) {
  const group = new T.Group()
  parent.add(group)
  const buckets = new Map()
  function put(mat, geo, tint, p, rotation, scale) {
    if (tint != null) {
      const c = new T.Color(tint)
      const rgb = new T.BufferAttribute(new Float32Array(geo.getAttribute('position').count * 3), 3)
      for (let i = 0; i < rgb.count; ++i) rgb.setXYZ(i, c.r, c.g, c.b)
      geo.setAttribute('color', rgb)
    }
    if (scale) geo.scale(...scale)
    if (rotation) {
      if (rotation.isQuaternion) geo.applyQuaternion(rotation)
      else geo.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rotation)))
    }
    if (p) geo.translate(p.x, p.y, p.z)
    if (!buckets.has(mat)) buckets.set(mat, [])
    buckets.get(mat).push(geo)
  }
  function oval(mat, tint, p, size, rot, n = 16) {
    put(mat, new T.SphereGeometry(1, n, Math.max(8, n / 2)), tint, p, rot, size)
  }
  function rod(mat, tint, p, q, radius, endRadius = radius, n = 10, open = false) {
    const axis = q.clone().sub(p)
    const rot = new T.Quaternion().setFromUnitVectors(Y, axis.clone().normalize())
    put(mat, new T.CylinderGeometry(endRadius, radius, axis.length(), n, 1, open), tint, mix(p, q, .5), rot)
  }
  function ring(mat, tint, p, r, tube, n = 40, rot = [0, Math.PI / 2, 0], sides = 8) {
    put(mat, new T.TorusGeometry(r, tube, sides, n), tint, p, rot)
  }
  function cable(mat, tint, points, radius, n = 16, sides = 6) {
    put(mat, new T.TubeGeometry(new T.CatmullRomCurve3(points), n, radius, sides), tint)
  }
  function loft(mat, stations, n, sculpt, planeNormal) {
    put(mat, sweep(stations, n, sculpt, planeNormal).geo)
  }
  function finish() {
    for (const [mat, parts] of buckets) {
      const mesh = new T.Mesh(mergeGeometries(parts), mat)
      mesh.castShadow = true
      mesh.receiveShadow = true
      group.add(mesh)
      for (const part of parts) part.dispose()
    }
    buckets.clear()
    return group
  }
  return { put, oval, rod, ring, cable, loft, finish, group }
}

// Shoulder to hem, plus a contrasting ink for the club name.
export const clubKits = {
  '26': ['#ffdc27', '#ffa310', '#ff6206', '#9c1f0a', '#142438'],
  '53': ['#ccff32', '#3fdf89', '#048c79', '#02463e', '#0e1b32'],
  '18': ['#ff5977', '#f5143b', '#a50729', '#570a26', '#ffffff'],
  '41': ['#f3e6ff', '#c693ff', '#6d29bd', '#260852', '#230e42'],
  '62': ['#e3fcff', '#19deff', '#0088bb', '#0a385e', '#10294e'],
  '35': ['#fefff9', '#f2f2db', '#e84824', '#751933', '#171e39'],
  '89': ['#feff81', '#defd0c', '#93c000', '#243615', '#111f25'],
  '12': ['#ffb0de', '#fb4aad', '#c11582', '#580d59', '#2e0c35'],
  '68': ['#ffedb1', '#ff8341', '#df3d26', '#802b25', '#211639'],
  '14': ['#dffff1', '#55f4bf', '#008b81', '#093d48', '#122c42'],
  '24': ['#ffced0', '#ff5162', '#b71259', '#4e1632', '#251238'],
  '73': ['#fed649', '#33374a', '#181f3c', '#f1aa26', '#fff5cb'],
  '32': ['#ffeef3', '#ffa8b1', '#dc4887', '#73295a', '#273052'],
  '76': ['#ceff62', '#14954b', '#0b613e', '#042a31', '#f8ffcb'],
  '55': ['#fff9d1', '#ffd339', '#ea7508', '#542942', '#33263e'],
  '64': ['#cefbff', '#3579de', '#6438c6', '#2f1b65', '#ffffff']
}

export function jerseyPrint(bib = '07') {
  const kit = clubKits[bib]
  const club = Boolean(kit)
  const canvas = document.createElement('canvas')
  // Reserve the full-resolution print for the chase-camera subject.
  canvas.width = club ? 768 : 1536
  canvas.height = canvas.width / 2
  const ctx = canvas.getContext('2d')
  if (club) ctx.scale(.5, .5)
  const dye = ctx.createLinearGradient(0, 0, 0, 768)
  const colours = club ? kit.slice(0, 4) : ['#144ce9', '#053cee', '#041ca6', '#030e46']
  colours.forEach((colour, i) => dye.addColorStop([0, .3, .75, 1][i], colour))
  ctx.fillStyle = dye
  ctx.fillRect(0, 0, 1536, 768)
  ctx.translate(768, 0)
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'

  for (const side of [-1, 1]) {
    ctx.save()
    ctx.scale(side, 1)
    ctx.fillStyle = club ? '#122137' : '#001268'
    ctx.beginPath()
    ctx.moveTo(235, 0)
    ctx.lineTo(405, 0)
    ctx.lineTo(604, 768)
    ctx.lineTo(180, 768)
    ctx.lineTo(350, 288)
    ctx.fill()
    for (let k = 0; k < 21; ++k) {
      ctx.strokeStyle = k % 4 ? (club ? '#fdfbe0' : '#158cff') : '#89fbff'
      ctx.lineWidth = k % 4 ? 4 : 8
      ctx.beginPath()
      ctx.moveTo(97 + k * 18, 495 - k * 8)
      ctx.lineTo(276 + k * 18, 316 - k * 8)
      ctx.lineTo(442 + k * 18, 107)
      ctx.stroke()
    }
    ctx.restore()
  }

  // Collar mark, team wordmark, soft pocket edges and pinned race bib.
  ctx.fillStyle = '#64edff'
  for (let k = -1; k <= 1; ++k) {
    ctx.beginPath()
    ctx.moveTo(k * 28 - 18, 124)
    ctx.lineTo(k * 28, 90)
    ctx.lineTo(k * 28 + 18, 124)
    ctx.fill()
  }
  ctx.fillStyle = club ? kit[4] : 'white'
  ctx.font = 'italic 1000 106px Arial, sans-serif'
  ctx.fillText(club ? 'TAMSUI' : 'TAIWAN', 0, 207, 450)
  ctx.font = 'bold 20px Arial, sans-serif'
  ctx.fillText('R I V E R   /   R A C I N G', 0, 278)
  ctx.fillStyle = club ? kit[3] : '#0a2393'
  ctx.fillRect(-258, 469, 516, 240)
  ctx.strokeStyle = club ? kit[1] : '#1e51ce'
  ctx.lineWidth = 4
  ctx.strokeRect(-258, 470, 516, 239)
  ctx.strokeRect(-100, 470, 200, 239)
  ctx.fillStyle = club ? kit[0] : '#68e4ff'
  for (const x of [-226, 153]) ctx.fillRect(x, 672, 73, 12)
  ctx.rotate(-.016)
  ctx.fillStyle = '#00145d'
  ctx.fillRect(-130, 377, 275, 241)
  ctx.fillStyle = '#f8faff'
  ctx.fillRect(-137, 370, 274, 239)
  ctx.fillStyle = '#011635'
  ctx.font = 'bold 21px Arial, sans-serif'
  ctx.fillText('TAIPEI    •    TWN', 0, 410)
  ctx.font = '1000 196px Arial, sans-serif'
  ctx.fillText(bib, 0, 524)
  for (const x of [-121, 121]) {
    for (const y of [387, 592]) {
      ctx.fillStyle = '#676879'
      ctx.beginPath()
      ctx.arc(x, y, 5, 0, tau)
      ctx.fill()
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
