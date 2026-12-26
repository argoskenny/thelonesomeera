import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { display } from './displays'

function tile(kind: 'perforation' | 'twill' | 'grain') {
  const n = 256,
    data = new Uint8Array(n * n * 4)
  let seed = 501
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      seed = (Math.imul(1664525, seed) + 1013904223) | 0
      const grain = seed / 2147483648
      const u = x + y + 256,
        v = x - y + 256
      const isWarp = (Math.floor(u / 16) + Math.floor(v / 16)) % 4 < 2
      const k = (isWarp ? u : v) % 16
      const pore = Math.hypot(((x + (y % 64 < 32 ? 16 : 0)) % 32) - 16, (y % 32) - 16)
      const value =
        kind === 'twill'
          ? (130 + 52 * Math.cos((k - 8) * 0.28) + 22 * Math.sin(k * 1.57)) * (isWarp ? 1 : 0.41)
          : kind === 'perforation' && pore < 7
            ? pore < 5
              ? 17
              : 245
            : 183 + grain * 53
      data.set([value, value, value, 255], 4 * (x + n * y))
    }
  const map = new T.DataTexture(data, n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 6
  map.generateMipmaps = map.needsUpdate = true
  return map
}

export function trimMaterials() {
  const grain = tile('grain'),
    weave = tile('twill'),
    pores = tile('perforation')
  const metal = (color: number, roughness: number, metalness = 0.86) =>
    new T.MeshStandardMaterial({ color, metalness, roughness })
  const bright = metal(0xe4dcd3, 0.245)
  // Directional grain and a broad edge reflection on the milled spokes.
  const alloy = metal(0xaaa7a1, 0.33, 0.81)
  alloy.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
        vec3 P = cameraPosition - transpose(mat3(viewMatrix))*vViewPosition;
        vec3 R = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float phase = P.y * 39. + abs(P.x) * 19. + R.y * 1.6;
        float highlight = .5 + .5*cos(phase);
        float striation = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        outgoingLight *= .19+.59*pow(highlight,1.65)+.089*striation;
        outgoingLight += vec3(.064,.059,.055)*pow(highlight,3.);
        #include <opaque_fragment>
      `,
    )
  }
  const dark = metal(0x4c5057, 0.335)
  const copper = metal(0xe66324, 0.31, 0.66)
  const matte = metal(0x17181b, 0.54, 0.09)
  const recess = metal(0x060608, 0.79, 0.01)
  const glass = metal(0x090a0c, 0.165, 0.32)
  const stitch = metal(0xdd6f39, 0.55, 0.13)
  const leather = new T.MeshStandardMaterial({
    color: 0x29292c,
    roughness: 0.59,
    map: grain,
    bumpMap: grain,
    bumpScale: 0.00031,
  })
  const suede = new T.MeshStandardMaterial({
    color: 0x232226,
    roughness: 0.59,
    map: pores,
    bumpMap: pores,
    bumpScale: 0.00037,
  })
  const carbon = new T.MeshPhysicalMaterial({
    color: 0x393b40,
    metalness: 0.38,
    roughness: 0.34,
    clearcoat: 0.26,
    clearcoatRoughness: 0.25,
    map: weave,
    bumpMap: weave,
    bumpScale: 0.00012,
  })
  const ambient = new T.MeshBasicMaterial({ color: 0xff752a, toneMapped: false })
  return { bright, alloy, dark, copper, matte, recess, glass, stitch, leather, suede, carbon, ambient, grain }
}

export type Trim = ReturnType<typeof trimMaterials>
type Point = [number, number]
type Position = [number, number, number]

// Controls are modelled in millimetres. Keep individual touch targets, but
// combine fixed ribs, stitch runs and the flutes on each encoder by material.
export class Tooling {
  private pieces = new Map<T.Material, T.BufferGeometry[]>()
  add(material: T.Material, g: T.BufferGeometry) {
    if (!this.pieces.has(material)) this.pieces.set(material, [])
    this.pieces.get(material)!.push(g)
  }
  box(mat: T.Material, w: number, h: number, d: number, x: number, y: number, z: number, r = 0, angle = 0) {
    const g = r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d)
    this.add(mat, g.rotateZ(angle).translate(x, y, z))
  }
  inset(mat: T.Material, outline: Point[], z: number, d: number, bevel = 1, round = 4) {
    const shape = new T.Shape()
    const mix = (a: Point, b: Point): Point => {
      const f = Math.min(0.49, round / Math.hypot(b[0] - a[0], b[1] - a[1]))
      return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])]
    }
    outline.forEach((p, i) => {
      const previous = mix(p, outline[(i + outline.length - 1) % outline.length])
      if (!i) shape.moveTo(...previous)
      else shape.lineTo(...previous)
      shape.quadraticCurveTo(...p, ...mix(p, outline[(i + 1) % outline.length]))
    })
    shape.closePath()
    const geo = new T.ExtrudeGeometry(shape, {
      depth: d,
      bevelEnabled: !!bevel,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 4,
      curveSegments: 6,
    })
    const uv = geo.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 29, uv.getY(i) / 29)
    this.add(mat, geo.translate(0, 0, z))
  }
  pipe(mat: T.Material, path: Position[], r: number, steps = 40, sides = 8) {
    const curve = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)))
    this.add(mat, new T.TubeGeometry(curve, steps, r, sides))
  }
  disc(mat: T.Material, x: number, y: number, z: number, r: number, d: number, r2 = r) {
    this.add(mat, new T.CylinderGeometry(r2, r, d, 56).rotateX(Math.PI / 2).translate(x, y, z))
  }
  dial(m: Trim, x: number, y: number, z: number, r: number, d: number, face: T.Material, edge = m.bright) {
    this.disc(m.recess, x, y, z, r + 2, 4)
    this.disc(edge, x, y, z + d * 0.5, r, d)
    this.disc(m.dark, x, y, z + d * 0.5, r + 0.08, d * 0.68)
    const n = Math.round((2 * Math.PI * r) / 1.42)
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n
      this.box(
        edge,
        0.61,
        0.42,
        d * 0.69,
        x + Math.cos(a) * (r + 0.11),
        y + Math.sin(a) * (r + 0.11),
        z + d * 0.5,
        0,
        a,
      )
    }
    this.disc(edge, x, y, z + d + 0.4, r, 0.8, r - 0.87)
    this.disc(m.recess, x, y, z + d + 0.9, r - 1.2, 0.75)
    this.add(face, new T.CircleGeometry(r - 2, 64).translate(x, y, z + d + 1.33))
  }
  label(value: string, x: number, y: number, z: number, w: number, h: number, angle = 0) {
    const mark = display(256, Math.round((256 * h) / w))
    mark.text(value, 128, (128 * h) / w, Math.min((204 * h) / w, 397 / value.length), '#e6e4df', 2, 500)
    mark.material.transparent = true
    mark.material.map!.needsUpdate = true
    this.add(mark.material, new T.PlaneGeometry(w, h).rotateZ(angle).translate(x, y, z))
  }
  finish() {
    const group = new T.Group()
    this.pieces.forEach((parts, m) => {
      const result =
        parts.length === 1 ? parts[0] : mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))
      const mesh = new T.Mesh(result, m)
      mesh.castShadow = mesh.receiveShadow = m instanceof T.MeshStandardMaterial
      group.add(mesh)
      if (parts.length > 1) parts.forEach((g) => g.dispose())
    })
    this.pieces.clear()
    return group
  }
}
