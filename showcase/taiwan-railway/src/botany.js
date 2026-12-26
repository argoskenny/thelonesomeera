import * as T from 'three'
import { random } from './route.js'

export const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const grow=(p,a,d,h)=>v(p.x+Math.cos(a)*d,p.y+h,p.z+Math.sin(a)*d)
export const ink=(hex,gain=1)=>new T.Color(hex).multiplyScalar(gain).toArray()
const {sin,cos,PI}=Math
const tau=2*PI

function plantBand(){
  return new T.InstancedBufferAttribute(new Float32Array(4),4,false,65535)
}

// Shared, indexed plant templates. Each blade has its own ridgeline, two
// independently lit sides and a tapered tip, never a transparent rectangle.
export class Surface {
  constructor(simpleOnly=false){
    this.simpleOnly=simpleOnly
  }
  xyz=[]; uv=[]; shade=[]; bend=[]; index=[]
  // Retain the leaf spine, root and tip in the lighter mesh. Share vertex
  // buffers and lighting normals, changing only the triangle list.
  simple=[]
  copied=0
  // Deltas collapse redundant rows onto a leaf's base or tip. In the
  // cheaper index buffer use the same space to store offsets to the twig.
  contour=[]
  anchors=[]
  vertex(p,u,t,c,light,stem=0,tip=0,wet=0,phase=0) {
    this.xyz.push(p.x,p.y,p.z)
    this.uv.push(u,t)
    this.shade.push(c[0]*light,c[1]*light,c[2]*light)
    this.bend.push(stem,tip,wet,phase)
    this.contour.push(0,0,0,0)
    return this.xyz.length/3-1
  }
  join(stride) {
    const i=this.xyz.length/3-1
    this.index.push(i-stride-1,i-stride,i,i-stride-1,i,i-1)
  }
  finish() {
    const g=new T.BufferGeometry()
    for(const [name,values,size] of [['position',this.xyz,3],['color',this.shade,3],['uv',this.uv,2],['bend',this.bend,4]])
      g.setAttribute(name,new T.Float32BufferAttribute(values,size))
    if(!this.simpleOnly)g.setAttribute('shapeDelta',new T.Float32BufferAttribute(this.contour,4))
    // A single constant record per draw, shared across all placements. The
    // default also covers crops and potted plants outside the nursery.
    g.setAttribute('plantBand',plantBand())
    g.setIndex(this.index)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    g.boundingSphere.radius+=.86
    if(this.simple.length||this.simpleOnly) {
      // On phones the single folded leaf is the finest mesh. Pack its
      // vertices contiguously and only keep the offsets back to the twig.
      const coarse=this.simpleOnly?g:new T.BufferGeometry()
      if(!this.simpleOnly){
        for(const [name,attr] of Object.entries(g.attributes))coarse.setAttribute(name,attr)
        for(let i=this.copied;i<this.index.length;i++)this.simple.push(this.index[i])
        coarse.setIndex(this.simple)
        coarse.setAttribute('plantBand',plantBand())
        coarse.boundingSphere=g.boundingSphere.clone()
        g.userData.coarse=coarse
      }
      const offsets=new Float32Array(this.contour.length)
      for(let i=0;i<this.anchors.length;i+=2){
        const root=this.anchors[i], end=this.anchors[i+1]
        for(let j=root+1;j<=end;j++)for(let k=0;k<3;k++)
          offsets[j*4+k]=this.xyz[j*3+k]-this.xyz[root*3+k]
      }
      coarse.setAttribute('shapeDelta',new T.BufferAttribute(offsets,4))
    }
    return g
  }

