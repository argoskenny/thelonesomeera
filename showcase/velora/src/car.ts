import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { createWheel } from './wheels'
import { createDrive } from './drive'
import { createBattery } from './battery'
import { createReduction } from './reduction'
import { createDamper } from './suspension'
import { createLift } from './wing'
import { cue, mechanisms, type Inspection, type Mechanism } from './sections'
import type { Target } from './targets'

const smooth = T.MathUtils.smoothstep
export async function loadScene(renderer: T.WebGLRenderer, onLoad: (percent: number) => void) {
  const ktx = new KTX2Loader().setWorkerLimit(1).detectSupport(renderer)
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx)
  const parts = [0, 0, 0]
  const report = (i: number, v: number) => {
    parts[i] = Math.max(parts[i], v)
    onLoad(48 * parts[0] + 32 * parts[1] + 8 * parts[2])
  }
  const progress = (i: number) => (e: ProgressEvent) => {
    if (e.total) report(i, 0.86 * Math.min(1, e.loaded / e.total))
  }
  const [car, env] = await Promise.all([
    loader.loadAsync('./aera.glb', progress(0)).then((v) => {
      report(0, 1)
      return v
    }),
    new HDRLoader().loadAsync('./studio.hdr', progress(1)).then((v) => {
      report(1, 1)
      return v
    }),
    ktx.init().then(() => report(2, 1)),
  ])
  ktx.dispose()
  env.mapping = T.EquirectangularReflectionMapping
  return { body: car.scene, env }
}

function surface(type: 'mesh' | 'twill' | 'metal') {
  const size = 128
  const bytes = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = (i % 16) - 8,
        y = (j % 16) - 8
      const a = Math.floor(i / 16),
        b = Math.floor(j / 16)
      let f = 0
      if (type === 'mesh') {
        const u = ((x + (b % 2) * 8 + 16) % 16) - 8
        f = Math.abs(u) < 6 && Math.abs(y) + Math.abs(u) * 0.53 < 7 ? 8 : 98
      } else if (type === 'twill') {
        const k = (a + b) % 4 < 2 ? x : y
        f = (127 + Math.cos(k * 0.31) * 58 + Math.cos(k * 3.14) * 31) * ((a + b) % 4 < 2 ? 1 : 0.68)
      } else {
        f = 127 + Math.random() * 125
      }
      bytes.set([f, f, f, 255], 4 * (j * size + i))
    }
  const map = new T.DataTexture(bytes, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.setScalar(type === 'mesh' ? 9 : type === 'metal' ? 15 : 26)
  map.anisotropy = 4
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return map
}

function flare() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [n, v] of [
    [0, 1],
    [0.09, 0.65],
    [0.29, 0.23],
    [0.6, 0.062],
    [1, 0],
  ])
    gradient.addColorStop(n, 'rgba(255,255,255,' + v + ')')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(c)
}

