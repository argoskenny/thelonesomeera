# 藍鵲巴頭！ · 素材與授權

## 場景

下列環境素材均採 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。授權說明見 [Poly Haven](https://polyhaven.com/license) 與 [ambientCG](https://docs.ambientcg.com/license/)。遊戲使用的檔案位於 public/maps。原始網站的文字、商標和展示圖並未打包。

| 實際使用的素材 | 遊戲檔案與處理 |
| --- | --- |
| [ambientCG · Grass 001](https://ambientcg.com/view?id=Grass001) | grass.webp、grass-n.webp，從 2K 版的 Color、AO、NormalGL、Roughness 重新取樣，烘入遮蔽並以法線藍色通道攜帶粗糙度。 |
| [Poly Haven · Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) | sky.hdr，2K 日間 HDR 天空，供背景天空、間接光與材質反射使用。 |
| [Poly Haven · Mud Forest](https://polyhaven.com/a/mud_forest) · eye-candy.xyz | earth.jpg、earth-n.jpg，泥土局部遮蔽與地表法線。 |
| [Poly Haven · Rock Moss Set 01](https://polyhaven.com/a/rock_moss_set_01) · Kless Gyzen | boulders.glb，六種掃描岩石的模型與貼圖，調整 UV 並沿池岸分布。 |
| [Poly Haven · Red Bricks 04](https://polyhaven.com/a/red_bricks_04) · Rob Tuytel | brickc.ktx2、brickn.ktx2，紅磚路面，KTX2 色彩與法線貼圖。 |
| [Poly Haven · Wood Floor Worn](https://polyhaven.com/a/wood_floor_worn) · Dimitrios Savva | woodc.ktx2、woodn.ktx2，木棧道與木柱，KTX2 色彩與法線貼圖。 |

草地與 HDR 下載自原始站點，泥地、岩石、紅磚、木材、樹林採用本機先前處理的授權素材。樟樹皮、苔蘚、灌木、蕨類、草葉及 Daniel Greenheck 的 EZ-Tree 樹冠材質與 MIT 授權全文見 [公園素材](public/park/LICENSES.md)。所有執行時素材可隨附離線使用。

## 育雛季與城市公園

政大學生撐傘防藍鵲的故事，取材自[民視報導](https://www.ftvnews.com.tw/news/detail/2026524L03M1)及[Yahoo 奇摩新聞轉載](https://tw.news.yahoo.com/%E6%94%BF%E5%A4%A7%E5%AD%B8%E7%94%9F%E5%B1%A2%E9%81%AD%E5%8F%B0%E7%81%A3%E8%97%8D%E9%B5%B2-%E5%B7%B4%E9%A0%AD-%E9%9A%A8%E8%BA%AB%E6%94%9C%E5%B8%B6%E5%82%98%E9%98%B2%E9%B3%A5%E6%93%8A-062940632.html)。都市公園護巢情境另參考[TVBS 美崙公園報導](https://news.tvbs.com.tw/life/3182111)。台灣藍鵲外型參考[農業部鳥類圖鑑](https://kmweb.moa.gov.tw/theme_data.php?id=43&theme=bird_illustration)和[國家公園生態圖鑑](https://www.taiwan.nps.gov.tw/home/zh-tw/eco-gallery/21330.html)。遊戲沒有使用報導影像、錄音或照片。榕蔭森林公園、人物、護巢半徑、來客頻率、得分及難度均為遊戲設計。

玩家的台灣藍鵲由 Blender 建模與綁定，收翼及展翅的環境遮蔽以 Cycles 烘焙。public/birds/magpie.glb 包含蒙皮、羽毛貼圖、骨架及形態鍵。tools/bird/Magpie.blend 另存動畫展示時間軸。遊戲使用 src/hero.ts 即時控制。三隻雛鳥、鳥巢、樹枝、六種群鳥、步道、公園設施、建築、行人、傘具和招牌皆為本專案製作。中文採裝置字型。

## 聲音

public/sound/summer.mp3 和 burst.mp3 由 OpenAI Sound 為本專案的公園場景生成，分別為夏日環境與拍翅聲。適用 [OpenAI 使用條款](https://openai.com/policies/terms-of-use/) 及[服務條款](https://openai.com/policies/service-terms/)。public/sound/reactions.mp3 也由 OpenAI Sound 為本作生成，包含兩組非語言驚叫、四種撞擊與一段急促腳步聲，適用同一條款。原始聲音由 tools/reactions.py 分段、去除多餘靜音、調整峰值與淡出，再轉為單聲道 MP3。src/sound.ts 使用 Web Audio 調整音高、定位並混合撞擊低頻、風切、拍翅、傘面彈響、提示音、雛鳥與群鳥叫聲。鳥鳴按遊戲需求設計，未作物種聲紋鑑定。

## 軟體

Three.js 與範例模組採 MIT，Basis Universal 轉碼器採 Apache 2.0。KTX-Parse、Zstddec、Zstandard 授權全文與前兩項均收於 legal/。TypeScript、Vite、Playwright 與 sharp 為開發、測試或素材工具。版本見 package-lock.json。
