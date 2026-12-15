import {course,clamp} from './src/course.js'
// Test driver. Only writes the same four inputs a gamepad can supply.
export function pilot(c,intensity=1,target=0){
 const ramp=(t,a,b)=>{const v=clamp((t-a)/(b-a));return v*v*(3-2*v)}
 const v=Math.max(0,c.v),s=c.s
 const delta=(n)=>course.base(s+n).a
 const lead=Math.max(6,v*.64)
 target-=.24*ramp(s,186,207)*ramp(s,222,207)
 const k=(delta(lead)-delta(-1))/(lead+1)
 let maxV=34
 for(let j=0;j<=112;j+=4){
  let curve=Math.abs(delta(j+6)-delta(j-6))/12
  maxV=Math.min(maxV,Math.sqrt(6.85/Math.max(.0001,curve)+Math.max(j-6,0)*12))
 }
 const K=1.72/Math.max(v,4)
 const demand=2.78*k+(.142*v*k)+.000215*v*v*k
 const steer=(demand-(c.a-delta(0))*K*3.9-(c.d-target)*K*.45-c.lateral*K*.27-(c.rate-k*v)*.18)
 const err=maxV*intensity-v
 return {turn:clamp(steer*(1+.00295*v*v)/.53-.85*ramp(s,227,233)*ramp(s,246,239),-1,1),gas:clamp(err*.53+.32),brake:clamp(-err*.65),hand:false}
}
