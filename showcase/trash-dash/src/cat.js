import * as T from 'three'
import { clamp, smooth } from './chase.js'
import { furGeometry, sculpt } from './coat.js'
import { coatMaterial, legs, skinnedCoat } from './quadruped.js'
import { pi, mesh, loft, egg, group, lit, bake, contact, vec, rng } from './kit.js'

const tau=2*pi
const hips=[.247,-.139],chest=[.237,.122],neck=[.273,.21],spine=[.239,-.009]
const fore=[chest,[.147,.091],[.052,.124],[.019,.15]]
const hind=[hips,[.161,-.091],[.085,-.17],[.019,-.147]]
const rest=[hips,chest,neck,spine,...fore,...fore,...hind,...hind]
const stride=.782

function feline(m){
  // Rump, lumbar arch, tapered ribs and low neck.
  m(0,.243,-.145,.068,.076,.088)
  m(0,.242,-.065,.061,.061,.113,.06,.027)
  m(0,.231,.038,.068,.076,.139,.029,.026)
  m(0,.224,.119,.064,.081,.072,-.17,.021)
  m(0,.259,.162,.054,.089,.055,.88,.018)
  m(0,.276,.2,.05,.07,.049,1.04,.016)
  // Broad cheekbones, short stop, whisker pads and chin.
  m(0,.295,.236,.065,.065,.071,-.08,.015)
  m(0,.302,.266,.054,.052,.047,.18,.013)
  m(0,.278,.299,.018,.024,.027,.15,.009)
  m(0,.251,.291,.027,.018,.029,.1,.008)
  for(const s of [-1,1]){
    m(s*.037,.275,.267,.028,.031,.037,.23,.01)
    m(s*.014,.264,.305,.021,.017,.024,0,.007)
    const x=.044*s
    // Mobile shoulder blade, elbow, carpus and metacarpals.
    m(x,.238,.117,.029,.071,.05,.22,.015)
    m(x,.189,.107,.025,.066,.028,.334,.011)
    m(x,.142,.095,.019,.034,.021,-.067,.007)
    m(x,.102,.109,.015,.061,.017,-.326,.007)
    m(x,.061,.122,.013,.038,.014,-.22,.006)
    m(x,.039,.133,.014,.027,.015,-.61,.005)
    // Thigh, stifle, lower leg, hock and long metatarsals.
    m(x,.221,-.134,.034,.074,.062,0,.013)
    m(x,.193,-.111,.031,.069,.044,-.57,.012)
    m(x,.158,-.093,.022,.036,.026,-.14,.009)
    m(x,.128,-.129,.02,.059,.022,.807,.009)
    m(x,.102,-.155,.014,.039,.015,.694,.006)
    m(x,.083,-.17,.014,.02,.015,0,.004)
    m(x,.052,-.158,.012,.042,.012,-.333,.005)
    for(const z of [.15,-.147]){
      m(x,.02,z,.021,.018,.026,-.31,.005)
      for(let i=0;i<4;i++){
        const k=i-1.5
        m(x+k*.0096,.011,z+.017-.003*k*k,.0075,.01,.014,.12,.002)
      }
    }
  }
}

const honey=new T.Color(0xd79a57),ginger=new T.Color(0xb7692e),cocoa=new T.Color(0x69381e)
const white=new T.Color(0xf3e6d3),color=new T.Color()
function tabby(px,y,z,r){
  const x=Math.abs(px),grain=(r()-.5)*.006
  const face=smooth((z-.172)/.056)
  const side=smooth((y-.136)/.062)
  const flow=1.35*Math.sin(36*y+11*z)+1.84*Math.cos(22*z)+.56*Math.sin(63*y-33*z)
  const flank=Math.cos(z*164+flow+grain*123)*(.84+.25*Math.sin(57*z+40*y))
  const brow=Math.cos(x*242+Math.sin(y*67)*.82)
  const cheek=Math.cos(195*y+74*z+.31*Math.cos(98*z))
  const stripe=face?brow*smooth((y-.302)/.023)+cheek*smooth((x-.037)/.023):flank
  color.copy(honey).lerp(ginger,.16+.83*smooth((y-.177)/.122))
  color.lerp(cocoa,smooth((stripe-.26)*1.65)*side*(.41+r()*.28))
  color.lerp(cocoa,.63*smooth((.039-x)/.031)*smooth((y-.275)/.028)*(1-face))
  if(y<.152)color.lerp(cocoa,.53*smooth((Math.sin(y*179+12*z)-.27)*1.7))
  const cuffs=smooth((.078+grain+.012*Math.sin(z*11)-y)/.025)
  const underside=smooth((.206+z*.11-x*.47+grain-y)/.041)
  const blaze=smooth((.031+.65*(.277-y)-x+grain)/.014)*smooth((z-.272)/.024)
  const throat=smooth((z-.088-x*1.62+grain)/.06)*smooth((.277-y)/.032)
  const mask=Math.max(underside*side,cuffs,blaze,throat)
  color.lerp(white,mask)
  const eye=((x-.026)/.021)**2+((y-.299)/.014)**2+((z-.306)/.025)**2
  color.lerp(cocoa,smooth(1.6-eye))
  return color.multiplyScalar((.79+.32*r())*(.62+.38*smooth(x/.03+y/.17)))
}

