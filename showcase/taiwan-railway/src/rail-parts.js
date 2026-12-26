import * as T from 'three'
import { surface, ballastMaps, microFinish, metricUV } from './surfaces.js'
import { point, yaw, grade } from './route.js'

const cube = new T.BoxGeometry()
const tube = new T.CylinderGeometry(.5, .5, 1, 10)
const pole = new T.CylinderGeometry(.33, .5, 1, 12)
const up = new T.Vector3(0, 1, 0)
const matrix = new T.Matrix4()
const scale = new T.Vector3()
const quat = new T.Quaternion()
const orient = new T.Euler(0, 0, 0, 'YXZ')
const color = new T.Color()

export function materials() {
  const loader = new T.TextureLoader()
  function texture(name, ready) {
    const image = loader.load('./rail/' + name, ready)
    image.wrapS = image.wrapT = T.RepeatWrapping
    image.colorSpace = T.SRGBColorSpace
    image.anisotropy = 4
    return image
  }
  const pbr = options => new T.MeshStandardMaterial(options)
  const rock = texture('ballast.webp', () => gravel.decode())
  rock.anisotropy = 8
  const gravel = ballastMaps(rock)
  const concrete = texture('concrete-color.jpg')
  const concreteFinish = surface('concrete', .72)
  const asphalt = texture('asphalt-color.jpg')
  const paint = pbr({ roughness: .72, metalness: .17, ...microFinish(.18) })
  const coating = pbr({ roughness: .71, metalness: .34, ...surface('metal', .35), map: texture('gantry.webp') })
  const cast = pbr({ map: concrete, ...concreteFinish, roughness: 1 })
  // Keep mottling at a constant physical scale across girders, pillars and
  // platform panels, including the differently scaled instances of a mesh.
  for (const mat of [cast, coating, paint]) {
    mat.customProgramCacheKey = () => mat === cast ? 'rail-concrete' : mat === paint ? 'rail-paint' : 'rail-oxide'
    mat.onBeforeCompile = shader => {
      metricUV(shader, mat === paint ? 1.9 : .47)
      if (mat === coating) shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
        vec3 oxide = texture2D(map, vMapUv).rgb;
        diffuseColor.rgb *= mix(vec3(.94), min(oxide * 3.3, vec3(1.3)), .48);
      `)
    }
  }
  const bed = pbr({ roughness: .96, map: rock, ...gravel.maps, vertexColors: true })
  const viewport = { value: 1 }
  const size = new T.Vector2()
  const measure = renderer => {
    viewport.value = renderer.getRenderTarget()?.height || renderer.getDrawingBufferSize(size).y
  }
  // Looking down the track, sleeper pitch shrinks with the square of
  // distance. Lower the relief into the bed before the tops and vertical
  // faces alternate within one pixel. The whole instance uses one scale.
  const sleeper = cast.clone()
  const fastening = paint.clone()
  for (const mat of [sleeper, fastening]) {
    mat.onBeforeRender = measure
    mat.customProgramCacheKey = () => mat === sleeper ? 'rail-tie' : 'rail-clip'
    mat.onBeforeCompile = shader => {
      metricUV(shader, mat === sleeper ? .47 : 1.9)
      shader.uniforms.railHeight = viewport
      shader.vertexShader = 'uniform float railHeight;\n' + shader.vertexShader.replace('#include <project_vertex>', `
        vec4 center = modelViewMatrix * instanceMatrix[3];
        vec3 axis = ${mat === sleeper ? 'normalize(mat3(modelViewMatrix) * instanceMatrix[1].xyz)' : 'modelViewMatrix[1].xyz'};
        float clearance = abs(dot(center.xyz, axis));
        float pixels = .30 * projectionMatrix[1][1] * railHeight * clearance / max(.01, center.z * center.z);
        float relief = smoothstep(2.05, 5.7, pixels);
        vec4 mvPosition = modelViewMatrix * (instanceMatrix * vec4(transformed, 1.));
        // Shorter crossover sleepers span the recessed centre ballast.
        float drop = ${mat === sleeper ? 'length(instanceMatrix[0].xyz) < 2. ? .25 : .117' : '.21'};
        mvPosition.xyz -= axis * (1. - relief) * drop;
        gl_Position = relief > 0. ? projectionMatrix * mvPosition : vec4(2., 2., 2., 1.);
      `)
    }
  }
  // Once the geometry flattens, integrate the sleeper pattern over the
  // pixel footprint. At grazing angles retain its mean instead of sampling
  // alternating sunlit concrete and deep shadow on successive frames.
  bed.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      float across = abs(vMapUv.x * 1.94 - 1.47);
      float phase = vMapUv.y * (1.94 / .60);
      float footprint = max(.001, length(vec2(dFdx(phase), dFdy(phase))));
      float reach = 1. - smoothstep(.23, .57, footprint);
      float seat = 1. - smoothstep(.94, 1.10, across);
      float shadowBand = 1. - smoothstep(.19,.41,abs(fract(phase) - .5));
      float oxideBand = 1. - smoothstep(.11,.45,abs(across - .568));
      diffuseColor.rgb *= vec3(1.) - seat * (shadowBand * reach * .45 +
        vec3(.13,.25,.31) * oxideBand);
      float tieMix = seat * (1. - smoothstep(2.05, 5.7, 1. / footprint));
      float wave = .5 - .5 * cos(6.2831853 * phase) * reach;
      vec3 precast = mix(vec3(.005,.005,.005), vec3(.098,.094,.089), wave);
      diffuseColor.rgb = mix(diffuseColor.rgb, precast * (1. - .56 * oxideBand), tieMix);
    `).replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      normal = normalize(mix(normal, nonPerturbedNormal, tieMix * .55));
    `).replace('#include <opaque_fragment>', `
      // The missing vertical faces largely see the underside of the
      // rail, not the sky. Fold that occlusion into the filtered bed.
      outgoingLight *= 1. - tieMix * (.35 + .22 * oxideBand);
      roughnessFactor = mix(roughnessFactor, .75, tieMix);
      #include <opaque_fragment>
    `)
  }
  // The running surface is only 70 mm wide. Rasterize a padded ribbon
  // and integrate the actual steel width across each pixel, including
  // on curves where its projected width can fall below one sample.
  const coldSteel = pbr({ color: 0xe4e4e0, roughness: .27, metalness: .85,
    ...surface('metal', .115) })
  const steelEdge = coldSteel.clone()
  steelEdge.transparent = true
  steelEdge.depthWrite = false
  steelEdge.userData.sharedRailGeometry = true
  coldSteel.onBeforeCompile = steelEdge.onBeforeCompile = function(shader) {
    shader.vertexShader = 'varying float lateral;\n' + shader.vertexShader
      .replace('#include <uv_vertex>', `
        #include <uv_vertex>
        lateral = uv.x;
        vNormalMapUv.x = vRoughnessMapUv.x = lateral / .07 + .5;
      `)
    shader.fragmentShader = 'varying float lateral;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', `
        float width = clamp(fwidth(lateral), .0001, .55);
        float lo = max(lateral - .5 * width, -.035);
        float hi = min(lateral + .5 * width,  .035);
        // Keep fully covered samples in the opaque pass for depth,
        // motion and reflections. Only the fractional rim needs blending.
        bool solid = abs(lateral) + .5 * width <= .035;
        ${this.transparent ? 'if (solid || hi <= lo) discard;' : 'if (!solid) discard;'}
        diffuseColor.a *= clamp((hi - lo) / width, 0., 1.);
      `)
  }
  // A sub-pixel contact wire cannot rely on triangle coverage alone.
  // Widen the projected cross-section, preserving opacity times width.
  const wire = pbr({ color: 0x484844, metalness: .54, ...microFinish(.08),
    roughness: .62, transparent: true, depthWrite: false })
  wire.onBeforeRender = measure
  wire.onBeforeCompile = shader => {
    shader.uniforms.wireHeight = viewport
    shader.vertexShader = 'uniform float wireHeight; varying float coverage;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vec4 p = modelViewMatrix * instanceMatrix * vec4(0., position.y, 0., 1.);
        float metres = length(instanceMatrix[0].xyz);
        float pixels = metres * .5 * wireHeight * projectionMatrix[1][1] / max(.05, -p.z);
        coverage = clamp(pixels / 1.55, .006, 1.);
        transformed.xz /= max(.018, coverage);
      `)
    shader.fragmentShader = 'varying float coverage;\n' + shader.fragmentShader
      .replace('#include <opaque_fragment>', `
        diffuseColor.a *= mix(coverage, sqrt(coverage), .59);
        #include <opaque_fragment>
      `)
  }
  const web = pbr({ roughness: .78, ...microFinish(.3), metalness: .08, vertexColors: true })
  const structural = web.clone()
  for (const mat of [bed, sleeper, fastening, coldSteel, web]) mat.userData.track = true
  return {
    web, paint, cast, coating, bed, sleeper, fastening,
    coldSteel, steelEdge,
    slab: pbr({ map: concrete, ...concreteFinish, roughness: .98, vertexColors: true }),
    road: pbr({ map: asphalt, ...surface('asphalt', .74), roughness: 1, vertexColors: true }),
    surface: structural,
    bulb: new T.MeshBasicMaterial({ toneMapped: false }),
    wire,
    glow: makeGlow(),
    signs: new Map(),
  }
}

