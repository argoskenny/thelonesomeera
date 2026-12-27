// Bind-space modelling in metres. Subdivide only the near LOD, once per
// source. Preserve UV splits and transfer up to four influences to each new
// vertex. Material details share the skinned draw and its motion vectors.
import { groom,sculpt } from './groom.js'
import { landmarks } from './portrait.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const vec = (...v)=>new T.Vector3(...v)
const {sin,cos,PI}=Math
const sides=[-1,1]

function refine(g,riding,compact) {
  const {position:p,normal:n,uv,skinIndex:joint,skinWeight:w}=g.attributes
  const count=p.count, indices=g.index.array
  const pos=Array.from(p.array), normals=Array.from(n.array), tex=Array.from(uv.array)
  const bones=Array.from(joint.array), weights=Array.from(w.array)
  if(compact) return {pos,normals,tex,bones,weights,faces:Array.from(indices)}
  const faces=[], edge=new Map()
  const a=vec(),b=vec(),na=vec(),nb=vec(),e=vec()
  // Midpoint of the cubic joining the two tangent planes. Clamp at hard
  // folds (collars, fingers, shoes) where a full smooth fit would overshoot.
  function split(i,j) {
    const key=i<j?i*count+j:j*count+i
    let idx=edge.get(key)
    if(idx!=null) return idx
    idx=pos.length/3
    edge.set(key,idx)
    a.fromBufferAttribute(p,i); b.fromBufferAttribute(p,j)
    na.fromBufferAttribute(n,i); nb.fromBufferAttribute(n,j)
    e.subVectors(b,a)
    const c=.119*T.MathUtils.smoothstep(na.dot(nb),-.45,.41)
    a.lerp(b,.5).addScaledVector(na,-c*e.dot(na)).addScaledVector(nb,c*e.dot(nb))
    pos.push(a.x,a.y,a.z)
    na.add(nb).normalize()
    normals.push(na.x,na.y,na.z)
    tex.push((uv.getX(i)+uv.getX(j))*.5,(uv.getY(i)+uv.getY(j))*.5)
    const start=bones.length
    for(let k=0;k<4;k++) {
      bones.push(joint.getComponent(i,k))
      weights.push(w.getComponent(i,k))
    }
    for(let k=0;k<4;k++) {
      const inc=w.getComponent(j,k)
      if(!inc) continue
      const id=joint.getComponent(j,k)
      let least=start,found=false
      for(let l=start;l<start+4;l++) {
        if(bones[l]===id) {weights[l]+=inc;found=true;break}
        if(weights[l]<weights[least]) least=l
      }
      if(!found && weights[least]<inc) {bones[least]=id;weights[least]=inc}
    }
    const sum=weights[start]+weights[start+1]+weights[start+2]+weights[start+3]
    for(let k=start;k<start+4;k++) weights[k]/=sum||1
    return idx
  }
  for(let k=0;k<indices.length;k+=3) {
    const i=indices[k],j=indices[k+1],l=indices[k+2]
    // Remove the scan's extended fingers inside the gloves.
    if(riding && [i,j,l].every(v=>Math.abs(p.getX(v))>.27 && p.getY(v)<.878)) continue
    const ij=split(i,j),jl=split(j,l),li=split(l,i)
    faces.push(i,ij,li, ij,j,jl, li,jl,l, li,ij,jl)
  }
  // Small radial gathers at the elbows and knees. Motion is carried by the
  // same blend of joints as the underlying scan, including the inside bend.
  for(let i=0;i<pos.length;i+=3) {
    const x=Math.abs(pos[i]),y=pos[i+1],z=pos[i+2]
    const crease = Math.exp(-(((y-(x>.185?1.105:.465))/.104)**2))
    if(crease<.01 || (x<.18 && y>.8)) continue
    const depth=crease*(.0038*sin(109*y+28*x+19*z)+.0015*sin(194*y-18*z))
    for(let j=0;j<3;j++) pos[i+j]+=normals[i+j]*depth
  }
  return {pos,normals,tex,bones,weights,faces}
}

