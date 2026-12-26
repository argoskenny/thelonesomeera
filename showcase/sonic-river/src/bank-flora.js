import * as T from 'three'
import { PI, tau, rng, vec, polar, paint, Surface } from './bank-geometry.js'

// One immutable crown and branch layout per species, including the cutouts
// and tint of every leaf spray. Crossing a sector never re-rolls a tree.
function canopy(tall) {
  const trunk = new Surface(), crown = new Surface()
  const r = rng(tall ? 42738 : 8399), detail = rng(tall ? 492371 : 4154)
  const p = vec(0, -.16, 0)
  const fork = vec(-.15, tall ? 3.54 : 2.92, .36)
  const end = vec(.48, tall ? 10.96 : 6.38, tall ? -.42 : .89)
  const wood = tall ? 0xb1ab97 : 0xa59c89
  trunk.tube([p, vec(.18, .35, .12), vec(.13, 1.72, .22), fork, end],
    [.83, .52, .39, .45, .08], wood, 11)
  if (!tall) {
    for (let i = 0; i < 9; i++) {
      const a = i * tau / 9
      trunk.tube([polar(a, 1.73, -.09), polar(a, .71, .14), polar(a, .44, .65),
        polar(a + .37, .31, 2.11), fork], [.042, .21, .17, .13, .08], 0x796e5b, 6)
    }
  }

  function spray(base, theta, len, rise, tone) {
    const axis = polar(theta, 1, rise).normalize()
    const span = polar(theta + PI / 2, len * .56)
    span.applyAxisAngle(axis, detail() * 2.55 - 1.27)
    const n = polar(theta, .64, .75 + rise * .45).normalize()
    const tile = Math.floor(detail() * 4)
    const tint = new T.Color((tall ? [0xccd5aa, 0xe4d896] : [0xc3d8b3, 0xbaced1])[tile % 2])
    tint.multiplyScalar((1.15 + .71 * detail()) * tone)
    const idx = crown.positions.length / 3
    for (let j = 0; j < 2; j++) {
      for (const k of [-1, 1]) {
        const point = base.clone().addScaledVector(axis, j * len).addScaledVector(span, k)
        const normal = n.clone().addScaledVector(span, k * .25).normalize()
        crown.vertex(point, normal, tint.clone().multiplyScalar(j ? 1.32 : .44),
          ((tile % 2) + (k + 1) / 2) / 2, ((tile >> 1) + j) / 2)
      }
    }
    crown.faces.push(idx, idx + 1, idx + 2, idx + 2, idx + 1, idx + 3)
  }

  for (let i = 0; i < 14; i++) {
    const t = i / 14, a = 2.4 * i + r() * .4
    const l = (tall ? 3.1 - 2.42 * t : 4.55 - 2.46 * t) * (.89 + r() * .23)
    const base = fork.clone().lerp(end, t)
    const mid = base.clone().add(polar(a + .18, l * .42, .66 + r() * .7))
    const tip = base.clone().add(polar(a, l, .96 + r() * 1.35))
    const radius = .17 - .09 * t
    trunk.tube([base, mid, tip], [radius, radius * .74, .049], wood, 7)
    if (!tall && i < 7) {
      for (let j = 0; j < 5; j++) {
        const start = mid.clone().lerp(tip, detail() * .72)
        const longRoot = j === 0 && i % 2 && Math.hypot(start.x, start.z) < 2.1
        const drop = longRoot ? start.y : Math.min(start.y - 2.93, .48 + detail() * 1.73)
        const size = drop > 3 ? .047 : .009
        trunk.tube([start, start.clone().add(vec(.064, -drop * .53, .067)),
          start.clone().add(vec(-.027, -drop, -.068))], [size, size * .68, size * .42], 0x695c43, 4)
      }
    }
    for (let j = 0; j < 3; j++) {
      const b = a + (j - 1) * 1.04
      const start = j === 1 ? tip : mid.clone().lerp(tip, .45)
      const out = start.clone().add(polar(b, .6 + r() * .76, .38 + r() * 1.28))
      trunk.tube([start, out], [.06, .018], wood, 4)
      for (let k = 0; k < 5; k++) {
        const theta = b + k * 2.4
        const rise = (detail() - .42) * 2.2
        const len = 1.85 + detail() * .95
        spray(out.clone().lerp(start, detail() * .68), theta, len, rise, .5 + .72 * t)
      }
    }
  }
  return [trunk.geometry(), crown.geometry()]
}

