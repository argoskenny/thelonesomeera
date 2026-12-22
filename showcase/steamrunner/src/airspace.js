// All altitudes are the underside of the gondola. Read the course at
// the bow's station, not the player's. This preserves clearance at any speed.
import {mix,clamp} from './course.js'
export function ease(x,a,b){
 const u=clamp((x-a)/(b-a),0,1)
 return u*u*(3-2*u)
}
// [metres downrange, altitude, maximum lateral sweep]
const day=[
 [0,12,6],[116,13,6],[190,18.7,5],[407,18.7,5],[738,20.7,4],[802,20.7,4],
 [877,19.6,4],[956,17.8,5],[1270,18.2,5],[1345,18.9,5],[1786,18.9,5]
]
const night=[
 [0,6.55,2],[66,6.55,2],[74,7.84,2],[130,8.4,2],[170,8.4,2],
 [182,16.8,2],[216,17.3,3],[287,5.47,1.24],[330,5.47,1.24],
 [403,8,2],[448,8,2],[484,9.1,2],[576,9.1,2],
 [607,16.8,2],[636,16.8,2],[690,9,2],[873,9,2],
 [911,16.7,3],[1286,16.7,3],[1303,17.9,3],[1342,17.9,3],
 [1402,14,5],[1601,14,5],[1643,17.6,4],[1710,16,5],[1786,16,5]
]
export const sortie={first:1.08,second:1.43,hit:2.17,kill:2.41,breakup:4.28,duration:5.85}
export function lane(level,s){
 const points=level===1?day:night
 let [a,h,w]=points[0]
 for(let j=1;j<points.length;j++){
   const [b,k,v]=points[j]
   if(s<=b){
     const u=ease(s,a,b)
     return {y:mix(h,k,u),w:mix(w,v,u)}
   }
   a=b;h=k;w=v
 }
 return {y:mix(h,9.1,ease(s,a,1820)),w:mix(w,1.5,ease(s,a,1820))}
}
export function patrolPose(level,station,t,winT=0){
 const approach=ease(station,1730,1828)
 const s=Math.max(21,station+mix(42+4.6*Math.sin(t*.33),26,approach))
 const {y,w}=lane(level,s)
 const port=ease(s,1786,1834)
 const fall=Math.max(0,winT-sortie.kill)
 const strike=ease(winT,sortie.hit,sortie.kill+.31)
 return {
  x:mix(w*Math.cos(t*.34),-4.65,port)-fall*1.27,
  y:y+.21*Math.sin(.59*t)*(1-port)+strike*.71-4.84*fall*fall,
  s:s+fall*2.5,
  yaw:Math.PI+.17*Math.cos(.53*t)*(1-port)+port*.92+fall*.53,
  pitch:.029*Math.sin(t)-strike*.27-.74*ease(fall,0,1.74),
  roll:-.045*Math.sin(t)+strike*.34+fall*1.38
 }
}
const cues=[['launchPort',sortie.first],['launchStarboard',sortie.second],['struck',sortie.hit],['down',sortie.kill],['breakup',sortie.breakup]]
export function sortieStep(g,dt){
 const t=g.winT
 for(const [name,at] of cues){
   if(t>=at&&t-dt<at)g.emit(name)
 }
}
