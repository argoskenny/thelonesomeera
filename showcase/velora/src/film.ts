import * as T from 'three'
import { buildCar, loadScene } from './car'
import { cabinModel } from './cabin'
import { makeLens } from './optics'
import { makeStage } from './stage'
import { createAir } from './air'
import { createInspection, cue } from './sections'
import type { Target } from './targets'

const { smoothstep: smooth, lerp, clamp, degToRad: radians } = T.MathUtils
// chapter, azimuth, elevation, frame width (m), focus xyz, screen centre xy, vertical FOV
const track = [
  [-1, 24, 8, 1.34, 0.56, 0.527, 2.42, 0.52, 0.5, 34],
  [0, 46, 4.6, 5.65, 0, 0.51, 0.03, 0.525, 0.555, 24],
  [0.48, 22, 2, 4.94, 0, 0.54, 0.25, 0.55, 0.563, 24],
  [1, 89, 5, 7.21, 0, 0.53, 0, 0.5, 0.57, 20],
  [1.39, 122, 63, 8.99, 0, 0.48, 0, 0.5, 0.5, 24],
  [1.67, 83, 16, 3.87, 0.86, 0.46, 1.17, 0.48, 0.535, 29],
  [1.82, 108, 9, 1.93, 1.064, 0.401, 1.505, 0.52, 0.545, 31],
  [cue(0), 135, 13, 2.94, 1.53, 0.407, 1.5, 0.66, 0.47, 26],
  [2.063, 75, 27, 3.1, 0.73, 0.65, 1.41, 0.62, 0.49, 28],
  [cue(1), 19, 8, 1.83, 0.688, 1.184, 1.505, 0.652, 0.46, 24],
  [2.19, 56, 31, 4.63, 0.39, 0.83, 0.63, 0.6, 0.51, 27],
  [cue(2), 32, 17, 5.52, 0, 1.59, 0, 0.658, 0.48, 22],
  [2.315, 65, 32, 4.22, 0.18, 0.68, -1.045, 0.62, 0.51, 27],
  [cue(3), 31, 14, 3.38, 0.24, 1.362, -1.505, 0.644, 0.46, 25],
  [2.44, 59, 26, 2.8, -0.053, 0.815, -1.505, 0.61, 0.49, 27],
  [cue(4), 34, 14, 1.59, -0.129, 1.251, -1.505, 0.64, 0.46, 23],
  [2.562, 102, 21, 3.8, -0.064, 0.72, -1.697, 0.62, 0.52, 26],
  [cue(5), 151, 13, 3.97, 0, 1.08, -2.1, 0.65, 0.46, 26],
  [2.84, 181, 5, 5.54, 0, 0.48, -0.05, 0.5, 0.56, 42],
  [3, 149, 6, 6.46, 0, 0.42, -0.12, 0.5, 0.58, 38],
  [3.33, 94, 7, 7.52, 0, 0.44, 0, 0.5, 0.56, 34],
  [3.6, 37, 4, 6.68, 0, 0.5, 0.05, 0.51, 0.57, 32],
  [4, 52, 9, 7.05, 0, 0.51, 0, 0.521, 0.447, 23],
  [4.55, 119, 18, 6.8, 0, 0.59, 0, 0.5, 0.53, 22],
  [5, 180, 3, 4.55, 0, 0.5, 0, 0.5, 0.604, 20],
]
function sample(progress: number) {
  let i = 0
  while (i < track.length - 2 && track[i + 1][0] < progress) ++i
  const a = track[i],
    b = track[i + 1]
  const x = smooth(progress, a[0], b[0])
  return a.map((v, j) => lerp(v, b[j], x))
}

