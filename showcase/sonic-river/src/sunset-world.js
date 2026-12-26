import * as T from 'three'
import { createShuttle } from './sunset-shuttle.js'
import { createSunsetQuay } from './sunset-quay.js'
import { createOrbit } from './sunset-orbit.js'
import { createSky, cloudBank, duskReflections } from './sunset-sky.js'
import { createSunsetCity } from './sunset-city.js'
import { createSunsetMountain } from './sunset-mountain.js'
import { createSunsetCoast } from './sunset-coast.js'
import { createGeology } from './sunset-geology.js'

const smooth = T.MathUtils.smoothstep
export async function createSunsetWorld(scene, renderer, course, camera, lite) {
  const ascent = course.sections.find(s => s.kind === 'ascent')
  const coil = ascent.ignition
  const [sky, geology] = await Promise.all([createSky(scene, camera), createGeology(lite)])
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const peach = new T.Color(0xf5ac86), voidColor = new T.Color(0x081229)
  const warm = new T.Color(0xffbc82), white = new T.Color(0xedf6ff)
  const ambient = new T.HemisphereLight(0xffe6dc, 0xb3a0a8, 1.45)
  const sunset = new T.Color(0xffe6dc), earth = new T.Color(0x96bffe)
  const sun = new T.DirectionalLight(0xffbc82, 2.3)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(1024)
  Object.assign(sun.shadow.camera, { left: -20, right: 20, bottom: -20, top: 20, near: 2, far: 140 })
  sun.shadow.normalBias = .026
  sun.shadow.bias = -.00024
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.toneMappingExposure = .99
  scene.environment = duskReflections()
  scene.fog = new T.FogExp2(peach, .00165)
  scene.fog.color = peach.clone()
  const rim = new T.PointLight(0x64caff, 7, 8)
  const lamp = new T.SpotLight(0xc6eeff, 0, 42, .416, .8, 1.75)
  const fill = new T.PointLight(0xffe1bd, 11, 9)
  scene.add(ambient, sun, sun.target, rim, lamp, lamp.target, fill)
  const systems = [
    createSunsetCity(scene, course), createSunsetMountain(scene, course, geology),
    createSunsetCoast(scene, course, geology), createSunsetQuay(scene, course),
    cloudBank(scene, course), createOrbit(scene, course, camera, lite), createShuttle(scene, course)
  ]
  return (pose, r) => {
    const { p, up, f, right } = pose
    const s = -p.z
    const orbital = smooth(r.d, coil + 8, coil + 273)
    const climb = smooth(r.d, ascent.start, coil)
    const tunnel = smooth(s, 4599, 4625) * (1 - smooth(s, 5296, 5320))
    const indoors = smooth(r.d, course.length - 240, course.length - 180)
    const pulse = reduced.matches ? 0 : smooth(r.d, coil - 26, coil + 5) * (1 - smooth(r.d, coil + 5, coil + 188))
    const tilt = ascent.end > r.d ? 1.06 * Math.asin(f.y) : 0
    sky(r, orbital, climb, pulse, tilt)
    scene.fog.color.copy(peach).lerp(voidColor, orbital).multiplyScalar(1 - tunnel * .83)
    scene.fog.density = .00165 + .0027 * tunnel - .00075 * orbital + .0015 * pulse + .0017 * indoors
    scene.environmentIntensity = .55 - .29 * orbital - .31 * tunnel
    ambient.color.copy(sunset).lerp(earth, orbital)
    ambient.intensity = 1.45 - .73 * orbital - .88 * tunnel + .38 * indoors
    sun.color.copy(warm).lerp(white, orbital)
    sun.target.position.copy(p).addScaledVector(f, 7).addScaledVector(up, r.air)
    sun.position.set(28 + 17 * orbital, 20 + 20 * orbital, -61 + 83 * orbital).add(sun.target.position)
    sun.intensity = 2.3 + 1.1 * orbital - 2.2 * tunnel - 1.35 * indoors
    const mount = (light, x, h, ahead) => light.position.copy(p)
      .addScaledVector(right, r.x + x).addScaledVector(up, r.air + h).addScaledVector(f, ahead)
    mount(rim, -2, 1.95, -.7)
    mount(fill, 2, 2.68, -1.25)
    mount(lamp, 0, .89, .81)
    mount(lamp.target, 0, .21, 8)
    rim.intensity = 5 + 10 * orbital + 4 * r.boost + pulse * 78
    lamp.intensity = 72 * tunnel + 32 * orbital
    fill.intensity = 9 + 7 * tunnel + 6 * orbital + pulse * 115
    for (const update of systems) update(pose, r)
  }
}