function makeGlow() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 96
  const ctx = canvas.getContext('2d')
  const falloff = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
  for (const [at, opacity] of [[0, 1], [.13, .7], [.28, .33], [.56, .085], [1, 0]])
    falloff.addColorStop(at, 'rgba(255,255,255,' + opacity + ')')
  ctx.fillStyle = falloff
  ctx.fillRect(0, 0, 96, 96)
  return new T.CanvasTexture(canvas)
}

export function halo(m, parent, position, tint, diameter, opacity) {
  const material = new T.SpriteMaterial({
    map: m.glow, color: tint, opacity, depthWrite: false, transparent: true,
    blending: T.AdditiveBlending, toneMapped: false,
  })
  const sprite = new T.Sprite(material)
  sprite.scale.set(diameter, diameter, 1)
  sprite.position.copy(position)
  parent.add(sprite)
  return sprite
}

export function sign(m, key, width, height, draw) {
  if (!m.signs.has(key)) {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    draw(ctx, (text, x, y, size, ink = '#26363b', weight = 700) => {
      ctx.font = weight + ' ' + size + 'px "PingFang TC","Microsoft JhengHei",sans-serif'
      ctx.fillStyle = ink
      ctx.fillText(text, x, y)
    })
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 6
    m.signs.set(key, new T.MeshStandardMaterial({
      map, ...microFinish(.055), roughness: .63, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .24,
    }))
  }
  return m.signs.get(key)
}

