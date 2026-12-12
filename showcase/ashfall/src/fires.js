import * as T from 'three'

// Four periodic turbulence fields, sampled with different velocities. Precompute
// the octaves so even a nearby smoke column only costs a few texture lookups.
function turbulence(rand) {
  const width = 256, pixels = width * width
  const rgba = new Uint8Array(pixels * 4)
  for (let c = 0; c < 4; c++) {
    const field = new Float32Array(pixels)
    for (let n = 4 + c * 2, gain = .57; n <= 128; n *= 2, gain *= .54) {
      const grid = Float32Array.from({ length: n * n }, () => rand() - .5)
      for (let y = 0; y < width; y++) {
        const v = y * n / width, row = Math.floor(v)
        const a = row * n, b = ((row + 1) % n) * n
        const t = v - row, dy = t * t * (3 - 2 * t)
        for (let x = 0; x < width; x++) {
          const u = x * n / width, k = Math.floor(u), l = (k + 1) % n
          const s = u - k, dx = s * s * (3 - 2 * s)
          const m = grid[a + k] * (1 - dx) + grid[a + l] * dx
          const p = grid[b + k] * (1 - dx) + grid[b + l] * dx
          field[y * width + x] += gain * (m + (p - m) * dy)
        }
      }
    }
    for (let i = 0; i < pixels; i++) rgba[4 * i + c] = T.MathUtils.clamp(128 + field[i] * 265, 0, 255)
  }
  const tex = new T.DataTexture(rgba, width, width)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = tex.needsUpdate = true
  return tex
}

const shared = /* glsl */ `
  uniform float clock;
  varying vec2 local;
  varying vec4 detail;
  varying float visibility;
`

// Each layer is batched for the whole street. All expansion happens in view
// space and the depth test keeps the plumes behind surviving walls and wrecks.
function layer(scene, name, entries, time, gas, order, vertex, fragment) {
  const geometry = new T.InstancedBufferGeometry()
  const n = geometry.instanceCount = entries.length / 8
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0], 3))
  const records = new T.InstancedInterleavedBuffer(new Float32Array(entries), 8)
  geometry.setAttribute('origin', new T.InterleavedBufferAttribute(records, 4, 0))
  geometry.setAttribute('params', new T.InterleavedBufferAttribute(records, 4, 4))
  const material = new T.ShaderMaterial({
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), clock: time, gas: { value: gas } },
    transparent: true, depthWrite: false, fog: true, premultipliedAlpha: order === 3,
    vertexShader: shared + /* glsl */ `
      #include <fog_pars_vertex>
      attribute vec4 origin;
      attribute vec4 params;
      void main() {
        local = position.xy;
        detail = params;
        float size = origin.w;
        vec3 center = origin.xyz;
        vec2 offset = local * size;
        ${vertex}
        vec4 mvPosition = viewMatrix * vec4(center, 1.);
        visibility = smoothstep(.18, .75, -mvPosition.z);
        mvPosition.xy += offset;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: shared + /* glsl */ `
      #include <fog_pars_fragment>
      uniform sampler2D gas;
      void main() {
        ${fragment}
        gl_FragColor.a *= visibility;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
        #include <premultiplied_alpha_fragment>
        #ifdef PREMULTIPLIED_ALPHA
          // Retain additive energy for glowing motes, normal coverage for ash.
          if (detail.w < 1.5) {
            #ifdef USE_FOG
              gl_FragColor.rgb *= 1. - fogFactor;
            #endif
            gl_FragColor.a = 0.;
          }
        #endif
      }
    `
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.name = name
  mesh.frustumCulled = false
  mesh.renderOrder = order
  if (n) scene.add(mesh)
  return records
}

const smokeVertex = /* glsl */ `
  float c = cos(params.z), s = sin(params.z);
  local = mat2(c, -s, s, c) * local;
  detail.z = position.y;
