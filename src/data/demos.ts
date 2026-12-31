import { aiHubDemoCount } from "./ai-hub-demos";

export const demoCategories = ["遊戲", "場景", "網站", "應用程式"] as const;

export type Demo = {
  category: (typeof demoCategories)[number];
  title: string;
  description: string;
  image: string;
  href: string;
  tags: string[];
  model?: string;
  seo?: { description: string; imageAlt: string };
  works?: Demo[];
  imagePosition?: string;
  external?: boolean;
  preview?: boolean;
};

const echoesWorks: Demo[] = [
  {
    category: "場景",
    title: "RESONANCE｜共振",
    description:
      "點一下，聽光點化成音符。拖曳拉出顫動的弦，長按三秒，等整片星雲縮成一點再放手，讓新的聲音與形體一起展開。",
    image: "/showcase/resonance/cover.webp",
    seo: {
      description: "《RESONANCE 共振》是結合 WebGL 2 粒子與 Web Audio 的互動聲音作品。移動游標改變音高，點擊光點、拖曳琴弦，或長按三秒再放開，聽星雲重組時的聲音。",
      imageAlt: "黑色背景上，細密的白色粒子交織成環形波紋，像薄紗般向外翻捲。",
    },
    href: "/showcase/resonance/index.html",
    tags: ["WebGL 2", "生成藝術", "Web Audio"],
  },
  {
    category: "場景",
    title: "NEON DEITY｜電子神祇",
    description:
      "在雨夜的霓虹城裡，按住滑鼠喚醒一枚晶核。滾動穿越七幕，跟著扭曲的光纖墜入黑洞，見證星流展成六翼。",
    image: "/showcase/neon-deity/cover.webp",
    seo: {
      description: "《NEON DEITY 電子神祇》以 Three.js 光雕與即時電子配樂呈現七幕霓虹旅程。按住滑鼠喚醒晶核，滾動穿越雨夜城市與黑洞，看星流展成六翼。",
      imageAlt: "藍紫霓虹映照雨夜街道，發光的紅色菱形晶核懸在機械圓環與纜線中央。",
    },
    href: "/showcase/neon-deity/index.html",
    tags: ["Three.js", "互動光雕", "即時電子配樂"],
  },
  {
    category: "場景",
    title: "寂靜的重量｜The Weight of Silence",
    description:
      "點開懸浮雕像的裂縫，跟著紅花瓣穿過日蝕。潛入鯨骨拱廊，循著水母的心跳，走到白花盛開的黎明。",
    image: "/showcase/weight-of-silence/cover.webp",
    seo: {
      description: "《寂靜的重量 The Weight of Silence》是一部結合 Three.js 與空間音效的七幕互動作品。點開雕像的裂縫，跟著紅花瓣穿過日蝕，潛入鯨骨拱廊，循著水母的心跳迎向黎明。",
      imageAlt: "白色雕像的頭顱懸在水面上，碎片與紅花瓣隨風飄散，遠處有鯨魚與拱廊。",
    },
    href: "/showcase/weight-of-silence/index.html",
    tags: ["Three.js", "七幕互動藝術", "空間音效"],
  },
];

