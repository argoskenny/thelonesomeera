// The day, office and food-stall elevations come from our Hell Rider 3 art.
// One atlas also holds the local shop names in horizontal and vertical type,
// glazed walls for the landmarks, and small ceramic and sheet-metal details.
import * as THREE from 'three';
import { assembleBuilding } from '../building-kit.js';

const pi = Math.PI;
const sides = [-1, 1];
function tile(x, y, width, height, bleed = 2) {
  return {
    photo: true,
    uv: [(x + bleed) / 3072, 1 - (y + height - bleed) / 3072, (x + width - bleed) / 3072, 1 - (y + bleed) / 3072],
  };
}

// Physical slot order, independent of the order in which districts stream in.
const names = [
  '阿桂排骨飯', '松仁青草茶', '永春豆漿', '松勤牛肉麵', '灶腳刈包', '金禾飯糰',
  '松仁商辦大廳', '四四南村入口', '台北 101 西門', '松高百貨南門', '市政大樓東門', '永春公寓',
  '象山站街口', '信義廣場', '永吉油飯', '松隆四神湯', '永春市場粉圓冰', '虎林麵線',
  '吳興鹹粥', '莊敬水餃館', '松隆國宅門廳', '永吉街市北口', '永春市場東口', '虎林公寓門廳',
  '吳興街市北口', '家商側門', '台北 101', '臺北市政府', '四四南村', '世貿一館',
  '信義商圈', '永吉街市', '永春市場', '吳興街市', '永順車業', '福記麵線',
  '吉祥藥局', '山嵐茶行', '阿春水餃', '台北電器', '小島花店', '信義洗衣',
  '東光五金', '金輪鐘錶', '南門雜貨', '寶島冰室', '北城食堂', '白日珈琲',
  '晴天旅社', '巷仔口', '青田書屋', '日光商行', '松仁眼鏡', '丹青百貨',
  '松高廣場', '城市便利店', '永安餅舖', '金穗米行', '里民活動中心', '安和聯合診所',
  '信義郵務所', '光明戲院', '福德生鮮商場', '松高商務中心', '安居國宅', '永豐醬園',
  '朝露花坊', '正和木器', '松華舞社', '老街麵包', '懷仁藥房', '振發商號',
  '順風車行', '山光陶坊', '永春青果', '吉興製麵', '福記香舖', '聲光電器',
  '文成印刷', '錦華布莊', '春日糖舖', '街坊圖書室', '益源糧行', '旭光照相',
  '樹下托兒所', '松亭旅社', '春秋戲偶', '寶時鐘錶', '景明公寓', '松隆水務所',
  '合記裝訂', '青禾學舍', '街角廣播', '大地曬物', '景和大樓', '四季園藝',
  '安泰華廈', '台北世界貿易中心', '臺北捷運', '國父紀念館', '福安宮', '信義學苑',
  '單車租借', '便當外帶', '現做外帶', '鹽酥雞', '臺灣水果茶', '海鮮熱炒',
  '蚵仔煎', '晨光豆漿', '巷口麵攤', '椒香炒飯', '林記葱油餅', '老鄉牛肉麵',
  '葉家花生湯', '金茶行', '林家五金', '輕食日常', '高山茶', '臺北老街',
];
const signs = new Map(names.map((name, i) => [name, {
  fascia: tile((i % 12) * 256, 2048 + Math.floor(i / 12) * 64, 256, 64),
  blade: i < 96
    ? tile(1536 + (i % 24) * 64, 1024 + Math.floor(i / 24) * 256, 64, 256)
    : tile((i - 96) * 64, 2816, 64, 256),
}]));

