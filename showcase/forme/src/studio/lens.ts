import {
  ACESFilmicToneMapping,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShadowMaterial,
  Vector3,
  WebGLRenderer,
  type Object3D,
  type Material,
} from 'three'
import { clamp, mix } from '../score'

export interface Pose {
  height: number
  elevation: number
  x: number
  y: number
  target: Vector3
  azimuth: number
  fov: number
}
export const frame = (
  height: number,
  elevation: number,
  x: number,
  y: number,
  target: Vector3,
  azimuth = 0,
  fov = 19,
): Pose => ({ height, elevation, x, y, target, azimuth, fov })

export function blendPose(a: Pose, b: Pose, k: number): Pose {
  return frame(
    mix(a.height, b.height, k),
    mix(a.elevation, b.elevation, k),
    mix(a.x, b.x, k),
    mix(a.y, b.y, k),
    a.target.clone().lerp(b.target, k),
    mix(a.azimuth, b.azimuth, k),
    mix(a.fov, b.fov, k),
  )
}

export function aim(camera: PerspectiveCamera, p: Pose) {
  const distance = (p.height * 0.5) / Math.tan((p.fov * Math.PI) / 360)
  camera.fov = p.fov
  camera.position.setFromSphericalCoords(distance, Math.PI * 0.5 - p.elevation, p.azimuth).add(p.target)
  camera.lookAt(p.target)
  camera.updateProjectionMatrix()
  // Optical shift keeps architectural verticals straight off-centre.
  camera.projectionMatrix.elements[8] = 1 - p.x * 2
  camera.projectionMatrix.elements[9] = p.y * 2 - 1
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
}

export class Studio {
  gl: WebGLRenderer
  scene = new Scene()
  camera = new PerspectiveCamera(19, 1, 0.015, 140)
  sun = new DirectionalLight('#ffdfbb', 3.42)
  fill = new HemisphereLight('#ffefe3', '#d6a789', 0.28)
  bounce = new DirectionalLight('#fff2e8', 0.52)
  ground = new Mesh(
    new PlaneGeometry(34, 34),
    new ShadowMaterial({ color: 0x160b05, opacity: 0.68, depthWrite: false }),
  )
  width = 0
  height = 0
  ratio = 1
  occlusion = 1
  private reducePasses = false
  private maxRatio = 1
  private cost = 16
  private lastCheck = 0
  constructor(
    canvas: HTMLCanvasElement,
    readonly small: boolean,
  ) {
    this.gl = new WebGLRenderer({
      canvas,
      powerPreference: 'high-performance',
      antialias: true,
      alpha: false,
    })
    const gl = this.gl
    gl.autoClear = false
    gl.toneMapping = ACESFilmicToneMapping
    gl.toneMappingExposure = 1
    gl.shadowMap.enabled = true
    gl.shadowMap.type = PCFShadowMap
    this.scene.add(this.sun, this.sun.target, this.fill, this.bounce, this.ground)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.setScalar(small ? 1024 : 2048)
    this.sun.shadow.normalBias = 0.0016
    this.sun.shadow.bias = -0.00016
    this.sun.shadow.radius = 5
    this.sun.position.set(-4, 3, 1.4)
    this.setFrustum(1.45)
    this.bounce.position.set(1, 2, -3)
    this.ground.rotation.x = -Math.PI * 0.5
    this.ground.receiveShadow = true
    this.ground.renderOrder = 0
    this.resize()
  }
  setFrustum(span: number) {
    const cam = this.sun.shadow.camera
    if (cam.right === span) return
    Object.assign(cam, { left: -span, right: span, bottom: -span, top: span, near: 0.025, far: 30 })
    cam.updateProjectionMatrix()
  }
  resize() {
    const { clientWidth: w, clientHeight: h } = this.gl.domElement
    if (!w || !h) return
    this.camera.aspect = w / h
    this.width = w
    this.height = h
    this.maxRatio = clamp(
      Math.min(window.devicePixelRatio, Math.sqrt((this.small ? 1650000 : 3550000) / w / h)),
      0.8,
      2.25,
    )
    this.ratio = this.maxRatio
    this.gl.setDrawingBufferSize(w, h, this.ratio)
  }
  adapt(clock: number, dt: number) {
    if (dt > 0 && dt < 500) this.cost = mix(this.cost, Math.min(dt, 68), 0.065)
    this.occlusion = mix(this.occlusion, this.reducePasses ? 0 : 1, 0.1)
    if (clock < this.lastCheck + 2.8) return
    this.lastCheck = clock
    if (this.cost > 21) this.reducePasses = true
    if (this.cost < 17.35 && this.ratio >= this.maxRatio - 0.045) this.reducePasses = false
    const delta = this.cost > 23 ? -0.18 : this.cost < 17.7 ? 0.1 : 0
    const quality = clamp(this.ratio + delta, Math.min(this.maxRatio, 0.8), this.maxRatio)
    if (Math.abs(this.ratio - quality) > 0.04) {
      this.ratio = quality
      this.gl.setDrawingBufferSize(this.width, this.height, quality)
    }
  }
  dispose() {
    disposeNode(this.scene)
    this.sun.shadow.dispose()
    this.gl.dispose()
  }
}

export function disposeNode(root: Object3D) {
  const materials = new Set<Material>()
  root.traverse((o) => {
    for (const t of o.userData.disposeMaps ?? []) t.dispose()
    const m = o as Mesh
    if (m.geometry) m.geometry.dispose()
    if (m.material) for (const mat of [m.material].flat()) materials.add(mat)
    if ('isInstancedMesh' in m && 'dispose' in m && typeof m.dispose === 'function') m.dispose()
  })
  for (const m of materials) m.dispose()
}
