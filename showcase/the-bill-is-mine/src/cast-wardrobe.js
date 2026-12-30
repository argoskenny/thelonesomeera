// Adapted from the local Taipei Bus bind-space tailoring tools.
// Bind-space modelling in metres. Subdivide only the near LOD, once per
// source. Preserve UV splits and transfer up to four influences to each new
// vertex. Material details share the skinned draw and its motion vectors.
import * as T from 'three'
import { Vector3, MathUtils } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const vec = (...v) => new T.Vector3(...v)
const { sin, cos, PI } = Math
const sides = [-1, 1]

function refine(g, eyeY) {
  const { position: p, normal: n, uv, skinIndex: joint, skinWeight: w } = g.attributes
  const count = p.count,
    indices = g.index.array
  const pos = Array.from(p.array),
    normals = Array.from(n.array),
    tex = Array.from(uv.array)
  const bones = Array.from(joint.array),
    weights = Array.from(w.array)
  const faces = [],
    edge = new Map()
  const a = vec(),
    b = vec(),
    na = vec(),
    nb = vec(),
    e = vec()
  // Midpoint of the cubic joining the two tangent planes. Clamp at hard
  // folds (collars, fingers, shoes) where a full smooth fit would overshoot.
  function split(i, j) {
    const key = i < j ? i * count + j : j * count + i
    let idx = edge.get(key)
    if (idx != null) return idx
    idx = pos.length / 3
    edge.set(key, idx)
    a.fromBufferAttribute(p, i)
    b.fromBufferAttribute(p, j)
    na.fromBufferAttribute(n, i)
    nb.fromBufferAttribute(n, j)
    e.subVectors(b, a)
    const c = 0.119 * T.MathUtils.smoothstep(na.dot(nb), -0.45, 0.41)
    a.lerp(b, 0.5)
      .addScaledVector(na, -c * e.dot(na))
      .addScaledVector(nb, c * e.dot(nb))
    pos.push(a.x, a.y, a.z)
    na.add(nb).normalize()
    normals.push(na.x, na.y, na.z)
    tex.push((uv.getX(i) + uv.getX(j)) * 0.5, (uv.getY(i) + uv.getY(j)) * 0.5)
    const start = bones.length
    for (let k = 0; k < 4; k++) {
      bones.push(joint.getComponent(i, k))
      weights.push(w.getComponent(i, k))
    }
    for (let k = 0; k < 4; k++) {
      const inc = w.getComponent(j, k)
      if (!inc) continue
      const id = joint.getComponent(j, k)
      let least = start,
        found = false
      for (let l = start; l < start + 4; l++) {
        if (bones[l] === id) {
          weights[l] += inc
          found = true
          break
        }
        if (weights[l] < weights[least]) least = l
      }
      if (!found && weights[least] < inc) {
        bones[least] = id
        weights[least] = inc
      }
    }
    const sum = weights[start] + weights[start + 1] + weights[start + 2] + weights[start + 3]
    for (let k = start; k < start + 4; k++) weights[k] /= sum || 1
    return idx
  }
  // Keep UV boundaries watertight: refine an edge only from its endpoints.
  // Concentrate the extra vertices on eyes, the shoulders and cloth folds.
  function divide(i, j) {
    const x = Math.abs((p.getX(i) + p.getX(j)) / 2)
    const y = (p.getY(i) + p.getY(j)) / 2
    const z = (p.getZ(i) + p.getZ(j)) / 2
    return (
      (y > eyeY - 0.135 && z > 0.04) ||
      (y > 0.79 && y < eyeY - 0.15 && Math.abs(y - 1.18) < 0.24) ||
      (y > 0.365 && y < 0.525)
    )
  }
  for (let k = 0; k < indices.length; k += 3) {
    const i = indices[k],
      j = indices[k + 1],
      l = indices[k + 2]
    const ij = divide(i, j) ? split(i, j) : -1
    const jl = divide(j, l) ? split(j, l) : -1
    const li = divide(l, i) ? split(l, i) : -1
    if (ij >= 0) {
      if (jl >= 0 && li >= 0) faces.push(i, ij, li, ij, j, jl, li, jl, l, li, ij, jl)
      else if (jl >= 0) faces.push(ij, j, jl, i, ij, l, ij, jl, l)
      else if (li >= 0) faces.push(i, ij, li, li, ij, l, ij, j, l)
      else faces.push(i, ij, l, ij, j, l)
    } else if (jl >= 0) {
      if (li >= 0) faces.push(li, jl, l, j, jl, i, i, jl, li)
      else faces.push(i, j, jl, i, jl, l)
    } else if (li >= 0) faces.push(i, j, li, li, j, l)
    else faces.push(i, j, l)
  }
  // Small radial gathers at the elbows and knees. Motion is carried by the
  // same blend of joints as the underlying scan, including the inside bend.
  for (let i = 0; i < pos.length; i += 3) {
    const x = Math.abs(pos[i]),
      y = pos[i + 1],
      z = pos[i + 2]
    const crease = Math.exp(-(((y - (x > 0.185 ? 1.105 : 0.465)) / 0.104) ** 2))
    if (crease < 0.01 || (x < 0.18 && y > 0.8)) continue
    const depth = crease * (0.0038 * sin(109 * y + 28 * x + 19 * z) + 0.0015 * sin(194 * y - 18 * z))
    for (let j = 0; j < 3; j++) pos[i + j] += normals[i + j] * depth
  }
  return { pos, normals, tex, bones, weights, faces }
}

