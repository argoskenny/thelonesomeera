import {TessellateModifier} from 'three/addons/modifiers/TessellateModifier.js'
import {bodyShop} from './damage.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { steeringModel,dashboard } from './driver-controls.js'
import {frontReader,rearReader,readerHeight,readerPitch} from './fare-pose.js'
import { busDisplays } from './bus-displays.js'
import { rainGlass, pivots } from './bus-rain.js'
import { patina, finishFactory, surfaceUV } from './bus-patina.js'
import { reflectionGLSL,reflectionUniforms } from './reflections.js'

const PI = Math.PI, right = PI / 2
const ivory = 0xece9da, green = 0x00676c, teal = 0x034348, gold = 0xe3ab40
const black = 0x131a20, edge = 0x343c41, trim = 0x8d9693, chrome = 0xb4bbb9, tire = 0x18191b
const sides = [-1, 1]
const vec = (x,y,z) => new T.Vector3(x,y,z)

// Fine, irregular tooling grain on the moulded ABS and wheel. Derive both
// brightness and tangent normals from a tileable height field. Mipmaps let
// distant cabin fittings lose the grain rather than shimmer.
function tooling() {
  const n = 128, bytes = n*n*4
  const surface = new Uint8Array(bytes), normals = new Uint8Array(bytes)
  let seed = 23861
  function noise() {
    seed = (Math.imul(1664525,seed)+1013904223)>>>0
    return (seed>>>24)/255
  }
  const heights = Float32Array.from({length:n*n},()=>noise()+noise()-.98)
  const h = (x,y) => heights[(y&127)*n+(x&127)]
  for(let i=0; i<n*n; i++) {
    const x=i%128,y=i>>7
    const lum=230+22*h(x,y)
    surface.set([lum,lum,lum,255],4*i)
    normals.set([128+40*(h(x-1,y)-h(x+1,y)),128+40*(h(x,y-1)-h(x,y+1)),252,255],4*i)
  }
  function texture(data) {
    const t = new T.DataTexture(data,n,n)
    t.repeat.set(5.5,5.5)
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.minFilter=T.LinearMipmapLinearFilter
    t.magFilter=T.LinearFilter
    t.generateMipmaps=true
    t.needsUpdate=true
    return t
  }
  return {map:texture(surface),normalMap:texture(normals),normalScale:new T.Vector2(.46,.46)}
}

// Build geometry once in the frame of each rigid part. All colors in a finish
// share a single draw, even the highly repeated seat and railing details.
function part(parent,x=0,y=0,z=0,rx=0,ry=0,rz=0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x,y,z)
  g.rotation.set(rx,ry,rz,'YXZ')
  return g
}
const seams=new TessellateModifier(.118,7)
function assembly(parent,outer=false) {
  const bins = new Map()
  function add(geo,x,y,z,finish,rx=0,ry=0,rz=0) {
    if(outer && y<1.34 && (Math.abs(z)>5.61 || Math.abs(x)>1.115)) {
      // Subdivide straight sections too. A rounded box only tessellates
      // its corners, leaving the number plate and grille behind the dent.
      if(geo.attributes.position.count<650) geo=seams.modify(geo)
    }
    if (geo.index) geo = geo.toNonIndexed()
    const [mat,col] = Array.isArray(finish) ? finish : [finish]
    if (mat.vertexColors) {
      const colors = new Float32Array(geo.attributes.position.count*3)
      const color = new T.Color(col)
      for (let i=0;i<colors.length;i+=3) color.toArray(colors,i)
      geo.setAttribute('color',new T.BufferAttribute(colors,3))
    }
    geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')))
    geo.translate(x,y,z)
    if (mat.userData.finish) surfaceUV(geo)
    if (!bins.has(mat)) bins.set(mat,[])
    bins.get(mat).push(geo)
  }
  function box(x,y,z,w,h,d,finish,r=0,rx=0,ry=0,rz=0) {
    const panel=y<1.32 && (Math.abs(z)>5.6 || Math.abs(x)>1.17) && Math.max(w,d)>.55
    const sections=1
    add(r ? new RoundedBoxGeometry(w,h,d,sections,r) :
      new T.BoxGeometry(w,h,d,panel?Math.ceil(w*12):1,panel?Math.ceil(h*13):1,panel?Math.ceil(d*11):1),
    x,y,z,finish,rx,ry,rz)
  }
  function rod(a,b,r,finish,n=8) {
    const v = b.clone().sub(a)
    const geo = new T.CylinderGeometry(r,r,v.length(),n)
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,1,0),v.normalize()))
    const p = a.clone().lerp(b,.5)
    add(geo,p.x,p.y,p.z,finish)
  }
  function disk(x,y,z,r,d,finish,rx=0,rz=0,n=28) {
    add(new T.CylinderGeometry(r,r,d,n),x,y,z,finish,rx,0,rz)
  }
  function label(f,x,y,z,w,h,ry=0,rx=0) {
    const {geo,mat} = f(w,h)
    add(geo,x,y,z,mat,rx,ry)
  }
  function finish(casts=false) {
    for (const [mat,list] of bins) {
      const mesh = new T.Mesh(mergeGeometries(list),mat)
      mesh.castShadow = casts && !mat.transparent && mat.isMeshStandardMaterial
      mesh.receiveShadow = !!mat.isMeshStandardMaterial
      parent.add(mesh)
    }
    bins.clear()
  }
  return {add,box,rod,disk,label,finish}
}