function atelier(mesh,riding,id,compact=false) {
  const data=id==null?{pos:[],normals:[],tex:[],bones:[],weights:[],faces:[]}:refine(mesh.geometry,riding,compact)
  if(id!=null)sculpt(data,id)
  const {pos,normals,tex,bones,weights,faces}=data
  const accent=new Array(pos.length/3*4).fill(0)
  const color=new T.Color()
  let bone=0
  const bind=name=>{
    bone=mesh.skeleton.bones.findIndex(b=>b.name===name)
    if(bone<0) throw Error('Missing attachment joint '+name)
  }
  function add(g,ink,rough=.55) {
    const start=pos.length/3
    color.setHex(ink)
    const {position:p,normal:n}=g.attributes
    for(let i=0;i<p.count;i++) {
      pos.push(p.getX(i),p.getY(i),p.getZ(i))
      normals.push(n.getX(i),n.getY(i),n.getZ(i))
      tex.push(p.getX(i),p.getY(i))
      accent.push(color.r,color.g,color.b,rough)
      bones.push(bone,0,0,0)
      weights.push(1,0,0,0)
    }
    if(g.index) for(const i of g.index.array) faces.push(start+i)
    else for(let i=0;i<p.count;i++) faces.push(start+i)
  }
  function pipe(points,r,ink,rough,n=5,steps=points.length*2) {
    const path=new T.CatmullRomCurve3(points.map(p=>vec(...p)))
    add(new T.TubeGeometry(path,steps,r,n),ink,rough)
  }
  function box(x,y,z,w,h,d,ink,rough=.54,angle=0,tilt=0) {
    const r=Math.min(w,h,d)*.17
    add(new RoundedBoxGeometry(w,h,d,1,r).rotateX(tilt).rotateZ(angle).translate(x,y,z),ink,rough)
  }
  function stud(x,y,z,r,d,ink,rough=.25) {
    add(new T.CylinderGeometry(r,r,d,14).rotateX(PI/2).translate(x,y,z),ink,rough)
  }
  // Double-sided curved strip. Used for turned lapels, leather straps, and
  // tapered locks. Each row describes centre and a half-width vector.
  function sheet(rows,ink,rough=.64) {
    const points=[],tri=[]
    for(const [x,y,z,w,h=0,d=0] of rows) {
      const a=points.length/3
      points.push(x-w,y-h,z-d,x+w,y+h,z+d)
      if(a) tri.push(a-2,a,a+1,a-2,a+1,a-1)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setIndex(tri)
    g.computeVertexNormals()
    add(g,ink,rough)
    tri.reverse()
    g.setIndex(tri)
    g.computeVertexNormals()
    add(g,ink,rough)
  }
  function finish() {
    const g=new T.BufferGeometry()
    const attr=(name,values,size)=>g.setAttribute(name,new T.Float32BufferAttribute(values,size))
    attr('position',pos,3);attr('normal',normals,3);attr('uv',tex,2)
    attr('skinWeight',weights,4);attr('tailoring',accent,4)
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4))
    g.setIndex(faces)
    g.computeBoundingBox()
    return g
  }
  return {bind,add,sheet,pipe,box,stud,finish}
}

function spectacles(t,x,y,z,ink) {
  t.bind('Head')
  for(const side of sides) {
    const frame=[]
    for(let i=0;i<=32;i++) {
      const a=i*PI/16
      frame.push([x+side*(.035+.026*cos(a)),y+.019*sin(a)+.0023*cos(a),z-.009*cos(a)])
    }
    t.pipe(frame,.00122,ink,.24,7,36)
    t.pipe(frame.slice(1,15),.00156,0x382720,.38,6,19)
    t.pipe([[x+side*.062,y+.006,z-.008],[x+side*.071,y+.006,z-.016],
      [x+side*.079,y+.004,z-.06],[x+side*.08,y-.012,z-.11]],.0022,ink,.25)
    t.stud(x+side*.063,y+.006,z-.006,.0019,.002,0xd9bc87)
  }
  t.pipe([[x-.009,y+.005,z+.008],[x,y+.008,z+.012],[x+.009,y+.005,z+.008]],.0015,0xb49569,.21)
}

