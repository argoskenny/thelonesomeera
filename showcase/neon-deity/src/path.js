// One clock moves the lens, geometry, harmony and titles. Target changes
// only retarget the guide point. Two inertial followers preserve momentum
// and acceleration on a scroll reversal or a jump across several chapters.
import * as T from 'three'
const {clamp,smoothstep}=T.MathUtils
export function createPath(start=0){
 let guide=start,focus=start,position=start
 return {
  reset(){guide=focus=position=0},
  advance(target,dt){
   const steps=Math.ceil(dt*180), h=dt/steps
   const f=1-Math.exp(-h*5.4)
   for(let k=0;k<steps;k++){
    const distance=target-guide
    // Give the infall a longer exposure in either direction, even on a
    // chapter jump. Speed and acceleration meet the ordinary path at both ends.
    const well=smoothstep(guide,3.,3.26)*(1.-smoothstep(guide,3.74,4.))
    const speed=(.482+.45*smoothstep(Math.abs(distance),.94,2.9))/(1.+1.36*well)
    guide+=clamp(distance,-speed*h,speed*h)
    focus+=f*(guide-focus)
    position+=f*(focus-position)
   }
   if(Math.abs(position-target)<.00009&&Math.abs(focus-target)<.00009)position=focus=guide=target
   return position
  }
 }
}
// A Catmull-Rom path through the seven states, sampled with continuous tangents.
const stations=[
 [0,0,12.35],[.84,.52,10.72],[.04,.15,11.22],[-.96,.17,13.6],
 [-.32,-.48,13.69],[.71,-.6,11.22],[.24,.14,12.6],[-.29,.61,10.7],
 [0,.04,12.5],[.4,-.53,12.12],[.28,.05,12.57],[-.48,.27,11.54],[0,0,12.5]]
const spline=new T.CatmullRomCurve3(stations.map(p=>new T.Vector3(...p)),false,'catmullrom',.58)
const lens=new T.Vector3()
export function shoot(cam,s,x,y){
 const p=s.progress
 spline.getPoint(p/6,lens)
 const mobile=clamp((1.22-cam.aspect)*1.12,0,1)
 const shift=1.+mobile*(.45+.56*s.binary+.29*s.transcend)
 const float=1.-smoothstep(p,3.6,4.)
 cam.position.set(lens.x+.88*x+.14*Math.sin(s.t*.24),lens.y+.56*y+.08*Math.sin(s.t*.44),
    (lens.z+.145*Math.sin(.57*s.t)-.36*s.charge+.38*s.blast)*shift)
 cam.lookAt(.08*x,.13*float+.079*y,0)
 cam.rotateZ(.044*Math.sin(p*Math.PI)+.011*x+.036*s.binary+.018*s.overload*(1.-s.transcend)*Math.sin(.72*s.t))
 cam.updateMatrixWorld()
}
