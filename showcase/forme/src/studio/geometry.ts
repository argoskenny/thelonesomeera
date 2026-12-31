import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Material,
  Mesh,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  TubeGeometry,
  Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { clamp, mix } from '../score'

export const TAU = 2 * Math.PI
export const V = (x: number, y: number, z: number) => new Vector3(x, y, z)
export const signed = (x: number, p: number) => Math.sign(x) * Math.abs(x) ** p
export type Point = [number, number, number]
export type Sample = [Vector3, number, number, number?]
export type Grid = (s: number, t: number) => Sample
export type Section = [number, number, number, number, number, number, number?, number?]

export function child(parent: Object3D, name: string) {
  const part = new Group()
  part.name = name
  parent.add(part)
  return part
}
export function mesh(parent: Object3D, geo: BufferGeometry, mat: Material, x = 0, y = 0, z = 0) {
  if (mat.vertexColors && !geo.hasAttribute('color')) {
    geo.setAttribute(
      'color',
      new Float32BufferAttribute(new Float32Array(geo.getAttribute('position').count * 3).fill(1), 3),
    )
  }
  const m = new Mesh(geo, mat)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}

// Separate texture seams from surface normals, including the inside of closed rails.
export function grid(n: number, m: number, fn: Grid, loopV = true, loopU = false) {
  const positions = [],
    uv = [],
    colors = [],
    index = []
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      const [p, u, v, shade = 1] = fn(i / n, j / m)
      positions.push(p.x, p.y, p.z)
      uv.push(u, v)
      colors.push(shade, shade, shade)
      if (i < n && j < m) {
        const a = i * (m + 1) + j,
          b = a + m + 1
        index.push(a, b, b + 1, a, b + 1, a + 1)
      }
    }
  }
  const g = new BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  const normal = g.getAttribute('normal')
  const join = (a: number, b: number) => {
    const d = new Vector3()
      .fromBufferAttribute(normal, a)
      .add(new Vector3().fromBufferAttribute(normal, b))
      .normalize()
    normal.setXYZ(a, d.x, d.y, d.z)
    normal.setXYZ(b, d.x, d.y, d.z)
  }
  if (loopV) for (let i = 0; i <= n; i++) join(i * (m + 1), i * (m + 1) + m)
  if (loopU) for (let i = 0; i <= m; i++) join(i, i + n * (m + 1))
  return g
}

// Arc length in metres is also the grain coordinate. Section axes follow the
// centreline and a hand-authored radial guide to prevent Frenet frame flips.
export function carve(points: Section[], steps: number, sides: number, seed = 0) {
  const line = new CatmullRomCurve3(points.map(([x, y, z]) => V(x, y, z)))
  const sizes = new CatmullRomCurve3(
    points.map((p) => V(p[3], p[4], p[7] ?? 0.76)),
    false,
    'catmullrom',
    0.42,
  )
  const radial = new CatmullRomCurve3(
    points.map((p) => V(Math.cos(p[5]), p[6] ?? 0, Math.sin(p[5]))),
    false,
    'catmullrom',
  )
  const arc = line.getLengths(steps)
  const sections = arc.map((length, i) => {
    const s = i / steps
    const tangent = line.getTangent(s)
    const b = radial.getPoint(s).cross(tangent).normalize()
    const a = tangent.clone().cross(b).normalize()
    const w = sizes.getPoint(s),
      p = line.getPoint(s)
    return { p, a, b, w, length }
  })
  return grid(steps, sides, (s, t) => {
    const { p, a, b, w, length } = sections[Math.round(s * steps)]
    const ca = signed(Math.cos(t * TAU), w.z),
      sa = signed(Math.sin(t * TAU), w.z)
    const q = p
      .clone()
      .addScaledVector(a, ca * w.x)
      .addScaledVector(b, sa * w.y)
    const shade = 0.98 - 0.24 * Math.exp(-Math.max(q.y, 0) * 27) - 0.12 * clamp(-sa)
    return [q, seed + length * 0.85, 0.18 + seed + t * 0.64 + ca * 0.023, shade]
  })
}

// Horizontal sections keep end grain flush with the floor even on a splayed leg.
export function legShape(rows: Section[], n: number, m: number, seed: number) {
  const line = new CatmullRomCurve3(rows.map(([x, y, z]) => V(x, y, z)))
  const radii = new CatmullRomCurve3(
    rows.map((p) => V(p[3], p[4], 0)),
    false,
    'catmullrom',
    0.32,
  )
  return grid(n, m, (s, t) => {
    const p = line.getPoint(s),
      extent = radii.getPoint(s)
    const a = t * TAU
    p.x += extent.x * signed(Math.cos(a), 0.76)
    p.z += extent.y * signed(Math.sin(a), 0.76)
    return [p, seed + p.y * 0.92, 0.19 + t * 0.62 + seed * 0.33, 0.96 - 0.64 * Math.exp(-p.y * 28)]
  })
}

