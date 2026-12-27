import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { texture, surfaces } from './room-textures.js'

const PI = Math.PI
const axis = new THREE.Vector3(0, 1, 0)

// Build the furniture in local coordinates. Bake rigid parts with the same finish
// into a single draw, keeping the independent physics bodies out of the batches.
export function workshop(rand) {
  const maps = surfaces(rand)
  const cache = new Map()
  const rgb = new THREE.Color()
  const point = new THREE.Vector3()
  const normal = new THREE.Vector3()
  const nm = new THREE.Matrix3()

  function geometry(key, make) {
    if (!cache.has(key)) cache.set(key, make())
    return cache.get(key)
  }
  function finish(options) {
    return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.63, ...options })
  }
  function luminous(map, opts) {
    return new THREE.MeshBasicMaterial({ vertexColors: true, map, ...opts })
  }
  const stone = finish({ map: maps.terrazzo, roughness: 0.44, bumpMap: maps.terrazzo, bumpScale: 0.012 })
  const tile = finish({ map: maps.tiles, roughness: 0.25, bumpMap: maps.tiles, bumpScale: 0.035 })
  const plaster = finish({ map: maps.plaster, roughness: 1 })
  const oak = finish({ map: maps.wood, roughness: 0.34, bumpMap: maps.wood, bumpScale: 0.025 })
  const cloth = finish({ map: maps.jacquard, roughness: 0.95, bumpMap: maps.jacquard, bumpScale: 0.032 })
  const lantern = finish({ map: maps.lamp, emissiveMap: maps.lamp, emissive: 0xff5a23, emissiveIntensity: 0.95 })
  const metal = finish({ roughness: 0.32, metalness: 0.68 })
  const paint = finish({ roughness: 0.38 })
  const matte = finish({ roughness: 0.91 })
  const foliage = finish({ roughness: 0.71, side: THREE.DoubleSide })
  const led = luminous(null, { toneMapped: false })
  const glass = finish({ roughness: 0.09, metalness: 0.15, opacity: 0.32, transparent: true, depthWrite: false })
  const falloff = texture(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
    g.addColorStop(0, 'white')
    g.addColorStop(0.3, 'rgba(255,255,255,.72)')
    g.addColorStop(0.62, 'rgba(255,255,255,.25)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
  })
  const occlusion = luminous(falloff, { depthWrite: false, transparent: true, opacity: 0.68 })
  const glow = luminous(falloff, {
    depthWrite: false,
    transparent: true,
    blending: THREE.AdditiveBlending,
    opacity: 0.43,
  })
  const noCast = new Set([plaster, tile, stone, led, lantern, glass, glow, occlusion])
  const printed = new Map()
  function poster(map) {
    if (!printed.has(map)) printed.set(map, finish({ map, roughness: 0.86 }))
    return printed.get(map)
  }
  function group(parent, x = 0, y = 0, z = 0, yaw = 0) {
    const target = new THREE.Group()
    target.position.set(x, y, z)
    target.rotation.y = yaw
    parent.add(target)
    return target
  }
  function add(parent, geo, mat, tint, x, y, z, w = 1, h = 1, d = 1) {
    const m = new THREE.Mesh(geo, mat)
    m.userData.tint = tint
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    parent.add(m)
    return m
  }
  function box(g, mat, tint, x, y, z, w, h, d, r = 0) {
    if (r > 0) {
      const geo = geometry(['b', w, h, d, r].join(), () => new RoundedBoxGeometry(w, h, d, 1, r))
      return add(g, geo, mat, tint, x, y, z)
    }
    return add(
      g,
      geometry('box', () => new THREE.BoxGeometry()),
      mat,
      tint,
      x,
      y,
      z,
      w,
      h,
      d,
    )
  }
  function ball(g, mat, tint, x, y, z, w, h, d, n = 12) {
    return add(
      g,
      geometry('s' + n, () => new THREE.SphereGeometry(1, n, Math.ceil(n * 0.7))),
      mat,
      tint,
      x,
      y,
      z,
      w,
      h,
      d,
    )
  }
  function leaf(g, tint, x, y, z, r) {
    const geo = geometry('foliage', () => {
      const geo = new THREE.PlaneGeometry(2, 2, 4, 2)
      const p = geo.attributes.position
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i),
          v = p.getY(i)
        const width = 0.012 + 0.398 * (1 - u * u)
        p.setXYZ(i, u, 0.148 * u * u - 0.087 * Math.abs(v), v * width)
      }
      geo.computeVertexNormals()
      return geo
    })
    return add(g, geo, foliage, tint, x, y, z, r, r, r)
  }
  function tube(g, mat, tint, x, y, z, r, h, s = r, n = 16) {
    const ratio = r / s
    return add(
      g,
      geometry('c' + n + '-' + ratio, () => new THREE.CylinderGeometry(ratio, 1, 1, n)),
      mat,
      tint,
      x,
      y,
      z,
      s,
      h,
      s,
    )
  }
  function rod(g, mat, tint, a, b, r, s = r, n = 8) {
    const target = new THREE.Vector3(...b)
    const source = new THREE.Vector3(...a)
    const m = tube(
      g,
      mat,
      tint,
      (a[0] + b[0]) * 0.5,
      (a[1] + b[1]) * 0.5,
      (a[2] + b[2]) * 0.5,
      r,
      target.distanceTo(source),
      s,
      n,
    )
    m.quaternion.setFromUnitVectors(axis, target.sub(source).normalize())
    return m
  }
  function ring(g, mat, tint, x, y, z, r, t, n = 24) {
    const geo = geometry(['r', r, t, n].join(), () => new THREE.TorusGeometry(r, t, 6, n))
    return add(g, geo, mat, tint, x, y, z)
  }
  function stripe(g, mat, tint, path, r, n = 14) {
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.map((a) => new THREE.Vector3(...a))), n, r, 6)
    return add(g, geo, mat, tint, 0, 0, 0)
  }
  function lathe(g, mat, tint, x, y, z, shape, n = 24) {
    const geo = geometry(
      'p' + n + '-' + shape.join(),
      () =>
        new THREE.LatheGeometry(
          shape.map((p) => new THREE.Vector2(...p)),
          n,
        ),
    )
    return add(g, geo, mat, tint, x, y, z)
  }
  function decal(g, mat, tint, x, y, z, w, h) {
    const geo =
      mat === stone
        ? geometry('floor', () => new THREE.PlaneGeometry(1, 1, 40, 42))
        : geometry('plane', () => new THREE.PlaneGeometry())
    return add(g, geo, mat, tint, x, y, z, w, h)
  }
  function shadow(g, x, y, z, w, d, color = 0x271207) {
    const m = decal(g, occlusion, color, x, y + 0.002, z, w, d)
    m.rotation.x = -PI / 2
    return m
  }
  function bake(root, ao = false) {
    root.updateWorldMatrix(true, true)
    const inv = root.matrixWorld.clone().invert()
    const lists = new Map()
    root.traverse((obj) => {
      if (!obj.isMesh) return
      const mat = obj.material
      if (!lists.has(mat)) lists.set(mat, { count: 0, n: 0, parts: [] })
      const list = lists.get(mat)
      list.count += obj.geometry.attributes.position.count
      list.n += obj.geometry.index?.count ?? obj.geometry.attributes.position.count
      list.parts.push(obj)
    })
    root.clear()
    for (const [mat, list] of lists) {
      const geo = new THREE.BufferGeometry()
      const pos = new Float32Array(list.count * 3)
      const norm = new Float32Array(list.count * 3)
      const uv = new Float32Array(list.count * 2)
      const color = new Uint8Array(list.count * 3)
      const idx = list.count > 65535 ? new Uint32Array(list.n) : new Uint16Array(list.n)
      let offset = 0,
        base = 0
      const shade = ao && !mat.isMeshBasicMaterial && mat !== stone
      for (const m of list.parts) {
        const matrix = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)
        nm.getNormalMatrix(matrix)
        rgb.set(m.userData.tint)
        const attrs = m.geometry.attributes
        const count = attrs.position.count
        for (let i = 0; i < count; i++) {
          point.fromBufferAttribute(attrs.position, i).applyMatrix4(matrix)
          normal.fromBufferAttribute(attrs.normal, i).applyNormalMatrix(nm)
          const p = (offset + i) * 3
          point.toArray(pos, p)
          normal.toArray(norm, p)
          let light = 1
          if (shade) {
            const h = Math.max(0, point.y)
            light = (0.61 + 0.39 * Math.min(h * 3.9, 1)) * (1 - 0.28 * Math.max(-normal.y, 0))
            if (mat !== plaster && mat !== tile) {
              light *= 0.78 + 0.22 * THREE.MathUtils.clamp((point.z + 3.4) * 2.3, 0, 1)
            }
          }
          // Warm bounce near the window and local falloff across the stone.
          if (mat === stone) {
            const u = point.x,
              v = point.z
            const edge = Math.min(4.7 - Math.abs(u), 3.4 + v)
            const sunlit = Math.exp(-0.37 * (u - v * 0.85 + 0.55) ** 2 - 0.16 * (v + 0.57) ** 2)
            light = (0.78 + 0.22 * sunlit) * (0.46 + 0.54 * THREE.MathUtils.clamp(edge, 0, 1))
          } else if (shade) {
            const sunlit = Math.exp(-0.37 * (point.x + 2.68) ** 2)
            light *= 0.91 + 0.09 * sunlit
            if (mat === plaster || mat === tile) light *= 0.93
          }
          color[p] = Math.round(rgb.r * 255 * light)
          color[p + 1] = Math.round(rgb.g * 255 * light * (shade ? 0.98 : 1))
          color[p + 2] = Math.round(rgb.b * 255 * light * (shade ? 0.955 : 1))
        }
        uv.set(attrs.uv.array, offset * 2)
        if (m.geometry.index) {
          const ids = m.geometry.index.array
          for (let i = 0; i < ids.length; i++) idx[base++] = ids[i] + offset
        } else {
          for (let i = 0; i < count; i++) idx[base++] = i + offset
        }
        offset += count
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      geo.setAttribute('normal', new THREE.BufferAttribute(norm, 3))
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
      geo.setAttribute('color', new THREE.BufferAttribute(color, 3, true))
      geo.setIndex(new THREE.BufferAttribute(idx, 1))
      const object = new THREE.Mesh(geo, mat)
      object.receiveShadow = !mat.isMeshBasicMaterial
      object.castShadow = !noCast.has(mat) && !mat.isMeshBasicMaterial
      if (mat === occlusion) object.renderOrder = -2
      if (mat === glow) object.renderOrder = 2
      root.add(object)
    }
    return root
  }
  return {
    stone,
    tile,
    plaster,
    oak,
    cloth,
    lantern,
    metal,
    paint,
    matte,
    led,
    glass,
    glow,
    occlusion,
    luminous,
    finish,
    poster,
    group,
    box,
    ball,
    leaf,
    tube,
    rod,
    ring,
    stripe,
    lathe,
    decal,
    shadow,
    bake,
    falloff,
  }
}
