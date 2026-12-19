import * as T from 'three'
import { makeLadle } from './ladle.js'
import { makeLine } from './molds.js'
import { makeSparks } from './sparks.js'
import { makeSpills } from './spill.js'
import { loadMaterials, makeJet, glow } from './materials.js'
import { CAPACITY, clamp } from './game.js'

export async function createScene(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(38, 1, 0.08, 30)
  camera.position.set(0.09, 1.72, 2.1)
  camera.lookAt(0.09, 0.14, 0)
  camera.updateMatrixWorld()
  const materials = await loadMaterials(scene)
  const ladle = makeLadle(materials)
  const line = makeLine(scene, materials)
  const jet = makeJet()
  const sparks = makeSparks(scene)
  const spills = makeSpills(scene)
  const lip = ladle.root
  scene.add(lip, jet.mesh)
  lip.rotation.y = 0.09
  const sky = new T.HemisphereLight(0xe0ecff, 0x7d6c61, 1.22)
  const windowLight = new T.DirectionalLight(0xd9eeff, 2.9)
  windowLight.position.set(-2, 3, -2.2)
  windowLight.castShadow = true
  Object.assign(windowLight.shadow.camera, {
    left: -2.6,
    right: 2.6,
    top: 1.8,
    bottom: -1.8,
    near: 0.25,
    far: 10,
  })
  windowLight.shadow.mapSize.set(1024, 1024)
  windowLight.shadow.bias = -0.00035
  windowLight.shadow.normalBias = 0.006
  const rim = new T.DirectionalLight(0xffb075, 1.38)
  rim.position.set(2, 1.6, -1)
  const face = new T.DirectionalLight(0xe1eaff, 0.89)
  face.position.set(1, 0.34, 2)
  scene.add(sky, windowLight, rim, face)
  const interior = new T.PointLight(0xff740f, 0.115, 0.85, 2)
  interior.position.set(0.425, 0.055, 0)
  const mouth = new T.PointLight(0xff6806, 0.08, 0.8)
  const poolGlow = glow(0xff5e06, 0.88, 0.53)
  const jetGlow = glow(0xff6904, 0.38, 0.4)
  const impact = new T.PointLight(0xff5809, 0.16, 0.98, 2)
  const impactGlow = glow(0xff6508, 0.69, 0.72)
  const white = glow(0xffcb5b, 0.24, 1)
  lip.add(interior, mouth, poolGlow, jetGlow)
  scene.add(impact, impactGlow, white)
  const landing = new T.Vector3()
  let width, height, limit
  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!height) return
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75, Math.sqrt(2700000 / (width * height))))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.max(0.336, 0.305 / camera.aspect)))
    camera.updateProjectionMatrix()
    limit = 2.69 * Math.tan(T.MathUtils.degToRad(camera.fov * 0.5)) * camera.aspect + 0.14
  }
  const ray = new T.Raycaster()
  const plane = new T.Plane(new T.Vector3(0, 1, 0), 0)
  const vector = new T.Vector3()
  function toWorld(x, y) {
    ray.setFromCamera({ x: (2 * x) / width - 1, y: 1 - (2 * y) / height }, camera)
    const p = ray.ray.intersectPlane(plane, vector)
    return p ? { x: p.x, z: p.z } : { x: 0, z: -0.4 }
  }
  function toScreen(x, z) {
    vector.set(x, 0, z).project(camera)
    return { x: (vector.x + 1) * 0.5 * width, y: (1 - vector.y) * 0.5 * height }
  }
  function constrain(game, x, z) {
    const p = toScreen(x, clamp(z, -0.36, 0.35))
    const bounded = toWorld(clamp(p.x, 25, width - 25), p.y)
    game.aim(bounded.x, bounded.z)
  }
  function draw(game, dt) {
    const { elapsed: t, x, z, flow, tilt, target } = game
    materials.clock.value = t
    line(game, limit)
    const flicker = 0.99 + 0.05 * Math.sin(23 * t) + 0.045 * Math.sin(41 * t)
    lip.position.set(x + 0.137, 0.607 + 0.012 * Math.sin(t * 2.6) - tilt * 0.043, z)
    ladle.update(tilt, t)
    poolGlow.position.set(0.422, -0.049 + 0.12 * tilt, 0.102)
    poolGlow.material.opacity = (0.28 + 0.16 * tilt) * flicker
    interior.intensity = (0.108 + 0.045 * tilt) * flicker
    interior.position.y = 0.015 + tilt * 0.075
    mouth.position.set(0.025, -0.032, 0.072)
    mouth.intensity = (0.006 + flow * 0.21) * flicker
    jetGlow.position.set(0.015, 0.012, 0.034)
    jetGlow.material.opacity = flow * 0.7
    landing.set(x, target ? -0.14 * Math.max(0, 1 - target.kg / CAPACITY) : 0.002, z)
    jet.update(t, lip.position, landing, flow)
    impact.position.set(x, 0.1, z)
    impact.intensity = (0.012 + 0.178 * flow) * flicker
    impactGlow.position.set(x, 0.04, z + 0.026)
    impactGlow.material.opacity = flow * (target ? 0.36 : 0.77) * flicker
    white.position.set(x, 0.015, z + 0.006)
    white.material.opacity = flow * (target ? 0.44 : 1)
    sparks.update(dt, x, 0, z, flow, !!target)
    spills.update(game)
    renderer.render(scene, camera)
  }
  resize()
  return {
    draw,
    resize,
    toWorld,
    toScreen,
    constrain,
    reset() {
      sparks.reset()
      jet.reset()
      spills.reset()
    },
  }
}
