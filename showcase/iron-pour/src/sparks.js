import * as T from 'three'

// Expand the droplets along their apparent velocity in the eye plane.
// A small round head at low speed becomes a glowing streak during flight.
const sparkVertex = `
  attribute vec4 originAge, motion;
  varying vec2 coord;
  varying float trail, heat, opacity;
  void main() {
    vec4 eye = modelViewMatrix * vec4(originAge.xyz, 1.);
    vec3 v = mat3(modelViewMatrix) * motion.xyz;
    vec2 speed = v.xy - eye.xy * (v.z / eye.z);
    float radius = .0014 + .0023 * motion.w;
    vec2 dir = normalize(speed + vec2(.00001, 0.));
    trail = min(19., length(speed) * .011 / radius);
    coord = vec2(3. * position.x, (3. + .5 * trail) * position.y - .5 * trail);
    eye.xy += radius * (vec2(dir.y, -dir.x) * coord.x + dir * coord.y);
    float t = originAge.w;
    heat = clamp(1.13 - t + .14 * sin(30. * t + 25. * motion.w), 0., 1.);
    opacity = 1. - smoothstep(.55, 1., t);
    gl_Position = projectionMatrix * eye;
  }`
const sparkFragment = `
  varying vec2 coord;
  varying float trail, heat, opacity;
  void main() {
    float d = length(vec2(coord.x, coord.y - clamp(coord.y, -trail, 0.)));
    float cool = 1. - .75 * smoothstep(0., trail + .001, -coord.y);
    float core = 1. - smoothstep(.1, .98, d);
    float a = opacity * cool * (core * .79 + .21 * exp(-.48*d*d));
    float h = heat * heat * core * cool;
    gl_FragColor = vec4(1., .048 + .8*h, .001 + .52*h*h*h, a);
    #include <colorspace_fragment>
  }`

const vaporVertex = `
  attribute vec4 originAge, motion;
  varying vec2 coord;
  varying float t, seed;
  void main() {
    coord = position.xy;
    t = originAge.w;
    seed = motion.w;
    vec4 eye = modelViewMatrix * vec4(originAge.xyz, 1.);
    float size = (.043 + .145*t) * (.8 + .55*seed);
    eye.xy += size * vec2(coord.x + .24*sin(5.*t + seed*41.)*coord.y, coord.y * 1.62);
    gl_Position = projectionMatrix * eye;
  }`
const vaporFragment = `
  uniform sampler2D noiseMap;
  varying vec2 coord;
  varying float t, seed;
  void main() {
    float edge = 1. - smoothstep(.15, 1., dot(coord, coord));
    vec2 q = coord * vec2(.052, .033) + vec2(seed, seed - t*.042);
    vec2 drift = texture2D(noiseMap, q).rg - .5;
    q += .032 * drift + vec2(.013*t, 0.);
    float n = .61 * texture2D(noiseMap, 2.1*q).r
            + .28 * texture2D(noiseMap, 4.4*q - .13*t).g
            + .11 * texture2D(noiseMap, 8.2*q).r;
    float fade = smoothstep(0., .12, t) * (1. - smoothstep(.31, 1., t));
    float density = smoothstep(.36, .77, n) * edge;
    vec3 color = mix(vec3(.25,.26,.27), vec3(1.,.32,.078), exp(-5.*t));
    gl_FragColor = vec4(color, .105 * density * fade);
    #include <colorspace_fragment>
  }`

