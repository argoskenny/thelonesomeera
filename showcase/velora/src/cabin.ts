import * as T from 'three'
import { binnacle, consoleSpine, steering } from './controls'
import { hues } from './cockpit-copy'
import { instruments } from './displays'
import { Tooling, trimMaterials, type Trim } from './trim'

function trimCabin(body: T.Group, m: Trim) {
  const skins: T.Mesh[] = []
  const fabric = m.grain.clone()
  fabric.repeat.setScalar(33)
  body.rotation.y = Math.PI
  body.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    const { name, aoMap } = obj.material as T.MeshStandardMaterial
    if (name === 'Instrument' || name === 'Crystal') {
      obj.visible = false
      return
    }
    const saddle = name.startsWith('Interior 3')
    if (saddle) skins.push(obj)
    const inner = saddle || name.startsWith('Interior') || name === 'Panel Sides' || name === 'Floormat'
    const hardware = name === 'Hardware'
    obj.material = new T.MeshStandardMaterial({
      color: saddle ? 0x834829 : hardware ? 0xb8b5a9 : inner ? 0x1a1b20 : 0x101115,
      metalness: hardware ? 0.76 : 0.12,
      roughness: hardware ? 0.29 : inner ? 0.66 : 0.51,
      side: T.DoubleSide,
      aoMap,
      aoMapIntensity: 1.13,
      ...(inner ? { map: fabric, bumpMap: fabric, bumpScale: 0.00025 } : {}),
    })
    obj.receiveShadow = true
    obj.castShadow = inner
  })
  body.updateMatrixWorld(true)
  return skins
}

