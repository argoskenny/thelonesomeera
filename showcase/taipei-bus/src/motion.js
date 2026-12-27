import * as T from 'three'

// Both colour and motion are rasterised by the same depth test. The history
// position is interpolated in homogeneous space, including the previous W.
// Current UV - previous UV includes subpixel jitter for the temporal resolve.
const velocityOutput = `
  layout(location=1) out highp vec4 motionDepth;
  layout(location=2) out highp vec4 surfaceData;
  vec2 octEncode(vec3 v) {
    v/=dot(abs(v),vec3(1.));
    vec2 side=v.xy;
    if(v.z<0.) side=(1.-abs(v.yx))*(step(vec2(0.),v.xy)*2.-1.);
    return side*.5+.5;
  }
`
const vertexPrelude = 'varying highp vec3 oldClip; uniform mat4 toHistory;\n'
const skeleton = `
  uniform highp sampler2D oldBones;
  uniform bool validPose;
  mat4 previousJoint(float joint) {
    int size=textureSize(oldBones,0).x;
    int i=int(joint)*4;
    ivec2 xy=ivec2(i%size,i/size);
    return mat4(texelFetch(oldBones,xy,0),texelFetchOffset(oldBones,xy,0,ivec2(1,0)),
      texelFetchOffset(oldBones,xy,0,ivec2(2,0)),texelFetchOffset(oldBones,xy,0,ivec2(3,0)));
  }
`