  leaf(p,a,d,h,half,curl,bank,c,brightness,stem,phase,detail=false) {
    if(!this.simpleOnly)for(let i=this.copied;i<this.index.length;i++)this.simple.push(this.index[i])
    const span=Math.hypot(d,h)
    const first=this.vertex(p,.5,0,c,brightness*.54,stem)
    const rows=this.simpleOnly?1:detail?6:4
    for(let j=0;j<rows;j++) {
      const f=.5-.5*cos(PI*(j+1)/(rows+1))
      const spine=grow(p,a+.061*sin(phase)*sin(PI*f),d*f,h*f+curl*.74*sin(PI*f))
      for(let k=-1;k<=1;k++) {
        const lateral=half*k*sin(PI*f)**(.63+.1*cos(phase))*(1+.42*(.5-f)+k*.14*sin(phase+PI*f))
        const q=grow(spine,a+PI*.5,lateral,lateral*(.78*bank+.36*f)-Math.abs(lateral)*(.13+.19*f))
        this.vertex(q,.5+lateral/(half*2.36),f,c,brightness*(.69+.38*f+.11*k),stem,.17*span*f,.098*span*f*f,phase)
        if(j && k>-1)this.join(3)
      }
    }
    const end=this.vertex(grow(p,a,d,h),.5,1,c,brightness*1.13,stem,.203*span,.128*span,phase)
    this.index.push(first,first+2,first+1, first,first+3,first+2, end-3,end-2,end, end-2,end-1,end)
    this.anchors.push(first,end)
    if(this.simpleOnly)return
    const mid=first+2+3*(rows/2-1)
    for(let i=first+1;i<end;i++){
      if(Math.abs(i-mid)<=1)continue
      const target=i<mid?first:end
      for(let a=0;a<3;a++)this.contour[i*4+a]=this.xyz[i*3+a]-this.xyz[target*3+a]
      // The folded point must bend by exactly as much as its destination.
      this.contour[i*4+3]=target===first?-1:span
    }
    this.simple.push(first,mid,mid-1, first,mid+1,mid, mid-1,mid,end, mid,mid+1,end)
    this.copied=this.index.length
  }

  // An arcing ribbon split longitudinally into segments. Width at the tip
  // vanishes. A continuous spine prevents visible cracks during gusts.
  blade(path,angle,width,bank,c,steps,flex,load,phase,gain=1,base=0,baseLoad=0) {
    const side=angle+PI*.5
    const a=this.vertex(path(0),.5,0,c,gain*.46,base,0,baseLoad)
    for(let j=1;j<steps;j++) {
      const f=j/steps, p=path(f)
      const w=width*(1-.54*f)*(.7+.3*sin(PI*f))
      for(const k of [-1,1]) {
        this.vertex(grow(p,side,w*k,k*w*(bank+.41*f)),k*.5+.5,f,c,gain*(.51+.64*f+.064*k),
          base+flex*.31*f*f,flex*.69*f*f,baseLoad+load*f*f,phase)
      }
      if(j>1)this.join(2)
    }
    const b=this.vertex(path(1),.5,1,c,gain*1.1,base+flex*.31,flex*.69,baseLoad+load,phase)
    this.index.push(a,a+2,a+1,b-2,b-1,b)
  }
}