// Atlas rows are measured from the top. Group up to three complete storeys
// on one quad wherever there are no projecting bays, including the side walls.
const types = [
  [0, 0, [0, 225, 451, 690], 787],
  [1536, 0, [0, 255, 511, 767], 847],
  [0, 1024, [0, 220, 452, 714], 832],
];
const elevations = Array.from({length: 12}, (_, i) => {
  const [u, v, rows, entrance] = types[i >> 2];
  const x = u + (i % 4) * 384;
  const floors = rows.slice(0, 3).map((_, row) => [1, 2, 3].map(n => {
    const last = 3 - Math.min(row, 3 - n);
    return tile(x, v + rows[last - n], 384, rows[last] - rows[last - n]);
  }));
  return {
    floors,
    store: tile(x, v + entrance, 384, 1024 - entrance),
    fascia: tile(x, v + rows[3], 384, entrance - rows[3]),
    counter: tile(x, v + 946, 384, 76),
  };
});
const tower = tile(0, 2688, 768, 128);
const mall = tile(768, 2688, 1536, 128);
const civic = tile(1536, 2816, 768, 256);
const ceramic = tile(2432, 2688, 128, 384);
const shutter = tile(2816, 2688, 128, 384);
const canopy = tile(2944, 2688, 128, 82);
const condenser = tile(1458, 592, 60, 52);
const brick = tile(2560, 2688, 256, 256);
const coin = tile(2304, 2688, 128, 128);
const taipei101 = tile(2560, 2944, 256, 128);
const glassDoors = tile(2690, 852, 350, 169);
const aliases = new Map([
  ['towerglass', tower], ['101', taipei101],
  ['flag', signs.get('便當外帶').blade],
  ['wall3', civic], ['wall12', tower], ['wall14', civic], ['wall16', mall],
]);
for (let i = 0; i < 8; i++) aliases.set('store' + i, elevations[i].store);
for (let i = 0; i < 4; i++) aliases.set('basin' + i, elevations[i === 3 ? 7 : i].floors[0][2]);
for (let i = 0; i < 16; i++) aliases.set('blade' + i, signs.get(names[34 + i]).blade);
for (const [name, sign] of signs) aliases.set('sign' + name, sign.fascia);

