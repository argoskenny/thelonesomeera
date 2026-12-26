import * as T from 'three'
import { arrange, slot } from './composition'
import { passage } from './passage'
import { stillLifes } from './botanicals'
import { materials } from './plant-surface'
import { attachBreeze, breeze } from './breeze'
import fragmentShader from './garden.frag?raw'

const { smoothstep } = T.MathUtils

// The two local cameras look out from the crystal towards the near and far
// arrangements. Each colour/depth pair also sees surfaces outside the frame.
function opticalView(size: number, extent: number, direction: T.Vector3, type: T.TextureDataType) {
  const camera = new T.OrthographicCamera(-extent, extent, extent, -extent, 1, 5)
  const plate = new T.WebGLRenderTarget(size, size, {
    type,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    depthTexture: new T.DepthTexture(size, size),
  })
  const matrix = new T.Matrix4()
  const base = direction.clone()
  function expose(renderer: T.WebGLRenderer, scene: T.Scene, center: T.Vector3) {
    // Face the actual placement, independently of which side of the glass
    // the new scent occupies. Keep the probe stable near the centre line.
    direction
      .set(Math.abs(base.x) * Math.tanh(center.x * 2.8), Math.abs(base.y) * Math.tanh(center.y * 1.9), base.z)
      .normalize()
    camera.position.copy(center).addScaledVector(direction, -3)
    camera.lookAt(center)
    camera.updateMatrixWorld()
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    renderer.setRenderTarget(plate)
    renderer.clear()
    renderer.render(scene, camera)
  }
  return { matrix, plate, expose }
}

