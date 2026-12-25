// Metres. The 10.8 x 9 m column grid has 44 cm posts. Leave a narrow
// construction joint between independent frames, including the slab trim.
export const limits = { x:96, north:-88, south:46 }
export const pitch = { x:11.32, z:9.56 }
export const contracts = [
  [4,0], [5,1], [4,2],
  [5,3], [3,2], [4,4],
  [3,4], [5,0], [5,3]
].map(([levels,tile],id) => {
  const bay = id%3, row = Math.floor(id/3)
  const facing = row===2 ? -1 : 1
  const centerZ = -4.5-row*pitch.z
  return { x:(bay-1)*pitch.x, z:centerZ+facing*4.5, centerZ, facing, row, levels, tile, bay }
})

// The paired gates connect the four sides of the ring road around the block.
export const yard = { west:-33, east:33, north:-44.12, south:16 }
export const lanes = { x:[-25,25], z:[-36,8] }
export const gateWidth = 8
export const perimeter = []
for (const cross of [false,true]) {
  const [start,end] = cross ? [yard.north,yard.south] : [yard.west,yard.east]
  const gates = cross ? lanes.z : lanes.x
  for (const edge of cross ? [yard.west,yard.east] : [yard.north,yard.south]) {
    let left = start
    for (const gate of [...gates,null]) {
      const right = gate===null ? end : gate-gateWidth/2
      const count = Math.ceil((right-left)/3.8)
      const span = (right-left)/count
      for (let i=0; i<count; i++) {
        const mid = left+(i+.5)*span
        const entry = i===0 && left!==start ? -1 : i===count-1 && right!==end ? 1 : 0
        perimeter.push({x:cross ? edge : mid, z:cross ? mid : edge, cross, span, entry})
      }
      left = right+gateWidth
    }
  }
}
export const returnLane = 59
export const firstShop = 66.3
export const posts = [-77.5, -66.9, 66.9, 77.5]
export const trees = [
  [-73,1.21, 9], [74,1.31, 11], [-68,17.26, 8.7], [69,17.51, 11.3],
  [76.3,17.3, 10.3], [-76,17.3, 12.1], [-66,-13.21, 10.7], [66,-13.12, 12.3],
  [74,-11.4, 9.3], [-74,-11.3, 10.2],
  [-80, 35.1, 10.5], [78, 35.2, 11.5], [-50, -77.5, 10.8], [50, -77.4, 9.5],
  [9, 35.2, 10], [-8, -77.6, 10.4], [-34, 35.3, 9.2], [32, -77.5, 10.2]
]
export const plants = [
  [-65.6,.67], [65.8,.68], [-65,18.29], [-73,18.08], [66,18.09], [74.8,18.21],
  [-71,-9.3], [71,-9.3], [96,27.5], [-96,-69.3],
  [-83,35], [83,-77.4], [35,-77], [11,-77.6], [-17,34.45], [-64,-77.4], [51,34.65],
  [-62,46], [9,46.3], [81,46.5], [64,-88.2], [-16,-88.1], [-79,-88.1]
]
export const parking = [
  [-68.4,.81,.2,0xa33722], [-69.5,.81,.28,0x152731], [68,.81,-.24,0xd4c9af],
  [-69,17.5,3.7,0x303b40], [-70.19,17.56,3.59,0x264c5b], [71.36,17.64,2.69,0x773a30],
  [72.42,17.68,2.67,0xc4c3bb], [69.08,-12.25,.63,0x1f2931],
  [-50,35,.52,0x6c1521], [-51.2,35,.48,0xe8ddd1], [65,35,.29,0x2d3436], [66.1,35,.31,0x6d8193],
  [-12,35.1,.56,0x322627], [6,35,.48,0xa5a29b], [38,35,.25,0xa03f28],
  [8,-77.6,3.46,0x22394d], [6.9,-77.6,3.52,0xd9c8bc], [-34,-77.4,2.63,0x923a3c],
  [73,-77.6,3.65,0xe4e4d2], [-73,-77.6,2.82,0x425760],
  [96,-70,1.6,0x48322f], [96,-71.1,1.62,0x666e76], [-96,31.7,-1.32,0x823926],
  [-96,32.8,-1.36,0xe0d893], [96,31.8,1.25,0x313e56], [-96,-72.4,-1.08,0x5c6860]
]
export const stands = [[71.2,.7,1,0], [81,17.77,-1,1], [-69,35,1,4], [69,-77.8,-1,5],
  [1,35,1,6], [-1,-77.5,-1,7]]

// Leave a through road at each end of the work site.
export const shops = [firstShop, firstShop+7.4, firstShop+14.8]
export const arcades = [
  ...Array.from({length:15},(_,i)=>(i-7)*7.4),
  ...[-1,1].flatMap(s => shops.map(x=>s*x))
]

export function powerGrid(pole, cables, rand) {
  for (const s of [-1,1]) {
    const z = 9 - 7.75*s
    posts.forEach((x,i) => {
      pole(x,z,s,(i+s+1)%3 !== 0)
      // Circuits terminate at the corner poles. No segment bridges the job.
      if (x*posts[i+1] > 0) {
        for (const [k,dz] of [-1.06,-.45,.45,1.06,-.42,.42,0].entries()) {
          const y = k<4 ? 10.48 : k<6 ? 7.41 : 6.07
          cables([x,y,z+dz],[posts[i+1],y,z+dz],.62+rand()*1.08,k===6 ? .058 : .026)
        }
      }
      if (s>0) for (let n=0; n<3; n++) {
        const y = 6.42+n*1.1
        cables([x,y,z],[x,y,18-z],.53+rand(),.033)
      }
      for (let n=0; n<3; n++) {
        const inward = Math.abs(x)>firstShop+7.4 ? -1 : 1
        const endX = x + inward*Math.sign(x)*(1.6+n*3.9)
        cables([x,6.11,z],[endX,4.63,z-3.98*s],1.02+rand()*.43,.029)
      }
    })
  }
  // Lower runs on the two outer streets, well behind the shop houses.
  for (const s of [-1,1]) {
    const z = s===1 ? -87.45 : 45.6
    for (let i=-4; i<=4; i++) {
      const x = i*22
      pole(x,z,s,i%3===0)
      if (i===4) continue
      for (const dz of [-1.06,-.45,.45,1.06]) {
        cables([x,10.48,z+dz],[x+22,10.48,z+dz],.9+rand()*.8,.032)
      }
      cables([x,7.41,z],[x+22,7.41,z],1.44,.048)
    }
  }
}