`
const smokeFragment = /* glsl */ `
  float r2 = dot(local, local);
  if (r2 > 1.) discard;
  float age = detail.y;
  vec2 uv = local * .34 + vec2(detail.x, age * -.35);
  vec2 whorl = texture2D(gas, uv*.68 + vec2(age*.13, detail.x)).rg - .5;
  uv += whorl * .22;
  vec4 cloud = texture2D(gas, uv);
  float fine = texture2D(gas, uv*2.45 - whorl*.14 + age*.29).a;
  float depth = .67 - r2 + (cloud.g-.5)*1.18 + (cloud.b-.5)*.91 + (fine-.5)*.43;
  float density = smoothstep(-.24, .73, depth) * (1. - smoothstep(.58, 1., r2));
  float light = clamp(.49 + detail.z*.38 - depth*.42 + (cloud.a-.5)*.94, 0., 1.);
  vec3 soot = mix(vec3(.011, .010, .009), vec3(.158,.144,.126), light * light);
  soot += vec3(.024,.023,.021) * age;
  float heated = max(0., 1. - age*4.7 - detail.z*.28);
  soot += vec3(.48,.086,.009) * heated * heated;
  gl_FragColor = vec4(soot, detail.w * density);
`

const flameVertex = /* glsl */ `
  float wave = clock * 7.5 + params.x * 19.;
  float h = params.z * size * (1. + .048*sin(wave) + .036*sin(wave*1.81));
  center.y += h * .40;
  offset = local * vec2(size * params.y, h * .5);
  offset.x += (.17*viewMatrix[0].x - .05*viewMatrix[2].x) * h * pow(local.y*.5+.5, 2.);
`
const flameFragment = /* glsl */ `
  float y = local.y * .5 + .5;
  float t = clock * detail.w;
  vec2 uv = vec2(.35*local.x + detail.x, y*.47 - t*.33);
  vec4 flow = texture2D(gas, uv + vec2(.04*t, t*.11)) - .5;
  vec2 warped = uv + vec2(flow.g*.33, flow.r*.19);
  vec4 wisp = texture2D(gas, warped * vec2(1.9,1.34) + detail.x) - .5;
  float fine = texture2D(gas, warped*3.61 + vec2(detail.x,t*.15)).a - .5;
  float x = local.x - (flow.r*1.58 + wisp.b*.54) * (.22+y);
  float heat = 1.12 - 1.41*y - abs(x)*1.35
             + flow.b*.88 + wisp.r*.84 + wisp.a*.52 + fine*.24;
  float edge = 1. - smoothstep(.76,1.,abs(local.x));
  float opacity = smoothstep(-.08,.20,heat) * edge * smoothstep(.0,.115,y)
                  * (1. - smoothstep(.74,1.,y));
  vec3 color = mix(vec3(.79,.018,.0006), vec3(3.1,.41,.006), smoothstep(.0,.54,heat));
  color += vec3(3.4, 2.55, .36) * smoothstep(.49,1.13,heat);
  gl_FragColor = vec4(color, opacity);
`

const sparkVertex = /* glsl */ `
  float seed = params.x;
  if (params.w < .5) {
    center.y += size * .59;
    offset = local * size * 1.92;
    detail.z = .20 + .024*sin(seed + clock*9.) + .016*cos(seed + clock*16.1);
  } else {
    bool ash = params.w > 1.5;
    float age = fract(seed + clock * params.y);
    float h = age * params.z;
    float swirl = seed*31. + age*7.;
    vec3 wind = vec3(h*(.16 + age*.29), .28+h, -.09*h);
    wind.xz += vec2(sin(swirl), cos(swirl*.78)) * (.18+age*.68);
    wind.xz += vec2(sin(seed*164.), cos(seed*79.)) * (ash ? 1.6 : .48);
    center += wind * size;
    float depth = -(viewMatrix*vec4(center,1.)).z;
    float radius = max((ash ? .021 : .013)*size, depth*.0013);
    float angle = ash ? clock*2.5 + seed*13. : .29*viewMatrix[0].x+.34*cos(swirl);
    float c = cos(angle), s = sin(angle);
    offset = mat2(c,-s,s,c) * (local * vec2(1., ash ? .74 : 1.45 + params.y*2.4)) * radius;
    detail.z = smoothstep(.01,.14,age) * (1.-smoothstep(.53,1.,age))
            * (.76 + .24*sin(clock*14.+seed*39.)) * (1.-smoothstep(22.,58.,depth));
  }
