import * as T from 'three'
import { fireworks } from './night-finale.js'
import { createNightTube } from './night-tube.js'
import { createNightDive } from './night-dive.js'
import { createNightChallenges } from './night-challenges.js'
import { frame } from './course.js'
import { vec, Surface, rng } from './bank-geometry.js'
import { createNightRiver } from './night-river.js'
import { createNightCity } from './night-city.js'
import { createNightForest } from './night-forest.js'
import { createNightLandmarks } from './night-landmarks.js'

// A small HDR panorama of shop windows and overhead ribbons for the rims,
// clear coat and visor. The visible sky is rendered independently.
function reflections() {
  const w = 256, h = 128, pixels = new Uint16Array(w * h * 4)
  const rand = rng(1122)
  for (let x = 0; x < w; x++) {
    const height = 57 + Math.floor(rand() * 28)
    for (let y = 0; y < h; y++) {
      const sky = y > height
      const box = y < 60 && y > 52 && x % 37 < 20
      const bright = (x % 64 < 7 && y >= 73 && y < 90) || (y === 87 && x % 64 < 41)
      const gain = bright ? 4.2 : box ? 1.6 : sky ? .19 : y > 56 && rand() < .11 ? .72 : .058
      const color = x % 72 < 31 && !sky ? [1, .36, .15] : [.21, .52, 1]
      const i = (y * w + x) * 4
      for (let j = 0; j < 3; j++) pixels[i + j] = T.DataUtils.toHalfFloat(color[j] * gain)
      pixels[i + 3] = T.DataUtils.toHalfFloat(1)
    }
  }
  const map = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.HalfFloatType)
  map.mapping = T.EquirectangularReflectionMapping
  map.needsUpdate = true
  return map
}

function nightSky(scene) {
  const sky = new T.Mesh(new T.SphereGeometry(2800, 40, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    vertexShader: `
      varying vec3 viewRay;
      void main() {
        viewRay=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 viewRay;
      float hash(vec2 x){
        vec3 p=fract(vec3(x.xyx)*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p), t=fract(p);
        t=t*t*(3.-2.*t);
        return mix(mix(hash(i),hash(i+vec2(1,0)),t.x),mix(hash(i+vec2(0,1)),hash(i+1.),t.x),t.y);
      }
      float fbm(vec2 p){
        float n=0.;
        float a=.55;
        for(int i=0;i<5;i++){
          n+=noise(p)*a;
          p=mat2(1.6,1.2,-1.2,1.6)*p;
          a*=.52;
        }
        return n;
      }
      void main() {
        vec3 ray=normalize(viewRay);
        float y=max(ray.y,0.);
        vec2 uv=ray.xz/(y+.11);
        vec3 moon=normalize(vec3(-.21,.305,-1.));
        float dist=length(moon-ray);
        float glow=exp(-dist*8.);
        vec3 color=mix(vec3(.006,.012,.046),vec3(.044,.091,.28),exp(-y*3.8));
        color+=vec3(.102,.028,.049)*exp(-y*10.);
        vec2 stars=ray.xz*335./(ray.y+1.11);
        float sparkle=hash(floor(stars));
        color+=step(.992,sparkle)*(1.-smoothstep(.015,.27,length(fract(stars)-.5)))*smoothstep(.02,.48,y)*.66;
        float vapor=fbm(uv*vec2(2.,4.)+7.);
        float clouds=smoothstep(.43,.79,vapor);
        color+=vec3(.11,.26,.55)*glow;
        color=mix(color,vec3(.078,.09,.21)+vec3(.36,.42,.48)*glow,clouds*.66);
        float disc=1.-smoothstep(.025,.0275,dist);
        color+=vec3(.6,.83,1.)*(disc*(3.+fbm(uv*40.)*2.)+.36*exp(-dist*26.))*(1.-clouds*.64);
        float rim=fbm(vec2(atan(ray.z,ray.x)*10.,1.92))*.082;
        color=mix(vec3(.014,.022,.067),color,smoothstep(rim-.06,rim-.055,ray.y));
        gl_FragColor=vec4(color,1.);
      }`
  }))
  sky.frustumCulled = false
  sky.renderOrder = 5
  scene.add(sky)
  return sky
}

