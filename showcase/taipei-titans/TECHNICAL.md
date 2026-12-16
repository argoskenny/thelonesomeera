# 架構與素材

## 資源位置

本作以程式定義每一塊裝甲、幾何、骨架、材質與動作曲線。重建模型只需要本專案和鎖定的依賴。若要單獨匯入兩具巨神，請依照 main.js 先以 stock() 載入三張板材貼圖，再建立骨架。離線建置內含所有貼圖。

| 模組 | 實作 |
| --- | --- |
| src/main.js | 場景、生命週期、固定步進累積器、登場時間軸、主鏡頭、命中與勝負運鏡 |
| src/spire.js、spire-parts.js、spire-metal.js | 101 幾何生成、層疊帷幕、機體、握拳與刀刃、關節階層、材質和液壓軌跡 |
| src/foundry.js | 在機件局部座標建立固定紋理，依面板邊緣、粗糙度和法線調整磨損與反射 |
| src/dome.js、dome-forge.js | 雙曲屋頂扇區、轉軸、鋼構、鈦板材質、機械骨架、IK、戰鬥姿勢 |
| src/actuators.js | 兩具機甲的缸筒、活塞、密封環和彎曲回油管 |
| src/city.js、cityMesh.js、citySurface.js、cityTraffic.js | 街廓與批次網格、招牌與玻璃、路面及交通、局部倒塌和碎片 |
| src/combat.js | 招式表、AI、距離與角度判定、傷害、慣性、防禦、攻擊時序、勝負 |
| src/stance.js | 世界座標落腳點、重心轉移、受力回彈、落地事件 |
| src/effects.js、pressure.js | 刀尖和手腕的掃掠軌跡、接觸陰影、水霧、碎石、煙塵與粒子池 |
| src/optics.js、shutter.js | HDR 環境與程序天空、方向光、深度後製、機件動態模糊及畫質分級 |
| src/audio.js、resonance.js | Web Audio 原創配樂、金屬取樣、立體聲振動、液壓馬達與命中混音 |
| src/ui.js、main.css、index.html | 繁中介面、選角、計時與條量、鍵盤、手把、觸控與設定 |
| build.mjs、server.mjs | esbuild 內嵌 HDR、金屬貼圖、音檔、字型及 JS，產出可用 file 協定開啟的 HTML。伺服器限本機 |

## 變形與尺度

場景以 Y 為垂直軸，機體局部 +Z 朝前，每單位約 20 公尺。createSpire()、createDome() 回傳 root 和 update(state)，並公開 head、core、handL、handR、footL、footR、tip 等定位點。transform 從 0 到 1 對應每具約 6.85 秒的機械運動，phase 為各招式的動作進度。模型轉換時保持幾何與零件識別不變。

- 101 的八個塔節按面拆分。下段鎖到腿和骨盆，中段連到胸甲與手臂，上段與觀景層折向肩背。塔心升降導桿回收，塔尖套筒進入頭冠，古錢圓飾鎖到胸肩。各葉片由建築定位點沿分段路徑移到動態骨架的裝配點，並以四元數插值旋轉。
- 巨蛋屋面按弧度切成扇區，含中央冠蓋共 59 組。頂蓋沿不同時序頂升、讓位及內折，原本停在地面以下的底架升起，外牆與屋面分別扣到胸背、肩、臂、髖腿等關節。液壓桿以兩端點決定軸向與有效長度。主要建築外殼沒有整體縮放、淡出或交換模型。
- 機體的關節、裝甲及連桿用場景圖與實例矩陣驅動。雙腿用兩段式逆向運動學。戰鬥用每秒 120 次的固定模擬步進，行動前搖、有效時刻及收招分開計算。以平面體積分離、攻擊朝向、距離、範圍技和無敵時間解算命中。位置由速度、阻尼和突進曲線控制。擎天摔有抓取和砸落兩次判定。抓住腰部後，依前臂軌跡調整離地高度，軀幹向後翻，雙腿延遲伸展。砸落時直接銜接倒地回彈。AI 依距離、對手動作、冷卻、生命與剩餘時間重新評估。
- 一般步行、煞停和近身跨步時，用世界座標鎖定支撐腳。抬腳初期會預測向前落點，最後兩成行程鎖定目標。先混合骨盆和上身姿勢，再依腿長和接地點解算膝蓋。突進、旋斬、閃避、摔技中的被抓者及倒地使用專用姿勢。踏地、撞擊及倒下分別驅動阻尼彈簧、相機、音效和粒子。
- 天穹的 12 組與大地的 14 組聯動油壓件，各自連接兩處骨架定位點。活塞外露長度及回油管弓度依兩端距離計算，每具用一個實例批次繪製。關節受力和機械行程為動畫近似。
- 城市以松菸、大巨蛋至信義商圈的相對方位組織景深。採用壓縮街廓與虛構的戰鬥大道，以同一鏡頭容納兩座地標。約 508 公尺的原始塔高保留在模型尺度，變形後的 101 約 210 公尺，大巨蛋約 170 公尺。招牌、局部道路與商店為遊戲創作。

## 光照與效能

