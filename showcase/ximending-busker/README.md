# 西門町街頭藝人模擬器 · Ximending Busker Simulator

到西門站六號出口，挑戰三分鐘街頭演出。按 Enter 直接開演，或選「操作教學」先練四球。遊戲需要支援 WebGL 2 的瀏覽器，建議開啟硬體加速。

## 啟動

下載版已附打包好的 `dist/`，解壓縮後在遊戲資料夾執行下列指令，再開啟 [本機遊戲](http://127.0.0.1:4296/)。

```sh
python3 -m http.server 4296 --bind 127.0.0.1 --directory dist
```

從原始碼開發時，在此資料夾使用 Node.js 22.12 以上及 npm。

```sh
npm ci --include=dev
npm run dev
```

`npm run build` 將可獨立上傳的相對路徑版本寫到 `dist/`。模型和音檔要經 HTTP 載入。開發版和下載版都能直接切換語言，也支援 `?lang=zh`、`?lang=en` 和網站的 `tle-lang` Cookie。

## 輕鬆雙鍵（預設）

跟著**畫面**左右操作。光圈亮綠時，左側按 **A**，右側按 **D**。也可以用左右方向鍵，或點畫面的左、右半邊。手把用 LB／RB 或 L1／R1。

- 看到綠燈就按一次，光圈完全重疊時最準。持續按住不會自動接球。
- 按錯邊時，趕快補按正確的一側就能救回。沒接到就稍等一下，藝人會自己重新起拋。
- 低接和獨輪車平衡會自動處理。一般每 6 連擊高拋，每 12 連擊出花式。遇到觀眾點播，改看計分板上的連擊目標。收尾時藝人會把道具收回。
- 預設「街頭」以 0.6 秒為一拍，三球前六球是均拍，接著會出現 0.8 秒慢拍和 0.4 秒快拍，也可能先快後慢。看按鍵旁的「快拍／慢拍」，等光圈變綠再按一下。變拍接到 Perfect 或 Great，該球加分 20%。火把和台味道具有各自的節奏。
- 教學與重新起拋時，先用均拍練手感。提高難度會加快節拍並縮短接球時間。Esc 暫停，M 切換音效。

## 手動花式

到「演出設定 → 操作方式」選「手動花式」，按「套用」。操作教學也會換成五個步驟，帶你練高拋、低接、救球和轉身。

看畫面上的左、右手，跟著亮起的目標圈操作。外環縮到白圈時按一下，越接近重合，下一拋越穩。提早或延後的毫秒數會顯示在評語下。失手後先等藝人站穩，亮圈回來就能繼續。持續按住接球鍵不會自動接球。

| 操作 | 鍵盤 | Xbox | PlayStation |
| --- | --- | --- | --- |
| 左手、右手接拋 | A、D | LB、RB | L1、R1 |
| 按住再接，高拋 | W | Y | △ |
| 按住再接，低位 | S | B | ○ |
| 按住再接，花式 | Shift | RT | R2 |
| 緊急救球 | Space | A | × |
| 獨輪車平衡 | ←、→ | 左搖桿或十字鍵 | 左搖桿或十字鍵 |
| 暫停、繼續 | Esc | Menu | Options |

- 手機直接點下方按鍵。想低接或加花式，可先按住功能鍵，再用另一指接球。
- 接錯手、失去時機或快漏接時，立刻用救球。正式演出每五秒可用一次。按 M 切換音效。
- 手把以瀏覽器標準 Gamepad 對應為準。按任一鍵喚醒，十字鍵移動選單焦點，左右切換選項，A 或 × 確認。震動依裝置及瀏覽器支援而定。
- 觀眾點播會顯示在計分板下方。在九秒內完成指定動作，獲得額外打賞和知名度。

## 節目與進度

「演出設定」可選節目、服裝、難度和畫質。預設三部曲每分鐘換幕，單項演出則持續三分鐘。

- 三球交叉依左右節拍起手。火把每四拍低接一次。手動花式下看到向下箭頭要蹲下。
- 台味大亂鬥包含珍奶、鳳梨、藍白拖、西瓜、雞排和電鍋。重量不同，落點和拍子也會變。
- 失手時藝人會揉頭、躲閃、拍火或滑倒。第一次三球漏接會被球砸到，連續失手會換動作。引人發笑可能賺到打賞，一直失誤也會讓觀眾離開。等光圈回來再繼續就好。
- 知名度達 60、150、280 依序解鎖旋轉球瓶、平衡獨輪車和終極壓軸。手動花式下球瓶須等握柄轉正，獨輪車要保持重心，壓軸還有背後接球。
- 知名度達 40、120、240 解鎖孔雀綠、皓白、鎏金表演服。精準接球與意外喜劇都能成名。演出結束才會存入進度。
- 設定、知名度和最高分保存在目前瀏覽器、目前網站來源的 `localStorage`。中途離開不計入成績。

## 燈光與畫質

在「演出設定」或暫停選單調整畫質。系統偵測到持續掉幀時會降低內部渲染解析度，保留原本的判定時間、鏡頭與介面。重新選擇畫質或改變視窗大小會重新估算。啟用作業系統的「減少動態效果」會停用速度模糊和失手特寫。

| 畫質 | 陰影與動態 |
| --- | --- |
| 高 | 聚光燈陰影、近距離遮蔽、動態模糊 |
| 中 | 減少遮蔽取樣，保留手和道具的速度模糊 |
| 低 | 保留接地陰影，停用聚光燈陰影、螢幕空間遮蔽與速度模糊 |

- `surfaces.js` 把街景與燈箱輻射亮度合入黃昏 HDRI，預先濾出各級粗糙度的環境光。人物、道具和街道使用 PBR 材質、法線及粗糙度貼圖。發光面、火焰與陰影貼花分開處理。遠處建築為透視對齊的影像，立體物件使用環境探針。廣場採乾燥霧面地磚，保留投影與溢出的茶水、果汁等短暫效果。
- `velocity.js` 記錄物件、骨架及實例的前幀變換。`cinema.js` 和 `optics.js` 在半精度 HDR 緩衝中重投影歷史影像，處理 TAA、速度模糊、景深、大氣散射、柔光和電影色調映射。判定環與文字不經過後製。缺少可渲染浮點色彩附件的裝置保留直接照明、材質貼圖與基礎反射，略過 HDR 探針與多階段後製。

## 專案與驗證

`src/show.js` 負責拍點、物理軌跡、分數和演出狀態，`main.js` 負責輸入、鏡頭和 UI。人物、IK 和服裝見 `people.js`、`performer.js`、`pose.js`、`wardrobe.js`。舞台與道具見 `street.js`、`props.js` 及 `prop-*.js`。聲音和雙語文案見 `audio.js`、`words.js`。

- `npm test` 檢查遊戲模型。啟動開發伺服器後，`npm run playtest -- http://127.0.0.1:4296/ --full` 會在本機 Chrome 讀取畫面光環，用 A、D 走完教學、實時三分鐘、謝幕、結算與再來一場。省略 `--full` 可快速檢查失誤、救球和暫停。加上 `--manual` 改測手動花式。
- `node test/motion.mjs balls spin torches taiwan drop finale cycle` 連接 4296 開發伺服器，用固定 60 Hz 步進輸出接拋連拍、手掌位移和接觸幀數據。圖片存在指令印出的暫存資料夾。這項檢查不測即時幀率。
- `node test/reactions.mjs /tmp/ximen-gags` 測試快慢拍提示，刻意錯接七種道具或動作，輸出撞擊與恢復的連拍。指令末端加 `phone` 改測手機視窗。
- `node test/look.mjs /tmp/ximen-shots adjacent` 固定鏡位、鏡頭、時間及輸入，輸出桌機和手機視窗截圖、相鄰火把畫格及 `shots.json`。加 `low` 可檢視低畫質，加 `fallback` 模擬瀏覽器缺少浮點附件。
- `node test/compare.mjs /tmp/before /tmp/after /tmp/compare.html` 比對兩次拍攝的鏡位、姿勢和時間，輸出可離線拖曳的對照頁。
- `node test/renderer.mjs` 讀回 GPU 的深度與速度資料，檢查材質覆蓋、歷史影像交換、減少動態效果以及模擬持續掉幀時的降解析度。需要支援浮點渲染的 WebGL 2 裝置。
- `node test/bench.mjs desktop phone crowd retina low` 實測 Chrome 的火把表演，用四秒暖機和七秒半取樣，列出 FPS、p95、p99 和掉幀。phone 模擬手機視窗，運算仍使用測試電腦的 GPU。
- 主站從根目錄執行 `npm run build:ximending-busker` 做單項建置，`npm run build` 產生主站及雙語頁。路徑是 `/showcase/ximending-busker/index.html` 與 `index.en.html`，以 `preview: true` 隱藏。只有網址的人可以直接開啟，此設定沒有密碼保護。
- 主站啟動後，從遊戲目錄執行 `node test/controls.mjs http://127.0.0.1:4321` 檢查導覽、雙語、觸控及模擬手把。依實際伺服器調整連接埠。
- 立體街道前景使用 HDR 照明及 PBR 材質，遠處建築用透視對齊的街景圖。道具碰撞採分步更新與簡化碰撞體，喜劇演出使用骨骼 IK、局部關節彈簧與定向初速。觀眾台詞以雙語對話泡泡呈現。

## 素材

- 七組人物骨架與衣著底圖、車輛使用 MLIT Japan Project PLATEAU 資產。來源及 MIT 聲明見 [人物](public/people/credits.txt)、[授權](public/people/license.txt) 和 [街景](public/street/credits.txt)。
- [街景素材清單](public/street/credits.txt) 同時記錄 Poly Haven 的 CC0 HDR 和 PBR 圖材與本專案既有機車授權。[Three.js 授權](public/three-license.txt)。
- 遠景和標題由 OpenAI Image Generation 為本作製作。道具、攤位及表演服細節由程式產生。Sound 生成原創節奏樂、街頭環境聲、掌聲、噓聲及角色反應，轉為 AAC 後由 Web Audio 混音。接球、火焰、碰撞和飛濺使用程序音效。

## Quick start

Serve the included build over HTTP with the Python command above, or run `npm ci --include=dev` and `npm run dev` in this folder. Open [the English game](http://127.0.0.1:4296/?lang=en). Choose Tutorial to practice four catches. Press **A** or **D** on green, or tap the matching side of the screen. Correct a mistake by quickly tapping the other side. The performer handles low catches, balance and combo tricks. Finish a three-minute show to bank fame and unlock acts and jackets.

On the default setting, the first six ball catches are 0.6 seconds apart. Look for **Slow** (0.8 seconds) and **Quick** (0.4 seconds) under the key. Tap once on green for either. A Perfect or Great on a marked beat scores 20% extra. The performer reacts to a drop and starts again on a steady beat.

Change **Graphics** in Backstage or while paused. The dry paving retains contact shadows at every quality level. On supported devices the game uses HDR lighting and temporal anti-aliasing. Reduced motion disables velocity blur and close-ups on a miss. The internal resolution can drop under sustained load without affecting the beat or the HUD.

For full control, select **Backstage → Controls → Manual tricks**. Hold **W** for height, **S** to catch low or **Shift** to spin. Press **Space** for a save. Steer the unicycle with the arrow keys. **Esc** pauses the game.
