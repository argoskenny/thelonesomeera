import * as T from 'three'
import { group, mesh, egg, lit, rod, loft, pi, vec, contact, bake, rng } from './kit.js'
import { legs, skinnedCoat } from './quadruped.js'
import { smooth, clamp } from './chase.js'
import { coat } from './coat.js'

const tau=pi*2
const chest=[.416,.177],hip=[.425,-.216]
const limbs=[
  [chest,[.264,.125],[.084,.162],[.031,.193]],
  [hip,[.287,-.141],[.134,-.266],[.031,-.222]]
]
const strides=[.656,1.04]

// Four evenly separated footfalls in a walk, diagonal pairs with a
// suspension phase in a running trot. A planted paw travels at road speed.
export function pawStep(distance,front,side,running,amount=1){
  const stride=strides[+running],stance=running?.395:.603
  const lag=front?(running?.49:.205):0
  const t=((distance/stride-lag+(side>0?.5:0))%1+1)%1
  const u=clamp((t-stance)/(1-stance))
  const reach=(stance*.5-t+smooth(u))*stride*amount
  const lift=Math.sin(pi*u)**2*amount
  const flex=lift*(1+.58*Math.cos(pi*u))
  return {reach,y:lift*(running?.103:.055),flex}
}

function face(root){
  const detail=group(root),dark=0x20191a
  // Triangular pinnae with a hollow, dark inner fold.
  const ears=[]
  for(const s of [-1,1]){
    const ear=group(root,s*.064,.088,-.001)
    ear.rotation.z=-s*.206
    ear.rotation.y=s*.42
    const shape=loft([[-.019,.039,.029],[.009,.046,.024],[.045,.038,.022,-.004],
      [.084,.021,.015,-.006],[.114,.004,.004,.002],[.117,.001,.001,.002]],28,
      (v,t,u)=>{v.z-=Math.max(0,Math.cos(t))**3*.024*Math.sin(pi*u)})
    const color=[],pos=shape.attributes.position
    for(let i=0;i<pos.count;i++){
      const t=i%29/28*tau,y=pos.getY(i)
      const c=new T.Color(0x955b33).lerp(new T.Color(0x2b211c),smooth((y-.05)*16))
      c.lerp(new T.Color(0x45251d),smooth((Math.cos(t)-.28)*3)*smooth((.113-y)*20))
      color.push(c.r,c.g,c.b)
    }
    shape.setAttribute('color',new T.Float32BufferAttribute(color,3))
    const mat=lit(0xffffff,.88)
    mat.vertexColors=true
    mesh(ear,shape,mat)
    ears.push(ear)
    egg(detail,dark,s*.054,.052,.12,.016,.012,.011).rotation.y=.59*s
    egg(detail,0x754322,s*.058,.052,.126,.008,.009,.007)
    egg(detail,0x0f0c0d,s*.059,.052,.129,.006,.008,.005)
    egg(detail,0xfff7df,s*.059,.056,.133,.002)
    rod(detail,0x2a1b15,[s*.043,.059,.127],[s*.07,.063,.11],.0029)
    egg(detail,dark,s*.012,.035,.231,.008,.005,.008)
    for(let i=0;i<3;i++)egg(detail,0x362724,s*.042,.007+i*.006,.188-.009*i,.0029)
  }
  egg(detail,0x151416,0,.031,.221,.032,.019,.021)
  egg(detail,0x181316,0,-.015,.154,.041,.013,.069).rotation.x=.126
  bake(detail,lit(0xffffff,.41))
  const tongue=group(root,0,-.024,.181)
  egg(tongue,0xae535a,0,-.008,.029,.021,.008,.045).rotation.x=.26
  egg(tongue,0xbe6169,0,-.024,.062,.018,.019,.009).rotation.x=-.34
  return (clock,beat,pace)=>{
    tongue.rotation.x=.09*Math.sin(beat*2)+.07*Math.sin(11*clock)
    for(const [i,ear] of ears.entries())ear.rotation.x=.018+.081*pace*Math.cos(2*beat+.34*i)+.049*Math.sin(clock*4+i*3)
  }
}

