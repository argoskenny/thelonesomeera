import * as T from 'three'
import { foreground } from './foreground'
import type { Skin } from './plant-surface'
import type { Shot } from './shots'
import fragmentShader from './lens.frag?raw'

// Two transparent HDR images keep a soft edge in front of an in-focus
// product and vice versa. Never convolve the page controls or type.
export function lens(skin: Skin, env: T.DataTexture, mobile: boolean, hdr: boolean) {
  function plate() {
    return new T.WebGLRenderTarget(1, 1, {
      type: hdr ? T.HalfFloatType : T.UnsignedByteType,
      depthTexture: new T.DepthTexture(1, 1),
      minFilter: T.LinearMipmapLinearFilter,
      generateMipmaps: true,
    })
  }
  const far = plate(),
    near = plate()
  const subject = foreground(skin, env, mobile, far.texture)
  const uniforms = {
    subject: { value: near.texture },
    subjectZ: { value: near.depthTexture },
    product: { value: far.texture },
    productZ: { value: far.depthTexture },
    aperture: { value: new T.Vector4() },
    focus: { value: new T.Vector4() },
    opacity: { value: 0 },
    portrait: { value: false },
    strength: { value: 0 },
  }
  const composite = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      vertexShader: 'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader,
      defines: { SAMPLES: mobile ? 8 : 14 },
    }),
  )
  composite.frustumCulled = false
  // Compile the linear and display variants before the first selection.
  // Keep the full-size pair lazy on devices using reduced motion.
  async function prime(renderer: T.WebGLRenderer, camera: T.Camera, screen: T.Camera, scene: T.Scene) {
    const previous = renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(far)
      const base = renderer.compileAsync(scene, camera)
      renderer.setRenderTarget(near)
      const macro = renderer.compileAsync(subject.scene, camera)
      renderer.setRenderTarget(null)
      await Promise.all([base, macro, renderer.compileAsync(composite, screen)])
    } finally {
      renderer.setRenderTarget(previous)
    }
  }

  function begin(renderer: T.WebGLRenderer) {
    const h = renderer.domElement.height,
      w = renderer.domElement.width
    const res = Math.min(1, (mobile ? 880 : 1320) / h)
    far.setSize(Math.ceil(w * res), Math.ceil(h * res))
    near.setSize(far.width, far.height)
    renderer.setRenderTarget(far)
    renderer.clear()
  }
  function expose(
    renderer: T.WebGLRenderer,
    camera: T.PerspectiveCamera,
    move: Shot,
    id: number,
    t: number,
    portrait: boolean,
  ) {
    const scale = portrait ? 0.43 : 1
    const setback = portrait ? 0.68 : 0
    subject.pose(camera, id, t, scale, setback)
    renderer.setRenderTarget(near)
    renderer.clear()
    if (move.near > 0.001) renderer.render(subject.scene, camera)
    // Interpolate in dioptres. Hold the focus on the passing texture
    // for a beat, then let it fall back onto the front face of the glass.
    const bottle = camera.position.length() - 0.64
    const petal =
      scale *
      (setback + T.MathUtils.clamp(2.67 - 10.1 * (t - 0.475) - [0.18, 0.09, 0.335, 0.205][id], 2.19, 4.3))
    const focus = T.MathUtils.lerp(1 / bottle, 1 / petal, move.rack)
    uniforms.focus.value.set(camera.near, camera.far, focus, bottle)
    uniforms.aperture.value.set(
      1 / far.width,
      1 / far.height,
      far.height * (portrait ? 0.026 : 0.047) * scale,
      petal,
    )
    uniforms.opacity.value = move.near
    uniforms.strength.value = move.rack
    uniforms.portrait.value = portrait
  }
  return { prime, begin, expose, composite }
}