// One draw per finish and primitive, irrespective of the number of sleepers or fittings.
export class Works {
  constructor(m, name) {
    this.m = m
    this.group = new T.Group()
    this.group.name = name
    this.batches = new Map()
    this.surfaces = new Map()
  }

  instance(geometry, material, tint, pos, rotation, dims, shadow = true) {
    const key = geometry.id + '/' + material.id + '/' + shadow
    if (!this.batches.has(key)) {
      this.batches.set(key, { geometry, material, shadow, transforms: [], colors: [] })
    }
    const batch = this.batches.get(key)
    matrix.compose(pos, rotation, dims)
    batch.transforms.push(...matrix.elements)
    if (tint !== null) {
      color.set(tint)
      batch.colors.push(color.r, color.g, color.b)
    }
  }

  at(s, x, y, w, h, d, tint, material = this.m.paint, tilt = 0, roll = 0, swivel = 0, geometry = cube, shadow = true) {
    quat.setFromEuler(orient.set(Math.atan(grade(s)) + tilt, yaw(s) + swivel, roll))
    this.instance(geometry, material, tint, point(s, x, y), quat, scale.set(w, h, d), shadow)
  }

  post(s, x, y, diameter, height, tint, tapered = false, material = this.m.paint) {
    this.at(s, x, y, diameter, height, diameter, tint, material, 0, 0, 0, tapered ? pole : tube)
  }

  beam(a, b, w, d, tint, material = this.m.paint, round = false, shadow = true) {
    const delta = b.clone().sub(a)
    const length = delta.length()
    quat.setFromUnitVectors(up, delta.normalize())
    this.instance(round ? tube : cube, material, tint, delta.multiplyScalar(length / 2).add(a),
      quat, scale.set(w, length + .002, d), shadow)
  }

