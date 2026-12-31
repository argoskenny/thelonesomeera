import type { Pair } from './studio/finishes'

export type Language = 'en' | 'zh'
const phrase = (en: string, zh: string) => ({ en, zh })
type Text = ReturnType<typeof phrase>
export const address = 'studio@forme.example'
export const samples = [
  {
    id: 'oak',
    name: phrase('Natural Oak', '天然橡木'),
    note: phrase(
      'Light catches the fine rays running across the grain.',
      '細密的木髓射線，讓淺金色的表面隨光轉亮。',
    ),
  },
  {
    id: 'walnut',
    name: phrase('Dark Walnut', '深色胡桃木'),
    note: phrase(
      'A thin coat of oil draws out the darker, undulating grain.',
      '薄薄一層木蠟油，讓深淺交疊的木紋沿曲面舒展。',
    ),
  },
  {
    id: 'leather',
    name: phrase('Black Leather', '墨黑皮革'),
    note: phrase(
      'Each hand-sewn edge follows the natural give of the hide.',
      '手工縫製的滾邊，順著皮革自然的張力收束。',
    ),
  },
  {
    id: 'boucle',
    name: phrase('Ivory Bouclé', '象牙白圈圈羊毛'),
    note: phrase(
      'Loops of wool soften the outline and scatter the light.',
      '細小的羊毛線圈打散光線，柔化家具的輪廓。',
    ),
  },
  {
    id: 'metal',
    name: phrase('Brushed Aluminum', '髮絲紋鋁'),
    note: phrase(
      'A single direction of brushing leaves a quiet, satin sheen.',
      '沿同一方向拉絲，留下緞面般的細微光澤。',
    ),
  },
]
export const chapters = [
  phrase('First light', '初見'),
  phrase('Anatomy', '構造'),
  phrase('Materials', '材質'),
  phrase('Collection', '系列'),
  phrase('A living space', '居所'),
  phrase('Contact', '聯絡'),
]
export const hours = [
  phrase('Morning mist', '晨霧'),
  phrase('Afternoon', '午後'),
  phrase('Golden hour', '夕照'),
  phrase('Nightfall', '入夜'),
]
export const parts = [
  phrase('Bent walnut', '曲木椅背'),
  phrase('Aniline leather', '苯染皮革'),
  phrase('Steel dowel', '不鏽鋼定位銷'),
  phrase('Seat frame', '實木座框'),
  phrase('Tapered leg', '錐形椅腳'),
]
export const furnished = [0, 1, 3, 4]
export function joinery(choice: number) {
  const labels = parts.slice()
  if (choice === 0) labels[0] = phrase('Bent oak', '橡木椅背')
  if (choice === 4) {
    labels[0] = phrase('Aluminum shell', '鋁製椅背')
    labels[3] = phrase('Alloy frame', '鋁合金座框')
  }
  if (choice === 2 || choice === 4) labels[1] = samples[2].name
  if (choice === 3) labels[1] = phrase('Wool bouclé', '圈圈羊毛')
  return labels
}
export const construction = phrase(
  'A single curve joins the back and arms. Steel dowels hold the seat just above the frame.',
  '一道弧線連起椅背與扶手。藏在座框裡的定位銷，將坐墊固定在框架上方。',
)
type Piece = {
  name: string
  kind: Text
  story: Text
  dimensions: [number, number, number]
  palette: Partial<Record<number, Pair>>
  initial: number
  paper: string
  angle: number
}
export const collection: Piece[] = [
  {
    name: 'Sella',
    kind: phrase('Sculptural armchair', '雕塑單椅'),
    story: phrase(
      'The back and arms trace a single bend. Seen from the side, the gap above the leather seat is the shape of a shallow saddle.',
      '一道彎弧從椅背延伸至兩側扶手。從側面看，皮墊上方的留白，恰好勾出一座淺鞍。',
    ),
    dimensions: [82, 74, 69],
    initial: 1,
    angle: -0.526,
    paper: '#decec0',
    palette: {
      0: ['oak', 'cocoa'],
      1: ['walnut', 'cocoa'],
      2: ['walnut', 'leather'],
      3: ['walnut', 'boucle'],
      4: ['metal', 'leather'],
    },
  },
  {
    name: 'Riva',
    kind: phrase('Modular sofa', '模組沙發'),
    story: phrase(
      'Three generous seats share a recessed timber plinth. Their rounded ends meet like stones rubbed smooth along the lake shore.',
      '三塊寬厚的坐墊共用一道內縮木座。圓潤的邊緣彼此相接，像湖岸上被水磨平的石頭。',
    ),
    dimensions: [319, 109, 84],
    initial: 3,
    angle: -0.087,
    paper: '#d7c5c0',
    palette: {
      0: ['oak', 'boucle'],
      1: ['walnut', 'olive'],
      2: ['walnut', 'leather'],
      3: ['walnut', 'boucle'],
    },
  },
  {
    name: 'Piana',
    kind: phrase('Solid wood dining table', '實木餐桌'),
    story: phrase(
      'An oval top thins towards the edge. Two fluted piers turn inwards, leaving the ends of the table open for two more guests.',
      '橢圓桌板向邊緣逐漸削薄。兩座帶凹紋的木柱向內收，桌子的兩端便多留了兩個人的位置。',
    ),
    dimensions: [240, 104, 74],
    initial: 0,
    angle: -0.39,
    paper: '#d6d1bf',
    palette: { 0: ['oak', 'oak'], 1: ['walnut', 'walnut'], 4: ['metal', 'oak'] },
  },
  {
    name: 'Lume',
    kind: phrase('Floor lamp', '落地燈'),
    story: phrase(
      'Rice paper is drawn over a spiral of fine ribs. As evening falls, each turn becomes a thin shadow around a pool of amber light.',
      '薄和紙覆在細密的螺旋燈骨上。入夜點燈，一圈圈纖細的影子浮上暖黃燈面。',
    ),
    dimensions: [56, 56, 162],
    initial: 4,
    angle: 0.24,
    paper: '#cebfaa',
    palette: { 0: ['oak', 'boucle'], 1: ['walnut', 'boucle'], 4: ['metal', 'boucle'] },
  },
  {
    name: 'Nodo',
    kind: phrase('Side table', '邊桌'),
    story: phrase(
      'Two opposing curves meet at a narrow waist. A shallow lip, turned into the top, keeps the evening glass within the circle.',
      '兩道彼此相向的弧線在細腰交會。桌緣車出一道淺唇，圈住隨手放下的玻璃杯。',
    ),
    dimensions: [44, 44, 49],
    initial: 1,
    angle: -0.16,
    paper: '#c7c5b4',
    palette: { 0: ['oak', 'oak'], 1: ['walnut', 'walnut'], 4: ['metal', 'metal'] },
  },
  {
    name: 'Onda',
    kind: phrase('Chaise longue', '休閒躺椅'),
    story: phrase(
      'A long timber ribbon dips at the hips and rises beneath the knees. A loose bolster lets the reader choose where to rest.',
      '一道長木弧在腰臀處下沉，又在膝下抬起。移動圓枕，就能找到適合閱讀的角度。',
    ),
    dimensions: [180, 72, 77],
    initial: 2,
    angle: -0.34,
    paper: '#c5bbae',
    palette: {
      0: ['oak', 'cocoa'],
      1: ['walnut', 'cocoa'],
      2: ['walnut', 'leather'],
      3: ['oak', 'boucle'],
      4: ['metal', 'leather'],
    },
  },
]
export function finish(i: number, choice: number) {
  const p = collection[i]
  return p.palette[choice] ?? p.palette[p.initial]!
}
declare global {
  interface Window {
    tleLanguage?: { current: Language; save: (lang: Language) => void }
  }
}
export function initialLanguage(): Language {
  const explicit = new URLSearchParams(location.search).get('lang')
  if (explicit === 'en' || explicit === 'zh') return explicit
  if (window.tleLanguage) return window.tleLanguage.current
  try {
    const saved = document.cookie.match(/(?:^|; )tle-lang=(en|zh)(?:;|$)/)?.[1]
    if (saved === 'en' || saved === 'zh') return saved
  } catch {
    /* Storage is optional. */
  }
  return /^zh(-|$)/i.test(navigator.languages?.[0] || navigator.language) ? 'zh' : 'en'
}

export function saveLanguage(lang: Language) {
  const q = new URL(location.href)
  q.searchParams.set('lang', lang)
  history.replaceState(history.state, '', q)
  if (window.tleLanguage) window.tleLanguage.save(lang)
  else
    try {
      document.cookie = `tle-lang=${lang}; Max-Age=31536000; Path=/; SameSite=Lax`
    } catch {
      /* URL persists in restricted web views. */
    }
  document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en'
}