// The studio wall surrounds all four windows. Its bands and radial ceiling
// lights stay fixed in the room when the viewer turns their head.
function gallery() {
  return new T.Mesh(
    new T.SphereGeometry(15, 64, 36),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
      varying vec3 direction;
      void main(){
        direction=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec3 direction;
      void main(){
        vec3 r=normalize(direction);
        float h=r.y/length(r.xz);
        float u=atan(r.x,r.z)/6.283185;
        float side=abs(r.x);
        float gap=abs(fract(u*184.)-.5);
        float beat=cos(6.283185*(u*12.+.28));
        float cove=exp(-abs(h-.05)*7.);
        float wall=.004+.016*side+.025*pow(max(0.,beat),2.);
        vec3 color=vec3(.92,.95,1.)*(wall*(.4+.6*smoothstep(.03,.44,gap))+cove*.034);
        color+=vec3(1.,.84,.66)*(.046*exp(-abs(h-.045)*66.)+.48*exp(-abs(h-.045)*835.));
        if(h>.29) {
          float rings=abs(fract(.57/h)-.5);
          color=vec3(.024,.025,.028)+vec3(.92,.96,1.)*(.2*exp(-rings*15.)+2.6*exp(-rings*148.));
        }
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  )
}

// Loft a continuous dash from cowl to sill. The horizontal datum also
// carries the light pipe and the leather seam into each door.
function fascia(m: Trim, skins: T.Mesh[]) {
  const p = new Tooling(),
    badge = new Tooling()
  const glow = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { hue: { value: m.ambient.color } },
    vertexShader: `
      varying float falloff;
      void main(){
        falloff=uv.y;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform vec3 hue;
      varying float falloff;
      void main(){
        gl_FragColor=vec4(hue,.255*exp(-abs(falloff)*5.));
        #include <colorspace_fragment>
      }`,
  })
  const curve = new T.CatmullRomCurve3(
    [
      [0, 702, -1138],
      [183, 703, -1125],
      [337, 708, -1070],
      [501, 731, -978],
      [647, 759, -852],
      [718, 788, -687],
      [746, 804, -410],
      [753, 798, -85],
      [765, 773, 280],
      [793, 743, 493],
    ].map((v) => new T.Vector3(...v)),
  )
  for (const s of [-1, 1]) {
    function at(t: number, y: number, depth: number): [number, number, number] {
      const a = curve.getPoint(t),
        d = curve.getTangent(t)
      return [(a.x - depth * d.z * T.MathUtils.smoothstep(t, 0, 0.05)) * s, a.y + y, a.z + depth * d.x]
    }
    const pipe = (material: T.Material, y: number, d: number, r: number) => {
      const path = Array.from({ length: 85 }, (_, i) => at(i / 84, y, d))
      p.pipe(material, path, r, 86)
    }
    const section = (mat: T.Material, rows: [number, number][]) => {
      const v: number[] = [],
        uv: number[] = [],
        idx: number[] = []
      const n = 96
      rows.forEach(([y, z], j) => {
        for (let i = 0; i <= n; i++) {
          const t = i / n,
            q = j * (n + 1) + i
          const taper = T.MathUtils.smoothstep(t, 0.31, 0.61)
          const height = y * (1 - taper * (y < 0 ? 0.83 : 0.55))
          const depth = z * (1 - taper * 0.52)
          v.push(...at(t, height, depth))
          uv.push(t * 70, mat === glow ? (y - 7) / 25 : height / 29)
          if (i < n && j + 1 < rows.length) {
            if (s === 1) idx.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1)
            else idx.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2)
          }
        }
      })
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      g.setIndex(idx)
      g.computeVertexNormals()
      p.add(mat, g)
    }
    section(m.leather, [
      [-235, -185],
      [-227, -114],
      [-209, -68],
      [-166, -43],
      [-84, -22],
      [-54, -10],
      [-37, -6],
      [-31, -6],
    ])
    section(m.carbon, [
      [-31, -6],
      [-29, 0],
      [-27, 1.3],
      [-23, 2],
      [-4, 2],
      [-2, 0],
    ])
    section(m.recess, [
      [-2, 0],
      [14, -4],
    ])
    section(m.leather, [
      [14, -4],
      [15, 1],
      [19, 4],
      [23, 5],
      [32, 4],
      [51, -5],
      [68, -36],
      [76, -111],
      [78, -156],
    ])
    section(glow, [
      [-18, 12],
      [7, 12],
      [32, 12],
    ])
    pipe(m.bright, -1, 2, 2.25)
    pipe(m.ambient, 7, 3.4, 1.9)
    pipe(m.stitch, 24, 5, 0.74)
    pipe(m.stitch, 27, 5, 0.56)
    p.pipe(
      m.matte,
      [
        [s * 760, 694, -196],
        [s * 738, 643, -157],
        [s * 737, 629, -11],
        [s * 753, 655, 25],
      ],
      9,
    )
    p.pipe(
      m.bright,
      [
        [s * 760, 694, -196],
        [s * 735, 650, -160],
        [s * 729, 634, -11],
        [s * 750, 655, 25],
      ],
      5.5,
    )
    // Embroidered emblem on the central head restraint.
    badge.inset(
      m.stitch,
      [
        [32 * s, 16],
        [1.4 * s, -10],
        [1.4 * s, -20],
        [9 * s, -13],
      ],
      0,
      0.34,
      0.35,
      0.3,
    )
  }
  // Fit both rows of thread to a single sampled section of the headrest.
  // The leather bolsters are symmetric about the driver's centreline.
  const needle = new T.Raycaster(new T.Vector3(), new T.Vector3(0, 0, 1), 0, 0.34)
  const depths: number[] = []
  for (let i = 0; i <= 16; i++) {
    const t = i / 16
    needle.ray.origin.set((127.65 - 66 * t * t) / 1000, (771 + t * 232) / 1000, -0.27)
    const hit = needle.intersectObjects(skins, false)[0]
    depths.push(hit ? hit.point.z * 1000 - 0.48 : NaN)
  }
  for (const s of [-1, 1])
    for (const inset of [0, 3.3]) {
      const stitchAt = (t: number): [number, number, number] => {
        const j = Math.floor(16 * t)
        return [
          s * (inset + 126 - 66 * t * t),
          771 + t * 232,
          T.MathUtils.lerp(depths[j], depths[j + 1], 16 * t - j),
        ]
      }
      for (let i = 0; i < 46; i++) {
        const a = stitchAt(i / 46)
        const b = stitchAt((i + 0.71) / 46)
        if (Number.isFinite(a[2]) && Number.isFinite(b[2])) p.pipe(m.stitch, [a, b], 0.6, 2, 5)
      }
    }
  const root = p.finish(),
    mark = badge.finish()
  mark.rotation.set(-0.635, Math.PI, 0, 'YXZ')
  mark.position.set(0, 941, -48)
  root.add(mark)
  for (const s of [-1, 1]) {
    const vent = new Tooling()
    vent.disc(m.dark, 0, 0, -18, 71, 56)
    vent.disc(m.bright, 0, 0, 10, 70, 5, 66)
    vent.disc(m.recess, 0, 0, 13, 64, 4)
    vent.disc(m.ambient, 0, 0, 15, 59, 1)
    vent.disc(m.recess, 0, 0, 16, 57, 1)
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7
      vent.box(m.dark, 45, 5, 9, 36 * Math.cos(a), 36 * Math.sin(a), 20, 1.7, a + 0.36)
    }
    vent.dial(m, 0, 0, 16, 18, 15, m.matte)
    vent.box(m.bright, 19, 3, 3, 0, 0, 33, 1)
    const v = vent.finish()
    v.position.set(s * 498, 620, -988)
    v.rotation.set(-0.235, -s * 0.62, 0, 'YXZ')
    root.add(v)
  }
  return root
}

