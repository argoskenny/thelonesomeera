// The housing, NFC coil and contact pose share the same mounting frame.
import {Vector3,Quaternion,Euler,Matrix4,MathUtils} from 'three'

const vec=(...p)=>new Vector3(...p)
export const readerHeight=1.429,readerPitch=-.254
const Y=vec(0,1,0),Z=vec(0,0,1)
export const wristOnCard=vec(.143,-.004,.028)
function reader(x,z,yaw,roll,rear) {
  const axis=new Quaternion().setFromEuler(new Euler(readerPitch,yaw,0,'YXZ'))
  // Keep room for the supporting fingertips between the card and the glass.
  const pad=vec(0,-.072,rear?.147:.136).applyQuaternion(axis).add(vec(x,readerHeight,z))
  const rotation=axis.multiply(new Quaternion().setFromAxisAngle(Z,roll))
  if(rear)rotation.multiply(new Quaternion().setFromAxisAngle(vec(1,0,0),Math.PI))
  return {x,z,yaw,pad,rear,rotation}
}
export const frontReader=reader(.188,-5.372,-.74,.41,false)
export const rearReader=reader(.936,1.093,-1.46,2.76,true)
const sizes=[.94,1.03,.93,1.055,.92,1.04,1]
export const handScale=id=>sizes[id]??1
const local=new Quaternion(),contact=new Quaternion()
const elbow=vec(),up=vec(),normal=vec(),matrix=new Matrix4()
const dest=vec(),across=vec(),wrist=vec()

// Work in the passenger's own forward (+Z) frame. Moving the wrist towards
// the pad, rather than moving the card independently, keeps both fingers
// on the edge. The arc lifts the fingers clear before the turn away.
export function fareTarget(target,shoulder,reader,position,yaw,prepare,tap,scale) {
  const rear=reader.rear
  local.setFromAxisAngle(Y,-yaw-Math.PI)
  contact.multiplyQuaternions(local,reader.rotation)
  dest.copy(reader.pad).sub(position).applyQuaternion(local)
  dest.add(across.copy(wristOnCard).multiplyScalar(scale).applyQuaternion(contact))
  const lift=Math.sin(Math.PI*prepare)
  target.lerp(wrist.set(shoulder.x-(rear?.067:.045),shoulder.y-.238,shoulder.z+(rear?.114:.222)),prepare)
  target.z+=.054*lift
  target.x-=.026*lift
  const arc=Math.sin(tap*Math.PI)
  target.lerp(dest,tap)
  target.x+=arc*(rear?-.026:.015)
  target.y+=arc*.027
  target.z-=arc*(rear?.061:.016)
}

// The relaxed palm faces the thigh. Rotate the grip, not the entire
// forearm, as the passenger presents the flat side to the reader.
export function poseGrip(card,forearm,reach,origin,distance,scale,prepare,tap,reader) {
  wrist.copy(origin).addScaledVector(reach,distance)
  elbow.copy(forearm).negate()
  normal.set(1,.06,.16)
  up.crossVectors(normal,elbow).normalize()
  normal.crossVectors(elbow,up)
  card.quaternion.setFromRotationMatrix(matrix.makeBasis(elbow,up,normal))
  if(reader)card.quaternion.slerp(contact,MathUtils.smoothstep(.34*prepare+.66*tap,0,1))
  card.position.copy(wrist).sub(across.copy(wristOnCard).multiplyScalar(scale).applyQuaternion(card.quaternion))
  card.scale.setScalar(scale)
  card.userData.flex(elbow.applyQuaternion(local.copy(card.quaternion).invert()),prepare,tap)
}
