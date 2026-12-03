// Road positions and the traffic clock are shared by the simulation and street renderer.
export const ROAD_SEGMENT = 48;
export const ISLAND_SIZE = Object.freeze({ width: 1.36, length: 7.2, taper: 1.45 });
const refugeCenters = [[], [384, 1152], [], [576, 1536], [768, 2256], [768, 1920]];
const featurePatterns = [
  ['street', 'alley', 'intersection', 'street', 'alley', 'stop', 'intersection', 'works'],
  ['street', 'intersection', 'stop', 'alley', 'intersection', 'works', 'stop', 'street'],
  ['street', 'alley', 'intersection', 'street', 'alley', 'works', 'intersection', 'stop'],
  ['street', 'stop', 'intersection', 'works', 'street', 'alley', 'intersection', 'stop'],
  ['street', 'intersection', 'works', 'alley', 'stop', 'intersection', 'alley', 'street'],
  ['street', 'alley', 'intersection', 'stop', 'works', 'intersection', 'alley', 'stop'],
];

const configurations = [
  [
    '巷口早餐店',
    800,
    'morning',
    7.0,
    '入門',
    '穿過晨光裡的騎樓，留意剛打開的車門。',
    9,
    [2, 1, 5, 0, 5, 3, 0, 0, 3, 3, 0, 1, 4, 1, 0, 2],
  ],
  [
    '平常時段',
    1500,
    'rush',
    8.7,
    '普通',
    '日間街區店家開門營業，留意靠站公車和臨停的計程車。',
    14,
    [5, 3, 1, 1, 2, 4, 5, 2, 2, 1, 2, 2, 3, 4, 2, 1],
  ],
  [
    '夜市生存戰',
    1200,
    'night',
    6.5,
    '困難',
    '燈籠亮起，攤販、行人與停靠的車輛擠滿路口。',
    11,
    [2, 4, 3, 2, 3, 3, 1, 1, 5, 7, 2, 1, 4, 2, 0, 2],
  ],
  [
    '雨天的台灣大道',
    2000,
    'rain',
    8.8,
    '困難',
    '雨幕裡的大車正在轉彎，提早收油、預留車距。',
    14,
    [3, 1, 1, 1, 1, 2, 5, 2, 2, 2, 3, 5, 1, 5, 7, 5],
  ],
  [
    '下班尖峰',
    3000,
    'hell',
    8.1,
    '困難',
    '下班車潮湧進商圈，留意趕路機車與路口回堵。',
    17,
    [4, 4, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 4, 5, 5, 4],
  ],
  [
    '交通地獄',
    3000,
    'gridlock',
    10.8,
    '極難',
    '限時穿過回堵車陣。留意路側行人，跟著車陣起步時的空隙前進。',
    34,
    [5, 5, 4, 5, 5, 4, 5, 5, 5, 6, 5, 5, 5, 5, 5, 5],
  ],
];
// E17–E36 use stage-specific gameplay weights. A zero excludes an event from normal scheduling.
const extraWeights = [
  [1, 0, 0, 0, 4, 5, 0, 0, 4, 1, 0, 1, 2, 4, 3, 3, 2, 1, 5, 1],
  [4, 4, 1, 3, 3, 4, 6, 5, 2, 5, 6, 6, 5, 2, 2, 2, 1, 2, 2, 4],
  [1, 2, 1, 1, 3, 4, 2, 4, 7, 4, 3, 2, 3, 4, 3, 7, 4, 1, 4, 2],
  [5, 3, 6, 4, 1, 2, 5, 3, 1, 4, 4, 3, 5, 1, 1, 2, 3, 6, 3, 6],
  [5, 5, 5, 5, 4, 4, 5, 5, 5, 5, 5, 5, 5, 4, 4, 5, 5, 5, 4, 6],
  [6, 6, 5, 6, 5, 5, 5, 7, 7, 6, 6, 6, 6, 5, 5, 7, 5, 5, 5, 6],
];
export const LEVELS = configurations.map(
  ([name, distance, theme, roadHalfWidth, difficulty, description, trafficCap, weights], i) => ({
    id: i + 1,
    timeLimit: i === 5 ? 300 : null,
    gridlock: i === 5,
    name,
    distance,
    theme,
    roadHalfWidth,
    difficulty,
    description,
    trafficCap: trafficCap * 2,
    weights: [...weights, ...extraWeights[i]],
    islands: refugeCenters[i],
  }),
);