function bob(t) {
  t.bind('Head')
  // Staggered roots, tapered ends and a few loose strands off the silhouette.
  let state=77
  const noise=()=>((state=state*16807%2147483647)/2147483647)
  for(const s of sides) {
    for(let i=0;i<70;i++) {
      const a=.57+i*.029+noise()*.022
      const h=noise()*.024
      const w=.00026+noise()**3*.0025
      const rows=[]
      for(let k=0;k<=10;k++) {
        const u=k/10
        const q=a+.044*sin(u*4+i)+.062*u
        const rx=.039+.079*Math.sin(u*1.50+.16)
        const rz=.073+.04*Math.sin(u*2+.29)
        const x=.006+s*(rx*sin(q)+.003*sin(5*u+i)+.003*sin(3*u))
        const z=.022+rz*cos(q)-.021*u*u+.004*sin(i+7*u)
        const y=1.653-(.198+h)*u**1.58
        const r=w*Math.pow(1-u,.51)
        rows.push([x,y,z,s*r*cos(q),0,-r*sin(q)])
      }
      t.sheet(rows,[0x201817,0x362828,0x48312a,0x261c1b,0x281e1d][i%5],.43)
    }
    // Sweep the part towards the temples. Use tapered locks rather
    // than subpixel cylinders projecting down across the eyes.
    for(let i=0;i<8;i++) {
      const rows=[],phase=noise(),width=.0012+noise()*.0019
      for(let j=0;j<=12;j++) {
        const u=j/12
        const x=.007+s*(.003+.0022*i+.046*u+.005*phase*sin(PI*u))
        const y=1.648-.062*u**1.38-.006*phase
        const z=.075+.046*sin(u*1.81)-i*.0018-.017*u**5
        const r=width*Math.pow(1-u,.56)
        rows.push([x,y,z,s*r,.55*r,-r*.41])
      }
      t.sheet(rows,i%4?0x251d1b:0x473029,.43)
    }
    t.pipe([[.006+s*.081,1.49,.063],[.006+s*.081,1.47,.081],[.006+s*.078,1.462,.083]],.0011,0xb49a66,.21)
    t.add(new T.TorusGeometry(.0075,.0013,6,18).rotateY(.54*s)
      .translate(.006+s*.078,1.456,.083),0xe4b570,.23)
  }
}

function office(t) {
  t.bind('Spine2')
  for(const s of sides) {
    const x=.007
    const edge=[[x+s*.068,1.344,.047],[x+s*.083,1.317,.072],
      [x+s*.104,1.296,.08],[x+s*.086,1.291,.09],[x+s*.105,1.284,.083],
      [x+s*.093,1.261,.104],[x+s*.073,1.221,.12],[x+s*.059,1.185,.118]]
    t.pipe(edge,.0015,0x59484b,.74)
    t.pipe(edge.map(([a,b,c])=>[a-.002*s,b,c+.0005]),.00075,0x967d79,.75)
    const ribbon=[[x+s*.053,1.374,.021,.006],[x+s*.057,1.337,.056,.006],
      [x+s*.045,1.29,.088,.006],[x+s*.034,1.244,.116,.006],
      [x+s*.025,1.209,.126,.006],[x+s*.004,1.123,.127,.005]]
    t.sheet(ribbon,0x153334)
    t.pipe(ribbon.map(([a,b,c])=>[a+s*.004,b,c+.0005]),.00075,0x5c9192)
    for(let i=0;i<5;i++) t.box(x+s*(.042-.0044*i),1.278-i*.019,.101+i*.008,.005,.001,.001,0xc1bd98)
  }
  for(let j=0;j<3;j++) t.stud(.009,1.27-.056*j,j?.12:.096,.004,.003,0xc8b7a6)
  t.stud(.01,1.12,.129,.008,.006,0xa78e64)
  t.box(.01,1.098,.132,.013,.033,.007,0x242328)
  t.box(.01,1.043,.13,.063,.095,.005,0x244845)
  t.box(.01,1.042,.133,.057,.085,.002,0xeee7d9)
  t.box(.01,1.072,.135,.057,.013,.001,0x177269)
  t.box(-.001,1.048,.135,.022,.028,.001,0x76818b)
  t.stud(-.001,1.05,.136,.006,.002,0xf1cb9e)
  for(let j=0;j<3;j++) t.box(.01,1.023-j*.006,.135,.036-j*.003,.002,.002,0x353739)
  // Shoulder strap with a doubled leather edge and brass adjuster.
  const strap=[[.134,1.284,-.118],[.127,1.377,-.083],[.13,1.389,-.026],
    [.138,1.353,.047],[.142,1.301,.062],[.148,1.23,.087],[.152,1.14,.097],[.171,1.01,.122],[.19,.923,.096]]
  t.sheet(strap.map(p=>[...p,.013,0,-.004]),0x382720,.49)
  for(const side of sides) t.pipe(strap.map(([x,y,z])=>[x+.011*side,y,z-.004*side]),.0014,0x855a3b)
  t.box(.15,1.19,.091,.031,.024,.008,0xc5a674,.25,-.055)
  t.box(.15,1.19,.096,.022,.017,.002,0x402c25)
  t.bind('Hips')
  t.box(.2,.87,.045,.083,.19,.201,0x3c2720)
  t.box(.2,.893,.139,.084,.108,.025,0x5b3a2a)
  t.stud(.2,.875,.154,.009,.005,0xc49f62)
}

