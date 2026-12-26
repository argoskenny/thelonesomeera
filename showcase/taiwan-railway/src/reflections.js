import * as T from 'three'

// One auxiliary view, shared between the laminated cab screen and the
// observation camera. Never draw a surface into its own reflection.
export function glazing(renderer,scene,cab,train,incoming) {
  const probe=new T.PerspectiveCamera()
  const target=new T.WebGLRenderTarget(384,224,{
    type:renderer.extensions.has('EXT_color_buffer_float') ||
      renderer.extensions.has('EXT_color_buffer_half_float')?T.HalfFloatType:T.UnsignedByteType
  })
  const image={value:target.texture}
  const directions={value:new T.Matrix4()}
  const live={value:0}
  const turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI)
  const rake=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.29)
  const rotation=new T.Matrix4()
  probe.userData.reflection=true
  target.texture.name='Glazing reflection'
  cab.traverse(mesh=>{
    if(mesh.material && !mesh.material.transparent)mesh.layers.enable(1)
  })

  let count=0
  function capture(mode,quality,cut) {
    live.value=Number(mode===1)
    if(mode!==0 && mode!==1)return
    if(cut)count=0
    if(count++%(mode===0?[9,6,4][quality]:[5,3,2][quality]))return
    const size=quality===0?224:384
    if(mode===0) {
      // Mirror the eye across the plane of the windshield at local z=-1.302.
      // The crop matches the physical dimensions of the screen.
      probe.layers.set(1)
      probe.position.set(0,2.65,-2.604).applyQuaternion(cab.quaternion).add(cab.position)
      probe.quaternion.copy(cab.quaternion).multiply(turn)
      probe.near=1.315
      probe.far=6
      probe.fov=T.MathUtils.radToDeg(2*Math.atan(.545/1.302))
      probe.aspect=2.57/1.09
    }else{
      // Curved nose. Project each reflected ray into a wide view from the
      // centre of the glass, falling back to the HDR probe at grazing angles.
      const front=train.children[0]
      probe.layers.set(0)
      probe.position.set(0,2.62,-10.06).applyQuaternion(front.quaternion).add(front.position)
      probe.quaternion.copy(front.quaternion).multiply(rake)
      probe.near=.32
      probe.far=3800
      probe.fov=110
      probe.aspect=1.65
    }
    target.setSize(size,Math.round(size/probe.aspect))
    probe.updateProjectionMatrix()
    probe.updateMatrixWorld()
    rotation.extractRotation(probe.matrixWorldInverse)
    directions.value.multiplyMatrices(probe.projectionMatrix,rotation)
    const self=train.visible, other=incoming.visible, bg=scene.background
    const pending=renderer.shadowMap.needsUpdate
    const previous=renderer.getRenderTarget()
    train.visible=incoming.visible=false
    scene.background=null
    renderer.shadowMap.needsUpdate=false
    try {
      renderer.setRenderTarget(target)
      renderer.render(scene,probe)
    } finally {
      renderer.setRenderTarget(previous)
      renderer.shadowMap.needsUpdate=pending
      train.visible=self
      incoming.visible=other
      scene.background=bg
    }
  }
  return {image,directions,live,capture}
}

export function glassShader(shader,reflection,interior) {
  shader.uniforms.glazingMap=reflection.image
  shader.uniforms.glazingProject=reflection.directions
  shader.uniforms.glazingLive=reflection.live
  shader.fragmentShader=`
    uniform sampler2D glazingMap;
    uniform mat4 glazingProject;
    uniform float glazingLive;
  `+shader.fragmentShader.replace('#include <opaque_fragment>',(interior?`
    vec2 panelUV=vec2(1.-vMapUv.x,vMapUv.y-.004);
    vec3 bounced=texture2D(glazingMap,panelUV).rgb;
    float cosTheta=inversesqrt(1.+dot((panelUV-.5)*vec2(1.974,.837),(panelUV-.5)*vec2(1.974,.837)));
    float reflectivity=.041+.959*pow(1.-cosTheta,5.);
    // Mix as premultiplied radiance, then restore straight alpha.
    float transmission=1.-diffuseColor.a;
    float alpha=diffuseColor.a+transmission*reflectivity;
    outgoingLight=(outgoingLight*diffuseColor.a+bounced*transmission*reflectivity)/alpha;
    diffuseColor.a=alpha;
  `:`
    if(glazingLive>.5) {
      vec3 sight=normalize(vViewPosition);
      vec3 r=inverseTransformDirection(reflect(-sight,normal),viewMatrix);
      vec4 clip=glazingProject*vec4(r,0.);
      vec2 screen=.5+.5*clip.xy/max(.001,clip.w);
      vec2 edge=min(screen,1.-screen);
      float valid=smoothstep(0.,.16,min(edge.x,edge.y))*step(.05,clip.w);
      float f=.043+.957*pow(1.-clamp(dot(normal,sight),0.,1.),5.);
      vec3 local=texture2D(glazingMap,screen).rgb;
      outgoingLight=mix(outgoingLight,totalDiffuse*.58+local*(.085+f),valid*.94);
    }
  `)+'\n#include <opaque_fragment>')
}
