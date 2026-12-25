import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { limits } from './street-layout.js'

// Reversed floating-point depth keeps millimetre-scale shopfront overlays
// distinct even across town. The default framebuffer has fixed-point depth,
// so use logarithmic depth when drawing directly to it or without clip control.
export function createRenderer(canvas,camera) {
  const options = {antialias:true, powerPreference:'high-performance'}
  const context = canvas.getContext('webgl2', options)
  if (!context) throw new Error('WebGL 2 unavailable')
  const post = !matchMedia('(pointer:coarse)').matches && !!context.getExtension('EXT_color_buffer_float')
  const reversed = post && !!context.getExtension('EXT_clip_control')
  const renderer = new T.WebGLRenderer({canvas,context,...options,
    reversedDepthBuffer:reversed, logarithmicDepthBuffer:!reversed})
  const effects = post && daylight(renderer,camera)
  function render(scene, lowQuality) {
    if (effects && !lowQuality) return effects(scene)
    if (effects) renderer.info.reset()
    renderer.render(scene,camera)
  }
  return { renderer, render }
}

// Keep the solar projection in world space. Unlike following a rounded
// camera position this leaves stationary edges on the same shadow texels.
const toSun = new T.Vector3(-28,37,20)
export const shadowReach = toSun.clone().multiplyScalar(32/toSun.y)
export function sunlight(capabilities, compact) {
  const sun = new T.DirectionalLight(0xffe4bb,5.05)
  sun.target.position.set(0,12,(limits.north+limits.south)/2)
  sun.position.copy(sun.target.position).addScaledVector(toSun,3.6)
  sun.castShadow = true
  const size = Math.min(capabilities.maxTextureSize,compact ? 2048 : 4096)
  sun.shadow.mapSize.set(size,Math.round(size*5/6))
  Object.assign(sun.shadow.camera,{left:-144,right:144,top:120,bottom:-120,near:1,far:360})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = (capabilities.reversedDepthBuffer ? 1 : -1)*.000035
  sun.shadow.normalBias = .027
  sun.shadow.radius = .88
  return sun
}

// Depth-aware ambient occlusion with a metric sampling radius. Use the closer
// derivative at depth edges to keep thin railings from smearing onto the sky.
function daylight(renderer, camera) {
  const size = new T.Vector2()
  const reversed = renderer.capabilities.reversedDepthBuffer
  const target = new T.WebGLRenderTarget(1, 1, {
    samples: 4, type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(1,1,reversed ? T.FloatType : T.UnsignedIntType)
  })
  const material = new T.ShaderMaterial({
    defines: { REVERSE_Z: Number(reversed) },
    uniforms: {
      logRange: { value: Math.log2(camera.far+1) },
      image: { value: target.texture }, depthMap: { value: target.depthTexture },
      size: { value: size }, inverseProjection: { value: camera.projectionMatrixInverse }
    },
    depthTest: false, depthWrite: false,
    vertexShader: `
      varying vec2 tex;
      void main(){ tex = uv; gl_Position=vec4(position.xy,0.,1.); }
    `,
    fragmentShader: `
      varying vec2 tex;
      uniform sampler2D image;
      uniform highp sampler2D depthMap;
      uniform vec2 size;
      uniform mat4 inverseProjection;
      uniform float logRange;

      vec3 pos(vec2 st) {
        float d = texture2D(depthMap,st).r;
        #if REVERSE_Z
          vec4 h = inverseProjection * vec4(st * 2. - 1.,d,1.);
          return h.xyz / h.w;
        #else
          vec4 ray = inverseProjection * vec4(st * 2. - 1.,0.,1.);
          return ray.xyz * ((exp2(d*logRange)-1.) / -ray.z);
        #endif
      }
      vec3 diff(vec3 pt, vec2 axis){
        vec3 a = pt - pos(tex-axis), b = pos(tex+axis) - pt;
        return abs(a.z) < abs(b.z) ? a : b;
      }
      void main() {
        vec3 col = texture2D(image,tex).rgb;
        vec3 pt = pos(tex);
        vec2 px = 1./size;
        vec2 xy = gl_FragCoord.xy;
        float rnd = fract(52.982 * fract(dot(xy,vec2(.0671,.00584))));
        if(pt.z > -80.) {
          vec3 N = normalize(cross(diff(pt,vec2(px.x,0.)),diff(pt,vec2(0.,px.y))));
          float scale = clamp(-size.y * .42 / pt.z, 5., 81.);
          float occ = 0.;
          float angle = rnd * 6.2832;
          vec2 ray = vec2(cos(angle),sin(angle));
          for (int i=0; i<16; ++i) {
            float r = (float(i)+.65)/16.;
            vec2 off = round(ray * (1.8 + scale*r*r));
            vec3 delta = pos(tex + off * px) - pt;
            float dist = length(delta);
            float contribution = max(0.,dot(N,delta)/max(.0001,dist)-.09);
            occ += contribution * (1. - smoothstep(.08,1.46,dist));
            ray = mat2(-.73737,.67549,-.67549,-.73737) * ray;
          }
          col *= 1.-min(.82,occ*.195)*(1.-smoothstep(38.,80.,-pt.z));
        }
        // Small, exposure-dependent halo at sunlit metal and glass edges.
        vec3 glow = vec3(0.);
        for (int i = 0; i<8; i++) {
          float a = float(i)*2.39996;
          vec3 sampleCol = texture2D(image,tex+vec2(cos(a),sin(a))*px*(2.+float(i)*1.42)).rgb;
          glow += min(vec3(3.),max(vec3(0.),sampleCol-.86));
        }
        col += glow*.012;
        // Cool ambient bounce in the shade and a warmer sunlit shoulder.
        float y = dot(col,vec3(.2126,.7152,.0722));
        col *= mix(vec3(.82,.965,1.05),vec3(1.045,1.025,.97),smoothstep(.08,1.2,y));
        col *= 1. - .67 * dot(tex-.5,tex-.5);
        gl_FragColor = vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb += .017*(rnd-.5);
      }
    `
  })
  const quad = new FullScreenQuad(material)
  renderer.info.autoReset = false
  return scene => {
    renderer.info.reset()
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x, size.y)
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    quad.render(renderer)
  }
}
