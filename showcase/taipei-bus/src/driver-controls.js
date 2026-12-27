import * as T from 'three'

const {sin,cos,PI}=Math
const TAU=2*PI
const V=(x,y,z)=>new T.Vector3(x,y,z)
const right=PI/2
const sides=[-1,1]

// Wheel coordinates are measured on the tilted shaft. The padded grip swells
// at the thumb rests. Finger scallops are on the underside of the leather.
function handWheel() {
  const n=184,m=22
  const geo=new T.BufferGeometry(),p=[],ix=[],uv=[]
  for(let i=0;i<n;i++) {
    const a=TAU*i/n,ca=cos(a),sa=sin(a)
    const surround=Math.exp(-(((sa-.206)*6.4)**2))
    for(let j=0;j<m;j++) {
      const t=TAU*j/m
      const valley=Math.sin(a*44)*.0019*Math.max(0,-sin(t))
      const r=.251+(.025+valley)*cos(t)-surround*(1-cos(t))*.0054
      const z=(.028+valley+.0042*surround)*sin(t)
      p.push(ca*r,sa*r,z)
      uv.push(i/n,j/m)
      const l=(j+1)%m,h=(i+1)%n
      ix.push(i*m+j,h*m+j,h*m+l,i*m+j,h*m+l,i*m+l)
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(ix)
  geo.computeVertexNormals()
  return geo
}

function pad(path,depth,round) {
  const shape=new T.Shape()
  shape.moveTo(...path[0])
  for(const points of path.slice(1)) {
    if(points.length===2) shape.lineTo(...points)
    else shape.quadraticCurveTo(...points)
  }
  shape.closePath()
  return new T.ExtrudeGeometry(shape,{depth,bevelSize:round,bevelThickness:round,
    bevelSegments:4,steps:1,curveSegments:8})
}
const hub=[[-.086,.027],[-.082,.066,-.032,.067],[.032,.067],
  [.082,.066,.086,.027],[.084,-.014,.064,-.056],
  [.043,-.094,.018,-.097],[-.018,-.097],[-.043,-.094,-.064,-.056],
  [-.084,-.014,-.086,.027]]
const blade=[[.036,.023],[.15,.029,.223,.051],[.242,.048],[.242,-.025],
  [.185,-.031,.137,-.065],[.097,-.095,.07,-.207],[.065,-.236],
  [.035,-.243],[.03,-.167,.012,-.086]]
const trim=[[.029,-.089],[.037,-.156,.047,-.218],[.061,-.215],
  [.079,-.098,.114,-.067],[.135,-.048,.209,-.03],[.177,-.036,.133,-.037],
  [.095,-.034,.029,-.089]]

export function steeringModel(wheel,{metal,matte,lit}) {
  const leather=matte(0x262527),rubber=matte(0x101316),soft=matte(0x26292d)
  const alloy=metal(0x969993),graphite=metal(0x434749),bright=metal(0xd3d6d2)
  const stitch=matte(0xb29878)
  const add=(geo,z,finish)=>wheel.add(geo,0,0,z,finish)
  const cord=(points,r,finish,n=8,steps=18)=>add(
    new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),steps,r,n),0,finish)
  add(handWheel(),0,leather)
  const point=(a,d,z)=>{
    const r=d-.0094*Math.exp(-(((sin(a)-.206)*6.4)**2))
    return V(r*cos(a),r*sin(a),z)
  }
  for(const radius of [.231,.235]) {
    const path=new T.CatmullRomCurve3(Array.from({length:96},(_,j)=>point(j*TAU/96,radius,radius<.232?.017:.022)),true)
    add(new T.TubeGeometry(path,184,.0015,5,true),0,rubber)
  }
  // Double, interlocked cross stitches rather than a strip of coloured paint.
  for(let i=0;i<172;i++){
    const a=i*TAU/172
    wheel.rod(point(a,.231,.0182),point(a+.019,.236,.023),.00083,stitch,4)
    wheel.rod(point(a+.018,.236,.023),point(a+.035,.231,.0182),.00076,stitch,4)
  }
  for(const s of sides) {
    for(const a of [-.705,.71]) {
      const arc=new T.TorusGeometry(.026,.00175,5,26)
      arc.scale(1,1.074,1).rotateX(right).rotateZ(s*a)
      wheel.add(arc,s*.251*cos(a),.251*sin(a),0,rubber)
    }
    const mirror=geo=>s===1?geo:geo.rotateY(PI)
    add(mirror(pad(blade,.032,.011)),s===1?-.019:.013,soft)
    add(mirror(pad(trim,.003,.003)),s===1?.022:.025,alloy)
    cord([[s*.047,-.193,.027],[s*.061,-.129,.028],[s*.083,-.087,.028],[s*.117,-.052,.028]],.004,graphite)
    cord([[s*.085,-.037,.027],[s*.14,-.038,.025],[s*.201,-.026,.024],[s*.229,-.02,.015]],.004,bright)
    // Rubber thumb pads, separate ribbed scroll cylinder and illumination.
    const x=s*.142
    wheel.box(x,.002,.019,.1,.071,.021,graphite,.01,0,0,s*.103)
    wheel.box(x,.002,.025,.096,.067,.017,rubber,.009,0,0,s*.103)
    wheel.box(x,.003,.033,.033,.048,.008,soft,.004)
    wheel.disk(x,.004,.038,.012,.026,alloy,0,right,20)
    for(let j=-4;j<=4;j++) wheel.disk(x+j*.0027,.004,.038,.0124,.0012,rubber,0,right,16)
    for(const row of sides) {
      const px=x+s*.031,py=.006+.013*row
      wheel.box(px,py,.035,.023,.024,.007,soft,.0038)
      const icon=lit(0x9eb8ba)
      if(s<0) {
        wheel.box(px,py,.039,.011,.0018,.001,icon)
        if(row>0) wheel.box(px,py,.039,.0018,.011,.001,icon)
      } else {
        for (const k of sides) wheel.box(px+k*.0026,py,.039,.008,.0016,.001,icon,0,0,0,-row*k*.74)
      }
      wheel.box(x-s*.026,py-.005,.035,.015,.02,.008,soft,.002)
      wheel.box(x-s*.026,py-.005,.04,.008,.0016,.001,row>0?lit(0xa9dfbf):lit(0xe4a998))
    }
  }
  // A crowned pressure pad sits proud of the cast backing and metal reveal.
  add(pad(hub,.034,.014),-.014,rubber)
  add(pad(hub,.012,.012),.018,graphite)
  add(pad(hub,.004,.008),.036,bright)
  add(pad(hub,.009,.013).scale(.93,.934,.95),.038,leather)
  wheel.disk(0,.002,.061,.041,.008,rubber,right,0,56)
  wheel.disk(0,.002,.066,.034,.004,metal(0x153c3f),right,0,56)
  for(const [r,t,z,m] of [[.039,.002,.065,graphite],[.035,.003,.068,bright],[.03,.001,.069,alloy]])
    wheel.add(new T.TorusGeometry(r,t,8,52),0,.002,z,m)
  for(const side of sides) {
    wheel.box(.009*side,-.0005,.07,.0056,.043,.004,bright,.0016,0,0,.617*side)
    for(let j=0;j<3;j++) wheel.box(.059*side,.008-j*.006,.06,.014,.002,.002,rubber,.0008)
  }
  wheel.box(0,-.006,.071,.017,.003,.003,bright,.001)
  const horn=[[-.012,-.056,.061],[-.004,-.056,.061],[.004,-.05,.061],
    [.004,-.067,.061],[-.004,-.061,.061],[-.012,-.061,.061],[-.012,-.056,.061]]
  for(let j=1;j<horn.length;j++) wheel.rod(V(...horn[j-1]),V(...horn[j]),.00087,metal(0x959490))
  for(const i of [0,1]) {
    const a=.009+i*.004
    cord([[a,-.055,.061],[a+.001,-.059,.061],[a,-.063,.061]],.00084,alloy,5,5)
  }
  wheel.finish()
}