export function cabinModel(body: T.Group, env: T.Texture) {
  const scene = new T.Scene(),
    cabin = new T.Group(),
    m = trimMaterials()
  const skins = trimCabin(body, m)
  const screens = instruments()
  const parts = [steering(m, screens), binnacle(m, screens), consoleSpine(m, screens)]
  cabin.scale.setScalar(0.001)
  cabin.add(fascia(m, skins), ...parts)
  const light = new T.DirectionalLight(0xffead6, 1.93)
  light.position.set(-1.8, 3, 0.65)
  light.target.position.set(0, 0.54, -0.78)
  light.castShadow = true
  light.shadow.mapSize.setScalar(1024)
  Object.assign(light.shadow.camera, {
    left: -1.29,
    right: 1.29,
    top: 1.29,
    bottom: -1.29,
    near: 0.2,
    far: 6,
  })
  light.shadow.normalBias = 0.00065
  light.shadow.bias = -0.00018
  light.shadow.radius = 3.8
  light.shadow.intensity = 0.73
  light.shadow.autoUpdate = false
  const kick = new T.DirectionalLight(0xc3d5ff, 1.28)
  kick.position.set(1, 0.75, -1.6)
  const footwell = new T.PointLight(0xff6429, 0.075, 1.15)
  footwell.position.set(0.07, 0.472, -0.926)
  scene.environment = env
  scene.environmentIntensity = 0.62
  scene.environmentRotation.y = -0.51
  scene.add(
    body,
    cabin,
    gallery(),
    new T.HemisphereLight(0xf0efff, 0xa58974, 0.42),
    light,
    light.target,
    kick,
    footwell,
  )
  const tint = new T.Color(hues[0])
  function refresh() {
    screens.paint()
    tint.set(hues[screens.settings[2]])
  }
  const camera = new T.PerspectiveCamera(58, 1, 0.004, 35)
  function render(renderer: T.WebGLRenderer, dt: number, blend: number) {
    screens.power.value = Math.min(1, screens.power.value + dt * 1.74)
    m.ambient.color.lerp(tint, blend)
    footwell.color.copy(m.ambient.color)
    if (!light.shadow.map) light.shadow.needsUpdate = true
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.toneMappingExposure = 0.86
    renderer.clear()
    renderer.render(scene, camera)
    renderer.shadowMap.enabled = false
  }
  function wake() {
    screens.power.value = 0
  }
  return { camera, parts, render, wake, settings: screens.settings, refresh }
}