// An irregular tussock of bent blades. Panicles grow from the same centre
// as the culm and share its tip displacement, including rain loading.
function tussock(seed,reeds=false,rice=false) {
  const r=random(seed)
  const g=new Surface()
  const count=rice?13:reeds?58:42
  const palette=rice?[0xb4bd53,0x9fb955,0x89ae58]:reeds?[0x707839,0x797a41,0x4a662a,0x9d884a]:[0x526934,0x707c3f,0x848748,0x77814b]
  for(let i=0;i<count;i++) {
    const a=i*2.4+.6*r(), f=i/count
    const root=grow(v(),a,(rice?.12:.27)*f,-.04)
    const length=(.6+.54*r())*(1-.43*f)
    const reach=(.12+.59*f)*(.73+.54*r())
    const bow=.33*f*(.63+.84*r())
    const h=length*(1-.72*f*f)
    const path=t=>grow(root,a,reach*t*t,h*t+bow*sin(PI*t))
    const colour=ink(palette[Math.floor(palette.length*r())],.59+r()*.61)
    g.blade(path,a,(.013+.018*r())*(rice?.92:1),r()-.5,colour,rice?4:5,
      .33*length,.16*length,a,.76+.27*r())
  }
  if(reeds||rice)for(let k=0;k<(rice?3:5);k++){
    const a=k*2.4+r(), d=.14+.57*r(), h=(rice?.91:1.2)+r()*.36
    const point=t=>grow(v(),a,d*t*t,h*t+.12*sin(t*PI))
    const straw=ink(rice?0xe4ba6a:0xb3a474)
    const radius=rice?.008:.006
    for(let j=0;j<=4;j++) {
      const t=j/4
      for(const sign of [-1,1])g.vertex(grow(point(t),a+PI*.5,radius*sign,0),.5+sign*.5,t,straw,.56+.33*t,
        .29*t*t,.094*t*t,.186*t*t,a)
      if(j)g.join(2)
    }
    const top=point(1)
    const axis=t=>grow(top,a,(rice?.081:.17)*t,(rice?.077:.199)*t)
    for(let j=0;j<=3;j++) {
      const f=j/3
      for(const side of [-1,1]){
        g.vertex(grow(axis(f),a+PI*.5,side*(.0046-.003*f),0),.5+.5*side,f,straw,.86,.29,.094,.186,a)
      }
      if(j)g.join(2)
    }
    for(let j=0;j<(rice?4:23);j++) {
      const f=j/(rice?4:23), dir=a+j*2.4
      const origin=axis(f)
      const len=(rice?.113:.197)*(.73+.56*r())*(1-.47*f)
      const tip=grow(grow(origin,a,len*.51,0),dir,len*(.17+.43*r()),len*(rice?-.67:.82))
      const c=rice?straw:ink(j%2?0xe7d7b1:0xc8b895)
      const i=g.vertex(origin,.5,0,c,.68,.29,.094,.186,a)
      const mid=origin.clone().lerp(tip,.49)
      for(const side of [-1,1])g.vertex(grow(mid,dir+PI*.5,(rice?.008:.005)*side,.013),side*.5+.5,.5,c,.97,.29,.098,.194,a)
      g.vertex(tip,.5,1,c,1.05,.29,.106,.201,a)
      g.index.push(i,i+1,i+2,i+2,i+1,i+3)
    }
  }
  return g.finish()
}

function fern(seed) {
  const r=random(seed), g=new Surface()
  for(let j=0;j<8;j++){
    const a=j*2.4+r()*.42, length=.57+r()*.46
    const lift=(.73-.75*j/8)*length
    const spine=t=>grow(v(),a,length*t,lift*t+.32*length*sin(PI*t))
    const c=ink(j%2?0x5f7e33:0x799346,.75+.33*r())
    const flex=t=>.19*t*t
    for(let k=0;k<=16;k++) {
      const f=k/16, p=spine(f)
      for(const sign of [-1,1])g.vertex(grow(p,a+PI*.5,.006*sign,0),.5+.5*sign,f,c,.81,flex(f))
      if(k)g.join(2)
    }
    // Keep the strip contiguous. A new pinna inserts a variable number
    // of vertices, so the next stem row cannot follow it by a fixed stride.
    for(let k=1;k<=16;k++) {
      const f=k/16, p=spine(f)
      for(const side of [-1,1]){
        const angle=a+side*(1.36-.49*f+.11*r())
        const d=(.039+.156*sin(PI*Math.pow(f,.73)))*length*(.94+.092*r())
        g.leaf(p,angle,d,d*(.46-.73*f),.025*length,d*.22,side*(.22+.13*r()),c,.68+.32*f,flex(f),a+side*f)
      }
    }
  }
  return g.finish()
}