export function dashboard(cluster,parent,assembly,{metal,matte,lit}) {
  const black=matte(0x111418),steel=metal(0xb3bab9),edge=metal(0x495050)
  const needles=[]
  for(const side of sides) {
    const x=side*.2282,y=-.006
    const profile=[[.105,.071],[.107,.081],[.105,.085],[.099,.087],[.095,.083],
      [.092,.074],[.093,.071]].map(([a,b])=>new T.Vector2(a,b))
    cluster.add(new T.LatheGeometry(profile,80),x,y,0,black,right)
    cluster.add(new T.TorusGeometry(.104,.0019,6,72),x,y,.086,edge)
    cluster.add(new T.TorusGeometry(.097,.0022,8,80),x,y,.086,steel)
    cluster.add(new T.TorusGeometry(.093,.0011,6,80),x,y,.075,edge)
    for(let k=0;k<=24;k++) {
      const a=PI*(1.235+1.53*k/24),major=k%4===0
      cluster.box(x+.0925*sin(a),y+.0925*cos(a),.078,major?.0027:.0011,
        major?.008:.004,.004,k>=(side<0?20:16)?lit(0xe55139):steel,0,0,0,-a)
    }
    const axis=new T.Group()
    parent.add(axis)
    axis.position.set(x,y,.075)
    const pointer=assembly(axis)
    pointer.box(0,.034,0,.0036,.095,.003,lit(0xf25332),.0012)
    pointer.box(0,.036,.0019,.001,.091,.0008,lit(0xff9e63))
    pointer.disk(0,0,.002,.011,.006,black,right)
    pointer.disk(0,0,.005,.0093,.003,edge,right)
    pointer.disk(0,0,.007,.007,.003,black,right)
    pointer.finish()
    needles.push(axis)
  }
  return (rpm,kph)=>{
    needles[0].rotation.z=-PI*(1.235+1.53*Math.min(1,rpm/30))
    needles[1].rotation.z=-PI*(1.235+1.53*Math.min(1,kph/120))
  }
}
