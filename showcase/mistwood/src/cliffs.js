// Individually placed weathered stones cover the stream's high-water line.
// The original scan preserves its own normals and fine surface textures.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { height, bank, level, river } from './world.js'

const stones=[
  // source, x, z, heading, horizontal scale, vertical stretch, soil embedment
  [3,3.88,19.26,.27,.80,.98,.02],
  [0,5.19,15.17,.61,1.24,1.44,.16],
  [4,4.14,14.25,.95,.62,.84,.02],
  [2,1.31,13.78,.92,.53,.87,-.03],
  [5,-1.03,18.01,-.92,1.04,1.15,.13],
  [1,2.47,6.18,-.25,1.13,1.23,.10],
  [3,1.79,5.46,-.91,.64,1.21,.04],
  [2,-2.42,5.66,.54,.90,1.09,.04],
  [0,.71,.02,.81,.83,.95,.04],
  [5,-2.50,-10.12,-.66,1.0,1.39,.05],
  [1,-9.70,-18.08,.52,1.56,1.72,.21],
  [3,-8.96,-17.12,.55,.84,1.11,.09],
  [3,3.54,-33.42,-.72,.77,.94,.07],
  [0,6.82,-34.83,-.85,1.09,1.46,.09],
  [4,6.13,-36.64,.87,.71,1.03,.03],
  [5,2.62,-43.47,1.25,1.13,1.25,.08],
  [1,5.15,-55.70,2.31,.84,1.76,.22],
  [2,-4.11,37.4,.55,1.07,1.50,.07],
  [3,6.94,33.85,-1.42,1.11,1.19,.05],
  [4,4.66,50.03,.33,.92,1.38,.12]
]
export async function readBoulders(){
  const model=await new GLTFLoader().loadAsync('./assets/terrain/boulders.glb')
  return model.scene.children
}
export function cliffs(ctx,originals,tex,register,wake){
  const material=originals[0].material
  material.customProgramCacheKey=()=>'storm-scans'
  material.normalScale.set(1.32,1.32)
  material.map.anisotropy=4
  material.normalMap.anisotropy=4
  material.onBeforeCompile=s=>{
    s.uniforms.livingMat=tex.soil_moss
    s.uniforms.livingNoise=tex.soil_relief
    const shared='varying vec3 cliffCoord,cliffNormal;\n'
    s.vertexShader=shared+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      cliffCoord=(modelMatrix*vec4(position,1.)).xyz;
      cliffNormal=normalize(mat3(modelMatrix)*normal);
    `)
    s.fragmentShader=shared+'uniform sampler2D livingMat,livingNoise;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        float heightMark=cliffCoord.y+.028*cliffCoord.z+.095*sin(cliffCoord.z*.23);
        vec2 mossUv=cliffCoord.xz*.82+cliffCoord.y*vec2(.43,-.21);
        vec3 tuft=texture2D(livingMat,mossUv).rgb;
        vec4 growth=texture2D(livingNoise,mossUv*.66).rgba;
        float mossBias=cliffNormal.y*.72+growth.g*.60+growth.r*.41+1.36*(tuft.g-tuft.r);
        float green=smoothstep(.55,1.09,mossBias)*smoothstep(.04,.28,heightMark);
        float soaked=1.-smoothstep(.0,.64,heightMark);
        vec3 exposed=diffuseColor.rgb*vec3(.91,1.27,1.71);
        vec3 verdant=tuft*vec3(.63,1.63,.77)+diffuseColor.rgb*vec3(.31,.62,.24);
        diffuseColor.rgb=mix(exposed,verdant,green)*(1.-.25*soaked);
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(mix(roughnessFactor*(.88-.46*soaked),.84,green),.13,.92);
      `)
  }
  for(const [type,x,z,heading,scale,stretch,sink] of stones) {
    const g=originals[type].geometry
    const boulder=new T.Mesh(g,material)
    const ground=height(x,z)
    boulder.name='Scanned outcrop'
    boulder.position.set(x,ground-sink,z)
    boulder.rotation.y=heading
    boulder.scale.set(scale,scale*stretch,scale)
    boulder.castShadow=boulder.receiveShadow=true
    boulder.updateMatrix()
    // Fit two overlapping contact cylinders to the long axis.
    if(!g.boundingBox)g.computeBoundingBox()
    const box=g.boundingBox, size=box.getSize(new T.Vector3()).multiplyScalar(scale)
    const r=size.x*.45, shift=Math.max(0,size.z*.47-r)
    const mid=box.getCenter(new T.Vector3())
    const top=box.max.y*scale*stretch+ground-sink
    for(const dz of shift>.1?[-shift,shift]:[0]){
      const center=mid.clone()
      center.z+=dz/scale
      center.applyMatrix4(boulder.matrix)
      ctx.colliders.push({x:center.x,z:center.z,r,top})
      if(Math.abs(center.x-river(center.z))<bank(center.z)+r&&top>level(center.z)){
        wake.push({x:center.x,z:center.z,r})
      }
    }
    register(boulder,42)
  }
}
