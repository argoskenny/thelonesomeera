import * as T from 'three'

// Rigid-body velocity buffer. Reproject the previous model transform with
// today's camera. Actor motion affects the exposure, a camera cut does not.
// Roof petals follow the sliding mount; the intra-petal hinge bend is omitted.
export function shutter(renderer,scene,camera){
 const target=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,magFilter:T.NearestFilter,minFilter:T.NearestFilter})
 const previous=new Map(),oldModel=new T.Matrix4()
 const pass=new T.ShaderMaterial({
   uniforms:{oldModel:{value:oldModel}},
   vertexShader:`
    #ifdef USE_INSTANCING
      attribute mat4 oldMount;
    #endif
    uniform mat4 oldModel;
    varying vec4 before,now;
    void main(){
      vec4 prev=vec4(position,1.),cur=prev;
      #ifdef USE_INSTANCING
        prev=oldMount*prev;
        cur=instanceMatrix*cur;
      #endif
      before=projectionMatrix*viewMatrix*oldModel*prev;
      now=projectionMatrix*modelViewMatrix*cur;
      gl_Position=now;
    }`,
   fragmentShader:`
    varying vec4 before,now;
    void main(){
      vec2 velocity=.5*(now.xy/now.w-before.xy/max(.1,before.w));
      gl_FragColor=vec4(velocity,now.w,1.);
    }`
 })
 pass.onBeforeRender=(renderer,scene,camera,geometry,part)=>{
   oldModel.copy(previous.get(part).world)
   pass.uniformsNeedUpdate=true
 }
 function watch(rigs){
   for(const rig of rigs)rig.root.traverse(o=>{
     if(!o.isMesh)return
     o.layers.enable(5)
     const world=o.matrixWorld.clone()
     let mounts
     if(o.isInstancedMesh){
       mounts=o.instanceMatrix.clone()
       mounts.setUsage(T.DynamicDrawUsage)
       o.geometry.setAttribute('oldMount',mounts)
     }
     previous.set(o,{world,mounts})
   })
 }
 let last=0
 function sample(time,w,h,q){
   if(!q||!previous.size){last=0;return 0}
   const dt=time-last
   target.setSize(w>>1,h>>1)
   const cut=!last||dt>.082||dt<=0
   const layers=camera.layers.mask,update=renderer.shadowMap.autoUpdate
   scene.overrideMaterial=pass
   camera.layers.set(5)
   renderer.shadowMap.autoUpdate=false
   renderer.setRenderTarget(target)
   renderer.render(scene,camera)
   scene.overrideMaterial=null
   camera.layers.mask=layers
   renderer.shadowMap.autoUpdate=update
   for(const [part,data] of previous){
     data.world.copy(part.matrixWorld)
     if(data.mounts){
       data.mounts.array.set(part.instanceMatrix.array)
       data.mounts.needsUpdate=true
     }
   }
   last=time
   return cut?0:Math.min(.78,(q===2?.0102:.0074)/dt)
 }
 return {watch,sample,texture:target.texture}
}
