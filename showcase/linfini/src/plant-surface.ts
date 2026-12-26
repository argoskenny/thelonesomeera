import * as T from 'three'

// The six macro textures supply surface detail. The silhouettes, folds, ribs,
// veins, pulp and sprigs are meshed in object space, without cut-out planes.
export const leaf = 0,
  silk = 1,
  wood = 2,
  pulp = 3,
  rind = 4,
  pepper = 5
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const tau = Math.PI * 2
export type Point = T.Vector3
export type Coat = T.MeshStandardMaterial
export type Specimen = (u: number, v: number) => T.Vector3

export function materials(atlas: T.Texture) {
  atlas.colorSpace = T.SRGBColorSpace
  atlas.anisotropy = 4
  const canvas = document.createElement('canvas')
  const image = atlas.image as HTMLImageElement
  const w = (canvas.width = image.width)
  const h = (canvas.height = image.height)
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(image, 0, 0)
  const channels = ctx.getImageData(0, 0, w, h).data
  const height = new Uint8Array(w * h)
  // A single linear height field drives both the fine bump and the actual
  // displacement on the fruit, pepper and wood. Use the red channel for petals.
  const bleached = ctx.createImageData(w, h)
  for (let i = 0; i < w * h; i++) {
    const j = i * 4
    const red = channels[j],
      green = channels[j + 1],
      blue = channels[j + 2]
    const val = (red * 0.39 + green * 0.51 + blue * 0.1) * 0.55 + Math.max(red, green, blue) * 0.45
    height[i] = val
    const neutral = Math.min(255, 106 + val * 1.08)
    bleached.data[j] = bleached.data[j + 1] = bleached.data[j + 2] = neutral
    bleached.data[j + 3] = 255
  }
  ctx.putImageData(bleached, 0, 0)
  const neutral = new T.CanvasTexture(canvas)
  neutral.colorSpace = T.SRGBColorSpace
  const relief = new T.DataTexture(height, w, h, T.RedFormat)
  relief.flipY = true
  relief.minFilter = T.LinearMipmapLinearFilter
  relief.magFilter = T.LinearFilter
  relief.generateMipmaps = true
  relief.needsUpdate = true

  function finish(name: string, rgb: number, roughness: number, bump: number, map = atlas) {
    const material = new T.MeshPhysicalMaterial({
      name,
      color: rgb,
      map,
      vertexColors: true,
      side: T.DoubleSide,
      roughness,
      bumpMap: relief,
      bumpScale: bump,
      envMapIntensity: 0.092,
      specularIntensity: roughness > 0.6 ? 0.082 : 0.49,
    })
    material.shadowSide = T.DoubleSide
    return material
  }
  const dew = new T.MeshPhysicalMaterial({
    name: 'Condensation',
    vertexColors: true,
    roughness: 0.035,
    metalness: 0.68,
    clearcoat: 0.68,
    envMapIntensity: 0.44,
    side: T.DoubleSide,
  })
  const cuts = {
    foliage: finish('Waxy leaf', 0x9fb391, 0.405, 0.0028),
    pepperLeaf: finish('Black pepper vine', 0xced59a, 0.365, 0.0038),
    berry: finish('Piper nigrum', 0xb9ad98, 0.46, 0.0035),
    timber: finish('Agarwood', 0xd9b58d, 0.57, 0.008),
    petal: finish('Damask velvet', 0xff879c, 0.75, 0.0013),
    porcelain: finish('Orchid silk', 0xfff4d6, 0.68, 0.002, neutral),
    flesh: finish('Bergamot juice vesicles', 0xfffba3, 0.25, 0.009),
    citrus: finish('Oil glands', 0xd7df9b, 0.445, 0.005),
    bean: finish('Vanilla pods', 0x7c5947, 0.47, 0.004),
    dew,
  }
  function elevation(tile: number, u: number, v: number) {
    const x = Math.floor((((tile % 3) + 0.012 + 0.976 * u) * w) / 3)
    const y = Math.floor(((Math.floor(tile / 3) + 0.988 - 0.976 * v) * h) / 2)
    return height[y * w + x] / 255
  }
  return { cuts, elevation }
}
export type Skin = ReturnType<typeof materials>

// Batch by finish. A whole rose contains hundreds of folds but needs only
// one draw for the petals. High and low resolution use the same sample points.
class Surface {
  positions: number[] = []
  flex: number[] = []
  colors: number[] = []
  uvs: number[] = []
  indices: number[] = []

  mesh(material: Coat) {
    const geometry = new T.BufferGeometry()
    geometry.setIndex(this.indices)
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('flex', new T.Float32BufferAttribute(this.flex, 4))
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(this.uvs, 2))
    geometry.computeVertexNormals()
    // UVs split the pole of a berry or drop. At the end of the seam the
    // last vertex can belong only to a collapsed triangle. Match its twin.
    const normals = geometry.getAttribute('normal')
    const points = geometry.getAttribute('position')
    const axis = V(),
      origin = V(),
      candidate = V()
    for (let i = 0; i < normals.count; i++) {
      if (axis.fromBufferAttribute(normals, i).lengthSq() > 0) continue
      origin.fromBufferAttribute(points, i)
      for (const j of [i - 1, i + 1]) {
        if (
          j < 0 ||
          j >= normals.count ||
          candidate.fromBufferAttribute(points, j).distanceToSquared(origin) > 1e-12
        )
          continue
        if (axis.fromBufferAttribute(normals, j).lengthSq() > 0) break
      }
      if (axis.lengthSq() === 0) axis.set(0, 0, 1)
      normals.setXYZ(i, axis.x, axis.y, axis.z)
    }
    const mesh = new T.Mesh(geometry, material)
    mesh.name = material.name
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
}