// Save only the *rendered* poses. Several 60 Hz simulation ticks can run
// between displays, and LOD changes can move an actor to another batch.
export function createMotion(bus) {
  const sky={value:new T.Matrix4()}, world={value:new T.Matrix4()}, cabin={value:new T.Matrix4()}
  const lastVP={value:new T.Matrix4()}, pixel={value:new T.Vector2()}
  const inverse=new T.Matrix4(), previousBus=new T.Matrix4(), current=new T.Matrix4()
  const lastEye=new T.Vector3()
  const previousActors=new WeakMap()
  const lastRig=new WeakMap()
  const skins=[]
  const busSurfaces=new WeakSet()
  bus.traverse(o=>{
    if(o.material) busSurfaces.add(o.material)
  })

  function instances(mesh) {
    const delta=mesh.geometry.attributes.lastPose
    const visible=mesh.userData.actors
    for(let i=0;i<mesh.count;i++) {
      const v=visible[i], last=v && previousActors.get(v)
      if(!last || Math.abs(last.x-v.x)+Math.abs(last.z-v.z)>4) {
        delta.setXYZW(i,0,0,1,0)
      } else {
        const a=last.yaw-v.yaw
        delta.setXYZW(i,last.x-v.x,last.z-v.z,Math.cos(a),Math.sin(a))
      }
    }
    delta.clearUpdateRanges()
    delta.addUpdateRange(0,mesh.count*4)
    delta.needsUpdate=true
  }

  function decorate(shader,material,actor,skin) {
    const passive=material.transparent && !material.depthWrite
    // Opaque surfaces can use the spare motion alpha to mark articulated
    // detail. Preserve the zero/one blending convention for transparent glass.
    const detail=skin || material.userData.fareDetail
    const surface=material.isMeshStandardMaterial?
      'vec4(octEncode(normal),roughnessFactor,1.)':'vec4(.5,.5,1.,1.)'
    shader.fragmentShader=velocityOutput+shader.fragmentShader
      .replace(/}\s*$/,passive ? 'motionDepth=vec4(0.);surfaceData=vec4(0.);}' : `
        vec2 past=oldClip.xy*(.5/max(.001,oldClip.z))+.5;
        vec2 velocity=oldClip.z>0.?gl_FragCoord.xy*filmPixel-past:vec2(0.);
        motionDepth=vec4(velocity,${material.userData.sky?'1100.':'oldClip.z'},${detail?'.5':'1.'});
        surfaceData=${surface};
      }`)
    // A transparent layer without depth (e.g. windshield droplets) must not
    // replace the motion of the world behind it. Its secondary alpha is zero.
    if(passive) return
    shader.fragmentShader='varying highp vec3 oldClip; uniform vec2 filmPixel;\n'+shader.fragmentShader
    shader.uniforms.filmPixel=pixel
    shader.uniforms.toHistory=actor||skin?lastVP:material.userData.sky?sky:busSurfaces.has(material)?cabin:world
    let prefix='', previous='oldClip=(toHistory*gl_Position).xyw;'
    if(actor) {
      prefix='attribute vec4 lastPose;\n'
      previous=`
        vec4 p=instanceMatrix*vec4(transformed,1.);
        p.xz=mat2(lastPose.z,-lastPose.w,lastPose.w,lastPose.z)*(p.xz-instanceMatrix[3].xz)
             +instanceMatrix[3].xz+lastPose.xy;
        oldClip=(toHistory*modelMatrix*p).xyw;`
    } else if(skin) {
      prefix=skeleton
      shader.uniforms.oldBones=skin.bones
      shader.uniforms.validPose=skin.valid
      // GLTFLoader uses attached bind mode. Bone matrices already carry
      // the full previous world transform, including the passenger's bus.
      previous=`
        mat4 joints=previousJoint(skinIndex.x)*skinWeight.x + previousJoint(skinIndex.y)*skinWeight.y
          + previousJoint(skinIndex.z)*skinWeight.z + previousJoint(skinIndex.w)*skinWeight.w;
        oldClip=validPose?(toHistory*joints*bindMatrix*vec4(position,1.)).xyw:vec3(0.);`
    }
    shader.vertexShader=vertexPrelude+prefix+shader.vertexShader.replace(/}\s*$/,previous+'\n}')
  }
  function register(o,mat) {
    const actor=!!o.userData.actors
    const skin=o.isSkinnedMesh ? lastRig.get(o) : null
    return shader=>decorate(shader,mat,actor,skin)
  }
  function stage(o) {
    if(o.userData.actors && o.count) instances(o)
    if(!o.isSkinnedMesh) return
    if(!lastRig.has(o)){
      const rig=o.skeleton
      if(!rig.boneTexture) rig.computeBoneTexture()
      const {width,height,data}=rig.boneTexture.image
      const tex=new T.DataTexture(data.slice(),width,height,T.RGBAFormat,T.FloatType)
      tex.needsUpdate=true
      lastRig.set(o,{bones:{value:tex},valid:{value:false}})
      // Each visible copy has independent bone history, even when the
      // same model queues outside and sits inside at the same time.
      const original=o.material
      o.material=original.clone()
      o.material.onBeforeCompile=original.onBeforeCompile
    }
    // An off-stage rig can be assigned to another person between two
    // displayed frames, even if there was no frame with it visibly absent.
    if(o.userData.newPose){
      lastRig.get(o).valid.value=false
      o.userData.newPose=false
    }
    skins.push(o)
  }
  function begin(camera,w,h,cut) {
    pixel.value.set(1/w,1/h)
    current.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    if(cut) {
      lastVP.value.copy(current)
      previousBus.copy(bus.matrixWorld)
      lastEye.copy(camera.position)
    }
    inverse.copy(current).invert()
    world.value.multiplyMatrices(lastVP.value,inverse)
    lastEye.sub(camera.position)
    sky.value.makeTranslation(lastEye.x,lastEye.y,lastEye.z).premultiply(lastVP.value).multiply(inverse)
    lastEye.copy(camera.position)
    cabin.value.copy(bus.matrixWorld).invert().premultiply(previousBus).premultiply(lastVP.value).multiply(inverse)
  }
  function end(actors) {
    lastVP.value.copy(current)
    previousBus.copy(bus.matrixWorld)
    for(const mesh of actors.children) {
      const visible=mesh.userData.actors
      if(!visible) continue
      for(let i=0;i<mesh.count;i++) {
        const v=visible[i]
        if(!v) continue
        let old=previousActors.get(v)
        if(!old) previousActors.set(v,old={})
        old.x=v.x;old.z=v.z;old.yaw=v.yaw
      }
    }
    for(const o of skins) {
      const {bones,valid}=lastRig.get(o)
      valid.value=true
      const tex=bones.value
      tex.image.data.set(o.skeleton.boneMatrices)
      tex.needsUpdate=true
    }
    skins.length=0
  }
  return {stage,register,begin,end}
}
