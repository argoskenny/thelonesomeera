export type BlogPost = {
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  date: string;
  dateLabel: string;
  readingTime: string;
};

export const blogPosts: BlogPost[] = [
  {
    title: "《雨歇》製作筆記：青田十二巷的水窪裡，為什麼看得見整條街？",
    slug: "qingtian-lane-development",
    excerpt:
      "從兩個街廓的步行路線，到鏡像攝影機與濕地材質，拆解 Three.js 如何讓倒影跟著腳步移動。",
    category: "互動設計",
    date: "2026-12-25",
    dateLabel: "2026 / 12 / 25",
    readingTime: "2 分鐘",
  },
  {
    title: "《台灣建築拆除模擬器》開發記：敲掉一根柱子，樓上何時該垮？",
    slug: "taiwan-demolition-development",
    excerpt:
      "用民安街的九棟樓測試材質破壞、支撐傳遞與碎石清理，讓同一把大槌敲出三種結果。",
    category: "遊戲製作",
    date: "2026-12-25",
    dateLabel: "2026 / 12 / 25",
    readingTime: "2 分鐘",
  },
  {
    title: "《藍鵲巴頭！》的返巢路線，為什麼不能直接畫一條直線？",
    slug: "magpie-guard-development",
    excerpt:
      "從校園撐傘的畫面出發，把護巢做成九十秒的飛行遊戲，再用去程的轉彎解決回程卡樹的問題。",
    category: "遊戲製作",
    date: "2026-12-25",
    dateLabel: "2026 / 12 / 25",
    readingTime: "2 分鐘",
  },
  {
    title: "《垃圾車！等我一下！》怎麼把差兩步就追上的焦慮做成遊戲？",
    slug: "trash-dash-development",
    excerpt:
      "從十八公尺的起跑差距、分段衝刺到兩袋垃圾的出手時機，拆開三晚追車的節奏。",
    category: "遊戲製作",
    date: "2026-12-25",
    dateLabel: "2026 / 12 / 25",
    readingTime: "2 分鐘",
  },
  {
    title: "《霧都獵影》從屋頂跑進熔爐，第一人稱的雙手該怎麼動？",
    slug: "steamrunner-development",
    excerpt:
      "從能繞路的棧橋到必須接上鉤索的深井，記錄第三關的設計與跑步手勢的修改。",
    category: "遊戲製作",
    date: "2026-12-25",
    dateLabel: "2026 / 12 / 25",
    readingTime: "2 分鐘",
  },
  {
    title: "《墨境》裡的一筆墨，怎麼在鬆手後游成兩尾魚？",
    slug: "inkverse-development",
    excerpt:
      "拆解 WebGL 2 水墨畫裡的流場、筆壓和長按判定，看看兩尾魚如何從同一滴墨分開。",
    category: "互動設計",
    date: "2026-12-25",
    dateLabel: "2026 / 12 / 25",
    readingTime: "2 分鐘",
  },
  {
    title: "《殘像》的電子版畫：拖開紅藍套色，再把拼貼摺成萬花筒",
    slug: "afterimage-development",
    excerpt:
      "從三幅拼貼的取樣方式，談拖曳錯版、長按鏡射，以及主圖消失時該怎麼檢查。",
    category: "互動設計",
    date: "2026-12-25",
    dateLabel: "2026 / 12 / 25",
    readingTime: "2 分鐘",
  },
  {
    title: "《暴雨林道》開發記：第 235 公尺，右前輪先碰到水",
    slug: "monsoon-run-development",
    excerpt:
      "沿著龍瀑橋前的一灘水，從四輪取樣、積水阻力一路拆到護欄碰撞和手機操控。",
    category: "遊戲製作",
    date: "2026-12-25",
    dateLabel: "2026 / 12 / 25",
    readingTime: "2 分鐘",
  },
  {
    title: "🌙 和 GPT 6 Astra 一起逛夜市：用 Blender × Three.js 做一個 3D 漫遊世界",
    slug: "taiwan-night-market-development",
    excerpt:
      "記錄 GPT 6 Astra 以 medium 推理等級，結合 Blender 與 Three.js，從台灣夜市 3D 場景一路做到可在瀏覽器漫遊的逛夜市 Demo。",
    category: "AI × 3D",
    date: "2026-09-09",
    dateLabel: "2026 / 09 / 09",
    readingTime: "8 分鐘",
  },
  {
    title: "🐾 貓掌按快門！我開發「自拍貓 Selfie Cat」App 的小故事",
    slug: "selfie-cat-development",
    excerpt:
      "從一個讓貓咪自己拍照的小點子，走進觸控、相機與產品設計的完整開發過程。",
    category: "iOS 開發",
    date: "2025-05-20",
    dateLabel: "2025 / 05 / 20",
    readingTime: "5 分鐘",
  },
  {
    title: "前端遊戲開發實戰心得：從零打造 Web 遊戲的經驗分享",
    slug: "web-game-development",
    excerpt:
      "整理兩款 Web 遊戲的開發流程，從架構、狀態管理到效能優化。",
    category: "前端開發",
    date: "2024-03-15",
    dateLabel: "2024 / 03 / 15",
    readingTime: "3 分鐘",
  },
  {
    title: "Vue.js 3 Composition API 深度解析",
    slug: "vue3-composition-api",
    excerpt:
      "從實際專案理解 Composition API 的核心概念、組合方式與維護優勢。",
    category: "Vue.js",
    date: "2024-03-10",
    dateLabel: "2024 / 03 / 10",
    readingTime: "12 分鐘",
  },
  {
    title: "CSS Grid 與 Flexbox：何時使用哪一個？",
    slug: "css-grid-vs-flexbox",
    excerpt:
      "比較兩種布局方案的思維模型與實際場景，讓選擇不再只靠習慣。",
    category: "CSS",
    date: "2024-03-05",
    dateLabel: "2024 / 03 / 05",
    readingTime: "10 分鐘",
  },
  {
    title: "Web 效能優化：從載入時間到使用者體驗",
    slug: "web-performance-optimization",
    excerpt:
      "檢視影響效能的關鍵畫面，從資源載入、快取策略到核心指標。",
    category: "效能優化",
    date: "2024-02-28",
    dateLabel: "2024 / 02 / 28",
    readingTime: "13 分鐘",
  },
  {
    title: "響應式設計的進階技巧：超越 Bootstrap",
    slug: "advanced-responsive-design",
    excerpt:
      "用內容驅動斷點、容器查詢與現代 CSS，建立更自然的跨裝置體驗。",
    category: "響應式設計",
    date: "2024-02-20",
    dateLabel: "2024 / 02 / 20",
    readingTime: "11 分鐘",
  },
];

export function getBlogHref(slug: string) {
  return `/blog/${slug}.html`;
}
