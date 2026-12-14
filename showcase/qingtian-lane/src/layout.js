// Metres. The north/south streets advance along -Z. Cross streets use the same
// coordinate system turned about Y so they advance along +X.
export const SOUTH=-25.5, MID=36.5, NORTH=80.5
export const WEST=1, TEE=2, EAST=43, APEX=2.51
export const crossings=[SOUTH,MID,NORTH]
export const frontages=[
  {name:'shop',x0:14,x1:30,s0:-32.4,s1:SOUTH},
  {name:'court',x0:12,x1:32,s0:NORTH,s1:89.9}
]
const ease=(s,from,to)=>{
  const t=Math.min(1,Math.max(0,(s-from)/(to-from)))
  return t*t*(3-2*t)
}
const blend=(a,b,t)=>a+t*(b-a)
export function center(s){
  // Flatten the approaches so drains, intersections and corner houses meet
  // exactly, while retaining the original curves and viewing positions.
  const lane=1.9*Math.sin((s-7)*.093)+1.15
  if(s<0)return blend(WEST,lane,ease(s,-15,-7))
  if(s>57)return blend(lane,WEST,ease(s,59,70))
  return blend(lane,TEE,ease(s,27,33)*ease(s,51,40))
}
export function east(s){
  const wave=1.45*Math.sin(.105*(s+14))+.32*Math.cos(.14*s)
  return EAST+wave*ease(s,-15,-4)*ease(s,70,59)*(1-ease(s,20,33)*ease(s,53,40))
}
export const streets=[
  {id:'main',axis:center},
  {id:'east',axis:east},
  {id:'south',cross:SOUTH},
  {id:'mid',cross:MID},
  {id:'north',cross:NORTH}
]

// Seats on both sides of the T are shared by the road builder, map and walk.
export const junctions=crossings.flatMap(s=>[s===MID?TEE:WEST,EAST].map(x=>({x,s})))
export const lanes=[]
for(const [axis,id] of [[center,'main'],[east,'east']]){
  for(const [lo,hi] of [[SOUTH,MID],[MID,NORTH]])lanes.push({axis,id,lo,hi})
}
for(const {id,cross} of streets.slice(2))lanes.push({cross,id,lo:cross===MID?TEE:WEST,hi:EAST})