// The lumbar joint arching between the pelvis and shoulders lets the
// hind paws swing underneath the abdomen during the gathered flight.
function weights(x,y,z,ids,w){
  const front=z>0
  const blend=smooth(Math.abs(z)/.147)
  const head=smooth((z-.153+.39*(y-.24))/.075)
  if(head>0){
    ids.push(1,2,3,0)
    w.push(blend*(1-head),head,(1-blend)*(1-head),0)
    return
  }
  const top=smooth((.226+.046*smooth(Math.abs(x)/.054)-y)/.108)
  const side=smooth(Math.abs(x)/.042)*smooth(((front?.063:.084)-Math.abs(z-(front?.107:-.121)))/.05)
  const limb=top*(1-(1-side)*smooth((y-.124)/.071))
  const knee=front?.147:.161,hock=front?.052:.085
  let joint=4+(front?0:8)+(x>0?4:0),u=smooth((knee+.034-y)/.077)
  if(y<.034){joint+=2;u=smooth((.034-y)/.014)}
  else if(y<hock+.026){joint++;u=smooth((hock+.02-y)/.04)}
  ids.push(3,front?1:0,joint,joint+1)
  w.push((1-blend)*(1-limb),blend*(1-limb),limb*(1-u),limb*u)
}

function features(root){
  const parts=group(root),ears=[]
  for(const sign of [-1,1]){
    const ear=group(root,sign*.042,.064,.017)
    ear.rotation.z=-sign*.32
    ear.rotation.y=sign*.49
    const geometry=loft([[-.014,.031,.017],[.006,.03,.014],[.031,.021,.012,-.004],
      [.053,.009,.006,-.009],[.062,.002,.002,-.011],[.063,.0004,.0004,-.011]],26,
      (v,t,u)=>{v.z-=Math.max(0,Math.cos(t))**2*.017*Math.sin(pi*u)})
    const colors=[],p=geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const y=p.getY(i),theta=i%27/26*tau
      color.copy(ginger).lerp(cocoa,smooth((y-.018)/.041))
      color.lerp(new T.Color(0x884b3e),smooth((Math.cos(theta)-.39)*3)*smooth((.058-y)*70))
      color.lerp(white,.42*smooth((Math.cos(theta)-.66)*4)*smooth((.028-y)*38))
      color.multiplyScalar(.85+.15*Math.cos(theta*5+y*110))
      colors.push(color.r,color.g,color.b)
    }
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const pinna=lit(0xffffff,.89)
    pinna.vertexColors=true
    mesh(ear,geometry,pinna)
    ears.push(ear)
    const socket=group(parts,sign*.026,.026,.090)
    socket.rotation.y=sign*.439
    socket.rotation.z=sign*.14
    egg(socket,0x342019,0,0,0,.014,.0098,.007)
    egg(socket,0x898f43,0,0,.002,.0116,.0085,.0064)
    egg(socket,0x12100e,0,0,.005,.0059,.007,.0045)
    egg(socket,0xf6f6ed,-.003,.003,.009,.0016)
    for(let i=0;i<4;i++){
      const a=vec(.023*sign,-.009+i*.003,.113)
      const b=vec(.056*sign,-.006+i*.006,.131)
      const c=vec((.086+.007*i)*sign,-.027+i*.011,.119-.008*i)
      mesh(parts,new T.TubeGeometry(new T.QuadraticBezierCurve3(a,b,c),9,.00047,4),0xede0c7)
      egg(parts,0x694535,sign*(.015+i*.003),-.008+i*.002,.116-i*.002,.0011)
    }
    const mouth=new T.QuadraticBezierCurve3(vec(0,-.013,.116),vec(sign*.011,-.026,.112),vec(.024*sign,-.016,.104))
    mesh(parts,new T.TubeGeometry(mouth,8,.0011,4),0x503222)
  }
  mesh(parts,loft([[-.004,.002,.002],[.002,.01,.006],[.006,.008,.004]],12),0x8e443a,0,.002,.116)
  bake(parts,lit(0xffffff,.52))
  return (beat,time,pace)=>{
    ears.forEach((ear,i)=>{ear.rotation.x=-.16-pace*(.31+.063*Math.sin(beat+i*.52))+.065*Math.cos(time*4+i)})
  }
}