Three.js WebGL 2 前向渲染。啟動時計算 HDR 等距柱狀環境的預濾波反射。支援半浮點目標時，機甲登場前在戰區中央擷取六面各 256 × 256 的街景，以 PMREM 預濾波後供玻璃和鈦板使用。這個反射探針不隨機甲或倒塌建物更新。環境光、半球光、冷暖補光與材質反射近似間接光，沒有完整即時全域照明或光線追蹤。主方向光有 PCF 陰影。腳底有衰減陰影片。濕路用粗糙度場、法線擾動、環境高光和兩個反應爐的解析反射近似，沒有即時平面鏡反射。

半浮點 HDR 渲染目標會依擴充支援退回 8 位元。天空結合 HDR 實拍雲層與程序陰影，遠景用霧及帶頂點著色的山體網格。平衡及電影模式使用深度取樣的局部遮蔽、景深、螢幕空間光束、多尺度泛光、色調映射和顆粒。煙霧採面向鏡頭的粒子。表面灰塵、刮痕與損傷在材質中混合。車輛、碎塊、玻璃和立面有獨立運動。打擊造成的路面裂痕用貼花表現。

平衡及電影模式在支援半浮點緩衝時，另以一半寬高繪製機體速度和深度。前後兩幀機件矩陣使用同一個當前相機投影。合成時依深度排除被遮擋部位，與景深共用八個取樣點。只估算剛體移動，沒有計入鏡頭平移、屋面單片的局部變形或粒子。低畫質跳過這個步驟。

| 模式 | 像素量上限 | 陰影邊長 | MSAA 請求值 | 深度後製及泛光 |
| --- | --- | --- | --- | --- |
| 效能 | 105 萬 | 768 | 關 | 關 |
| 平衡 | 210 萬 | 1536 | 2 | 開 |
| 電影 | 385 萬 | 2048 | 4 | 開 |

實際像素量也受裝置像素比、視窗及 WebGL 能力限制。計時與記憶體數值見 [驗證紀錄](verification/RESULTS.md)。

## 地標與授權

- 塔節、如意、古錢圖騰及高度參考 [台北 101 設計理念](https://www.taipei-101.com.tw/tw/concept/structure)與[原建築師專案頁](https://www.onenessarchitects.com/project/Taipei-101?lang=tw)。
- 雙曲面屋頂、結構與街區方位參考 [Archasia 大巨蛋](https://www.archasia.asia/en/projects/taipeidome)、[臺北市政府鈦板屋頂說明](https://www.gov.taipei/News_Content.aspx?n=F0DDAF49B89E9413&s=F589EC754D56A720&sms=72544237BBE4C5F6)及[臺北市都市發展局基地資料](https://udd.gov.taipei/assets/162-8848/Documents/104%E5%B9%B412%E6%9C%8817%E6%97%A5%E7%AC%AC433%E6%AC%A1%E5%A7%94%E5%93%A1%E6%9C%83%E5%A4%A7%E5%B7%A8%E8%9B%8B%E7%B0%A1%E5%A0%B1.pdf)。
- 信義區天際線參考 [臺北南山廣場設計資料](https://www.mjd.co.jp/en/projects/27998/)及 [Fubon Tower](https://www.rpbw.com/project/fubon-tower-and-fubon-art-museum)。建築照片僅供研究。遊戲中使用自行建立的網格和圖樣。
- assets/sunset.hdr 使用 Sergej Majboroda、Jarod Guest 的 [Industrial Sunset (Pure Sky)](https://polyhaven.com/a/industrial_sunset_puresky) 2K RGBE，SHA-256 為 `799e6fa9a58dfbec1426d62486aa87fa097a85cf16bb121c79f9ee1125a54288`。
- assets/plate-*.jpg 使用 Rob Tuytel 的 [Metal Plate 02](https://polyhaven.com/a/metal_plate_02) 1K Diffuse、ARM 與 OpenGL 法線圖。以上兩組素材依 [Poly Haven CC0](https://polyhaven.com/license) 使用。
- assets/foley 的 bong1.wav、clink2.wav、thud2.wav 來自 Brian MacIntosh 的 [Metal Impact Sounds](https://opengameart.org/content/metal-impact-sounds)，mechanical_explosion.wav 來自 Spring Spring 的 [Mechanical Explosion](https://opengameart.org/content/mechanical-explosion)。這四段聲音均為 [CC0](https://creativecommons.org/publicdomain/zero/1.0/)。
- Three.js 0.185.1 使用 MIT 授權。Anton、Barlow Condensed、IBM Plex Mono 由 Fontsource 提供，使用 SIL Open Font License 1.1。各授權全文隨正式版內嵌，亦附在 licenses 目錄。中文採系統字型。
- esbuild 與 Playwright Core 僅供建置與測試。未使用電影、其他遊戲的機甲、音樂或影片。配樂即時合成，音效混合原創程序合成與上述取樣。

## 聲音設計

第一次互動時產生五個緩衝區，分別用於腳步、撞擊、震地、碎片與馬達。基音下滑和泛音表現重心落下，左右聲道使用獨立的濾波雜訊。低頻衝擊配上中頻共振，讓小型揚聲器也能聽到撞擊起點。取樣經不同速度與濾波處理，天穹的斬擊有較短的金屬尾音，大地的拳擊有較低沉的板材振動。重擊再疊入延遲的震波、反射與碎片聲。

命中位置決定左右聲像，並以獨立增益節點短暫壓低配樂。總線先通過 25 Hz 高通，再以兩倍過取樣與軟飽和限制峰值。音量與靜音套用在最後一級，喇叭和遊戲錄音接收同一訊號。