export function buildCar(body: T.Group) {
  const group = new T.Group(),
    drive = createDrive()
  const twill = surface('twill'),
    micro = surface('metal'),
    grille = surface('mesh')
  const paint = new T.MeshPhysicalMaterial({
    color: 0x918b85,
    metalness: 0.91,
    roughness: 0.247,
    clearcoat: 0.82,
    clearcoatRoughness: 0.074,
    bumpMap: micro,
    bumpScale: 0.00059,
    side: T.DoubleSide,
  })
  const glass = new T.MeshPhysicalMaterial({
    color: 0x06090d,
    metalness: 0.89,
    roughness: 0.058,
    clearcoat: 0.16,
    clearcoatRoughness: 0.049,
    transparent: true,
    opacity: 0.907,
    side: T.FrontSide,
  })
  const carbon = new T.MeshPhysicalMaterial({
    color: 0x212126,
    roughness: 0.36,
    metalness: 0.49,
    clearcoat: 0.2,
    clearcoatRoughness: 0.192,
    map: twill,
    bumpMap: twill,
    bumpScale: 0.00067,
    side: T.DoubleSide,
  })
  const led = new T.MeshBasicMaterial({ color: 0xddeeff, side: T.DoubleSide, toneMapped: false })
  const beam = led.clone(),
    tail = led.clone()
  const finishes: Record<string, T.Material> = {
    Shell: paint,
    Crystal: glass,
    Carbon: carbon,
    Wing: carbon.clone(),
    Mesh: new T.MeshStandardMaterial({
      map: grille,
      bumpMap: grille,
      bumpScale: 0.003,
      color: 0x292729,
      roughness: 0.48,
      metalness: 0.32,
      side: T.DoubleSide,
    }),
    Lens: new T.MeshPhysicalMaterial({
      color: 0x020204,
      roughness: 0.29,
      metalness: 0.85,
      clearcoat: 0.1,
      side: T.DoubleSide,
    }),
    Undertray: new T.MeshStandardMaterial({ color: 0x101015, roughness: 0.67, side: T.DoubleSide }),
    Chrome: new T.MeshStandardMaterial({
      color: 0xefede7,
      roughness: 0.16,
      metalness: 0.92,
      side: T.DoubleSide,
    }),
    Instrument: new T.MeshStandardMaterial({ color: 0x19191c, roughness: 0.43 }),
    Gasket: new T.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.55, side: T.DoubleSide }),
    LED: led,
    Beam: beam,
    Tail: tail,
  }

  // Additional moving silk on top of the GGX environment, reflected in world space.
  const sweep = { value: 0 },
    speed = { value: 0 },
    tint = { value: new T.Color() },
    ignition = { value: 0 }
  for (const mat of [paint, glass]) {
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { sweep, speed, tint })
      shader.fragmentShader =
        (mat === glass ? '#define CANOPY\n' : '') +
        'uniform float sweep,speed; uniform vec3 tint;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        vec3 N=inverseTransformDirection(normal,viewMatrix);
        vec3 V=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
        vec3 R=reflect(-V,N);
        vec3 P=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;
        float fres=pow(1.-clamp(dot(V,N),.0,1.),3.);
        float band=abs(R.y-.39-.27*R.x-.16*R.z-.27*sin(sweep*.49+P.z*.56));
        float ledLine=pow(max(0.,cos(R.x*2.+P.z*.88+sweep*4.)),8.);
        outgoingLight+=tint*(exp(-band*22.)*.2+exp(-band*190.)*1.83)*(.046+fres*.6+metalnessFactor*.34);
        outgoingLight*=tint*mix(1.,.41+ledLine*.83,speed);
        outgoingLight+=speed*(.17+fres)*vec3(1.,.13,.031)*exp(-abs(R.y-.08)*42.);
        #ifdef CANOPY
          outgoingLight=outgoingLight*.039+vec3(.34,.318,.304)*exp(-abs(R.x-.29+.08*R.z)*111.);
        #else
          float height=abs(P.y);
          outgoingLight*=smoothstep(-.23,.45,height);
          float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
          outgoingLight*=.914+.11*grain;
          outgoingLight+=tint*pow(abs(dot(R,normalize(vec3(.48,1.,.03)))),160.)*.58;
        #endif
        #include <opaque_fragment>`,
        )
    }
  }
  glass.customProgramCacheKey = () => 'canopy'
  led.onBeforeCompile = (shader) => {
    shader.uniforms.ignition = ignition
    shader.vertexShader =
      'varying float lampX;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nlampX=abs((modelMatrix*vec4(transformed,1.)).x);',
      )
    shader.fragmentShader =
      'varying float lampX; uniform float ignition;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      outgoingLight*=1.-smoothstep(ignition,ignition+.047,lampX);
      #include <opaque_fragment>`,
      )
  }
  const shell: T.Mesh[] = []
  let wing: T.Mesh | undefined
  body.traverse((node) => {
    if (!(node instanceof T.Mesh)) return
    const original = node.material as T.MeshStandardMaterial
    if (finishes[original.name]) {
      node.material = finishes[original.name]
      if (original.name === 'Wing') wing = node
      original.dispose()
    } else {
      original.side = T.DoubleSide
      if (original.name.includes('Interior 3')) original.color.set(0x884321)
      if (original.name === 'Hardware') original.color.set(0x505053)
    }
    shell.push(node)
  })
  const ghost = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.064,
    color: 0x88aabb,
    depthWrite: false,
    wireframe: true,
  })
  // A moving section plane uncovers the powertrain progressively. Beyond
  // that plane, render only the exterior's wireframe at the original scale.
  const section = new T.Plane(new T.Vector3(0, 0, 1), 3)
  const reverse = section.clone().negate()
  ghost.clippingPlanes = [reverse]
  const outlines: T.Mesh[] = []
  for (const m of shell) {
    if (Array.isArray(m.material)) continue
    m.material.clippingPlanes = [section]
    if (m.material !== paint && m.material !== glass) continue
    const outline = new T.Mesh(m.geometry, ghost)
    outline.visible = false
    m.parent!.add(outline)
    outlines.push(outline)
  }
  const wheels = [1, -1].flatMap((z) =>
    [1, -1].map((x) => {
      const w = createWheel()
      w.root.position.set(x * (z > 0 ? 0.935 : 0.955), 0.391, z * 1.505)
      w.root.rotation.y = (x * Math.PI) / 2
      w.root.scale.set(1.107, 1.107, 0.99)
      group.add(w.root)
      return w
    }),
  )
  const damper = createDamper(),
    battery = createBattery(),
    reduction = createReduction(),
    lift = createLift()
  group.add(body, drive.root, damper.root, battery.root, reduction.root, lift.root)
  const targets: Record<Mechanism, Target[]> = {
    brakes: wheels[0].targets,
    suspension: damper.targets,
    battery: battery.targets,
    motor: drive.targets,
    reduction: reduction.targets,
    wing: lift.targets,
  }
  const glow = flare()
  const spots = [1, -1].flatMap((s) =>
    [true, false].map((front) => {
      const mat = new T.SpriteMaterial({
        map: glow,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        color: front ? 0xc9e5ff : 0xff1b0c,
        toneMapped: false,
      })
      const sprite = new T.Sprite(mat)
      sprite.scale.set(front ? 0.89 : 1.12, front ? 0.3 : 0.37, 1)
      sprite.position.set(s * (front ? 0.594 : 0.617), front ? 0.536 : 0.533, front ? 2.507 : -2.46)
      group.add(sprite)
      return { sprite, front }
    }),
  )
  let wheelDesign = 0,
    rimShift = 0
  const muted = new T.Color(0x25262b)
  const white = new T.Color(0xe4f2ff),
    red = new T.Color(0xff2413)
  const brake = new T.Color(0xff7308),
    paintTo = paint.color.clone()
  const settings = { light: 1, rim: 0, surface: 0, brake: brake.clone(), paint: paintTo }
  let rpm = 0,
    clearDisc = 0,
    clearHub = 0
  function update(
    t: number,
    dt: number,
    p: number,
    entry: number,
    run: number,
    azimuth: number,
    hdr: boolean,
    light: number,
    inspection: Inspection,
  ) {
    const step = 1 - Math.exp(-dt * 6)
    const distance = Math.abs(p - cue(inspection.system))
    const steady = 1 - smooth(distance, 0.016, 0.056)
    const manual = inspection.spread ?? 1
    function pose(index: number) {
      const d = Math.abs(p - cue(index))
      const lift = 1 - smooth(d, 0.017, 0.076)
      const spread = (1 - smooth(d, 0.013, 0.059)) * (index === inspection.system ? manual : 1)
      return { lift, spread }
    }
    const open =
      smooth(p, 1.751, 1.977) * (1 - smooth(p, 2.017, 2.089)) * (inspection.system === 0 ? manual : 1)
    const cut = smooth(p, 2.018, 2.085) * (1 - smooth(p, 2.526, 2.607))
    const focus = steady * inspection.focus
    const clearance = inspection.system === 0 ? smooth(focus, 0.06, 0.63) : 0
    const slide = t === 0 ? 1 : 1 - Math.exp(-dt * 16)
    clearDisc = T.MathUtils.lerp(clearDisc, inspection.part >= 2 ? clearance : 0, slide)
    clearHub = T.MathUtils.lerp(clearHub, inspection.part === 4 ? clearance : 0, slide)
    const spring = pose(1),
      pack = pose(2),
      motor = pose(3),
      gears = pose(4),
      rear = pose(5)
    damper.root.visible = spring.lift > 0
    if (damper.root.visible) {
      damper.root.position.set(0.65, 0.545 + 0.627 * spring.lift, 1.505)
      damper.root.rotation.z = 1.83 - 1.417 * spring.lift
      damper.update(spring.spread)
    }
    battery.root.visible = pack.lift > 0
    if (battery.root.visible) {
      battery.root.position.set(0, 0.204 + 1.328 * pack.lift, 0)
      battery.update(pack.spread)
    }
    drive.root.visible = motor.lift > 0
    if (drive.root.visible) {
      drive.root.position.set(0, 0.39 + 0.968 * motor.lift, -1.505)
      drive.update(motor.spread, t)
    }
    reduction.root.visible = gears.lift > 0
    if (reduction.root.visible) {
      reduction.root.position.set(-0.208, 0.39 + 0.864 * gears.lift, -1.505)
      reduction.update(gears.spread, t)
    }
    const foil =
      smooth(p, 1.01, 1.36) * (1 - smooth(p, 1.44, 1.8)) +
      smooth(p, 2.539, 2.616) * (1 - smooth(p, 2.694, 2.92))
    lift.root.visible = rear.lift > 0
    if (lift.root.visible) lift.update(rear.spread)
    if (wing) wing.position.y = (0.133 * foil + 0.498 * rear.spread) / (wing.parent?.scale.y || 1)
    section.constant = 3 - 6 * cut
    reverse.constant = -section.constant
    for (const outline of outlines) outline.visible = cut > 0.001
    ghost.opacity = 0.049 + 0.024 * (1 - cut)
    if (settings.rim !== wheelDesign) {
      wheelDesign = settings.rim
      rimShift = 1
    }
    rimShift = Math.max(0, rimShift - dt * 2.38)
    if (p < 2.65) rpm = 0
    else if (t > 0) rpm -= dt * run * 203
    brake.lerp(settings.brake, step)
    wheels.forEach((w, i) => {
      w.spin.rotation.z = (i % 2 ? 1 : -1) * (rpm + rimShift ** 3 * 0.91)
      w.setBrake(brake)
      w.setRim(wheelDesign)
      w.explode(i === 0 ? open : 0, clearDisc, clearHub)
    })
    ignition.value = 0.243 + smooth(entry, 0, 0.33) * 0.72
    paint.color.lerp(paintTo, step)
    sweep.value = t * 0.21 + p * 1.33 + entry * 3.75
    speed.value = run
    led.color
      .copy(muted)
      .lerp(white, light)
      .multiplyScalar(hdr ? 1 + light * 2.27 : 1)
    beam.color.copy(muted).lerp(white, Math.max(0.014, (light - 0.58) * 1.78) * smooth(entry, 0.12, 0.33))
    tail.color
      .copy(muted)
      .lerp(red, light * 0.94 + 0.06)
      .multiplyScalar(hdr ? 1 + light * 0.74 : 1)
    for (const { sprite, front } of spots) {
      sprite.material.opacity =
        smooth(Math.cos(azimuth) * (front ? 1 : -1), -0.07, 0.75) *
        smooth(entry, 0.09, 0.31) *
        light *
        (front ? 0.59 : 0.63) *
        (1 - cut)
    }
    const active = targets[mechanisms[inspection.system]]
    if (steady > 0 && p > 1.8 && p < 2.7) {
      const subject = [wheels[0].root, damper.root, battery.root, drive.root, reduction.root, lift.root]
      subject[inspection.system].updateMatrixWorld(true)
      for (const point of active) point.update()
    }
    return { cut, open, steady, active }
  }
  return { group, settings, update, tint }
}