// Open face helmet: rolled lip follows the cheeks. The jaw remains open
// between the two ear pads. The clear shield uses a separate transparent pass.
const fit={
  1:[-.004,1.635,.011,0x353d43],
  3:[.007,1.637,.014,0xad2526],
  6:[.001,1.616,.055,0xe38b18]
}
function helmet(t,id,compact=false) {
  t.bind('Head')
  const [x,y,z,col]=fit[id]
  function shell(u,v,r=0) {
    const a=u*2*PI
    const front=T.MathUtils.smoothstep(cos(a),.32,.79)
    const phi=(2.39-front*1.073)*v
    return [x+(.128+r)*sin(phi)*sin(a),y+(.162+r)*cos(phi),
      z+(.154+r)*sin(phi)*cos(a)+.026*front*v]
  }
  const rim=[]
  const slices=compact?20:56, rings=compact?6:12
  for(let j=0;j<slices;j++){
    const rows=[]
    for(let k=0;k<=rings;k++) {
      const p=shell(j/slices,k/rings),q=shell((j+1)/slices,k/rings)
      rows.push([...p.map((v,i)=>(v+q[i])/2),...p.map((v,i)=>(q[i]-v)/2)])
    }
    t.sheet(rows,col,.24)
    rim.push(shell(j/slices,1))
  }
  if(compact)return
  rim.push(rim[0])
  t.pipe(rim,.006,0x161a1c,.45,7,96)
  t.pipe(rim.map(([a,b,c])=>[a,b+.005,c]),.0021,0xadb1aa,.23,5,96)
  for(const s of sides) {
    for(const [r,offset,ink] of [[.034,.113,0x181c20],[.024,.121,0x42494f],[.014,.125,0x121820],[.007,.13,0xaaa598]])
      t.add(new T.CylinderGeometry(r,r,.009,24).rotateZ(PI/2).translate(x+s*offset,y+.011,z+.048),ink,.27)
    t.pipe([[x+s*.119,y+.012,z+.046],[x+s*.103,y-.074,z+.035],
      [x+s*.067,y-.133,z+.066],[x,y-.157,z+.086]],.008,0x191919)
    t.pipe([[x+s*.11,y-.066,z+.025],[x+s*.089,y-.084,z-.058],[x+s*.049,y-.083,z-.091],
      [x,y-.079,z-.097]],.007,0x12141a)
    t.pipe([[x+s*.041,y+.108,z+.112],[x+s*.05,y+.135,z+.056],[x+s*.048,y+.149,z+.011]],.009,0x242529,.35)
    t.pipe([[x+s*.018,y+.088,z+.142],[x+s*.033,y+.084,z+.136],[x+s*.045,y+.085,z+.13]],.0037,0x27282b)
    t.pipe([[x+s*.097,y+.078,z-.068],[x+s*.075,y+.076,z-.111],[x,y+.075,z-.14]],.004,0xc3c4bc,.31)
  }
  const lip=[]
  for(let j=0;j<25;j++) {
    const a=(j/12-1)*1.29
    lip.push([x+.134*sin(a),y+.018-.107*cos(a),z+.19*cos(a)])
  }
  t.pipe(lip,.00145,0x899495,.19,5,34)
  t.box(x+.036,y-.15,z+.084,.025,.019,.013,0x9b2720)
  t.stud(x,y+.069,z+.152,.013,.005,0x29292b)
  t.stud(x,y+.07,z+.156,.007,.002,0xcecdc7)
  t.bind('Spine2')
  const a=id===6?.045:.004
  const h=id===6?1.468:1.484
  // Reinforced seams and reflective piping on shoulder harness.
  for(const s of sides) {
    const line=[[x+s*.115,h-.035,a-.105],[x+s*.131,h-.004,a-.043],
      [x+s*.143,h-.032,a+.049],[x+s*.145,h-.101,a+.093],
      [x+s*.131,h-.175,a+.114],[x+s*.133,h-.252,a+.106],[x+s*.195,h-.39,a+.008]]
    t.sheet(line.map(p=>[...p,.021,0,-s*.01]),0x242728,.66)
    t.pipe(line.map(([a,b,c])=>[a+s*.016,b,c-.006]),.002,0x464747)
    t.box(x+s*.135,h-.189,a+.117,.047,.036,.009,0x25272a,.42)
    t.box(x+s*.135,h-.189,a+.124,.032,.019,.005,0x80847e,.32)
    t.box(x+s*.138,h-.143,a+.112,.033,.012,.008,0xc6c8ac,.33,0,-.65)
  }
}

