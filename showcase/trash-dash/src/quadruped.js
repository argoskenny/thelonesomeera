import * as T from 'three'
import { lit } from './kit.js'
import { clamp } from './chase.js'

const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const bearing=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])
export function legs(bones,index,rest,py,pz,step,front,scale=1){
  // Solve from the planted paw up to the hock, then from shoulder or
  // pelvis down to that hock. Fore elbows and hind stifles bend oppositely.
  const [top,knee,hock,paw]=rest
  const pad=[paw[0]+step.y,paw[1]+step.reach]
  const lever=length(paw,hock)
  const angle=bearing(paw,hock)-step.reach*1.64/scale+step.flex*(front?.61:.27)
  const foot=[pad[0]+lever*Math.cos(angle),pad[1]+lever*Math.sin(angle)]
  const start=[top[0]+py,top[1]+pz]
  const a=length(top,knee),b=length(knee,hock)
  const d=clamp(length(start,foot),Math.abs(a-b)+.0001,a+b-.0002)
  const theta=bearing(start,foot)+(front?1:-1)*Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1))
  const mid=[start[0]+Math.cos(theta)*a,start[1]+Math.sin(theta)*a]
  const joints=[start,mid,foot,pad]
  for(let i=0;i<4;i++){
    const bone=bones[index+i]
    bone.position.set(0,...joints[i])
    bone.rotation.x=i===3?step.flex*.72:bearing(joints[i],joints[i+1])-bearing(rest[i],rest[i+1])
  }
}

export function coatMaterial(tail=false){
  const material=lit(0xffffff,.895)
  material.vertexColors=true
  // The body uses bind space. The tail flexes on the CPU so its strands
  // follow fixed coordinates on the tube instead of its moving vertices.
  if(tail)material.defines={...material.defines,TAIL_FUR:1}
  material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 hair;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      #ifdef TAIL_FUR
        hair=vec3(uv.x*.12,0.,uv.y*.324);
      #else
        hair=position;
      #endif
    `)
    s.fragmentShader='varying vec3 hair;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 h=vec3(hair.x,hair.y-.41*hair.z,hair.z)*vec3(850.,780.,196.);
      vec3 p=fract(floor(h)*.1031);
      p+=dot(p,p.yzx+33.33);
      float fibre=fract((p.x+p.y)*p.z)-.5;
      diffuseColor.rgb*=1.+fibre*.53*(1.-smoothstep(2.,7.,length(fwidth(h))));
    `)
  }
  return material
}

export function skinnedCoat(parent,geometry,rest){
  const skin=new T.SkinnedMesh(geometry,coatMaterial())
  skin.frustumCulled=false
  parent.add(skin)
  const bones=rest.map(([y,z])=>{
    const b=new T.Bone()
    skin.add(b)
    b.position.set(0,y,z)
    return b
  })
  skin.bind(new T.Skeleton(bones))
  return bones
}
