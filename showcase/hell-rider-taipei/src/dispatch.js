import { routeBetween, stops } from './world.js';

const restaurants = stops.filter((stop) => stop.kind === 'restaurant');
const customers = stops.filter((stop) => stop.kind === 'drop');
const neighborhoods = {
  永吉: ['yongji-rice', 'songlong-soup', 'songlong-flat', 'yongji-court'],
  永春: ['yongchun-ice', 'hulin-noodle', 'yongchun-market', 'hulin-flat'],
  吳興: ['wuxing-rice', 'zhuangjing-dumpling', 'wuxing-market', 'school-gate'],
};
const areas = new Map(Object.entries(neighborhoods).flatMap(([area, ids]) => ids.map((id) => [id, area])));
const district = (stop) => areas.get(stop.id) ?? '信義商圈';
const recipient = {
  'songlong-flat': '社區管理員',
  'yongji-court': '早市攤班',
  'yongchun-market': '市場服務台',
  'hulin-flat': '公寓住戶',
  'wuxing-market': '果菜攤主',
  'school-gate': '學校值勤室',
};
const meals = {
  'yongji-rice': '香菇油飯',
  'songlong-soup': '四神湯',
  'yongchun-ice': '粉圓冰',
  'hulin-noodle': '現煮麵線',
  'wuxing-rice': '虱目魚鹹粥',
  'zhuangjing-dumpling': '酸辣湯餃',
};
function roadDistance(a, b) {
  const path = routeBetween(a.x, a.z, b.x, b.z);
  return path.reduce(
    (sum, p, i) => (i ? sum + Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z) : sum),
    0,
  );
}
const pairs = restaurants.flatMap((restaurant) =>
  customers.map((customer) => {
    const origin = district(restaurant),
      destination = district(customer);
    return {
      restaurant,
      customer,
      origin,
      destination,
      distance: Math.round(roadDistance(restaurant, customer)),
    };
  }),
);
const longPairs = pairs.filter(
  (p) =>
    p.origin !== p.destination &&
    p.distance >= 400 &&
    p.origin !== '信義商圈' &&
    p.destination !== '信義商圈',
);
const directions = [...new Set(longPairs.map((p) => p.origin + p.destination))];
const localPairs = pairs.filter((p) => p.origin === p.destination && p.distance >= 55 && p.distance <= 340);
const nearbyPairs = pairs.filter(
  (p) => (p.origin === '信義商圈' || p.destination === '信義商圈') && p.distance >= 55 && p.distance < 400,
);
const tutorial = pairs.find((p) => p.restaurant.id === 'bento' && p.customer.id === 'tower');

function cargoFor(pair, random) {
  const meal = meals[pair.restaurant.id];
  if (pair.origin === '永吉') {
    const count = 4 + 2 * Math.floor(random() * 3);
    return { type: 'group', label: meal + ' × ' + count + ' 份', premium: count * 3, bonus: 0 };
  }
  if (pair.origin === '永春') {
    return { type: 'fresh', label: meal, premium: 0, bonus: 26 };
  }
  if (pair.origin === '吳興') {
    return { type: 'soup', label: meal, premium: 0, bonus: 32 };
  }
  return { type: 'standard', label: '', premium: 0, bonus: 0 };
}

export class Dispatch {
  constructor(random) {
    this.random = random;
    this.directionsLeft = new Set();
    this.recent = [];
  }

  next(player, offerIndex, completed) {
    // Between short local jobs, rotate through all six directions connecting the markets.
    const slot = (offerIndex - 1) % 5;
    const longHaul = offerIndex > 0 && [0, 2, 4].includes(slot);
    let pair = tutorial;
    if (offerIndex) {
      if (longHaul && !this.directionsLeft.size) this.directionsLeft = new Set(directions);
      const pool = longHaul
        ? longPairs.filter((p) => this.directionsLeft.has(p.origin + p.destination))
        : slot === 3
          ? nearbyPairs
          : localPairs;
      const pickups = new Map();
      let best = Infinity;
      for (const candidate of pool) {
        if (!pickups.has(candidate.restaurant))
          pickups.set(candidate.restaurant, roadDistance(player, candidate.restaurant));
        const last = this.recent.at(-1);
        const repeatedStop =
          last && (last.restaurant === candidate.restaurant || last.customer === candidate.customer);
        const rank =
          pickups.get(candidate.restaurant) +
          this.random() * 180 +
          (repeatedStop ? 230 : 0) +
          (this.recent.includes(candidate) ? 720 : 0);
        if (rank < best) {
          best = rank;
          pair = candidate;
        }
      }
      if (longHaul) this.directionsLeft.delete(pair.origin + pair.destination);
    }
    this.recent.push(pair);
    if (this.recent.length > 6) this.recent.shift();
    const cargo = cargoFor(pair, this.random),
      level = Math.min(completed, 10);
    const express = completed >= 2 && this.random() < 0.36;
    const limit = Math.ceil(
      26 +
        pair.distance / (express ? 5.1 : 3.8) -
        Math.min(8, level) +
        (longHaul ? 18 : 0) +
        (cargo.type === 'group' ? 8 : 0),
    );
    if (cargo.type === 'fresh') cargo.freshSeconds = Math.round(limit * 0.75);
    const basePay =
      Math.round(44 + pair.distance * 0.15 + level * 3 + (express ? 28 : 0) + (longHaul ? 40 : 0)) +
      cargo.premium;
    return {
      ...pair,
      longHaul,
      cargo,
      recipient: recipient[pair.customer.id] ?? '',
      limit,
      express,
      basePay,
      pay: basePay + cargo.bonus,
      integrity: 100,
    };
  }
}

export function cargoBonus(order, timeLeft) {
  if (order.cargo.type === 'fresh')
    return order.limit - timeLeft <= order.cargo.freshSeconds ? order.cargo.bonus : 0;
  if (order.cargo.type === 'soup') return order.integrity >= 80 ? order.cargo.bonus : 0;
  return 0;
}
