export type Pair = readonly [string, string]
declare global {
  interface Window {
    tleLanguage?: { current: 'en' | 'zh'; save: (next: 'en' | 'zh') => void }
  }
}
export const words = {
  home: ['The Lonesome Era · Author homepage', 'The Lonesome Era · 作者首頁'],
  cockpit: ['Cockpit', '進入座艙'],
  outside: ['Exit cockpit', '返回外觀'],
  inside: ['AERA · 360° driver’s view', 'AERA · 駕駛座 360° 環視'],
  controls: ['Explore the cockpit', '探索內裝'],
  look: ['Drag to look around', '拖曳環視'],
  front: ['Face forward', '視角回正'],
  leaveDetail: ['Back to 360° view', '返回環視'],
  sound: ['Sound off', '音效關閉'],
  on: ['Sound on', '音效開啟'],
  language: ['Switch to Traditional Chinese', '切換為英文'],
  menu: ['Chapters', '章節選單'],
  close: ['Close', '關閉'],
  story: ['AERA · Interactive 3D film', 'AERA · 互動式 3D 賞車'],
  configure: ['Configure', '專屬選配'],
  next: ['Scroll to explore', '向下滾動探索'],
  reset: ['Replay', '重新播放'],
  finish: ['Finale', '品牌終章'],
  airflow: ['Sculpted by air', '以氣流雕塑車身'],
  airInfo: [
    'Air flows through the side intakes and over the active wing.',
    '氣流匯入側進氣口，沿車頂掠過主動尾翼。',
  ],
  previousPart: ['Previous part', '上一個零件'],
  nextPart: ['Next part', '下一個零件'],
  detail: ['Close-up', '零件特寫'],
  returnView: ['Full view', '返回全景'],
  assemble: ['Assemble', '組合'],
  separate: ['Explode', '拆解'],
  spread: ['Exploded view', '拆解程度'],
  turn: ['Drag to rotate', '拖曳旋轉'],
  select: ['Explore parts', '選擇零件'],
  chase: ['Unleash', '釋放性能'],
  end: ['Beyond form.', '超越形體。'],
  selected: ['Your AERA', '你的 AERA'],
  rotate: ['Drag to rotate', '拖曳旋轉車身'],
  zoomIn: ['Zoom in', '放大'],
  zoomOut: ['Zoom out', '縮小'],
  resetView: ['Reset view', '重設視角'],
  private: ['Private viewing', '預約鑑賞'],
  save: ['Save to calendar', '下載行事曆'],
  choose: [
    'Choose a local date and time to preview your personal invitation.',
    '選擇所在地的日期與時間，預覽你的專屬邀請函。',
  ],
  demo: [
    'Fictional experience. No reservation or personal data will be sent.',
    '本體驗為虛構品牌展示，不會送出預約或個人資料。',
  ],
  date: ['Date', '日期'],
  time: ['Local time', '當地時間'],
  name: ['Guest name', '來賓姓名'],
  invalid: ['Choose a future date and time.', '請選擇未來的日期與時間。'],
  preview: ['Preview invitation', '預覽邀請函'],
  revise: ['Edit details', '修改資料'],
  invitation: ['AERA · Private viewing', 'AERA · 私人鑑賞會'],
  credit: ['Model credits', '模型授權'],
  loading: ['Loading AERA', '正在載入 AERA'],
  error: [
    'AERA needs WebGL 2 and access to its 3D files. Check your connection and graphics settings.',
    'AERA 需要 WebGL 2 與完整的 3D 資源。請檢查網路及瀏覽器的圖形加速設定。',
  ],
  retry: ['Reload', '重新載入'],
  engine: ['Select a component', '選擇工程部件'],
} satisfies Record<string, Pair>
export const sections: Pair[] = [
  ['The reveal', '暗境揭幕'],
  ['Sculpted by air', '空氣雕塑'],
  ['Engineering', '精密工程'],
  ['Unleash', '釋放性能'],
  ['Configurator', '專屬客製'],
  ['Finale', '品牌收尾'],
]
export const finishes: { name: Pair; options: Pair[]; colors?: string[] }[] = [
  {
    name: ['Paint', '車漆'],
    options: [
      ['Liquid titanium', '液態鈦銀'],
      ['Volcanic orange', '熔岩橘'],
      ['Carmine', '胭脂紅'],
      ['Midnight', '午夜藍'],
      ['Glacier', '冰川白'],
      ['Graphite', '石墨黑'],
    ],
    colors: ['#918b85', '#ed5209', '#ae0a1b', '#174677', '#e3e6ed', '#303032'],
  },
  {
    name: ['Wheels', '輪圈'],
    options: [
      ['V–01 Split', 'V–01 分岔式'],
      ['V–02 Turbine', 'V–02 渦輪式'],
    ],
  },
  {
    name: ['Calipers', '卡鉗'],
    options: [
      ['Amber', '琥珀橘'],
      ['Rosso', '賽道紅'],
      ['Sulphur', '硫磺黃'],
      ['Porcelain', '瓷白'],
    ],
    colors: ['#ff7308', '#fb1112', '#ffd023', '#e8e9ec'],
  },
  {
    name: ['Lights', '車燈'],
    options: [
      ['Off', '關閉'],
      ['Daytime', '日行燈'],
      ['Full beam', '全亮'],
    ],
  },
  {
    name: ['Environment', '環境'],
    options: [
      ['Atelier', '攝影棚'],
      ['Arctic', '極地'],
      ['Ember', '暖霞'],
    ],
  },
]

function preferred() {
  const explicit = new URLSearchParams(location.search).get('lang')
  if (explicit === 'en' || explicit === 'zh') return explicit
  if (window.tleLanguage) return window.tleLanguage.current
  try {
    const saved = document.cookie.match(/(?:^|; )tle-lang=(zh|en)/)?.[1]
    if (saved === 'zh' || saved === 'en') return saved
  } catch {
    /* Private browsing */
  }
  return /^zh\b/i.test(navigator.languages?.[0] || navigator.language) ? 'zh' : 'en'
}
export let language = preferred()
export const local = (pair: Pair) => pair[language === 'en' ? 0 : 1]
export type Key = keyof typeof words
export const tr = (key: Key) => local(words[key])
export function setLanguage(next: 'zh' | 'en', persist: boolean) {
  language = next
  if (persist) {
    if (window.tleLanguage) window.tleLanguage.save(next)
    else
      try {
        document.cookie = 'tle-lang=' + next + '; Path=/; Max-Age=31536000; SameSite=Lax'
      } catch {
        /* no cookies */
      }
    const url = new URL(location.href)
    url.searchParams.set('lang', next)
    history.replaceState(null, '', url)
  }
  document.documentElement.lang = next === 'zh' ? 'zh-Hant' : 'en'
  document
    .querySelectorAll<HTMLElement>('[data-text]')
    .forEach((e) => (e.textContent = tr(e.dataset.text as Key)))
  document
    .querySelectorAll<HTMLElement>('[data-label]')
    .forEach((e) => e.setAttribute('aria-label', tr(e.dataset.label as Key)))
}
