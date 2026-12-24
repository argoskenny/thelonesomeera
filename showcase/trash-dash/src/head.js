import * as T from 'three'
import { lit, mesh, pi, rng } from './kit.js'
import { clamp, smooth } from './chase.js'

// Sections in the runner's portrait space. Each station describes the height,
// half-width and the front / back depths measured from the skull pivot.
const form=[
  [1028,2,287,283],[1022,66,317,224],[1003,120,337,160],[970,169,346,76],
  [923,218,333,-24],[874,248,340,-88],[820,262,347,-164],[732,270,345,-290],
  [638,283,349,-387],[558,296,343,-442],[495,307,349,-468],[408,331,358,-485],
  [315,359,353,-472],[240,362,348,-448],[178,331,326,-402],[114,278,286,-328],
  [67,199,209,-230],[37,114,119,-140],[21,1,1,-1]
]
const scale=.000253, size=1254
const bell=(v,r)=>Math.exp(-((v/r)**2))

const profile=c=>c>0?c*(1+.69*(1-c)**2):c

function section(y) {
  let i=0
  while(i<form.length-2 && y<form[i+1][0])i++
  const a=form[Math.max(0,i-1)],b=form[i],c=form[i+1],d=form[Math.min(form.length-1,i+2)]
  const span=c[0]-b[0], t=(y-b[0])/span
  return [1,2,3].map(j=>{
    const m=span*(c[j]-a[j])/(c[0]-a[0])
    const n=span*(d[j]-b[j])/(d[0]-b[0])
    return b[j]+(c[j]-b[j])*smooth(t)+t*(1-t)*((1-t)*m-t*n)
  })
}

function relief(x,y) {
  const u=Math.abs(x)
  // Supraorbital ridge, recessed socket, curved eyelid, cheek and temple.
  let h=16*bell(u-118,89)*bell(y-453,32)-28*bell(u-126,82)*bell(y-522,45)
  h+=14*bell(u-128,55)*bell(y-524,22)+27*bell(u-174,86)*bell(y-616,69)
  h-=13*bell(u-226,55)*bell(y-716,74)
  // Tapered bridge, tip, alae and the grooves underneath.
  h+=bell(x,35+10*smooth((y-540)/115))*bell(y-615,117)*62
  h+=57*bell(x,40)*bell(y-663,38)+35*bell(u-53,21)*bell(y-686,25)
  h-=13*bell(u-38,17)*bell(y-696,9)
  // Philtrum, cupid's bow, lip line and the fold above the chin.
  h+=bell(u-16,12)*bell(y-751,39)*5
  h+=bell(x,94)*(14*bell(y-801+5*bell(u-25,18),19)-8*bell(y-826,8)+16*bell(y-854,21)-10*bell(y-891,18))
  return h
}