export function createBus() {
  const root = new T.Group()
  root.name = 'EAB-8816'
  const eye = vec(-.70,2.034,-4.335)
  const displays = busDisplays()
  const wear=patina()
  const paint=finishFactory(wear,1,{metalness:.32,roughness:.26})
  const matte=finishFactory(wear,2,{roughness:.61,...tooling()})
  const metal=finishFactory(wear,3,{metalness:.68,roughness:.32})
  const {glass,clear,advanceGlazing,setFacades} = glazing(wear)
  contactShadow(root)
  const light = new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  light.color.multiplyScalar(1.72)
  const lit = col => [light,col]
  const red = new T.MeshBasicMaterial({color:0xbc2015,toneMapped:false})
  const lens = new T.MeshBasicMaterial({color:0xfff4d6,toneMapped:false})
  const projector=projectorGlass()
  const indicators = sides.map(()=>new T.MeshBasicMaterial({color:0x64320e,toneMapped:false}))
  const {add,box,rod,disk,label,finish:commit} = assembly(root,true)
  const cabin = part(root)
  const interior = assembly(cabin)
  const ib = interior.box, ir = interior.rod
  const mirrors = [], tires = [], doors = [], wipers = []

  // Chassis, underside, roof and the long side glass belts
  box(0,.31,0,2.37,.106,11.86,matte(edge))
  box(0,.254,.1,1.48,.115,11.25,matte(tire),.034)
  box(0,2.977,0,2.485,.24,11.93,paint(ivory),.114)
  box(0,3.15,2.05,1.91,.254,5.04,paint(0xc6c9c3),.115)
  box(0,3.135,-2.59,1.55,.139,1.53,metal(trim),.055)
  box(0,3.204,-2.59,1.413,.026,1.385,paint(0x959b95),.012)
  box(0,3.219,-2.59,1.34,.014,1.3,paint(0x626d71),.006)
  box(0,3.228,-2.59,1.293,.012,1.251,paint(0x99a5a2),.006)
  for(const x of [-.474,.474]) box(x,3.218,-3.288,.129,.039,.078,metal(edge),.013)
  for (const z of [.35,1.76,3.19]) {
    disk(0,3.284,z,.555,.024,matte(edge))
    add(new T.TorusGeometry(.545,.015,5,42),0,3.303,z,metal(trim),right)
    disk(0,3.304,z,.123,.025,metal(trim))
    for(let i=0;i<8;i++) {
      const a=i*PI/4
      box(.32*Math.cos(a),3.297,z-.32*Math.sin(a),.371,.007,.089,metal(0x262d32),0,0,a+.274)
    }
    for(let i=-5;i<=5;i++) box(i*.095,3.305,z,.014,.014,2*Math.sqrt(.305-(i*.095)**2),metal(trim))
  }
  ib(0,.365,-1.92,2.344,.026,7.94,matte(0x505750))
  ib(0,.468,3.98,2.344,.214,3.81,matte(0x444948))
  ib(0,.554,2.078,2.34,.042,.048,matte(gold))
  ib(0,2.814,.03,2.33,.106,11.63,matte(0xc7c9bc))
  for (const side of sides) {
    const signal = indicators[side>0?1:0]
    box(side*1.219,2.777,0,.065,.29,11.779,paint(teal),.02)
    box(side*1.25,2.844,0,.01,.041,11.681,paint(gold))
    box(side*1.134,2.938,0,.043,.05,11.755,metal(trim),.02)
    box(side*1.244,2.897,0,.026,.029,11.557,metal(0x777865),.011)
    for(const z of [-5.413,-3.07,-1.39,.093,1.705,3.746,5.593]) {
      box(side*1.151,3.064,z,.133,.027,.535,metal(trim),.009)
      box(side*1.152,3.081,z,.103,.014,.428,paint(ivory),.006)
    }
    box(side*.941,3.15,2.074,.035,.139,4.71,matte(edge))
    for(let i=0;i<33;i++) box(side*.964,3.15,-.17+i*.14,.016,.14,.016,metal(trim))
    for (const [a,b] of side===1 ? [[-5.88,-5.325],[-4.015,-.335],[.975,5.866]] : [[-5.866,5.866]]) {
      const z = (a+b)/2, len = b-a
      add(new T.PlaneGeometry(len,1.47),side*1.222,1.923,z,glass,0,side*right)
      box(side*1.198,1.185,z,.087,.098,len,paint(black),.014)
      box(side*1.207,1.102,z,.074,.072,len,paint(ivory))
      box(side*1.246,1.098,z,.013,.051,len,paint(gold))
      box(side*1.226,2.364,z,.032,.03,len,paint(black))
      box(side*1.22,2.628,z,.065,.044,len,paint(black))
      for (const p of [a,b,-3.93,-2.034,-.31,1.04,2.63,4.24]) {
        if (p<a || p>b) continue
        box(side*1.204,1.908,p,.086,1.512,.09,paint(black),.011)
        ib(side*1.152,1.901,p,.04,1.473,.075,matte(trim))
      }
      let start = a
      for (const p of [-2.8,3.2,null]) {
        if (p!==null && (p+.625<a || p-.625>b)) continue
        const end = p===null ? b : p-.625
        if (end>start) {
          const dz = end-start, mid = (start+end)/2
          box(side*1.186,.672,mid,.12,.799,dz,paint(ivory),.017)
          box(side*1.246,.418,mid,.015,.263,dz,paint(green))
          box(side*1.246,.572,mid,.014,.025,dz,paint(gold))
          box(side*1.254,.342,mid,.013,.016,dz,paint(teal))
          box(side*1.254,1.041,mid,.016,.016,dz,metal(trim))
          box(side*1.25,.303,mid,.012,.04,dz,matte(black))
          box(side*1.249,.735,start,.014,.607,.008,matte(trim))
          box(side*1.252,.634,start+.105,.019,.037,.126,lit(0xf1a43f),.01)
          if (dz>.84) {
            const n = Math.ceil(dz/1.59)
            for(let j=0;j<n;j++) {
              const x=side*1.256, p = start+(j+.5)*dz/n
              box(x,.711,p,.014,.018,dz/n-.031,metal(0x9ca19b))
              box(x,.694,p,.012,.013,dz/n-.033,paint(ivory))
              box(x,.708,p+dz/(2*n)-.017,.012,.682,.01,metal(0x525e57))
              box(x,.665,p,.023,.048,.142,metal(trim),.011)
              box(side*1.269,.661,p,.011,.031,.087,matte(edge))
              for (const q of [-1,1]) box(x,.381,p+q*dz/(3*n),.019,.035,.088,metal(chrome),.007)
            }
          }
        }
        if (p!==null) start=p+.625
      }
    }
    for (const z of [-2.8,3.2]) {
      // A cut-out upper arch, not a circular decal over a rectangular side.
      const arch = new T.Shape()
      arch.moveTo(-.63,.26)
      arch.lineTo(-.63,1.09)
      arch.lineTo(.63,1.09)
      arch.lineTo(.63,.26)
      arch.lineTo(.587,.26)
      arch.absarc(0,.491,.587,0,PI,false)
      arch.lineTo(-.587,.26)
      add(new T.ShapeGeometry(arch),side*1.249,0,z,paint(ivory),0,side*right)
      add(new T.TorusGeometry(.583,.038,6,36,PI),side*1.24,.491,z,matte(edge),0,side*right)
      box(side*1.236,.365,z+.614,.041,.237,.063,matte(edge))
      box(side*1.236,.365,z-.614,.041,.237,.063,matte(edge))
      box(side*1.053,.31,z+.651,.371,.324,.022,matte(tire))
      ib(side*.929,.697,z,.515,.786,1.171,matte(edge),.19)
      const axle = part(root,side*1.027,.496,z)
      const spin = part(axle)
      tires.push({axle,spin,front:z<0})
      const wheel = assembly(spin)
      const section = [[.302,-.173],[.431,-.176],[.483,-.143],[.498,-.124],[.498,.124],[.484,.145],[.433,.176],[.345,.177],[.302,.149],[.302,-.173]]
      wheel.add(new T.LatheGeometry(section.map(([a,b])=>new T.Vector2(a,b)),44),0,0,0,matte(tire),0,0,right)
      wheel.disk(0,0,0,.326,.265,metal(trim),0,right)
      wheel.disk(side*.147,0,0,.302,.032,metal(0x4b5258),0,right)
      wheel.add(new T.TorusGeometry(.316,.017,6,36),side*.165,0,0,metal(chrome),0,right)
      wheel.add(new T.TorusGeometry(.417,.004,5,36),side*.176,0,0,matte(0x2c2d2e),0,right)
      for(const r of [.348,.36,.43]) wheel.add(new T.TorusGeometry(r,.004,5,38),side*.174,0,0,matte(0x323337),0,right)
      for(let j=0;j<37;j++) {
        const a=j*PI*2/37
        wheel.box(side*.175,.457*Math.cos(a),.457*Math.sin(a),.009,.031,.012,matte(0x252628),0,a)
      }
      wheel.disk(side*.17,0,0,.176,.058,metal(chrome),0,right)
      wheel.disk(side*.209,0,0,.083,.053,metal(trim),0,right)
      for(let j=0;j<10;j++) {
        const c=Math.cos(j*PI/5),s=Math.sin(j*PI/5)
        wheel.disk(side*.212,.139*c,.139*s,.018,.028,metal(0xd3c697),0,right,6)
        wheel.disk(side*.165,.243*c,.243*s,.038,.009,matte(black),0,right,10)
      }
      wheel.finish(true)
    }
    label(displays.lettering,side*1.268,.867,-1.263,1.613,.235,side*right)
    label(displays.accessible,side*1.268,.867,1.506,.701,.273,side*right)
    if (side<0) label(displays.number,-1.268,.869,-4.766,1.553,.275,-right)
    label(displays.line,side*1.257,2.738,2.17,2.91,.147,side*right)
    box(side*1.263,.823,5.075,.021,.436,1.163,paint(teal),.01)
    for(let j=0;j<11;j++) box(side*1.277,.633+j*.038,5.075,.014,.011,1.077,metal(trim))
    for(const z of [-4.99,-2.39,-1.173,.239,1.872,3.607,5.1]) {
      if(side>0 && (z < -2 || Math.abs(z)<.989)) continue
      box(side*1.256,2.397,z,.021,.066,.186,matte(black),.009)
      box(side*1.27,2.407,z,.015,.015,.123,metal(trim))
    }
    for (const z of [-5.523,-2.119,2.42,5.77]) box(side*1.253,.973,z,.032,.068,.135,signal,.015)
    box(side*1.211,1.566,-5.837,.112,2.62,.204,paint(black),.045)
    box(side*1.171,1.588,5.82,.155,2.658,.206,paint(teal),.05)
    // Interior lighting tracks, straps and handrails
    ib(side*.75,2.736,.16,.109,.045,10.85,matte(trim))
    ib(side*1.122,2.635,.01,.093,.182,11.486,matte(0xacb1a8),.031)
    ib(side*1.066,2.716,.01,.038,.034,11.486,metal(trim),.012)
    interior.label(displays.priority,side*1.071,2.628,-1.051,.497,.113,-side*right)
    interior.label(displays.exit,side*1.071,2.628,3.199,.467,.112,-side*right)
    interior.label(displays.bell,side*1.071,2.628,1.67,.428,.112,-side*right)
    for(const z of [-4,-2,0,2,4]) ib(side*.75,2.71,z,.083,.012,1.69,lit(0xf5e8ca))
    ir(vec(side*.436,2.328,-3.63),vec(side*.436,2.328,5.53),.019,metal(chrome))
    for(let j=0;j<13;j++) {
      const z=-3.23+j*.649
      ib(side*.436,2.22,z,.031,.227,.041,matte(black))
      interior.add(new T.TorusGeometry(.076,.013,5,11),side*.436,2.048,z,matte(gold),0,right)
    }
    for(const z of [-3.6,-1.992,1.153,2.505,4.864]) {
      ir(vec(side*.551,.41,z),vec(side*.551,2.756,z),.02,metal(chrome))
      ib(side*.551,1.467,z,.063,.126,.066,matte(gold),.017)
      ib(side*.52,1.469,z,.012,.059,.039,matte(0xb41d1c),.004)
      for (const y of [1.376,1.562,2.309,2.685]) interior.disk(side*.551,y,z,.024,.026,matte(black),0,0,10)
    }
    for(let j=0;j<10;j++) {
      if (side===1 && (j===2 || j===3)) continue
      const x=side*.891,z=-1.61+.77*j,y=(z<2?.36:.57)+.455
      const fabric=matte(j<3?0x9e3f44:0x1d5367)
      ib(x,y-.206,z,.148,.409,.266,matte(edge))
      ib(x,y-.078,z,.486,.132,.486,matte(trim),.059)
      ib(x,y-.016,z,.446,.061,.462,fabric,.029)
      ib(x,y+.353,z+.214,.486,.737,.116,matte(trim),.055,.103)
      ib(x,y+.337,z+.155,.438,.674,.091,fabric,.043,.103)
      ib(x,y+.742,z+.244,.243,.032,.047,matte(gold),.015)
      for(const s of sides) {
        ib(x+s*.191,y+.335,z+.109,.012,.619,.009,matte(0x2d3e48),0,.103)
        ib(x+s*.106,y+.713,z+.247,.031,.087,.038,matte(gold),.011)
      }
    }
  }

  // Roof signs and windscreen. Clear exterior glass is hidden for cab rendering.
  const bowed = new T.PlaneGeometry(2.32,1.55,20,10)
  const points = bowed.attributes.position
  for (let i=0;i<points.count;i++) {
    const x=points.getX(i), y=points.getY(i)
    points.setZ(i,.024*x*x+.021*y*y+.017*y-.013)
  }
  bowed.computeVertexNormals()
  const windshield = new T.Mesh(bowed,clear)
  windshield.position.set(0,1.882,-5.936)
  root.add(windshield)
  box(0,2.801,-5.849,2.407,.414,.249,paint(black),.077)
  label(displays.route,0,2.808,-5.977,2.205,.291,PI)
  box(1.198,2.446,-2.952,.097,.332,1.829,paint(black),.037)
  label(displays.route,1.25,2.446,-2.952,1.729,.224,right)
  box(0,2.196,5.884,2.36,1.559,.163,paint(black),.066)
  label(displays.route,0,2.706,5.97,2.15,.282)
  box(0,1.974,5.967,2.241,.999,.016,paint(0x14282a),.008)
  label(displays.tail,0,1.654,5.979,1.865,.23)
  for(let i=0;i<7;i++) box(0,1.851+i*.089,5.978,2.114,.007,.007,metal(edge))
  box(0,1.051,5.858,2.463,.843,.241,paint(ivory),.096)
  box(0,.734,-5.833,2.466,.904,.269,paint(ivory),.112)
  for(const dir of sides) {
    box(0,.424,dir*5.809,2.475,.356,.353,paint(green),.127)
    box(0,.592,dir*5.965,2.193,.034,.026,paint(gold))
    box(0,.876,dir*5.957,2.207,.413,.059,paint(teal),.029)
    box(0,.88,dir*5.988,1.381,.261,.019,matte(black),.008)
    for(let j=0;j<7;j++) box(0,.77+j*.035,dir*5.999,1.324,.009,.008,metal(trim))
    box(0,.441,dir*5.981,1.643,.168,.032,matte(black),.015)
    for(let j=0;j<3;j++) box(0,.397+j*.044,dir*6.001,1.57,.007,.012,metal(edge))
    box(0,.441,dir*6.001,.435,.192,.033,matte(edge),.013)
    label(displays.plate,0,.441,dir*6.021,.415,.172,dir>0?0:PI)
    box(0,.294,dir*5.965,2.219,.066,.059,paint(teal),.026)
    if (dir<0) {
      disk(0,.879,-6.001,.097,.03,metal(chrome),right)
      disk(0,.879,-6.018,.085,.008,paint(teal),right)
      for(const sign of sides) {
        box(sign*.026,.879,-6.026,.019,.117,.013,metal(chrome),.004,0,0,sign*.625)
        box(sign*.362,.874,-6.006,.559,.016,.009,metal(chrome),.004,0,0,sign*.107)
      }
    } else {
      label(displays.number,0,1.278,5.982,1.286,.216)
      for(const s of sides) {
        box(s*.899,1.279,5.971,.378,.21,.027,paint(teal),.011)
        for(let i=0;i<6;i++) box(s*.899,1.21+i*.028,5.985,.331,.012,.014,metal(trim))
      }
    }
    for (const side of sides) {
      const signal = indicators[side>0?1:0]
      box(side*.934,.856,dir*5.946,.452,.401,.092,paint(black),.045)
      for(const x of [.74,1.119]) {
        disk(side*x,.734,dir*5.994,.013,.006,metal(trim),right,0,8)
        box(side*x,.734,dir*5.999,.016,.004,.004,matte(black))
      }
      disk(side*.155,.496,dir*6.023,.009,.008,metal(0x535347),right,0,8)
      box(side*1.117,.308,dir*5.909,.119,.032,.053,matte(black),.015)
      box(side*.468,1.058,dir*5.992,.184,.012,.015,metal(0x7a8587),.006)
      if (dir<0) {
        add(new T.PlaneGeometry(.556,.361),side*.936,.844,-6.049,projector,0,PI)
      }
      box(side*.931,2.978,dir*5.909,.136,.048,.061,lit(dir>0?0xf85437:0xffcd94),.019)
      for (const x of [.838,1.027]) {
        const rad = x>.9 ? .094:.072
        disk(side*x,.844,dir*5.989,rad,.021,metal(chrome),right)
        disk(side*x,.844,dir*6.002,rad*.844,.01,paint(0x617480),right)
        disk(side*x,.844,dir*6.01,rad*.597,.008,dir===1?red:lens,right)
        add(new T.TorusGeometry(rad*.793,.004,5,24),side*x,.844,dir*6.009,dir>0?red:lens)
      }
      box(side*.925,.699,dir*5.998,.402,.016,.019,dir===1?red:lens,.007)
      for(let i=0;i<8;i++) box(side*(.779+i*.043),.989,dir*5.996,.038,.042,.017,signal,.008)
      box(side*.984,.454,dir*5.979,.231,.105,.033,matte(black),.015)
      box(side*.984,.454,dir*5.996,.191,.031,.017,dir===1?red:lens,.008)
      box(side*1.125,.456,dir*5.959,.031,.125,.018,metal(trim),.008)
    }
  }
  box(0,2.937,5.973,.687,.032,.027,red,.012)
  box(0,1.131,-5.97,2.279,.088,.044,paint(black),.021)
  box(0,1.077,-5.99,2.185,.022,.014,metal(chrome),.006)
  box(0,2.608,-5.961,2.238,.017,.014,metal(edge))
  label(displays.accessible,-.928,1.277,-5.944,.347,.142,PI)
  for (const side of sides) {
    rod(vec(side*1.109,2.823,-5.801),vec(side*1.502,2.785,-6.027),.033,matte(black))
    rod(vec(side*1.502,2.785,-6.027),vec(side*1.538,2.278,-6.05),.025,matte(black))
    box(side*1.519,2.223,-6.049,.274,.575,.119,matte(black),.062,0,-side*.249)
    box(side*1.531,2.308,-6.104,.206,.318,.035,matte(edge),.016,0,-side*.249)
    box(side*1.535,2.078,-6.114,.209,.019,.028,indicators[side>0?1:0],.008,0,-side*.249)
    for(let i=0;i<3;i++) box(side*1.535,2.014+i*.017,-6.116,.157,.005,.009,metal(trim),0,0,-side*.249)
    const mirror = new T.Mesh(new T.PlaneGeometry(.225,.49),new T.MeshBasicMaterial({color:0x708584}))
    mirror.position.set(side*1.502,2.223,-5.981)
    mirror.rotation.y = -side*.249
    root.add(mirror)
    mirrors.push(mirror)
    const arm = part(root,pivots[side<0?0:1],1.132,-5.997)
    const kit = assembly(arm)
    kit.disk(0,0,0,.037,.029,metal(edge),right)
    kit.rod(vec(0,0,0),vec(-.042,.753,.013),.013,matte(black))
    kit.rod(vec(.045,.019,0),vec(.015,.735,.014),.008,metal(edge))
    kit.box(-.028,.72,.024,.027,.908,.022,matte(black),.008)
    kit.box(-.028,.72,.036,.018,.954,.01,matte(tire))
    kit.finish()
    wipers.push(arm)
  }

  for(const z of [-4.67,.32]) {
    ib(.869,.393,z,.621,.033,1.309,matte(gold))
    ib(.853,.412,z,.594,.011,1.26,matte(edge))
    ib(1.091,2.538,z,.284,.231,1.33,matte(edge),.062)
    interior.label(displays.tap,.943,2.534,z,.954,.146,-right)
    ib(.918,2.511,z+.557,.053,.114,.122,matte(0xa62e28),.012)
    interior.label(displays.emergency,.891,2.516,z+.557,.106,.038,-right)
    for (const sign of sides) {
      const leaf=part(root,1.221,0,z+sign*.323)
      const kit=assembly(leaf)
      for(const off of [-.298,.298]) kit.box(0,1.419,off,.061,2.235,.053,matte(black),.014)
      for(const y of [.374,1.121,2.518]) kit.box(0,y,0,.058,.107,.611,paint(teal),.011)
      kit.add(new T.PlaneGeometry(.579,2.111),0,1.437,0,glass,0,right)
      kit.label(displays.caution,.036,1.119,0,.448,.079,right)
      kit.rod(vec(-.084,.729,-.194*sign),vec(-.084,1.842,-.194*sign),.016,matte(gold))
      kit.finish()
      doors.push({leaf,sign,z})
    }
  }
  commit(true)
  interior.finish()

  const {steering,buttons} = driver(cabin,displays,{metal,matte,lit})
  function setMirrors(leftMap,rightMap) {
    mirrors.forEach(({material},i)=>{
      material.color.set(0xffffff)
      material.map = i ? rightMap : leftMap
      material.needsUpdate = true
    })
  }
  const damage=bodyShop(root)
  const rain = rainGlass(root,wipers)
  function update(state,dt) {
    const {speed,steer,brake,signal,blink,front,rear,view} = state
    damage(state.damage)
    windshield.visible = view !== 0
    advanceGlazing(state)
    for(const {axle,spin,front:isFront} of tires) {
      spin.rotation.x -= (state.reverse?-1:1)*speed*dt/.496
      if (isFront) axle.rotation.y=-steer
    }
    steering.rotation.z=-steer*15.2
    red.color.set(brake>.04?0xff2110:0xff250a).multiplyScalar(brake>.04?8.6:1.9)
    sides.forEach((side,i)=>indicators[i].color.set(blink&&signal===side?0xffa11c:0x814014).multiplyScalar(blink&&signal===side?4:1))
    for(const {leaf,z,sign} of doors) {
      const opening = z<0 ? front : rear
      const t = opening*opening*(3-2*opening)
      leaf.position.x=1.221+.155*Math.min(1,t*5)
      leaf.position.z=z+sign*(.323+t*.596)
    }
    rain(state,dt)
    displays.update(state)
  }
  return {root,eye,update,setMirrors,setFacades,buttons}
}

