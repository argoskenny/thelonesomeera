import * as T from 'three'

// Keep the range of the sunset capture. Shop light boxes and the stage strip
// lights are local emitters, so add them before the GGX convolution, not to
// the final image. Narrow sources show up best in the polished prop trim.
export function lightProbe(renderer, hdr, street, distance, span, center, horizon) {
  if (
    !renderer.extensions.has('EXT_color_buffer_float') &&
    !renderer.extensions.has('EXT_color_buffer_half_float')
  ) {
    hdr.dispose()
    return null
  }
  const { data, width, height } = hdr.image
  // Composite the actual retail facade into the HDR capture from a
  // point 1.4 m above the stage. Use the same plane as the visible plate.
  const canvas = document.createElement('canvas')
  const w = (canvas.width = 512)
  const h = (canvas.height = Math.round((w * street.height) / street.width))
  const ctx = canvas.getContext('2d')
  ctx.drawImage(street, 0, 0, w, h)
  const facade = ctx.getImageData(0, 0, w, h).data
  const gamma = Float32Array.from(
    { length: 256 },
    (_, i) => T.ColorManagement.toWorkingColorSpace(new T.Color(i / 255, 0, 0), T.SRGBColorSpace).r,
  )
  for (let x = Math.floor(width * 0.12); x < width * 0.38; x++) {
    const azimuth = 2 * Math.PI * ((x + 0.5) / width - 0.25)
    const u = 0.5 + (Math.tan(azimuth) * distance - center) / span
    if (u < 0 || u >= 1) continue
    for (let y = Math.floor(height * 0.31); y < height * 0.53; y++) {
      const altitude = Math.PI * (0.5 - (y + 0.5) / height)
      const v = horizon - (((Math.tan(altitude) * distance) / Math.cos(azimuth)) * w) / (h * span)
      if (v < 0 || v >= 1) continue
      const blend = T.MathUtils.smoothstep(Math.min(u, v, 1 - u, 1 - v), 0, 0.1)
      const src = 4 * (Math.floor(v * h) * w + Math.floor(u * w))
      const dst = 4 * (y * width + x)
      for (let c = 0; c < 3; c++) {
        const light = gamma[facade[src + c]]
        const level = light * (0.68 + 3.4 * light * light)
        const old = T.DataUtils.fromHalfFloat(data[dst + c])
        data[dst + c] = T.DataUtils.toHalfFloat(old + (level - old) * blend)
      }
    }
  }
  const panels = [
    [0.069, 0.49, 0.016, 0.095, 2.4, 11, 23],
    [0.412, 0.502, 0.012, 0.087, 24, 1.5, 5],
    [0.676, 0.485, 0.041, 0.028, 11, 3.4, 1.2],
    [0.819, 0.477, 0.024, 0.04, 1.1, 7.5, 15],
    [0.754, 0.32, 0.041, 0.012, 12, 10, 8],
  ]
  for (const [u, v, w, h, r, g, b] of panels) {
    const source = [r, g, b]
    for (let y = Math.floor((v - h) * height); y < (v + h) * height; y++) {
      for (let x = Math.floor((u - w) * width); x < (u + w) * width; x++) {
        const offset = (y * width + x) * 4
        for (let c = 0; c < 3; c++) {
          const radiance = T.DataUtils.fromHalfFloat(data[offset + c])
          data[offset + c] = T.DataUtils.toHalfFloat(radiance + source[c])
        }
      }
    }
  }
  hdr.needsUpdate = true
  const pmrem = new T.PMREMGenerator(renderer)
  const probe = pmrem.fromEquirectangular(hdr)
  probe.texture.name = 'Ximen • evening IBL'
  pmrem.dispose()
  hdr.dispose()
  return probe.texture
}

