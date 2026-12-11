import { ridingDirections, nextManeuver } from './navigation.js';
import { marketRoute, marketRouteOptions, relevantMarket } from './market-routes.js';
import { Dispatch, cargoBonus } from './dispatch.js';
import * as classicWorld from './world.js';

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const distance = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
const savedDefaults = { sound: true, shake: true, quality: 'high' };

export function makeRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Nearby solid objects are shared by rider physics and the chase-camera boom.
export class Solids {
  constructor(rects) {
    this.grid = new Map();
    rects.forEach((rect, i) => {
      const cell = { ...rect, id: 'solid-' + i };
      for (let x = Math.floor((rect.x - rect.w / 2) / 16); x <= Math.floor((rect.x + rect.w / 2) / 16); x++)
        for (
          let z = Math.floor((rect.z - rect.d / 2) / 16);
          z <= Math.floor((rect.z + rect.d / 2) / 16);
          z++
        ) {
          const key = x + ',' + z;
          if (!this.grid.has(key)) this.grid.set(key, []);
          this.grid.get(key).push(cell);
        }
    });
  }
  around(x, z, r) {
    const result = new Set();
    for (let i = Math.floor((x - r) / 16); i <= Math.floor((x + r) / 16); i++)
      for (let j = Math.floor((z - r) / 16); j <= Math.floor((z + r) / 16); j++)
        for (const box of this.grid.get(i + ',' + j) || []) result.add(box);
    return result;
  }
}
function pushFromRect(x, z, box, r) {
  const dx = x - box.x,
    dz = z - box.z,
    ox = box.w / 2 + r - Math.abs(dx),
    oz = box.d / 2 + r - Math.abs(dz);
  if (ox <= 0 || oz <= 0) return null;
  if (ox < oz) return { x: Math.sign(dx || 1) * ox, z: 0 };
  return { x: 0, z: Math.sign(dz || 1) * oz };
}

