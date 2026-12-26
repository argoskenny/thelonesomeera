import * as T from 'three'
import { createGallery } from './gallery.js'
import { createBank } from './bank.js'
import { createBridges } from './bridges.js'
import { createHarbor } from './harbor.js'
import { createRider } from './rider.js'
import { createTrack } from './track.js'
import { createObjects } from './objects.js'
import { createTraffic } from './traffic-models.js'
import { createLight } from './skyline.js'
import { useSharedMaterials } from '../../_shared/materials.mjs'
import { effects, composite } from './fx.js'
import { clamp, frame } from './course.js'

export async function createWorld(canvas, course, lite = false) {
  const night = course.stage === 'night'
  const sunset = course.stage === 'sunset'
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance', alpha: false })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = night ? 1.05 : .94
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(62, 1, .07, 5500)
  let environment
  useSharedMaterials(T.DefaultLoadingManager)
  const track = createTrack(scene, course)
  if (sunset) {
    const { createSunsetWorld } = await import('./sunset-world.js')
    environment = await createSunsetWorld(scene, renderer, course, camera, lite)
  } else if (night) {
    const { createNightWorld } = await import('./night-world.js')
    environment = createNightWorld(scene, renderer, course, camera)
  } else {
    const ready = createLight(scene, renderer, course.crossings)
    const bank = createBank(scene, course.clearance, course.crossings, lite)
    const bridges = createBridges(scene, course.crossings)
    const gallery = createGallery(scene, course)
    const harbor = createHarbor(scene, course)
    const [light] = await Promise.all([ready, bank.ready])
    environment = ({ p, f }, r) => {
      light(p, f, r.time)
      bank(p.z, r.time, f.z)
      bridges(p.z, r.time)
      gallery(p.z)
      harbor(p.z, r.time)
    }
  }
  const rider = createRider()
  scene.add(rider.root)
  const objects = createObjects(scene, course)
  const traffic = createTraffic(scene, course)
  const fx = effects(scene, rider.root, camera)
  // Keep the baked contact shadows and the same physics on both presets.
  if (lite) renderer.shadowMap.enabled = false
  const draw = composite(renderer, camera, night || sunset, lite)
  await track.ready
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let scale = 1, width = 0, height = 0, budget = 0, frames = 0
  let lastD = -1, lookX = 0, zoom = 0, pitch = 0, flight = 0
  const pose = frame(), future = frame(), guide = frame()
  const target = new T.Vector3(), offset = new T.Vector3(), normal = new T.Vector3()
  const render = (r, dt, countdown = 0, results = null) => {
    const snap = lastD < 0 || r.d < lastD || r.d - lastD > Math.max(15, (r.warp ? 310 : 180) * dt) || !r.time
    lastD = r.d
    const reduced = motion.matches
    const damp = (a, b, k) => snap ? b : T.MathUtils.damp(a, b, k, dt)
    if (width !== innerWidth || height !== innerHeight) {
      width = innerWidth
      height = innerHeight
      camera.aspect = width / height
      renderer.setPixelRatio(Math.min(devicePixelRatio, lite ? 1 : 1.6, Math.sqrt((lite ? 480000 : 1960000) / width / height)) * scale)
      renderer.setSize(width, height, false)
    }

    course.ridingFrame(r.d, r.alt, r.x, pose)
    course.ridingFrame(r.d + 3, r.alt, r.x, guide)
    course.ridingFrame(r.d + 13, r.alt, r.x, future)
    const bike = rider.root
    bike.position.copy(pose.p).addScaledVector(pose.right, r.x).addScaledVector(pose.up, Math.max(0, r.air) + .015)
    bike.quaternion.copy(pose.q)
    const section = course.find(r.d)
    const takeoff = section.kind === 'lip' ? clamp(1 - (section.end - r.d) / (section.main.size * .2), 0, 1) : 0
    flight = damp(flight, r.launch ? 1 : takeoff, 8)
    pitch = damp(pitch, r.air ? clamp(r.dy * .013, -.225, .27) : takeoff * .25, 16)
    // Level the wheels progressively before contact.
    const level = r.dy < 0 ? T.MathUtils.smoothstep(r.air, 0, r.launch ? 6 : .65) : 1
    const tilt = r.air || takeoff ? pitch * level : 0
    bike.rotateX(tilt)
    rider.update(dt, r)

    // Filter offsets in the moving road frame. Filtering world-space positions
    // can cut through the track as the rider inverts or exits a steep ramp.
    lookX = damp(lookX, r.x, 10)
    // Anchor both the eye and target to the interpolated bike. Only the
    // framing varies with jump height, so vertical speed cannot create lag.
    const rise = r.launch ? .95 * T.MathUtils.smoothstep(r.air, 0, 11)
      : .54 * T.MathUtils.smoothstep(r.air, 0, 1.9)
    const air = r.air - rise
    const pass = section.label || section.landing
    const side = pass === 'mouth' || pass === 'ravine' || pass === 'portalJump'
      || pass === 'cove' || pass === 'islandJump' ? -1 : 1
    const arc = reduced ? 0 : flight * Math.min(1, r.air / 18)
    const swing = side * arc * (camera.aspect < .85 ? .68 : 1)
    zoom = damp(zoom, Math.min(1.68, r.speed / 114), 6)
    const bump = reduced || r.air ? 0 : .035 * Math.sin(57 * r.time) * r.flash
    camera.fov = (camera.aspect < .85 ? 70 : 55) + (reduced ? 5 : zoom * 11 + r.boost * 8)
    const distance = (camera.aspect < .85 ? 4.24 : 4.02) - .09 * zoom + .46 * flight
    const h = 1.59 + .44 * zoom + air + bump + flight * .57
    camera.position.copy(pose.p).addScaledVector(pose.right, .33 * r.x + .67 * lookX - r.lean * .39 + swing * 1.64)
      .addScaledVector(pose.up, h).addScaledVector(pose.f, -distance)
    normal.copy(pose.up).lerp(guide.up, .38).normalize()
    camera.up.copy(normal)
    // Look through a corner without losing the rider from the lower third.
    offset.subVectors(future.p, pose.p)
    const pitchAhead = clamp(offset.dot(pose.up), -1.7, 2)
    target.copy(pose.p).addScaledVector(pose.f, 7.5)
      .addScaledVector(pose.right, r.x * .92 + .77 * offset.dot(pose.right) - swing * 2.32)
      .addScaledVector(pose.up, 1.12 + air + pitchAhead * .45 + tilt * 1.65 - flight * .52)
    // Reveal the spire above the right-hand shopfronts before the first
    // ascent. Translate the eye with the target to keep the bike framed.
    if (night && !reduced && r.d < 650) {
      const reveal = T.MathUtils.smoothstep(r.d, 100, 296) * (1 - T.MathUtils.smoothstep(r.d, 495, 650))
      camera.position.y -= reveal * .44
      target.y += reveal * .76
    }
    // The start-line sweep settles into chase position before the clock runs.
    if (countdown > .32 && !reduced) {
      const intro = T.MathUtils.smootherstep(countdown, .32, 2.5)
      // Open on the station facade before turning down the start straight.
      const angle = intro * (sunset ? .32 : camera.aspect < .85 ? .87 : 1.48)
      const radius = distance - intro * (camera.aspect < .85 ? .48 : sunset ? .74 : 1.34)
      camera.position.set(Math.sin(angle) * radius, h - .58 * intro, Math.cos(angle) * radius).add(pose.p)
      target.lerp(bike.position.clone().addScaledVector(pose.up, .96), 1 - (1 - intro) ** 6)
    }
    if (results) {
      // A gentle lens shift leaves space for the score card. Cap the field
      // of view on narrow phones even if the card covers part of the bike.
      const t = r.rollTime
      const blend = reduced ? 1 : T.MathUtils.smootherstep(t, 0, 1.35)
      const angle = reduced ? 1.18 : t * Math.PI / 8
      const above = width / height < 1.14
      const space = above ? (height - results.offsetHeight) / 2 : (width - results.offsetWidth) / 2
      const radius = 3.75
      const span = clamp(2.36 * height / Math.max(60, space), 3.48, above ? 8.1 : 5.3)
      const fov = T.MathUtils.radToDeg(2 * Math.atan(span / (2 * radius)))
      camera.fov = T.MathUtils.lerp(camera.fov, fov, blend)
      const shift = Math.min(above ? .334 : .36, .5 - space / (2 * (above ? height : width)))
      camera.setViewOffset(width, height, above ? 0 : blend * width * shift,
        above ? blend * height * shift : 0, width, height)
      offset.copy(bike.position).addScaledVector(pose.up, .83)
      target.lerp(offset, blend)
      offset.addScaledVector(pose.f, -radius * Math.cos(angle))
        .addScaledVector(pose.right, radius * Math.sin(angle))
        .addScaledVector(pose.up, .57 + .28 * Math.cos(angle * 2))
      camera.position.lerp(offset, blend)
    } else {
      if (camera.view?.enabled) camera.clearViewOffset()
      camera.updateProjectionMatrix()
    }
    camera.lookAt(target)
    camera.rotateZ((reduced ? 0 : .042) * r.lean)
    environment(pose, r)
    track(pose.p, r.scroll)
    objects(r)
    traffic(r, dt)
    fx(r, pose, reduced)
    draw(scene, r, reduced)
    // Slow hysteresis keeps resolution changes out of brief upload spikes.
    if (dt > 0 && (lite || dt < .15) && !snap) {
      frames++
      budget += dt
      if (frames >= (lite ? 45 : 90)) {
        const avg = budget / frames
        const next = avg > .021 ? Math.max(lite ? .72 : .62, scale - .1) : avg < .015 ? Math.min(1, scale + .06) : scale
        if (next !== scale) width = 0
        scale = next
        frames = budget = 0
      }
    }
  }
  // Switching on the title screen keeps the canvas, but only one course's
  // meshes, shadow maps and post-processing buffers should occupy the GPU.
  render.dispose = () => {
    const resources = new Set([scene.environment, scene.background, ...traffic.jerseys])
    scene.traverse(obj => {
      if (obj.isInstancedMesh) resources.add(obj)
      if (obj.shadow) obj.shadow.dispose()
      if (obj.geometry) resources.add(obj.geometry)
      if (!obj.material) return
      for (const mat of [obj.material].flat()) {
        if (resources.has(mat)) continue
        resources.add(mat)
        for (const t of Object.values(mat)) if (t?.isTexture) resources.add(t)
        for (const u of Object.values(mat.uniforms || {})) if (u.value?.isTexture) resources.add(u.value)
      }
    })
    for (const resource of resources) resource?.dispose?.()
    track.dispose()
    draw.dispose()
    renderer.dispose()
    renderer.resetState()
  }
  return render
}