function atelier(mesh, id, hero, role) {
  const { position, normal, uv, skinIndex, skinWeight } = mesh.geometry.attributes
  const data = hero
    ? refine(mesh.geometry, landmarks[id][1] * 0.001)
    : {
        pos: Array.from(position.array),
        normals: Array.from(normal.array),
        tex: Array.from(uv.array),
        bones: Array.from(skinIndex.array),
        weights: Array.from(skinWeight.array),
        faces: Array.from(mesh.geometry.index.array),
      }
  if (hero) {
    sculpt(data, id)
    cuffs(data, mesh)
    if (role === 'uncle') fillOut(data)
  }
  const { pos, normals, tex, bones, weights, faces } = data
  const accent = new Array((pos.length / 3) * 4).fill(0)
  const color = new T.Color()
  let bone = 0
  const bind = (name) => {
    bone = mesh.skeleton.bones.findIndex((b) => b.name === name)
  }
  function add(g, ink, rough = 0.55) {
    const start = pos.length / 3
    color.setHex(ink)
    const { position: p, normal: n } = g.attributes
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i))
      normals.push(n.getX(i), n.getY(i), n.getZ(i))
      tex.push(p.getX(i), p.getY(i))
      accent.push(color.r, color.g, color.b, rough)
      bones.push(bone, 0, 0, 0)
      weights.push(1, 0, 0, 0)
    }
    if (g.index) for (const i of g.index.array) faces.push(start + i)
    else for (let i = 0; i < p.count; i++) faces.push(start + i)
  }
  function pipe(points, r, ink, rough, n = 5, steps = points.length * 2) {
    const path = new T.CatmullRomCurve3(points.map((p) => vec(...p)))
    add(new T.TubeGeometry(path, steps, r, n), ink, rough)
  }
  function box(x, y, z, w, h, d, ink, rough = 0.54, angle = 0, tilt = 0) {
    const r = Math.min(w, h, d) * 0.17
    add(new RoundedBoxGeometry(w, h, d, 1, r).rotateX(tilt).rotateZ(angle).translate(x, y, z), ink, rough)
  }
  function stud(x, y, z, r, d, ink, rough = 0.25) {
    add(new T.CylinderGeometry(r, r, d, 14).rotateX(PI / 2).translate(x, y, z), ink, rough)
  }
  // Double-sided curved strip. Used for turned lapels, leather straps, and
  // tapered locks. Each row describes centre and a half-width vector.
  function sheet(rows, ink, rough = 0.64) {
    const points = [],
      tri = []
    for (const [x, y, z, w, h = 0, d = 0] of rows) {
      const a = points.length / 3
      points.push(x - w, y - h, z - d, x + w, y + h, z + d)
      if (a) tri.push(a - 2, a, a + 1, a - 2, a + 1, a - 1)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setIndex(tri)
    g.computeVertexNormals()
    add(g, ink, rough)
    tri.reverse()
    g.setIndex(tri)
    g.computeVertexNormals()
    add(g, ink, rough)
  }
  function finish() {
    const g = new T.BufferGeometry()
    const attr = (name, values, size) => g.setAttribute(name, new T.Float32BufferAttribute(values, size))
    attr('position', pos, 3)
    attr('normal', normals, 3)
    attr('uv', tex, 2)
    attr('skinWeight', weights, 4)
    attr('tailoring', accent, 4)
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(bones, 4))
    g.setIndex(faces)
    g.computeBoundingBox()
    return g
  }
  return { bind, add, sheet, pipe, box, stud, finish }
}

