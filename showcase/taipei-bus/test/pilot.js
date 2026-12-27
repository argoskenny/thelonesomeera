import {navigation} from '../src/simulation.js'
import {project,stops} from '../src/route.js'

// The test driver has no access to the simulation object. Commands go through
// the same handbrake, turn indicator, door interlocks and steering as the keys.
export function pilot(b,obstacles) {
  const keys={}, commands=[]
  if (b.done) return {keys, commands}
  const n=navigation(b)
  const turning=n.turn<10 && n.turn>-12
  if ((n.distance < 53 || n.turn<51) && b.signal!==1) commands.push('KeyE')
  if (b.arrived || n.distance<.55 && n.near && b.speed<.05) {
    const waitFront=b.boarded<n.target.board
    const waitRear=!!b.riders && (b.exited<n.target.exit || b.stop===stops.length-1)
    if (b.openF!==waitFront) commands.push('KeyF')
    if (b.openG!==waitRear) commands.push('KeyG')
    if (!b.hand) commands.push('Space')
    return {keys,commands}
  }
  if (b.hand) commands.push('Space')
  let desired=11.95
  const stopAt=(gap,lead=0) => {
    const margin=Math.max(0,gap-.16)
    desired=Math.min(desired,Math.sqrt(lead**2+4.1*margin),lead+margin*1.3)
  }
  stopAt(n.distance)
  if (n.light && n.light.color!=='green' && n.line>-.15) stopAt(n.line-.61)
  if (n.turn<48) desired=Math.min(desired,Math.sqrt(4.4**2+3.8*Math.max(0,n.turn-12)))
  const cs=Math.cos(b.yaw), sn=Math.sin(b.yaw)
  for (const v of obstacles) {
    // Yield before steering across the receiving street's pedestrian crossing.
    if (n.turn<22 && v.type==='pedestrian') {
      const p=project(b.road+1,v.x,v.z)
      // Brake as soon as a pedestrian steps off the near kerb into the crossing.
      const entering=v.speed>0 && v.walkSign===-1 && v.r===b.road+1
      if (p.s>10.4 && p.s<14.4 && p.offset>-4 && p.offset<(entering?12:10.78)) {
        stopAt(n.turn-9.4)
      }
    }
    const dx=v.x-b.x,dz=v.z-b.z
    const x=dx*cs-dz*sn
    const z=-dx*sn-dz*cs
    if (z<4 || z>54) continue
    const dot=Math.cos(b.yaw-v.yaw), lateral=Math.abs(Math.sin(b.yaw-v.yaw))
    const w=(v.width*Math.abs(dot)+v.length*lateral)/2
    const l=(v.length*Math.abs(dot)+v.width*lateral)/2
    if (Math.abs(x)>1.36+w) continue
    if (turning && z>13) continue
    const gap=z-6-l
    stopAt(gap-1.48,Math.max(0,v.speed*dot))
    if (gap<10 && v.speed<.15) keys.KeyH=true
  }
  if (desired>b.speed+.11) keys.KeyW=true
  else if (desired<b.speed-.21 || desired<.4 && b.speed>0) keys.KeyS=true
  return {keys,commands}
}
