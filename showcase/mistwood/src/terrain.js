// PBR watershed. Distances in meters, vertex and surface masks in world space.
import * as T from 'three'
import { height, level, noise, path, width, river, bank, ponds, ramp, rng } from './world.js'
import { trailDebris } from './litter.js'
import { cliffs, readBoulders } from './cliffs.js'
import { stream } from './stream.js'

const {abs,cos,sin,min,max,hypot,pow,floor} = Math
const add = (g,k,array,n) => g.setAttribute(k,new T.Float32BufferAttribute(array,n))
async function maps(ctx) {
  const loader = new T.TextureLoader()
  const textures = {}
  const load = async (key,file,sRGB=false)=>{
    const t = await loader.loadAsync('./assets/terrain/'+file)
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.anisotropy=min(ctx.renderer.capabilities.getMaxAnisotropy(),sRGB ? 8:4)
    if (sRGB) t.colorSpace=T.SRGBColorSpace
    textures[key]={value:t}
  }
  await Promise.all(['earth','litter','stone','gravel','moss'].flatMap(k=>[
    load('soil_'+k,k+'.jpg',true),load('soil_'+k+'N',k+'-n.jpg')
  ]).concat(load('soil_relief','relief.png')))
  return textures
}

function surfaces(tex,rock) {
  const m=new T.MeshStandardMaterial({roughness:1})
  const shared = 'varying vec4 vSoilField; varying vec3 vSoilP; varying vec3 vSoilN;'
  m.customProgramCacheKey=()=>rock?'lichen':'alluvium'
  m.onBeforeCompile = s=>{
    Object.assign(s.uniforms,tex)
    s.vertexShader = shared+'\nattribute vec4 soilField;\n'+s.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
      vSoilField=soilField;
      vSoilP=position;
      vSoilN=normal;`)
    const declarations = Object.keys(tex).map(k=>'uniform sampler2D '+k+';').join('\n')
    s.fragmentShader = shared+'\n'+declarations+'\n'+s.fragmentShader
      .replace('#include <map_fragment>',rock?rockShader:trailShader)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor = clamp(soilR, .105, .92);')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + mat3(viewMatrix)*soilOffset);')
  }
  return m
}

// Displacement-informed transitions preserve loose litter on wet mud.
// RG encodes tangent-space normal, B encodes micro-roughness, AO baked in color.
const trailShader = /* glsl */`
  vec2 xySoil = vSoilP.xz * vec2(1.,-1.);
  vec2 uEarth = xySoil*.467;
  vec2 uLeaf = mat2(.8,.6,-.6,.8)*xySoil*.38;
  vec2 uBed = xySoil*.482;
  vec3 earthN = texture2D(soil_earthN,uEarth).rgb;
  vec3 leafN = texture2D(soil_litterN,uLeaf).rgb;
  vec3 bedN = texture2D(soil_gravelN,uBed).rgb;
  float sHeight = texture2D(soil_relief,uEarth).r;
  float lHeight = texture2D(soil_relief,uLeaf).g;
  float bHeight = texture2D(soil_relief,uBed).a;
  float cover=smoothstep(.20,.82, vSoilField.x+(lHeight-sHeight)*.62+(leafN.b-earthN.b)*.34);
  float shore=smoothstep(.18,.85, vSoilField.y+(bHeight-.5)*.63);
  float wetness=clamp(vSoilField.z + (.48-sHeight)*1.32 - cover*.35,.0,1.);
  vec3 base=texture2D(soil_earth,uEarth).rgb*vec3(2.32,2.72,2.91);
  vec3 leaves=texture2D(soil_litter,uLeaf).rgb*vec3(.83,1.08,1.22);
  vec3 shoreGravel=texture2D(soil_gravel,uBed).rgb*vec3(.82,.95,.99);
  vec3 soilCol = mix(mix(base,leaves,cover),shoreGravel,shore);
  float macro = texture2D(soil_relief,xySoil*.048).g;
  diffuseColor.rgb *= soilCol * mix(.78,1.47,macro) * (1.-wetness*.14) * vSoilField.w;
  vec2 dSoil = mix(mix(earthN.rg-.5,mat2(.8,-.6,.6,.8)*(leafN.rg-.5),cover),bedN.rg-.5,shore);
  float soilR = mix(mix(earthN.b,leafN.b,cover),bedN.b,shore) * (1.-.67*wetness);
  soilR += (lHeight-.5)*.22*cover;
  vec3 soilOffset=vec3(dSoil.x,0.,-dSoil.y)*mix(1.75,1.16,wetness);
`

// Three-axis projections follow the stone's local slope; rain washes off steep
// faces while humus and lichen collect on shelves above the high-water mark.
const rockShader = /* glsl */`
  vec3 nGeo=normalize(vSoilN);
  vec3 tri = pow(abs(nGeo),vec3(4.));
  tri/=max(.001,dot(tri,vec3(1.)));
  vec3 pRock=vSoilP*.475;
  vec2 ux=pRock.zy, uy=pRock.xz*vec2(1.,-1.), uz=pRock.xy;
  vec3 rockColor=texture2D(soil_stone,ux).rgb*tri.x+texture2D(soil_stone,uy).rgb*tri.y+texture2D(soil_stone,uz).rgb*tri.z;
  vec3 sx=texture2D(soil_stoneN,ux).rgb, sy=texture2D(soil_stoneN,uy).rgb, sz=texture2D(soil_stoneN,uz).rgb;
  vec2 mossUV=uy*1.84+.23*ux;
  vec3 mAlbedo=texture2D(soil_moss,mossUV).rgb;
  vec3 mossN=texture2D(soil_mossN,mossUV).rgb;
  float ledges=texture2D(soil_relief,uy+.09*uz).b;
  float moss=smoothstep(.20,.69,.61*nGeo.y+ledges*.58+.31*vSoilField.x+(mAlbedo.g-mAlbedo.r)*1.84-.29)*smoothstep(.01,.30,vSoilField.z);
  vec3 bare=rockColor*vec3(.79,.91,.96);
  vec3 living=mAlbedo*vec3(.69,1.61,.72)+rockColor*vec3(.091,.23,.087);
  float bath=1.-smoothstep(.02,.43,vSoilField.z);
  diffuseColor.rgb*=mix(bare,living,moss)*vSoilField.y*vSoilField.w*(1.-.13*bath);
  float soilR=mix((sx.b*tri.x+sy.b*tri.y+sz.b*tri.z)*(.94-.48*bath),mossN.b*1.19,moss);
  vec3 soilOffset=tri.x*vec3(0.,sx.g-.5,sx.r-.5)+tri.y*vec3(sy.r-.5,0.,.5-sy.g)+tri.z*vec3(sz.r-.5,sz.g-.5,0.);
  soilOffset=mix(soilOffset*2.09,vec3(mossN.r-.5,0.,.5-mossN.g)*1.51,moss);
`

function floorMesh(ctx,tex,register) {
  // Non-uniform sampling, extra topology near the banks and puddles. Tiles
  // share the exact same border vertices and are culled individually.
  const xx=[],columns=[]
  for(let k=-104;k<105;) {
    xx.push(k)
    k+=abs(k)<10?.143:abs(k)<26?.32:abs(k)<67?.46:.88
  }
  const steps = [[],[],[],[]]
  for(let layer=0;layer<4;layer++){
    const list=steps[layer]
    for(let z=-104;z<104;){
      list.push(z)
      const dense=!layer && ponds.some(p=>abs(z-p.z)<1.92*p.rz)
      z+=dense?.080:abs(z)<73?[.225,.340,.43,.77][layer]:.86
    }
    list.push(104)
  }
  let total=0
  for(const x of xx){
    const zz=steps[abs(x)<10?0:abs(x)<26?1:abs(x)<68?2:3]
    columns.push({zz,start:total})
    total+=zz.length
  }
  const pos=new Float32Array(total*3), field=new Float32Array(total*4)
  const frame=document.createElement('canvas')
  const source=tex.soil_relief.value.image
  frame.width=source.width; frame.height=source.height
  const reads=frame.getContext('2d')
  reads.drawImage(source,0,0)
  const data=reads.getImageData(0,0,512,512).data
  const ridge=(u,v,c)=>(data[((floor(-v*512)&511)*512+(floor(u*512)&511))*4+c]-128)/128
  for(let i=0;i<xx.length;i++){
    const {zz,start}=columns[i],x=xx[i]
    for(let j=0;j<zz.length;j++) {
      const z=zz[j], rp=river(z), rb=bank(z), px=path(z), w=width(z)
      const p=start+j, bankDist=abs(x-rp)-rb, distance=abs(x-px)
      const fleck=noise(x*2.65,z*2.65)-.5
      const patch=noise(.70*x,.70*z)
      const leaf=ramp(.19,1.30,distance/w+fleck*.38+.28*patch)*( .73+.32*noise(x*.4,z*.4))
      const bed=1-ramp(-.10,1.44,bankDist+fleck*.38)
      let wet=.23+.49*patch+.58*bed+.24*(1-leaf)+.32*fleck
      for(const p of ponds) if(abs(z-p.z)<p.rz*1.6) wet+=.61*(1-ramp(.86,1.64,hypot((x-p.x)/p.rx,(z-p.z)/p.rz)))
      const earth=ridge(x*.467,-z*.467,0)*.013
      const litter=ridge((.8*x+.6*z)*.38,(.6*x-.8*z)*.38,1)*.026
      const gravel=ridge(x*.482,-z*.482,3)*.022
      pos[p*3]=x;pos[p*3+1]=height(x,z)+((1-leaf)*earth+leaf*litter)*(1-bed)+bed*gravel;pos[p*3+2]=z
      if(abs(x)<7)for(const pool of ponds) {
        if(abs(z-pool.z)>1.45*pool.rz)continue
        const radius=hypot((x-pool.x)/pool.rx,(z-pool.z)/pool.rz)
        const margin=ramp(.96,1.10,radius)*(1-ramp(1.24,1.45,radius))
        const y=pos[p*3+1]
        pos[p*3+1]=y+margin*max(0,pool.y+.022-y)
      }
      field[p*4]=leaf;field[p*4+1]=bed;field[p*4+2]=wet;field[p*4+3]=1
    }
  }
  const all=new T.BufferGeometry()
  all.setAttribute('position',new T.BufferAttribute(pos,3))
  all.setAttribute('soilField',new T.BufferAttribute(field,4))
  // Merge adjoining columns by Z. Differing resolutions meet at shared
  // vertices, preserving a watertight surface without view-dependent popping.
  const tiles=new Map()
  const indices=new Uint32Array((2*total-columns[0].zz.length-columns.at(-1).zz.length-2*(xx.length-1))*3)
  let cursor=0
  for(let i=0;i<xx.length-1;i++) {
    const a=columns[i],b=columns[i+1]
    let j=0,k=0
    while(j<a.zz.length-1||k<b.zz.length-1) {
      const left=a.start+j, right=b.start+k
      const key=floor(xx[i]/28)*12+floor(a.zz[j]/25)
      if(!tiles.has(key))tiles.set(key,[])
      const mid=(a.zz[j+1]??Infinity)<=(b.zz[k+1]??Infinity)?a.start+(++j):b.start+(++k)
      tiles.get(key).push(left,mid,right)
      indices[cursor++]=left;indices[cursor++]=mid;indices[cursor++]=right
    }
  }
  all.setIndex(new T.BufferAttribute(indices,1))
  all.computeVertexNormals()
  // A second index buffer only collapses interior vertices. Border vertices
  // are invariant, so neighboring tiles can switch independently at distance.
  const parent = new Uint32Array(total)
  for(let i=0;i<xx.length;i++){
    const {start,zz}=columns[i]
    const interior=i>=1 && i<xx.length-1 && floor(xx[i-1]/28)===floor(xx[i+1]/28)
      && columns[i-1].zz===zz && columns[i+1].zz===zz
    for(let j=0;j<zz.length;j++){
      const k=start+j
      parent[k]=k
      if(!interior || !j || j>=zz.length-1 || floor(zz[j-1]/25)!==floor(zz[j+1]/25)) continue
      const col=i-((i&1)&&abs(xx[i])<25?1:0)
      const row=j-(j&1)
      parent[k]=columns[col].start+row
    }
  }
  const m=surfaces(tex,false), point=new T.Vector3()
  for(const list of tiles.values()) {
    const g=new T.BufferGeometry()
    for(const a of ['position','normal','soilField'])g.setAttribute(a,all.getAttribute(a))
    g.setIndex(list)
    g.boundingBox=new T.Box3()
    for(const k of list)g.boundingBox.expandByPoint(point.fromArray(pos,3*k))
    g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere())
    const mesh=new T.Mesh(g,m)
    mesh.name='Riparian floor';mesh.receiveShadow=true
    const reduced=[]
    for(let j=0;j<list.length;j+=3){
      const a=parent[list[j]],b=parent[list[j+1]],c=parent[list[j+2]]
      if(a!==b&&a!==c&&b!==c)reduced.push(a,b,c)
    }
    const farIndex=new T.BufferAttribute(new Uint32Array(reduced),1)
    register(mesh,99,farIndex)
  }
  function lower(axis,t) {
    let a=0,b=axis.length-1
    while(a+1<b){
      const k=(a+b)>>1
      if(axis[k]>t)b=k;else a=k
    }
    return a
  }
  function groundTriangle(x,z) {
    const i=lower(xx,x), {zz,start}=columns[i], j=lower(zz,z)
    const u=(x-xx[i])/(xx[i+1]-xx[i]),v=(z-zz[j])/(zz[j+1]-zz[j])
    const a=(start+j)*3+1,b=(columns[i+1].start+j)*3+1
    if(u+v<=1)return pos[a]*(1-u-v)+pos[b]*u+pos[a+3]*v
    return pos[b+3]*(u+v-1)+pos[b]*(1-v)+pos[a+3]*(1-u)
  }
  // Stamp short-range ambient occlusion around tree boles and rocks.
  function bake(){
    for(const o of ctx.colliders) {
      const r=o.r*1.65+.18
      if(o.r<.11)continue
      const i0=xx.findIndex(x=>x>=o.x-r)
      if(i0<0)continue
      for(let i=i0;i<xx.length&&xx[i]<o.x+r;i++){
        const {zz,start}=columns[i],j0=zz.findIndex(z=>z>=o.z-r)
        if(j0<0)continue
        for(let j=j0;j<zz.length&&zz[j]<o.z+r;j++){
          const index=(start+j)*4+3,d=hypot(xx[i]-o.x,zz[j]-o.z)
          field[index]=min(field[index],.33+.67*ramp(o.r*.47,r,d))
        }
      }
    }
    all.getAttribute('soilField').needsUpdate=true
    trailDebris(ctx,groundTriangle,register)
  }
  return {bake,sample:groundTriangle}
}

function outcrops(ctx,tex,register,sample){
  const rand=rng(43112), groups=new Map(),wake=[]
  const shapes=[0,1,2,3,5].map(d=>new T.IcosahedronGeometry(1,d))
  const pts=shapes.map(s=>{
    const p=s.attributes.position, map=new Map(), vs=[], idx=[]
    for(let i=0;i<p.count;i++){
      const v=new T.Vector3().fromBufferAttribute(p,i)
      const k=[v.x,v.y,v.z].map(x=>Math.round(x*1000)).join()
      if(!map.has(k)){map.set(k,vs.length);vs.push(v)}
      idx.push(map.get(k))
    }
    return {vs,idx}
  })
  function stone(x,z,size) {
    const y=size<.18&&abs(x)<9.6?sample(x,z):height(x,z),h=level(z)
    const inRiver=abs(river(z)-x)<bank(z)+.36
    const key=(floor(x/26)+5)*16+floor(z/26)
    if(!groups.has(key)) groups.set(key,{v:[],f:[],i:[]})
    const {v,f,i}=groups.get(key), first=v.length/3
    const s=pts[size>1.68?4:size>.82?3:size>.46?2:size>.139?1:0]
    const a=rand()*6.28, ca=cos(a),sa=sin(a)
    const wet=inRiver?1:0
    const scaleY=(.40+pow(rand(),1.6)*.72+(size>.55?.14:0))*size
    const scaleZ=(.54+.47*rand())*size
    const tilt=rand()*.56-.28, angle=rand()*.44-.22
    const value=.75+.74*rand(), age=rand()
    const cy=y-scaleY*(size>.16?.14:.025)
    let top=-999
    for(const q of s.vs){
      const n1=noise(x+q.x*1.7+.8*q.y,z+q.z*1.7)
      const n2=noise(x+q.x*3.3,z+q.z*3.3+2*q.y)
      // A mix of stream-polished cobbles and sharply fractured slate.
      const angular=age<.50?.45:age<.83?.68:.94
      const k=size>.18?angular:.87
      const d=.78+n1*.29+n2*.156+q.y*tilt*.29
      const u=Math.sign(q.x)*pow(abs(q.x),k)*size*d
      const w=Math.sign(q.z)*pow(abs(q.z),k)*scaleZ*d
      const clipped=Math.min(Math.sign(q.y)*pow(abs(q.y),k),
        .80+q.x*tilt+q.z*angle+(n1-.5)*.19+.25*age)
      const py=cy+scaleY*d*(clipped+q.x*tilt+angle*q.z)
      const px=x+u*ca-w*sa+q.y*size*angle*.47,pz=z+w*ca+u*sa
      v.push(px,py,pz); top=max(top,py)
      f.push(age,value,py-h+.04*(n2-.5),.47+.53*ramp(-.3,.53,q.y))
    }
    for(const n of s.idx)i.push(n+first)
    if(size>.19 && top>y+.17)ctx.colliders.push({x,z,r:(size+scaleZ)*.48,top})
    if(wet && size>.10 && top>h-.05)wake.push({x,z,r:(size+scaleZ)*.5})
  }
  // A few landmark outcrops, then drainage-local clusters and alluvial fans.
  for (const v of [[-.97,22.31,.53],[-1.74,22.04,.47],[3.88,19.54,.72],[3.54,20.11,.34],[5.99,17.1,1.15],[1.84,14.5,.43],[2.47,13.1,.29],[3.14,13.1,.51],[-1.39,8,.83],[3.46,7.6,1.25],[-5.8,5,1.03]])stone(...v)
  function safe(x,z,r){
    return abs(x-path(z))>width(z)*.65+r&&hypot(x,z-24)>r+1
  }
  for(let k=0;k<462;k++){
    const z=rand()*164-82,x=rand()*160-80
    if(noise(x*.13,z*.13)<.30)continue
    const r=.24+rand()**2*min(2.6,.84+abs(x)*.067)
    if(!safe(x,z,r))continue
    stone(x,z,r)
    for(let j=0;j<5;j++){
      const a=rand()*6.28,d=r*(.72+rand()*.96),b=r*(.071+rand()**2*.49)
      const xx=x+cos(a)*d,zz=z+sin(a)*d
      if(safe(xx,zz,b))stone(xx,zz,b)
    }
  }
  for(let k=0;k<1720;k++){
    const z=rand()*170-85, sd=rand()<.5?-1:1
    const x=river(z)+sd*bank(z)*(.28+rand()*1.20)
    const r=.035+rand()**4*(.23+abs(x-river(z))*.18)
    if(safe(x,z,r))stone(x,z,r)
  }
  for(let k=0;k<4400;k++){
    const z=rand()*158-79, x=path(z)+(rand()-.5)*width(z)*3.65
    const r=.009+rand()**3*(.023+.074*ramp(.32,1.23,abs(x-path(z))))
    if(noise(x*2.24,z*2.24)+rand()>.73)stone(x,z,r)
  }
  const material=surfaces(tex,true)
  for(const group of groups.values()){
    const g=new T.BufferGeometry()
    add(g,'position',group.v,3);add(g,'soilField',group.f,4)
    g.setIndex(group.i)
    g.computeVertexNormals(); g.computeBoundingSphere()
    const mesh=new T.Mesh(g,material)
    mesh.name='Lichen & shale';mesh.castShadow=mesh.receiveShadow=true
    register(mesh,62)
  }
  return wake
}

export async function terrain(ctx){
  const [tex,boulders]=await Promise.all([maps(ctx),readBoulders()])
  const tiles=[]
  function register(mesh,range,farIndex){
    const g=mesh.geometry
    if(!g.boundingBox)g.computeBoundingBox()
    mesh.updateMatrix()
    const box=g.boundingBox.clone().applyMatrix4(mesh.matrix)
    tiles.push({mesh,range,box,nearIndex:g.index,farIndex})
    ctx.scene.add(mesh)
  }
  const {bake:ao,sample}=floorMesh(ctx,tex,register)
  const wake=outcrops(ctx,tex,register,sample)
  function bake(){
    cliffs(ctx,boulders,tex,register,wake)
    stream(ctx,tex,wake)
    ao()
  }
  const distances=[.70,.85,1,1.15,1.32]
  function update(){
    const {x,z}=ctx.camera.position,q=distances[ctx.quality]
    for(const tile of tiles){
      const b=tile.box
      const dx=max(0,b.min.x-x,x-b.max.x), dz=max(0,b.min.z-z,z-b.max.z)
      const reach=tile.range*(tile.range>80?max(.86,q):q)
      const distanceSquared=dx*dx+dz*dz
      tile.mesh.visible=distanceSquared<reach*reach
      if(tile.farIndex){
        const g=tile.mesh.geometry
        const limit=(g.index===tile.nearIndex?32:28)*q
        g.index=distanceSquared>limit*limit?tile.farIndex:tile.nearIndex
      }
    }
  }
  return {bake,update}
}