function spectacles(t, x, y, z, ink) {
  t.bind('Head')
  for (const side of sides) {
    const frame = []
    for (let i = 0; i <= 32; i++) {
      const a = (i * PI) / 16
      frame.push([x + side * (0.035 + 0.026 * cos(a)), y + 0.019 * sin(a) + 0.0023 * cos(a), z - 0.009 * cos(a)])
    }
    t.pipe(frame, 0.00122, ink, 0.24, 7, 36)
    t.pipe(frame.slice(1, 15), 0.00156, 0x382720, 0.38, 6, 19)
    t.pipe(
      [
        [x + side * 0.062, y + 0.006, z - 0.008],
        [x + side * 0.071, y + 0.006, z - 0.016],
        [x + side * 0.079, y + 0.004, z - 0.06],
        [x + side * 0.08, y - 0.012, z - 0.11],
      ],
      0.0022,
      ink,
      0.25,
    )
    t.stud(x + side * 0.063, y + 0.006, z - 0.006, 0.0019, 0.002, 0xd9bc87)
  }
  t.pipe(
    [
      [x - 0.009, y + 0.005, z + 0.008],
      [x, y + 0.008, z + 0.012],
      [x + 0.009, y + 0.005, z + 0.008],
    ],
    0.0015,
    0xb49569,
    0.21,
  )
}

function groom(t, mesh, id, role) {
  const [cx, cy, , , , z] = landmarks[id]
  const grey = id === 2 || id === 5,
    bob = id === 0 || id === 4
  const x = cx * 0.001,
    y = cy * 0.001 + 0.019,
    depth = z * 0.001 - 0.112
  const points = mesh.geometry.getAttribute('position')
  const head = []
  for (let i = 0; i < points.count; i++) {
    const p = new Vector3().fromBufferAttribute(points, i)
    if (p.y > y - 0.1 && Math.abs(p.x - x) < 0.154) head.push(p.sub(new Vector3(x, y, depth)))
  }
  const { sin, cos, PI } = Math,
    lookup = new Map()
  const dir = (a, h) => new Vector3(sin(h) * sin(a), cos(h), sin(h) * cos(a))
  function distance(i, j) {
    const key = 10000 * (i + 100) + j
    if (lookup.has(key)) return lookup.get(key)
    const d = dir(i * 0.085, j * 0.085)
    let height = 0
    for (const p of head) {
      const k = p.dot(d)
      if (k > height) height = Math.max(height, k - 30 * Math.max(0, p.lengthSq() - k * k))
    }
    lookup.set(key, height)
    return height
  }
  function skin(a, h) {
    const u = a / 0.085,
      v = h / 0.085,
      i = Math.floor(u),
      j = Math.floor(v)
    const lerp = MathUtils.lerp
    return lerp(
      lerp(distance(i, j), distance(i + 1, j), u - i),
      lerp(distance(i, j + 1), distance(i + 1, j + 1), u - i),
      v - j,
    )
  }
  const shades = grey
    ? [0x84807b, 0xbcb4ab, 0x5b5654, 0xcdc5bf, 0x736f70]
    : [0x120f10, 0x2d2422, 0x19171a, 0x403031, 0x211919, 0x161418]
  let state = id * 311 + 987
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647
  t.bind('Head')
  for (const side of [-1, 1]) {
    for (let i = 0; i < 75; i++) {
      const rows = []
      const start = i * 0.036 + random() * 0.027
      const part = id === 1 ? -0.39 : id === 4 ? 0.38 : -0.11
      const fly = i % 8 === 0,
        size = (fly ? 0.00022 : 0.00052) + random() ** 3 * 0.00139
      const fringe = 1 - MathUtils.smoothstep(start, 0, 0.85)
      const length = (bob ? 1.82 : 1.59) - 0.63 * fringe + 0.22 * random()
      const crown = 0.11 + 0.33 * random()
      for (let j = 0; j <= 8; j++) {
        const u = j / 8
        const h = crown + u * (length - crown)
        const a =
          part * (1 - u) +
          side * (start * (0.44 + 0.61 * u) + 0.36 * sin(PI * u) + 0.15 * u + 0.045 * sin(5 * u + i)) +
          0.06 * sin(2 * u)
        const arc = sin(PI * u)
        // Let the fine ends turn back into the hairline. Floating
        // subpixel tips against bright skin sparkle when the head moves.
        const inward = fringe * MathUtils.smoothstep(u, 0.66, 0.94)
        const perm = role === 'aunt' ? 0.003 * (1 + sin(10 * a + 7 * h)) * arc : 0
        const p = dir(a, h).multiplyScalar(
          perm + skin(a, h) - 0.003 + arc * ((fly ? 0.007 : 0.004) + 0.0017 * sin(i * 0.69 + u * 6)) - 0.013 * inward,
        )
        const r = size * (0.11 + arc * 0.97)
        rows.push([x + p.x, y + p.y, depth + p.z, r * cos(a), 0.18 * r, -r * sin(a)])
      }
      const silver = role === 'uncle' && start > 1.17 && i % 4 === 0
      t.sheet(rows, silver ? 0x76706b : shades[i % shades.length], 0.424)
    }
  }
}