export function garden(
  atlas: T.Texture,
  env: T.DataTexture,
  mobile: boolean,
  hdr: boolean,
  visibility: Uint8Array,
) {
  const scene = new T.Scene()
  scene.environment = env
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType
  const plate = new T.WebGLRenderTarget(1, 1, { type, depthTexture: new T.DepthTexture(1, 1) })
  const nearView = opticalView(mobile ? 160 : 320, 1.62, new T.Vector3(-0.76, -0.18, 1), type)
  const farView = opticalView(mobile ? 144 : 256, 1.28, new T.Vector3(0.34, 0.14, -1), type)
  const wind = breeze()
  const { near, far } = wind
  const skin = materials(atlas)
  const trail = passage(skin, !mobile)
  scene.add(trail.root)
  const groups = stillLifes(skin, !mobile, visibility)
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
  for (const material of [...Object.values(skin.cuts), depth]) attachBreeze(material, wind.gust, wind.time)
  for (const group of groups) {
    scene.add(group.main, group.accent)
    for (const mesh of [...group.main.children, ...group.accent.children]) mesh.customDepthMaterial = depth
  }

  const key = new T.DirectionalLight(0xffefdb, 3.24)
  key.position.set(-4.3, 5.7, 3.35)
  key.castShadow = true
  key.shadow.autoUpdate = false
  key.shadow.mapSize.setScalar(mobile ? 512 : 1024)
  key.shadow.bias = -0.00024
  key.shadow.normalBias = 0.004
  Object.assign(key.shadow.camera, { left: -3.45, right: 3.45, top: 3.45, bottom: -3.45, near: 0.2, far: 17 })
  key.shadow.camera.updateProjectionMatrix()
  const rim = new T.DirectionalLight(0xffd599, 6.65)
  rim.position.set(4, 3, -3)
  const fill = new T.DirectionalLight(0xffeed6, 0.32)
  fill.position.set(2, -1.5, 2)
  scene.add(key, key.target, rim, rim.target, fill, fill.target)
  const lamps = [0xffcb71, 0xff98a6, 0xdaf9ff, 0xffb75f].map((rgb) => new T.Color(rgb))

  const exposure = new T.Vector2(1, 1)
  const focus = {
    exposure: { value: exposure },
    centres: { value: new T.Vector4() },
    plate: { value: plate.texture },
    distances: { value: plate.depthTexture },
    lens: { value: new T.Vector4() },
    frame: { value: new T.Vector2() },
    texel: { value: new T.Vector2() },
    amount: { value: 0 },
    gutter: { value: 0 },
    crossing: { value: false },
    gateDistance: { value: 0 },
  }
  const overlay = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: focus,
      transparent: true,
      depthWrite: false,
      defines: { TAPS: mobile ? 7 : 12 },
      vertexShader: 'varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader,
    }),
  )
  overlay.frustumCulled = false
  const middle = new T.Vector3(),
    tip = new T.Vector3()
  let rack = 0,
    aperture = 0
  let main = groups[0].main,
    accent = groups[0].accent
  let isVisible = false
  function compose(
    from: number,
    to: number,
    p: number,
    t: number,
    aspect: number,
    phone: boolean,
    azimuth: number,
    elevation: number,
    change: number,
    zoom: number,
    fin: number,
    pointer: T.Vector2,
    cameraZ: number,
  ) {
    const close = slot(true, change, from, to)
    const distant = slot(false, change, from, to)
    main = groups[close.id].main
    accent = groups[distant.id].accent
    exposure.set(close.opacity, distant.opacity)
    for (const group of groups) {
      group.main.visible = group.main === main && close.opacity > 0.001
      group.accent.visible = group.accent === accent && distant.opacity > 0.001
    }
    rim.color.copy(lamps[from]).lerp(lamps[to], smoothstep(change, 0.22, 0.74))
    const reveal = 1 - smoothstep(p, 0.029, 0.135)
    const shop = smoothstep(p, 0.642, 0.714)
    const amount = reveal + shop
    wind.advance(t, pointer, azimuth, elevation, !isVisible)
    isVisible = amount > 0.002
    if (!isVisible) return 0
    // In inspection mode the lens isolates the bottle but the props stay
    // on the set, so their reflections persist in the close-up.
    focus.amount.value = amount * (1 - zoom)
    trail.update(from, to, shop > 0 && fin < 1 ? change : 0, cameraZ, phone)
    focus.crossing.value = trail.root.visible
    focus.gateDistance.value = cameraZ
    focus.gutter.value = (phone ? -1 : 1) * shop * (1 - fin)
    const retreat = 1 - amount
    const turn = Math.sin(azimuth)
    const tilt = Math.sin(elevation)
    const x = 0.09 * pointer.x + 0.13 * turn
    const y = -0.068 * pointer.y - 0.065 * tilt
    const lift = 0.052 * Math.sin(t * 0.57)
    const drift = 0.025 * Math.sin(t * 0.82)
    key.position.x = -3.9 + 0.83 * Math.sin(t * 0.46)
    scene.environmentRotation.y = 0.15 * turn + 0.13 * Math.sin(0.35 * t)
    arrange(main, close.id, true, phone, aspect, close.travel, close.incoming, fin, reveal)
    arrange(accent, distant.id, false, phone, aspect, distant.travel, distant.incoming, fin, reveal)
    const side = Math.sign(main.position.x)
    const lean = near.x * 0.068 + near.y * 0.033
    main.position.x += 0.86 * x + 0.38 * retreat * side + lean
    main.position.y += (y + drift + 0.052 * near.y) * (1 - 0.48 * reveal) - 0.37 * retreat
    main.position.z +=
      -0.4 * retreat + 0.43 * Math.abs(tilt) + 0.12 * turn + 0.12 * pointer.y + 0.14 * near.x - 0.085 * near.y
    main.rotation.x += 0.15 * tilt - 0.075 * near.y - 0.088 * pointer.y + 0.36 * lift
    main.rotation.y += 0.19 * turn + 0.16 * pointer.x + 0.08 * near.x + 0.2 * lift + 0.39 * retreat
    main.rotation.z += 0.055 * turn + lift - 0.29 * retreat - 0.041 * near.x + 0.03 * near.y
    main.scale.multiplyScalar(1 - 0.4 * retreat)
    accent.position.x += -0.73 * x + retreat * 0.47 * Math.sign(accent.position.x) - 0.087 * far.x
    accent.position.y += -y * 0.77 + 0.032 * Math.sin(0.68 * t + 1.21) + 0.38 * retreat - 0.052 * far.y
    accent.position.z += -retreat - 0.27 * turn - 0.21 * pointer.y - 0.13 * far.x + 0.19 * far.y
    accent.rotation.x += 0.19 * tilt + 0.13 * pointer.y + 0.082 * far.y + lift
    accent.rotation.y += -0.23 * turn + 0.14 * pointer.x - 0.61 * retreat + 0.105 * far.x
    accent.rotation.z += -0.16 * fin - lift + 0.087 * far.x - 0.06 * far.y
    accent.scale.multiplyScalar(1 - 0.38 * retreat)
    rack = 0.32 + 0.42 * turn + 0.23 * tilt + 0.45 * near.x - 0.29 * far.y
    aperture =
      (phone ? 0.505 : 0.8) +
      0.52 * Math.min(1, Math.hypot(near.x, near.y)) +
      0.25 * retreat +
      0.46 * Math.sin(change * Math.PI)
    return amount * (1 - 0.22 * zoom)
  }

  function photograph(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, pointer: T.Vector2, h: number) {
    if (!isVisible) return
    middle.copy(main.position).addScaledVector(main.up, 0.04)
    middle.z += 0.21
    tip.set(0.48, 0.37, 0.06).multiply(accent.scale).applyQuaternion(accent.quaternion).add(accent.position)
    key.shadow.needsUpdate = true
    if (focus.amount.value > 0.002) {
      renderer.setRenderTarget(plate)
      renderer.clear()
      renderer.render(scene, camera)
    }

    trail.root.visible = false
    // Reuse a single shadow map across the three simultaneous viewpoints.
    try {
      accent.visible = false
      if (exposure.x > 0.001) nearView.expose(renderer, scene, middle)
      accent.visible = exposure.y > 0.001
      main.visible = false
      if (accent.visible) farView.expose(renderer, scene, tip)
    } finally {
      main.visible = exposure.x > 0.001
      accent.visible = exposure.y > 0.001
    }

    const z = focus.gateDistance.value
    const projection = camera.projectionMatrix.elements
    focus.frame.value.set((2 * z) / projection[0], (2 * z) / projection[5])
    focus.texel.value.set(1 / (h * camera.aspect), 1 / h)
    middle.project(camera)
    tip.project(camera)
    focus.centres.value.set(middle.x, middle.y, tip.x, tip.y)
    const interest = (pt: T.Vector3) =>
      Math.exp(-12 * ((pt.x - pointer.x) ** 2 * camera.aspect ** 2 + (pt.y + pointer.y) ** 2))
    const attention = rack + 1.17 * interest(middle) - 1.42 * interest(tip)
    focus.lens.value.set(camera.near, camera.far, z - attention, aperture * Math.min(1.32, h / 1000))
  }

  function composite(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera) {
    if (isVisible && focus.amount.value > 0.002) renderer.render(overlay, camera)
  }
  function mirror(renderer: T.WebGLRenderer, camera: T.Camera) {
    if (!isVisible) return
    key.shadow.needsUpdate = true
    scene.scale.y = -1
    scene.position.y = -3.585
    renderer.render(scene, camera)
    scene.scale.y = 1
    scene.position.y = 0
  }

  return { skin, plate, nearView, farView, exposure, compose, photograph, composite, mirror }
}