const visors=new Map()
export function faceShield(id) {
  if(!visors.has(id)) {
    const [x,y,z]=fit[id]
    const pos=[],ix=[]
    for(let j=0;j<=9;j++) for(let i=0;i<=32;i++) {
      const angle=(i/16-1)*1.29,t=j/9,f=cos(angle)
      const k=pos.length/3
      pos.push(x+(.134+.003*sin(t*PI))*sin(angle),y+.054-t*(.036+.107*f),z+(.19+.009*sin(PI*t))*f)
      if(i&&j) ix.push(k-34,k-33,k,k-34,k,k-1)
    }
    const shape=new T.BufferGeometry()
    shape.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    shape.setIndex(ix)
    shape.computeVertexNormals()
    const mat=new T.MeshStandardMaterial({color:0x536972,roughness:.087,metalness:.65,
      transparent:true,opacity:.165,side:T.DoubleSide,depthWrite:false})
    mat.forceSinglePass=true
    visors.set(id,new T.Mesh(shape,mat))
  }
  return visors.get(id).clone()
}

function tailoring(t,id,riding) {
  t.bind('Spine2')
  const z=id===6?.038:0
  const h=id===6?-.012:0
  for(const s of sides) {
    const fold=[[s*.061,1.465+h,z+.021],[s*.08,1.419+h,z+.066],
      [s*.091,1.392+h,z+.082],[s*.065,1.374+h,z+.097],[s*.089,1.364+h,z+.096],
      [s*.072,1.31+h,z+.123],[s*.027,1.206+h,z+.138]]
    if(!riding) t.pipe(fold,.0011,0x423d39,.74)
    if(!riding) t.pipe(fold.map(([x,y,z])=>[x+s*.0025,y,z+.001]),.0009,0x827569,.72)
    const neck=[[s*.051,1.471+h,z+.035],[s*.054,1.419+h,z+.06],
      [s*.037,1.377+h,z+.081],[s*.006,1.404+h,z+.064]]
    t.pipe(neck,.0016,0xb5b2a6,.8)
    if(!riding) {
      t.pipe([[s*.122,1.443,-.116],[s*.136,1.493,-.042],
        [s*.139,1.451,.052],[s*.14,1.378,z+.106],[s*.144,1.266,z+.121]],.0028,0x3b3330)
      t.box(s*.13,1.302,z+.125,.031,.011,.008,0x171a1c,.58)
    }
  }
  if(riding) {
    // Reflective chest bands sewn to the jacket and a covered zipper.
    const placket=[[.001,1.414,.075],[0,1.371,.091],[0,1.333,.107],
      [-.006,1.29,.119],[0,1.227,.139],[.005,1.12,.151]].map(([x,y,d])=>[x,y+h,d+z])
    t.pipe(placket,.0043,0x1f2227,.62)
    t.pipe(placket.map(([x,y,d])=>[x+.003,y,d+.002]),.0017,0xa69b89,.3)
    t.box(.001,1.349+h,z+.112,.009,.031,.006,0x696b6a,.23,-.18,-.38)
    t.stud(0,1.34+h,z+.116,.0027,.002,0x151922)
    for(const s of sides) {
      const band=[[.012,1.304,.114],[.054,1.31,.126],[.095,1.316,.114],[.117,1.318,.104]]
      t.sheet(band.map(([x,y,d])=>[x*s,y+h,z+d,0,.006,-.001]),0xbabdb2,.42)
      t.sheet(band.map(([x,y,d])=>[x*s,y+h-.011,z+d+.003,0,.002,-.001]),0x8f9c9c,.38)
    }
  } else {
    for(let j=0;j<3;j++) t.stud(.002,1.353+h-.057*j,z+[.093,.108,.135][j],.005,.004,0xc9b9a4)
    t.box(.074,1.262+h,z+.129,.071,.009,.006,0x373636,.68,-.069)
    t.box(.074,1.275+h,z+.127,.058,.022,.004,0xc4b8a8,.71,-.069)
    t.box(.095,1.287+h,z+.13,.006,.035,.005,0x302c2b,.23,-.13)
  }
}