// Driver equipment lives in bus coordinates so all dials, stalks, card readers,
// destination screens and switches remain solid objects in orbit and side views.
function driver(parent,d,{metal,matte,lit}) {
  const cab=assembly(parent)
  const {box,rod,disk,add}=cab
  const soft = matte(0x24272b), rubber = matte(0x121417)
  const steel = metal(0x909592), piping = metal(0x626a6d)
  const acid = matte(0xe2ab38)
  const dark = matte(0x343a40)
  function screw(group,x,y,z,r=.005) {
    group.disk(x,y,z,r,.002,piping,right,0,10)
    group.box(x,y,z+.0014,r*1.38,r*.291,.001,rubber,0,0,0,.679)
  }
  const bind=(x,y,z,w,h)=>box(x,y,z,w,h,.008,rubber,.003)
  // Air-suspension driver's seat on its raised pedestal and isolation rail
  box(-.649,.539,-4.609,1.033,.363,2.136,matte(edge),.045)
  box(-.625,.892,-5.639,1.067,.555,.283,rubber,.049)
  box(-.125,.91,-5.406,.181,.515,.576,soft,.034)
  box(-.073,1.131,-5.33,.297,.198,.398,soft,.029)
  for (const x of [-.707,-.554]) {
    rod(vec(x,.778,-5.528),vec(x,.842,-5.263),.014,piping)
    box(x,.838,-5.232,.092,.187,.039,rubber,.009,-.619)
    for(let j=-3;j<4;j++) box(x,.85+j*.018,-5.213-j*.013,.074,.005,.006,dark)
  }
  for(let i=0;i<5;i++) box(-.701,.793+i*.037,-4.524,.403,.031,.434,rubber,.013)
  box(-.701,1.122,-4.486,.538,.174,.559,soft,.078)
  box(-.701,1.507,-4.21,.544,.913,.18,soft,.078,.074)
  box(-.701,2.03,-4.154,.36,.224,.154,rubber,.074)
  rod(vec(-.059,.504,-4.018),vec(-.059,2.762,-4.018),.025,steel)
  rod(vec(-1.157,1.351,-3.997),vec(-.061,1.351,-3.997),.025,steel)
  box(-.579,1.023,-3.987,1.089,.617,.038,dark,.016)
  cab.label(d.service,-.583,1.219,-3.966,.714,.121)
  // Textured-looking graphite binnacle, demister vents and dash seams.
  box(-.006,1.142,-5.773,2.297,.192,.307,soft,.043)
  // Upper demister strip, driver's sun blind and the A-pillar grab handle.
  box(-.018,2.612,-5.67,2.121,.047,.058,dark,.021)
  rod(vec(-1.026,2.581,-5.656),vec(.149,2.581,-5.656),.016,piping,12)
  for(const x of [-1.031,-.937,.093,.143]) {
    box(x,2.594,-5.652,.031,.049,.044,rubber,.008)
    screw(cab,x,2.606,-5.629)
  }
  cab.label(d.speedLimit,-.69,2.539,-5.705,.229,.05)
  box(-.69,2.539,-5.718,.247,.064,.023,soft,.009)
  for(let j=0;j<3;j++) {
    const x=.475+.246*j
    bind(x,1.109,-5.604,.201,.036)
    for(let k=0;k<4;k++) box(x,1.096+.009*k,-5.597,.182,.004,.012,piping)
  }
  // Fluted anti-slip dash cover and the narrow resilient gasket at the base of the glass.
  box(.546,1.239,-5.785,.978,.019,.238,dark,.008)
  for(let j=0;j<10;j++) box(.546,1.249,-5.889+j*.021,.939,.003,.008,rubber)
  box(.537,1.258,-5.894,1.069,.041,.035,rubber,.013)
  box(.533,1.247,-5.634,1.066,.023,.017,piping,.008)
  box(.737,1.176,-5.601,.352,.099,.054,soft,.013)
  cab.label(d.notice,.737,1.176,-5.572,.337,.069)
  box(-.581,1.166,-5.672,1.165,.428,.472,soft,.068)
  box(-.61,1.282,-5.678,1.102,.214,.438,dark,.054)
  box(-.61,1.38,-5.668,1.097,.045,.399,soft,.017)
  for(const x of [-.984,-.661,-.371]) {
    for(let j=0;j<5;j++) box(x,1.407,-5.806+j*.017,.231,.009,.009,rubber)
  }
  box(-1.101,1.154,-4.671,.133,.319,1.927,soft,.041)
  box(-1.117,1.321,-4.687,.102,.029,1.91,dark,.013)
  box(-1.154,2.475,-5.211,.025,.036,1.121,matte(black))
  box(-1.154,1.843,-4.967,.031,1.222,.038,matte(black))
  // Shallow, fabric-lined windscreen pillar with a second rubber reveal
  box(-1.146,1.962,-5.794,.082,1.466,.158,dark,.031)
  box(-1.097,1.962,-5.847,.021,1.452,.06,rubber,.009)
  rod(vec(-1.116,1.559,-5.67),vec(-1.116,2.305,-5.67),.022,piping,16)
  rod(vec(-1.116,1.693,-5.67),vec(-1.116,2.171,-5.67),.024,rubber,16)
  for(const y of [1.557,2.309]) {
    box(-1.117,y,-5.709,.069,.071,.146,soft,.021)
    screw(cab,-1.117,y,-5.635,.008)
  }
  for(const y of [1.609,1.69,2.171,2.263]) disk(-1.116,y,-5.67,.026,.011,steel,0,0,14)
  // Metal side-window rail with moulded catch
  box(-1.13,1.821,-4.946,.035,.101,.06,soft,.011)
  box(-1.109,1.824,-4.934,.016,.078,.041,piping,.008)
  box(-1.105,1.842,-4.908,.02,.031,.042,rubber,.009)
  rod(vec(-1.118,1.354,-5.564),vec(-1.118,1.354,-4.181),.009,piping)
  // The top of the display faces away from the driver, angled to limit glare.
  const binnacle=part(parent,-.703,1.533,-5.555,-.416)
  const cluster=assembly(binnacle)
  d.driveNeedles=dashboard(cluster,binnacle,assembly,{metal,matte,lit})
  cluster.box(0,0,-.042,.723,.284,.164,rubber,.061)
  cluster.box(0,0,.037,.697,.259,.037,piping,.018)
  cluster.box(0,0,.058,.681,.246,.024,soft,.01)
  cluster.label(d.dials,0,-.005,.071,.665,.212)
  // Recessed glass-backed gauges with separate brushed bezels.
  for (const side of sides) {
    cluster.box(side*.116,.005,.079,.005,.199,.009,piping,.002)
    screw(cluster,side*.326,.095,.073)
    screw(cluster,side*.326,-.106,.073)
  }
  cluster.box(0,.051,.079,.228,.003,.008,piping)
  cluster.box(0,-.051,.079,.228,.003,.008,piping)
  cluster.box(0,.137,.044,.721,.048,.229,soft,.022)
  cluster.box(0,.144,.147,.696,.014,.017,dark,.007)
  cluster.box(0,.134,.154,.68,.005,.006,rubber,.002)
  for (let j=0;j<17;j++) cluster.box(.065+j*.015,.139,.155,.008,.012,.003,rubber)
  for(const side of sides) cluster.box(side*.348,.018,.077,.031,.231,.133,soft,.013,0,side*-.149)
  for(const side of sides) {
    cluster.box(side*.334,.002,.094,.014,.216,.039,soft,.006)
    for(let j=0;j<4;j++) cluster.box(side*.302,-.097+j*.004,.084,.024,.002,.009,rubber)
    cluster.box(side*.119,.001,.079,.0024,.198,.009,steel)
  }
  cluster.finish()
  // Circular HVAC louvers at each side of the cluster
  for(const x of [-1.067,-.303]) {
    box(x,1.313,-5.518,.147,.326,.365,soft,.058)
    disk(x,1.457,-5.331,.067,.053,piping,right)
    disk(x,1.457,-5.302,.057,.013,rubber,right)
    add(new T.TorusGeometry(.058,.004,8,38),x,1.457,-5.297,steel)
    add(new T.TorusGeometry(.066,.003,6,38),x,1.457,-5.307,rubber)
    for(let i=-2;i<3;i++) box(x,1.457+i*.016,-5.294,.104-i*i*.006,.006,.011,dark,.002,-.28)
    box(x,1.457,-5.284,.034,.016,.013,piping,.006)
    box(x,1.458,-5.277,.023,.004,.004,steel)
    for (let j=0;j<11;j++) box(x-.041+.008*j,1.374,-5.336,.005,.016,.009,rubber)
  }
  // Left console, parking brake and illuminated D/N/R selector
  const selector = assembly(part(parent,-1.062,1.307,-5.096,-1.102,.263))
  selector.box(0,0,0,.182,.349,.133,soft,.037)
  selector.box(0,0,.063,.141,.299,.023,piping,.011)
  for(let j=0;j<3;j++) {
    selector.box(0,.087-j*.091,.082,.103,.079,.026,rubber,.013)
    selector.label(d.gears[j],0,.088-j*.091,.096,.054,.052)
    selector.box(.04,.085-j*.091,.097,.006,.045,.004,j===2?lit(0x6cd9a1):dark)
  }
  for (const x of [-.061,.061]) for (const y of [-.134,.134]) screw(selector,x,y,.076)
  selector.finish()
  rod(vec(-1.041,1.341,-4.994),vec(-1.021,1.446,-4.918),.022,rubber)
  box(-1.023,1.451,-4.915,.102,.06,.065,matte(0xbc271e),.019,.158)
  cab.label(d.park,-1.023,1.482,-4.906,.079,.031,0,-1.413)
  for (let j=-3;j<=3;j++) box(-1.023+j*.011,1.455,-4.881,.0068,.029,.0025,matte(0x851d17),.0012,.158)
  for(let k=0;k<5;k++) disk(-1.039+k*.0025,1.351+k*.012,-4.993+.0085*k,
    .043-k*.003,.008,soft,.642,0,20)
  // Switches and illuminated door interlock
  const switches=part(parent,-.188,1.316,-5.266,-.624,-.456)
  const panel = assembly(switches)
  panel.box(0,0,-.037,.331,.241,.173,dark,.037)
  panel.box(0,0,.056,.313,.211,.023,rubber,.011)
  for(let row=0;row<3;row++) for(let col=0;col<3;col++) {
    const x=-.125+col*.051, y=.067-row*.069
    panel.box(x,y,.075,.047,.058,.034,soft,.009,-.104)
    panel.box(x,y+.018,.095,.03,.004,.003,(row+col)%3===1?lit(0x73dad2):matte(trim))
    panel.label(d.keycaps[row*3+col],x,y-.005,.093,.031,.027,0,-.104)
  }
  panel.box(.08,0,.075,.141,.141,.036,matte(edge),.015)
  panel.label(d.doors,.08,0,.094,.137,.121)
  panel.box(.08,0,.099,.009,.128,.023,rubber,.004)
  panel.label(d.doorControl,.081,.085,.069,.118,.018)
  for(const x of [-.147,.146]) for(const y of [-.094,.094]) screw(panel,x,y,.07,.0038)
  for (const x of [.045,.115]) for (const y of [-.063,.063]) panel.box(x,y,.1,.067,.007,.023,soft,.003)
  for (const x of [.009,.151]) panel.box(x,0,.1,.008,.132,.02,piping,.003)
  for(const x of [.045,.115]) {
    for(let k=-2;k<=2;k++) panel.box(x+k*.008,-.054,.099,.005,.003,.002,piping)
    panel.box(x,.047,.096,.039,.003,.004,matte(0xc0b9a5),.001)
    panel.disk(x,-.08,.075,.009,.012,rubber,right)
    panel.disk(x,-.08,.082,.005,.004,x<.1?lit(0xffb35a):lit(0x679797),right)
  }
  panel.finish()
  // Passenger information computer, ball joint, antenna, cable and hard keys
  rod(vec(-.097,1.263,-5.674),vec(-.109,1.543,-5.557),.031,rubber)
  rod(vec(-.109,1.543,-5.557),vec(-.119,1.585,-5.471),.03,piping)
  const terminal = assembly(part(parent,-.111,1.582,-5.461,-.277,-.483))
  terminal.box(0,0,0,.381,.19,.068,rubber,.025)
  terminal.box(0,0,.03,.363,.17,.014,dark,.007)
  terminal.box(0,.012,.038,.349,.127,.014,rubber,.007)
  terminal.label(d.stop,0,.012,.046,.337,.105)
  terminal.label(d.terminal,.092,-.066,.04,.085,.013)
  for (const s of [-1,1]) {
    screw(terminal,s*.173,.064,.039,.0035)
    screw(terminal,s*.173,-.068,.039,.0035)
    terminal.box(0,s*.059+.013,.044,.334,.003,.009,piping)
  }
  for(let i=0;i<6;i++) {
    terminal.box(-.136+i*.044,-.067,.04,.031,.017,.013,soft,.006)
    terminal.box(-.136+i*.044,-.066,.048,.017,.005,.002,matte(trim))
  }
  terminal.disk(.152,-.066,.043,.008,.011,lit(0x7ff490),right,0,8)
  terminal.finish()
  // Fare equipment, including the separate alighting reader
  for (const {x,z,yaw:angle,rear} of [frontReader,rearReader]) {
    rod(vec(x,.392,z),vec(x,1.497,z),.028,steel)
    const tap = assembly(part(parent,x,readerHeight,z,readerPitch,angle))
    tap.box(0,0,0,.212,.329,.157,acid,.053)
    tap.box(0,0,.056,.187,.305,.073,matte(0x222829),.031)
    tap.box(0,.057,.094,.152,.143,.02,rubber,.009)
    tap.label(rear?d.rearReader:d.reader,0,.057,.105,.137,.116)
    tap.disk(0,-.072,.094,.057,.013,matte(0x167d70),right)
    tap.add(new T.TorusGeometry(.057,.003,6,32),0,-.072,.104,rubber)
    tap.add(new T.TorusGeometry(.061,.002,6,32),0,-.072,.104,acid)
    for (const s of sides) {
      tap.box(s*.094,-.037,.047,.009,.156,.009,rubber,.004)
      screw(tap,s*.073,-.121,.094,.004)
      screw(tap,s*.073,.127,.094,.004)
    }
    for(let i=0;i<3;i++) tap.add(new T.TorusGeometry(.019+i*.01,.0024,4,16,1.791),-.013,-.075,.105,lit(0xb5e1d4),0,0,-.85)
    tap.disk(-.023,-.075,.104,.005,.005,lit(0xe9dfbd),right,0,8)
    tap.box(0,.163,.008,.118,.011,.044,lit(0x8ee294),.005)
    tap.finish()
  }
  box(.174,.826,-5.401,.348,.91,.415,metal(0x686f70),.043)
  box(.174,1.258,-5.175,.242,.112,.032,rubber,.015)
  box(.174,1.263,-5.156,.183,.023,.011,piping,.005)
  cab.label(d.fleet,.174,1.152,-5.188,.269,.044)
  for (const x of [.039,.299]) screw(cab,x,1.181,-5.193)
  for (const y of [.512,1.086,1.196]) bind(.174,y,-5.191,.308,.004)
  // Steering column and rubber boots. Only the wheel, hub and spokes rotate.
  rod(vec(-.701,.886,-5.453),vec(-.701,1.351,-5.235),.084,soft)
  for(let i=0;i<5;i++) disk(-.701,1.214+i*.021,-5.292+i*.01,.094,.016,rubber,.453)
  for(const side of sides) {
    const x=-.701+side*.249
    rod(vec(-.701,1.264,-5.299),vec(x,1.353,-5.322),.011,rubber)
    rod(vec(x,1.353,-5.322),vec(x+side*.063,1.372,-5.315),.023,soft)
    rod(vec(x+side*.056,1.37,-5.315),vec(x+side*.06,1.371,-5.315),.024,piping)
    for(let k=0;k<6;k++) disk(x+side*(.027+.004*k),1.362+k*.0012,-5.31,.0243,.002,
      k===0?steel:rubber,0,right+side*.28,18)
    disk(x+side*.067,1.373,-5.314,.019,.01,rubber,0,right+side*.28,20)
  }
  const shaft=part(parent,-.701,1.365,-5.215,-1.05)
  steeringModel(assembly(shaft),{metal,matte,lit})
  cab.finish()
  // The labels, lever and steering hub are also pointer targets.
  const buttons=[
    [switches,vec(.044,0,.102),.055,'KeyF'],
    [switches,vec(.117,0,.102),.055,'KeyG'],
    [parent,vec(-1.023,1.451,-4.915),.066,'Space'],
    [shaft,vec(0,-.03,.06),.084,'KeyH']
  ]
  return {steering:shaft,buttons}
}

