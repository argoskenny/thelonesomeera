import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { height, landPoint, village, shore, roadAt, tunnelZone } from './terrain.js'
import { random, yaw, bridges } from './route.js'

// Six photogrammetry meshes with their original tangent normal and roughness maps.
// Keep one batch per mesh, replacing transforms only as the train advances.
export function rocks(scene) {
  const batches=[], sections=new Map()
  // This longitudinal window is shared by the colour, shadow and water
  // passes. Even the outermost satellite stone is gone before eviction.
  const reach={value:new T.Vector2(0,226)}
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  function taper(shader) {
    shader.uniforms.rockReach=reach
    shader.vertexShader='uniform vec2 rockReach; attribute float routeMetres;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float gap=abs(routeMetres-rockReach.x)/rockReach.y;
        transformed*=1.-smoothstep(.67,1.,gap);
      `)
  }
  depth.onBeforeCompile=taper
  let block
  const ready=new GLTFLoader().loadAsync('./land/talus.glb').then(({scene:model})=>{
    const mat=model.children[0].material
    mat.normalScale.set(1.12,1.12)
    mat.map.anisotropy=4
    mat.onBeforeCompile=shader=>{
      taper(shader)
      shader.vertexShader='varying vec3 rockPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        rockPosition=(instanceMatrix*vec4(transformed,1.)).xyz;
      `)
      shader.fragmentShader='varying vec3 rockPosition;\n'+shader.fragmentShader
        .replace('#include <map_fragment>',`
          #include <map_fragment>
          float waterline=rockPosition.y + .11*sin(rockPosition.x*1.12+rockPosition.z*.68);
          float exposed=smoothstep(.14,1.68,waterline);
          vec3 limestone=diffuseColor.rgb;
          float grey=dot(limestone,vec3(.23,.66,.11));
          diffuseColor.rgb=mix(vec3(grey),limestone,.46)*vec3(.83,.92,.99)*mix(.36,1.,exposed);
        `).replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          roughnessFactor=mix(.21,roughnessFactor,exposed);
        `)
    }
    for(const {geometry} of model.children) {
      geometry.center()
      geometry.computeBoundingBox()
      const size=geometry.boundingBox.getSize(new T.Vector3())
      geometry.scale(2/size.x,2/size.y,2/size.z)
      const mesh=new T.InstancedMesh(geometry,mat,256)
      mesh.name='Coastal talus'
      mesh.customDepthMaterial=depth
      geometry.setAttribute('routeMetres',new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count),1)
        .setUsage(T.DynamicDrawUsage))
      mesh.castShadow=mesh.receiveShadow=true
      mesh.count=0
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      batches.push(mesh)
      scene.add(mesh)
    }
    block=undefined
  })
  const pose=new T.Object3D()
  const color=new T.Color()
  function section(j) {
    const list=[]
    const rand=random(31714+j*6571)
    function place(p,x,y,w,h,l,angle,tilt,shade) {
      const mesh=batches[Math.floor(rand()*batches.length)]
      pose.position.copy(landPoint(p,x,y))
      pose.rotation.set(rand()*.32-.16,angle,tilt,'YXZ')
      pose.scale.set(w,h,l)
      pose.updateMatrix()
      list.push({mesh,p,matrix:pose.matrix.clone(),shade})
    }
    for(let k=0;k<19;k++) {
      const p=120*(j+rand())
      if(tunnelZone(p)||village(p)>.1||roadAt(p))continue
      const x=-12-rand()**1.5*30
      const y=height(p,x)
      const drop=height(p,x-1.6)-height(p,x+1.6)
      if(y<-.3||drop<1.7 || drop>8.5)continue
      // Ledges share the dip of each outcrop, leaving the railway cutting clear.
      const size=Math.min(-x-9,1.4+rand()**1.5*5.4)
      const dip=.29+Math.sin(p*.026)*.24
      place(p,x,y-size*.45,size*.81,size*(.48+rand()*.45),size*1.19,yaw(p)+rand()*.38,dip,1.12+rand()*.53)
    }
    for(let k=0;k<13;k++) {
      const p=120*(j+rand())
      if(tunnelZone(p)||village(p)>.1)continue
      const elevated=bridges.some(([a,b])=>p>=a&&p<=b)
      const x=elevated && rand()>.46 ? -14-rand()*7 : Math.max(12,shore(p)+rand()**2*60-6)
      const y=height(p,x)
      if(y>7||(y< -11 && rand()<.85))continue
      const size=.8+rand()**2*4.2
      const count=2+Math.floor(rand()*4)
      for(let n=0;n<count;n++) {
        const radius=n?size*(.12+rand()*.41):size
        const u=p+(n?(rand()-.5)*5*size:0)
        const v=x+(n?(rand()-.5)*2.7*size:0)
        if(Math.abs(v+2)<7)continue
        const floor=height(u,v)
        if(floor>9)continue
        place(u,v,Math.max(-radius*.26,floor-radius*.4),radius*.8,radius*(.63+rand()*.62),radius*1.12,yaw(u)+rand()*.96,rand()*.66-.24,.81+rand()*.57)
      }
    }
    return list
  }
  function update(s,quality) {
    if(!batches.length)return
    const chunk=Math.floor(s/120), spread=[2,3,4][quality]
    // Adjacent fragments can scatter at most 12.5 m past their seed.
    reach.value.set(s,spread*120-14)
    if(block===chunk+'-'+quality)return
    block=chunk+'-'+quality
    for(const mesh of batches)mesh.count=0
    for(const j of sections.keys())if(Math.abs(j-chunk)>spread)sections.delete(j)
    for(let j=chunk-spread;j<=chunk+spread;j++){
      if(!sections.has(j))sections.set(j,section(j))
      for(const {mesh,p,matrix,shade} of sections.get(j)){
        if(mesh.count>=mesh.instanceMatrix.count)continue
        mesh.geometry.attributes.routeMetres.setX(mesh.count,p)
        mesh.setMatrixAt(mesh.count,matrix)
        mesh.setColorAt(mesh.count++,color.setScalar(shade))
      }
    }
    for(const mesh of batches) {
      mesh.geometry.attributes.routeMetres.needsUpdate=true
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
      mesh.computeBoundingSphere()
    }
  }
  return {ready,update,reach}
}