// Street furniture follows the normal, including the curved outside of a
// fork. Leave the inner shoulder clear until the decks are fully separated.
function lamps(scene, course) {
  const pole = new Surface(), lights = new Surface()
  const dark = 0x455676, silver = 0x9eaabb
  const pt = (x, y, z = 0) => vec(x, y, z)
  pole.tube([pt(0,-.34),pt(0,.35),pt(0,5.1),pt(-.09,5.5),pt(-.35,5.83),pt(-1.86,6.27)],
    [.17,.115,.071,.067,.052,.043], silver, 9)
  pole.tube([pt(0,0),pt(0,.86),pt(0,.98)], [.193,.146,.11], dark, 12)
  pole.tube([pt(0,4.65),pt(-.53,5.53),pt(-1.42,6.1)], .032, dark)
  pole.block(-1.92,6.24,0,1.05,.15,.38,dark)
  lights.block(-1.92,6.15,0,.92,.08,.32,new T.Color(4,3.42,2.51))
  lights.tube([pt(0,.59),pt(0,.78)],.158,new T.Color(1,.4,.11))
  lights.tube([pt(0,2.6),pt(0,4.62)],.095,new T.Color(.17,.74,1.95))
  const steel = new T.MeshStandardMaterial({ vertexColors:true, metalness:.55, roughness:.41 })
  const emit = new T.MeshBasicMaterial({ vertexColors:true })
  const mounts = new Map()
  const m = new T.Object3D()
  for (const s of course.sections) {
    if (s.structure || ['gap','lip','dive','wall','tube','pontoon'].includes(s.kind)) continue
    for (const path of [s.main, s.alt]) {
      if (!path) continue
      for (let d = 18; d < path.size - 9; d += 36) {
        const f = path.sample(d, frame()), z = -f.p.z
        if ((z > 2120 && z < 2520) || (z > 10230 && z < 10630)) continue
        if (course.events.some(e => ['warning','crosswalk','sign'].includes(e.kind) && Math.abs(e.d - s.start - d) < 6)) continue
        const index = Math.floor(z / 280)
        if (!mounts.has(index)) mounts.set(index, [])
        for (const side of [-1,1]) {
          if (s.alt && (path === s.alt ? s.side : -s.side) !== side) continue
          m.position.copy(f.p).addScaledVector(f.right, side * (f.p.y < 1 ? 5.35 : 4.68))
          m.quaternion.copy(f.q)
          if (side === -1) m.rotateY(Math.PI)
          m.updateMatrix()
          mounts.get(index).push(m.matrix.clone())
        }
      }
    }
  }
  const groups = []
  const base = pole.geometry(), bulbs = lights.geometry()
  for (const [index, matrices] of mounts) {
    for (const [g, material] of [[base,steel],[bulbs,emit]]) {
      const mesh = new T.InstancedMesh(g, material, matrices.length)
      matrices.forEach((a,i) => mesh.setMatrixAt(i,a))
      scene.add(mesh)
      groups.push({ mesh, center:index*280+140 })
    }
  }
  return z => {
    for (const { mesh, center } of groups) mesh.visible = Math.abs(z - center) < 770
  }
}

export function createNightWorld(scene, renderer, course, camera) {
  scene.fog = new T.FogExp2(0x192342, .0019)
  scene.environment = reflections()
  scene.environmentIntensity = .5
  const sky = nightSky(scene)
  const moon = new T.DirectionalLight(0xb4ceff, 1.18)
  moon.castShadow = true
  moon.shadow.mapSize.setScalar(1024)
  Object.assign(moon.shadow.camera, { left:-16, right:16, bottom:-16, top:16, near:2, far:130 })
  moon.shadow.bias = -.00028
  moon.shadow.normalBias = .02
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const ambient = new T.HemisphereLight(0xb1caff, 0x7c66bc, .68)
  const headlight = new T.SpotLight(0xd3faff, 82, 36, .365, .8, 1.7)
  const rim = new T.PointLight(0x67cbff, 14, 7, 2)
  const key = new T.PointLight(0xffc18c, 22, 13, 1.9)
  scene.add(ambient, moon, moon.target, headlight, headlight.target, rim, key)
  const posts = lamps(scene, course)
  const update = [createNightCity, createNightLandmarks, createNightForest, createNightRiver,
    createNightTube, createNightDive, createNightChallenges].map(create => create(scene, course))
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) update.push(fireworks(scene, course))
  const sun = vec(-36,55,-27), warm = new T.Color(0xffb175), cool = new T.Color(0x6ceaff)
  const interval = (z, a, b) => T.MathUtils.smoothstep(z, a-18, a+18) * (1-T.MathUtils.smoothstep(z,b-18,b+18))
  return (pose, r) => {
    const { p, up, f, right } = pose, z = -p.z
    const cave = interval(z,5120,5600), lantern = interval(z,7070,7470), dome = interval(z,2150,2490)
    sky.position.copy(camera.position)
    moon.target.position.copy(p).addScaledVector(up,r.air).addScaledVector(f,6)
    moon.position.copy(moon.target.position).add(sun)
    moon.intensity = 1.18 - .97*(cave + lantern) + .8*dome
    ambient.intensity = .68 + .63*dome
    const mount = (point, x, y, d) => point.copy(p).addScaledVector(right,r.x+x)
      .addScaledVector(up,r.air+y).addScaledVector(f,d)
    mount(headlight.position, 0, .97, .68)
    mount(headlight.target.position, 0, 0, 6)
    mount(rim.position, -1.93, 1.8, -.56)
    mount(key.position, 2.33, 3.2, -1.7)
    key.color.copy(warm).lerp(cool,cave)
    key.intensity = 22 + 5*Math.cos(r.d*.175) + 20*lantern + 13*dome
    rim.intensity = 12+7*r.boost
    posts(z)
    for (const fn of update) fn(pose,r)
  }
}