function tail(parent){
  const rows=36,sides=14,r=rng(47)
  const shape=loft(Array.from({length:rows+1},(_,i)=>[i/rows,1,1]),sides)
  const p=shape.attributes.position,colors=[],radii=[]
  for(let j=0;j<p.count;j++){
    const t=Math.floor(j/(sides+1))/rows
    const radius=(.021-.006*t-.0148*t**16)*(.943+.114*r())
    radii.push(j%(sides+1)===sides?radii[j-sides]:radius)
    color.copy(ginger).lerp(cocoa,.79*smooth(.48+Math.cos(46*t))).lerp(white,smooth((t-.894)*26))
    colors.push(color.r,color.g,color.b)
  }
  shape.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  mesh(parent,shape,coatMaterial(true),0,.011,-.054).frustumCulled=false
  return (beat,time,pace)=>{
    let x=0,y=0,z=0
    for(let i=0;i<=rows;i++){
      const u=i/rows
      const pitch=.49-.89*Math.sin(3.42*u)+.51*(1-pace)+.2*pace*Math.sin(beat-4*u)
      const yaw=.18*Math.cos(4*time-2.6*u)+.14*pace*Math.sin(beat-4.2*u)
      const c=Math.cos(pitch),s=Math.sin(pitch),a=Math.sin(yaw),b=Math.cos(yaw)
      for(let j=0;j<=sides;j++){
        const k=i*(sides+1)+j,angle=tau*j/sides
        const h=radii[k]*Math.sin(angle),v=radii[k]*Math.cos(angle)
        p.setXYZ(k,x+h*b-v*a*s,y+v*c,z+h*a+v*s*b)
      }
      x-=.009*c*a
      y+=.009*s
      z-=.009*c*b
    }
    p.needsUpdate=true
    shape.computeVertexNormals()
  }
}

// Stagger both pairs, hind pair first. The support phase cancels travel
// exactly, followed by toe flexion and a forward reach before landing.
export function bound(metres,front,left,pace=1){
  const offset=(front?.48:0)+(left?.108:0)
  const t=((metres/stride-offset)%1+1)%1
  const stance=front?.232:.207
  const u=clamp((t-stance)/(1-stance))
  const arc=Math.sin(pi*u)**1.52*pace
  return {
    reach:(stance*.5-t+smooth(u))*stride*pace,
    y:arc*(front?.083:.073),
    flex:arc*(1+.63*Math.cos(pi*u))
  }
}

let fur
export function cat(root){
  fur??=furGeometry(sculpt(feline,.0048,43,90,139),weights,tabby,.68,.294)
  const bones=skinnedCoat(root,fur,rest)
  const look=features(bones[2]),sweep=tail(bones[0])
  contact(root,0,0,.56,1.04).position.y=.003
  return (metres,time,pace=1)=>{
    const beat=metres*tau/stride
    const arch=Math.cos(beat+.46)*pace
    const breath=.001*Math.sin(time*4)
    const headLift=.010*Math.cos(beat-2.33)*pace
    for(let j=0;j<2;j++){
      const front=j===0,base=front?chest:hips
      const lift=breath+pace*(.013*Math.cos(beat+(front?-1.11:2.03))-.021)
      const shift=(front?-.023:.029)*arch
      const bone=bones[front?1:0]
      bone.position.set(0,base[0]+lift,base[1]+shift)
      bone.rotation.set(arch*(front?.177:-.207),.044*pace*Math.sin(beat+3*j),0)
      for(let i=0;i<2;i++){
        const step=bound(metres,front,i===1,pace)
        legs(bones,4+8*j+4*i,front?fore:hind,lift,shift+.28*step.reach,step,front,.64)
      }
    }
    bones[3].position.y=spine[0]+.021*arch+breath
    bones[2].position.set(0,neck[0]-.029*pace+headLift+breath,neck[1]-.02*arch+.018*pace)
    bones[2].rotation.set(.087+.037*pace*Math.sin(beat),.21*(1-pace)*Math.sin(2.7*time),0)
    look(beat,time,pace)
    sweep(beat,time,pace)
  }
}
