import * as T from 'three'

export async function loadMaterials(scene) {
  const loader = new T.TextureLoader()
  const [steelMap, ironMap, sandMap, crustMap, reflection] = await Promise.all(
    ['steel', 'iron', 'sand', 'refractory', 'plant'].map((name) =>
      loader.loadAsync(globalThis.bundledArt?.[name] ?? `./art/${name}.webp`),
    ),
  )
  reflection.mapping = T.EquirectangularReflectionMapping
  reflection.colorSpace = T.SRGBColorSpace
  scene.environment = reflection
  scene.environmentIntensity = 0.9
  function surface(map, color, metalness, roughness, height, repeatX, repeatY) {
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.colorSpace = T.SRGBColorSpace
    map.repeat.set(repeatX, repeatY)
    map.anisotropy = 4
    return new T.MeshStandardMaterial({
      map,
      color,
      metalness,
      roughness,
      bumpMap: map,
      bumpScale: height * 370,
      side: T.DoubleSide,
    })
  }
  const steel = surface(steelMap, 0xfffdf2, 0.45, 0.46, 0.002, 2, 1)
  const iron = surface(ironMap, 0xc3c6c9, 0.56, 0.52, 0.002, 1, 1)
  const sand = surface(sandMap, 0xe2d8c9, 0.06, 0.95, 0.003, 1.9, 1.9)
  sand.vertexColors = true
  const refractory = surface(crustMap, 0xddd2c6, 0.2, 0.77, 0.012, 3, 1)
  const clock = { value: 0 }
  const molten = moltenMetal(clock)
  return { steel, iron, sand, refractory, molten, clock }
}

const noise = `
float random(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
  vec2 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(random(i),random(i+vec2(1,0)),u.x),
    mix(random(i+vec2(0,1)),random(i+1.),u.x),u.y);
}
float fbm(vec2 p){
  return noise(p)*.52+noise(p*2.09)*.26+noise(p*4.28)*.14+noise(p*8.23)*.08;
}`

export function moltenMetal(clock, cup = false) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    toneMapped: false,
    uniforms: { time: clock, heat: { value: 1 }, pressure: { value: 0 } },
    vertexShader: `
      varying vec3 pos;
      void main() {
        pos=position.xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec3 pos;
      uniform float time,heat,pressure;
      ${noise}
      void main() {
        vec2 p=pos.xz*${cup ? '1.35' : '11.'};
        float dist=length(p);
        float t=time*.52;
        vec2 swirl=vec2(fbm(p*2.-vec2(t,-t*.24)),fbm(p*2.3+vec2(0,t*.7)));
        float n=fbm(p*3.+swirl*2.+vec2(t*.32,0));
        float ripples=sin(dist*37.-time*12.+n*6.)*.05*pressure;
        float temp=n+ripples;
        ${cup ? 'temp+=.18-.22*dist+.23*pressure*(1.-dist);' : 'temp+=.35*(1.-smoothstep(0.,4.,p.x));'}
        vec3 c=mix(vec3(.55,.026,.002),vec3(1.,.18,.012),smoothstep(.04,.31,temp));
        c=mix(c,vec3(1.,.52,.025),smoothstep(.26,.43,temp));
        c=mix(c,vec3(1.,.92,.56),smoothstep(.37,.67,temp));
        c=mix(c,vec3(1.,1.,.94),smoothstep(.62,.84,temp));
        float slag=smoothstep(.60,.72,fbm(p*6.+swirl*3.-t*.33))*(1.-smoothstep(.32,.55,temp));
        c=mix(c,vec3(.18,.055,.02),slag*.66);
        c=mix(vec3(.4,.028,.006)+n*.08,c*vec3(1.,heat,sqrt(heat)),heat);
        gl_FragColor=vec4(c,1.);
      }
    `,
  })
}

