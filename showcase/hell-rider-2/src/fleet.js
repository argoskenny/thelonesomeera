import { sidewalkPeople, sidewalkById } from './sidewalk.js';
import { LEVELS } from './levels.js';

// Authored road users. Width and length are the horizontal game-space envelope in metres.
// 'routes' marks the streets where a build is more commonly drawn, not a traffic statistic.
const motorVehicles = [
  ['city-hatch', '巷弄掀背車', 'car', 1.68, 3.62, 'hatch', 'short', '13'],
  ['commuter-wagon', '通勤旅行車', 'car', 1.8, 4.47, 'estate', 'rails', '246'],
  ['liftback', '斜背房車', 'car', 1.81, 4.44, 'fastback', 'spoiler', '25'],
  ['old-saloon', '方燈老房車', 'car', 1.73, 4.14, 'notch', 'chrome', '136'],
  ['micro-ev', '都會微型電車', 'car', 1.61, 3.27, 'micro', 'charge', '12'],
  ['box-mpv', '家庭方廂休旅', 'suv', 1.86, 4.55, 'mpv', 'sliding', '236'],
  ['trail-suv', '山徑四驅休旅', 'suv', 1.93, 4.36, 'utility', 'spare', '45'],
  ['touring-suv', '車頂箱旅行休旅', 'suv', 1.88, 4.52, 'estate', 'roofbox', '24'],
  ['coupe-suv', '跑旅斜背休旅', 'suv', 1.92, 4.43, 'fastback', 'steps', '25'],
  ['estate-cab', '旅行小黃', 'taxi', 1.81, 4.49, 'estate', 'taximeter', '236'],
  ['access-cab', '無障礙箱型小黃', 'taxi', 1.87, 4.64, 'mpv', 'ramp', '246'],
  ['hybrid-cab', '油電斜背小黃', 'taxi', 1.78, 4.38, 'lift', 'fin', '25'],
  ['blue-bed', '藍色欄板小貨', 'van', 1.75, 4.28, 'cabover', 'dropside', '1356'],
  ['produce-van', '菜市場菜籃小貨', 'van', 1.79, 4.51, 'cabover', 'produce', '13'],
  ['gas-rack', '桶裝瓦斯配送車', 'van', 1.8, 4.53, 'cabover', 'bottles', '15'],
  ['cooler-van', '鮮乳冷藏小貨', 'van', 1.87, 4.79, 'cabover', 'cooler', '14'],
  ['baker-van', '麵包高頂廂車', 'van', 1.81, 4.43, 'panel', 'bakery', '13'],
  ['service-van', '水電工程梯架車', 'van', 1.87, 4.66, 'panel', 'ladder', '456'],
  ['flower-pickup', '花市帆布棚小貨', 'van', 1.76, 4.31, 'cabover', 'canvas', '13'],
  ['city-lowfloor', '低地板市區公車', 'bus', 2.35, 8.59, 'transit', 'lowfloor', '246'],
  ['electric-bus', '電動幹線公車', 'bus', 2.37, 8.82, 'transit', 'battery', '24'],
  ['shuttle-bus', '社區接駁中巴', 'bus', 2.13, 6.31, 'shuttle', 'shuttle', '13'],
  ['coach', '城際遊覽車', 'bus', 2.4, 9.43, 'coach', 'luggage', '456'],
  ['parcel-box', '物流尾門貨車', 'truck', 2.24, 6.43, 'cabover', 'liftgate', '246'],
  ['reef-truck', '冷鏈配送大貨車', 'truck', 2.3, 6.76, 'cabover', 'freezer', '246'],
  ['work-tipper', '工程傾卸車', 'truck', 2.33, 6.3, 'cabover', 'tipper', '45'],
  ['tank-truck', '工務灑水車', 'truck', 2.28, 6.45, 'cabover', 'tank', '45'],
  ['mixer', '預拌混凝土車', 'truck', 2.37, 7.17, 'cabover', 'mixer', '45'],
  ['recycling', '資源回收籠車', 'truck', 2.22, 6.13, 'cabover', 'cage', '35'],
  ['street-sweeper', '道路清掃車', 'truck', 2.14, 5.72, 'cabover', 'sweeper', '45'],
];

