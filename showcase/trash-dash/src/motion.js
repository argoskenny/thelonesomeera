import { clamp, smooth, cadence } from './chase.js'

const tau=Math.PI*2
// One stride from mid-stance back to the same foot. During stance the foot
// travels backwards in runner space at road speed. During recovery, flex
// the knee first, then reach forward and land underneath the moving hip.
// Phase in radians, ankle z, ankle height, pitch, derivative of z.
const knots=[
  [0,0,.109,0,.6],
  [.30,.18,.118,-.05,.6],
  [.63,.369,.221,-.64,.52],
  [1.19,.57,.49,-1.18,.15],
  [1.85,.492,.696,-1.47,-.31],
  [2.57,.214,.632,-1.14,-.38],
  [3.25,-.038,.508,-.76,-.38],
  [4.03,-.343,.376,-.34,-.36],
  [4.84,-.528,.216,.014,0],
  [5.36,-.461,.139,.17,.3],
  [tau-.43,-.258,.114,.056,.6],
  [tau,0,.109,0,.6]
]
export function footfall(phase,speed) {
  const t=(phase%tau+tau)%tau
  let i=1
  while(i<knots.length-1 && knots[i][0]<t)i++
  const a=knots[i-1],b=knots[i], span=b[0]-a[0], u=(t-a[0])/span
  const v=smooth(u)
  const travel=clamp(speed/cadence(speed),.35,.81)
  const drive=clamp((speed-7)/3.7)
  const stance=1-smooth((Math.min(t,tau-t)-.3)/.84)
  const z=a[1]+(b[1]-a[1])*v+u*(1-u)*span*((1-u)*a[4]-u*b[4])
  const pitch=a[3]+(b[3]-a[3])*v
  const lift=a[2]+(b[2]-a[2])*v+.059*drive*(1-stance)
  const floor=.108*Math.cos(pitch)+Math.max(-.21*Math.sin(pitch),.081*Math.sin(pitch))
  return {z:z*(1+.055*drive+(travel/.6-1-.055*drive)*stance),y:Math.max(lift,floor),pitch}
}

export function solveLeg(drop,z,thigh=.416,calf=.4) {
  // Gradually take up the last few centimetres of extension to avoid a
  // snap into a straight knee at the end of the swing.
  const distance=Math.max(Math.hypot(drop,z),Math.abs(thigh-calf)+.001)
  const soft=thigh+calf-.031
  const reach=distance<soft?distance:soft+.03*(1-Math.exp((soft-distance)/.03))
  const knee=Math.acos((reach*reach-thigh*thigh-calf*calf)/(2*thigh*calf))
  const hip=Math.atan2(-z,drop)+Math.atan2(calf*Math.sin(knee),thigh+calf*Math.cos(knee))
  return {hip,knee}
}

// A damped compound pendulum. Use changes of grip velocity as impulses:
// even if the arm stops, the load keeps moving. Split integration steps so
// a slow frame cannot inject extra energy. Angle x points down the road.
export function loadMotion(side) {
  const length=side===1?.414:.457
  let x=0,z=0,vx=0,vz=0,elong=0,vy=0,previous
  return (grip,dt,reset=false)=>{
    if(reset||!previous){
      previous={...grip,dx:0,dy:0,dz:0}
      x=z=vx=vz=elong=vy=0
    }
    if(dt>0){
      const dx=clamp((grip.x-previous.x)/dt+grip.lateral*.25,-5.5,5.5)
      const dz=clamp((grip.z-previous.z)/dt-grip.speed*.24,-6,6)
      const dy=clamp((grip.y-previous.y)/dt,-4,4)
      if(!previous.ready){
        previous.dx=dx;previous.dz=dz;previous.dy=dy
      }
      const forward=clamp(dz-previous.dz,-3,3)
      const cross=clamp(dx-previous.dx,-3,3)
      const vertical=clamp(dy-previous.dy,-3,3)
      previous={...grip,dx,dy,dz,ready:true}
      vx+=(forward*Math.cos(x)-vertical*Math.sin(x))*.68/length
      vz-=(cross*Math.cos(z)+vertical*Math.sin(z))*.56/length
      vy+=vertical*.44
      for(let remaining=dt;remaining>0;remaining-=1/120){
        const step=Math.min(remaining,1/120)
        vx-=(9.81/length*Math.sin(x)+3.85*vx)*step
        vz-=(9.81/length*Math.sin(z)+4.62*vz)*step
        x=clamp(x+vx*step,-.96,.96)
        z=clamp(z+vz*step,-.65,.65)
        vy+=((vx*vx+vz*vz)*.43-elong*186-13*vy)*step
        elong=clamp(elong+vy*step,-.086,.115)
      }
    }
    return {x,z,elong,twist:vx*.046+vz*.033}
  }
}
