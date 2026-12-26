import * as T from 'three'
import { createBottle, scents } from './bottle'
import { createAir } from './air'
import { garden } from './garden'
import { occlusion } from './botanicals'
import { studio } from './studio'
import { shot } from './shots'
import { lens } from './lens'
import fragmentShader from './backdrop.frag?raw'

const { lerp, smoothstep } = T.MathUtils
const vertexShader = 'varying vec2 uv0; void main(){ uv0=uv; gl_Position=vec4(position.xy,0.,1.); }'

export interface Frame {
  progress: number
  time: number
  intro: number
  zoom: number
  turn: number
  pitch: number
  pointer: T.Vector2
  change: number
  next: number
  from: number
  edition: number
  ml: number
  still: boolean
}

export async function stage(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.autoClear = false
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.04
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.setClearColor(0, 0)
  const mobileGPU = matchMedia('(pointer:coarse)').matches
  const half = renderer.extensions.has('EXT_color_buffer_float')
  const loader = new T.TextureLoader()
  const pictures = ['silk', 'bergamot', 'rose', 'wood', 'botanical'].map((file) =>
    loader.loadAsync(import.meta.env.BASE_URL + 'images/' + file + '.webp'),
  )
  const shadows = occlusion(!mobileGPU)
  const env = studio()
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(20, 1, 0.035, 95)
  scene.environment = env
  const bottle = createBottle(env, !mobileGPU, half)
  // The canvas MSAA does not cover the separate refraction buffer. Only
  // multisample low-density desktop views where the waterline needs it.
  const gl = renderer.getContext() as WebGL2RenderingContext
  const sampleCounts: Int32Array = gl.getInternalformatParameter(
    gl.RENDERBUFFER,
    half ? gl.RGBA16F : gl.RGBA8,
    gl.SAMPLES,
  )
  const mirrorRoot = new T.Group()
  mirrorRoot.add(bottle.root)
  scene.add(mirrorRoot)
  const air = createAir()
  const mirror = new T.WebGLRenderTarget(1, 1, { type: half ? T.HalfFloatType : T.UnsignedByteType })
  const bg = new T.Scene()
  const [silk, citrus, flower, wood, atlas] = await Promise.all(pictures)
  const plants = garden(atlas, env, mobileGPU, half, await shadows)
  const opticsPass = lens(plants.skin, env, mobileGPU, half)
  bottle.uniforms.foreground.value = plants.nearView.plate.texture
  bottle.uniforms.foregroundZ.value = plants.nearView.plate.depthTexture
  bottle.uniforms.background.value = plants.farView.plate.texture
  bottle.uniforms.backgroundZ.value = plants.farView.plate.depthTexture
  bottle.uniforms.botanicalExposure.value = plants.exposure
  bottle.uniforms.toFront.value = plants.nearView.matrix
  bottle.uniforms.toBack.value = plants.farView.matrix
  bottle.uniforms.satin.value = silk
  const uniforms = {
    t: { value: 0 },
    aspect: { value: 1 },
    p: { value: 0 },
    finale: { value: 0 },
    foot: { value: 0 },
    silk: { value: silk },
    citrus: { value: citrus },
    flower: { value: flower },
    wood: { value: wood },
    mirror: { value: mirror.texture },
    sea: { value: 0 },
    tintMix: { value: 0 },
    tint: { value: new T.Color(1, 0.7, 0.41) },
    mobile: { value: 0 },
    offset: { value: new T.Vector2() },
    focus: { value: new T.Vector2() },
  }
  const surface = new T.PlaneGeometry(2, 2)
  const backdrop = new T.Mesh(
    surface,
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      depthFunc: T.AlwaysDepth,
    }),
  )
  backdrop.frustumCulled = false
  bg.add(backdrop)
  const veil = new T.Scene()
  const filter = new T.Mesh(
    surface,
    new T.MeshBasicMaterial({ transparent: true, color: 0, depthTest: false, depthWrite: false }),
  )
  filter.frustumCulled = false
  veil.add(filter)
  const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  screen.position.z = 1
  let w = 0,
    h = 0,
    dpr = 0,
    aspect = 1
  let portrait = false
  let cap = 1
  function resize() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    aspect = w / h
    portrait = aspect <= 0.92
    uniforms.mobile.value = +portrait
    uniforms.aspect.value = camera.aspect = aspect
    const pixelBudget = mobileGPU ? 1.65e6 : 3.7e6
    dpr = Math.min(window.devicePixelRatio, 2, Math.sqrt(pixelBudget / (w * h))) * cap
    renderer.setSize(Math.round(w * dpr), Math.round(h * dpr), false)
    const scale = mobileGPU ? 0.93 : 1.07
    const smooth = !mobileGPU && dpr < 1.4 && w * h * dpr * dpr < 2.2e6 && cap > 0.9
    const aa = smooth && sampleCounts?.includes(4) ? 4 : 0
    if (bottle.target.samples !== aa) {
      bottle.target.dispose()
      bottle.target.samples = aa
    }
    bottle.target.setSize(Math.ceil(w * dpr * scale), Math.ceil(h * dpr * scale))
    mirror.setSize(Math.ceil(w * dpr * 0.55), Math.ceil(h * dpr * 0.55))
    const stillLifeScale = !mobileGPU && dpr < 1.18 && cap > 0.9 ? 1.22 : 1
    plants.plate.setSize(Math.ceil(w * dpr * stillLifeScale), Math.ceil(h * dpr * stillLifeScale))
  }
  resize()

  const point = new T.Vector3(),
    origin = new T.Vector2()
  const center = new T.Vector3()
  const tint = new T.Color(),
    absorption = new T.Vector3()
  const tones = [
    new T.Color(1, 0.69, 0.36),
    new T.Color(1, 0.38, 0.52),
    new T.Color(0.34, 0.78, 1),
    new T.Color(1, 0.53, 0.14),
  ]
  const { root, hardware, uniforms: optics } = bottle
  let last = -1
  let samples = 0,
    slow = 0
  function quality(dt: number) {
    if (dt > 0.12 || dt < 0.001) return
    if (dt > 0.025) slow++
    if (++samples < 90) return
    const next = slow > 36 ? Math.max(0.61, cap - 0.14) : slow < 4 ? Math.min(1, cap + 0.04) : cap
    slow = samples = 0
    if (next !== cap) {
      cap = next
      resize()
    }
  }
  function render(state: Frame) {
    if (w !== canvas.clientWidth || h !== canvas.clientHeight) resize()
    const { pointer, intro, still, time: t, pitch, turn, zoom, progress: p, change } = state
    const m = portrait
    const edition = p < 0.58 ? 0 : state.edition
    const id = 1000 * edition + state.ml
    if (last !== id) {
      bottle.select(edition, state.ml)
      last = id
    }
    const fin = smoothstep(p, 0.865, 0.985)
    const shop = smoothstep(p, 0.628, 0.707) * (1 - fin)
    const reveal = 1 - smoothstep(p, 0.02, 0.15)
    const dark =
      smoothstep(p, 0.33, 0.352) * (1 - smoothstep(p, 0.352, 0.386)) +
      smoothstep(p, 0.605, 0.638) * (1 - smoothstep(p, 0.638, 0.68))
    const wave = Math.sin(t * 0.72)
    const hover = still ? 0 : wave * 0.006
    const cut = p > 0.638 ? change : 0
    const blend = smoothstep(cut, 0.19, 0.76)
    const old = cut ? state.from : edition
    const next = cut ? state.next : edition
    const orientation = (id: number) => [-0.171, -0.215, 0.219, -0.27][id]
    const yawOffset = lerp(orientation(old), orientation(next), blend) + 0.171
    // The shot is selected by destination, including swipes and skipped editions.
    const weight = smoothstep(p, 0.645, 0.712) * (1 - smoothstep(p, 0.85, 0.919))
    const move = shot(next, cut, weight, m)
    const throughLens = move.near > 0.001 || move.rack > 0.001

    const spread = m ? Math.min(0.463, 0.884 * aspect) : Math.min(0.657, aspect * 0.375)
    const finaleHeight = m ? Math.min(0.421, aspect * 0.75) : Math.min(0.594, 0.385 * aspect)
    const item = m ? Math.min(h < 720 ? 0.285 : 0.334, aspect * 0.65) : Math.min(0.628, aspect * 0.431)
    // Keyframes store film height, principal point, pitch/yaw/roll and local focus height.
    // A shifted film gate avoids perspective skew when composing off-centre.
    const frames = [
      [0, spread, 0.5, m ? 0.546 : 0.464, -0.053, -0.142, -0.178, 0],
      [0.106, m ? 0.76 : 1.25, m ? 0.5 : 0.53, 0.625, -0.134, -0.62, 0.112, -1.21],
      [0.149, m ? 0.72 : 0.965, m ? 0.51 : 0.6, 0.51, 0.26, -1.06, 0.097, 0.08],
      [0.188, m ? 0.85 : 1.09, m ? 0.5 : 0.65, m ? 0.46 : 0.49, 0.49, -0.48, -0.13, 0.86],
      [0.256, m ? 1.18 : 1.77, m ? 0.5 : 0.674, m ? 0.517 : 0.477, -0.102, -0.24, -0.205, 1.055],
      [0.299, m ? 1.39 : 2.04, m ? 0.62 : 0.71, 0.46, -0.128, -0.49, -0.147, 1.18],
      [0.352, 2.85, 0.93, 0.62, -0.12, -0.69, 0.04, 1.26],
      [0.625, 0.84, m ? 0.5 : 0.28, 0.48, 0.13, 1.12, 0.27, 0.04],
      [0.715, item, m ? 0.5 : 0.308, m ? 0.252 : 0.457, -0.028, -0.171, 0.0, 0],
      [0.853, item, m ? 0.5 : 0.308, m ? 0.252 : 0.457, -0.028, -0.171, 0.0, 0],
      [0.917, m ? 0.415 : 0.74, 0.52, 0.495, 0.32, -1.31, -0.08, 0],
      [
        0.989,
        finaleHeight,
        m ? 0.5 : 0.69 + 0.032 * (1 - smoothstep(aspect, 1.23, 1.75)),
        m ? 0.56 : 0.48,
        0.038,
        -0.023,
        0,
        0,
      ],
    ]
    let k = 1
    while (k < frames.length - 1 && frames[k][0] < p) k++
    const a = frames[k - 1],
      b = frames[k]
    const f = smoothstep(p, a[0], b[0])
    const track = (i: number) => lerp(a[i], b[i], f)
    const framing = track(1) * (1 + zoom * shop * (m ? 0.92 : 0.155))
    const height = framing * move.dolly
    const spacing = [0, -0.008, -0.03, 0.016]
    const cx = track(2) + (m ? 0 : shop * lerp(spacing[old], spacing[next], blend)),
      cy = track(3) + hover * (1 - fin) + (m ? 0.229 : -0.007) * zoom * shop
    const localTime = still ? 0 : t
    const tilt = track(4) + shop * pitch + pointer.y * 0.079 * (1 - fin)
    const rotation = track(5) + shop * (turn + yawOffset) + pointer.x * 0.19 * (1 - fin)
    const roll = track(6) + hover * 1.25 * reveal
    root.rotation.set(tilt, rotation, roll, 'ZXY')
    root.position.set(0, -track(7), 0).applyQuaternion(root.quaternion)
    // Move the eye on a curved track. Offset in its own film plane after
    // orbiting, retaining parallax between the heel, foil and near branches.
    const distance = 3.585 / (2 * Math.tan(Math.PI / 18) * height)
    camera.rotation.set(-move.elevation, move.orbit, move.bank, 'YXZ')
    camera.position
      .set((-move.x * 3.585) / height, (move.y * 3.585) / height, distance)
      .applyQuaternion(camera.quaternion)
    camera.setViewOffset(w, h, (0.5 - cx) * w, (0.5 - cy) * h, w, h)
    camera.updateMatrixWorld()
    const lift = smoothstep(p, 0.127, 0.26) * (m ? 2.12 : 1.125) * (1 - smoothstep(p, 0.365, 0.595))
    hardware.cap.position.y = lift * 0.95
    hardware.pump.visible = lift > 0.001
    hardware.pump.position.y = -0.046 * smoothstep(p, 0.286, 0.307) * (1 - smoothstep(p, 0.319, 0.345))
    const az = 0.07 * Math.sin(localTime * 0.41) + 0.14 * pointer.x + 0.18 * move.rack
    scene.environmentRotation.y = az
    // Pass through the black studio flag just as the next crown takes over.
    scene.environmentIntensity = 1 - move.rack * 0.82
    optics.studioAngle.value = az / (Math.PI * 2)
    optics.clockTime.value = t
    // A camera dolly must not accelerate the liquid inside a stationary bottle.
    center
      .set((cx - 0.5) * aspect, 0.5 - cy, 0)
      .multiplyScalar(3.585 / framing)
      .add(root.position)
    bottle.liquid.update(t, root.quaternion, center, still)
    optics.sweep.value =
      intro < 1 ? lerp(-2.05, 1.98, intro) : cut ? lerp(-2.2, 2.3, smoothstep(cut, 0.41, 0.89)) : 4
    uniforms.offset.value.copy(pointer)
    uniforms.t.value = t
    uniforms.p.value = p
    uniforms.finale.value = fin
    uniforms.foot.value = finaleHeight * 0.511
    uniforms.focus.value.set(cx, 1 - cy)
    uniforms.sea.value = lerp(+(old === 2), +(next === 2), blend)
    uniforms.tintMix.value = lerp(+!!old, +!!next, blend)
    uniforms.tint.value.copy(tones[old]).lerp(tones[next], blend)
    const a0 = scents[old],
      b0 = scents[next]
    optics.dye.value.setHex(a0.dye).lerp(tint.setHex(b0.dye), blend)
    optics.absorb.value.fromArray(a0.absorb).lerp(absorption.fromArray(b0.absorb), blend)
    optics.bounce.value = lerp(a0.bounce, b0.bounce, blend)
    optics.noir.value = lerp(+(old === 0), +(next === 0), blend)
    optics.decoration.value = plants.compose(
      old,
      next,
      p,
      localTime,
      aspect,
      m,
      rotation,
      tilt,
      cut,
      zoom,
      fin,
      pointer,
      distance,
    )
    plants.photograph(renderer, camera, pointer, h)
    if (fin > 0) {
      mirrorRoot.scale.y = -1
      mirrorRoot.position.y = -3.585
      bottle.interior(renderer, camera)
      renderer.setRenderTarget(mirror)
      renderer.clear()
      plants.mirror(renderer, camera)
      optics.mirrored.value = 1
      renderer.render(scene, camera)
      optics.mirrored.value = 0
      mirrorRoot.scale.y = 1
      mirrorRoot.position.y = 0
    }
    const visible = p < 0.352 || p > 0.638
    if (visible) bottle.interior(renderer, camera)
    renderer.setRenderTarget(null)
    renderer.clear()
    renderer.render(bg, camera)
    if (throughLens) opticsPass.begin(renderer)
    if (visible) renderer.render(scene, camera)
    plants.composite(renderer, camera)
    if (throughLens) {
      opticsPass.expose(renderer, camera, move, next, cut, m)
      renderer.setRenderTarget(null)
      renderer.render(opticsPass.composite, screen)
    }
    const blackout = Math.max(dark, 1 - smoothstep(intro, 0, 0.76))
    if (blackout > 0.001) {
      filter.material.opacity = blackout
      renderer.render(veil, screen)
    }
    point.set(0, 0.62, 0.24)
    hardware.pump.localToWorld(point).project(camera)
    origin.set(point.x, point.y)
    air.update(p, t, aspect, m, origin, uniforms.tint.value, lerp(+(old === 1), +(next === 1), blend), dpr)
    renderer.clearDepth()
    renderer.render(air.scene, air.camera)
  }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    await opticsPass.prime(renderer, camera, screen, scene)
  }
  return { render, quality, resize }
}