export const allDemos: Demo[] = [
  {
    category: "網站",
    title: "FORMÉ｜形塑寧靜的家具",
    description: "從一張胡桃木單椅出發，拆解榫接、細看五種材質，走進一座隨日光變化的湖畔住宅。探索 FORMÉ 的六件家具。",
    image: "/images/demo-og/forme.jpg",
    href: "/showcase/forme/index.html",
    tags: ["Three.js", "WebGL", "Furniture"],
    seo: {
      description: "走進 FORMÉ 的 3D 家具展覽，拆解 Sella 胡桃木單椅、比較五種材質，旋轉六款家具查看尺寸，再看湖畔住宅從晨光走入夜色。",
      imageAlt: "午後陽光穿過白色窗簾，FORMÉ 的 Sella 胡桃木單椅在石材地面投下長影。",
    },
    model: "GPT-6",
  },
  {
    category: "遊戲",
    title: "這攤我請！",
    description: "拿著信用卡衝向金滿樓的櫃檯，撞開大舅、迴旋揮卡，搶在五位長輩之前付掉一萬六千八百八十元！",
    image: "/images/demo-og/the-bill-is-mine.jpg",
    href: "/showcase/the-bill-is-mine/index.html",
    tags: ["Three.js", "格鬥", "台灣辦桌"],
    seo: {
      description: "除夕圍爐，誰搶得到帳單？在這款免費 3D 台灣餐廳大亂鬥中，衝撞、迴旋揮卡，和五位親戚搶著付 16,880 元。先刷滿或在 30 秒倒數結束時領先就贏！支援鍵盤、觸控與手把。",
      imageAlt: "金滿樓的結帳櫃檯前，穿藍襯衫的主角和五位親戚同時亮出信用卡。",
    },
    model: "GPT-6",
  },
  {
    category: "遊戲",
    title: "紅包攻防戰：真的不用啦！",
    description: "大年初二，扮演大舅，在阿嬤家挑戰四位親戚。限時六十秒，紅包留在誰手上，誰就輸了！",
    image: "/images/demo-og/red-envelope.jpg",
    href: "/showcase/red-envelope/index.html",
    tags: ["Three.js", "格鬥", "農曆新年"],
    seo: {
      description: "過年紅包到底誰要收？在這款免費 3D 台灣年節格鬥遊戲中，扮演大舅挑戰表姊、姑丈、二姨和太姑婆。用假動作、完美推辭與全家總動員，在 60 秒倒數結束前把紅包送出去！支援鍵盤、觸控及手把。",
      imageAlt: "穿紅色 POLO 衫的大舅和綁馬尾的表姊，在掛滿春聯的台灣客廳裡互推大吉紅包。",
    },
    model: "GPT 6.3 Astra",
  },
  {
    category: "遊戲",
    title: "西門町街頭藝人模擬器",
    description: "在西門站六號出口拋接彩球、火把與珍奶。靠技巧賺掌聲，或靠出糗賺打賞。",
    image: "/images/demo-og/ximending-busker.jpg",
    href: "/showcase/ximending-busker/index.html",
    tags: ["Three.js", "雜耍", "台北"],
    seo: {
      description: "在台北西門町挑戰三分鐘街頭雜耍！跟著節奏接住彩球、火把和珍珠奶茶，累積連擊、吸引觀眾，失手也可能笑翻全場、賺到打賞。這款免費 3D 網頁遊戲支援鍵盤、觸控與手把。",
      imageAlt: "戴黑禮帽、穿紅色燕尾服的街頭藝人在西門町霓虹招牌下拋接彩球，路人駐足圍觀。",
    },
    model: "GPT 6.3 Astra",
  },
  {
    category: "遊戲",
    title: "台北公車模擬器",
    description: "駕駛十二米低底盤公車，從市政府穿過雨後的信義區，沿途靠站接送乘客，準時抵達台北 101。",
    image: "/images/demo-og/taipei-bus.jpg",
    href: "/showcase/taipei-bus/index.html",
    tags: ["Three.js", "駕駛模擬", "台北"],
    seo: {
      description: "在免費 3D 網頁遊戲《台北公車模擬器》駕駛 88 信義幹線，從捷運市政府站開往台北 101。沿途停靠六站，留意機車與行人、接送乘客，或切換自由駕駛探索雨後的信義區。支援鍵盤與觸控操作。",
      imageAlt: "88 信義幹線公車行駛在雨後的台北街頭，遠處可見台北 101。",
    },
    model: "GPT 6.3 Astra",
  },
  {
    category: "場景",
    title: "雨歇｜青田十二巷",
    description:
      "雨停了，跟著水窪裡的燈影穿過青田十二巷，沿途逛逛雜貨店，轉進掛滿紅燈籠的廟埕，抬頭看最後一抹晚霞。",
    image: "/showcase/qingtian-lane/cover.webp",
    href: "/showcase/qingtian-lane/index.html",
    tags: ["Three.js", "台灣街景", "第一人稱漫遊"],
    model: "GPT 6.3 Astra",
  },
  {
    category: "網站",
    title: "L’INFINI｜3D 香氛之旅",
    description: "穿過玫瑰花瓣與懸浮水珠，讓鏡頭對焦四款香水。拖曳旋轉瓶身，看液面輕晃、花葉映進厚玻璃。",
    image: "/images/demo-og/linfini.jpg",
    href: "/showcase/linfini/index.html",
    tags: ["Three.js", "香水設計", "互動攝影"],
    model: "GPT 6.3 Astra",
    seo: {
      description: "L’INFINI 是一場五幕式 3D 香氛體驗。捲動探索 Noir、Rose、Azur 與 Ambre，穿過胡椒藤、花瓣與水珠，旋轉香水瓶近看玻璃折射與液面波動。",
      imageAlt: "黑金絲緞上方懸著金色瓶蓋的 L’INFINI Noir 香水，瓶身兩側是黑胡椒藤與沉香木。",
    },
  },
  {
    category: "網站",
    title: "VÉLORA AERA｜3D 超跑體驗",
    description: "坐進中央駕駛座，360° 環視座艙、切換氛圍燈。走到車外，拆解六組機械結構，為你的 AERA 挑選車漆與輪圈。",
    image: "/images/demo-og/velora.jpg",
    href: "/showcase/velora/index.html",
    tags: ["Three.js", "超跑設計", "360° 座艙"],
    model: "GPT 6.3 Astra",
    seo: {
      description: "在瀏覽器中探索 VÉLORA AERA 電動概念超跑。透過即時 3D 運鏡追蹤氣流，拆解六大系統的 30 個零件，從駕駛座 360° 環視內裝，並自訂車漆、輪圈與燈光。",
      imageAlt: "銀色 VÉLORA AERA 超跑停在暗色攝影棚中，車身上方映出 AERA 字樣。",
    },
  },
  {
    category: "遊戲",
    title: "台灣鐵路模擬器",
    description: "駕駛新自強號從青崖出發，穿越隧道、溪谷與太平洋海岸，在溪口和海岬準點停靠。",
    image: "/images/demo-og/taiwan-railway.jpg",
    href: "/showcase/taiwan-railway/index.html",
    tags: ["Three.js", "鐵路模擬", "3D"],
    model: "GPT 6.3 Astra",
    seo: {
      description: "在瀏覽器駕駛新自強號，沿著以台灣東海岸為靈感打造的 8.4 公里原創路線，穿越隧道與海岸高架橋。切換駕駛艙與車外視角，挑戰雨天行車和精準停靠。",
      imageAlt: "白色新自強號沿海岸峭壁駛過彎道，左側是太平洋與層層山巒。",
    },
  },
  {
    category: "遊戲",
    title: "超音速單車：河濱狂飆",
    description:
      "三條賽道自由選。白天沿淡水河狂飆，夜晚穿越大巨蛋，黃昏從台北車站翻越陽明山、飛過北海岸，直衝太空站。",
    image: "/showcase/sonic-river/rush-cover.webp",
    imagePosition: "70% center",
    href: "/showcase/sonic-river/index.html",
    tags: ["Three.js", "單車競速", "高速跑酷"],
    model: "GPT 6.3 Astra",
    seo: {
      description: "免費線上玩《超音速單車：河濱狂飆》，在台北挑戰三條 3D 自行車賽道。沿淡水河衝刺、夜闖台北大巨蛋，或騎上 25 公里的暮光軌道，從台北車站一路飛向太空站。支援手機觸控與電腦鍵盤，完賽可挑戰排行榜。",
      imageAlt: "《超音速單車：河濱狂飆》雙語封面，車手在台北 101 前俯身衝刺，車輪拖出藍色能量尾流。",
    },
  },
  {
    category: "遊戲",
    title: "台灣建築拆除模擬器",
    description:
      "從騎樓的一根柱子下手，還是直接掄起破壞球？沿著民安街拆掉九棟廢棄大樓，按下慢動作，看樓板一層層垮下來。",
    image: "/showcase/taiwan-demolition/cover.webp",
    imagePosition: "70% center",
    href: "/showcase/taiwan-demolition/index.html",
    tags: ["Three.js", "物理破壞", "台灣街景"],
    model: "GPT 6.3 Astra",
    seo: {
      description: "《台灣建築拆除模擬器》讓你在台灣老街區操作大槌、電動破碎鎚、怪手和破壞球。用慢動作欣賞結構崩塌，或挑戰 6 分鐘限時拆除。支援鍵鼠及觸控。",
      imageAlt: "陽光下，黃色怪手正拆除永安大飯店的磁磚外牆，碎石從陽台落向街道。",
    },
  },
  {
    category: "遊戲",
    title: "藍鵲巴頭！｜台灣藍鵲護巢遊戲",
    description:
      "三隻雛鳥等你守護。從榕樹上俯衝，巴一下靠近鳥巢的路人，遇到撐傘的記得等他收傘！GPT 6.3 Astra 製作。",
    image: "/showcase/magpie-guard/cover.jpg",
    href: "/showcase/magpie-guard/index.html",
    tags: ["3D 飛行", "台灣藍鵲", "護巢挑戰"],
    model: "GPT 6.3 Astra",
    seo: {
      description: "在《藍鵲巴頭！》扮演台灣藍鵲，飛越臺北公園，俯衝巴頭、閃開雨傘，守護三隻雛鳥 90 秒。也能自由巡飛，近看雛鳥討食。免費瀏覽器 3D 遊戲，支援鍵鼠和觸控。GPT 6.3 Astra 製作。",
      imageAlt: "《藍鵲巴頭！》台灣藍鵲站在榕樹枝上，守著巢裡的三隻雛鳥，後方是公園草坪和涼亭。",
    },
  },
  {
    category: "遊戲",
    title: "垃圾車！等我一下！",
    description:
      "才剛洗好澡，巷口就響起〈給愛麗絲〉。踩著藍白拖閃過逆向阿伯和突然開的車門，趁垃圾車停靠，把兩袋垃圾都投進車斗。",
    image: "/showcase/trash-dash/cover.webp",
    href: "/showcase/trash-dash/index.html",
    tags: ["Three.js", "第三人稱跑酷", "台灣街景"],
    model: "GPT 6.3 Astra",
    seo: {
      description: "穿著藍白拖追垃圾車！在雨後的台灣街頭閃機車、跳路障、滑過低矮招牌，趁清潔隊停靠投進兩袋垃圾。支援鍵盤和手機觸控的第三人稱 3D 跑酷遊戲。",
      imageAlt: "雨後的台灣街道上，穿白吊嘎、藍白拖的男子提著兩大袋垃圾追趕亮著警示燈的黃色垃圾車。",
    },
  },
  {
    category: "遊戲",
    title: "STEAMRUNNER｜霧都獵影",
    description:
      "從鐘樓一躍而下，沿牆奔跑、甩出鉤索，穿過巡邏艇的探照燈，在熔爐爆炸前趕上飛船。GPT 6.3 Astra Max 製作。",
    image: "/showcase/steamrunner/cover.webp",
    href: "/showcase/steamrunner/index.html",
    tags: ["第一人稱跑酷", "桌面鍵鼠", "遊戲手把"],
    model: "GPT 6.3 Astra",
    seo: {
      description: "GPT 6.3 Astra Max 製作的蒸汽龐克第一人稱跑酷遊戲。穿越霧都、潮汐要塞與熔爐禁區，躲開巨型機械獸饕餮的飛彈與光束。支援桌面鍵鼠與遊戲手把。",
      imageAlt: "機械巨獸饕餮衝出藍色熔爐隧道，玩家戴著黃銅護腕迎面奔跑。",
    },
  },
  {
    category: "場景",
    title: "墨境｜INKVERSE",
    description:
      "以指尖引墨，讓山嵐隨筆勢流動。輕點湖面，聽琴音伴著漣漪散開。長按片刻再鬆手，看兩尾錦鯉游出墨色。",
    image: "/showcase/inkverse/cover.webp",
    href: "/showcase/inkverse/index.html",
    tags: ["互動水墨", "生成藝術", "WebGL 2"],
    model: "GPT 6.3 Astra",
    seo: {
      description: "《墨境 INKVERSE》是一幅以即時流體模擬與空間音效繪成的互動山水。移動滑鼠或手指牽引墨流，輕點綻開墨花，長按再放開，讓錦鯉游過雲山與朱日。",
      imageAlt: "兩尾墨色錦鯉游過朱日下的山嵐，雁群掠過金墨山巒，一葉孤舟浮在湖面。",
    },
  },
  {
    category: "場景",
    title: "AFTERIMAGE｜殘像",
    description:
      "移動游標，讓雕像的眼睛追著你。拖曳拉開紙層、留下蝴蝶與紅唇，長按兩秒，把眼前的拼貼轉成萬花筒。",
    image: "/showcase/afterimage/cover.webp",
    href: "/showcase/afterimage/index.html",
    tags: ["普普藝術", "生成音樂", "WebGL 2"],
    model: "GPT 6.3 Astra",
    seo: {
      description: "《AFTERIMAGE 殘像》收錄三幅互動電子版畫。點擊畫布啟動音樂，拖曳改變音高與油墨流向，長按展開萬花筒，按 S 收藏此刻的畫面。",
      imageAlt: "桃紅色背景上，黑白雕像拼貼著放大的眼睛與紅唇，身旁環繞黑白條紋和彩色星球。",
    },
  },
  {
    category: "遊戲",
    title: "MONSOON RUN｜暴雨林道",
    description:
      "駕著四輪驅動拉力賽車穿越暴雨林道。閃電照亮龍瀑橋，右前輪捲起泥水，趕在撞上橋欄前穩住車身，挑戰 2.94 公里的最佳紀錄。",
    image: "/showcase/monsoon-run/cover.webp",
    href: "/showcase/monsoon-run/index.html",
    tags: ["Three.js", "越野拉力", "單人計時"],
    model: "GPT 6.3 Astra",
  },
  {
    category: "遊戲",
    title: "TAIPEI TITANS｜台北巨神之戰",
    description:
      "台北 101 與大巨蛋在雨後的信義區化身巨型機器人。選擇天穹或大地巨神，在 99 秒內抓準對手的破綻，打出決勝一擊。",
    image: "/showcase/taipei-titans/cover.webp",
    href: "/showcase/taipei-titans/index.html",
    tags: ["Three.js", "機甲對戰", "台北信義區"],
    model: "GPT 6.3 Astra",
  },
  {
    category: "場景",
    title: "Echoes of Light｜光的迴聲",
    description:
      "戴上耳機，撥動《共振》的粒子琴弦，喚醒《電子神祇》的霓虹晶核，或潛入《寂靜的重量》的鯨骨拱廊。",
    image: "/showcase/echoes-of-light/cover.webp",
    href: "/showcase/echoes-of-light/index.html",
    tags: ["互動藝術", "聲音設計", "WebGL"],
    model: "GPT 6.3 Astra",
    seo: {
      description: "《光的迴聲》收錄三件互動聲光作品。選擇 RESONANCE 共振、NEON DEITY 電子神祇或《寂靜的重量》，在瀏覽器裡用指尖演奏粒子、光雕與空間音效。",
      imageAlt: "《光的迴聲》選集依序展示《共振》的白色粒子、《電子神祇》的霓虹晶核與《寂靜的重量》的白色雕像。",
    },
    works: echoesWorks,
  },
  {
    category: "遊戲",
    title: "澆注｜Iron Pour",
    description:
      "握穩晃動的鐵水包，跟著向右移動的砂模，對準澆口倒入鐵水。看準綠色區間收手，挑戰五關逐漸加速的鑄造產線。",
    image: "/showcase/iron-pour/art/cover.webp",
    href: "/showcase/iron-pour/index.html",
    tags: ["Three.js", "第一人稱模擬", "限時挑戰"],
    model: "GPT 6.3 Astra",
  },
  {
    category: "場景",
    title: "霧棲｜雨後山林",
    description:
      "沿著雨後的溪流走進蕨林，聽水滴落在葉間。穿過巨木，登上稜線，看最後一束夕陽慢慢沉入山霧。",
    image: "/showcase/mistwood/cover.webp",
    href: "/showcase/mistwood/index.html",
    tags: ["Three.js", "台灣山林", "第一人稱漫遊"],
    model: "GPT 6.3 Astra",
  },
  {
    category: "遊戲",
    title: "ASHFALL｜灰燼行動",
    description:
      "穿過戰火摧毀的法國小鎮，借助車骸和斷牆掩護，推進至鐘樓廣場。撤離訊號升起後，轉身守住教堂前的最後 21 秒。",
    image: "/showcase/ashfall/art/cover.webp",
    href: "/showcase/ashfall/index.html",
    tags: ["Three.js", "第一人稱射擊", "單人戰役"],
    model: "GPT 6.3 Astra",
  },
  {
    category: "遊戲",
    title: "Ice Guard｜冰原救援",
    description:
      "化身阿德利企鵝，護送七隻皇帝企鵝寶寶穿越冰棚。趁南方巨型海燕落地時滑行攔截，揮動鰭肢救下掉隊的幼鳥，帶牠們回到成鳥身邊。",
    image: "/showcase/ice-guard/cover.jpg",
    href: "/showcase/ice-guard/index.html",
    tags: ["Three.js", "南極生態", "護送遊戲"],
    model: "GPT 6.3 Astra",
  },
  {
    category: "遊戲",
    title: "Hell Rider 3",
    description:
      "三代由 Astra 6.3 製作。從早餐店騎到雨後夜市，盯緊霓虹倒影裡的煞車燈。只有三顆心，你能躲過突然開啟的車門和巷口衝出的機車嗎？",
    image: "/showcase/hell-rider-3/art/cover.webp",
    href: "/showcase/hell-rider-3/index.html",
    tags: ["Three.js", "寫實街景", "機車生存"],
    model: "GPT 6.3 Astra",
    imagePosition: "center 55%",
  },
  {
    category: "遊戲",
    title: "Hell Rider 2",
    description:
      "騎著速克達從巷口早餐店出發，穿過台灣街頭的尖峰車陣。閃避突發路況、撿取急救包，闖過五關就能挑戰限時的「交通地獄」。",
    image: "/showcase/hell-rider-2/art/voxel-taipei.webp",
    href: "/showcase/hell-rider-2/index.html",
    tags: ["Three.js", "台灣街景", "街機騎乘"],
    imagePosition: "center 55%",
  },
  {
    category: "場景",
    title: "雨後榕安｜After the Rain",
    description: "走進雨後的台灣夜市，沿著六個街區聽攤聲、找老店，收下夜色裡的六張街景手記。GPT 6.2 Astra Ultra 製作。",
    image: "/showcase/rongan-after-rain/entrance.webp",
    href: "/showcase/rongan-after-rain/index.html",
    tags: ["Three.js", "台灣夜市", "第一人稱漫遊"],
  },
  {
    category: "場景",
    title: "The Course of Empire",
    description: "捲動畫面穿過美術館的金色畫框，跟著湯瑪斯・科爾的三幅油畫，看同一座港城從盛世走向荒蕪。",
    image: "/showcase/course-of-empire/assets/og.jpg",
    href: "/showcase/course-of-empire/index.html",
    tags: ["Three.js", "互動展覽", "Web Audio"],
  },
  {
    category: "場景",
    title: "ELSEWHERE 場景選集",
    description: "自由漫遊 20 個 3D 場景。沿著碧潮浮城的懸崖步道看飛艇靠港，飛越暮鐘之城的藍金圓頂，再到夜渡光橋看河岸燈火。",
    image: "/showcase/suprise-demo/assets/azure/preview.webp",
    href: "/showcase/suprise-demo/index.html",
    tags: ["Three.js", "3D 漫遊", "Suprise Demo"],
  },
  {
    category: "網站",
    title: "easylog",
    description:
      "滑動游標讓苔蘚沿著木紋生長，探索像素載入、動態字體與自然材質的互動實驗。",
    image: "https://assets.uberdesigner.ai/easylog/log-moss.webp",
    href: "/showcase/easylog/",
    tags: ["React", "Canvas", "GSAP"],
  },
  {
    category: "場景",
    title: "逛夜市",
    description:
      "走進復古台灣夜市，在攤販、建築與環境音之間自由漫遊。",
    image: "/images/demos/taiwan-night-market-street.png",
    href: "/showcase/taiwan_night_market/",
    tags: ["Three.js", "TypeScript", "FPS Walk"],
  },
  {
    category: "網站",
    title: "UNTAMED",
    description:
      "在叢林、動態排版與程序化植物之間，探索設計、程式與動態如何一起生長。",
    image: "/showcase/untamed/images/jungle.webp",
    href: "/showcase/untamed/",
    tags: ["Vite", "Three.js", "Creative Coding"],
    imagePosition: "center 52%",
  },
  {
    category: "遊戲",
    title: "Mini Fantasy",
    description:
      "像素風小冒險遊戲，探索、對話、收集與戰鬥，一段輕鬆的奇幻旅程。",
    image: "/showcase/mini_fantasy/preview.png",
    href: "/showcase/mini_fantasy/",
    tags: ["Three.js", "TypeScript", "3D RPG"],
  },
  {
    category: "遊戲",
    title: "Colorful Kart",
    description:
      "四名車手同場競速，漂移、道具與即時排名都裝進繽紛的空中賽道。",
    image: "/showcase/colorful_kart/assets/sky-islands.png",
    href: "/showcase/colorful_kart/",
    tags: ["Three.js", "Racing", "Mobile"],
  },
  {
    category: "遊戲",
    title: "Sigil Keep",
    description:
      "在月光石窟裡推動方塊、破解符印，用有限步數走出五個謎題房間。",
    image: "/showcase/bpd/assets/moonlit-vault-background.webp",
    href: "/showcase/bpd/",
    tags: ["JavaScript", "Puzzle", "Touch"],
  },
  {
    category: "應用程式",
    title: "AI Hub",
    description:
      "把同一個題目交給不同模型，並排觀看它們在介面、敘事與互動上的各種解法。",
    image: "/images/ai-hub-card.png",
    href: "/demo/ai-hub",
    tags: ["AI", "Model Lab", `${aiHubDemoCount} Experiments`],
    external: false,
  },
  {
    category: "遊戲",
    title: "Mythic Match",
    description:
      "魔法生物主題的記憶配對遊戲，翻牌、連擊、計時，適合一段短短的休息。",
    image: "/showcase/mma/assets/magical-creatures.png",
    href: "/showcase/mma/",
    tags: ["JavaScript", "Memory", "Responsive"],
  },
  {
    category: "遊戲",
    title: "Sox FPS",
    description:
      "在瀏覽器裡完成移動、瞄準、射擊與聲音回饋的第一人稱生存實驗。",
    image: "/showcase/cod2/intro_cover.png",
    href: "/showcase/sox/index.html",
    tags: ["WebGL", "FPS", "Web Audio"],
  },
  {
    category: "遊戲",
    title: "Hell Rider",
    description:
      "復古公路上的 2D 競速小品，閃避車流，在音樂裡維持速度。",
    image: "/showcase/hellrider/pagebg1.png",
    href: "/showcase/hellrider/index.html",
    tags: ["Canvas", "Arcade", "JavaScript"],
    imagePosition: "center 32%",
  },
  {
    category: "應用程式",
    title: "Selfie Cat",
    description:
      "讓貓咪追著螢幕玩具、自己按下快門，把玩耍的瞬間變成照片。",
    image: "/selfie-cat/paw-selfie.webp",
    href: "/selfiecat.html",
    tags: ["iOS", "Camera", "Pet Tech"],
    imagePosition: "center",
  },
  {
    category: "遊戲",
    title: "Hell Rider Taipei II",
    description: "雨後的信義路映著店招和車燈。騎進尖峰車陣，從阿桂排骨飯送到台北 101。標題畫面可選二代寫實街景或一代經典方塊。",
    image: "/showcase/hell-rider-taipei/real/xinyi-ii.webp",
    href: "/showcase/hell-rider-taipei/index.html",
    tags: ["Three.js", "開放世界", "外送模擬"],
  },
];

export const demos = allDemos.filter(demo => !demo.preview);
export const featuredDemos = demos.slice(0, 3);

const categoryIds = {
  遊戲: "games",
  場景: "scenes",
  網站: "websites",
  應用程式: "apps",
} as const;

export const demoGroups = demoCategories.map(category => ({
  id: categoryIds[category],
  category,
  items: demos.filter(demo => demo.category === category),
}));
