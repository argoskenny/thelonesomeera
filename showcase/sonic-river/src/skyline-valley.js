import * as T from 'three'
import { rng, vec, paint, Surface } from './bank-geometry.js'

const { sin, abs, max, min, floor } = Math
const smooth = (a, b, d) => T.MathUtils.smoothstep(d, a, b)
const lobe = (d, center, width) => Math.exp(-(((d - center) / width) ** 2))
const axis = vec(0, 1, 0)
const colors = [0xf3e8d9, 0xb4c7c9, 0xf7ede0, 0xe7bc95, 0xb2b6ba, 0xccd5df, 0xffefcd]

// Fixed survey coordinates along the valley. d increases downstream and
// always equals minus world Z, independent of any added loop / jump length.
export const length = 18432, start = -3072
function noise(x, z) {
  const sample = (i, j) => {
    let key = Math.imul(i, 374761393) + Math.imul(j, 668265263)
    key = Math.imul(key ^ key >>> 13, 1274126177)
    return ((key ^ key >>> 16) >>> 0) / 4294967296
  }
  const i = floor(x), j = floor(z), a = smooth(0, 1, x - i), b = smooth(0, 1, z - j)
  return (sample(i, j) * (1 - a) + sample(i + 1, j) * a) * (1 - b) +
    (sample(i, j + 1) * (1 - a) + sample(i + 1, j + 1) * a) * b
}

function shore(d) {
  const natural = smooth(2600, 4700, d)
  return 348 + natural * (5 + 22 * noise(1.2, d * .012) + 8 * noise(.62, d * .04)) +
    80 * lobe(d, 5070, 298) + 116 * lobe(d, 7070, 265) + 112 * lobe(d, 10620, 250) +
    54 * lobe(d, 11480, 219) + 210 * smooth(12100, 13360, d)
}

function elevation(side, inland, d) {
  if (inland < 15) return side > 0 ? -2.64 : -1.9 + 3.8 * smooth(0, 12, inland)
  const forest = smooth(7150, 7970, d) * (1 - smooth(9710, 10440, d))
  const marsh = smooth(4200, 5200, d) * (1 - smooth(7100, 7900, d))
  const foothill = side < 0 ? 224 + 83 * marsh - 128 * forest : 502
  const base = side < 0 ? 1.9 : -2.64
  if (inland <= foothill) return base
  const x = side * (inland - foothill)
  const fold = noise(x / 328, d / 367) - .5
  const u = x + fold * 184, v = d + 89 * (noise(x / 421, d / 212) - .5)
  const ridge = (scale, phase) => 1 - abs(2 * noise(u / scale + phase, v / scale) - 1)
  const rough = 1 + .38 * fold + .24 * (ridge(264, .8) - .5) +
    .115 * (ridge(121, 4) - .5) + .066 * (ridge(67, .46) - .5)
  // Low plain, volcanic foothills, then an open estuary. Back ridges are
  // taller but kept far enough apart that several valleys remain visible.
  const peak = side < 0 ? 273 * lobe(d, 8750, 660) + 182 * lobe(d, 9870, 500)
    : 125 * lobe(d, 2520, 747) + 256 * lobe(d, 7490, 800)
  const region = (1 - .52 * marsh) * (1 - .76 * smooth(10200, 12500, d))
  const height = (161 * lobe(abs(x), 357, 290) + 382 * lobe(abs(x), 1130, 544) +
    614 * lobe(abs(x), 2238, 917)) * region * (.48 + .78 * noise(x / 438, d / 382)) +
    peak * lobe(abs(x), 480, 526)
  const run = smooth(0, 456 + 67 * forest + 53 * fold, abs(x))
  return base + run * max(0, height * rough + 9 * (noise(x / 26, d / 27) - .5))
}

// A true cross-valley height field. Tessellation is concentrated toward the
// banks. Adjacent sectors share edge coordinates, even on the wash islands.
const contour = [0, 6, 14, 28, 47, 72, 101, 133, 168, 204, 226, 247, 270, 304, 339, 375, 416, 461,
  508, 540, 580, 623, 673, 731, 796, 860, 948, 1033, 1141, 1263, 1390, 1534, 1666, 1828, 2004, 2189,
  2412, 2666, 2980, 3330, 3860, 4470, 5380]

