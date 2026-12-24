import * as T from 'three'
import { bake, contact, egg, flat, glow, group, lit, loft, mesh, pi, rod, vec } from './kit.js'
import { character, grippingHands, socket } from './pedestrian.js'

// Separate the running gear from the parked model. Keep the stationary
// calipers and mudguards on the fork and remove the deployed side stand.
function chassis(root,source,color){
  const mount=group(root)
  const centers=[.718,-.592]
  const wheels=centers.map(z=>group(root,0,.266,z))
  source.updateWorldMatrix(true,true)
  source.traverse(o=>{
    if(!o.isMesh||/^(Side_stand|Mirror_.*(stalk|bolt))/.test(o.name))return
    const part=new T.Mesh(o.geometry,o.material)
    const axle=/^(FRONT|REAR)_/.test(o.name)&&/tire|rim|spoke|wheel_hub|brake_disc/.test(o.name)
    const parent=axle?wheels[o.name.startsWith('FRONT')?0:1]:mount
    o.matrixWorld.decompose(part.position,part.quaternion,part.scale)
    part.position.sub(parent.position)
    parent.add(part)
  })
  for(const s of [-1,1]){
    rod(mount,0x191c20,[s*.131,1.214,.461],[s*.179,1.31,.392],.014)
    rod(mount,0x242630,[s*.179,1.31,.392],[s*.279,1.448,.326],.012)
    rod(mount,0x454649,[s*.131,1.207,.487],[s*.359,1.184,.38],.008)
  }
  for(const wheel of wheels)bake(wheel,lit(0xffffff,.56,.17))
  bake(mount,lit(0xffffff,.32,.31),o=>/^0[12]/.test(o.material.name)?new T.Color(color):null)
  return wheels
}

function helmet(head,paint){
  const shell=socket(head)
  const hat=group(shell,.006,.009,.029)
  const enamel=lit(paint,.235,.29),rubber=lit(0x191a20,.62)
  // Three-quarter shell, swept up over the brow, low over the ears.
  const dome=loft([[0,.129,.145],[.012,.136,.149],[.035,.138,.151],
    [.093,.132,.147],[.134,.122,.135],[.178,.1,.109],[.208,.061,.068],[.222,.002,.002]],52,
    (p,t,v)=>{p.y+=Math.max(0,Math.cos(t)*1.57-.49)*.135*(1-v)**1.4})
  const cap=mesh(hat,dome,enamel,0,.038,-.013)
  cap.material.side=T.DoubleSide
  const edge=dome.attributes.position
  const points=Array.from({length:52},(_,i)=>vec().fromBufferAttribute(edge,i).add(cap.position))
  mesh(hat,new T.TubeGeometry(new T.CatmullRomCurve3(points,true),56,.007,6,true),rubber)
  const visor=mesh(hat,new T.SphereGeometry(.158,36,12,-1.02+pi/2,2.04,1.12,.831),
    new T.MeshPhysicalMaterial({color:0x8cb4ce,transparent:true,opacity:.34,roughness:.102,side:T.DoubleSide,depthWrite:false}),0,.107,-.005)
  visor.scale.set(.956,.96,1.048)
  for(const side of [-1,1]){
    egg(hat,rubber,.128*side,.139,.031,.016,.021,.021)
    rod(hat,rubber,[side*.096,.067,.032],[side*.059,.004,.072],.009)
    egg(hat,rubber,.108*side,.068,.009,.023,.045,.057)
  }
  rod(hat,rubber,[-.06,.004,.072],[.06,.004,.072],.009)
}

export function motorist(parent,a,oncoming){
  const body=group(parent)
  const wheels=chassis(body,a.bike.scene,oncoming?0xe1dbcb:0x9b1920)
  const rig=character(body,a.rider)
  rig.actor.traverse(o=>{
    if(!o.isSkinnedMesh)return
    o.material=o.material.clone()
    o.material.color.setHex(oncoming?0xa8bab5:0xb3c0db)
  })
  const hands=grippingHands(rig,[1,-1],true)
  helmet(rig.skull,oncoming?0xc8c9c6:0xc21d12)
  // Coordinates taken from the two rubber grips, saddle and footboard.
  // The imported bicycle pedal animation is not used on a scooter.
  rig.actor.position.set(.007,.131,-.234)

  for(const [i,side] of rig.sides.entries()){
    hands[i].position.set(side.sign*.292-.007,1.199-.131,.395+.234)
    hands[i].rotation.y=.133*side.sign
  }
  const lamp=egg(body,flat(0xffecd4,2.6),0,1.224,.675,.081,.047,.012)
  glow(body,0xffe7bd,0,1.225,.698,.68,.51,1.07)
  contact(parent,0,0,1.51,2.87)
  return (t,d,o,gap,p)=>{
    const travel=oncoming?o.s-p.s:-o.dir*p.x
    const bump=.004*Math.sin(travel*7)
    for(const wheel of wheels)wheel.rotation.x=travel/.266
    body.rotation.z=oncoming?.073*Math.sin(p.turn):.032*Math.sin(travel*1.83)
    lamp.material.color.set(0xffefd4).multiplyScalar(2.45+.11*Math.sin(t*7))
    rig.pose(0,bump,0,0,0,.368+.008*Math.sin(t*3),0,.056,.041*Math.sin(t*2))
    for(const [i,side] of rig.sides.entries()){
      const {x,y,z}=hands[i].position
      rig.grasp(side,x,y+.014,z-.069,.54)
      rig.leg(side,side.sign*.158-.007,.346,.28,.046,.394)
    }
  }
}
