import * as T from 'three'
import { streetscape } from './reflections.js'

const PI = Math.PI
const cycle = PI*2
const rate = 4.81
const parked = 1.377
const arc = .714
export const pivots = [.039,1.058]

// Translate a point on the windscreen into the outgoing phase of either
// blade. Outside the actual rubber strip's radial interval it stays wet.
function crossing(x,y) {
  let first = cycle
  for (const mid of pivots) {
    const dx = x-mid, dy = y-1.132, r = Math.hypot(dx,dy)
    if (r < .244 || r>1.197) continue
    const theta = Math.atan2(-dx,dy)-Math.asin(.028/r)
    const cos = 1-(parked-theta)/arc
    if (cos>=-1 && cos<=1) first = Math.min(first, Math.acos(cos))
  }
  return first
}

export function rainGlass(root,arms) {
  // 1 draw, no full-screen transparency pass or scene copy. The highlights are
  // intentionally weak so the glazing reads as residue after a shower.
  const xyz=[], coords=[], ages=[], indices=[]
  let seed=150176
  function random() {
    seed = (Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296
  }
  for (let i=0;i<2350;i++) {
    const x=(random()-.5)*2.28, y=1.224+random()*1.352
    const phase=crossing(x,y)
    const inSweep=phase<=PI
    const r=.0015+Math.pow(random(),5)*(inSweep?.0066:.0096)
    const stretch=1+Math.pow(random(),5)*.96
    const wait=12+32*random()
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      xyz.push(x+r*u,y+r*v*stretch,-5.927)
      coords.push(u,v)
      ages.push(phase,wait)
    }
    const a=i*4
    indices.push(a,a+1,a+2,a+2,a+3,a)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  geometry.setAttribute('crossing',new T.Float32BufferAttribute(ages,2))
  geometry.setIndex(indices)
  const uniforms = {
    outside:streetscape, blade: {value:0}, parkedTime:{value:0}, cycled:{value:0}
  }
  const material = new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms,
    vertexShader:`
      attribute vec2 crossing;
      uniform float blade;
      uniform float parkedTime;
      uniform float cycled;
      varying vec2 p;
      varying float wet;
      varying vec3 sight;
      void main(){
        sight=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
        p=uv;
        float wipe=step(crossing.x,3.142)*max(cycled,step(crossing.x,blade));
        wet=mix(1.,smoothstep(crossing.y,crossing.y+4.,parkedTime),wipe);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 p;
      varying float wet;
      varying vec3 sight;
      uniform samplerCube outside;
      void main(){
        float r=length(p);
        float aa=max(.02,fwidth(r)*.55);
        float rim=smoothstep(.51-aa,.81+aa,r);
        float glint=1.-smoothstep(.07,.28+aa,length(p-vec2(-.32,.43)));
        float sky=smoothstep(-.16,.03,-p.y);
        float edge=1.-smoothstep(.89-aa,1.+aa,r);
        // A droplet is a little lens. Refract the local street radiance
        // through a spherical cap (air to water), retaining bright glints.
        vec3 cap=normalize(vec3(p*.76,sqrt(max(.04,1.-dot(p,p)*.58))));
        vec3 n=cap*mat3(viewMatrix);
        vec3 direction=refract(normalize(sight),n,.75);
        vec3 refracted=textureLod(outside,direction,1.25).rgb;
        vec3 tint=mix(vec3(.016,.024,.031),refracted*1.3+.16,sky);
        float alpha=(.119+rim*.36+glint*.54)*wet*edge;
        gl_FragColor=vec4(mix(tint,vec3(1.82,1.56,1.22),glint),alpha);
        #include <colorspace_fragment>
      }
    `
  })
  const pane=new T.Mesh(geometry,material)
  pane.renderOrder=4
  root.add(pane)
  // Fired ceramic dots and blue-green ultraviolet band on the inner laminate.
  // Limit the translucent pass to the narrow strip beneath the sun blind.
  const strip=new T.Mesh(new T.PlaneGeometry(2.282,.288),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 edge;
      void main(){
        edge=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 edge;
      void main(){
        float tint=smoothstep(.01,1.,edge.y);
        vec2 p=edge*vec2(210.,26.);
        p.x+=mod(floor(p.y),2.)*.5;
        float radius=smoothstep(.61,.99,edge.y)*.66;
        float dots=1.-smoothstep(radius-.14,radius+.14,length(fract(p)-.5));
        float alpha=tint*.34+dots*.62;
        gl_FragColor=vec4(mix(vec3(.012,.054,.064),vec3(.003,.006,.009),dots),alpha);
        #include <colorspace_fragment>
      }`
  }))
  strip.position.set(0,2.474,-5.889)
  strip.renderOrder=3
  root.add(strip)
  let sweep=0
  return (state,dt)=>{
    const continuing=state.wipers || sweep>0
    if (continuing) {
      sweep+=dt*rate
      uniforms.parkedTime.value=0
      if(sweep>=cycle) {
        sweep = state.wipers ? sweep%cycle : 0
        uniforms.cycled.value=1
      }
    } else {
      uniforms.parkedTime.value+=dt
      if (uniforms.parkedTime.value>=48) uniforms.cycled.value=0
    }
    uniforms.blade.value=sweep
    pane.visible=strip.visible=state.view===0
    for (const arm of arms) arm.rotation.z=parked-(1-Math.cos(sweep))*arc
  }
}