`
const sparkFragment = /* glsl */ `
  float r2 = dot(local, local);
  if (r2 > 1.) discard;
  if (detail.w < .5) {
    gl_FragColor = vec4(2.5,.19,.003,detail.z * exp(-5.4*r2));
  } else if (detail.w < 1.5) {
    gl_FragColor = vec4(4.5, .65, .018, detail.z * (1. - smoothstep(.0,.85,r2)));
  } else {
    gl_FragColor = vec4(.027,.023,.02,detail.z*.68 * (1. - smoothstep(.32,1.,r2)));
  }
`

export function fires(scene, sites) {
  if (!sites.length) return () => {}
  let seed = 761
  const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296
  const gas = turbulence(rand), time = { value: 0 }
  const puffs = [], flames = [], sparks = []
  for (const { x, y, z, size = 1 } of sites) {
    const phase = rand(), rate = (.149 + rand()*.024) / Math.sqrt(size)
    for (let i = 0; i < 16; i++) {
      puffs.push({ x, y, z, size, phase: phase + i/16, rate, seed: rand() * 9 })
    }
    flames.push(x, y, z, size, phase, 1.02, 2.25, 1.11)
    for (let i = 0; i < 3; i++) {
      const angle = (i + phase) * Math.PI * 2 / 3
      flames.push(x + Math.cos(angle)*size*.37, y, z + Math.sin(angle)*size*.37, size,
        rand()*4, .56, 1 + rand()*.7, 1.15 + rand()*.42)
    }
    sparks.push(x, y, z, size, phase*10, 0, 0, 0)
    for (let i = 0; i < 52; i++) {
      const ash = i >= 36
      sparks.push(x, y, z, size, rand(), ash ? .13+rand()*.12 : .4+rand()*.52,
        ash ? 3+rand()*5 : 1.2+rand()*3.3, ash ? 2 : 1)
    }
  }
  const smoke = layer(scene, 'Soot', new Float32Array(puffs.length * 8), time, gas, 1, smokeVertex, smokeFragment)
  smoke.setUsage(T.DynamicDrawUsage)
  layer(scene, 'Flame fronts', flames, time, gas, 2, flameVertex, flameFragment)
  layer(scene, 'Embers and ash', sparks, time, gas, 3, sparkVertex, sparkFragment)

  // Sort only the smoke, whose overlapping translucent billows change depth.
  function update(dt, camera) {
    const now = time.value += dt
    const { x, y, z } = camera.position
    for (const p of puffs) {
      const a = p.age = (p.phase + now*p.rate) % 1
      const theta = a*5 + p.seed
      p.cx = p.x + p.size*(a*(.87 + a*3.8) + (.1+a*.73)*Math.sin(theta))
      p.cy = p.y + p.size*(.55 + a*9.55)
      p.cz = p.z + p.size*(-a*1.31 + (.1+a*.64)*Math.cos(theta*.91))
      p.d2 = (p.cx-x)**2 + (p.cy-y)**2 + (p.cz-z)**2
    }
    puffs.sort((a,b) => b.d2 - a.d2)
    let k = 0
    const data = smoke.array
    for (const p of puffs) {
      const a = p.age
      data[k++] = p.cx
      data[k++] = p.cy
      data[k++] = p.cz
      data[k++] = p.size*(.73 + a*2.72)*(.96+.1*Math.cos(p.seed*7))
      data[k++] = p.seed
      data[k++] = a
      data[k++] = p.seed + a*(p.seed%2-1)*2
      data[k++] = .76 * T.MathUtils.smoothstep(a, 0, .09) * (1-T.MathUtils.smoothstep(a, .37, 1))
    }
    smoke.needsUpdate = true
  }
  update(0, { position: scene.position })
  return update
}