const any = ['street', 'alley', 'intersection', 'stop', 'works'];
const roadside = ['street', 'alley', 'stop'];
const junction = ['intersection'];
const definitions = [
  ['突然換道', '鄰車方向燈閃爍', any, 4.1, 100],
  ['機車蛇行', '留意左右穿梭的機車', any, 5.0, 120],
  ['突然開車門', '路邊停車，留一點空間', roadside, 4.7, 95],
  ['逆向機車', '同向車道出現迎面車燈', any, 4.3, 145],
  ['自行車切入', '注意路緣的自行車', ['alley', 'street', 'intersection'], 4.2, 100],
  ['計程車臨停', '黃車靠右，後車可能繞行', roadside, 6.0, 115],
  ['公車靠站', '公車打燈進站', ['stop'], 7.0, 120],
  ['突然迴轉', '前方車輛準備迴轉', ['intersection', 'street'], 5.2, 150],
  ['雙排停車', '外側車道被占用', roadside, 7.0, 125],
  ['行人穿越', '騎樓旁有人準備穿越', ['intersection', 'alley', 'street'], 6.0, 100],
  ['路口闖紅燈', '留意路口的橫向來車', junction, 4.5, 150],
  ['道路施工', '錐筒引導車流匯入', ['works'], 8.0, 110],
  ['巷口駛出', '巷口車頭正探出', ['alley'], 5.1, 110],
  ['前車急煞', '前車亮起煞車燈', any, 4.5, 110],
  ['大車轉彎', '大車即將橫過路口', junction, 6.4, 160],
  ['路面障礙', '路面異物，提早選擇路線', any, 6.0, 90],
  ['對向跨線超車', '對向機車後方的轎車正跨越中線', ['street', 'alley'], 5.5, 160],
  ['左轉切西瓜', '對向車提早斜切路口', junction, 4.8, 145],
  ['對向施工借道', '對向工區縮道，貨車探過中線', ['works'], 6.2, 160],
  ['左轉車後方來車', '待轉汽車旁還有迎面機車', junction, 5.7, 130],
  ['路邊倒車入格', '外側車亮燈倒退，車頭往內擺', roadside, 6, 125],
  ['停車格起駛', '停靠車車頭探出後準備匯入', roadside, 5.5, 100],
  ['公車出站交織', '公車駛離站區，內側有機車經過', ['stop'], 6, 120],
  ['公車下客跨越車道', '靠站公車與路緣之間有下車乘客', ['stop'], 4.5, 125],
  ['車縫探身穿越', '兩台停靠車中間有人探出', roadside, 5.5, 115],
  ['超越停讓車', '前車停讓行人，後方機車正往旁邊鑽', junction, 5, 135],
  ['回堵占住路口', '橫向車隊還沒離開，路口中央有車', junction, 6, 145],
  ['待轉區排隊溢出', '待轉機車隊尾伸入車道', junction, 5.8, 130],
  ['內側車搶右轉', '內側車準備右轉，外側機車仍在直行', junction, 5, 130],
  ['自行車閃車門', '自行車前方的車門正在打開', roadside, 5.3, 105],
  ['單車並排收隊', '並行自行車正往路邊排成一列', roadside, 5.7, 110],
  ['穿越途中折返', '留意已走上車道的行人回頭', ['intersection', 'alley', 'street'], 5.8, 110],
  ['慢車逆向繞停車', '路緣有自行車逆向繞過停車', roadside, 5.5, 125],
  ['散落貨物滑移', '前方貨車後的貨物正滑向內側', any, 5, 120],
  ['巷口倒車駛出', '巷口先出現車尾，車身正在後退', ['alley'], 5.7, 125],
  ['施工匯流交錯', '內側車先通過，旁側貨車等待匯入', ['works'], 5.6, 120],
];
export const EVENTS = Object.fromEntries(
  definitions.map(([name, cue, features, duration, cooldown], i) => {
    const id = 'E' + String(i + 1).padStart(2, '0');
    return [id, { id, name, cue, features, duration, cooldown }];
  }),
);
const mod = (n, base) => ((n % base) + base) % base;
export function roadFeatureAt(z, level) {
  const pattern = featurePatterns[(level?.id ?? level ?? 1) - 1] || featurePatterns[0];
  return pattern[mod(Math.round(z / ROAD_SEGMENT), pattern.length)];
}
export function islandAt(z, level) {
  const center = Math.round(z / ROAD_SEGMENT) * ROAD_SEGMENT;
  const list = refugeCenters[(level?.id ?? level ?? 1) - 1] || [];
  return list.includes(center) ? center : null;
}
export function intersectionAt(z, level) {
  const center = Math.round(z / ROAD_SEGMENT) * ROAD_SEGMENT;
  return roadFeatureAt(center, level) === 'intersection' && Math.abs(z - center) <= 8 ? center : null;
}
export function signalAt(z, time, level) {
  const block = Math.round(z / ROAD_SEGMENT);
  const phase = mod(time + block * 3.7 + (level?.id ?? level ?? 1) * 2.4, 18);
  return phase < 10 ? 'green' : phase < 12 ? 'amber' : 'red';
}