let glowMap
export function glow(color, size, opacity) {
  if (!glowMap) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const ctx = canvas.getContext('2d')
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [t, v] of [
      [0, 1],
      [0.09, 0.88],
      [0.22, 0.48],
      [0.43, 0.18],
      [0.75, 0.045],
      [1, 0],
    ])
      g.addColorStop(t, `rgba(255,255,255,${v})`)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
    glowMap = new T.CanvasTexture(canvas)
  }
  // Optical bloom spreads across the foreground surface too. If depth tested,
  // the middle of a halo gets clipped by the plane of the sand.
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map: glowMap,
      color,
      opacity,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
  )
  s.scale.set(size, size, 1)
  return s
}

// Parameterize the falling column by flight time. Gravity accelerates and
// thins the jet. The bottom of the stream stays on the projected reticle.
export function makeJet() {
  const sides = 14,
    steps = 40
  const geometry = new T.PlaneGeometry(1, 1, sides, steps)
  const pos = geometry.attributes.position
  pos.setUsage(T.DynamicDrawUsage)
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    toneMapped: false,
    uniforms: { time: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      uniform float time;
      varying vec2 vUv;
      ${noise}
      void main() {
        float a=vUv.x*6.283;
        float streak=fbm(vec2(sin(a*3.)*1.6,vUv.y*7.+time*11.));
        float edge=abs(cos(a));
        vec3 c=mix(vec3(1.,.36,.012),vec3(1.,.91,.31),smoothstep(.03,.51,streak+(.84-edge)*.35));
        c=mix(c,vec3(1.,1.,.96),smoothstep(.13,.60,streak+(.78-edge)*.51));
        gl_FragColor=vec4(c,1.);
      }
    `,
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  const halos = Array.from({ length: 9 }, () => glow(0xff6009, 0.23, 0.28))
  mesh.add(...halos)
  let lastPour = -1,
    started = 0,
    prevFlow = 0
  const lastTip = new T.Vector3(),
    lastHit = new T.Vector3()
  function update(time, tip, hit, flow) {
    const flight = 0.159
    if (flow > 0) {
      if (!prevFlow) started = time
      lastTip.copy(tip)
      lastHit.copy(hit)
      lastPour = time
    }
    prevFlow = flow
    const from = (time - lastPour) / flight
    const to = Math.min(1, (time - started) / flight + 0.08)
    mesh.visible = from >= 0 && from < to && time > 0
    if (!mesh.visible) return
    // Once the spout has closed the last iron keeps falling at the old
    // location, even when the player moves the vessel to a new mold.
    if (!flow) {
      tip = lastTip
      hit = lastHit
      flow = 1 - from * 0.77
    }
    material.uniforms.time.value = time
    for (let i = 0; i <= steps; i++) {
      const f = from + ((to - from) * i) / steps,
        gravity = 0.16 * f + 0.84 * f * f
      const phase = 32 * time - 10 * f
      const x = T.MathUtils.lerp(tip.x, hit.x, f) + 0.002 * Math.sin(phase) * f
      const y = T.MathUtils.lerp(tip.y + 0.006, hit.y - 0.008, gravity)
      const z = T.MathUtils.lerp(tip.z, hit.z, f) + 0.002 * Math.sin(phase * 0.65) * f
      const r = (0.0255 / Math.sqrt(1 + 2.9 * f)) * (1 + 0.065 * Math.sin(phase)) * Math.sqrt(flow)
      for (let j = 0; j <= sides; j++) {
        const a = (2 * Math.PI * j) / sides
        pos.setXYZ(i * (sides + 1) + j, x + r * Math.cos(a), y, z + r * Math.sin(a))
      }
      if (i % 5 === 0) {
        const h = halos[i / 5]
        h.position.set(x, y + 0.006, z + 0.019)
        h.material.opacity = flow * 0.26
      }
    }
    pos.needsUpdate = true
  }
  return {
    mesh,
    update,
    reset() {
      lastPour = -1
      prevFlow = 0
    },
  }
}
