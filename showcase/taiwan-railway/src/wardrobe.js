// Adapted from the local Taipei Bus bind-space tailoring tools.
// Bind-space modelling in metres. Subdivide only the near LOD, once per
// source. Preserve UV splits and transfer up to four influences to each new
// vertex. Material details share the skinned draw and its motion vectors.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const vec = (...v)=>new T.Vector3(...v)
const {sin,cos,PI}=Math
const sides=[-1,1]

function refine(g) {
  const {position:p,normal:n,uv,skinIndex:joint,skinWeight:w}=g.attributes
  const count=p.count, indices=g.index.array
  const pos=Array.from(p.array), normals=Array.from(n.array), tex=Array.from(uv.array)
  const bones=Array.from(joint.array), weights=Array.from(w.array)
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

function atelier(mesh) {
  const data=refine(mesh.geometry)
  const {pos,normals,tex,bones,weights,faces}=data
  const accent=new Array(pos.length/3*4).fill(0)
  const color=new T.Color()
  let bone=0
  const bind=name=>{bone=mesh.skeleton.bones.findIndex(b=>b.name===name)}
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
    for(let i=0;i<16;i++) {
      const x=.008+s*(.003+i*.002+noise()*.002)
      t.pipe([[x,1.644,.078],[x+s*.007,1.603,.128-i*.0009],
        [x+s*.009,1.579,.131-i*.00056],[x+s*(.009+noise()*.015),1.552+.022*noise(),.126-i*.0004]],
        .00015+noise()*.00031,i%4?0x251d1b:0x473029,.49,3,9)
    }
    t.add(new T.TorusGeometry(.009,.0015,6,18).rotateY(.54*s)
      .translate(.006+s*.078,1.457,.083),0xe4b570,.23)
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

// Elliptical panelled crown, bill, piping and covered top button.
function cap(t,x,y,z,ink) {
  t.bind('Head')
  const ring=(a,u)=>[x+.104*cos(a)*cos(u),y+.108*sin(u),z+.122*sin(a)*cos(u)]
  for(let j=0;j<32;j++) {
    const a=j*PI/16
    const rows=[]
    for(let k=0;k<=8;k++) {
      const u=k*PI/16
      const p=ring(a,u), q=ring(a+PI/16,u)
      rows.push([...p.map((n,i)=>(n+q[i])/2),...p.map((n,i)=>(n-q[i])/2)])
    }
    t.sheet(rows,ink)
    if(j%8===0)t.pipe(rows.map(row=>row.slice(0,3)),.001,0x52483c)
  }
  const bill=[]
  for(let j=-12;j<=12;j++) {
    const u=j/12
    bill.push([x+u*.095,y-.005-.017*u*u,z+.129-.054*u*u,0,.006,-.066+.047*u*u])
  }
  t.sheet(bill,ink)
  t.pipe(bill.map(([x,y,z,,,d])=>[x,y-.006,z-d]),.002,0x927961)
  t.add(new T.SphereGeometry(.007,10,6).translate(x,y+.11,z),ink)
}

function backpack(t,id) {
  t.bind('Spine2')
  const z=id===6?.157:.115
  const h=id===6?1.477:1.491
  for (const s of sides) {
    const x=s*.13
    const line=[[x,h-.068,z-.241],[x,h-.008,z-.168],[x,h-.026,z-.072],
      [x,h-.086,z-.019],[x,h-.19,z],[x*1.18,h-.32,z-.018],[x*1.47,h-.388,z-.081]]
    t.sheet(line.map(p=>[...p,.018,0,-s*.006]),0x242525)
    t.pipe(line.map(([a,b,c])=>[a+s*.015,b,c-.004]),.0013,0x786454)
    t.box(x,h-.19,z+.004,.042,.02,.008,0x474546,.38)
  }
  const base=id===6?-.132:-.205
  const fabric=id===6?0x685642:0x28353a
  t.box(0,1.195,base,.304,.394,.15,fabric)
  t.box(0,1.132,base-.081,.261,.196,.065,fabric)
  t.box(0,1.193,base-.115,.258,.009,.006,0x17191a)
  t.box(.071,1.174,base-.122,.009,.039,.008,0x9a8970,.22,-.16)
  t.box(-.062,1.136,base-.117,.071,.033,.006,0xaf8551)
  t.pipe([[-.045,1.36,base],[0,1.415,base],[.045,1.36,base]],.008,0x232629)
}

export function tailoredMesh(mesh,id,casual=false) {
  const t=atelier(mesh)
  if(casual){
    if(id===0) {
      bob(t)
    } else if(id===1){
      cap(t,-.005,1.685,.023,0x744234)
    } else if(id===6){
      backpack(t,id)
    } else if(id===5) {
      spectacles(t,.002,1.62,.174,0x33312c)
    } else {
      // Bind the scarf to the chest so the head can turn independently.
      t.bind('Spine2')
      const level=[0,0,1.289,1.414,1.215][id]
      const accent=id===3?0x3a5059:id===2?0x8d5651:0x648281
      for(let i=0;i<3;i++){
        t.add(new T.TorusGeometry(.107+.009*i,.022-i*.003,7,31)
          .rotateX(Math.PI*.5-.24).translate(.004,level-.012*i,.018),accent,.86)
      }
      t.sheet([[.073,level,.101,.034],[.079,level-.108,.132,.051],
        [.108,level-.179,.121,.044],[.101,level-.255,.128,.037]],accent,.76)
    }
  } else if(id===0) {
    bob(t)
    spectacles(t,.008,1.548,.127,0x684330)
    office(t)
  } else if(id===1 || id===6) {
    if(id===1) spectacles(t,-.002,1.633,.139,0x262429)
    if(id===6) cap(t,.002,1.662,.046,0x263e54)
    backpack(t,id)
  } else if(id===4) {
    t.bind('Head')
    for(const s of sides) {
      t.add(new T.SphereGeometry(.009,12,8).translate(.004+s*.078,1.348,.012),0xefdfc8,.28)
    }
    t.bind('Spine2')
    const strap=[[-.148,1.08,-.143],[-.147,1.212,-.09],[-.143,1.235,-.032],
      [-.124,1.22,.027],[-.066,1.125,.116],[.018,1.021,.113],[.141,.85,.101],[.171,.784,.087]]
    t.sheet(strap.map(pt=>[...pt,.014,.003,0]),0x805b3d)
    t.bind('Hips')
    t.box(.176,.755,.093,.104,.17,.187,0x805b3d)
    t.box(.179,.776,.177,.096,.092,.032,0xa27c52)
    t.stud(.18,.75,.195,.009,.006,0xdaba76)
  } else if(id===5){
    spectacles(t,.002,1.62,.174,0x4d443c)
    cap(t,0,1.666,.049,0x78614a)
  } else if(id===2) {
    t.bind('Spine2')
    for(let i=0;i<26;i++){
      const a=i*PI/25
      t.add(new T.SphereGeometry(.0052,8,6).translate(.076*cos(a),1.316-.116*sin(a),.033+.079*sin(a)),0xe2c693,.3)
    }
  } else {
    t.bind('Spine2')
    t.box(.007,1.273,.089,.05,.007,.006,0xc9bf95,.22)
    t.sheet([[.066,1.32,.073,.035],[.073,1.343,.077,.026],[.085,1.352,.073,.002]],0xd5e0e0)
  }
  return t.finish()
}

// The source rigs end at the wrist. Curl the distal fingers around a
// horizontal handle in bind space, preserving the thumb and skin weights.
export function grasp(geometry,skin) {
  const g=geometry.clone()
  const wrist=skin.skeleton.getBoneByName('RightHand')
  const index=skin.skeleton.bones.indexOf(wrist)
  const origin=wrist.getWorldPosition(vec())
  const {position,normal,skinIndex,skinWeight}=g.attributes
  const n=vec()
  for(let i=0;i<position.count;i++) {
    // GLB influences need not be in descending order on the original vertices.
    let hand=false
    for(let j=0;j<4;j++) {
      if(skinIndex.getComponent(i,j)===index && skinWeight.getComponent(i,j)>.32)hand=true
    }
    if(!hand)continue
    const x=position.getX(i)-origin.x, length=origin.y-position.getY(i)
    if(length<.069 || x>.023)continue
    const a=Math.min(2.68,(length-.069)*31)
    const radius=.032-Math.max(-.026,Math.min(.019,x+.023))
    position.setX(i,origin.x+.009-radius*cos(a))
    position.setY(i,origin.y-.069-radius*sin(a))
    n.fromBufferAttribute(normal,i)
    normal.setXYZ(i,n.x*cos(a)-n.y*sin(a),n.x*sin(a)+n.y*cos(a),n.z)
  }
  return g
}