  cable(a, b, diameter) {
    this.beam(a, b, diameter, diameter, null, this.m.wire, false, false)
  }

  // UVs follow track mileage. Adjacent segments keep the same texture phase.
  face(mat, a, b, c, d, tint, u = 1, v = 1, offset = 0, shade = tint, u0 = 0) {
    if (!this.surfaces.has(mat)) this.surfaces.set(mat, { p: [], uv: [], i: [], colors: [] })
    const data = this.surfaces.get(mat)
    const base = data.p.length / 3
    data.p.push(a.x,a.y,a.z, b.x,b.y,b.z, c.x,c.y,c.z, d.x,d.y,d.z)
    data.uv.push(u0,offset, u0 + u,offset, u0 + u,offset + v, u0,offset + v)
    data.i.push(base, base + 1, base + 2, base, base + 2, base + 3)
    if (mat.vertexColors) {
      color.set(tint)
      data.colors.push(color.r,color.g,color.b)
      color.set(shade)
      data.colors.push(color.r,color.g,color.b, color.r,color.g,color.b)
      color.set(tint)
      data.colors.push(color.r,color.g,color.b)
    }
  }

  // Sweep a profile along the true curved track alignment.
  strip(a, b, x1, y1, x2, y2, tint, mat = this.m.surface, repeat = 3, shade = tint, u0 = 0) {
    this.face(mat, point(a, x1, y1), point(a, x2, y2), point(b, x2, y2), point(b, x1, y1),
      tint, Math.hypot(x2 - x1, y2 - y1) / repeat, (b - a) / repeat, a / repeat, shade, u0)
  }

  // A sign faces the approaching driver when swivel is zero.
  board(s, x, y, width, height, material, swivel = 0, uv) {
    const center = point(s, x, y)
    const side = new T.Vector3(Math.cos(yaw(s) + swivel), 0, -Math.sin(yaw(s) + swivel))
    const a = center.clone().addScaledVector(side, -width / 2)
    const b = center.clone().addScaledVector(side, width / 2)
    a.y -= height / 2
    b.y -= height / 2
    this.face(material, a, b, b.clone().addScaledVector(up, height), a.clone().addScaledVector(up, height), 0xffffff)
    if (uv) {
      const [u0, v0, u1, v1] = uv
      const data = this.surfaces.get(material).uv
      data.splice(data.length - 8, 8, u0,v0,u1,v0,u1,v1,u0,v1)
    }
  }

  finish() {
    for (const { geometry, material, shadow, transforms, colors } of this.batches.values()) {
      const mesh = new T.InstancedMesh(geometry, material, transforms.length / 16)
      mesh.instanceMatrix.array.set(transforms)
      if (colors.length) mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(colors), 3)
      mesh.receiveShadow = true
      mesh.castShadow = shadow
      if (material === this.m.wire) mesh.renderOrder = -2
      this.group.add(mesh)
    }
    for (const [material, data] of this.surfaces) {
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', new T.Float32BufferAttribute(data.p, 3))
      geometry.setAttribute('uv', new T.Float32BufferAttribute(data.uv, 2))
      if (data.colors.length) geometry.setAttribute('color', new T.Float32BufferAttribute(data.colors, 3))
      geometry.setIndex(data.i)
      geometry.computeVertexNormals()
      const mesh = new T.Mesh(geometry, material)
      if (material === this.m.coldSteel) {
        const edge = new T.Mesh(geometry, this.m.steelEdge)
        edge.renderOrder = -3
        edge.receiveShadow = true
        this.group.add(edge)
      }
      mesh.receiveShadow = true
      this.group.add(mesh)
    }
    this.batches.clear()
    this.surfaces.clear()
    return this.group
  }
}

export function recycle(group) {
  group.removeFromParent()
  group.traverse(mesh => {
    if (mesh.isInstancedMesh) mesh.dispose()
    else if (mesh.isMesh && !mesh.material.userData.sharedRailGeometry) mesh.geometry.dispose()
    else if (mesh.isSprite) mesh.material.dispose()
  })
}
