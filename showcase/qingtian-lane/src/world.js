import * as T from 'three'
import {center,streets} from './layout.js'

export function random(seed) {
  return function(){
    seed|=0;seed=seed+0x6D2B79F5|0
    let x=Math.imul(seed^seed>>>15,1|seed)
    x=x+Math.imul(x^x>>>7,61|x)^x
    return ((x^x>>>14)>>>0)/4294967296
  }
}

export function neighborhood(surfaces) {
  const scene=new T.Scene(),lights=[],obstacles=[]
  scene.fog=new T.FogExp2(new T.Color(.142,.176,.245),.0132)
  const ctx={scene,lights,obstacles,center,surfaces,lots:[],canopies:[],streets:{},rng:random,
    light(parent,x,y,z,color,power,r,type){
      const p=parent.localToWorld(new T.Vector3(x,y,z))
      const c=new T.Color(color).multiplyScalar(power*(type==="lamp"?.72:type==="door"?.81:1))
      lights.push({p,c,r,type,color})
    },
    obstacle(parent,x,z,rx,rz,parked=false){
      const p=parent.localToWorld(new T.Vector3(x,0,z))
      const m=parent.matrixWorld.elements, len=Math.hypot(m[0],m[2]);obstacles.push({x:p.x,z:p.z,rx,rz,parked,c:m[0]/len,s:-m[2]/len})
    }
  }
  for(const {id,axis,cross} of streets){
    const root=new T.Group()
    root.name=id
    if(cross!==undefined){root.rotation.y=-Math.PI/2;root.position.z=-cross}
    scene.add(root)
    const line=axis||(()=>0)
    function frame(s){
      const g=new T.Group()
      g.position.set(line(s),0,-s)
      g.rotation.y=-Math.atan((line(s+.005)-line(s-.005))*100)
      root.add(g)
      return g
    }
    ctx.streets[id]={...ctx,id,scene:root,lots:[],frame,center:line}
  }
  ctx.frame=ctx.streets.main.frame
  return ctx
}

// Merge by material using one exact allocation per stream, retaining indexed
// meshes, UVs and vertex colours. This turns thousands of railings, bars,
// insulators, stems, drain covers etc. into a few hundred static draws.
export function compact(scene){
  scene.updateMatrixWorld(true)
  const lists=new Map()
  scene.traverse(o=>{
    if(!o.isMesh)return
    const m=o.material
    if(!lists.has(m)) lists.set(m,[])
    lists.get(m).push(o)
  })
  scene.clear()
  for(const [material,all] of lists){
    const groups=new Map()
    const split=all.reduce((n,o)=>n+o.geometry.attributes.position.count,0)>10000
    for(const o of all){
      const e=o.matrixWorld.elements
      const key=split?Math.floor((e[12]+10)/21)+10*Math.floor((e[14]+94)/23):0
      if(!groups.has(key))groups.set(key,[])
      groups.get(key).push(o)
    }
    for(const list of groups.values()){
      let vertices=0,indices=0
      for(const o of list){
        const g=o.geometry
        vertices+=g.attributes.position.count;indices+=g.index?g.index.count:g.attributes.position.count
      }
      const g=new T.BufferGeometry()
      const position=new Float32Array(vertices*3),normal=new Float32Array(vertices*3)
      const uv=new Float32Array(vertices*2),colors=material.vertexColors?new Float32Array(vertices*3):null
      const elements=vertices>65535?new Uint32Array(indices):new Uint16Array(indices)
      const nm=new T.Matrix3(),v=new T.Vector3()
      let first=0,k=0
      for(const o of list){
        const geo=o.geometry,a=geo.attributes,src=geo.index?.array
        nm.getNormalMatrix(o.matrixWorld)
        for(let i=0;i<a.position.count;i++){
          const j=first+i
          v.fromBufferAttribute(a.position,i).applyMatrix4(o.matrixWorld).toArray(position,j*3)
          if(a.normal) v.fromBufferAttribute(a.normal,i).applyNormalMatrix(nm).toArray(normal,j*3)
          if(a.uv){uv[j*2]=a.uv.getX(i);uv[j*2+1]=a.uv.getY(i)}
          if(colors){
            if(a.color)v.fromBufferAttribute(a.color,i);else v.setScalar(1)
            v.toArray(colors,j*3)
          }
        }
        const reverse=o.matrixWorld.determinant()<0
        const count=src?src.length:a.position.count
        for(let i=0;i<count;i++){
          const j=reverse&&i%3!==0?i%3===1?i+1:i-1:i
          elements[k++]=first+(src?src[j]:j)
        }
        first+=a.position.count
      }
      g.setIndex(new T.BufferAttribute(elements,1))
      g.setAttribute('position',new T.BufferAttribute(position,3))
      g.setAttribute('normal',new T.BufferAttribute(normal,3))
      g.setAttribute('uv',new T.BufferAttribute(uv,2))
      if(colors)g.setAttribute('color',new T.BufferAttribute(colors,3))
      const mesh=new T.Mesh(g,material)
      g.computeBoundingBox()
      g.computeBoundingSphere()
      mesh.matrixAutoUpdate=false;scene.add(mesh)
    }
  }
}

export function halos(ctx){
  // Soft diffraction in moist air. Depth-tested sprites avoid shining through walls.
  for(const l of ctx.lights){
    if(l.type==='window')continue
    const head=l.type==='headlight',street=l.type==='lamp'
    const size=head?2.14:street?3.52:1.15
    const mat=new T.ShaderMaterial({
      uniforms:{uTint:{value:new T.Color(l.color).multiplyScalar(head?1.72:street?1.42:.51)},size:{value:size}},
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
      vertexShader:`uniform float size;varying vec2 v;
        void main(){
          vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
          p.xyz-=normalize(p.xyz)*.085;
          // Resolve individual projectors at walking distance.
          float extent=size;
          ${head?'extent*=mix(.24,1.,smoothstep(1.2,8.,length(p.xyz)));':''}
          p.xy+=position.xy*extent;
          v=uv-.5;gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`uniform vec3 uTint;varying vec2 v;
        void main(){
          float d=length(v);
          float streak=exp(-abs(v.y)*200.-abs(v.x)*12.);
          float a=exp(-d*13.)*.23+exp(-d*51.)*1.91+.19*streak;
          gl_FragColor=vec4(uTint,a*(1.-smoothstep(.34,.48,d)));
        }`
    })
    const sprite=new T.Mesh(new T.PlaneGeometry(),mat)
    sprite.position.copy(l.p)
    ctx.scene.add(sprite)
  }
}
