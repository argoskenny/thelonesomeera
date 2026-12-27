// One geometry pass, including the normal Three shadow pass, then one triangle.
// Depth and linear radiance share the same render target. No override material
// or cloned camera, so skinning, bent paper and cutout fabrics stay registered.
import * as THREE from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D radiance;
  uniform highp sampler2D depthMap;
  uniform vec2 texel;
  uniform vec2 planes;
  uniform float focus;
  uniform float focalPixels;
  uniform float portraitLens;

  // Perspective depth in room metres. The near and far planes remain those
  // of the actual shot, including the extreme close-up of the aunt.
  float depthAt(vec2 p) {
    return planes.x / (1.0 + texture2D(depthMap, p).r * planes.y);
  }

  // Opposing horizon slopes cancel on flat, tilted surfaces. Discard distant
  // discontinuities so a fighter doesn't cast an outline on the far wall.
  float valley(vec2 ray, float z, float radius) {
    vec2 d = z - vec2(depthAt(vUv + ray), depthAt(vUv - ray));
    vec2 horizon = d * inversesqrt(d * d + vec2(radius * radius));
    vec2 locality = 1.0 - smoothstep(vec2(0.047), vec2(0.24), abs(d));
    return max(0.0, dot(horizon, locality) - 0.094);
  }

  float ambient(float z) {
    float mpp = z / focalPixels;
    // Fixed screen-space jitter breaks up bands at fingers and seams without
    // introducing animated grain into flat skin or the paper envelope.
    float jitter = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));
    float pixels = clamp(0.033 / mpp, 2.0, 16.0) * (0.73 + 0.54 * jitter);
    vec2 stepUV = texel * pixels;
    float r = pixels * mpp;
    float coverage =
      valley(stepUV * vec2(0.52, 0.0), z, r * 0.52) +
      valley(stepUV * vec2(0.0, 0.66), z, r * 0.66) +
      valley(stepUV * vec2(0.84, 0.84), z, r * 1.19) +
      valley(stepUV * vec2(1.28, -1.28), z, r * 1.81);
    return 1.0 - min(0.33, coverage * 0.093);
  }

  // The centre of a bilinear tap touches four adjacent pixels. Suppress spill
  // across the focus plane so the red sleeve stays sharp against the window.
  void iris(inout vec4 sum, vec2 offset, float z) {
    vec2 p = vUv + offset;
    float weight = smoothstep(-0.18, 0.04, (depthAt(p) - z) / z);
    sum += vec4(texture2D(radiance, p).rgb, 1.0) * weight;
  }

  vec3 filterLens(vec3 center, float z) {
    float defocus = abs(z - focus) / max(z, 0.65 * focus);
    float coc = smoothstep(mix(0.24, 0.115, portraitLens), mix(0.72, 0.58, portraitLens), defocus);
    if (coc > 0.04) {
      vec2 r = texel * (0.92 + coc * mix(0.0019, 0.0034, portraitLens) / texel.y);
      vec4 sum = vec4(center, 1.0);
      iris(sum, r * vec2( 0.360,  0.190), z);
      iris(sum, r * vec2(-0.190,  0.360), z);
      iris(sum, r * vec2(-0.360, -0.190), z);
      iris(sum, r * vec2( 0.190, -0.360), z);
      iris(sum, r * vec2( 0.894,  0.081), z);
      iris(sum, r * vec2( 0.575,  0.689), z);
      iris(sum, r * vec2(-0.081,  0.894), z);
      iris(sum, r * vec2(-0.689,  0.575), z);
      iris(sum, r * vec2(-0.894, -0.081), z);
      iris(sum, r * vec2(-0.575, -0.689), z);
      iris(sum, r * vec2( 0.081, -0.894), z);
      iris(sum, r * vec2( 0.689, -0.575), z);
      return mix(center, sum.rgb / sum.a, smoothstep(0.04, 0.32, coc));
    }

    return center;
  }

  void main() {
    float z = depthAt(vUv);
    vec4 original = texture2D(radiance, vUv);
    vec3 c = filterLens(original.rgb, z) * ambient(z);
    // A slightly cooler toe, warm highlights, and a soft lens falloff.
    float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c *= mix(vec3(0.926, 0.968, 1.024), vec3(1.027, 1.0, 0.949), smoothstep(0.05, 0.80, luma));
    vec2 uv = vUv * 2.0 - 1.0;
    c *= 1.0 - 0.19 * smoothstep(0.19, 1.91, dot(uv, uv));
    gl_FragColor = vec4(c, original.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export class Post {
  constructor(renderer) {
    this.renderer = renderer
    this.size = new THREE.Vector2()
    if (!renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float')) {
      return
    }
    // On some mobile GPUs half-float colour attachments cannot be sampled
    // multiple times, even when ordinary canvas antialiasing is available.
    const gl = renderer.getContext()
    const msaa = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)
    const target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: msaa?.some((samples) => samples >= 2) ? 2 : 0,
      colorSpace: THREE.LinearSRGBColorSpace,
      depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
      generateMipmaps: false,
    })
    this.target = target
    target.texture.name = 'Red Envelope · linear HDR'
    const uniforms = {
      radiance: { value: target.texture },
      depthMap: { value: target.depthTexture },
      texel: { value: new THREE.Vector2() },
      planes: { value: new THREE.Vector2() },
      focalPixels: { value: 1 },
      focus: { value: 1 },
      portraitLens: { value: 0 },
    }
    this.uniforms = uniforms
    this.quad = new FullScreenQuad(
      new THREE.ShaderMaterial({
        name: 'Red Envelope · lens',
        vertexShader,
        fragmentShader,
        uniforms,
        blending: THREE.NoBlending,
        depthWrite: false,
        depthTest: false,
        toneMapped: true,
      }),
    )
  }

  draw(scene, camera, focusDistance, title = false) {
    const { renderer, target, uniforms } = this
    if (!target) return renderer.render(scene, camera)
    const previous = renderer.getRenderTarget()
    const face = renderer.getActiveCubeFace()
    const mip = renderer.getActiveMipmapLevel()
    if (previous) this.size.set(previous.width, previous.height)
    else renderer.getDrawingBufferSize(this.size)
    const { x: w, y: h } = this.size
    if (w < 1 || h < 1) return
    if (target.width !== w || target.height !== h) target.setSize(w, h)
    uniforms.texel.value.set(1 / w, 1 / h)
    uniforms.planes.value.set(camera.near, camera.near / camera.far - 1)
    uniforms.focalPixels.value = camera.projectionMatrix.elements[5] * h * 0.5
    uniforms.focus.value = Math.max(camera.near, focusDistance)
    uniforms.portraitLens.value = title ? 1 : 0

    // WebGLRenderer leaves the scene linear for an ordinary render target.
    // Its normal tone map and output transfer run exactly once, on the quad.
    try {
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
    } finally {
      renderer.setRenderTarget(previous, face, mip)
    }
    this.quad.render(renderer)
  }

  dispose() {
    this.quad?.material.dispose()
    this.quad?.dispose()
    this.target?.dispose()
    this.target = null
  }
}
