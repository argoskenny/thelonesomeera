import * as T from 'three'

const { sin, cos, random, max, min } = Math
const V = T.Vector3
const tau = 2 * Math.PI
const quad = new T.PlaneGeometry(1, 1)
const stamp = new T.Object3D()
const tint = new T.Color()

function instances(scene, geometry, material, maxCount) {
  const group = new T.InstancedMesh(geometry, material, maxCount)
  group.frustumCulled = false
  group.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.count = 0
  scene.add(group)
  return group
}

function flush(group) {
  group.visible = group.count > 0
  if (!group.visible) return
  group.instanceMatrix.needsUpdate = true
  if (group.instanceColor) group.instanceColor.needsUpdate = true
}

function radial() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const c = canvas.getContext('2d')
  const grad = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  for (const t of [0, 0.18, 0.39, 0.65, 1]) grad.addColorStop(t, 'rgba(255,255,255,' + (1 - t) ** 2 + ')')
  c.fillStyle = grad
  c.fillRect(0, 0, 64, 64)
  return new T.CanvasTexture(canvas)
}

// Fire is anchored at the wick. The gas curls upward while the wick itself
// travels along a ballistic path. Drift is in world units, independent of FPS.
function flames(scene) {
  const data = Uint8Array.from({ length: 128 * 128 }, () => random() * 256)
  const noise = new T.DataTexture(data, 128, 128, T.RedFormat)
  noise.minFilter = noise.magFilter = T.LinearFilter
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.needsUpdate = true
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { clock: { value: 0 }, noiseMap: { value: noise } },
    vertexShader: `
      varying vec2 p;
      varying float seed;
      void main(){
        seed = float(gl_InstanceID)*.137;
        p = uv;
        gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec2 p;
      varying float seed;
      uniform float clock;
      uniform sampler2D noiseMap;
      float field(vec2 uv) {
        return texture2D(noiseMap,uv).r*.54+
          texture2D(noiseMap,uv*2.33).r*.29+
          texture2D(noiseMap,uv*5.4).r*.17;
      }
      void main() {
        float t = clock*.076;
        vec2 q = vec2(p.x-.5,p.y-.15);
        float turb = field(q*vec2(.055,.043) - vec2(t*.04+seed,t));
        float islands = field(q*vec2(.123,.072) - vec2(-t*.14+seed,t*1.24));
        float glow = 1.-smoothstep(.01,.35,length(q*vec2(1.,.82)));
        q.x += (.095 + .49*q.y)*(turb-.5);
        q.x += q.y*.048*sin(t*217.+q.y*10.);
        float d = length(q*vec2(4.6, q.y>0.?1.12:5.9));
        float heat = .8-d+(islands-.5)*.44+(turb-.5)*.62;
        float alpha = smoothstep(-.085,.14,heat) * smoothstep(.01,.13,p.y) *
          (1.-smoothstep(.78,.99,p.y)) * (1.-smoothstep(.29,.46,abs(p.x-.5)));
        vec3 rgb = mix(vec3(1.,.045,.001),vec3(1.,.63,.02),smoothstep(.02,.42,heat));
        rgb = mix(rgb,vec3(1.,.99,.74),smoothstep(.34,.6,heat));
        rgb += vec3(.12,.12,.52)*(1.-smoothstep(.08,.19,p.y));
        gl_FragColor = vec4(rgb * (1.4+3.8*smoothstep(.02,.53,heat)), max(alpha,.5*glow*glow*smoothstep(.0,.11,p.y)));
        #include <colorspace_fragment>
      }
    `,
  })
  return instances(scene, quad, material, 8)
}

const pebble = new T.SphereGeometry(1, 8, 6)
const speed = new V()
const midpoint = new V()
const up = new V(0, 1, 0)