export async function createFilm(canvas: HTMLCanvasElement, loading: (v: number) => void) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.autoClear = false
  renderer.localClippingEnabled = true
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(21, 1, 0.028, 125)
  const stage = makeStage(camera)
  const { body, env } = await loadScene(renderer, loading)
  scene.environment = env
  // Keep the cabin's transforms independent of the cutaway and turntable.
  // Both views share the packed vertex data, occlusion atlas and HDR map.
  const shell = body.clone()
  let seats: ReturnType<typeof cabinModel> | undefined
  const cabin = () => (seats ??= cabinModel(shell, env))
  const car = buildCar(body),
    air = createAir()
  const key = new T.DirectionalLight(0xfff4e9, 1.11)
  key.position.set(4, 6, 3)
  const rim = new T.DirectionalLight(0xdbeaff, 1.55)
  rim.position.set(-3, 2, -4)
  scene.add(car.group, air.root, key, rim)
  const u = stage.uniforms
  const portrait = () => innerWidth / innerHeight < 0.93
  const aim = new T.Vector3()
  const temp = new T.Vector3()
  const orbit = { x: 0, y: 0, zoom: 1 }
  const view = { ...orbit }
  const pointer = new T.Vector2(),
    offset = new T.Vector2()
  const small = matchMedia('(any-pointer: coarse)').matches
  const lens = !small && renderer.extensions.has('EXT_color_buffer_float') ? makeLens(renderer, camera) : null
  let quality = 1
  function resize() {
    const w = innerWidth,
      h = innerHeight
    camera.aspect = u.ratio.value = w / h
    const cap = Math.sqrt((small ? 1520000 : 2850000) / (w * h))
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.9 : 1.6, cap) * quality)
    renderer.setSize(w, h, false)
    if (quality > 0.75) lens?.resize()
    const mw = Math.round(Math.min(w, small ? 428 : 768) * quality)
    stage.mirror.setSize(mw, Math.round((mw * h) / w))
  }
  resize()
  window.addEventListener('resize', resize)
  const colors = [
    new T.Color(1, 0.991, 0.975),
    new T.Color(0.569, 0.815, 1.3),
    new T.Color(1.36, 0.779, 0.487),
  ]
  let elapsed = 0,
    samples = 0,
    previous = 0
  const inspection = createInspection()
  const detail = new T.Vector3()
  const stacked = matchMedia('(max-aspect-ratio:1/1)')
  let detailWidth = 1
  let detailYaw = 0,
    detailPitch = 0
  let active: Target[] = []
  function sampleRate(dt: number) {
    elapsed += dt
    samples++
    if (elapsed > 2.4) {
      const fps = samples / elapsed
      const newQuality = clamp(quality + (fps < 42 ? -0.13 : fps > 57 ? 0.06 : 0), 0.57, 1)
      if (Math.abs(quality - newQuality) > 0.01) {
        quality = newQuality
        resize()
      }
      elapsed = 0
      samples = 0
    }
  }
  function renderCabin(dt: number, blend: number) {
    sampleRate(dt)
    cabin().render(renderer, dt, blend)
  }
  function render(dt: number, t: number, p: number, entry: number) {
    sampleRate(dt)
    const intro = Math.min(entry, 1)
    const run = smooth(p, 2.645, 2.85) * (1 - smooth(p, 3.49, 3.84))
    const inStudio = smooth(p, 3.64, 3.94)
    const config = inStudio * (1 - smooth(p, 4.01, 4.52))
    offset.lerp(pointer, 1 - Math.exp(-dt * 4))
    let [, yaw, pitch, width, x, y, z, cx, cy, fov] = sample(intro < 1 ? intro - 1 : p)
    for (const axis of ['x', 'y', 'zoom'] as const)
      view[axis] = lerp(view[axis], orbit[axis], 1 - Math.exp(-dt * 14))
    // Keep the exit move short even after several full turns on the turntable.
    if (config === 1 && Math.abs(view.x) > 180) {
      const turns = Math.round(view.x / 360) * 360
      orbit.x -= turns
      view.x -= turns
    }
    const show = smooth(p, 1.82, 1.978) * (1 - smooth(p, 2.639, 2.745))
    const parallax = 1 - config - show
    yaw += offset.x * 1.36 * parallax + config * view.x + Math.sin(t * 2.07) * run * 1.81
    pitch = clamp(
      pitch - offset.y * parallax * 0.84 + config * view.y + run * 0.45 * Math.sin(t * 3.75),
      0.2,
      84,
    )
    const compact = portrait(),
      aspect = camera.aspect
    if (compact) {
      const hero = (1 - smooth(p, 0.05, 0.86)) * smooth(intro, 0.53, 1)
      const aft = smooth(p, 4.49, 5)
      const chase = smooth(p, 2.67, 2.94) * (1 - smooth(p, 3.13, 3.5))
      yaw -= hero * 22
      pitch += hero * 9 + chase * 5
      width *= 0.948 - hero * 0.161 - aft * 0.226 - chase * 0.116
      cx = lerp(0.493, cx, 0.55) + hero * 0.041
      cy = lerp(0.507, cy, 0.26) + aft * 0.057 - config * 0.052
      fov = lerp(fov, 48, smooth(1 / aspect, 0.95, 2))
    }
    const light = lerp(1, car.settings.light, inStudio)
    const pose = car.update(t, dt, p, entry, run, radians(yaw), !!lens && quality > 0.75, light, inspection)
    active = pose.active
    const { open, cut, steady } = pose
    const focus = steady * inspection.focus
    if (show > 0) {
      const target = active[inspection.part]
      const rate = focus < 0.01 || t === 0 ? 1 : 1 - Math.exp(-dt * 9)
      detail.lerp(target.position, rate)
      detailWidth = lerp(detailWidth, target.width, rate)
      const closed = (1 - (inspection.spread ?? 1)) * steady
      if (inspection.system === 0) x -= 0.58 * closed
      if (inspection.system === 3) x -= 0.24 * closed
      if (inspection.system === 4) x -= 0.079 * closed
      if (inspection.system === 5) y -= 0.409 * closed
      const fitClosed = [0.97, 0.66, 0.87, 0.71, 0.63, 1][inspection.system]
      width = lerp(width * lerp(1, fitClosed, closed), detailWidth, focus)
      x = lerp(x, detail.x, focus)
      y = lerp(y, detail.y, focus)
      z = lerp(z, detail.z, focus)
      const angles = [[143, 107, 112, 111, 117][inspection.part], 27, 33, 55, 45, 160]
      const elevations = [inspection.part === 0 ? 26 : 11, 11, 22, 12, 11, 12]
      detailYaw = lerp(detailYaw, angles[inspection.system], rate)
      detailPitch = lerp(detailPitch, elevations[inspection.system], rate)
      yaw = lerp(yaw, detailYaw, focus) + steady * inspection.yaw
      pitch = clamp(lerp(pitch, detailPitch, focus) + steady * inspection.pitch, 1, 68)
      if (stacked.matches) {
        // A separate upper viewport leaves the component notes readable below.
        cx = lerp(cx, 0.49, show)
        cy = lerp(cy, 0.292, show)
        const fit = [0.71, 0.71, 0.624, 0.687, 0.724, 0.72][inspection.system]
        width *= lerp(1, lerp(fit, 0.83, focus) * Math.max(1, aspect * 1.83), show)
        fov = lerp(fov, 35, show)
      } else {
        width *= 1 + smooth(aspect, 1.8, 2.2) * 0.065 * show
      }
    }
    const theta = radians(yaw),
      phi = radians(pitch)
    width *= 1 + config * (view.zoom - 1)
    camera.fov = fov
    // Leave clearance for the bottom controls on landscape phones.
    const lowScreen = 1 - smooth(innerHeight, 440, 700)
    const frameAspect = Math.min(aspect, 1.97 - lowScreen * (0.39 * smooth(p, 4.5, 5)))
    const distance = Math.max(config * 3.44, width / (2 * Math.tan(radians(fov) / 2) * frameAspect))
    aim.set(x, y, z)
    camera.position
      .set(Math.sin(theta) * Math.cos(phi), Math.sin(phi), Math.cos(theta) * Math.cos(phi))
      .multiplyScalar(distance)
      .add(aim)
    camera.lookAt(aim)
    camera.updateProjectionMatrix()
    const elements = camera.projectionMatrix.elements
    elements[8] = 1 - 2 * cx
    elements[9] = 2 * cy - 1
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()
    const reveal = smooth(entry, 0.066, 0.925)
    const envSetting = car.settings.surface
    const k = 1 - Math.exp(-dt * 4)
    u.atmosphere.value = lerp(u.atmosphere.value, envSetting === 1 ? inStudio : 0, k)
    u.sunset.value = lerp(u.sunset.value, envSetting === 2 ? inStudio : 0, k)
    u.speed.value = run
    u.clockTime.value = t
    u.scroll.value = p
    u.technical.value = cut
    u.wordAlpha.value = smooth(entry, 0.68, 1) * (1 - smooth(p, 0.025, 0.41))
    u.reveal.value = reveal
    u.lights.value = light
    u.lift.value = smooth(pitch, 9, 31)
    car.tint.value.lerp(colors[inStudio > 0.5 ? envSetting : 0], k)
    scene.environmentIntensity = (0.01 + reveal * 0.83) * (1 + u.atmosphere.value * 0.91 - 0.24 * run)
    key.intensity =
      (0.53 + open * 0.96 + cut * 0.82 + run * 0.53 * Math.cos(t * 17) + u.atmosphere.value * 0.5) * reveal
    key.color.copy(car.tint.value)
    rim.intensity = 1.05 * reveal
    scene.environmentRotation.y =
      0.29 +
      0.125 * Math.sin(t * 0.238) +
      p * 0.72 +
      (1 - reveal) * 1.49 +
      run * Math.sin(t * 4.21) * 0.4 +
      u.sunset.value * 0.51
    renderer.toneMappingExposure = 0.43 + reveal * 0.31
    const reflect = quality > 0.75 || Math.abs(previous - p) > 0.01 || samples % 2 === 0
    if (reflect && camera.position.y > 0 && cut < 0.65) {
      renderer.setRenderTarget(stage.mirror)
      renderer.setClearColor(0, 0)
      renderer.clear()
      car.group.scale.y = -1
      air.root.visible = false
      renderer.render(scene, camera)
      car.group.scale.y = 1
      renderer.setRenderTarget(null)
      previous = p
    }
    air.update(smooth(p, 0.47, 0.89) * (1 - smooth(p, 1.41, 1.7)), t)
    const optics = quality > 0.75 && lens
    if (optics) renderer.setRenderTarget(optics.frame)
    renderer.clear()
    renderer.render(stage.world, stage.screen)
    renderer.render(scene, camera)
    if (optics)
      optics.finish(distance, Math.max(0, (1 - intro) * 5 + cut * 0.36 + open * 0.64 + focus * 1.24), run)
    return steady
  }
  function project(i: number) {
    const { position, dock } = active[i]
    temp.copy(position).project(camera)
    const x = ((temp.x + 1) * innerWidth) / 2,
      y = ((1 - temp.y) * innerHeight) / 2
    if (dock) temp.setFromMatrixPosition(dock.matrixWorld).project(camera)
    return [x, y, ((temp.x + 1) * innerWidth) / 2, ((1 - temp.y) * innerHeight) / 2]
  }
  loading(91)
  await renderer.compileAsync(scene, camera)
  loading(96)
  render(0.016, 0, 0, 0.01)
  return { render, renderCabin, cabin, project, inspection, orbit, pointer, settings: car.settings }
}