// Refine the volume around the eyelids, nose wings, philtrum and lower lip.
// Use bind coordinates on both sides of every UV seam.
function sculpt(data, id) {
  const [x, y, spacing, nose, mouth, z] = landmarks[id]
  const { pos, normals } = data
  const gauss = (k) => Math.exp(-k * k)
  function profile(a, b) {
    const eye = (a - spacing) / 16,
      u = b - 0.12 * (a - spacing)
    return (
      gauss(eye) * (2.65 * gauss(u / 6) - 1.22 * gauss((u - 8) / 4) + 1.12 * gauss((u - 15) / 7)) +
      gauss((a - 11) / 5) * gauss((b + nose + 1) / 5) * 1.8 +
      gauss(a / 8) * gauss((b + nose - 9) / 9) * 1.85 +
      gauss(a / 18) *
        (1.29 * gauss((b + mouth - 4) / 4) + 1.84 * gauss((b + mouth + 5) / 5) - 0.9 * gauss((b + mouth) / 2))
    )
  }
  const normal = new Vector3()
  for (let i = 0; i < pos.length; i += 3) {
    const a = pos[i] * 1000 - x,
      b = pos[i + 1] * 1000 - y
    if (Math.abs(a) > 61 || b > 38 || b < -mouth - 24 || pos[i + 2] * 1000 < z - 34) continue
    const d = profile(Math.abs(a), b)
    pos[i + 2] += 0.001 * d
    normal.fromArray(normals, i)
    normal.x -= (profile(Math.abs(a + 1), b) - d) * 0.63
    normal.y -= (profile(Math.abs(a), b + 1) - d) * 0.63
    normal.normalize().toArray(normals, i)
  }
}

// Measurements of the seven bind-pose heads. Eye centre, half interocular
// distance, nose and mouth heights, and depth of the corneas, in millimetres.
export const landmarks = [
  [10, 1545, 31, 40, 65, 114],
  [-6, 1634, 33, 44, 74, 116],
  [-2, 1440, 33, 42, 67, 99],
  [7, 1628, 33, 46, 75, 117],
  [5, 1436, 34, 44, 73, 94],
  [0, 1593, 35, 42, 70, 160],
  [-9, 1614, 31, 41, 69, 159],
]
const portraits = [
  [184, 136, 68, 240, 287],
  [546, 116, 70, 218, 271],
  [906, 127, 68, 231, 285],
  [183, 472, 72, 582, 637],
  [545, 478, 67, 583, 634],
  [911, 467, 76, 578, 636],
  [184, 851, 72, 962, 1010],
  [543, 835, 74, 949, 1003],
  [908, 853, 66, 960, 1015],
  [184, 1204, 73, 1314, 1365],
  [545, 1214, 71, 1326, 1381],
  [909, 1205, 73, 1314, 1377],
]