// Mobile traffic uses the original scan without subdivision and a fitted
// shell. Keep the original skeleton, skin weights and separate shield.
export function compactRider(mesh,id) {
  const t=atelier(mesh,true,id,true)
  helmet(t,id,true)
  return t.finish()
}

export function tailoredMesh(mesh,id,riding=false) {
  const t=atelier(mesh,riding,id)
  if(!riding) groom(t,mesh,id)
  if(id===1 || id===6 || riding) tailoring(t,id,riding)
  if(riding) {
    helmet(t,id)
    mesh.updateWorldMatrix(true,false)
    for(const side of ['Left','Right']) {
      const name=side+'Hand'
      const p=mesh.skeleton.getBoneByName(name).getWorldPosition(vec())
      t.bind(name)
      t.add(new T.SphereGeometry(1,12,9).scale(.041,.062,.043).translate(p.x,p.y-.018,p.z),0x232529,.69)
    }
  }
  else if(id===0) {
    bob(t)
    spectacles(t,.008,1.548,.127,0x684330)
    office(t)
  } else if(id===1 || id===6) {
    if(id===1) spectacles(t,-.002,1.638,.138,0x262429)
    t.bind('Spine2')
    for(const s of sides) {
      const x=s*.13,z=id===6?.157:.115
      const h=id===6?1.477:1.491
      const line=[[x,h-.068,z-.241],[x,h-.008,z-.168],[x,h-.026,z-.072],
        [x,h-.086,z-.019],[x,h-.19,z],[x*1.18,h-.32,z-.018],[x*1.47,h-.388,z-.081]]
      t.sheet(line.map(p=>[...p,.018,0,-s*.006]),0x242525)
      t.pipe(line.map(([a,b,c])=>[a+s*.015,b,c-.004]),.0013,0x786454)
      t.box(x,h-.19,z+.004,.042,.02,.008,0x474546,.38)
    }
    // Soft, tapered canvas pack with piped edges, zip track, rubber bottom
    // and webbing. These pieces share the chest bone during a fall.
    const z=id===6?-.136:-.21
    const canvas=id===6?0x39454b:0x393635
    const shell=new RoundedBoxGeometry(.304,.384,.139,3,.067)
    const p=shell.attributes.position
    for(let j=0;j<p.count;j++) {
      const x=p.getX(j),y=p.getY(j),a=p.getZ(j)
      const taper=1-.094*Math.sin(y*7.7)
      p.setXYZ(j,x*taper,y,z+a*taper+.003*Math.sin(51*y+33*x)-.014*Math.cos(x*16)*Math.cos(y*5))
    }
    shell.computeVertexNormals()
    t.add(shell.translate(0,1.207,0),canvas,.77)
    t.pipe([[-.053,1.395,z],[-.039,1.431,z-.004],[.036,1.431,z-.004],[.054,1.39,z]],.008,0x191b1c)
    for(const s of sides) {
      t.pipe([[s*.127,1.06,z-.054],[s*.148,1.16,z-.046],[s*.122,1.335,z-.047],
        [s*.093,1.382,z-.035],[0,1.395,z-.036]],.0047,0x1b2023,.55)
      t.pipe([[s*.154,1.132,z],[s*.137,1.307,z],[s*.108,1.383,z],[0,1.404,z]],.0036,0x8d8780,.36)
      t.box(s*.081,1.281,z-.073,.012,.032,.006,0x807974,.25,s*.097)
      t.box(s*.126,1.127,z-.053,.026,.038,.016,0x292725,.4)
    }
    t.box(0,1.112,z-.081,.247,.142,.048,0x242b30,.73)
    t.box(0,1.163,z-.106,.219,.006,.004,0x0f1415)
    t.box(.075,1.145,z-.112,.009,.032,.004,0xa89a84,.28,.13)
    t.box(0,1.249,z-.086,.057,.018,.007,0x97704a)
    t.box(0,1.249,z-.09,.034,.004,.002,0xdbcda3)
  }
  return t.finish()
}

