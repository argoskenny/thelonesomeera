import { demos, type Demo } from "./demos";
import { aiHubCollections } from "./ai-hub-demos";

const scenes = [
  "afterlight", "night-market", "vertigo", "ignition", "aerie", "summertide",
  "aurelia", "neo-taipei", "kowloon", "raohe", "kurobe", "shirasagi",
  "tsukikage", "hanami", "hallstatt", "ginzan", "riverbend", "moonbridge",
  "vesper", "windport",
];

// Use explicit files so crawlers never depend on directory redirects.
export function demoFile(href: string) {
  return href.endsWith("/") ? href + "index.html" : href;
}

export const demoPages: (Pick<Demo, "href" | "title" | "description" | "seo" | "works"> & { tags?: string[] })[] = [
  ...demos
    .filter(d => d.href !== "/demo/ai-hub")
    .flatMap(d => [d, ...(d.works ?? [])])
    .map(d => ({
      href: demoFile(d.href), title: d.title, description: d.seo?.description ?? d.description,
      seo: d.seo, tags: d.tags, works: d.works,
    })),
  ...aiHubCollections.flatMap(collection => collection.demos.map(d => ({
    href: demoFile(d.href),
    title: collection.title + "｜" + d.model,
    description: d.model + " 的" + d.description + "。" + collection.description,
  }))),
  ...scenes.map(scene => ({
    href: "/showcase/suprise-demo/" + scene + "/index.html",
    title: "", description: "", // Keep each scene's original copy.
  })),
  ...[
    ["blackhole/deepseek", "Black Hole｜DeepSeek", "查看 DeepSeek 製作的黑洞重力模擬，觀察天體在引力下的運動。"],
    ["solarsystem/kimi", "Solar System｜Kimi", "探索 Kimi 製作的 3D 太陽系模型，觀察行星的公轉軌跡。"],
    ["ai-chatroom/index", "TPG 反向 AI 服務", "在反向 AI 聊天室中交換人類與 AI 的角色，體驗由你來回答問題的對話。"],
    ["ai-chatroom/v2", "TPG 反向 AI 服務 v2", "探索第二版反向 AI 服務的對話介面與互動流程。"],
    ["ai-chatroom/v3", "TPG 反向 AI 服務 v3", "體驗第三版 TPG 聊天室，從回答者的角度參與 AI 對話。"],
    ["ailecture/prompt", "AI 資源中心", "瀏覽 AI 講座的提示詞與實作資源。"],
    ["androidtest/index", "Android WebView", "在瀏覽器或 Android WebView 中測試網頁與原生 App 的互動。"],
    ["androidtest/bridge-test", "Android Bridge 測試", "測試 Android WebView 與 JavaScript 之間的橋接功能。"],
    ["mini-minecraft/index", "Minecraft Three.js", "用瀏覽器探索由 Three.js 建構的立體方塊世界。"],
    ["pulsesync/index", "Pulse Sync", "跟著音樂節拍鎖定目標，體驗結合 Phaser 與 Tone.js 的軌道射擊遊戲。"],
    ["shoot_the_duck/index", "Top-down Shooter", "在俯視戰場移動、瞄準與射擊，體驗瀏覽器射擊遊戲原型。"],
  ].map(([path, title, description]) => ({ href: "/showcase/" + path + ".html", title, description })),
];
