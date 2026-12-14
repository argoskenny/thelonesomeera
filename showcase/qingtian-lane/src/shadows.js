import * as T from 'three'

// Full-resolution street light projections with a 2:1 overhead shadow
// covering the whole neighbourhood on the same static texture.
export function bakeShadows(renderer,ctx,uniforms,small) {
  const {x:cols,y:rows}=uniforms.uTiles.value
  const size=Math.min(small?512:1024,2*Math.floor(renderer.capabilities.maxTextureSize/(2*rows)))
  const target=new T.WebGLRenderTarget(size*cols,size*rows,{
    type:T.HalfFloatType,format:T.RedFormat,
    minFilter:T.NearestFilter,magFilter:T.NearestFilter
  })
  const scene=ctx.scene,objects=[],cache=new Map()
  function surface(map){
    if(cache.has(map))return cache.get(map)
    const mat=new T.ShaderMaterial({
      uniforms:{mask:{value:map}},
      vertexShader:`varying vec2 st;varying float dist;
        void main(){
          st=uv;vec4 view=modelViewMatrix*vec4(position,1.);
          dist=-view.z;gl_Position=projectionMatrix*view;
        }`,
      fragmentShader:`uniform sampler2D mask;varying vec2 st;varying float dist;
        void main(){
          ${map?'if(texture2D(mask,st).a<.39) discard;':''}
          gl_FragColor=vec4(dist,0.,0.,1.);
        }`,side:T.DoubleSide
    })
    cache.set(map,mat)
    return mat
  }
  for(const o of scene.children){
    if(!o.isMesh)continue
    const m=o.material;objects.push([o,m])
    if(m.transparent||m.isMeshBasicMaterial)o.visible=false
    else o.material=surface(m.alphaTest?m.map:null)
  }
  const cam=new T.PerspectiveCamera(150,1,.205,13)
  cam.rotation.x=-Math.PI*.5
  const fill=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
  renderer.setClearColor(new T.Color(50,50,50),1)
  renderer.setRenderTarget(target)
  renderer.clear()
  renderer.autoClear=false
  renderer.setScissorTest(true)
  const lamps=ctx.lights.filter(l=>l.type==='lamp')
  for(let i=0;i<lamps.length;i++){
    const l=lamps[i]
    cam.position.copy(l.p)
    const x=(i%cols)*size,y=Math.floor(i/cols)*size
    renderer.setViewport(x,y,size,size);renderer.setScissor(x,y,size,size)
    renderer.render(scene,cam)
  }
  const sky=new T.OrthographicCamera(-64,64,32,-32,.1,25)
  sky.position.set(22,22,-29);sky.up.set(-1,0,0);sky.lookAt(22,0,-29)
  const top=(rows-2.5)*size
  renderer.setViewport(0,top,size*cols,size*2.5)
  renderer.setScissor(0,top,size*cols,size*2.5)
  renderer.render(scene,sky)
  renderer.setScissorTest(false)
  renderer.autoClear=true
  renderer.setRenderTarget(null)
  renderer.setClearColor(fill,alpha)
  for(const [o,m] of objects){o.visible=true;o.material=m}
  for(const m of cache.values())m.dispose()
  uniforms.uAtlas.value=target.texture
}

// Capture the buildings and warm windows in the windshield and paintwork.
// A separate PMREM keeps the vehicle's reflections local even on mobile.
export function glazing(renderer,ctx){
  const p=ctx.obstacles.find(o=>o.rx>.85)
  if(!p)return
  const materials=new Set()
  for(const o of ctx.scene.children){
    const m=o.material
    if(m?.userData.carReflect)materials.add(m)
  }
  const rt=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType})
  const cam=new T.CubeCamera(.29,100,rt)
  cam.position.set(p.x,1.67,p.z+1)
  cam.update(renderer,ctx.scene)
  const env=new T.PMREMGenerator(renderer)
  const local=env.fromCubemap(rt.texture)
  for(const m of materials){m.envMap=local.texture;m.envMapIntensity=m.userData.carReflect;m.needsUpdate=true}
  // Stationary curb probe at rider eye level. A local HDR map brings the
  // window lights and roofs into the flanks, mirrors and helmet visor.
  cam.position.set(-.93,1.24,-3.15)
  cam.update(renderer,ctx.scene)
  const curb=env.fromCubemap(rt.texture)
  // Each end of the lane sees different windows and tree cover.
  cam.position.set(3.62,1.12,-10.5)
  cam.update(renderer,ctx.scene)
  const nearby=env.fromCubemap(rt.texture)
  const streets={main:local}
  for(const [id,x,z] of [['mid',22,-36.5],['north',20,-80.7],['east',43,-15],['south',21,25.9]]){
    cam.position.set(x,1.27,z)
    cam.update(renderer,ctx.scene)
    streets[id]=env.fromCubemap(rt.texture)
  }
  for(const o of ctx.scene.children){
    const m=o.material,weight=m?.userData?.scooterReflect
    if(!weight)continue
    const s=m.userData.parkingS
    const road=m.userData.parkingStreet
    const reflection=road && road!=='main' ? streets[road] : s>=23?local:s>=8?nearby:curb
    m.envMap=(reflection||curb).texture
    m.envMapIntensity=weight;m.needsUpdate=true
  }
  env.dispose();rt.dispose()
}