// Fit each piece to the scan's bind pose and skin it to the same bones
// as the clothes. This keeps a single draw and a single motion history.
export function dressPassenger(mesh,body,profile) {
  if(!profile?.item)return body
  const {model:id,item,accent:ink}=profile
  const [x,y,,,,z]=landmarks[id].map(a=>a*.001)
  const t=atelier(mesh)
  t.bind('Head')
  if(item==='glasses') {
    spectacles(t,x,y+.002,z+.019,ink)
  } else if(item==='headphones') {
    const h=y+(id===1?.151:.14),a=z-.099
    const band=[]
    for(let j=0;j<=32;j++) {
      const arc=PI*j/32
      band.push([x+.112*cos(arc),y+.017+(h-y-.017)*sin(arc),a-.009*sin(arc)])
    }
    t.pipe(band,.009,0x241f20,.68,8,48)
    t.sheet(band.map(([u,v,w])=>[u,v+.008,w,0,0,.009]),ink,.48)
    for(const s of sides) {
      const u=x+s*.118,v=y-.02
      const disc=(width,height,depth,d,color,rough)=>{
        t.add(new T.SphereGeometry(1,26,16).scale(width,height,depth)
          .translate(u+s*d,v,a),color,rough)
      }
      disc(.021,.058,.044,-.019,0x18191c,.69)
      disc(.016,.055,.042,-.001,ink,.4)
      disc(.009,.047,.034,.009,0x776f63,.22)
      disc(.007,.045,.032,.012,ink,.49)
      t.box(u,v+.051,a,.011,.04,.019,ink,.27,.05*s)
      t.stud(u,v+.042,a+.012,.003,.001,0x4c4b48,.24)
    }
  } else if(item==='cap'||item==='beret') {
    const soft=item==='beret'
    const h=y+(soft?.055:.052),a=z-(id===5?.055:.101)
    const w=soft?.128:.112,d=soft?.139:.128
    const dome=new T.SphereGeometry(1,48,20,0,2*PI,0,PI*.54)
    const pos=dome.attributes.position
    for(let j=0;j<pos.count;j++) {
      const u=pos.getX(j),v=pos.getY(j),k=pos.getZ(j)
      const fold=.004*sin(8*Math.atan2(k,u)+v*2.4)*Math.max(0,v*(1-v))*4
      const taper=soft?1+.067*sin(v*5)+fold*4:1
      pos.setXYZ(j,x+u*w*taper-(soft?.029*v:0),
        h+v*(soft?.103:.117)+(soft?u*.019+fold:.003*cos(6*u)),a+k*d*taper)
    }
    dome.computeVertexNormals()
    t.add(dome,ink,.84)
    const hem=[]
    for(let i=0;i<=54;i++) {
      const r=i*PI/27
      hem.push([x+w*cos(r),h-.009+(soft?.02*cos(r):0),a+sin(r)*d])
    }
    t.pipe(hem,soft?.009:.005,ink,.76,8,64)
    t.pipe(hem.map(([u,v,k])=>[u,v-.004,k]),.0014,0x302827,.69,6,64)
    if(!soft) {
      const brim=[],piping=[]
      for(let j=-15;j<=15;j++) {
        const u=j/15,v=h-.009-.026*u*u,k=a+.123-.029*u*u
        const reach=.037*Math.sqrt(1.003-u*u)
        brim.push([x+.098*u,v,k,0,-.005,reach+.025])
        piping.push([x+.098*u,v-.005,k+reach+.025])
      }
      t.sheet(brim,ink,.75)
      t.pipe(piping,.0027,ink,.65)
      for(let r=0;r<6;r++){
        const seam=[],angle=r*PI/3
        for(let j=0;j<=14;j++) {
          const phi=j*PI/28
          seam.push([x+(w+.001)*cos(angle)*cos(phi),h+.119*sin(phi),a+(d+.001)*sin(angle)*cos(phi)])
        }
        t.pipe(seam,.0013,0x888175,.8)
      }
      t.add(new T.SphereGeometry(.009,16,10).translate(x,h+.117,a),ink)
      t.box(x,h+.035,a+d-.001,.034,.015,.003,0xac7844,.63,0,-.25)
      t.box(x,h+.035,a+d+.001,.021,.003,.002,0x392c23)
    } else {
      t.add(new T.CylinderGeometry(.004,.006,.019,12).translate(x-.029,h+.108,a),ink)
    }
  } else if(item==='scarf') {
    t.bind('Spine2')
    // Let the folds dip over the chest but rise over both shoulders.
    const f=id===5?.043:id===4?-.008:0
    const length=id===4||id===2?.166:.158
    for(let layer=0;layer<3;layer++) {
      const cloth=new T.TorusGeometry(1,.196,16,68),p=cloth.attributes.position
      for(let i=0;i<p.count;i++) {
        const u=p.getX(i),v=p.getY(i),angle=Math.atan2(v,u)
        p.setXYZ(i,u*(.118-.011*layer),y-.154+layer*.022-p.getZ(i)*.137
          -.078*Math.max(0,v)+.008*u+.003*sin(angle*8+layer),f+(.12-layer*.014)*v)
      }
      cloth.computeVertexNormals()
      t.add(cloth,ink,.86)
    }
    const edge=(v,u)=>[.061-.024*v+.04*u+.005*sin(5*v),
      y-.207-.22*v+.003*u+.002*cos(6*u),f+length-.049*(1-v)**3-.012*u+.006*sin(5*u+v*2)]
    const hem=new T.PlaneGeometry(1,1,16,20),p=hem.attributes.position
    for(let i=0;i<p.count;i++)p.setXYZ(i,...edge(.5-p.getY(i),p.getX(i)*2))
    hem.computeVertexNormals()
    t.add(hem,ink,.89)
    for(const side of sides)t.pipe(Array.from({length:13},(_,i)=>edge(i/12,side*.91)),.0012,0xb59672,.8)
    for(let j=0;j<3;j++)
      t.pipe(Array.from({length:17},(_,i)=>edge(.93+j*.024,i/8-1)),.0016,0xc0a075,.85)
  } else if(item==='pendant') {
    t.bind('Spine2')
    for(const s of sides)t.pipe([[s*.057,y-.142,-.032],[s*.064,y-.18,.017],
      [s*.045,y-.233,.076],[s*.023,y-.278,.108],[0,y-.309,.125]],.0017,0xdab377,.19)
    t.add(new T.TorusGeometry(.015,.0023,7,26).translate(0,y-.321,.129),0xcc9854,.21)
    t.add(new T.SphereGeometry(1,24,16).scale(.014,.014,.005).translate(0,y-.321,.129),ink,.3)
  }
  const dressed=mergeGeometries([body,t.finish()])
  // Flatten strands beneath the crown. The hair below the hem stays loose.
  if(item==='cap'||item==='beret') {
    const pos=dressed.getAttribute('position'),depth=z-(id===5?.055:.101)
    for(let i=0;i<body.getAttribute('position').count;i++) {
      const h=pos.getY(i)-y
      if(h<=.022)continue
      const k=T.MathUtils.smoothstep(h,.022,.11)
      pos.setXYZ(i,x+(pos.getX(i)-x)*(1-.36*k),pos.getY(i)-.024*k,depth+(pos.getZ(i)-depth)*(1-.37*k))
    }
  }
  return dressed
}