// Surface detail is evaluated before skinning, so the face, trim and
// woven patterns stay registered through a full turn or a fall.
export function costume(mesh, id, atlas, face, dye, role) {
  const mat = mesh.material.clone()
  mat.side = T.FrontSide
  mat.map.anisotropy = 4
  const [x, y, eye, nose, mouth, z] = landmarks[id],
    [u, v, width, base, lip] = portraits[face]
  const expression = new T.Vector4(),
    reaction = new T.Vector4(0, 0, 0, 0),
    coat = new T.Color(dye)
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      expression: { value: expression },
      reaction: { value: reaction },
      coat: { value: coat },
      faces: { value: atlas },
      modelID: { value: id },
      style: {
        value: new T.Vector4(
          [0.92, 0.926, 0.89, 0.92, 0.84, 0.98, 0.96][id],
          styles.indexOf(role) + 1,
          face % 3,
          Math.floor(face / 3),
        ),
      },
      origin: { value: new T.Vector4(x, y, z, eye) },
      features: { value: new T.Vector4(nose, mouth, (base - v) / nose, (lip - base) / (mouth - nose)) },
      portrait: { value: new T.Vector3(u, v, width / eye) },
    })
    const common = `
      uniform vec4 origin, features, expression, reaction, style;
      uniform float modelID;
      varying vec3 p0;
      varying vec4 trim;
    `
    shader.vertexShader =
      common +
      'attribute vec4 tailoring;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        p0=position*1000.;
        trim=tailoring;
        vec3 a=p0-origin.xyz;
        if(trim.w==0. && a.y > -126. && a.z > -42.) {
          float jaw=(1.-smoothstep(0.,40.,abs(a.x)))*(1.-smoothstep(-16.,0.,a.y+features.y));
          transformed.y-=jaw*expression.w*(.011+.006*reaction.x);
          transformed.z-=jaw*expression.w*.004;
        }
      `,
      )
    shader.fragmentShader =
      common +
      'uniform vec3 coat, portrait; uniform sampler2D faces;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        #include <map_fragment>
        vec3 a=p0-origin.xyz;
        vec3 c=diffuseColor.rgb;
        float value=dot(c,vec3(.25,.64,.11));
        float portraitMix=0., iris=0.;
        // The seven UV layouts have different jacket hems and shirt fronts.
        // Keep the source neck and trousers, dye only the woven material.
        vec2 tex=vMapUv;
        float sleeve=step(223.,abs(p0.x));
        float skin=smoothstep(-178.,-128.,a.y)*smoothstep(.035,.18,value);
        float cloth=(1.-smoothstep(-175.,-145.,a.y))*smoothstep(style.x*1000.-23.,style.x*1000.,p0.y+52.*sleeve);
        vec3 thread=coat*(value+.43*sqrt(value));
        float bib=(1.-smoothstep(48.,93.,abs(p0.x)))*smoothstep(-241.,-155.,a.y);
        cloth*=(1.-smoothstep(.025,.075,c.r-c.g)*bib);
        thread=mix(thread,c,bib*.94);
        if(p0.y<853. && abs(p0.x)>260.) cloth=0.;
        if(modelID == 2.) {
          // The pink cardigan is separated from Grandma's white blouse
          // by a UV seam at the placket and from her palms at the cuff.
          float sleeves = step(tex.x,.372)*step(tex.y,.275);
          float jacket = step(.46,tex.x)*step(.485,tex.y)*step(tex.y,.806)*smoothstep(.045,.225,c.r-c.g);
          cloth = max(sleeves,jacket);
        }
        if(modelID == 5.) {
          float sleeves = step(tex.x,.372)*step(tex.y,.275);
          cloth = max(sleeves,step(.523,tex.x)*step(.364,tex.y)*step(tex.y,.69));
        }
        if(modelID == 4.) {
          float neckline=smoothstep(1166.,1200.,p0.y)*(1.-smoothstep(45.,69.,abs(p0.x)))*smoothstep(-87.,31.,p0.z);
          float bareArm=step(221.,abs(p0.x))*(1.-smoothstep(956.,984.,p0.y));
          float blouseTop=1265.+35.*(1.-smoothstep(-96.,-36.,p0.z));
          cloth=smoothstep(930.,954.,p0.y+58.*sleeve)*(1.-smoothstep(blouseTop-8.,blouseTop,p0.y))*(1.-max(neckline,bareArm));
        }
        float fiber = .969+.026*cos(p0.x*2.6+p0.z)+.024*sin(p0.y*2.9);
        if (style.y == 1. || style.y == 2.) {
          float blue = smoothstep(.001,.023,c.b-c.r);
          float shirt = step(985.,p0.y)*step(p0.y,1530.);
          float sleeves = step(tex.x,.438)*step(tex.y,.497)*step(831.,p0.y);
          cloth=max(sleeves,shirt*blue);
          if(p0.y < 1058. && abs(p0.x)<236. && p0.y>132.) {
            // Leather belt and dark slacks. Darken highlights proportionally
            // to retain original pleats, pockets and belt loops.
            float leather=smoothstep(.029,.082,c.r-c.b)*step(966.,p0.y)*(1.-smoothstep(.21,.40,value));
            c = mix(vec3(.056,.069,.102)*(.22+value),c,max(cloth,leather));
          }
          thread=coat*(.17+value*1.32)*fiber;
          if(style.y==2.) {
            float stripe=1.-smoothstep(.77,.96,abs(sin(p0.y*.044)));
            thread*=.92+.085*stripe;
            thread=mix(thread,vec3(.91,.63,.37)*value,.72*step(.993,cos(p0.y*.059)));
          } else {
            float crossThread=smoothstep(.65,.98,sin(p0.x*.846+p0.z*.29));
            thread *= .92+.098*crossThread;
          }
        } else if (style.y == 3.) {
          vec2 motif = vec2(p0.x+p0.z*.78,p0.y);
          motif.x += 36.*floor(motif.y/76.);
          vec2 delta = mod(motif,76.)-38.;
          float petals = 10.5+4.8*cos(5.*atan(delta.y,delta.x)+p0.x*.025);
          float rose = 1.-smoothstep(petals-.48,petals+.48,length(delta));
          thread=mix(thread,vec3(.86,.254,.18)*value,rose);
          thread=mix(thread,vec3(.975,.73,.24)*value,1.-smoothstep(3.,4.,length(delta)));
          thread*=fiber;
        } else if (style.y == 4.) {
          thread=coat*(.53+.97*value)*(.961+.065*sin(p0.x*.29+p0.z*.61))*fiber;
        } else if (style.y == 5.) {
          thread=coat*(.35+2.72*value)*(.925+.083*cos(1.2*p0.x+.65*p0.y));
          if (abs(p0.x)<38. && p0.z>100.) thread=vec3(.62,.51,.41)*(.48+2.*value);
        } else if(style.y == 6. || style.y == 7.) {
          float sash = (1.-step(69.,abs(p0.y-1010.)))*(1.-sleeve);
          thread=mix(coat*(.38+.77*value),vec3(.13,.007,.015),sash);
          thread=mix(thread,vec3(.77,.48,.19),step(.948,cos((p0.y-1010.)*.048))*sash);
        }
        diffuseColor.rgb=mix(c,thread,cloth);
        if(a.y>-134. && a.z>-48. && trim.w==0.) {
          float nearFront=smoothstep(-46.,-24.,a.z);
          float radius=length(a.xy*vec2(.95,.58));
          float cheek=(1.-smoothstep(46.,71.,radius))*nearFront;
          cheek*=(1.-smoothstep(features.y+18.,features.y+38.,-a.y))*(1.-smoothstep(32.,56.,a.y));
          portraitMix=cheek*max(1.-smoothstep(.79,1.,max(abs(a.x)/54.,a.y/37.)),smoothstep(.024,.215,value));
          vec2 q=a.xy;
          float dx=abs(q.x)-origin.w;
          float lid=expression.x*(1.-smoothstep(14.,21.,abs(dx)));
          float h=q.y+.85-.004*dx*dx;
          float eye=(1.-smoothstep(8.,15.,abs(h)))*(1.-smoothstep(13.,19.,abs(dx)));
          // Bind-space offsets in mm. Move the brow independently of the
          // eyelid, so a surprised stare can relax into a one-sided squint.
          float brow=smoothstep(3.,12.,h)*(1.-smoothstep(21.,33.,h))*(1.-smoothstep(12.,25.,abs(dx)));
          q.y-=brow*(6.4*reaction.x+sign(q.x)*reaction.y*4.3-.13*dx*reaction.z);
          float height=(h+2.*lid)/max(.037,(1.-lid*.996)*(1.+.46*reaction.x));
          iris=eye*(1.-smoothstep(5.,12.,abs(dx)))*(1.-smoothstep(2.,6.,abs(height)));
          q.y+=eye*(clamp(height,-10.,10.)-h);
          q.x-=iris*(3.3*expression.y-sign(q.x)*reaction.z*2.55);
          q.y-=iris*reaction.z*1.83;
          float mouth=q.y+features.y;
          float labial=1.-smoothstep(6.,18.,abs(mouth));
          float corner=smoothstep(4.,24.,abs(q.x));
          q.y+=labial*(1.36-6.9*corner)*expression.z;
          q.y+=expression.w*labial*clamp(-mouth*1.6,0.,8.);
          vec2 sampleAt=portrait.xy+vec2(q.x*portrait.z,min(-q.y,features.x)*features.z+max(0.,-q.y-features.x)*features.w);
          vec2 frame=vec2(textureSize(faces,0)), tile=frame/vec2(3.,4.);
          vec2 uvHead=clamp(sampleAt,tile*style.zw+3.,tile*(style.zw+1.)-3.)/frame;
          vec3 look=texture2D(faces,uvHead,-.85).rgb;
          look*=1.-.66*exp(-abs(h+2.)*1.5)*eye*lid;
          float blush=1.-smoothstep(4.,24.,length(vec2(dx+2.,a.y+24.)));
          look*=vec3(1.,1.-.31*reaction.w*blush,1.-.19*reaction.w*blush);
          float lipHeight=mouth+4.*expression.w-5.8*corner*expression.z;
          float lips=length(vec2(q.x/(21.+4.*expression.z-6.*reaction.x),lipHeight/max(.25,8.2*expression.w)));
          float opening=(1.-smoothstep(.74,1.,lips))*smoothstep(.04,.47,expression.w);
          vec3 inner=mix(vec3(.023,.004,.008),vec3(.28,.048,.06),smoothstep(0.,7.,-lipHeight));
          float grin=smoothstep(.25,.68,expression.z)*smoothstep(-1.,1.4,lipHeight+1.);
          look=mix(look,mix(inner,vec3(.75,.69,.59),grin),opening);
          // Keep eyelid, iris and lip detail through the temporal resolve.
          look=max(vec3(0.),(look-.28)*1.12+.28);
          // The two glints share a light direction. Track the displaced iris
          // in millimetres and let the upper eyelid occlude them on a blink.
          vec2 pupil=vec2(q.x-sign(q.x)*origin.w, q.y);
          float glint=1.-smoothstep(.2,1.46,length(pupil-vec2(1.28,1.12)));
          glint+=.37*(1.-smoothstep(.12,.93,length(pupil+vec2(1.72,.68))));
          look+=vec3(.74,.68,.56)*glint*iris*(1.-lid);
          diffuseColor.rgb=mix(diffuseColor.rgb,look*vec3(.93,.905,.90),portraitMix);
        }
        if(style.y==2. && a.y>0.) {
          float temple=smoothstep(54.,83.,abs(a.x))*(1.-smoothstep(53.,99.,a.y));
          float streak=pow(max(0.,sin(a.x*3.2+a.z*.77+a.y*.37)),3.);
          diffuseColor.rgb+=vec3(.21,.192,.171)*temple*streak*(1.-smoothstep(.013,.077,value));
        }
        // Reduce the reflection baked into the back of the bob. Keep
        // individual locks and highlights following the crown to the nape.
        float bob=0.;
        if(modelID==4. && p0.y>1285.) {
          float back=1.-smoothstep(-47.,-10.,p0.z);
          float crown=smoothstep(1490.,1550.,p0.y);
          bob=max(back*smoothstep(1301.,1330.,p0.y),crown);
          float strand=a.x+.095*a.y+.0031*a.y*a.y+1.4*sin(a.y*.058+a.x*.072);
          float hairFiber=.96+.13*sin(strand*.72)+.075*sin(strand*1.57)+.091*cos(strand*.164);
          vec3 darkBrown=vec3(.017,.009,.006)*hairFiber+.085*min(c,vec3(.083));
          diffuseColor.rgb=mix(diffuseColor.rgb,darkBrown,bob);
          skin*=1.-bob;
        }
        if(trim.w>0.) diffuseColor.rgb=trim.rgb;
      `,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `
        #include <metalnessmap_fragment>
        roughnessFactor=trim.w>0.?trim.w:mix(mix(.78,.62,min(1.,style.y)),.52,skin);
        #ifdef USE_ROUGHNESSMAP
          roughnessFactor*=mix(1.,texelRoughness.g*1.16,1.-skin*.78);
        #endif
        roughnessFactor=mix(roughnessFactor,.23,iris*portraitMix);
        roughnessFactor=mix(roughnessFactor,.609,bob);
        metalnessFactor=trim.w>0.&&trim.w<=.32?.67:0.;
      `,
        )
        .replace(
          '#include <lights_fragment_end>',
          `
        #include <lights_fragment_end>
        float rim=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.71,.5)*(.033+.098*skin);
        reflectedLight.indirectSpecular+=rim*(.058*cloth+.054*skin)*vec3(.75,.91,1.);
      `,
        )
  }
  mesh.material = mat
  return { expression, reaction }
}