// A continuous crown connects the droplets in the first moments of a spill.
// It thins, then collapses into a reflective, irregular footprint on the tiles.
function splash(scene) {
  const segments = 112,
    rings = 5
  const geometry = new T.PlaneGeometry(1, 1, segments, rings)
  const sheet = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      roughness: 0.12,
      metalness: 0.07,
    }),
  )
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const c = canvas.getContext('2d')
  c.fillStyle = 'white'
  c.translate(128, 128)
  c.beginPath()
  for (let i = 0; i <= segments; i++) {
    const a = (i * tau) / segments
    const r = 73 + sin(5 * a) * 11 + cos(12 * a) * 8 + sin(27 * a) * 4
    c.lineTo(cos(a) * r, sin(a) * r)
  }
  c.fill()
  for (let i = 0; i < 144; i++) {
    const a = random() * tau,
      r = 60 + random() * 56
    c.beginPath()
    c.ellipse(cos(a) * r, sin(a) * r, 1 + random() * 8, 1 + random() * 4, a, 0, tau)
    c.fill()
  }
  const puddle = new T.Mesh(
    quad,
    new T.MeshStandardMaterial({
      transparent: true,
      depthWrite: false,
      roughness: 0.12,
      metalness: 0.11,
      map: new T.CanvasTexture(canvas),
    }),
  )
  puddle.rotation.x = -Math.PI / 2
  sheet.frustumCulled = false
  scene.add(sheet, puddle)
  let age = Infinity
  function start(p, kind) {
    age = 0
    sheet.position.set(p.x, 0.008, p.z)
    sheet.rotation.y = random() * tau
    sheet.material.color.setHex(kind === 'tea' ? 0xe59849 : 0xe7132c)
    puddle.position.copy(sheet.position)
    puddle.rotation.z = random() * tau
    puddle.material.color.setHex(kind === 'tea' ? 0xb06a29 : 0xa2061c)
  }
  function update(dt) {
    age += dt
    sheet.visible = age < 0.39
    puddle.visible = age < 3.5
    if (!puddle.visible) return
    puddle.material.opacity = 0.72 * min(1, (3.5 - age) * 1.76)
    puddle.scale.setScalar(0.24 + 0.91 * (1 - Math.exp(-6.2 * age)))
    if (!sheet.visible) return
    const t = age / 0.39
    const position = geometry.attributes.position
    sheet.material.opacity = (1 - t * t) * 0.72
    const height = 0.042 + 0.33 * sin(t * Math.PI)
    for (let j = 0; j <= rings; j++) {
      const s = j / rings
      for (let i = 0; i <= segments; i++) {
        const a = (tau * i) / segments
        const spike = 0.51 + 0.14 * cos(11 * a) + 0.18 * sin(7 * a + 2 * t) + 0.13 * sin(26 * a - 5 * t)
        const r = 0.056 + 0.15 * t + (0.09 + 0.22 * t) * (s * s + 0.05 * sin(9 * a))
        position.setXYZ(
          i + j * (segments + 1),
          r * cos(a),
          height * s * (spike + 0.055 * sin(16 * a + 4 * s)),
          r * sin(a),
        )
      }
    }
    position.needsUpdate = true
    geometry.computeVertexNormals()
  }
  function clear() {
    age = Infinity
    sheet.visible = puddle.visible = false
  }
  clear()
  return { start, update, clear }
}

