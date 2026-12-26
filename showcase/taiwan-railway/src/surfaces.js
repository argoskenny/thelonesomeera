import * as T from 'three'
import { random } from './route.js'

// Scalar and tangent-space images are sampled linearly. Keep the same
// sampler for each shared finish across trackside, vehicle and cab meshes.
const files=new Map()
export function dataMap(file) {
  if(!files.has(file)){
    const tex=new T.TextureLoader().load('./'+file,loaded=>{
      // These linear detail maps are sampled at very small footprints on
      // coarse-pointer devices. Bound GPU storage without touching albedo.
      if(!matchMedia('(pointer:coarse)').matches)return
      const {width,height}=loaded.image
      const ratio=Math.min(1,1024/Math.max(width,height))
      if(ratio===1)return
      const tile=document.createElement('canvas')
      tile.width=Math.round(width*ratio)
      tile.height=Math.round(height*ratio)
      tile.getContext('2d').drawImage(loaded.image,0,0,tile.width,tile.height)
      loaded.image=tile
    })
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.anisotropy=4
    files.set(file,tex)
  }
  return files.get(file)
}

export function surface(name,strength=.45) {
  return {
    normalMap:dataMap('rail/'+name+'-normal.jpg'),
    normalScale:new T.Vector2(strength,strength),
    roughnessMap:dataMap('rail/'+name+'-roughness.jpg')
  }
}

// Two tileable, independent data maps derived from a sampled height field.
// Roughness in the green channel follows the high points and tiny scuffs.
function relief(n,heights,scale,base,contrast) {
  const normals=new Uint8Array(4*n*n), rough=new Uint8Array(4*n*n)
  const h=(x,y)=>heights[(y+n)%n*n+(x+n)%n]
  for(let y=0;y<n;y++)for(let x=0;x<n;x++) {
    const i=(y*n+x)*4
    const a=(h(x-1,y)-h(x+1,y))*scale
    const b=(h(x,y-1)-h(x,y+1))*scale
    const unit=127.5/Math.hypot(a,b,1)
    normals[i]=128+a*unit
    normals[i+1]=128+b*unit
    normals[i+2]=128+unit
    normals[i+3]=255
    rough[i+1]=T.MathUtils.clamp(base+contrast*(.5-h(x,y)),8,255)
  }
  function texture(bytes) {
    const map=new T.DataTexture(bytes,n,n)
    map.minFilter=T.LinearMipmapLinearFilter
    map.magFilter=T.LinearFilter
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.generateMipmaps=map.needsUpdate=true
    return map
  }
  return {normalMap:texture(normals),roughnessMap:texture(rough)}
}

let lacquer
export function microFinish(strength) {
  if(!lacquer) {
    const n=256, rng=random(3017), h=new Float32Array(n*n)
    for(let y=0;y<n;y++){
      const grit=rng()*.14
      for(let x=0;x<n;x++){
        const peel=Math.sin(2*Math.PI*(x*11+y*7)/n)*Math.cos(2*Math.PI*(y*17-x*13)/n)
        h[n*y+x]=.2+grit+.45*rng()+peel*.18
      }
    }
    lacquer=relief(n,h,.6,212,122)
  }
  return {...lacquer,normalScale:new T.Vector2(strength,strength)}
}

export function ballastMaps(albedo) {
  const size=512
  const maps=relief(1,[.5],1,246,0)
  function decode() {
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=size
    const ctx=canvas.getContext('2d')
    ctx.drawImage(albedo.image,0,0,size,size)
    const bytes=ctx.getImageData(0,0,size,size).data
    const heights=new Float32Array(size*size)
    for(let i=0;i<heights.length;i++)heights[i]=Math.min(1,bytes[4*i+1]/163)
    const next=relief(size,heights,1.45,231,90)
    for(const key in next) {
      maps[key].image=next[key].image
      maps[key].needsUpdate=true
    }
  }
  return {maps,decode}
}

// Match projected UVs for instanced geometry across all three map channels.
// Camera movement never changes the position of wear marks or aggregate.
export function metricUV(shader,frequency) {
  shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
    #include <uv_vertex>
    #ifdef USE_INSTANCING
      vec3 extent=vec3(length(instanceMatrix[0].xyz),
        length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec3 metric=position*extent;
      vec2 faceUV=abs(normal.x)>.73?metric.zy:(abs(normal.y)>.73?metric.xz:metric.xy);
      vec2 finishUV=faceUV*${frequency.toFixed(4)}+fract(instanceMatrix[3].xz*.137);
      #ifdef USE_MAP
        vMapUv=finishUV;
      #endif
      #ifdef USE_NORMALMAP
        vNormalMapUv=finishUV;
      #endif
      #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv=finishUV;
      #endif
    #endif
  `)
}