function brush(parent){
  const count=31,sides=18,r=rng(817),colors=[],radius=[]
  const rows=Array.from({length:count+1},(_,i)=>[i/count,1,1])
  const g=loft(rows,sides),p=g.attributes.position
  const gold=new T.Color(0xa76c39),tip=new T.Color(0x412b22)
  for(let i=0;i<p.count;i++){
    const u=Math.floor(i/(sides+1))/count
    radius.push((.038-.0378*u**2.72)*(.936+.119*r()))
    const color=gold.clone().lerp(tip,smooth((u-.18)/.73)).multiplyScalar(.72+.52*r())
    colors.push(color.r,color.g,color.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const fur=lit(0xffffff,.87)
  fur.vertexColors=true
  const tail=mesh(parent,g,fur,0,.032,-.055)
  tail.frustumCulled=false
  return (time,beat,running,pace)=>{
    let x=0,y=0,z=0
    for(let i=0;i<=count;i++){
      const u=i/count
      const pitch=(running?.06+.31*u:.205+1.48*u)+.158*Math.sin(3.3*time-2*u)+.109*pace*Math.cos(beat*2-2.8*u)
      const yaw=.42*Math.sin(time*4.6-1.95*u)
      const c=Math.cos(pitch),s=Math.sin(pitch),a=Math.sin(yaw),b=Math.cos(yaw)
      for(let j=0;j<=sides;j++){
        const k=i*(sides+1)+j,angle=tau*j/sides
        const h=radius[k]*Math.sin(angle),v=radius[k]*Math.cos(angle)
        p.setXYZ(k,x+h*b-v*a*s,y+v*c,z+h*a+v*s*b)
      }
      x-=.013*c*a
      y+=.013*s
      z-=.013*c*b
    }
    p.needsUpdate=true
    g.computeVertexNormals()
  }
}

export function dog(parent,leashed){
  const rest=[hip,chest,[.565,.305],...limbs[0],...limbs[0],...limbs[1],...limbs[1]]
  const bones=skinnedCoat(parent,coat(),rest)
  const wag=brush(bones[0]),expression=face(bones[2])
  const collar=group(bones[1],0,.101,.066)
  if(leashed){
    collar.rotation.x=-.919
    for(const z of [-.012,0,.012]){
      const band=mesh(collar,new T.TorusGeometry(.097,z===0?.012:.008,8,40),z===0?0xa82114:0x812215,0,0,z)
      band.scale.y=1.12
    }
    mesh(collar,new T.TorusGeometry(.019,.004,6,20),0xbebbbb,0,.126,.008).rotation.y=pi/2
    egg(collar,0xe5ac46,0,-.134,.003,.016,.02,.005)
  }
  const eyelet=group(collar,0,.141,.009)
  contact(parent,0,.03,.78,1.61)
  const running=!leashed
  const ring=vec()
  return (metres,time,pace=1)=>{
    const beat=metres/strides[+running]*tau
    const breath=.002*Math.sin(time*5.1)
    for(let j=0;j<2;j++){
      const front=j===0,base=front?chest:hip
      const shift=running?.23:j*.41
      const lift=pace*((running?.022:.009)*Math.cos(beat*2+shift+.64)-(running?.021:.012))
      const bone=bones[front?1:0]
      bone.position.y=base[0]+lift+breath
      bone.rotation.set(.03*pace*Math.sin(2*beat+shift),.041*pace*Math.cos(beat+3*j),.034*pace*Math.sin(beat+2*j))
      for(let i=0;i<2;i++){
        const step=pawStep(metres,front,i?1:-1,running,pace)
        legs(bones,3+8*j+4*i,limbs[j],lift+breath-.009*(step.reach/.2)**2,
          step.reach*(front?.28:.196),step,front)
      }
    }
    bones[2].position.y=.565+breath+pace*((running?-.036:0)+.011*Math.cos(beat*2+.18))
    bones[2].rotation.x=.07+.047*pace*Math.sin(beat*2)+.036*Math.cos(time*2)
    bones[2].rotation.y=.103*Math.sin(time*2.3)+.039*pace*Math.cos(beat)
    wag(time,beat,running,pace)
    expression(time,beat,pace)
    return parent.worldToLocal(eyelet.getWorldPosition(ring))
  }
}