// Run only once for a given garment. The fine hand rig takes over the
// original wrist. Collapse distal triangles inside the replacement palm,
// leaving the sleeve topology and its UV seams intact at the cuff.
function cuffs(data, mesh) {
  const { pos, bones, weights, faces } = data
  const cut = new Uint8Array(pos.length / 3)
  const p = vec()
  for (const side of ['Left', 'Right']) {
    const forearm = mesh.skeleton.getBoneByName(side + 'ForeArm')
    const hand = mesh.skeleton.getBoneByName(side + 'Hand')
    const a = mesh.skeleton.bones.indexOf(forearm)
    const b = mesh.skeleton.bones.indexOf(hand)
    const start = hand.getWorldPosition(vec())
    const axis = vec().subVectors(start, forearm.getWorldPosition(vec())).normalize()
    for (let i = 0; i < cut.length; i++) {
      const j = i * 4
      if (bones[j] !== a && bones[j] !== b) continue
      p.fromArray(pos, 3 * i).sub(start)
      const h = p.dot(axis)
      if (h < -0.038) continue
      bones[j] = a
      weights[j] = 1
      weights[j + 1] = weights[j + 2] = weights[j + 3] = 0
      if (h < -0.009) continue
      if (h > 0.012) cut[i] = 1
      p.addScaledVector(axis, -h)
      p.multiplyScalar(1 - MathUtils.smoothstep(h, -0.009, 0.012))
      p.addScaledVector(axis, Math.min(0.006, h))
        .add(start)
        .toArray(pos, 3 * i)
    }
  }
  let length = 0
  for (let i = 0; i < faces.length; i += 3) {
    if (cut[faces[i]] && cut[faces[i + 1]] && cut[faces[i + 2]]) continue
    for (let j = 0; j < 3; j++) faces[length++] = faces[i + j]
  }
  faces.length = length
}