// [height, radius in x, radius in z] profile, built from the bottom upwards.
export function turn(profile: Point[], sides: number, shape = 1, verticalGrain = false) {
  let len = 0
  const lengths = profile.map(([y, x, z], i) => {
    if (i) len += Math.hypot(y - profile[i - 1][0], x - profile[i - 1][1], z - profile[i - 1][2])
    return len
  })
  return grid(profile.length - 1, sides, (s, t) => {
    const row = Math.round(s * (profile.length - 1))
    const [y, w, d] = profile[row]
    const a = t * TAU,
      x = w * signed(Math.cos(a), shape),
      z = d * signed(Math.sin(a), shape)
    const u = verticalGrain ? lengths[row] : x
    const v = verticalGrain ? t * 2 : z * 2 + y
    return [V(x, y, z), u, v, 0.94 - 0.36 * Math.exp(-Math.abs(y) * 35)]
  })
}

export function box(parent: Object3D, mat: Material, size: Point, at: Point, r = 0.008, segments = 3) {
  const g = new RoundedBoxGeometry(...size, segments, r)
  const pos = g.getAttribute('position'),
    uv = g.getAttribute('uv')
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) + pos.getZ(i) * 0.4, pos.getY(i) + pos.getZ(i))
  }
  return mesh(parent, g, mat, ...at)
}
export function rod(parent: Object3D, mat: Material, a: Point, b: Point, r: number, top = r, sides = 16) {
  const from = V(...a),
    to = V(...b)
  const m = mesh(parent, new CylinderGeometry(top, r, from.distanceTo(to), sides), mat)
  m.position.lerpVectors(from, to, 0.5)
  m.quaternion.setFromUnitVectors(V(0, 1, 0), to.sub(from).normalize())
  return m
}
export function piping(
  parent: Object3D,
  mat: Material,
  pts: Vector3[],
  radius: number,
  sides = 7,
  closed = true,
) {
  const curve = new CatmullRomCurve3(pts, closed, 'catmullrom', 0.48)
  return mesh(parent, new TubeGeometry(curve, pts.length * 2, radius, sides, closed), mat)
}

// Analytic irradiance occlusion for the footprint, independent of key-shadow direction.
export function contact(
  parent: Object3D,
  x: number,
  z: number,
  w: number,
  d: number,
  opacity: number,
  square = 0,
) {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      strength: { value: opacity },
      shape: { value: square },
      tint: { value: new Color('#281607') },
    },
    vertexShader: `varying vec2 tc;
      void main(){tc=uv * 2. - 1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 tc;uniform float strength,shape; uniform vec3 tint;
      void main(){
        float r=mix(length(tc),pow(pow(abs(tc.x),5.)+pow(abs(tc.y),5.),.2),shape);
        gl_FragColor=vec4(tint,strength*(1.-smoothstep(.1,1.,r)));
        #include <colorspace_fragment>
      }`,
  })
  const m = new Mesh(new PlaneGeometry(w, d), material)
  m.rotation.x = -Math.PI / 2
  m.position.set(x, 0.0015, z)
  m.renderOrder = 1
  parent.add(m)
  return m
}

export function orbitRing(w: number, d: number, round: number, t: number, y: number) {
  const a = t * TAU
  return V(signed(Math.cos(a), round) * w, y, signed(Math.sin(a), round) * d)
}

// Blend a closed ring onto a rounded rectangular path without undersampling the straight sections.
export function roundedPoint(w: number, d: number, r: number, t: number, y: number) {
  const q = Math.floor((t % 1) * 4),
    k = (t % 1) * 4 - q
  const x = q % 2 ? d : w,
    z = q % 2 ? w : d
  const span = x + z - 2 * r + r * Math.PI * 0.5,
    h = span * k
  const a = clamp((h - (z - r)) / r, 0, Math.PI * 0.5)
  const u = x - r + r * Math.cos(a) - Math.max(0, h - (z - r + r * Math.PI * 0.5))
  const v = Math.min(z - r, h) + r * Math.sin(a)
  return V(q === 0 ? u : q === 1 ? -v : q === 2 ? -u : v, y, q === 0 ? v : q === 1 ? u : q === 2 ? -v : -u)
}

export function interpolateRows(rows: number[][], t: number) {
  const x = clamp(t) * (rows.length - 1),
    i = Math.min(rows.length - 2, Math.floor(x))
  return rows[i].map((v, k) => mix(v, rows[i + 1][k], x - i))
}