// Woody shrubs and philodendron-like rosettes. The small template is also
// used in window boxes; its origin is at soil level inside the pot.
function shrub(seed,compact) {
  const g=new Surface(),r=random(seed)
  for(let j=0;j<(compact?8:19);j++){
    const a=2.4*j+r()*.52, h=.38+r()*.65, d=.089+r()*.49
    const p=t=>grow(v(),a,d*t*t,h*t)
    const bark=ink(0x72603a)
    for(let k=0;k<=5;k++) {
      const f=k*.2, root=p(f)
      for(const side of [-1,1])g.vertex(grow(root,a+PI*.5,.009*side,0),side*.5+.5,f,bark,.93,.134*f*f)
      if(k)g.join(2)
    }
    for(let k=2;k<=5;k++){
      const f=k*.2, root=p(f)
      for(const side of [-1,1]){
        const dir=a+side*(1.21+.73*r())
        const hue=j%3===0?0x5c7732:j%3===1?0x456934:0x889247
        const len=compact?.162+.14*r():.088+.11*r()
        g.leaf(root,dir,len,len*(.61-1.08*r()),len*(compact?.32:.25),len*.24,.72*r()-.36,
          ink(hue,.72+r()*.43),.42+.58*f,.134*f*f,a+k,compact)
      }
    }
  }
  return g.finish()
}

function trailingFig() {
  const r=random(7752), g=new Surface()
  const path=t=>v(.016+t+.041*sin(t*16),-t,.11*sin(t*10)+.038*sin(t*21))
  for(let i=0;i<=21;i++) {
    const t=i/21,p=path(t), flex=.103*t*t
    for(const side of [-1,1])g.vertex(grow(p,PI*.5,side*(.011-.008*t),0),
      .5+side*.5,t,[.093,.105,.031],.93,flex)
    if(i)g.join(2)
  }
  for(let i=0;i<=21;i++){
    const t=i/21,p=path(t), flex=.103*t*t
    if(i>17 && r()<.46)continue
    const side=i%2?-1:1
    const length=(.094+.129*r())*(1-.54*t)
    const dir=side*(.74+r()*1.13)
    const tone=ink(i%3?0x608138:0x7f984b,.67+r()*.42)
    g.leaf(p,dir,length,-length*(.44+r()*.82),length*(.31+.169*r()),
      .31*length,r()-.5,tone,.79+.24*t,flex,dir+3*t,true)
    if(i%6===2)g.leaf(p,-dir,.12,-.062,.045,.037,.28,tone,.73,flex,dir,true)
  }
  return g.finish()
}

export function groundLibrary() {
  return {
    ivy:trailingFig(), grass:tussock(5267), sedge:tussock(6458), reed:tussock(7339,true),
    fern:fern(644598), scrub:shrub(84108,false), herb:shrub(71591,true),
    rice:tussock(8419,false,true)
  }
}