function facadeMaterial(texture) {
  const material = new THREE.MeshLambertMaterial({ map: texture, side: THREE.DoubleSide });
  material.name = '臺北街屋 · 窗面與燈箱';
  // Keep exterior shadows on the walls. The light boxes and the lamps inside
  // the recessed shopfronts contribute their own light in the shade. On glass,
  // reflect a strip of the opposite street with a view-dependent Fresnel term.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      #ifdef USE_MAP
        vec2 px = vec2(vMapUv.x, 1.0 - vMapUv.y) * 3072.0;
        bool day = px.y < 1024.0;
        bool night = px.x < 1536.0 && px.y >= 1024.0 && px.y < 2048.0;
        bool office = day && px.x >= 1536.0;
        bool glass = (office && px.y < 767.0) ||
          (px.x < 768.0 && px.y > 2688.0 && px.y < 2816.0);
        bool lit = (px.y > 2048.0 && px.y < 2688.0) ||
          (px.x < 1536.0 && px.y > 2816.0) ||
          (px.x > 1536.0 && px.y > 1024.0 && px.y < 2048.0);
        if (lit) {
          outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.22, 0.62);
        } else if (night || (day && px.y > (office ? 767.0 : 690.0))) {
          outgoingLight = mix(outgoingLight, diffuseColor.rgb, night ? 0.71 : 0.39);
        } else if (glass) {
          vec3 ray = normalize(vViewPosition);
          vec3 R = inverseTransformDirection(reflect(-ray, normal), viewMatrix);
          float edge = 1.0 - abs(dot(ray, normal));
          vec2 reflected = vec2(0.25 + 0.165 * (R.x + R.z), 0.89 + 0.10 * R.y);
          float mask = 1.0 - smoothstep(0.36, 0.68, diffuseColor.r);
          vec3 street = texture2D(map, reflected).rgb * vec3(0.68, 0.82, 0.92);
          outgoingLight = mix(outgoingLight, street, mask * (0.07 + 0.37 * edge*edge));
        }
      #endif
      #include <opaque_fragment>
    `);
  };
  return material;
}

const stone = ['#aca291', '#b8bfb0', '#be9e8d', '#949da6', '#b8aca3', '#afb6b8', '#c2bbad', '#6d8089'];
const canvas = ['#143d3b', '#a33528', '#354e5d', '#617273', '#746053'];
const stainless = '#75797b';
const frame = '#454344';
function interior(name, style) {
  if (/茶|冰/.test(name)) return 9;
  if (/麵|鹹粥|水餃/.test(name)) return 3;
  if (/排骨|油飯|四神|刈包/.test(name)) return 10;
  if (/藥|診/.test(name)) return 1;
  if (/車|五金|木器/.test(name)) return 2;
  if (/咖|珈|書|旅/.test(name)) return 4;
  if (/宅|公寓|商務|華廈|行政|大樓|百貨|商辦/.test(name)) return 6;
  if (/飯糰|豆漿|餅|糕/.test(name)) return 0;
  return style;
}

// Projecting signs have two independently oriented faces. Text remains
// readable from both approaches and from the cross street at intersections.
function blade(q, x, front, bottom, height, art, full) {
  const width = Math.min(1.23, height * 0.29),
    z = front + 0.47 + width / 2,
    y = bottom + height / 2;
  q.b(x, y, z, 0.172, height + 0.07, width + 0.07, frame);
  for (const side of sides) {
    q.f(x + side * 0.096, y, z, width, height, side * pi / 2, art);
    if (full) q.b(x, y + side * height * 0.37, front + 0.22, 0.079, 0.073, 0.53, stainless);
  }
}

function streetLevel(q, lot, full, bays, style, plaster) {
  const { w, h, d, name, seed, office, eatery, originalName } = lot;
  const front = d / 2;
  const span = w / bays;
  const main = Math.floor(bays / 2);
  const art = signs.get(name);
  const awning = eatery || (!office && seed % 3 !== 1);
  const striped = awning && (eatery || seed % 4 === 0);
  const fabric = eatery ? '#9c291f' : canvas[seed % canvas.length];
  const recess = 1.04;
  q.b(0, 1.51, -recess / 2, w, 3.0, d - recess, '#534f47');
  q.b(0, 3.49, front + 0.105, w, 1.01, 0.29, frame);
  for (let i = 0; i < bays; i++) {
    const x = -w / 2 + (i + 0.5) * span;
    const kind = i === main ? interior(name, style)
      : eatery ? (seed % 2 ? 3 : 0) : (style + i * 3 + seed) % (office ? 8 : 12);
    const room = elevations[kind];
    const closed = i !== main && !eatery && !office && (seed + i) % 5 === 0;
    const other = /茶/.test(name) ? '高山茶' : names[105 + (seed + i) % 14];
    const fascia = i === main ? art?.fascia
      : eatery ? signs.get('現做外帶').fascia : office ? room.fascia : signs.get(other).fascia;
    q.f(x, 1.59, front - recess + 0.017, span - 0.045, 2.86, 0, closed ? shutter : room.store);
    q.f(x, 3.49, front + 0.269, span - 0.07, 0.94, 0, fascia ?? room.fascia);
    if (!full || closed) continue;
    q.b(x, 2.91, front - 0.4, Math.min(2.7, span * 0.69), 0.056, 0.09, '#fff6db');
    if (kind >= 8 || (eatery && i === main)) {
      q.b(x, 0.79, front - 0.24, span * 0.79, 1.13, 0.95, stainless);
      q.f(x, 0.81, front + 0.255, span * 0.78, 1.05, 0, room.counter);
      q.b(x, 1.35, front - 0.23, span * 0.82, 0.074, 1.09, '#bdbcb8');
      if (eatery) {
        q.b(x, 2.04, front - 0.12, span * 0.8, .082, .73, stainless);
        q.b(x, 1.98, front + .19, span * .77, .039, .077, '#ffe6ad');
        for (const side of sides)
          q.b(x + side * span * .38, 1.68, front + .21, .046, .7, .046, frame);
        for (let j = 0; j < 5; j++)
          q.b(x + (j - 2) * span * .134, 1.423, front - .034, span*.12, .07, .49, '#838485');
      }
    } else if (kind >= 4) {
      for (const dir of sides)
        q.b(x + dir * span * 0.23, 1.57, front - 0.95, 0.054, 2.82, 0.08, frame);
    }
  }
  if (art && (originalName || !office || seed % 3 === 0)) {
    const height = Math.min(4.55, h * 0.53);
    blade(q, (seed % 2 ? 1 : -1) * (w / 2 - 0.47), front, 3.31 + (seed % 4) * 0.27, height, art.blade, full);
  }
  if (!full) return;
  q.b(0, 0.14, front - 0.39, w, 0.13, 1.59, '#8b857c');
  for (let i = 0; i <= bays; i++) {
    const x = (i / bays - 0.5) * (w - 0.38);
    q.b(x, 1.58, front - 0.14, 0.36, 2.91, 0.42, plaster);
    q.f(x, 1.59, front + 0.079, 0.354, 2.83, 0, ceramic);
    q.b(x, 0.42, front - 0.14, 0.4, 0.5, 0.46, '#696963');
  }
  if (awning) {
    q.r(0, 2.8, front + 0.67, w, 0.069, 1.49, fabric, 0.229);
    q.b(0, 2.54, front + 1.38, w, 0.23, 0.065, fabric);
    if (striped) {
      for (let i = 0; i < bays; i++)
        q.f(-w / 2 + span * (i + 0.5), 2.54, front + 1.425, span, 0.227, 0, canopy);
    }
    for (const side of sides)
      q.r(side * (w / 2 - 0.16), 2.51, front + 0.6, 0.05, 0.046, 1.54, stainless, -0.2);
  }
}

// Keep the roof sections, stairheads and service equipment of each original
// parcel. Only the facade modules below the parapet are replaced.
function roof(q, lot, plaster, full) {
  const { h, d, w, modules, kit } = lot;
  q.b(0, h + 0.09, 0, w + 0.19, 0.18, d + 0.19, plaster);
  if (!modules.length) {
    q.b(-w * 0.12, h + 0.71, 0, w * 0.36, 1.26, d * 0.42, stainless);
    q.b(-w * 0.12, h + 1.37, 0, w * 0.36 + 0.32, 0.095, d * 0.42 + 0.4, frame);
    return;
  }
  assembleBuilding(kit, {
    b(x, y, z, bw, bh, bd, paint, yaw) {
      if (y < h || (!full && bw * bd < 0.5)) return;
      q.b(x, y, z, bw, bh, bd, paint, yaw);
      if (full && bw > 2.5 && bh > 1.85 && bd > 1.6 && !yaw)
        q.f(x, y, z + bd * 0.5 + 0.018, bw - 0.14, bh - 0.08, 0, elevations[5].floors[1][0]);
    },
    r(x, y, z, bw, bh, bd, paint, pitch, roll) {
      if (y >= h) q.r(x, y, z, bw, bh, bd, paint, pitch, roll);
    },
    f() {},
  }, w, d, h, modules);
}

function draw(lot, full, local) {
  const { x, z, w, h, d, a, seed, office, kit } = lot;
  const q = local(x, z, a);
  const front = d / 2;
  // Mix the seed before choosing a style. Many adjacent lots have a regular
  // stride (e.g. 14), which would make alternating shopfronts too obvious.
  const hash = Math.imul(seed ^ (seed >>> 4), 0x45d9f3b) >>> 0;
  const style = office ? 4 + ((hash >> 9) & 3) : kit === 'works' ? 3 : (hash >> 11) & 3;
  const plaster = stone[style];
  const bays = Math.max(1, Math.round(w / (office ? 7.4 : 6.25)));
  const levels = Math.max(1, Math.round((h - 4) / (office ? 3.5 : 3)));
  const floorH = (h - 4) / levels;
  const glass = elevations[style];
  const shop = office ? ((seed % 4) + 4) : seed % 8;
  streetLevel(q, lot, full, bays, shop, plaster);
  q.b(0, (h + 2.995) / 2, 0, w, h - 2.995, d, plaster);
  // The exposed side and back entrances sit on the same ground floor as
  // the front counter. A recessed opening leaves the arcade unobstructed.
  for (let face = 0; face < 4; face++) {
    const across = face % 2 === 0 ? w : d;
    const columns = Math.max(1, Math.round(across / (full ? 6.2 : 8.5)));
    const width = across / columns;
    const normal = face === 1 ? 1 : -1;
    const facePanel = (offset, y, width, height, depth, image) => {
      if (face === 0) q.f(offset, y, front + depth, width, height, 0, image);
      else if (face === 2) q.f(-offset, y, -front - depth, width, height, pi, image);
      else q.f(normal * (w / 2 + depth), y, -normal * offset, width, height, normal * pi / 2, image);
    };
    for (let j = 0; j < columns; j++) {
      const cx = -across / 2 + (j + 0.5) * width;
      const row = (j + face + (hash % 3)) % 3;
      for (let k = 0; k < levels; k += 3) {
        const span = Math.min(3, levels - k);
        const y = 4 + (k + span / 2) * floorH;
        facePanel(cx, y, width, span * floorH, 0.018, glass.floors[row][span - 1]);
      }
      if (!face) continue;
      const entry = (j + face + seed) % 5 === 0 ? shutter : elevations[lot.eatery ? 0 : (shop + j) % 8].store;
      const entranceSpan = face === 2 ? w : d - 1.04;
      const dx = ((j + 0.5) / columns - 0.5) * entranceSpan;
      facePanel(dx + (face === 2 ? 0 : normal * 0.52), 1.57, entranceSpan / columns, 2.82, 0.017, entry);
      if (face !== 2 && j === (face === 1 ? 0 : columns - 1)) {
        const sideSign = lot.eatery ? signs.get('現做外帶').fascia : signs.get(lot.name)?.fascia;
        if (sideSign) facePanel(cx, 3.48, width - 0.18, 0.84, 0.021, sideSign);
      }
    }
  }
  roof(q, lot, plaster, full);
  if (!full) return;
  // Exposed services between the brackets. Short straight runs approximate
  // the sag of older telephone cables, with no new street-level obstacles.
  if (!office && h > 5.4 && (lot.eatery || seed % 3 !== 0)) {
    const span = w - .55, anchor = Math.min(5.28,h - .28);
    for (const dir of sides) {
      q.b(dir*span/2, anchor, front+.36, .064, .065, .75, stainless);
      q.b(dir*span/2, anchor, front+.68, .048, .33, .045, frame);
    }
    for (let cable = 0; cable < 2; cable++) {
      const sag = Math.min(.6, w * (.024 + .014*cable));
      const height = t => anchor + .08 - .13*cable - sag*(1 - t*t);
      for (let j = 0; j < 5; j++) {
        const y0 = height(j*.4 - 1), y1 = height((j+1)*.4 - 1);
        q.r(span * ((j + .5)/5 - .5), (y0+y1)/2, front+.68 - .05*cable,
          Math.hypot(span/5, y1-y0) + .012, .021, .023, '#28242a', 0, Math.atan2(y1-y0,span/5));
      }
    }
  }
  // Projected lips, downpipes, condenser boxes and their support brackets
  // catch sunlight independently from the photographic window recesses.
  q.b(0, 4.01, front + 0.14, w, 0.064, 0.38, stainless);
  for (let k = 0; k < levels; k++) {
    const y = 4 + floorH * k;
    if (office) {
      if (k) q.b(0, y, front + 0.038, w, 0.079, 0.142, stainless);
      continue;
    }
    const side = (k + seed) % 2 ? 1 : -1;
    const size = Math.min(1, floorH / 2);
    q.r(0, y + 0.83 * floorH, front + 0.151, w - 0.14, 0.045, 0.48, style === 1 ? '#447475' : stainless, 0.12);
    if (k % 3 === 1) continue;
    const ax = side * (w * 0.5 - 0.96);
    const ay = y + 0.34 * floorH;
    q.b(ax, ay, front + 0.195, 1.01, 0.7 * size, 0.425, '#c0bcb2');
    q.b(ax, ay - 0.39 * size, front + 0.22, 1.04, 0.054, 0.49, frame);
    q.f(ax, ay, front + 0.425, 0.98, 0.69 * size, 0, condenser);
  }
  for (let j = 0; j <= bays; j++) {
    const xx = (j / bays - 0.5) * (w - 0.17);
    q.b(xx, (h + 4) / 2, front + 0.09, office ? 0.135 : 0.083, h - 4, 0.113, office ? stainless : '#9e9a8f');
  }
}

// Surviving low brick houses of the military dependents' village. Work
// around the original rectangular base so every alley stays navigable.
function villageHouse(q, w, d, seed) {
  for (const side of sides) {
    const z = side * (d/2 + .024), yaw = side > 0 ? 0 : pi;
    for (let i = -1; i <= 1; i++) {
      const x = i * w/3;
      q.f(x, 1.69, z, w/3, 2.98, yaw, brick);
      q.b(x, 1.63, z + side*.05, 2.58, 1.61, .067, '#4b5851');
      q.f(x, 1.63, z + side*.091, 2.43, 1.48, yaw, elevations[seed%3].floors[0][0]);
      for (const offset of [-.78, 0, .78])
        q.b(x+offset, 1.63, z + side*.122, .047, 1.54, .062, '#857963');
      q.b(x, 2.5, z + side*.24, 2.99, .092, .59, '#485a51');
    }
    q.f(side * (w/2+.028),1.68,0,d,2.98,side*pi/2,brick);
    q.b(0, .45, side*(d/2+.04), w, .44, .14, '#a09c90');
    q.r(0, 3.81, side * d/4, w+.82, .15, d*.61, seed%2 ? '#84503a' : '#624639', side*.32);
    for (let row=1; row<=9; row++) {
      const t = row*.43;
      q.b(0, 4.5-t*.33, side*t, w+.82, .04, .08, '#613c35');
    }
  }
  q.b(0, 4.49, 0, w+.95, .18, .27, '#70452e');
}

function market(q, seed) {
  const room = elevations[8 + (seed % 4)];
  q.b(0, 0.684, 0, 3.5, 1.11, 2.4, stainless);
  q.b(0, 1.26, 0, 3.59, 0.09, 2.52, '#c7bdb0');
  q.b(0, 2.87, 0, 3.91, 0.135, 2.92, seed % 2 ? '#b8422c' : '#275556');
  for (const side of sides) {
    const a = side > 0 ? 0 : pi;
    q.f(0, 0.69, side * 1.215, 3.49, 1.055, a, room.counter);
    q.f(0, 1.961, side * 0.036, 3.27, 1.52, a, room.store);
    q.f(0, 2.551, side * 1.372, 3.67, 0.604, a, room.fascia);
    q.b(0, 2.551, side * 1.286, 3.75, 0.684, 0.134, frame);
    for (const dir of sides)
      q.b(side * 1.63, 1.99, dir * 1.014, 0.051, 1.71, 0.051, stainless);
    q.f(side * 1.769, 0.672, 0, 2.36, 1.05, side * pi / 2, shutter);
  }
}

// Add depth to the landmark shells without changing their origins, footprint
// colliders, target markers or the line of travel in front of the buildings.
function landmarks(local) {
  for (const yaw of [0, pi / 2, pi, -pi / 2]) {
    const base = local(-15, 37, yaw);
    base.b(0, 13, 10.07, 2.55, 2.55, 0.72, '#366b66');
    base.f(0, 13, 10.46, 2.46, 2.46, 0, coin);
    const across = yaw === 0 || yaw === pi;
    const half = across ? 22.5 : 26.5;
    const q = local(-110 + Math.sin(yaw) * half, 32 + Math.cos(yaw) * half, yaw);
    const width = across ? 53 : 45;
    const count = across ? 9 : 7;
    const span = width / count;
    const terracotta = '#a05b48';
    const lintel = '#c0b2a0';
    for (let i = 0; i < count; i++) {
      const x = span * (i + 0.5 - count / 2);
      // Dark window reveals between the terracotta piers.
      q.f(x, 4.48, 0.023, span, 8.5, 0, brick);
      q.b(x, 2.03, 0.08, span - 0.58, 3.55, 0.125, frame);
      q.f(x, 2.04, 0.156, span - 0.73, 3.41, 0, i % 2 === 0 ? glassDoors : elevations[4].store);
      q.b(x, 6.22, 0.105, span - 1.08, 2.75, 0.19, frame);
      q.f(x, 6.24, 0.215, span - 1.25, 2.57, 0, elevations[7].floors[i % 3][0]);
      q.b(x, 4.85, 0.28, span - 1, 0.091, 0.53, lintel);
      for (const side of sides) {
        q.b(x + side * 0.14 * span, 6.24, 0.31, 0.071, 2.73, 0.33, stainless);
        q.b(x + side * 0.18 * span, 2.04, 0.17, 0.07, 3.55, 0.13, frame);
      }
    }
    for (let i = 0; i <= count; i++) {
      const x = span * (i - count / 2);
      q.b(x, 4.48, 0.19, 0.75, 8.52, 0.62, terracotta);
      q.f(x, 4.48, 0.515, 0.747, 8.52, 0, tile(2560, 2688, 34, 256));
      q.b(x, 0.49, 0.21, 0.83, 0.61, 0.69, '#82756c');
      q.b(x, 8.17, 0.37, 0.87, 0.28, 0.41, lintel);
    }
    q.b(0, 3.89, 0.46, width, 0.23, 0.98, lintel);
    q.b(0, 7.83, 0.17, width, 0.16, 0.61, terracotta);
    q.b(0, 8.47, 0.34, width, 0.071, 0.56, frame);
    // The canopy is clear of a rider's head and supported by the facade.
    const entryWidth = 3 * span;
    q.b(0, 3.73, 1.66, entryWidth, 0.26, 3.31, frame);
    q.b(0, 3.94, 3.26, entryWidth, 0.178, 0.27, '#a59986');
    q.b(0, 5.03, 0.64, 10.5, 2.13, 0.26, '#4a392c');
    q.f(0, 5.05, 0.79, 10.36, 1.99, 0, signs.get('台北世界貿易中心').fascia);
    for (let i = -3; i <= 3; i++) {
      q.b(i * 2.37, 3.57, 2.3, 0.24, 0.07, 1.64, '#ffedc2');
      if (Math.abs(i) === 3) q.r(i * 2.37, 4.67, 1.89, 0.049, 0.051, 3.08, stainless, 0.537);
    }
  }
  // Vertical fins and recessed lobby lights at the podium of Taipei 101.
  for (const dir of sides) {
    const wing = local(-15 + dir * 26.5, 24, dir * pi / 2);
    const edge = local(-15, 24 + dir * 16, dir === 1 ? 0 : pi);
    for (const [q, count] of [[wing, 6], [edge, 10]]) {
      const width = count * 5.28;
      q.b(0, 4.2, 0.18, width, 0.26, 0.61, '#425754');
      for (let i = 0; i < count; i++) {
        const x = (i + 0.5 - count / 2) * 5.28;
        q.f(x, 5.45, 0.069, 5.27, 2.18, 0, elevations[7].floors[i % 3][0]);
        q.f(x, 2.37, 0.059, 5.27, 3.44, 0, i % 2 === 0 ? glassDoors : elevations[4].store);
        q.b(x - 2.55, 3.57, 0.156, 0.17, 6.11, 0.35, '#98a29b');
      }
    }
    wing.b(0, 3.98, 1.09, 10.87, 0.34, 2.63, '#3a5153');
    wing.b(0, 5.38, 0.31, 4.5, 2.43, 0.43, '#403b36');
    wing.f(0, 5.38, 0.55, 4.45, 2.39, 0, taipei101);
    // The municipal hall has two forecourts and four exposed end walls.
    for (const side of sides) {
      const q = local(-18 + side * 17, -56 + dir * 21, dir === 1 ? 0 : pi);
      for (const column of sides)
        q.f(column * 2.35, 7.93, 0.027, 4.66, 13.52, 0, elevations[4].floors[0][2]);
      for (const y of [1.15, 5.41, 9.91, 14.71])
        q.b(0, y, 0.09, 9.84, 0.17, 0.39, '#b6aa98');
    }
  }
}

export function createFacades() {
  const texture = typeof document === 'undefined' ? null :
    new THREE.TextureLoader().load(new URL('./real/facades.webp', document.baseURI).href);
  if (texture) {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
  }
  return {
    texture, material: facadeMaterial(texture), draw, market, landmarks, villageHouse,
    idFor: (id) => aliases.get(id) ?? id,
    uv: (id) => id.uv,
  };
}