// Curved glazing reflects the moving street probe, with a projection of the
// local facade atlas supplementing detail on close, oblique shopfronts.
function glazing(wear) {
  const shop = {value:null}, road = {value:0}, strength = {value:0}
  const glass = new T.MeshStandardMaterial({
    color:0x162629, roughness:.125, metalness:.28, transparent:true,
    opacity:.78, side:T.DoubleSide, depthWrite:false, envMapIntensity:.85
  })
  const clear = glass.clone()
  clear.opacity=.67
  for (const mat of [glass,clear]) {
    mat.forceSinglePass=true
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,reflectionUniforms,{shop,road,strength,film:{value:wear}})
      shader.vertexShader='varying vec3 pane; varying vec2 dustUV;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\npane=(modelMatrix*vec4(position,1.)).xyz; dustUV=vec2(position.x+position.z,position.y);')
      shader.fragmentShader='varying vec3 pane; varying vec2 dustUV; uniform float road, strength; uniform sampler2D shop,film;\n'+reflectionGLSL+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
        if (strength>.01) {
          vec3 v=normalize(vViewPosition);
          vec3 bounce=inverseTransformDirection(reflect(-v,normal),viewMatrix);
          vec2 ray=road==1.?bounce.zx:bounce.xz;
          vec2 point=road==1.?pane.zx+vec2(480.,0.):pane.xz-vec2(road==2.?600.:0.,0.);
          float dist=(16.2-sign(ray.x)*point.x)/max(.022,abs(ray.x));
          float h=pane.y+dist*bounce.y;
          float along=point.y+ray.y*dist;
          vec2 coord=vec2(.002+.496*fract(along/46.)+(road==1.?.5:0.),
            .669+.326*clamp(h/22.,0.,1.));
          float weight=(1.-smoothstep(19.,22.,h))*smoothstep(-1.,1.,h)*(1.-smoothstep(40.,86.,dist));
          vec3 block=texture2D(shop,coord,1.1).rgb*vec3(.48,.64,.72);
          float fresnel=schlick(.092,abs(dot(v,normal)));
          vec4 dust=texture2D(film,dustUV*.675);
          float water=.05*dust.b+.033*dust.a;
          vec3 live=localRadiance(pane,bounce,roughnessFactor+water);
          vec3 specular=mix(min(live,vec3(2.6)),block,.13*weight);
          outgoingLight=outgoingLight*.62 + specular*(.26+.65*fresnel)+water*vec3(.35,.39,.41);
          diffuseColor.a=clamp(diffuseColor.a+.17*fresnel+water,.38,.92);
        }
        #include <opaque_fragment>`)
    }
  }
  const setFacades=texture=>{shop.value=texture||null}
  function advanceGlazing(state) {
    road.value=state.road||0
    strength.value=state.view && shop.value ? 1 : 0
    glass.opacity=state.view?.78:.117
  }
  return {glass,clear,setFacades,advanceGlazing}
}