export function createEffects(scene) {
  const map = radial()
  const liquidSplash = splash(scene)
  const shadow = instances(
    scene,
    quad,
    new T.MeshBasicMaterial({
      color: 0x10081e,
      map,
      transparent: true,
      depthWrite: false,
      opacity: 0.57,
    }),
    36,
  )
  // Height-dependent contact penumbra. Shadow opacity must be per
  // instance as the suspended and dropped props share one draw call.
  const opacity = new T.InstancedBufferAttribute(new Float32Array(36), 1)
  shadow.geometry = quad.clone()
  shadow.geometry.setAttribute('contactOpacity', opacity)
  shadow.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float contactOpacity; varying float penumbra;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npenumbra=contactOpacity;')
    shader.fragmentShader =
      'varying float penumbra;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a*=penumbra;')
  }
  const fire = flames(scene)
  const fireLight = new T.PointLight(0xff712a, 0, 2.4)
  scene.add(fireLight)
  const smoke = instances(
    scene,
    quad,
    new T.MeshBasicMaterial({
      map,
      color: 0x887376,
      transparent: true,
      opacity: 0.33,
      depthWrite: false,
    }),
    80,
  )
  const shine = instances(
    scene,
    pebble,
    new T.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
    96,
  )
  const drops = instances(
    scene,
    pebble,
    new T.MeshStandardMaterial({
      roughness: 0.24,
      metalness: 0.03,
    }),
    360,
  )

  // Attribute layout must already match the program used by live particles.
  for (const mesh of [shine, drops]) mesh.setColorAt(0, tint.setHex(0xffffff))
  let dt, time, quality
  const particles = []
  let intensity
  function begin(delta, t, q) {
    dt = delta
    time = t
    quality = q
    for (const group of [shadow, fire, smoke, shine, drops]) group.count = 0
    fire.material.uniforms.clock.value = t
    midpoint.set(0, 0, 0)
    intensity = 0
  }

  function contact(p, size) {
    if (shadow.count >= 36) return
    stamp.position.set(p.x, 0.006, p.z)
    stamp.rotation.set(-Math.PI / 2, 0, 0)
    const height = max(0, p.y - size * 0.65)
    const radius = size * min(7.5, 2.95 + height * 4)
    opacity.setX(shadow.count, 1 / (1 + 6 * height))
    stamp.scale.set(radius, radius, 1)
    stamp.updateMatrix()
    shadow.setMatrixAt(shadow.count++, stamp.matrix)
  }

  function emit(group, p, v, color, size, life, stretch = 1, fluid = false) {
    if (particles.length >= 480) return
    particles.push({ group, p: p.clone(), v, color, size, life, total: life, stretch, fluid })
  }

  function burn(p, v, strength = 1) {
    if (strength <= 0.01 || fire.count >= 8) return
    const fury = 0.38 * strength * (1 + 0.085 * sin(26 * time + p.y * 4))
    const push = T.MathUtils.clamp(v.x * -0.13, -0.85, 0.85)
    const h = fury * (1.34 + min(0.42, Math.abs(v.y) * 0.052))
    // Center the flame at the origin of its source, even when bent by motion.
    stamp.rotation.set(0, 0, -push)
    stamp.position.set(p.x + 0.35 * h * sin(push), p.y + 0.35 * h * cos(push), p.z + 0.022)
    stamp.scale.set(fury, h, 1)
    stamp.updateMatrix()
    fire.setMatrixAt(fire.count++, stamp.matrix)
    midpoint.addScaledVector(p, strength)
    intensity += strength
    if (random() < dt * (quality ? 30 : 10)) {
      emit(
        shine,
        p,
        new V((random() - 0.5) * 1.75, 1.4 + random() * 1.7, random() - 0.5),
        random() > 0.5 ? 0xffa02b : 0xffea92,
        0.002 + random() * 0.004,
        0.2 + random() * 0.31,
        3,
      )
    }
    if (random() < dt * (quality ? 16 : 8)) {
      emit(
        smoke,
        p,
        new V((random() - 0.4) * 0.7, 1 + random() * 0.5, random() * 0.4),
        0,
        0.16 + random() * 0.16,
        0.5 + random() * 0.56,
      )
    }
  }

  function glints(p, color, count) {
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count + random() * 0.4
      emit(
        shine,
        p,
        new V(cos(a), sin(a), random() - 0.2).multiplyScalar(0.5 + random() * 0.8),
        i % 2 ? color : 0xffe99c,
        0.004 + random() * 0.004,
        0.13 + random() * 0.19,
        1.5 + random() * 2.3,
      )
    }
  }

  function burst(p, kind) {
    const liquid = kind === 'melon' || kind === 'tea'
    const count = quality === 0 ? 44 : liquid ? 126 : 90
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count,
        r = 0.27 + random() * 2.17
      const v = new V(cos(a) * r, 0.57 + random() * 3.35, sin(a) * r)
      const fluid = liquid && i % 4 !== 0
      let color,
        size,
        stretch = 1
      if (kind === 'tea') {
        color = fluid ? (random() > 0.57 ? 0xffdc97 : 0xde872f) : 0x260e10
        size = fluid ? 0.003 + random() ** 2 * 0.01 : 0.011 + random() * 0.007
      } else if (kind === 'melon') {
        color = fluid ? 0xfa1747 : random() > 0.35 ? 0xf72d25 : 0x2b8326
        size = fluid ? 0.004 + random() ** 2 * 0.015 : 0.009 + random() * 0.011
      } else if (kind === 'rice') {
        color = 0xfff2cf
        size = 0.005 + random() * 0.006
        v.y += 2.4
        v.x = -0.55 * p.x + v.x * 0.5
        v.z *= 0.53
        stretch = 1.92
      } else {
        color = random() > 0.4 ? 0xffb300 : 0xaf4f02
        size = 0.006 + random() * 0.009
      }
      emit(drops, p, v, color, size, 1.8 + random() * 1.8, fluid ? 1.2 + random() * 1.8 : stretch, fluid)
    }
    if (liquid) liquidSplash.start(p, kind)
  }

  function end() {
    liquidSplash.update(dt)
    if (intensity) {
      fireLight.position.copy(midpoint).divideScalar(intensity)
      fireLight.position.y += 0.09
      fireLight.position.z += 0.13
    }
    fireLight.intensity = min(intensity, 2) * (0.85 + 0.08 * sin(36 * time) + 0.055 * sin(74 * time))

    for (let i = particles.length - 1; i >= 0; i--) {
      const particle = particles[i]
      const { group, p, v, size, color, total, fluid } = particle
      particle.life -= dt
      if (particle.life <= 0) {
        particles[i] = particles[particles.length - 1]
        particles.pop()
        continue
      }
      const ratio = particle.life / total
      const gravity = group === smoke ? -0.15 : group === shine ? 2.9 : 9.81
      p.addScaledVector(v, dt)
      p.y -= gravity * 0.5 * dt * dt
      v.y -= gravity * dt
      if (group === drops && p.y < size) {
        if (fluid) {
          particle.stretch = 0.105
          p.y = 0.005
          v.set(0, 0, 0)
        } else {
          p.y = size
          v.y = v.y < -0.29 ? v.y * -0.54 : 0
          v.x *= 0.81
          v.z *= 0.81
        }
      }
      if (group.count >= group.instanceMatrix.count) continue
      stamp.position.copy(p)
      stamp.quaternion.identity()
      if (group === smoke) {
        stamp.scale.setScalar(size * (1 + 3 * (1 - ratio)) * min(1, ratio * 3))
      } else {
        const spread = size * (group === shine ? ratio : min(1, ratio * 4))
        if (particle.stretch > 1 && v.lengthSq() > 0.01) {
          stamp.quaternion.setFromUnitVectors(up, speed.copy(v).normalize())
        }
        const r = particle.stretch < 1 ? spread * 1.84 : spread
        stamp.scale.set(r, spread * particle.stretch, r)
        group.setColorAt(group.count, tint.setHex(color))
      }
      stamp.updateMatrix()
      group.setMatrixAt(group.count++, stamp.matrix)
    }
    if (shadow.count) opacity.needsUpdate = true
    for (const group of [shadow, fire, smoke, shine, drops]) flush(group)
  }
  function clear() {
    particles.length = 0
    liquidSplash.clear()
  }
  return { begin, contact, burn, glints, burst, end, clear }
}
