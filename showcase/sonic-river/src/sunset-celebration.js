import * as T from 'three'
import { rng, tau } from './bank-geometry.js'

// One instanced strip per burning star. Sample earlier positions on the
// same ballistic arc for the tail, keeping the width legible at a distance.
function fireworks(lite, rand) {
  const geometry = new T.InstancedBufferGeometry()
  const steps = lite ? 5 : 9, positions = [], indices = []
  for (let i = 0; i <= steps; i++) {
    positions.push(-1, i/steps, 0, 1, i/steps, 0)
    const n = i*2
    if (i) indices.push(n-2,n-1,n, n,n-1,n+1)
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  const gold = [5.2,1.44,.04], coral = [5.5,.034,.15], blue = [.02,1.66,5.8]
  const violet = [2.99,.078,5.75], silver = [3.85,4.5,5]
  const origins = [], velocity = [], tints = []
  // In each pair one shell goes up slightly ahead of the other. The last
  // two pairs only go off once the official finish has been recorded.
  const shells = [
    [28, 15, 110, 10, gold, blue], [34, 14, 50, 11, blue, coral],
    [24, 14, 14, 11, coral, gold], [34, 18, -23, 13, coral, violet],
    [21, 11, -60, 8, blue, gold], [30, 13, -99, 11, gold, blue],
    [24, 11, -142, 9, coral, gold], [15, 14, -175, 10, blue, violet],
    [15, 8, -27, 6, gold, gold], [17, 9, -119, 7, silver, gold]
  ]
  for (const [index, [x, y, z, size, left, right]] of shells.entries()) {
    const finale = index >= shells.length-2
    for (const side of [-1, 1]) {
      const phase = finale ? (index - shells.length + 2)*.58 : (index*.73 + side*.22 + .6)%2.36
      const count = lite ? 61 : 118
      for (let i = 0; i < count; i++) {
        // Fibonacci sphere with a second cluster of white-hot inner sparks.
        const h = (i+.5)*2/count - 1, a = i*2.39996 + rand()*.18
        const horizontal = Math.sqrt(1 - h*h)
        const core = i%7 === 0, r = size * (core ? .48 : .83 + .33*rand())
        origins.push(side*x, y, z, phase)
        velocity.push(r*horizontal*Math.sin(a), r*h, r*horizontal*Math.cos(a), rand())
        tints.push(...(core ? silver : side<0 ? left : right), finale ? 1 : 0)
      }
    }
  }
  // Short fans of gold fire from the actual housings along the two rails.
  // These are continuous showers, unlike the expanding spherical shells.
  for (const z of [48, 24, 0, -24, -48, -72, -96, -120, -144]) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < (lite ? 38 : 73); i++) {
        origins.push(9*side, 1.94, z, rand())
        velocity.push(side*(rand()*6.3-1.15), 9+rand()*11.6, 6*rand()-3, rand())
        tints.push(...(i%5 ? gold : silver), 2)
      }
    }
  }
  for (const [name, array] of [['origin',origins], ['impulse',velocity], ['tint',tints]]) {
    geometry.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(array), 4))
  }
  const uniforms = { time: { value: 0 }, victory: { value: -1 } }
  const material = new T.ShaderMaterial({
    transparent: true, blending: T.AdditiveBlending, depthWrite: false,
    side: T.DoubleSide, forceSinglePass: true, uniforms,
    vertexShader: `
      attribute vec4 origin, impulse, tint;
      uniform float time, victory;
      varying vec4 glow;
      varying vec2 ribbon;
      void main() {
        bool fountain = tint.w > 1.5;
        float age = (tint.w == 1. ? victory : time) - origin.w;
        float t = mod(age, 2.36);
        float life = 1.03 + impulse.w * .86;
        if (fountain) {
          t = fract(age);
          life = .66 + .33*impulse.w;
        }
        if (age < 0. || t > life) {
          gl_Position = vec4(2., 2., 2., 1.);
          return;
        }
        float u = max(0., t - position.y * (fountain ? .106 : .23+.38*impulse.w));
        float decay = exp(-2.65*u);
        vec3 p = origin.xyz + impulse.xyz * (1.-decay);
        p.y -= 2.42*u*u;
        vec3 tangent = 2.65*impulse.xyz*decay - vec3(0.,4.84*u,0.);
        if (fountain) {
          p = origin.xyz + impulse.xyz*u - vec3(0.,11.8*u*u,0.);
          tangent = impulse.xyz - vec3(0.,23.6*u,0.);
        }
        vec4 eye = modelViewMatrix*vec4(p, 1.);
        vec3 v = mat3(modelViewMatrix)*tangent;
        vec2 side = normalize(vec2(-v.y,v.x)*eye.z + vec2(eye.y,-eye.x)*v.z + vec2(.0001));
        float width = max(.048+impulse.w*.038, -eye.z*.00148) * (fountain ? .52 : 1.);
        eye.xy += side * position.x * width * (1.45-position.y);
        gl_Position = projectionMatrix*eye;
        ribbon = position.xy;
        float sparkle = .76 + .24*sin(36.*t + impulse.w*173.);
        float fade = (1.-smoothstep(life*.42,life,t))*sparkle;
        if (fountain) fade *= 1.-smoothstep(8.,11.,victory);
        glow = vec4(tint.rgb,fade);
      }`,
    fragmentShader: `
      varying vec4 glow;
      varying vec2 ribbon;
      void main(){
        float head = exp(-ribbon.y*16.);
        float intensity = (1.-abs(ribbon.x))*(1.-ribbon.y);
        gl_FragColor = vec4(glow.rgb + vec3(head*.42),glow.a*intensity*(1.+head));
      }`
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  return mesh
}

// Metallic curling ribbons launched from the two sides in successive waves.
// They tumble in the station frame, so looking back shows the falling paper.
function ribbons(lite, rand) {
  const count = lite ? 164 : 350
  const strip = new T.PlaneGeometry(.115, 1, 1, 16)
  const pos = strip.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const angle = pos.getY(i)*tau*1.36, radius = .082 + pos.getX(i)
    pos.setXYZ(i, radius*Math.cos(angle), pos.getY(i), radius*Math.sin(angle))
  }
  const mesh = new T.InstancedMesh(strip, new T.MeshBasicMaterial({ side: T.DoubleSide }), count)
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const colors = [0xffaf25, 0xf22a38, 0xbdfbff, 0xffde70, 0x20adff].map(c => new T.Color(c).multiplyScalar(1.7))
  const pieces = Array.from({ length: count }, (_, i) => ({
    side: i%2 ? 1 : -1, delay: (i%9)*.96 + rand()*.37, phase: rand()*tau,
    z: -42 - (i%9)*7 - 26*rand(), length: .55 + rand()*.74, speed: 2 + rand()*5.2,
    height: 6+rand()*4, color: colors[i%colors.length]
  }))
  const part = new T.Object3D()
  function update(elapsed, eye) {
    mesh.visible = elapsed > 0 && elapsed < 12
    if (!mesh.visible) return
    mesh.count = 0
    for (const p of pieces) {
      const t = elapsed - p.delay
      if (t < 0) continue
      const launch = 1 - Math.exp(-t*2.46)
      const y = .7 + p.height*launch - 2.9*t
      if (y < 0) continue
      part.position.set(p.side*(7.4-p.speed*launch) + .52*Math.sin(4*t+p.phase), y, p.z+.5*Math.cos(t+p.phase))
      part.rotation.set(.71*Math.sin(p.phase+t*4), p.phase+t*4, p.phase+t*2)
      // Keep strips from filling the screen as the results camera sweeps by.
      const size = T.MathUtils.smoothstep(part.position.distanceTo(eye), .85, 3.7)
      if (!size) continue
      part.scale.set(size, p.length*size, size)
      part.updateMatrix()
      mesh.setMatrixAt(mesh.count, part.matrix)
      mesh.setColorAt(mesh.count++, p.color)
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }
  return { mesh, update }
}

export function festivities(room, camera, lite) {
  const rand = rng(3010)
  const eye = new T.Vector3()
  const show = fireworks(lite, rand), paper = ribbons(lite, rand)
  room.add(show, paper.mesh)
  let start
  return (race, distance, reduced) => {
    const showtime = distance < 248 && !reduced
    show.visible = showtime
    if (!showtime) {
      start = undefined
      paper.mesh.visible = false
      return
    }
    start ??= race.time
    show.material.uniforms.time.value = race.time - start + 2.36
    show.material.uniforms.victory.value = race.rollTime || -1
    if (race.rollTime) room.worldToLocal(eye.copy(camera.position))
    paper.update(race.rollTime || 0, eye)
  }
}