export class Spray {
  private surfaces = new Map<Coat, Surface>()
  private hinge = new T.Vector4(0, 0, 0, 0)
  private seed: number
  readonly skin: Skin
  readonly fine: boolean

  constructor(skin: Skin, fine: boolean, seed: number) {
    this.skin = skin
    this.fine = fine
    this.seed = seed
  }

  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }

  // The projection along each stalk is zero at the joint. Store it with
  // the vertices so the ribs, attached dew and petals share a bend field.
  bend(base: Point, tip: Point, flexibility: number) {
    const axis = tip.clone().sub(base)
    axis.multiplyScalar(Math.sqrt(flexibility) / Math.max(0.0001, axis.lengthSq()))
    this.hinge.set(axis.x, axis.y, axis.z, -base.dot(axis))
  }

  rigid() {
    this.hinge.set(0, 0, 0, 0)
  }

  grid(
    material: Coat,
    tile: number,
    columns: number,
    rows: number,
    point: (u: number, v: number, uv: T.Vector2, tint: T.Color) => Point,
  ) {
    let batch = this.surfaces.get(material)
    if (!batch) this.surfaces.set(material, (batch = new Surface()))
    const n = this.fine ? columns : Math.max(4, Math.ceil(columns * 0.59))
    const m = this.fine ? rows : Math.max(3, Math.ceil(rows * 0.61))
    const start = batch.positions.length / 3
    const uv = new T.Vector2(),
      tint = new T.Color()
    for (let j = 0; j <= m; j++) {
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          v = j / m
        const p = point(u, v, uv.set(u, v), tint.setRGB(1, 1, 1))
        batch.positions.push(p.x, p.y, p.z)
        batch.flex.push(this.hinge.x, this.hinge.y, this.hinge.z, this.hinge.w)
        batch.uvs.push(
          ((tile % 3) + 0.012 + uv.x * 0.976) / 3,
          (1 - Math.floor(tile / 3) + 0.012 + uv.y * 0.976) / 2,
        )
        batch.colors.push(tint.r, tint.g, tint.b)
        if (i && j) {
          const d = start + j * (n + 1) + i,
            a = d - n - 2
          batch.indices.push(a, a + 1, d, a, d, d - 1)
        }
      }
    }
  }

  stem(path: T.Curve<Point>, width: number, material = this.skin.cuts.foliage, end = 0.3, pod = false) {
    const tile = pod ? wood : leaf
    const reference = Math.abs(path.getTangent(0.5).z) < 0.87 ? V(0, 0, 1) : V(0, 1, 0)
    this.grid(material, tile, pod ? 18 : 8, pod ? 48 : 18, (u, t, uv, tint) => {
      const axis = path.getTangent(t)
      const lateral = V().crossVectors(axis, reference).normalize()
      const normal = V().crossVectors(lateral, axis)
      const a = tau * u + (pod ? t * 4 : 0)
      let radius = width * (1 + t * (end - 1))
      if (pod) {
        radius *= 1 + 0.14 * Math.sin(a * 3 + t * 12) + 0.055 * Math.cos(7 * a - t * 3)
        radius *= 0.15 + 0.85 * Math.min(1, Math.sqrt(Math.min(t, 1 - t) * 19))
        tint.setScalar(0.68 + 0.35 * Math.cos(a * 3 + t * 7))
      } else {
        uv.x *= 0.45
        tint.setScalar(1.35 - 0.6 * t)
      }
      return path
        .getPoint(t)
        .addScaledVector(lateral, radius * Math.cos(a))
        .addScaledVector(normal, radius * Math.sin(a))
    })
  }

  bead(center: Point, radius: number, material: Coat = this.skin.cuts.dew, shade = 0xffffff) {
    const r = this.random(),
      seed = tau * r
    const rough = material === this.skin.cuts.berry
    this.grid(material, pepper, rough ? 16 : 9, rough ? 12 : 6, (u, v, uv, tint) => {
      const a = tau * u,
        b = (v - 0.5) * Math.PI
      const x = Math.cos(a) * Math.cos(b),
        y = Math.sin(b),
        z = Math.sin(a) * Math.cos(b)
      uv.set(0.5 + 0.465 * Math.cos(b) * Math.cos(a + seed), 0.5 + 0.46 * y)
      tint.setHex(shade)
      let d = radius
      if (rough) {
        const pore = this.skin.elevation(pepper, uv.x, uv.y)
        d *=
          0.958 +
          0.16 * (pore - 0.2) +
          0.059 * Math.sin(6 * a + seed + 3 * b) * Math.cos(b) +
          0.032 * Math.sin(7 * b)
        tint.multiplyScalar(0.73 + r * 0.39 + 0.19 * y)
      } else if (material === this.skin.cuts.dew) {
        tint.multiplyScalar(0.17 + 0.39 * Math.max(0, -y) + 0.38 * (1 - Math.abs(z)))
      }
      return V(center.x + d * x, center.y + d * y, center.z + d * z * 0.94)
    })
  }

  droplets(sample: Specimen, count: number, size: number) {
    for (let j = 0; j < count; j++) {
      const u = 0.12 + this.random() * 0.76,
        v = 0.39 + 0.53 * this.random()
      const radius = size * (0.16 + 0.84 * this.random() ** 3)
      const p = sample(u, v)
      p.z += 0.31 * radius
      this.bead(p, radius)
    }
  }

  group(name: string) {
    const group = new T.Group()
    group.name = name
    for (const [material, surface] of this.surfaces) group.add(surface.mesh(material))
    this.surfaces.clear()
    return group
  }
}