function terrain(from, to, finish) {
  const positions = [], faces = []
  for (const side of [-1, 1]) {
    const width = contour.length
    for (let d = from; d <= to; d += 24) {
      const edge = side < 0 ? -shore(d) : -34
      for (let i = 0; i < width; i++) {
        const u = contour[i], index = positions.length / 3
        positions.push(edge + side * u, elevation(side, u, d), -d)
        if (!i || d === from) continue
        const a = index - width - 1, b = index - width, c = index - 1
        if (side > 0) faces.push(a, b, index, a, index, c)
        else faces.push(a, index, b, a, c, index)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, finish)
}

function terrainFinish(texture, sky, settlement) {
  // The CC0 Brown Mud Leaves 01 scan by Rob Tuytel is used for its
  // microcontrast. Modulate two independently projected scales of foliage.
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.anisotropy = 4
  // World-anchored occlusion at the feet of buildings and their service roads.
  const shadow = paint(512, 4096, (g, w, h) => {
    g.fillStyle = '#fff'
    g.fillRect(0, 0, w, h)
    g.scale(w / 384, h / length)
    g.translate(-320, -start)
    for (const home of settlement) {
      g.fillStyle = '#c7c7c7'
      g.fillRect(-home.x - home.w * .68, -home.z - home.d * .74, home.w * 1.36, home.d * 1.48)
    }
    for (const home of settlement) {
      g.fillStyle = '#30353865'
      for (let k = 0; k < 4; k++) {
        const offset = k * home.h * .241
        g.fillRect(-home.x - .58 * home.w + offset, -home.z - .61 * home.d - offset * .72,
          home.w * 1.15, home.d * 1.22)
      }
    }
  })
  return new T.ShaderMaterial({
    uniforms: { canopy: { value: texture }, sky: { value: sky }, shadowField: { value: shadow } },
    vertexShader: `
      varying vec3 point, slope;
      void main() {
        point = position;
        slope = normal;
        gl_Position = projectionMatrix * viewMatrix * vec4(point,1.);
      }
    `,
    fragmentShader: `
      varying vec3 point, slope;
      uniform sampler2D canopy, sky, shadowField;
      void main() {
        vec3 n = normalize(slope);
        vec3 dir = point - cameraPosition;
        float dist = length(dir);
        vec3 blend = n*n;
        vec3 tree = texture2D(canopy, point.xz * .0073).rgb * blend.y
          + texture2D(canopy, point.yz * .0073).rgb * blend.x
          + texture2D(canopy, point.xy * .0073).rgb * blend.z;
        vec3 detail = texture2D(canopy, mat2(.83,.56,-.56,.83) * (point.xz + point.y * vec2(.27,.16)) * .00264).rgb;
        float shade = .52 + (tree.g - .27) * 1.68 + (detail.g - .28) * 1.19;
        float sun = max(dot(n,normalize(vec3(55.,62.,-38.))),0.);
        vec3 grove = mix(vec3(.019,.068,.067), vec3(.193,.303,.093), pow(sun,1.52));
        vec3 rock = vec3(.196,.182,.151) * (.39 + sun);
        vec3 terrain = mix(rock,grove,smoothstep(.36,.69,n.y)) * clamp(shade * 1.7,.32,2.);
        if (point.x < -340.) terrain = mix(terrain,vec3(.204,.153,.088) * (.58 + shade),1.-smoothstep(.22,1.57,point.y));
        if (point.x < -320. && point.x > -704.) {
          vec2 uv = vec2((-point.x-320.)/384.,1.-(3072.-point.z)/18432.);
          terrain *= .28 + .72 * texture2D(shadowField,uv).r;
        }
        vec3 haze = mix(vec3(.26,.4,.496),vec3(.46,.58,.728),smoothstep(420.,2650.,dist));
        float fog = 1.-exp(-dist*.000687);
        vec3 col = mix(terrain,haze,fog);
        if (point.x >= -34.01) {
          // Match the park's exponential aerial perspective at the boundary
          // where its finer mesh joins this lower, continuous floodplain.
          float plain = 1.-smoothstep(288.,825.,point.x);
          float gap = 1.-smoothstep(1070.,2080.,dist);
          vec3 air = vec3(.515,.716,.839);
          col = mix(col,air,plain * smoothstep(360.,775.,dist) * (.5+.5*gap));
        }
        if (dist>2700.) {
          vec2 uv = vec2(fract(.722817+atan(dir.z,dir.x)*.159155),.5+asin(dir.y/dist)*.31831);
          vec3 backdrop = texture2D(sky,uv).rgb * .88;
          col = mix(col,backdrop,smoothstep(2700.,4750.,dist));
        }
        gl_FragColor = vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
}

export function dwellings(crossings) {
  const r = rng(672), town = []
  for (let row = 3; row >= 0; row--) {
    for (let d = start; d < 12760; d += 24 + 18 * r()) {
      const density = noise(19 + row * .36, d / 144)
      const village = d > 10100
      const downtown = d < 2310
      if (village) {
        if (row > 2 || density < .415 || r() < .32 || d > 12370) continue
      } else if (d > 4780 || density < (downtown ? .17 : .38) || !downtown && row === 0) continue
      if (r() < (downtown ? .08 : .29) || crossings.some(c => abs(c.z + d) < c.edge + 15)) continue
      const h = village ? 7 + r() * (row === 2 ? 23 : 10) : downtown ?
        11 + row * 4 + (row + 1) * 27 * r() ** 1.8 : 8 + r() * 25
      town.push({
        x: -shore(d) - 48 - 43 * row - (village ? 19 : 9) * r(), z: -d, h, w: 12 + r() * 16, d: 12 + r() * 11,
        tint: colors[floor(r() * colors.length)], village, near: row < 2
      })
    }
  }
  return town
}

function gable(mesh, x, z, h, width, depth, tint) {
  const w = .52 * width, d = .54 * depth
  const ridge = h + min(width * .22, 4.3)
  for (const end of [-1, 1]) {
    const a = vec(x - w, h, z + end * d), b = vec(x + w, h, z + end * d)
    const c = vec(x, ridge, z + end * d), e = vec(x, ridge, z - end * d)
    mesh.quad(end > 0 ? a : b, end > 0 ? b : a, c, c, tint)
    const edge = end > 0 ? b : a
    mesh.quad(c, edge, edge.clone().setZ(z - end * d), e, tint)
  }
}

// Layers of branches are fixed in world space, with altered width, yaw,
// radial placement, leaf texture and illumination around every crown.
function tree(mesh, rand, x, z, h, y = 1.87) {
  const base = y - h * .13, radius = h * (.29 + .18 * rand())
  const hue = new T.Color([0xabb685, 0xbdc89a, 0xd5d6ad, 0xcbce91, 0xc3cdc0][floor(rand() * 5)])
  for (let j = 0; j < 6; j++) {
    const a = j * 2.4 + x
    const i = mesh.positions.length / 3
    const u = -4.99 + .5 * floor(rand() * 2), v = .01 + .5 * floor(rand() * 2)
    const w = radius * (.75 + rand() * .46)
    const height = h * (.83 + .34 * rand())
    for (let k = 0; k < 2; k++) for (const s of [-1, 1]) {
      const q = radius * (k ? .69 * sin(j) : .05)
      const p = vec(x + Math.cos(a) * q + sin(a) * w * s, base + height * k,
        z + sin(a) * q - Math.cos(a) * w * s)
      mesh.vertex(p, axis, hue.clone().multiplyScalar(k ? 1.73 : .21), u + (s + 1) * .24, v + k * .48)
    }
    mesh.faces.push(i,i + 1,i + 2,i + 2,i + 1,i + 3)
  }
}

function groves(mesh, d, rand, bank, radius, amplitude, islet = false) {
  const count = Math.ceil(radius / 2.1)
  for (let i = 0; i <= count; i++) {
    const t = -1 + 2 * i / count
    const z = -(d + t * radius)
    const h = 2.9 + amplitude * Math.sqrt(max(0,1 - t * t)) * (.48 + .72 * rand())
    const center = bank + (rand() - .5) * 10 + (islet ? 0 : shore(d) - shore(-z))
    tree(mesh, rand, center, z, h, islet ? .32 : 1.87)
  }
}

// Deposit low, irregular tongues of gravel and planted floodplain on the
// riding bank, leaving the boat lanes and bridge abutments clear.
function floodplain(mesh, d, radius, width, rand) {
  const shrubs = []
  for (let i = 0; i <= 52; i++) {
    const s = i / 26 - 1, z = -d - s * radius
    const size = (1 - s * s) * width * (.79 + .16 * sin(s * 5) + .17 * noise(d, s * 5))
    for (let j = 0; j <= 8; j++) {
      const u = j / 8, k = mesh.positions.length / 3
      const y = -.19 + (1 - s * s) * sin(u * 3.35) * (1.7 + .85 * rand()) - 1.6 * u ** 6
      const tint = new T.Color(y < -.16 ? 0xa78c62 : y < .24 ? 0xa2a151 : 0x67793c)
      mesh.vertex(vec(-33.5 - size * u, y, z), axis, tint, -2, 0)
      if (i && j) mesh.faces.push(k - 10,k,k - 9,k - 10,k - 1,k)
    }
    if (size > 4) shrubs.push({ size, z })
  }
  // Preserve the nine-vertex stride of the river bank until every row
  // has been indexed. The crowns are batched after the terrain strip.
  for (const { size, z } of shrubs) {
    for (let j = 0; j < 3; j++) {
      tree(mesh, rand, -34 - size * (.14 + .6 * rand()), z + rand() * 4, 1.7 + rand() * 3.3, .24)
    }
  }
}

function field(mesh, x, z, width, depth, rand) {
  const tint = new T.Color([0x808640,0x546634,0xa29b52,0x688644][floor(rand() * 4)])
  const dx = rand() * 9 - 4
  const i = mesh.positions.length / 3
  for (const j of [-.5,.5]) for (const k of [-.5,.5]) {
    const p = vec(x + width * k + dx * j, 2.03, z - depth * j)
    mesh.vertex(p, axis, tint, -6.5 + k, j + .5)
  }
  mesh.faces.push(i,i + 1,i + 2,i + 2,i + 1,i + 3)
  for (let j = 0; j < 6; j++) {
    tree(mesh,rand,x - width * .5 + (rand() - .5) * 4, z + depth * (.45 - j * .17), 2.4 + 3.3 * rand())
  }
}

function islet(mesh, d, x, radius, width, rand) {
  for (let i = 0; i <= 32; i++) {
    const t = i / 16 - 1, z = -d - radius * t, k = max(0, 1 - t * t) ** .71
    const u = x + width * .23 * sin(5 * t)
    for (let j = 0; j <= 8; j++) {
      const v = (j - 4) * .25
      const index = mesh.positions.length / 3
      const extent = k * (1 - v * v)
      const y = extent * (3.2 + 2.4 * rand()) - 1.46
      const tint = new T.Color(y < -.44 ? 0xb0a57b : y < .47 ? 0xa59855 : 0x617134)
      mesh.vertex(vec(u + width * v * k, y, z), axis, tint.multiplyScalar(.78 + .4 * rand()), -2, 0)
      if (i && j) mesh.faces.push(index - 10,index - 9,index,index - 10,index,index - 1)
    }
  }
  groves(mesh, d, rand, x, radius * .45, 5 + rand() * 7, true)
}

function sheds(mesh, d, x) {
  for (const i of [-1,0,1]) {
    const z = -d + 31 * i
    mesh.block(x, 4.8, z, 36, 9.8, 29, 0xc3b9a6, true)
    gable(mesh, x, z, 9.68, 36, 29, 0x526c76)
    for (const k of [-1, 0, 1]) mesh.block(x + 18.1, 4.7, z + 7.5 * k, .24, 6.7, 6.4, 0x455764, true)
  }
}

function sector(from, mat, building, settlement, crossings) {
  const rand = rng(from + 7680), mesh = new Surface(), end = from + 768
  const inside = d => d >= from && d < end
  for (const home of settlement) {
    if (!inside(-home.z)) continue
    building(mesh, home, home.near)
    if (home.village) {
      const { x, z, h, w, d } = home
      const roof = [0x97604c,0x625c58,0x864c33,0x606c6f,0xb97450][floor(rand() * 5)]
      if (rand() < .63) gable(mesh, x, z, h, w, d, roof)
      else {
        mesh.block(x, h + 1.38, z, w * .63, 2.75, d * .58, 0xaa9a86, true)
        mesh.tube([vec(x, h + 2.7, z), vec(x, h + 5, z), vec(x, h + 5.47, z)], [1.68,1.68,.03], 0xa0a8a5, 8)
      }
      for (let j = 0; j < 7; j++) {
        tree(mesh, rand, x + .53 * w + 2 + rand() * 7, z + (rand() - .5) * 1.75 * d, 4 + 10 * rand())
      }
    }
  }
  for (let i = 0; i < 12; i++) {
    const d = from + i * 64 + 24 * rand()
    if (d >= 12900 || crossings.some(c => abs(c.z + d) < c.edge + 57)) continue
    const hill = d > 7620 && d < 10040
    const deep = d < 2200 || hill || d > 12140
    if (rand() > .32 || hill) {
      groves(mesh, d, rand, -shore(d) - 21 - 5 * rand(), 24 + 39 * rand(), deep ? 10 + rand() * 13 : 5 + rand() * 8)
    }
    if (hill) groves(mesh, d, rand, -shore(d) - 53, 48, 17 + rand() * 12)
    if (d > 4870 && d < 7590) {
      for (let j = 0; j < 3; j++) {
        const x = -shore(d) - 73 - 68 * j
        field(mesh, x, -d, 47 + 16 * rand(), 39 + rand() * 15, rand)
        if (rand() < .12) {
          building(mesh, { x, z: -d, h: 7.4, w: 12, d: 17, tint: 0xdacab5, village: true }, true)
          gable(mesh, x, -d, 7.4, 12, 17, 0x975340)
          groves(mesh, d + 12, rand, x + 8, 15, 6)
        }
      }
    }
  }
  for (const d of [2630, 3175, 3520, 3900, 4440, 4610]) {
    if (!inside(d)) continue
    const x = -shore(d) - 41
    sheds(mesh, d, x)
    if (d === 3175 || d === 3900) {
      for (let j = 0; j < 2; j++) {
        const z = -d - 62 - j * 14
        for (let n = 0; n < 8; n++) {
          mesh.tube([vec(x, n * 7, z), vec(x, (n + 1) * 7, z)], [3.9 - n * .24, 3.66 - n * .24],
            n % 2 ? 0xc86343 : 0xd1d1c8, 9)
        }
      }
    }
  }
  for (const [d, x, radius, width] of [
    [5150,-285,128,26], [5380,-300,76,38], [5780,-262,145,31],
    [6010,-299,96,21], [6690,-308,109,32], [7070,-276,162,39], [7410,-296,106,27]
  ]) if (inside(d)) islet(mesh, d, x, radius, width, rand)
  for (const [d,radius,width] of [
    [4710,307,49], [5380,268,38], [5980,194,35], [6340,178,36],
    [9550,215,18], [10750,288,76], [11460,266,54], [11830,115,18], [12820,520,54]
  ]) if (inside(d)) floodplain(mesh, d, radius, width, rand)
  return mesh.positions.length ? new T.Mesh(mesh.geometry(), mat) : null
}

export function createValley(scene, mat, building, canopy, settlement, crossings) {
  const finish = terrainFinish(canopy, scene.background, settlement), sectors = []
  for (let d = -5376; d < 18432; d += 768) {
    const land = terrain(d, d + 768, finish)
    const town = d >= start && d < 13056 ? sector(d, mat, building, settlement, crossings) : null
    scene.add(land)
    if (town) scene.add(town)
    sectors.push({ center: d + 384, land, town })
  }
  return (z, direction) => {
    for (const { center, land, town } of sectors) {
      const distance = abs(center + z)
      // Keep the start sweep and turns open in both directions. On straight
      // runs the large terrain bounds otherwise defeat frustum culling.
      const behind = z < -8 && abs(direction) > .98 && (center + z) * direction > 670
      land.visible = distance < 5232 && !behind
      if (town) town.visible = distance < 1900
    }
  }
}
