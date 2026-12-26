import { Vector3 } from 'three'

// Distances are metres along the centreline. Curve transitions ease into tangents.
export const stations = [
  { s: 0, name: '青崖', en: 'Qingya', due: 0 },
  { s: 4080, name: '溪口', en: 'Xikou', due: 225 },
  { s: 8400, name: '海岬', en: 'Haijia', due: 465 }
]
// Seats are centred between the full-length canopy bays.
export const benchOffsets = [21.2,43.8,81.3,103.8]
export const tunnels = [[720, 1220], [2580, 2850], [5130, 5750], [6920, 7200]]
export const bridges = [[1226, 1650, 'viaduct'], [3040, 3490, 'river'], [5860, 6450, 'viaduct'], [7300, 7550, 'viaduct']]
export const spanCount = (a,b,kind) => Math.ceil((b-a)/(kind==='river'?48:33))
export const crossings = [310, 3650, 4380, 7910]
export const signals = [85, 610, 1480, 2160, 2490, 2910, 3570, 4108, 4850, 5080, 6040, 6680, 7260, 7750, 8428]
export const limits = [[-200,50],[180,90],[1320,105],[2300,80],[2870,100],[3610,60],[4200,90],[4900,110],[6120,95],[6800,80],[7310,100],[7980,55]]
const bearings = [
  [-2000,0],[60,0],[465,-.27],[810,.13],[1110,.13],[1710,-.59],[2330,.32],
  [2940,.02],[3110,-.08],[3480,-.08],[3850,.15],[4180,.15],[4610,-.42],
  [5300,.22],[5660,.22],[6230,-.55],[6780,.27],[7240,.05],[7650,-.49],[8180,0],[10500,0]
]
const levels = [
  [-2000,19],[120,19],[840,23],[1680,25],[2440,21],[3000,23],[3500,23],[3900,20],[4230,20],
  [4880,25],[5580,22],[6200,26],[7080,22],[7420,24],[8140,20],[10500,20]
]
const lerp = (a,b,t) => a + (b-a)*t
export const clamp = (x,lo=0,hi=1) => Math.min(hi,Math.max(lo,x))
export function ease(a,b,x) {
  const t = clamp((x-a)/(b-a))
  return t*t*(3-2*t)
}
function curve(keys, s) {
  for (let i = 1; i < keys.length; i++) {
    if (s <= keys[i][0]) return lerp(keys[i-1][1], keys[i][1], ease(keys[i-1][0],keys[i][0],s))
  }
  return keys.at(-1)[1]
}
export const yaw = s => curve(bearings, s)
export const altitude = s => curve(levels,s)
export const grade = s => (altitude(s+1)-altitude(s-1))/2
const dx = [], dz = []
for (let i=0,x=0,z=2000;i<=12501;i++) {
  dx.push(x)
  dz.push(z)
  const a = yaw(i-1999.5)
  x -= Math.sin(a)
  z -= Math.cos(a)
}
export function point(s,x=0,y=0) {
  const f = clamp(s+2000,0,12500)
  const i = Math.floor(f), a = yaw(s)
  return new Vector3(lerp(dx[i],dx[i+1],f-i)+x*Math.cos(a), altitude(s)+y,
    lerp(dz[i],dz[i+1],f-i)-x*Math.sin(a))
}
export const tunnelAt = s => tunnels.reduce((v,[start,end]) => Math.max(v,ease(start-2,start+9,s)*ease(end+2,end-9,s)),0)
export function random(seed) {
  return () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296)
}