function tuft(plume) {
  const r = rng(48911)
  return paint(512, 512, ctx => {
    for (let i = 0; i < 260; i++) {
      const x = 8 + 496 * r()
      const edge = Math.sin(PI * x / 512)
      const h = (112 + r() * 153) * (plume ? 1 : 1.67) * Math.sqrt(edge)
      const s = (r() - .36) * (plume ? 158 : 60) * edge
      const w = 1.8 + r() * (plume ? 6 : 3.5)
      const tint = .69 + .36 * r()
      const g = ctx.createLinearGradient(x, 512, x + s, 512 - h)
      g.addColorStop(0, plume ? '#62683a' : '#798953')
      g.addColorStop(.62, `rgb(${123 * tint},${149 * tint},${73 * tint})`)
      g.addColorStop(1, `rgb(${161 * tint},${172 * tint},${102 * tint})`)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(x, 512)
      ctx.quadraticCurveTo(x + s * .18, 511 - h, x + s, 520 - h * (.76 + .28 * r()))
      ctx.quadraticCurveTo(x + s * .18 + w, 511 - h, x + w, 512)
      ctx.fill()
    }
    if (!plume) return
    for (let i = 0; i < 6; i++) {
      const dx = r() - .5
      const x = 218 + dx * 134, ex = 278 + 346 * dx, ey = 86 + 180 * r()
      const tilt = 36 + dx * 48
      ctx.lineWidth = 1.6 + r()
      ctx.strokeStyle = '#c5b470'
      ctx.beginPath()
      ctx.moveTo(x, 512)
      ctx.quadraticCurveTo(ex - tilt, ey + 110, ex, ey)
      ctx.stroke()
      for (let j = 0; j < 74; j++) {
        const t = r() * .82
        const u = ex + t * tilt, v = ey - t * 70
        ctx.strokeStyle = r() < .5 ? '#d4b67ecf' : '#efe4c5c8'
        ctx.lineWidth = .8 + r() * 1.28
        ctx.beginPath()
        ctx.moveTo(u, v)
        ctx.lineTo(u + tilt * .37 + (r() - .5) * 24, v - 8 - r() * 25)
        ctx.stroke()
      }
    }
  })
}

function meadow(plume) {
  const blades = new Surface()
  const w = plume ? 1.15 : 1.03
  const h = plume ? 1.9 : .28
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4
    const origin = polar(a, w * .23, plume ? -.05 : -.02)
    const edge = polar(a + PI / 2, w)
    const top = origin.clone().add(polar(a, w * .1, h))
    blades.quad(origin.clone().sub(edge), origin.clone().add(edge),
      top.clone().add(edge), top.clone().sub(edge), 0xffffff)
  }
  return blades.geometry()
}