function fillOut({ pos, normals }) {
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i],
      y = pos[i + 1],
      z = pos[i + 2]
    const gut = Math.exp(-(((y - 1.075) / 0.254) ** 2)) * (1 - MathUtils.smoothstep(Math.abs(x), 0.185, 0.26))
    const cheeks = Math.exp(-(((y - 1.566) / 0.056) ** 2))
    pos[i] += x * (0.185 * gut + 0.096 * cheeks)
    pos[i + 2] += gut * (z > 0.04 ? 0.057 : -0.017)
    normals[i + 1] += gut * (y - 1.075) * 0.4
  }
}

const styles = ['player', 'uncle', 'aunt', 'glasses', 'dad', 'waiter', 'cashier']
const gold = 0xd5a151
const geometries = new Map()
export function sew(mesh, id, role, background) {
  const key = id + (background ? 'guest' : role)
  if (geometries.has(key)) return geometries.get(key)
  const t = atelier(mesh, id, !background, role)
  if (!background) {
    groom(t, mesh, id, role)
    const [x, y, , , , z] = landmarks[id]
    if (role === 'glasses' || role === 'granny') {
      spectacles(t, x / 1000, y / 1000 + 0.002, z / 1000 + 0.018, role === 'granny' ? 0x99534a : 0x37211d)
    }
    if (role === 'player' || role === 'uncle') {
      const uncle = role === 'uncle'
      t.bind('Spine')
      t.box(0, 1.004, uncle ? 0.234 : 0.18, 0.052, 0.033, 0.009, gold, 0.22)
      t.box(0, 1.004, uncle ? 0.238 : 0.184, 0.037, 0.021, 0.006, 0x372118, 0.48)
      // A stitched placket is already present on the shirt; bind the
      // corresponding buttons to the closest torso bone.
      for (let j = 0; j < (uncle ? 3 : 5); j++) {
        t.bind(j < 2 ? 'Spine2' : 'Spine1')
        t.stud(
          0.002,
          1.334 - 0.067 * j,
          [0.133, 0.148, 0.161, 0.166, 0.186][j] + (uncle ? [0.021, 0.035, 0.046][j] : 0),
          0.0045,
          0.003,
          0xeae4d1,
          0.41,
        )
      }
    }
    if (role === 'aunt' || role === 'mom') {
      t.bind('Head')
      for (const s of sides) {
        t.add(
          new T.TorusGeometry(0.011, 0.0018, 5, 14)
            .rotateY(0.83 * s)
            .translate(x / 1000 + s * 0.078, y / 1000 - 0.051, z / 1000 - 0.084),
          gold,
          0.24,
        )
      }
      t.bind('Spine2')
      const pearls = []
      for (let i = -13; i <= 13; i++) {
        const a = i / 13
        const p = [0.094 * a, 1.154 + 0.135 * a * a, 0.129 - 0.136 * a * a]
        t.add(new T.SphereGeometry(0.0051, 7, 5).translate(...p), 0xf2dfc4, 0.37)
        pearls.push(p)
      }
      t.pipe(pearls, 0.0009, gold, 0.27, 4, 27)
    }
    if (role === 'dad') {
      t.bind('Spine2')
      for (const s of sides) {
        t.sheet(
          [
            [s * 0.069, 1.392, 0.115, 0.034],
            [s * 0.071, 1.328, 0.153, 0.048],
            [s * 0.047, 1.295, 0.177, 0.027],
            [s * 0.025, 1.189, 0.192, 0.018],
            [s * 0.016, 1.124, 0.205, 0.002],
          ],
          0x534f41,
        )
        t.pipe(
          [
            [s * 0.066, 1.365, 0.142],
            [s * 0.03, 1.288, 0.178],
            [s * 0.012, 1.142, 0.208],
          ],
          0.0017,
          0xbea476,
          0.36,
        )
      }
    }
    if (role === 'waiter' || role === 'cashier') {
      t.bind('Spine2')
      const h = role === 'waiter' ? 1.274 : 1.225
      const d = role === 'waiter' ? 0.118 : 0.11
      t.box(0.096, h, d, 0.076, 0.031, 0.005, gold, 0.27)
      t.box(0.096, h, d + 0.002, 0.068, 0.024, 0.004, 0x4d1314)
      for (let j = 0; j < 3; j++) t.box(0.082 + j * 0.014, h, d + 0.005, 0.008, 0.009, 0.001, 0xf5dda1)
    }
  }
  const g = t.finish()
  geometries.set(key, g)
  return g
}