function skull(map) {
  const geo=new T.BufferGeometry(), pos=[], uv=[], blend=[], back=[], indices=[], jaw=[], brows=[]
  const sides=128, rows=106
  for(let j=0;j<=rows;j++){
    const y=1028-(1028-21)*j/rows
    const [w,front,rear]=section(y)
    const center=636+8*smooth((y-485)/255)
    for(let i=0;i<=sides;i++){
      const t=(i/sides-.5)*2*pi, c=Math.cos(t), b=Math.sin(t), x=b*w
      const ridge=profile(c)
      let z=(front+rear)*.5+ridge*(front-rear)*.5
      z+=smooth(c/.64)*relief(x,y)
      const hair=smooth((451-y)/110)
      const crest=hair*(.46+.54*bell(y-250,162))
      const wave=smooth((y-21)/78)*crest*(5*Math.sin(17*t+y*.014)+2*Math.sin(33*t-y*.026)+5*Math.cos(9*t-y*.011))
      pos.push(-(x+wave*b)*scale*1.036,.018+(1028-y)*scale,-(z+wave*c)*scale)
      const side=smooth((.52-c)/.49)
      const edge=770-229*bell(c,.38)+12*Math.sin(t*9)+7*Math.sin(47*t)
      const fringe=smooth((edge-y)/115)
      // Keep ears and background outside the projected facial UVs.
      const texX=center+x*(1-.048*hair-.034*side)
      uv.push(texX/size,1-Math.max(56,y)/size)
      back.push((628+Math.sin(t*2+y*.001)*220)/size,1-(107+53*Math.sin(y*.019+t*3))/size)
      blend.push(side,fringe,1-.64*smooth((y-663)/225)*side)
      const hinge=smooth((y-780)/83)*smooth(c/.62)
      jaw.push(0,-.007*hinge,.003*hinge)
      const raise=bell(y-433,54)*bell(Math.abs(x)-103,112)*smooth(c/.67)
      brows.push(0,.005*raise,0)
      if(i&&j){
        const k=j*(sides+1)+i
        indices.push(k-sides-2,k-sides-1,k,k-sides-2,k,k-1)
      }
    }
  }
  const attr=(values,count=3)=>new T.Float32BufferAttribute(values,count)
  geo.setIndex(indices)
  geo.setAttribute('position',attr(pos))
  geo.setAttribute('uv',attr(uv,2))
  geo.setAttribute('reverseUv',attr(back,2))
  geo.setAttribute('temple',attr(blend))
  geo.morphTargetsRelative=true
  geo.morphAttributes.position=[attr(jaw),attr(brows)]
  geo.computeVertexNormals()
  // Join the two meridians at the nape without a vertical highlight.
  const normals=geo.attributes.normal
  const first=new T.Vector3(), last=new T.Vector3()
  for(let i=0;i<normals.count;i+=sides+1){
    first.fromBufferAttribute(normals,i).add(last.fromBufferAttribute(normals,i+sides)).normalize()
    normals.setXYZ(i,first.x,first.y,first.z)
    normals.setXYZ(i+sides,first.x,first.y,first.z)
  }
  const mat=lit(0xfff8f2,.66,0,map)
  mat.onBeforeCompile=s=>{
    s.vertexShader='attribute vec3 temple; attribute vec2 reverseUv; varying vec3 side; varying vec2 scalp;\n'+
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nside=temple; scalp=reverseUv;')
    s.fragmentShader='varying vec3 side; varying vec2 scalp;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec3 base=texture2D(map,vMapUv).rgb;
      vec3 strands=texture2D(map,scalp).rgb;
      vec3 profile=mix(vec3(.49,.194,.087),strands,side.y);
      diffuseColor.rgb*=mix(base,profile,side.x)*side.z;
    `)
  }
  return {geo,mat}
}

function ear(parent,map,side) {
  // The helix rolls back around the concha and turns into a narrower lobe.
  const pos=[],uv=[],index=[]
  const steps=40
  for(let j=0;j<=10;j++){
    const radius=j/10
    for(let i=0;i<=steps;i++){
      const a=i*2*pi/steps, h=radius*Math.sin(a), u=radius*Math.cos(a)
      const x=307+u*54+h*15
      const z=32-51*u+21*bell(radius-.76,.21)+15*bell(u+.37,.26)*bell(h,.51)
      pos.push(-side*x*scale,.018+(402+111*h)*scale,-z*scale)
      uv.push((631+side*(308+u*50+h*13))/size,1-(626-h*108)/size)
      if(i&&j){
        const k=j*(steps+1)+i
        index.push(k-steps-2,k-1,k,k-steps-2,k,k-steps-1)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setIndex(side>0?index:index.reverse())
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  const mat=lit(0xffeee1,.73,0,map)
  mat.side=T.DoubleSide
  mesh(parent,g,mat)
}

// Wind the wisps along the head sections so the silhouette holds up in profile.
function hairline(parent) {
  const r=rng(712), pos=[], indices=[], tint=[]
  for(let i=0;i<490;i++){
    const t0=(r()-.5)*2*pi
    const upperLimit=160+268*(1-Math.max(0,Math.cos(t0)))
    const base=58+r()*upperLimit
    const sweep=(.12+r()*.4)*(Math.sin(t0)<.17?-1:1)
    const rise=52+r()*91, height=6+r()*29, width=1.2+8*r()**3
    const color=new T.Color(0x201a1b).multiplyScalar(.4+1.3*r())
    for(let j=0;j<=8;j++){
      const f=j/8
      const t=t0+sweep*f
      const y=base+rise*f
      const [w,front,rear]=section(y)
      const offset=-9+(height+9)*Math.sin(f*pi)+8*f
      const k=pos.length/3
      for(const sign of [-1,1]){
        const a=t+sign*width*(1.06-f)/w
        const c=Math.cos(a)
        const z=(front+rear)*.5+profile(c)*(front-rear)*.5
        pos.push(-Math.sin(a)*(w+offset)*scale*1.036,
          .018+(1028-y+offset*smooth((271-y)/240))*scale,-(z+c*offset)*scale)
        tint.push(color.r,color.g,color.b)
      }
      if(j)indices.push(k-2,k,k+1,k-2,k+1,k-1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  geo.computeVertexNormals()
  const material=lit(0xffffff,.53)
  material.vertexColors=true
  material.side=T.DoubleSide
  mesh(parent,geo,material)
}

export function runnerHead(parent,map) {
  const {geo,mat}=skull(map)
  const face=mesh(parent,geo,mat)
  ear(parent,map,-1)
  ear(parent,map,1)
  hairline(parent)
  return (open,lift)=>{
    face.morphTargetInfluences[0]=clamp(open)
    face.morphTargetInfluences[1]=clamp(lift)
  }
}
