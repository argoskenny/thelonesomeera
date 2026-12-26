import * as T from 'three'
import { rng, tau } from './bank-geometry.js'

// Each chrysanthemum is a shell of particles with a faster outer ring.
// Staggered samples along each trajectory leave a short fading trail.
export function fireworks(scene, course) {
  const random = rng(825)
  const origin = [], velocities = [], timing = [], colors = []
  const shells = [
    [-54, 111, -11950, 0xff5689], [61, 94, -12080, 0x42dfff],
    [-12, 68, -12180, 0xffb454], [33, 137, -12240, 0xbe82ff],
    [-45, 84, -12220, 0x49dfff], [8, 67, -12270, 0xff7e49]
  ]
  shells.forEach(([x, y, z, tint], index) => {
    for (let i = 0; i < 164; i++) {
      const a = random() * tau, h = random() * 2 - 1
      const speed = (i % 4 ? 68 : 37) * (.78 + .22 * random())
      const color = new T.Color(i % 4 ? tint : 0xfff4bf)
      const radius = speed * Math.sqrt(1 - h*h)
      const fade = 1.35 + random() * .92
      for (let tail = 0; tail < 8; tail++) {
        origin.push(x, y, z)
        velocities.push(radius * Math.sin(a), speed * h, radius * Math.cos(a))
        colors.push(color.r, color.g, color.b)
        timing.push(index * .72, tail * .026, fade)
      }
    }
  })
  const geometry = new T.BufferGeometry()
  for (const [name, values] of Object.entries({ position: origin, velocity: velocities, timing, tint: colors })) {
    geometry.setAttribute(name, new T.Float32BufferAttribute(values, 3))
  }
  const time = { value: 0 }
  const sparks = new T.Points(geometry, new T.ShaderMaterial({
    uniforms: { time }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec3 velocity, timing, tint;
      uniform float time;
      varying vec3 col;
      void main(){
        float age=mod(time+timing.x,4.32);
        float t=max(0.,age-timing.y);
        vec3 p=position+velocity*(1.-exp(-t*1.45))*.69;
        p.y-=5.4*t*t;
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(810./-v.z,1.4,5.);
        float bright=smoothstep(.03,.16,t)*(1.-smoothstep(.64,timing.z,t));
        col=3.4*tint*bright*exp(-timing.y*14.)*(1.-smoothstep(430.,850.,-v.z));
      }`,
    fragmentShader: `
      varying vec3 col;
      void main(){
        vec2 pt=gl_PointCoord-.5;
        gl_FragColor=vec4(col,1.-smoothstep(.015,.25,dot(pt,pt)));
      }`
  }))
  sparks.position.z = course.at(course.length).p.z + 12100
  sparks.frustumCulled = false
  scene.add(sparks)
  return (pose, race) => {
    sparks.visible = pose.p.z < sparks.position.z - 11090
    time.value = race.time
  }
}