function windMaterial(map, time, amplitude, leaf, hillside = false) {
  const mat = new T.MeshLambertMaterial({
    map, vertexColors: true, side: T.DoubleSide, alphaTest: leaf ? .34 : .026,
    transparent: !leaf, depthWrite: leaf, forceSinglePass: true, opacity: leaf ? 1 : .74
  })
  mat.customProgramCacheKey = () => 'bank-wind-' + amplitude + hillside
  mat.onBeforeCompile = shader => {
    shader.uniforms.bankTime = time
    shader.vertexShader = 'uniform float bankTime;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vec3 p = (instanceMatrix * vec4(position, 1.)).xyz;
        float t = bankTime * 2.1 + dot(p.xz, vec2(.31, .53));
        float gust = sin(t) + .45 * sin(.52*t + p.z * .071);
        float tip = ${leaf ? 'step(2.,mod(float(gl_VertexID),4.))' : 'uv.y'};
        transformed.x += gust * tip * ${amplitude};
        float tint = .5 + .5 * sin(dot(vec2(1.27,.337),instanceMatrix[3].xz));
        vColor.rgb *= mix(vec3(.93,.93,1.09), vec3(1.24,1.,.94), tint);
        ${hillside ? `
          float fade = smoothstep(465.,605.,length(cameraPosition.xz - instanceMatrix[3].xz));
          transformed.y -= fade * (14. + instanceMatrix[3].y / length(instanceMatrix[1].xyz));
        ` : ''}
      `)
    if (!leaf) {
      shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', `
        #include <beginnormal_vertex>
        objectNormal.y = abs(objectNormal.y) + 3.8;
      `)
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        // Thin, filtered blades pick up the surrounding sward's colour.
        diffuseColor.rgb = mix(vec3(.18,.24,.07), diffuseColor.rgb,
          smoothstep(.09,.59,diffuseColor.a));
        diffuseColor.a *= smoothstep(.0,.3,vMapUv.y);
      `)
    }
    // A spray has one continuous light field, independent of card winding.
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', `
      #include <normal_fragment_begin>
      normal *= faceDirection;
    `)
  }
  return mat
}

export function createFlora(pool, time, maps) {
  const wood = new T.MeshLambertMaterial({ map: maps.bark, vertexColors: true })
  const leaves = windMaterial(maps.crown, time, .035, true)
  const trees = [false, true].map(tall => {
    const [trunk, crown] = canopy(tall)
    // Both batches reference the very same buffers. Only the nearby batch
    // needs to render into the 46 m directional shadow map.
    const batch = (size, casts) => [pool(trunk, wood, size, casts), pool(crown, leaves, size, casts)]
    return { local: batch(48, true), distant: batch(248, false) }
  })
  const grass = pool(meadow(false), windMaterial(tuft(false), time, .044, false), 1250)
  const reeds = pool(meadow(true), windMaterial(tuft(true), time, .17, false), 1700)
  const close = windMaterial(maps.leaf, time, .063, true)
  const [stem, fronds] = coconut()
  const palm = [pool(stem, wood, 58, true), pool(fronds, close, 58, true)]
  const scrub = pool(shrubs(), close, 290)
  const forest = pool(hillside(), windMaterial(maps.crown, time, .08, true, true), 770)
  return { trees, grass, reeds, palm, scrub, forest }
}

// Reuse the local park atlas. Sprays, ferns and shrubs bend around the
// spine of each strip rather than standing upright as crossed billboards.
const tiles = [
  [5, 7, 665, 1005], [690, 8, 664, 1009], [1032, 1544, 496, 496],
  [1544, 1544, 496, 496], [76, 1124, 177, 874], [303, 1036, 175, 761],
  [717, 1126, 159, 820]
]
function blade(s, tile, base, yaw, reach, rise, width, arch, hue, steps = 1) {
  const [x, y, w, h] = tile
  const span = polar(yaw + PI / 2, width / 2)
  const tint = new T.Color(hue)
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const point = base.clone().add(polar(yaw, reach * t, t * rise + arch * t * (1 - t)))
    const k = s.positions.length / 3
    for (const side of [-1, 1]) {
      const n = polar(yaw + side * .34, .44 + t * .5, 1.21 - .38 * t).normalize()
      const p = point.clone().addScaledVector(span, side)
      s.vertex(p, n, tint.clone().multiplyScalar(.39 + 1.33 * t),
        (x + w * (side + 1) / 2) / 2048, 1 - (y + (1 - t) * h) / 2048)
    }
    if (i) s.faces.push(k - 2, k - 1, k, k, k - 1, k + 1)
  }
}

function coconut() {
  const trunk = new Surface(), fronds = new Surface()
  const rand = rng(7521)
  const head = vec(.91, 8.43, .27)
  trunk.tube([vec(0, -.21, 0), vec(.03, .55, .04), vec(.25, 2.94, .14),
    vec(.64, 5.35, .15), vec(.86, 6.99, .23), head],
    [.43, .29, .26, .17, .2, .24], 0xc4bb9e, 9)
  for (let j = 0; j < 18; j++) {
    const a = j * 2.4
    const t = j / 18
    const radius = 3.03 - t + rand() * .58
    const rise = -2.25 + 4.9 * t
    const p = head.clone().add(polar(a, .11, t * .3 - .26))
    const arch = 4.67 - t * 2
    blade(fronds, tiles[j % 2], p, a, radius, rise, 1.41, arch,
      t < .21 ? 0xe9b272 : 0xcee29a, 5)
    trunk.tube([p, p.clone().add(polar(a, radius * .37, rise * .37 + arch * .23)),
      p.clone().add(polar(a, radius * .7, rise * .7 + arch * .21))], [.082, .044, .012], 0x7b914d, 4)
  }
  return [trunk.geometry(), fronds.geometry()]
}

function shrubs() {
  const s = new Surface(), rand = rng(78154)
  for (let i = 0; i < 23; i++) {
    const yaw = i * 2.4
    const h = i < 9 ? 1.31 : .56
    const p = polar(yaw, rand() * .65, -.09)
    blade(s, tiles[i < 9 ? i % 4 : 4 + i % 3], p, yaw, .55 + .72 * rand(),
      h * (.44 + .73 * rand()), i < 9 ? .94 : .47, i < 9 ? 0 : .87,
      i < 9 ? 0xb9ce97 : 0xc7cf8e, i < 9 ? 1 : 2)
  }
  return s.geometry()
}

// Compact crowns accumulate into a continuous distant forest canopy. The
// lower lobes are embedded in the hill to avoid exposing individual stems.
function hillside() {
  const s = new Surface(), r = rng(11584)
  for (let j = 0; j < 13; j++) {
    const a = 2.4 * j
    const i = Math.floor(r() * 4)
    const type = [4 + (i % 2) * 1024, 4 + (i >> 1) * 1024, 1016, 1016]
    const base = polar(a, 1.36 * r(), -2.9)
    blade(s, type, base, a, 5.15 * (1 - j / 13), 6.2 + j * .45 + r() * 1.8,
      8.4, 0, j % 2 ? 0xbacfba : 0xcdcf99)
  }
  return s.geometry()
}
