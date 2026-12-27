import {DynamicDrawUsage,InstancedBufferAttribute,MathUtils} from 'three'
import {nearStreet} from './road-grid.js'

const {smoothstep}=MathUtils
export const horizon=226
export const recycleClearance=45

// Fade the entire vehicle together, including the rider and lights. At the
// ends of finite streets a car must be invisible on both sides of a wrap.
// Never hide a potential collision when the bus drives up to a map edge.
export function vehicleCoverage(v,distance) {
  if(distance>=horizon)return 0
  if(distance<=25)return 1
  if(v.fall)return 1-smoothstep(distance,80,105)
  const edge=Math.min(v.d-v.start,v.end-v.d)
  const road=Math.max(smoothstep(edge,0,26),1-smoothstep(distance,25,recycleClearance))
  return road*(1-smoothstep(distance,186,horizon))
}

export function coverageBuffer(geometry,count) {
  const attr=new InstancedBufferAttribute(new Float32Array(count),1)
  geometry.setAttribute('trafficCoverage',attr.setUsage(DynamicDrawUsage))
  return attr
}

// Use the same screen-door pattern on glass, paint, people and lights.
// Retained samples still write true depth and motion for the temporal pass.
export function fadeTraffic(shader,uniform) {
  if(uniform)shader.uniforms.trafficCoverage=uniform
  shader.vertexShader=(uniform?'uniform':'attribute')+' float trafficCoverage; varying float vCoverage;\n'+
    shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCoverage=trafficCoverage;')
  shader.fragmentShader='varying float vCoverage;\n'+shader.fragmentShader.replace(
    '#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    if(vCoverage<1.) {
      float noise=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
      if(noise>=vCoverage)discard;
    }`)
}

// The closed street blocks have continuous shop fronts. Cache a conservative
// plan of their interiors. Test the reflected view and both mirrors as well
// as the forward view. Near traffic is always kept for impacts and shadows.
const cells=new Map()
function insideBlock(x,z) {
  const u=Math.floor(x/4),v=Math.floor(z/4),key=u+v*1024
  let blocked=cells.get(key)
  if(blocked===undefined) {
    blocked=!nearStreet(4*u+2,4*v+2,8)
    cells.set(key,blocked)
  }
  return blocked
}
export function trafficSight(camera,bus) {
  const eye=camera.position,e=camera.matrixWorld.elements
  const slope=1/camera.projectionMatrix.elements[0]
  const sx=Math.sin(bus.yaw),sz=Math.cos(bus.yaw)
  return v=>{
    const x=v.x-eye.x,z=v.z-eye.z
    if(Math.abs((v.x-bus.x)*sz-(v.z-bus.z)*sx)<23)return true
    const rear=!bus.view && x*sx+z*sz>0 && Math.abs(x*sz-z*sx)<(x*sx+z*sz)*.79+10
    if(!rear && Math.abs(x*e[0]+z*e[2])>12+(eye.y*Math.abs(e[9])-x*e[8]-z*e[10])*slope+8*slope)return false
    if(eye.y>10)return true
    for(let i=1;i<6;i++){
      if(insideBlock(eye.x+x*i/6,eye.z+z*i/6))return false
    }
    return true
  }
}
