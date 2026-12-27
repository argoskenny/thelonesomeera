// East along Zhongxiao, south on Songren, then west on Xinyi.
// s is metres along an avenue. Positive lateral offsets are to the driver's right.
export const roads = [
  { x: 0, z: 100, yaw: 0, min: -140, max: 705, cross: [140, 365, 580], end: 580, zh: '忠孝東路五段', en: 'Zhongxiao E. Rd.', signs: ['市府路', '松智路', '松仁路'] },
  { x: 0, z: -480, yaw: -Math.PI/2, min: -125, max: 725, cross: [0, 195, 390, 600], end: 600, zh: '松仁路', en: 'Songren Rd.', signs: ['忠孝東路', '松高路', '松壽路', '信義路'] },
  { x: 600, z: -480, yaw: -Math.PI, min: -125, max: 685, cross: [0, 180, 385, 575], end: 575, zh: '信義路五段', en: 'Xinyi Rd.', signs: ['松仁路', '松智路', '市府路', '基隆路'] },
]

export function point(index, s, offset = 0) {
  const { x, z, yaw } = roads[index]
  return { x: x + offset * Math.cos(yaw) - s * Math.sin(yaw),
    z: z - offset * Math.sin(yaw) - s * Math.cos(yaw) }
}

export function project(index, x, z) {
  const road = roads[index]
  x -= road.x
  z -= road.z
  return { s: -x * Math.sin(road.yaw) - z * Math.cos(road.yaw),
    offset: x * Math.cos(road.yaw) - z * Math.sin(road.yaw) }
}

export const stops = [
  { road: 0, s: 10,  zh: '捷運市政府站', en: 'MRT City Hall',       board: 5, exit: 0, due: 0 },
  { road: 0, s: 301, zh: '市府轉運站',   en: 'City Hall Terminal',  board: 4, exit: 1, due: 52 },
  { road: 1, s: 104, zh: '松仁松高路口', en: 'Songren & Songgao',   board: 3, exit: 2, due: 121 },
  { road: 1, s: 470, zh: '松仁路（松壽路口）', en: 'Songren & Songshou',        board: 4, exit: 3, due: 186 },
  { road: 2, s: 83,  zh: '信義松仁路口', en: 'Xinyi & Songren',    board: 2, exit: 4, due: 234 },
  { road: 2, s: 464, zh: '捷運台北101／世貿站', en: 'MRT Taipei 101 / WTC', board: 0, exit: 8, due: 308 },
]

// A shared phase at both ends of each right turn keeps perpendicular lights opposed.
export function lightAt(index, s, time) {
  const period = 42
  const phase = s === 0 && index > 0
    ? (roads[index-1].end * 0.117 + (index-1)*5 + 21) : s * 0.117 + index * 5
  const t = ((time + phase) % period + period) % period
  return t < 18 ? { color: 'green', remaining: Math.ceil(18-t) }
    : t < 21 ? { color: 'yellow', remaining: Math.ceil(21-t) }
    : { color: 'red', remaining: Math.ceil(42-t) }
}