export class Shift {
  constructor({
    world = classicWorld,
    solids = new Solids([]),
    traffic,
    seed = 1,
    best = 0,
    settings = {},
    onEvent = () => {},
  } = {}) {
    this.world = world;
    this.solids = solids;
    this.traffic = traffic;
    this.onEvent = onEvent;
    this.settings = { ...savedDefaults, ...settings };
    this.best = best;
    this.start(seed);
    this.mode = 'title';
  }
  start(seed) {
    this.random = makeRandom(seed >>> 0);
    const { spawn, nearestRoad } = this.world;
    this.dispatch = new Dispatch(this.random, this.world === classicWorld ? undefined : this.world);
    this.player = { ...spawn, speed: 0, steer: 0, lean: 0 };
    Object.assign(this, {
      mode: 'ride',
      hearts: 3,
      income: 0,
      completed: 0,
      score: 0,
      meters: 0,
      shiftTime: 0,
      rating: 0,
      stars: 0,
      failed: 0,
      timeLeft: 0,
      hit: 0,
      invincible: 1.8,
      mapOpen: false,
      survey: false,
      notice: '',
      noticeTimer: 0,
      warning: '',
      near: false,
      route: [],
      routeDelay: 0,
      navOrigin: null,
      contactMemory: new Map(),
      order: null,
      offers: 0,
      offline: false,
      lastDelivery: null,
      endedSafely: false,
      collisionsOnOrder: 0,
      street: nearestRoad(spawn.x, spawn.z).road.name,
    });
    this.traffic?.reset?.(seed);
    this.offer(true);
  }
  message(text, seconds = 3) {
    this.notice = text;
    this.noticeTimer = seconds;
  }
  offer(first = false) {
    const terms = this.dispatch.next(this.player, first ? 0 : this.offers, this.completed);
    this.order = { ...terms, id: ++this.offers, stage: 'offer' };
    this.timeLeft = 0;
    this.resetMarketRoute();
    this.refreshRoute();
  }
  skip() {
    if (this.mode !== 'ride' || this.offline || this.survey || this.order.stage !== 'offer') return;
    this.offer();
    this.message('已略過，平台送來下一張訂單。', 2);
  }
  target() {
    return this.order.stage === 'drop' ? this.order.customer : this.order.restaurant;
  }
  resetMarketRoute() {
    this.market = null;
    this.localMarket = null;
    this.marketOptions = null;
    this.marketChoice = null;
    this.guidance = null;
    this.marketRevision = '';
  }
  chooseMarketRoute(choice) {
    if (this.mode !== 'ride' || this.offline || this.survey || !this.marketOptions?.detour) return;
    const next = choice ?? (this.guidance === 'detour' ? 'wait' : 'detour');
    if (!['wait', 'detour'].includes(next)) return;
    this.marketChoice = next;
    this.refreshRoute();
  }
  refreshRoute() {
    const p = this.player,
      target = this.target();
    const { nearestRoad, routeBetween } = this.world;
    const raw = routeBetween(p.x, p.z, target.x, target.z);
    const markets = this.traffic?.marketState ?? [];
    let preference = null;
    if (markets.length) {
      const street = nearestRoad(p.x, p.z).road;
      this.localMarket = markets.find((m) => m.roadId === street.id && distance(p, m) <= 38) ?? null;
    }
    if (this.order.stage !== 'offer' && !this.offline && markets.length) {
      const relevant =
        relevantMarket(
          p,
          target,
          raw,
          markets.filter((m) => m.blocked),
        ) ?? relevantMarket(p, target, raw, markets);
      const previous = markets.find((m) => m.id === this.market?.id);
      // Keep the rider's explicit choice through a change of lights or a turn into the alley.
      // Once back on the direct route downstream, other markets can take precedence.
      let market = this.marketChoice ? previous : null;
      if (market && market.id !== relevant?.id && nearestRoad(p.x, p.z).road.id !== market.roadId) {
        const chosen = marketRoute(p, target, market, this.marketChoice);
        if (
          chosen.raw.length === raw.length &&
          chosen.raw.every((point, i) => distance(point, raw[i]) < 0.1)
        ) {
          market = null;
          this.marketChoice = null;
        }
      }
      market ??= relevant;
      this.market = market ?? null;
      this.marketOptions = market ? marketRouteOptions(p, target, market) : null;
      if (market && this.marketChoice) {
        preference =
          this.marketChoice === 'detour'
            ? (this.marketOptions.detour ?? marketRoute(p, target, market, 'detour'))
            : this.marketOptions.wait;
      }
    } else this.resetMarketRoute();
    this.guidance = this.marketChoice;
    if (!this.guidance && this.marketOptions?.detour) {
      for (const choice of ['wait', 'detour']) {
        const option = this.marketOptions[choice].raw;
        if (option.length === raw.length && option.every((point, i) => distance(raw[i], point) < 0.1))
          this.guidance = choice;
      }
    }
    this.route = preference?.route ?? ridingDirections(p.x, p.z, target, raw, nearestRoad);
    this.maneuver = raw.length
      ? (preference?.maneuver ?? nextManeuver(p, target, raw, nearestRoad))
      : '請返回可通行的街道以接回導航';
    this.navOrigin = { x: p.x, z: p.z };
    this.marketRevision = markets.map((m) => m.phase).join('/');
    this.routeDelay = 0.32;
    this.updateNear();
  }
  updateNear() {
    const target = this.target();
    this.near = distance(this.player, target) < 4.4 && Math.abs(this.player.speed) < 1.65;
  }
  interact() {
    if (this.mode !== 'ride' || this.mapOpen || this.survey || this.offline) return;
    this.updateNear();
    if (this.order.stage === 'offer') {
      this.order.stage = 'pickup';
      this.collisionsOnOrder = 0;
      this.message('接單成功，前往餐廳取餐。');
      this.onEvent('accept');
    } else if (!this.near) {
      this.message(
        distance(this.player, this.target()) < 5
          ? '請先煞停，再交接餐點。'
          : '請騎到目的地光圈內，再按 E 交接。',
        2,
      );
    } else if (this.order.stage === 'pickup') {
      this.order.stage = 'drop';
      this.resetMarketRoute();
      this.timeLeft = this.order.limit;
      this.message('已取餐，配送開始！');
      this.onEvent('pickup');
    } else {
      const stars = clamp(
        3 +
          (this.collisionsOnOrder === 0 ? 1 : 0) +
          (this.timeLeft > this.order.limit * 0.22 ? 1 : 0) -
          Math.min(2, this.collisionsOnOrder),
        1,
        5,
      );
      const bonus = cargoBonus(this.order, this.timeLeft);
      const fare = this.order.basePay + bonus;
      const tip = stars === 5 ? Math.round(fare * 0.18) : 0,
        earned = fare + tip;
      this.completed++;
      this.income += earned;
      this.stars += stars;
      this.rating = this.stars / this.completed;
      this.score += earned * 5 + stars * 25 + Math.floor(this.timeLeft);
      this.best = Math.max(this.best, this.score);
      this.lastDelivery = {
        id: this.order.id,
        stars,
        tip,
        earned,
        bonus,
        offeredBonus: this.order.cargo.bonus,
        cargoType: this.order.cargo.type,
        longHaul: this.order.longHaul,
        time: this.shiftTime,
        customer: this.order.customer.name,
      };
      this.onEvent('delivery');
      this.offer();
      this.message('送達！ ' + stars + ' 星評價　+$' + earned + (tip ? '（含小費 $' + tip + '）' : ''), 5);
    }
    this.refreshRoute();
  }
  availability() {
    if (this.mode !== 'ride' || this.mapOpen || this.survey || this.order.stage !== 'offer') return;
    this.offline = !this.offline;
    this.message(this.offline ? '已下線，可以自由探索街區。' : '已上線，平台開始派單。');
  }
  finish() {
    if (this.mode !== 'paused') return;
    this.mode = 'over';
    this.endedSafely = true;
    this.mapOpen = false;
    this.onEvent('finish');
  }
  pause() {
    if (this.mode === 'ride') {
      this.mode = 'paused';
      this.mapOpen = false;
    }
  }
  resume() {
    if (this.mode === 'paused') this.mode = 'ride';
  }
  impact(id, kind) {
    if (this.order.stage === 'drop' && this.order.cargo.type === 'soup')
      this.order.integrity = Math.max(0, this.order.integrity - 24);
    this.hearts--;
    this.invincible = 1.8;
    this.hit = 1;
    if (this.order.stage !== 'offer') this.collisionsOnOrder++;
    this.onEvent('impact');
    this.message(kind + '碰撞！剩下 ' + this.hearts + ' 顆心。', 2.5);
    if (this.hearts <= 0) {
      this.mode = 'over';
      this.mapOpen = false;
      this.onEvent('over');
    }
  }
  tick(dt, input = {}) {
    if (this.mode !== 'ride' || this.mapOpen || this.survey) return;
    this.shiftTime += dt;
    this.invincible = Math.max(0, this.invincible - dt);
    this.hit = Math.max(0, this.hit - dt * 1.6);
    this.noticeTimer -= dt;
    if (this.noticeTimer <= 0) this.notice = '';
    const p = this.player,
      gas = input.gas || 0,
      brake = input.brake || 0;
    const steer = clamp((input.right || 0) - (input.left || 0), -1, 1),
      speed = p.speed;
    const drag = 0.72 + Math.abs(speed) * 0.115;
    if (gas) p.speed += dt * gas * (speed < 0 ? 10 : 7.8 * (1 - Math.max(0, speed) / 23.5));
    if (brake) p.speed -= dt * brake * (speed > 0 ? 15 : 2.8);
    if (!gas && !brake) p.speed = Math.sign(speed) * Math.max(0, Math.abs(speed) - drag * dt);
    p.speed = clamp(p.speed, -3.6, 22);
    p.steer += (steer - p.steer) * (1 - Math.exp(-9 * dt));
    const turn =
      p.steer *
      Math.sign(p.speed) *
      Math.min(1, Math.abs(p.speed) / 2.4) *
      (2.05 - 0.043 * Math.abs(p.speed));
    if (this.order.stage === 'drop' && this.order.cargo.type === 'soup') {
      const lateralAcceleration = Math.abs(turn * p.speed);
      this.order.integrity = Math.max(
        0,
        this.order.integrity - Math.max(0, lateralAcceleration - 8) * dt * 1.35,
      );
    }
    p.heading += turn * dt;
    p.lean += (-p.steer * Math.min(Math.abs(p.speed) * 0.027, 0.4) - p.lean) * (1 - Math.exp(-7 * dt));
    const dx = Math.sin(p.heading) * p.speed * dt,
      dz = -Math.cos(p.heading) * p.speed * dt;
    const previous = { x: p.x, z: p.z };
    p.x += dx;
    p.z += dz;
    this.traffic?.update(dt, p, Math.min(1, this.completed / 8));
    this.resolveContacts(dt);
    this.meters += Math.min(Math.hypot(dx, dz), distance(p, previous));
    if (this.mode === 'over') return;
    const { nearestRoad, bounds, nodes } = this.world;
    const road = nearestRoad(p.x, p.z);
    this.street = road.road.name;
    if (
      (p.x < bounds.minX || p.x > bounds.maxX || p.z < bounds.minZ || p.z > bounds.maxZ) &&
      road.distance > road.road.width / 2 + 12
    ) {
      p.x = road.x;
      p.z = road.z;
      p.speed = 0;
      const a = nodes[road.road.a],
        b = nodes[road.road.b];
      p.heading = Math.atan2(b.x - a.x, a.z - b.z);
      this.message('已到班區邊界，請沿街返回信義商圈。');
      this.refreshRoute();
    }
    this.updateNear();
    this.routeDelay -= dt;
    if (this.routeDelay <= 0) {
      const revision = (this.traffic?.marketState ?? []).map((m) => m.phase).join('/');
      if (
        distance(p, this.navOrigin) > (this.world === classicWorld ? 2.5 : 4) ||
        revision !== this.marketRevision
      )
        this.refreshRoute();
      else this.routeDelay = 0.18;
    }
    this.warning = this.traffic?.getWarning?.(p.x, p.z) || '';
    if (this.order.stage === 'drop') {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        this.failed++;
        this.onEvent('timeout');
        this.offer();
        this.message('配送逾時，本單取消。平台已重新派單。', 4);
      }
    }
  }
  resolveContacts(dt) {
    const p = this.player,
      radius = 0.58,
      ids = new Set();
    let impact = null;
    const contacts = this.traffic?.contacts(p.x, p.z) || [];
    for (const actor of contacts) {
      const dx = p.x - actor.x,
        dz = p.z - actor.z,
        dist = Math.hypot(dx, dz),
        limit = radius + actor.r;
      if (dist >= limit) continue;
      ids.add(actor.id);
      if (!impact && !this.contactMemory.has(actor.id))
        impact = {
          id: actor.id,
          kind:
            actor.kind === 'pedestrian' ? '行人' : /[\u3400-\u9fff]/.test(actor.kind) ? actor.kind : '車輛',
        };
      const move = Math.min(0.3, limit - dist + 0.006);
      p.x += dist > 0.001 ? (dx / dist) * move : move;
      p.z += dist > 0.001 ? (dz / dist) * move : 0;
    }
    if (this.solids.pushOut) {
      const push = this.solids.pushOut(p.x, p.z, radius);
      if (push) {
        const id = push.id ?? 'building';
        ids.add(id);
        if (!impact && !this.contactMemory.has(id)) impact = { id, kind: '建築' };
        p.x += push.x;
        p.z += push.z;
      }
    } else
      for (const box of this.solids.around(p.x, p.z, radius)) {
        const push = pushFromRect(p.x, p.z, box, radius);
        if (!push) continue;
        ids.add(box.id);
        if (!impact && !this.contactMemory.has(box.id)) impact = { id: box.id, kind: box.name || '路側' };
        p.x += push.x;
        p.z += push.z;
      }
    for (const [id, ttl] of this.contactMemory) {
      if (!ids.has(id)) {
        if (ttl <= dt) this.contactMemory.delete(id);
        else this.contactMemory.set(id, ttl - dt);
      }
    }
    for (const id of ids) this.contactMemory.set(id, 0.5);
    if (impact && this.invincible <= 0) this.impact(impact.id, impact.kind);
    if (ids.size) p.speed *= Math.exp(-13 * dt);
  }
}