// Trunk, leaf sheaths and midrib have continuous attachment points. The
// crown shares the lateral displacement of the top of the stem.
function tropical(seed,banana,low) {
  const r=random(seed), wood=new Surface(), leaf=new Surface()
  const height=banana?2.23:7.7, radius=banana?.147:.109
  const lean=(r()-.5)*height*.173, sway=banana?.095:.251
  const axis=f=>v(lean*f*f,height*f,.111*sin(PI*f))
  const trunk=ink(banana?0x768337:0xb3aea0,banana?1:2.87)
  const tube=banana?leaf:wood
  const slices=banana?11:28
  for(let j=-1;j<=slices;j++){
    const t=Math.max(-.11,j/slices)
    const rad=radius*(1+.35*Math.exp(-Math.max(0,t)*12)-.2*t+.115*sin(t*7))
    const p=axis(t)
    if(j<0)p.y=-.64
    for(let k=0;k<=10;k++) {
      const a=tau*k/10
      const q=grow(p,a,rad*(1+.047*sin(5*a+3*t)),.012*sin(a))
      tube.vertex(q,banana?k/10:2+k/10,banana?4+t:t*4.4,trunk,(.73+.41*t)*(1+.18*sin(k*1.88)),sway*Math.max(0,t)**2)
      if(k&&j>=0)tube.join(11)
    }
  }
  const count=banana?14:20, collar=banana?.41:1.13
  const top=axis(1)
  for(let j=0;j<count;j++){
    const a=j*2.4+r()*.29, f=j/(count-1)
    const length=(banana?2.25:2.61)*(.81+r()*.36)
    const spread=length*(.87+.19*sin(PI*f)-.69*f**3)
    const height=length*((banana?1.57:1.53)*f-.8)
    const curve=length*(.26+r()*.157)
    const c=ink(j<2?0x886135:banana?(j%2?0x83a23a:0x66832a):(j%2?0x516c2d:0x728742),.56+.72*f)
    const start=grow(top,a,radius*.36,-.16*(1-f))
    const spine=t=>grow(start,a,spread*t,height*t+curve*sin(PI*t))
    const wind=t=>sway+t*t*(banana?.314:.41)
    const sag=t=>(banana?.29:.19)*t*t
    const twist=(r()-.5)*1.49
    // Layered bases of the upright crownshaft, curling out as they dry.
    for(let k=0;k<=4;k++) {
      const t=k/4, drop=(1-t)*collar
      const p=axis(1-drop/(banana?2.23:7.7))
      for(const side of [-1,1]){
        const q=grow(p,a+.55*side,radius*(.84+.41*t),.04*side)
        leaf.vertex(q,side*.5+.5,t,c,.55+t*.39,sway*(1-drop/(banana?2.23:7.7))**2)
      }
      if(k)leaf.join(2)
    }
    // A continuous keel, also visible through the splits.
    const steps=low?25:banana?46:43
    const stripe=ink(j<2?0x936839:0xa9ac57)
    for(let k=0;k<=steps;k++) {
      const t=k/steps,p=spine(t)
      for(const side of [-1,1]){
        leaf.vertex(grow(p,a+PI*.5,side*(.024-.019*t),.004),side*.5+.5,t,stripe,.64+.39*f,wind(t),0,sag(t))
      }
      if(k)leaf.join(2)
    }
    for(const side of [-1,1]){
      if(!banana) {
        // Pinnae are independent pointed blades. Their weight pulls
        // the outside edge down progressively toward the end of a frond.
        for(let k=3;k<steps;k++){
          const t=(k+.62*r())/steps
          const base=spine(t)
          const az=a+side*(1.27-.6*t+.24*r())
          const len=(.46+.21*r())*sin(PI*t**.72)**.68
          const tilt=side*twist*.51+(f-.55)*.78-.59*t+(r()-.5)*.29
          const path=u=>grow(base,az-.18*side*u,len*u,len*u*(tilt+.32-.73*u))
          leaf.blade(path,az,(.039+.013*r())*(1-.38*t)*(low?1.52:1),twist,c,low?3:5,.134*len,.124*len,a+side*t,.78+.38*r(),wind(t),sag(t))
        }
      } else {
        // The edge of a banana leaf is split along individual veins.
        // Share each strip's end until a tear changes its curl and length.
        let curl=.2+r()*.27, fraction=1
        for(let k=6;k<steps;k++){
          if(k>10 && r()<.09+.15*(1-f)) {
            fraction=r()<.33?.42+r()*.41:.93+r()*.07
            curl=.12+.72*r()
          }
          for(let edge=0;edge<=1;edge++) {
            const t=(k+edge)/steps, mid=spine(t)
            const reach=.169*length*sin(PI*(k+edge-6)/(steps-6))**.61
            const segments=low?2:4
            for(let i=0;i<=segments;i++) {
              const q=i/segments, w=reach*q*fraction
              const p=grow(grow(mid,a,w*.28,.012*sin(t*97)*q),a+PI*.5,
                side*w,w*(twist*side*t+.22-curl*q*q)+.017*q*q*sin(37*t+side))
              leaf.vertex(p,.5+side*q*.5,2+t,c,(.88+.1*t)*(1+.07*side+.069*sin(t*113)),
                wind(t),.158*w,sag(t)+.16*w,a+side*t)
              if(edge&&i)leaf.join(segments+1)
            }
          }
        }
      }
    }
  }
  return {wood:banana?null:wood.finish(),leaf:leaf.finish()}
}

export function tropicalLibrary(low=false) {
  return [8791,54311,1709,53181].map((seed,i)=>tropical(seed,i>=2,low))
}
