import * as T from 'three'
import {ease,sortie} from './airspace.js'

// A single projector drives the lens, atmospheric scattering and surface light.
// Pivot at the winch under the gondola and keep the near plane clear of its keel.
export function createSearchlight(scene,patrol){
 const spot=new T.SpotLight(0xc6eaff,0,55,.105,.81)
 spot.name='巡邏艇探照燈'
 spot.castShadow=true
 spot.shadow.mapSize.set(512,512)
 spot.shadow.camera.near=.28
 spot.shadow.bias=-.000018
 spot.shadow.normalBias=.024
 const head=new T.Group()
 const casing=new T.Mesh(new T.CylinderGeometry(.213,.158,.248,20),new T.MeshStandardMaterial({color:0x80502f,metalness:.74,roughness:.38}))
 casing.rotation.x=Math.PI/2
 const glass=new T.Mesh(new T.SphereGeometry(.183,20,10),new T.MeshBasicMaterial())
 glass.scale.z=.44
 glass.position.z=.125
 head.add(casing,glass)
 scene.add(head,spot,spot.target)
 const white=new T.Color(0xb5e5ff),warning=new T.Color(0xff5326)
 const target=spot.target.position,locked=new T.Vector3()
 function update(g,t,menu){
   const on=g.level!==3&&g.winT<sortie.hit
   spot.shadow.autoUpdate=on
   head.visible=on
   if(!on){spot.intensity=0;return}
   const p=g.p,shot=g.shots[0]
   // Sweep along the roof line. Jumping and wall running must not drag the
   // light into midair. Blend onto the fixed firing mark and ease back out.
   const s=(menu?0:p.s)+13+Math.sin(.56*t)*3.8
   const roof=g.c.path(s)
   target.set((menu?roof.x:.72*p.x+.28*roof.x)+Math.sin(.85*t)*4.55,roof.y,-s)
   let lock=0
   if(shot){
     const age=g.t-shot.at
     lock=ease(age,-1.65,-1.35)*(1-ease(age,.12,.76))
     target.lerp(locked.set(shot.x,shot.y,-shot.s),lock)
   }
   if(p.win)target.lerp(locked.set(p.x,p.y,-p.s),ease(g.winT,0,.64))
   head.position.set(0,-.21,0).applyQuaternion(patrol.group.quaternion).add(patrol.group.position)
   head.lookAt(target)
   spot.position.copy(head.position)
   const range=target.distanceTo(spot.position)
   const power=1-ease(g.winT,sortie.first,sortie.hit)
   spot.color.copy(white).lerp(warning,lock)
   spot.intensity=Math.min(1800,range*range*(.90+.45*lock))*power
   spot.userData.mistGain=power*(g.level===1?1.9:.95)*(1+lock*.64)
   glass.material.color.copy(spot.color).multiplyScalar(8*power)
 }
 return {spot,update}
}

// Integrate the lit air only between the eye and the nearest solid surface.
// The scene and the projector each supply a depth test, so a girder can cut
// a shadow through the fog even when the camera looks along the beam.
export function createLightShaft(renderer,cam,frame){
 frame.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType)
 const haze=new T.WebGLRenderTarget(2,2,{type:frame.texture.type,depthBuffer:false})
 const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const vertexShader='varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}'
 const uniforms={
  depthMap:{value:frame.depthTexture},projector:{value:null},
  toLight:{value:new T.Matrix4()},frustum:{value:new T.Vector4()},
  tint:{value:new T.Color()},steps:{value:24},cone:{value:new T.Vector4()}
 }
 const integrate=new T.ShaderMaterial({
  uniforms,vertexShader,depthWrite:false,depthTest:false,
  fragmentShader:`
  #include <packing>
  varying vec2 uv0;
  uniform sampler2D depthMap,projector;
  uniform mat4 toLight;
  uniform vec4 frustum;
  uniform vec3 tint;
  uniform vec4 cone;
  uniform int steps;
  // Clip in homogeneous shadow coordinates before marching. No samples
  // outside the viewing ray's intersection with the light frustum.
  void clipPlane(float origin,float slope,inout vec2 span){
    if(abs(slope)<1.e-7){if(origin<0.)span.y=-1.;return;}
    float x=-origin/slope;
    if(slope>=0.)span.x=max(span.x,x);
    else span.y=min(span.y,x);
  }
  void main(){
    gl_FragColor=vec4(0.);
    vec3 ray=vec3((uv0*2.-1.)*frustum.xy,-1.);
    float depth=texture2D(depthMap,uv0).x;
    vec2 span=vec2(frustum.z,-perspectiveDepthToViewZ(depth,frustum.z,frustum.w));
    vec4 o=toLight[3],v=toLight*vec4(ray,0.);
    clipPlane(o.x,v.x,span);clipPlane(o.w-o.x,v.w-v.x,span);
    clipPlane(o.y,v.y,span);clipPlane(o.w-o.y,v.w-v.y,span);
    clipPlane(o.z,v.z,span);clipPlane(o.w-o.z,v.w-v.z,span);
    if(span.y<=span.x)return;
    vec4 a=o+v*span.x,b=o+v*span.y;
    float ds=(span.y-span.x)*length(ray)/float(steps);
    float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float sum=0.;
    for(int j=0;j<36;j++){
      if(j>=steps)break;
      float u=(float(j)+noise)/float(steps);
      vec4 q=mix(a,b,u);
      vec3 p=q.xyz/q.w;
      vec2 r=(p.xy*2.-1.)*cone.x;
      float ca=inversesqrt(1.+dot(r,r));
      float mask=smoothstep(cone.y,cone.z,ca);
      if(mask<=0.)continue;
      float blocker=unpackRGBAToDepth(texture2D(projector,p.xy));
      float visible=step(p.z-.000008,blocker);
      float d=q.w/ca;
      float falloff=1.-smoothstep(cone.w*.51,cone.w,d);
      sum+=visible*mask*mask*falloff/(d*d+26.);
    }
    gl_FragColor=vec4(tint*(1.-exp(-sum*ds*24.)),1.);
  }`
 })
 const add=new T.ShaderMaterial({
  uniforms:{mist:{value:haze.texture}},vertexShader,depthTest:false,depthWrite:false,
  blending:T.AdditiveBlending,transparent:true,
  fragmentShader:'varying vec2 uv0;uniform sampler2D mist;void main(){gl_FragColor=texture2D(mist,uv0);}'
 })
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),integrate)
 quad.frustumCulled=false
 return function scatter(spot,quality){
   if(!spot?.intensity||!spot.shadow.map)return
   const scale=.25+quality*.125
   haze.setSize(Math.ceil(frame.width*scale),Math.ceil(frame.height*scale))
   uniforms.steps.value=quality===2?30:quality===1?20:12
   uniforms.toLight.value.multiplyMatrices(spot.shadow.matrix,cam.matrixWorld)
   uniforms.projector.value=spot.shadow.map.texture
   const m=cam.projectionMatrix.elements
   uniforms.frustum.value.set(1/m[0],1/m[5],cam.near,cam.far)
   uniforms.cone.value.set(Math.tan(spot.angle),Math.cos(spot.angle),Math.cos(spot.angle*(1-spot.penumbra)),spot.distance)
   uniforms.tint.value.copy(spot.color).multiplyScalar(spot.userData.mistGain)
   quad.material=integrate
   renderer.setRenderTarget(haze);renderer.render(quad,camera)
   quad.material=add
   renderer.setRenderTarget(frame);renderer.render(quad,camera)
 }
}
