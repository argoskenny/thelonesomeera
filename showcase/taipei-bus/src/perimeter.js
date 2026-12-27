import {Box3,Vector3,Ray} from 'three'

// The chase camera can orbit thirty metres away, well past the arcade.
// Use the individual lots, not the large sector bounds spanning the road.
export function createStreetCamera() {
  const lots=[],ray=new Ray(),hit=new Vector3()
  let previous=Infinity
  function add(frame,width,height,depth,front=1,offset=0,base=0) {
    const {x,z,sn,cs}=frame
    const mid=(front-depth)*.5
    const u=x+cs*offset+sn*mid,v=z-sn*offset+cs*mid
    const w=(Math.abs(cs)*width+Math.abs(sn)*(front+depth))*.5+.34
    const d=(Math.abs(sn)*width+Math.abs(cs)*(front+depth))*.5+.34
    lots.push(new Box3(new Vector3(u-w,base-.25,v-d),new Vector3(u+w,height+.58,v+d)))
  }
  function retract(target,eye,dt,reset) {
    ray.origin.copy(target)
    ray.direction.subVectors(eye,target)
    const distance=ray.direction.length()
    ray.direction.normalize()
    let limit=Infinity
    for(const lot of lots) {
      if(!ray.intersectBox(lot,hit))continue
      limit=Math.min(limit,hit.distanceTo(target))
    }
    // Inward travel must be immediate to prevent seeing through the wall.
    // Ease back out only when the line of sight opens. Never change zoom.
    if(!reset && previous<distance && limit>previous) {
      limit=Math.min(limit,previous+(distance-previous)*(1-Math.exp(-dt*9)))
      if(distance-limit<.015)limit=distance
    }
    previous=limit<distance ? limit : Infinity
    if(limit>=distance)return 1
    ray.at(limit,eye)
    return Math.max(1,Math.min(1.92,Math.min(distance,11.8)/limit))
  }
  return {add,retract}
}