const motorcycles = [
  ['retro-step', '圓燈復古速克達', 'scooter', 0.76, 1.82, 'retro', 'round', '13'],
  ['old-commuter', '方燈老速克達', 'scooter', 0.74, 1.8, 'compact', 'square', '136'],
  ['compact-ev', '小輪電動速克達', 'scooter', 0.72, 1.64, 'electric', 'smallwheel', '12'],
  ['two-seat-ev', '雙座換電機車', 'scooter', 0.8, 1.88, 'electric', 'battery', '236'],
  ['maxi-screen', '長風鏡大型速克達', 'scooter', 0.89, 2.19, 'maxi', 'screen', '246'],
  ['touring-case', '雙側箱旅跑機車', 'scooter', 0.94, 2.13, 'maxi', 'panniers', '45'],
  ['street-standard', '街道檔車', 'scooter', 0.82, 2.03, 'standard', 'tank', '25'],
  ['trail-moto', '高土除越野檔車', 'scooter', 0.85, 2.14, 'trail', 'guard', '45'],
  ['classic-cub', '彎樑打檔車', 'scooter', 0.76, 1.91, 'cub', 'rack', '13'],
  ['street-sport', '全罩整流罩檔車', 'scooter', 0.84, 2.06, 'sport', 'fairing', '25'],
  ['classic-basket', '前菜籃買菜機車', 'scooter', 0.77, 1.94, 'retro', 'basket', '13'],
  ['rain-commuter', '護腿雨罩通勤機車', 'scooter', 0.8, 1.88, 'compact', 'apron', '4'],
  ['metal-topbox', '金屬尾箱速克達', 'scooter', 0.8, 1.98, 'tour', 'metalbox', '24'],
  ['short-cruiser', '低座巡航檔車', 'scooter', 0.87, 2.1, 'cruiser', 'backrest', '25'],
  ['delivery-stack', '雙層餐箱外送車', 'delivery', 0.84, 2.06, 'compact', 'stackbox', '236'],
  ['tea-carrier', '茶飲箱配送機車', 'delivery', 0.86, 2.01, 'electric', 'drinkbox', '13'],
  ['milk-carrier', '鮮乳籃配送機車', 'delivery', 0.88, 2.03, 'cub', 'milkcrate', '14'],
  ['postal-moto', '郵務雙袋機車', 'delivery', 0.9, 1.99, 'standard', 'mailbags', '12'],
  ['market-runner', '市場前後筐機車', 'delivery', 0.83, 2.12, 'cub', 'doublecrate', '13'],
  ['courier-roll', '快遞捲袋機車', 'delivery', 0.83, 1.96, 'tour', 'rollbag', '256'],
];
const bicycles = [
  ['city-basket', '菜籃淑女車', 'bicycle', 0.63, 1.76, 'step', 'basket', '13'],
  ['commuter-flat', '平把通勤車', 'bicycle', 0.66, 1.77, 'diamond', 'rack', '126'],
  ['drop-road', '彎把公路車', 'bicycle', 0.53, 1.7, 'road', 'drops', '25'],
  ['tour-bike', '環島旅行單車', 'bicycle', 0.7, 1.87, 'tour', 'tourbags', '45'],
  ['fold-mini', '小輪摺疊單車', 'bicycle', 0.59, 1.48, 'fold', 'hinge', '12'],
  ['mtb', '避震登山車', 'bicycle', 0.74, 1.82, 'mtb', 'suspension', '45'],
  ['longtail', '後長架載物單車', 'bicycle', 0.69, 2.01, 'longtail', 'rearcrate', '13'],
  ['front-loader', '前置貨斗單車', 'bicycle', 0.73, 2.34, 'longjohn', 'cargo', '13'],
  ['mixte', '斜雙樑城市車', 'bicycle', 0.62, 1.77, 'mixte', 'chainguard', '12'],
  ['compact-bmx', '小輪街式單車', 'bicycle', 0.68, 1.56, 'bmx', 'pegs', '35'],
  ['shared-bike', '公共租賃單車', 'bicycle', 0.66, 1.8, 'step', 'dock', '236'],
  ['gravel-bike', '碎石旅行車', 'bicycle', 0.62, 1.79, 'road', 'framebag', '45'],
  ['child-seat', '親子座椅單車', 'bicycle', 0.68, 1.86, 'step', 'childseat', '13'],
  ['market-tray', '大前架商用車', 'bicycle', 0.73, 1.91, 'mixte', 'fronttray', '13'],
  ['shared-pedelec', '租賃電輔單車', 'ebike', 0.69, 1.82, 'step', 'frontdock', '246'],
  ['tour-pedelec', '中置電輔旅行車', 'ebike', 0.71, 1.91, 'tour', 'midmotor', '45'],
  ['compact-pedelec', '摺疊電輔單車', 'ebike', 0.65, 1.58, 'fold', 'rearcell', '12'],
  ['cargo-pedelec', '長尾雙箱電輔車', 'ebike', 0.76, 2.11, 'longtail', 'hardbags', '136'],
  ['fat-pedelec', '寬胎電輔車', 'ebike', 0.75, 1.86, 'mtb', 'fatrim', '45'],
  ['utility-pedelec', '低跨配送電輔車', 'ebike', 0.7, 1.85, 'step', 'deliverybox', '23'],
];
const people = [
  ['canvas-tote', '帆布提袋行人', 'pedestrian', 0.64, 0.48, 'adult', 'tote', '136'],
  ['school-pack', '書包通學行人', 'pedestrian', 0.49, 0.55, 'short', 'schoolpack', '126'],
  ['market-cart', '推菜籃車行人', 'pedestrian', 0.62, 0.96, 'adult', 'cart', '13'],
  ['rain-umbrella', '持傘行人', 'pedestrian', 0.92, 0.83, 'adult', 'umbrella', '4'],
  ['poncho', '連帽雨披行人', 'pedestrian', 0.56, 0.49, 'tall', 'poncho', '4'],
  ['apron-stall', '圍裙攤商行人', 'pedestrian', 0.54, 0.48, 'adult', 'apron', '13'],
  ['camera-walker', '相機側包行人', 'pedestrian', 0.61, 0.53, 'tall', 'camera', '35'],
  ['suitcase-walker', '拉登機箱行人', 'pedestrian', 0.69, 0.84, 'adult', 'suitcase', '236'],
  ['jogger', '遮陽帽慢跑行人', 'pedestrian', 0.52, 0.51, 'tall', 'visor', '25'],
  ['parcel-walker', '抱紙箱行人', 'pedestrian', 0.61, 0.64, 'adult', 'parcel', '246'],
];