function projectorGlass() {
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=(uv-.5)*vec2(.556,.361);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      void main(){
        vec2 xy=vec2(abs(p.x)-.092,p.y);
        float r=length(xy);
        float hot=exp(-r*r*1950.);
        float edge=1.-smoothstep(.054,.067,r);
        float halo=exp(-r*r*137.);
        float grooves=.5+.5*cos(26.*atan(xy.y,xy.x+.0001));
        float facets=.51*grooves*exp(-abs(r-.049)*63.);
        vec3 bulb=vec3(1.,.895,.654)*(hot*12.2+facets*2.3+.54);
        vec3 tint=mix(vec3(1.46,1.24,.893),bulb,edge);
        gl_FragColor=vec4(tint,max(.884*edge,.138*halo));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
}

// The four tire contact patches stay level with the street during pitch and
// roll. Their penumbrae merge under the chassis into a wider occlusion shadow.
function contactShadow(root) {
  const mesh = new T.Mesh(new T.PlaneGeometry(5,17).rotateX(-right).translate(0,0,-1.54),
    new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`
        varying vec2 at;
        void main(){
          at=position.xz;
          vec4 world=modelMatrix*vec4(position,1.);
          world.y=.027;
          gl_Position=projectionMatrix*viewMatrix*world;
        }
      `,
      fragmentShader:`
        varying vec2 at;
        void main(){
          vec2 delta=vec2(abs(at.x)-1.03,abs(at.y-.2)-3.);
          float rubber=1.-smoothstep(.18,1.,length(delta*vec2(2.7,1.66)));
          vec2 outside=max(abs(at)-vec2(.78,5.19),0.);
          float chassis=1.-smoothstep(0.,1.06,length(outside));
          vec2 beam=vec2((abs(at.x)-.927)*1.38,(at.y+7.41)*.514);
          float pool=exp(-dot(beam,beam))*smoothstep(5.64,6.79,-at.y);
          float occlusion=.65*chassis+.36*rubber;
          gl_FragColor=vec4(mix(vec3(.003,.004,.008),vec3(.97,.816,.548),smoothstep(.0,.15,pool)),occlusion+.144*pool);
          #include <colorspace_fragment>
        }
      `
    }))
  mesh.renderOrder=-2
  root.add(mesh)
}
