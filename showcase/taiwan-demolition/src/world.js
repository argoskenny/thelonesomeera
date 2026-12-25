import { useSharedMaterials } from '../../_shared/materials.mjs'
import { loadHDR } from '../../_shared/hdr.mjs'
import { pixelRatio } from './quality.js'
import { limits } from './street-layout.js'
import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { fractureMarks } from './cracks.js'
import { treeRenderer } from './trees.js'
import { sunlight, createRenderer, shadowReach } from './light.js'
import { streetEffects } from './street-fx.js'
import { createStreet } from './street.js'
import { design } from './architecture.js'
import { createEquipment } from './equipment.js'
import { buildings, debris } from './debris.js'
import { Site, initialize, tools, canBump } from './physics.js'

useSharedMaterials(T.DefaultLoadingManager)
const up = new T.Vector3(0, 1, 0)
const dir = new T.Vector3(), temp = new T.Vector3(), origin = new T.Vector3()
const pivot = new T.Vector3()
const narrow = () => innerWidth < 695
export async function createWorld(canvas, onEvent, lowQuality = false) {
  const physics = initialize()
  const camera = new T.PerspectiveCamera(61, 1, 0.035, 265)
  const {renderer,render} = createRenderer(canvas,camera)
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.04
  const scene = new T.Scene()
  scene.background = new T.Color(0xafd9ea)
  scene.fog = new T.FogExp2(0xb3bfca, 0.0072)
  const sky = loadHDR(new HDRLoader(), import.meta.env.BASE_URL + 'summer.hdr').then(map => {
    map.mapping = T.EquirectangularReflectionMapping
    scene.environment = scene.background = map
    scene.backgroundRotation.y = 1.4
    scene.environmentRotation.y = 1.4
    scene.backgroundIntensity = 0.92
    scene.environmentIntensity = 0.23
  })
  const sun = sunlight(renderer.capabilities,narrow())
  scene.add(sun, sun.target, new T.HemisphereLight(0xbddfff, 0xffcd97, 0.39))
  let scale = 1
  function lighting() {
    renderer.shadowMap.enabled = sun.castShadow = !lowQuality
    sun.intensity = lowQuality ? 3.65 : 5.05
    // Blend the distant street into the haze before the far clipping plane.
    scene.fog.density = lowQuality ? .018 : .0072
    camera.far = lowQuality ? 135 : 265
  }
  lighting()
  function resize() {
    camera.aspect = innerWidth / innerHeight
    camera.fov = camera.aspect < 0.95 ? 83 : 67
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(pixelRatio(innerWidth,innerHeight,devicePixelRatio,scale,lowQuality))
    renderer.setSize(innerWidth, innerHeight, false)
  }
  resize()
  window.addEventListener('resize', resize)
  const assets = new Promise(resolve => { T.DefaultLoadingManager.onLoad = resolve })
  const parts = []
  design(p => parts.push(p))
  const { obstacles, lines, vehicles } = createStreet(scene, p => parts.push(p))
  const syncTrees = treeRenderer(scene,parts.filter(p => p.kind === 'tree'))
  await vehicles
  const visuals = parts.filter(p => p.kind !== 'tree').flatMap(p => p.pieces?.length ? [p,...p.pieces] : [p])
  const sync = buildings(scene, visuals, shadowReach)
  const effects = streetEffects(scene)
  const equipment = createEquipment(scene, camera)
  const fx = debris(scene,lowQuality)
  function setQuality(enabled) {
    if (enabled === lowQuality) return
    lowQuality = enabled
    scale = 1
    lighting()
    resize()
    fx.setQuality(enabled)
  }
  const cracks = fractureMarks(scene)
  await Promise.all([physics, sky, assets])
  const site = new Site(parts, obstacles, (kind, part, point, force) => {
    if (part.street || part.kind === 'sign') effects.burst(kind,part,point,force)
    else if (kind === 'hit' || kind === 'land' || kind === 'break') fx.burst(kind, part, point, force)
    if (!part.street && kind === 'crack') cracks.add(part, point)
    onEvent(kind, part, point, force)
  })

  site.lines = lines
  function reset() {
    site.reset()
    syncTrees(true)
    effects.reset()
    fx.reset()
    cracks.reset()
    sync(camera,true,canvas.height,lowQuality)
  }

  // Follow from the left shoulder. Shorten the camera boom against buildings
  // instead of letting the camera pass through the shop across the road.
  function aim(player) {
    const { position, tool, yaw, pitch, third } = player
    const heavy = tool >= 2
    origin.set(heavy ? -0.62 : 0, heavy ? 2.25 : 1.68, heavy ? -0.32 : 0)
      .applyAxisAngle(up, yaw).add(position)
    dir.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch))
    camera.position.copy(origin)
    if (third) {
      const boom = heavy ? 6.55 : 2.35
      pivot.copy(position)
      pivot.y += heavy ? 2.5 : 1.65
      temp.set(heavy ? -4.16 : -1.03, (heavy ? 1.34 : 0.68) - Math.sin(pitch) * boom, boom * Math.cos(pitch))
      temp.y = Math.max(0.6 - pivot.y, temp.y)
      temp.applyAxisAngle(up, yaw)
      const distance = temp.length()
      temp.normalize()
      const block = site.ray(pivot, temp, distance + 0.3, true, false)
      camera.position.copy(pivot).addScaledVector(temp, block ? Math.max(0.2, block.distance - 0.34) : distance)
      const focus = site.ray(origin, dir, 23, true)
      const at = focus?.distance ?? (heavy ? 10 : 3)
      dir.multiplyScalar(Math.max(0.75, at)).add(origin).sub(camera.position).normalize()
    }
    camera.lookAt(temp.copy(camera.position).add(dir))
    // Heavy tools can target a standing member behind loose debris.
    const visible = site.ray(camera.position, dir, 65)
    const standing = heavy && visible?.part?.loose ? site.ray(camera.position, dir, 65, true) : null
    const hit = standing?.part && origin.distanceTo(standing.point) <= tools[tool].reach ? standing : visible
    const distance = hit ? origin.distanceTo(hit.point) : Infinity
    const inRange = distance <= tools[tool].reach
    const target = hit && inRange ? hit.point.clone() :
      new T.Vector3().copy(dir).multiplyScalar(tools[tool].reach).add(origin)
    target.y = Math.max(0.12, target.y)
    return { hit, target, distance, inRange, dir: dir.clone() }
  }

  function openSpace(px, pz, heavy, driving = false) {
    const radius = heavy ? 1.65 : 0.31
    return Math.abs(px) <= limits.x && pz >= limits.north && pz <= limits.south &&
      !obstacles.some(b => Math.abs(px - b.x) < b.w / 2 + radius && Math.abs(pz - b.z) < b.d / 2 + radius) &&
      !parts.some(p => !p.loose && p.kind !== 'cover' && !(driving && canBump(p,heavy)) &&
        p.y - p.half.y < (heavy ? 2.85 : 1.63) &&
        Math.abs(px - p.x) < p.half.x + radius && Math.abs(pz - p.z) < p.half.z + radius)
  }

  // Park at the nearest clear point when boarding in a cramped alley.
  function board(position) {
    if (openSpace(position.x, position.z, true)) return
    for (let r = 0.25; r < 12; r += 0.25) {
      for (let i = 0; i < 32; i++) {
        const a = i * Math.PI / 16
        const x = position.x + r * Math.sin(a), z = position.z + r * Math.cos(a)
        if (openSpace(x, z, true)) {
          position.set(x, 0, z)
          return
        }
      }
    }
  }
  function move(player, x, z) {
    const { position, yaw, tool } = player
    temp.set(x, 0, z).applyAxisAngle(up, yaw)
    const heavy = tool >= 2
    if (!openSpace(position.x + temp.x, position.z, heavy, true)) temp.x = 0
    position.x += temp.x
    if (!openSpace(position.x, position.z + temp.z, heavy, true)) temp.z = 0
    position.z += temp.z
    const distance = temp.length()
    if (distance) site.bump(position,temp,heavy)
    return distance
  }

  function pose(player, target, dt, shake) {
    camera.rotation.z += shake * (Math.random() - 0.5) * 0.026
    camera.position.y += shake * (Math.random() - 0.5) * 0.115
    return equipment.update({ ...player, target, time: site.time, dt })
  }

  function clearDebris() {
    if (!site.clearDebris()) return
    fx.clearDebris()
    effects.clearDebris()
  }

  function draw(dt) {
    syncTrees(false,site.time)
    sync(camera,false,canvas.height,lowQuality)
    effects.update(dt,camera)
    fx.update(dt, camera, site.fragments)
    cracks.update()
    render(scene,lowQuality)
  }
  function adjust(fps) {
    const next = T.MathUtils.clamp(scale + (fps < 46 ? -0.12 : fps > 58 ? 0.045 : 0), 0.66, 1)
    if (next !== scale) {
      scale = next
      resize()
    }
  }
  return { site, lines, camera, clearDebris, setQuality, reset, aim, board, move, pose, draw, adjust, renderer }
}