for (const p of sidewalkPeople) people.push([p.id, p.name, 'pedestrian', p.width, p.length, p.frame, p.id, p.routes]);

const groups = { vehicle: motorVehicles, motorcycle: motorcycles, cycle: bicycles, person: people };
export const FLEET = Object.entries(groups).flatMap(([group, entries]) =>
  entries.map(([id, name, type, width, length, frame, kit, routes], index) =>
    Object.freeze({ id, name, type, width, length, frame, kit, routes, group, paint: index % 8 }),
  ),
);
const byId = new Map(FLEET.map((model) => [model.id, model]));
export const fleetModel = (id) => byId.get(id);
const byTypeAndLevel = new Map();
for (const model of FLEET) {
  for (const { id: level } of LEVELS) {
    const key = (sidewalkById.has(model.id) ? 'sidewalk' : model.type) + level;
    if (!byTypeAndLevel.has(key)) byTypeAndLevel.set(key, []);
    const pool = byTypeAndLevel.get(key);
    pool.push(model);
    if (model.routes.includes(String(level))) pool.push(model, model, model);
  }
}
export function pickFleetModel(type, levelId, random) {
  const pool = byTypeAndLevel.get(type + levelId);
  if (!pool) return null;
  const index = Math.floor(random() * (pool.length + (type === 'sidewalk' ? 0 : 2)));
  return pool[index] ?? null;
}
