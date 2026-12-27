import * as T from 'three'
import { motionField } from './velocity.js'
import { resolve, glare, finish } from './optics.js'

function target(opts) {
  return new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false, ...opts })
}

const triangle = new T.BufferGeometry()
triangle.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
const screenCamera = new T.Camera()
function pass(renderer, fragment, inputs) {
  const uniforms = {}
  for (const name in inputs) uniforms[name] = { value: inputs[name] }
  const material = new T.RawShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    blending: T.NoBlending,
    glslVersion: T.GLSL3,
    vertexShader: `
      precision highp float;
      in vec3 position;
      out vec2 uv;
      void main(){uv=position.xy*.5+.5;gl_Position=vec4(position,1.);}
    `,
    fragmentShader:
      `
      precision highp float;
      in vec2 uv;
      out vec4 color;
    ` + fragment,
  })
  const mesh = new T.Mesh(triangle, material)
  mesh.frustumCulled = false
  return (output, changes) => {
    for (const name in changes) uniforms[name].value = changes[name]
    renderer.setRenderTarget(output)
    renderer.render(mesh, screenCamera)
  }
}

// Eight centred Halton(2,3) offsets, in physical pixels.
const samples = [
  [0, -1 / 6],
  [-0.25, 1 / 6],
  [0.25, -7 / 18],
  [-0.375, -1 / 18],
  [0.125, 5 / 18],
  [-0.125, -5 / 18],
  [0.375, 1 / 18],
  [-0.4375, 7 / 18],
]
export function cinema(renderer, scene, ground, reduced) {
  const hdr = !!scene.environment
  const flow = motionField(scene, hdr)
  function warmup(camera, rt = null) {
    flow.registerAll()
    renderer.setRenderTarget(rt)
    const ready = renderer.compileAsync(scene, camera)
    renderer.setRenderTarget(null)
    return ready
  }
  if (!hdr)
    return {
      warmup,
      reset() {},
      render(camera) {
        ground.frameSkyline(camera)
        flow.prepare(1, 1, 0, 0)
        renderer.render(scene, camera)
      },
    }
  const sceneRT = target({ count: 2, depthBuffer: true })
  const [radiance, field] = sceneRT.textures
  field.minFilter = field.magFilter = T.NearestFilter
  const history = [target(), target()]
  const tight = target(),
    wide = target(),
    soft = target()
  const pixel = new T.Vector2(),
    size = new T.Vector2(),
    radius = new T.Vector2()
  const projection = new T.Matrix4()
  const taa = pass(renderer, resolve, { radiance, field, pixel, previous: null, weight: 0 })
  const bloom = pass(renderer, glare, { source: null, radius, knee: 0 })
  const sources = ground.emitters.map(() => new T.Vector3())
  const irradiance = ground.emitters.map(() => new T.Color())
  const display = pass(renderer, finish, {
    sources,
    irradiance,
    inverseLens: null,
    image: null,
    field,
    tight: tight.texture,
    wide: soft.texture,
    pixel,
    quality: 0,
    shutter: 0,
    focalPixels: 0,
    night: 0,
  })
  let level = -1,
    frame = 0,
    prevX = 0,
    prevY = 0
  function reset() {
    frame = prevX = prevY = 0
  }
  function render(camera, dt, show) {
    renderer.getDrawingBufferSize(size)
    const { x: w, y: h } = size
    if (sceneRT.width !== w || sceneRT.height !== h || level !== show.quality) {
      level = show.quality
      reset()
      pixel.set(1 / w, 1 / h)
      for (const rt of [sceneRT, ...history]) rt.setSize(w, h)
      tight.setSize(Math.ceil(w / 4), Math.ceil(h / 4))
      wide.setSize(Math.ceil(w / 16), Math.ceil(h / 16))
      soft.setSize(wide.width, wide.height)
    }
    const [sx, y] = samples[frame % 8]
    const x = sx + 0.0546875
    ground.frameSkyline(camera)
    flow.prepare(w, h, x - prevX, y - prevY)
    projection.copy(camera.projectionMatrix)
    camera.projectionMatrix.elements[8] -= (2 * x) / w
    camera.projectionMatrix.elements[9] -= (2 * y) / h
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    renderer.setRenderTarget(sceneRT)
    renderer.render(scene, camera)
    flow.capture(camera)
    // Restore the lens for hit testing and HUD placement before compositing.
    camera.projectionMatrix.copy(projection)
    camera.projectionMatrixInverse.copy(projection).invert()
    const current = history[frame & 1]
    const first = frame === 0 || dt > 0.09
    taa(current, { previous: history[1 - (frame & 1)].texture, weight: first ? 0 : 1 })
    radius.copy(pixel)
    bloom(tight, { source: current.texture, knee: 1.4 })
    radius.set(1 / tight.width, 1 / tight.height)
    bloom(wide, { source: tight.texture, knee: 0 })
    radius.set(0.67 / wide.width, 0.67 / wide.height)
    bloom(soft, { source: wide.texture, knee: 0 })
    const shutter = first || reduced || level === 0 ? 0 : Math.min(0.52, 0.0058 / Math.max(dt, 0.001))
    for (const [i, lamp] of ground.emitters.entries()) {
      sources[i].copy(lamp.position).applyMatrix4(camera.matrixWorldInverse)
      irradiance[i].copy(lamp.color).multiplyScalar(0.0013 * lamp.intensity)
    }
    display(null, {
      inverseLens: camera.projectionMatrixInverse,
      image: current.texture,
      shutter,
      quality: level,
      night: show.night,
      focalPixels: h * projection.elements[5] * 0.5,
    })
    prevX = x
    prevY = y
    frame++
  }
  return { render, reset, warmup: (camera) => warmup(camera, sceneRT) }
}