function layer(scene, max, vertexShader, fragmentShader, options) {
  const geometry = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry(2, 2)
  geometry.index = quad.index
  geometry.setAttribute('position', quad.attributes.position)
  function attribute(key) {
    const a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4)
    geometry.setAttribute(key, a.setUsage(T.DynamicDrawUsage))
    return a
  }
  const pos = attribute('originAge'),
    vel = attribute('motion')
  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    ...options,
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  scene.add(mesh)
  const particles = Array.from({ length: max }, () => ({ age: 0, life: 0 }))
  let next, due

  function reset() {
    next = due = geometry.instanceCount = 0
    mesh.visible = false
    for (const p of particles) p.life = 0
  }

  function step(dt, count, spawn, move) {
    due += count
    const emits = Math.floor(due)
    due -= emits
    for (let i = 0; i < emits; i++) {
      const p = particles[next]
      next = (next + 1) % max
      const phase = (i + Math.random()) / emits
      p.seed = Math.random()
      p.age = -phase * dt
      spawn(p, phase)
    }
    let n = 0
    for (const p of particles) {
      if (p.age >= p.life) continue
      p.age += dt
      if (p.age >= p.life) continue
      move(p, Math.min(dt, p.age))
      pos.setXYZW(n, p.x, p.y, p.z, p.age / p.life)
      vel.setXYZW(n, p.vx, p.vy, p.vz, p.seed)
      n++
    }
    geometry.instanceCount = n
    mesh.visible = n > 0
    if (n) pos.needsUpdate = vel.needsUpdate = true
  }
  reset()
  return { step, reset }
}

function fly(p, dt) {
  p.x += p.vx * dt
  p.z += p.vz * dt
  p.y += (p.vy - 4.905 * dt) * dt
  p.vy -= 9.81 * dt
  if (p.y < p.floor) {
    p.y = p.floor
    p.vy = p.bounced ? 0 : -p.vy * 0.32
    p.vx *= 0.58
    p.vz *= 0.58
    p.bounced = true
    p.life = Math.min(p.life, p.age + 0.155)
  }
}

function rise(p, dt) {
  p.x += (p.vx + 0.104 * Math.sin(p.seed * 52 + p.age * 6)) * dt
  p.y += p.vy * dt
  p.z += p.vz * dt
}

export function makeSparks(scene) {
  const sparks = layer(scene, 132, sparkVertex, sparkFragment, { blending: T.AdditiveBlending })
  const data = Uint8Array.from({ length: 64 * 64 * 2 }, () => 256 * Math.random())
  const noise = new T.DataTexture(data, 64, 64, T.RGFormat)
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.minFilter = noise.magFilter = T.LinearFilter
  noise.needsUpdate = true
  const vapor = layer(scene, 28, vaporVertex, vaporFragment, { uniforms: { noiseMap: { value: noise } } })
  let lastX,
    lastZ,
    active = false

  function update(dt, x, y, z, flow, hit) {
    if (!(dt > 0)) return
    // Keep emission continuous as the worker tracks a moving sprue.
    if (!active || Math.hypot(lastX - x, lastZ - z) > 0.32) {
      lastX = x
      lastZ = z
    }
    const amount = Math.min(dt, 0.1) * flow
    const floor = Math.max(0.003, y)
    sparks.step(
      dt,
      amount * (hit ? 47 : 157),
      (p, phase) => {
        const a = Math.random() * 2 * Math.PI
        const speed = (0.26 + 1.34 * Math.random()) * (hit ? 0.59 : 1)
        p.x = lastX + (x - lastX) * phase + 0.016 * Math.cos(a)
        p.z = lastZ + (z - lastZ) * phase + 0.016 * Math.sin(a)
        p.floor = floor
        p.y = floor + 0.005
        p.vx = Math.cos(a) * speed - 0.095
        p.vy = (0.47 + 2.14 * Math.random() ** 1.7) * (hit ? 0.73 : 1)
        p.vz = Math.sin(a) * speed
        p.bounced = false
        p.life = 0.3 + 0.41 * Math.random()
      },
      fly,
    )
    vapor.step(
      dt,
      amount * (hit ? 11 : 18),
      (p, phase) => {
        p.x = lastX + (x - lastX) * phase + 0.05 * (Math.random() - 0.5)
        p.y = floor + 0.025
        p.z = lastZ + (z - lastZ) * phase
        p.vx = -0.17 + Math.random() * 0.23
        p.vy = 0.33 + Math.random() * 0.28
        p.vz = -0.07 + Math.random() * 0.12
        p.life = 0.84 + Math.random() * 0.51
      },
      rise,
    )
    lastX = x
    lastZ = z
    active = flow > 0
  }

  function reset() {
    sparks.reset()
    vapor.reset()
    active = false
  }
  return { update, reset }
}
