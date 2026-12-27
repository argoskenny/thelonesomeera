import * as T from 'three'
import { finishes } from './surfaces.js'

const vertex = /* glsl */ `
  varying vec4 lastClip;
  uniform mat4 lastTransform;
  #if defined(USE_SKINNING) || defined(USE_INSTANCING)
    uniform highp sampler2D poseHistory;
    mat4 previousMatrix(int i) {
      return mat4(texelFetch(poseHistory,ivec2(0,i),0),texelFetch(poseHistory,ivec2(1,i),0),
                  texelFetch(poseHistory,ivec2(2,i),0),texelFetch(poseHistory,ivec2(3,i),0));
    }
  #endif
`
const project = /* glsl */ `
  #ifdef USE_SKINNING
    mat4 pose = previousMatrix(int(skinIndex.x))*skinWeight.x
              + previousMatrix(int(skinIndex.y))*skinWeight.y
              + previousMatrix(int(skinIndex.z))*skinWeight.z
              + previousMatrix(int(skinIndex.w))*skinWeight.w;
    lastClip=lastTransform*pose*skinVertex;
  #elif defined(USE_INSTANCING)
    lastClip=lastTransform*previousMatrix(gl_InstanceID)*vec4(localVertex,1.);
  #else
    lastClip=lastTransform*vec4(localVertex,1.);
  #endif
`
const fragment = /* glsl */ `
  varying vec4 lastClip;
  uniform vec4 pixelJitter;
  layout(location=1) out highp vec4 motionDepth;
`
const storeMotion = /* glsl */ `
  vec2 delta=gl_FragCoord.xy*pixelJitter.xy-.5 - lastClip.xy*(.5/max(.001,lastClip.w)) - pixelJitter.zw;
  // No exposure trail for newly visible slots, respawns or teleports.
  if(lastClip.w<=0. || dot(delta,delta)>.018)delta=vec2(0.);
  motionDepth=vec4(delta,1./gl_FragCoord.w,gl_FragColor.a);
`
const append = (source, part) => source.slice(0, source.lastIndexOf('}')) + '\n' + part + '\n}'

// Each material instance needs its own previous transform even when meshes
// share geometry and programs. Shadows use Three's separate depth material.
export function motionField(scene, enabled) {
  const surface = finishes()
  const bound = new WeakMap()
  const originals = new WeakMap()
  const clip = new T.Matrix4()
  const pixelJitter = new T.Vector4()
  const visible = []
  let frame = 0
  function register(obj) {
    const original = obj.material
    const owner = originals.get(original)
    const mat = owner ? original.clone() : original
    const compile = owner?.compile || original.onBeforeCompile
    const key = owner?.key || original.customProgramCacheKey()
    originals.set(mat, { compile, key })
    obj.material = mat
    surface(obj, mat)
    const history = { matrix: new T.Matrix4(), frame: -1, obj }
    bound.set(obj, history)
    if (!enabled) {
      mat.onBeforeCompile = compile
      return history
    }
    // Additive light, transparent smoke and contact decals must not replace
    // the underlying opaque depth. Fire, by contrast, has a moving wick.
    const decal = !mat.depthWrite && !mat.isShaderMaterial
    const rows = decal ? 0 : obj.skeleton?.bones.length || obj.instanceMatrix?.count
    if (rows) {
      history.pose = new T.DataTexture(new Float32Array(16 * rows), 4, rows, T.RGBAFormat, T.FloatType)
      history.pose.needsUpdate = true
    }
    const light = !decal && mat.toneMapped === false && mat.isMeshBasicMaterial && mat.name !== 'Ximen skyline'
    mat.customProgramCacheKey = () => key + '-mrt-' + Number(decal) + '-' + Number(light)
    mat.onBeforeCompile = (shader, renderer) => {
      compile.call(mat, shader, renderer)
      const emission = light ? 'gl_FragColor.rgb *= 2.14;' : ''
      if (decal) {
        shader.fragmentShader =
          'layout(location=1) out highp vec4 motionDepth;\n' +
          append(shader.fragmentShader, emission + 'motionDepth=vec4(0.);')
        return
      }
      Object.assign(shader.uniforms, {
        lastTransform: { value: history.matrix },
        pixelJitter: { value: pixelJitter },
        poseHistory: { value: history.pose },
      })
      shader.vertexShader =
        vertex +
        append(
          shader.vertexShader,
          project.replaceAll('localVertex', mat.isShaderMaterial ? 'position' : 'transformed'),
        )
      shader.fragmentShader = fragment + append(shader.fragmentShader, emission + storeMotion)
    }
    return history
  }
  function collect(obj) {
    if (!obj.material) return
    const state = bound.get(obj) || register(obj)
    if (!enabled || (!obj.material.depthWrite && !obj.material.isShaderMaterial)) return
    if (state.frame !== frame - 1) state.matrix.elements.fill(0)
    visible.push(state)
  }
  return {
    registerAll() {
      scene.traverse((obj) => {
        if (obj.material && !bound.has(obj)) register(obj)
      })
    },
    prepare(width, height, jx, jy) {
      frame++
      pixelJitter.set(1 / width, 1 / height, jx / width, jy / height)
      scene.traverseVisible(collect)
    },
    capture(camera) {
      clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      for (const h of visible) {
        const mesh = h.obj
        h.matrix.multiplyMatrices(clip, mesh.matrixWorld)
        if (mesh.isSkinnedMesh) h.matrix.multiply(mesh.bindMatrixInverse)
        if (h.pose) {
          const data = h.pose.image.data
          const palette = mesh.skeleton?.boneMatrices || mesh.instanceMatrix.array
          data.set(palette.subarray(0, data.length))
          h.pose.needsUpdate = true
        }
        h.frame = frame
      }
      visible.length = 0
    },
  }
}
