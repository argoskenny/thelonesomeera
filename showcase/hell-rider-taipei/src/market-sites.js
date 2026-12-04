// Frontages use the same directional road coordinates as riders and traffic.
import { nodes, roads, stops } from './world.js';

const markets = [
  {
    id: 'yongji',
    name: '永吉街市',
    gate: 'yongji-court',
    freight: 'truck',
    freightStyle: 1,
    passenger: 'taxi',
    passengerStyle: 0,
    cargo: '蔬果籃',
    worker: 23,
    shoppers: 4,
    dwell: 21,
    period: 66,
    firstWave: 15,
    rushLabel: '果菜進貨',
  },
  {
    id: 'yongchun',
    name: '永春市場',
    gate: 'yongchun-market',
    freight: 'van',
    freightStyle: 2,
    passenger: 'hatch',
    passengerStyle: 2,
    cargo: '保冷箱',
    worker: 9,
    shoppers: 5,
    dwell: 16,
    period: 52,
    firstWave: 4,
    rushLabel: '熟食採買',
  },
  {
    id: 'wuxing',
    name: '吳興街市',
    gate: 'wuxing-market',
    freight: 'truck',
    freightStyle: 3,
    passenger: 'van',
    passengerStyle: 4,
    cargo: '雜貨箱',
    worker: 4,
    shoppers: 3,
    dwell: 12,
    period: 43,
    firstWave: 29,
    rushLabel: '晚市接送',
  },
];
export const marketSites = markets.map((site) => {
  const stop = stops.find((s) => s.id === site.gate),
    road = roads[stop.roadId],
    a = nodes[road.a],
    b = nodes[road.b];
  const dx = (b.x - a.x) / road.length,
    dz = (b.z - a.z) / road.length;
  const positive = (stop.x - a.x) * -dz + (stop.z - a.z) * dx > 0;
  return {
    ...site,
    roadId: road.id,
    from: positive ? a.id : b.id,
    to: positive ? b.id : a.id,
    x: stop.x,
    z: stop.z,
  };
});
