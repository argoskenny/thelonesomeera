// Retargeted, distance-driven CMU strides. Sample in metres of travel so a
// queue that slows to a stop cannot continue marching in place.
import {steps} from './steps.js'
import {MathUtils} from 'three'
const {lerp,smoothstep}=MathUtils
export function strideSample(out,phase,slow) {
  const size=steps[0].length
  const f=(phase-Math.floor(phase))*size
  const i=Math.floor(f),u=f-i
  for(let n=0;n<2;n++) {
    const clip=steps[n]
    const a=clip[(i+size-1)%size],b=clip[i],c=clip[(i+1)%size],d=clip[(i+2)%size]
    for(let j=0;j<out.length;j++) {
      const y=b[j]+.5*u*(c[j]-a[j]+u*(2*a[j]-5*b[j]+4*c[j]-d[j]+u*(3*(b[j]-c[j])+d[j]-a[j])))
      out[j]=n?lerp(out[j],y*.0001,slow):y*.0001
    }
  }
}

// Door track in the direction of travel. Keep the support foot on its
// respective surface until the other foot has cleared the sill. Different
// curves for ascent and descent keep the toe above the step on the way down.
export function stairFoot(out,progress,index,up) {
  const lead=index===0, a=lead?-.64:-.055, b=lead?-.072:.575
  const u=MathUtils.clamp((progress-a)/(b-a),0,1)
  const flight=Math.sin(Math.PI*u)
  const front=lead?lerp(-.823,.247,smoothstep(u,0,1)):lerp(-.293,.728,smoothstep(u,0,1))
  const raised=up?smoothstep(u,.03,.54):1-smoothstep(u,.56,.99)
  const hip=up?smoothstep(progress,-.37,.165):1-smoothstep(progress,-.085,.361)
  out.forward=front-progress
  out.height=.252*(raised-hip)+flight*(lead?.122:.146)
  out.pitch=flight*(.41-.61*u)
  out.mix=smoothstep(progress,lead?-.95:-.77,lead?-.63:-.51)*
    (1-smoothstep(progress,lead?.34:.6,lead?.66:.9))
  return out
}