function texture(bytes, size, repeat, name) {
  const map = new T.DataTexture(bytes, size, size)
  map.name = name
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(...repeat)
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

// A seamless height field and its corresponding roughness. The small
// texture set is shared by every instance and generated once at load time.
function surface(kind, repeat) {
  const size = kind === 'stone' ? 256 : 128
  const count = size * size
  const relief = new Float32Array(count)
  const normal = new Uint8Array(count * 4)
  const finish = new Uint8Array(count * 4)
  let seed = 733
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const noise = Float32Array.from({ length: count }, random)
  const at = (x, y) => (x & (size - 1)) + (y & (size - 1)) * size
  const ease = (t) => t * t * (3 - 2 * t)
  const mix = (a, b, t) => a + (b - a) * t
  function grain(u, v, n) {
    const x = Math.floor(u * n),
      y = Math.floor(v * n)
    const a = ease(u * n - x),
      b = ease(v * n - y)
    const value = (i, j) => noise[at(i % n, j % n)]
    return mix(mix(value(x, y), value(x + 1, y), a), mix(value(x, y + 1), value(x + 1, y + 1), a), b)
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = at(x, y),
        u = x / size,
        v = y / size
      const fine = noise[i]
      const mottled = grain(u, v, 8) * 0.52 + grain(u, v, 16) * 0.28 + grain(u, v, 32) * 0.2
      let rough
      if (kind === 'stone') {
        rough = 0.89 + 0.075 * mottled + fine * 0.035
        relief[i] = 0.38 * mottled + fine * 0.22
      } else if (kind === 'tailoring') {
        const weave = Math.cos(Math.PI * x * 0.5) * Math.cos(Math.PI * y * 0.5)
        relief[i] = 0.15 * weave + 0.38 * mottled + 0.27 * fine
        rough = 0.71 + weave * 0.08 + 0.25 * mottled + 0.055 * fine
      } else if (kind === 'satin steel') {
        const brush = noise[at(Math.floor(x / 32), y)]
        relief[i] = brush * 0.55 + fine * 0.22 + 0.2 * mottled
        rough = 0.52 + 0.29 * brush + 0.18 * mottled
      } else {
        relief[i] = fine * 0.38 + 0.49 * grain(u, v, 32) + mottled * 0.24
        rough = 0.61 + 0.28 * mottled + 0.11 * fine
      }
      finish[i * 4 + 1] = Math.round(rough * 255)
      finish[i * 4 + 3] = 255
    }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = relief[at(x - 1, y)] - relief[at(x + 1, y)]
      const dy = relief[at(x, y - 1)] - relief[at(x, y + 1)]
      const scale = 127.5 / Math.hypot(dx, dy, 1)
      normal.set(
        [Math.round(127.5 + dx * scale), Math.round(127.5 + dy * scale), Math.round(127.5 + scale), 255],
        4 * at(x, y),
      )
    }
  return {
    normal: texture(normal, size, repeat, kind + ' normal'),
    rough: texture(finish, size, repeat, kind + ' roughness'),
  }
}

// Batching removes the single-face box UVs. Bake a continuous metric
// projection per triangle so the finish never swims with the camera.
function planarUV(g) {
  const { position: p, normal: n } = g.attributes
  const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2)
  for (let i = 0; i < p.count; i++) {
    const t = g.index ? i : i - (i % 3)
    const ax = Math.abs(n.getX(t)),
      ay = Math.abs(n.getY(t)),
      az = Math.abs(n.getZ(t))
    const side = ax > ay && ax > az
    uv.setXY(i, side ? p.getZ(i) : p.getX(i), !side && ay > az ? p.getZ(i) : p.getY(i))
  }
  g.setAttribute('uv', uv)
}

export function finishes() {
  const maps = {
    stone: surface('stone', [20, 7]),
    cloth: surface('tailoring', [12, 12]),
    metal: surface('satin steel', [1.8, 1.8]),
    enamel: surface('lacquer', [2, 2]),
  }
  return (mesh, mat) => {
    if (!mat.isMeshStandardMaterial) return
    if (!mesh.geometry.attributes.uv) planarUV(mesh.geometry)
    const type =
      mat.name === 'Dry pavers' ? 'stone' : mesh.isSkinnedMesh ? 'cloth' : mat.metalness > 0.48 ? 'metal' : 'enamel'
    if (!mat.roughnessMap) {
      mat.roughnessMap = maps[type].rough
      if (type !== 'stone') mat.roughness = Math.min(1, mat.roughness * 1.16)
    }
    if (!mat.normalMap) {
      mat.normalMap = maps[type].normal
      mat.normalScale.setScalar(type === 'metal' ? 0.095 : type === 'cloth' ? 0.14 : mat.roughness * 0.38)
    }
  }
}
