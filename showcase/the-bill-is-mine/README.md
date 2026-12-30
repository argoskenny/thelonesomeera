# 這攤我請！　THE BILL IS MINE

除夕夜，金滿樓海鮮餐廳。十八桌共 NT$16,880。大舅、二姨、姑丈、爸爸、阿嬤和你同時擠到櫃檯。誰都不肯讓別人買單。

## 直接開戰

本目錄執行以下指令，用支援 WebGL 2 的瀏覽器開啟[本機遊戲](http://127.0.0.1:4398/showcase/the-bill-is-mine/index.html?lang=zh)。首次安裝需 Node.js 和 npm。遊戲執行時使用隨附素材，所有付款均為虛構。

```sh
npm ci --include=dev
npm run dev
```

按「開始搶付」就從餐廳走道起跑。你是金圈的 1P，穿過屏風中間的空隙，到「結帳處」正中間搶刷卡機。拿信用卡揮開人群，靠近機器按住同一鍵就能感應。被撞開時保留進度，趕快跑回來！

左上方列出六人的動作和刷卡進度，你固定在第一列。綠色亮起代表正在刷卡，皇冠標出領先者。先刷滿的人付款。30 秒內沒有人刷滿，就由進度最高的人買單，同分時比誰離刷卡機近。結算後可以重播特寫、下載戰績圖或再戰一場。

刷滿時先拍感應成功的瞬間，時間到則從領先者的信用卡切入。六個人都有專屬的買單台詞。按「跳過」、空白鍵、Enter、Esc 或手把 A 可直接看收據。開啟「減少動態效果」時，直接顯示買單合照和收據。

| 操作 | 鍵盤 | 滑鼠 | 標準手把 | 觸控 |
| --- | --- | --- | --- | --- |
| 跑動推擠 | WASD 或方向鍵 | 搭配鍵盤 | 左搖桿 | 拖動左側搖桿 |
| 揮卡，靠近時按住刷卡 | J | 左鍵 | RT / X | 揮卡鍵 |
| 借過一下！衝撞 | 空白鍵或 K | 右鍵 | A / LT | 衝撞鍵 |
| 這攤我請！迴旋 | Q | 搭配鍵盤 | Y | 迴旋鍵 |
| 暫停 | Esc | 右上角 | Menu | 右上角 |

兩招從開場就能用。衝撞沿移動方向衝出，沒按方向時朝刷卡機衝，貼著櫃檯時可以橫向撞開人，冷卻 1.45 秒。被包圍時用迴旋，一口氣把身邊的人打散，冷卻 5.5 秒。青綠色箭頭標出衝撞方向，迴旋時會揮出金紅色弧光、撒出銅錢。技能圖示的數字是剩餘冷卻秒數，圓環補滿即可再用。遊戲設定可開啟「減少動態效果」。

開場直接按 Q 試試看。大舅和二姨會往兩側翻出去，連椅子、碗盤和湯鍋都會飛起來。走道與櫃檯旁各有兩桌可以撞翻。用衝撞直接撞上桌椅，或把親戚打進椅背，都會算進結算單的撞翻桌數。桌椅留在地上，跑過去還能把倒下的椅子踢開。每次再戰都會重新上菜。

## 建置與發布

獨立打包用本目錄的 `npm run build`，產物在 `dist/`。主站從儲存庫根目錄執行下列流程。

```sh
npm ci --include=dev
npm run ci:showcases
npm run build:the-bill-is-mine
npm run build
HOSTNAME=127.0.0.1 PORT=4399 npm start
```

主站網址為 `/showcase/the-bill-is-mine/index.html` 和 `/showcase/the-bill-is-mine/index.en.html`。可用 `?lang=zh` 或 `?lang=en` 指定語言。兩個語言版本均公開收錄於網站地圖，並由主站在使用者同意後載入 GA4。完整建置會重建 `public/showcase`，請只改來源。正式發布依主站 README，由乾淨 main 工作區執行 `npm run verify:release` 與 `bash deploy.sh`。

## 測試

本目錄執行 `npm test` 檢查攻防、角色模型，以及六位角色在不同持卡姿勢下的指尖位置。啟動開發伺服器後，以 `npm run playtest` 跑十場對局，`node test/gallery.mjs` 取樣 1080p 效能，`node test/view.mjs` 擷取桌機、手機直向與橫向畫面。`node test/cover.mjs` 單獨檢查封面，`node test/motion.mjs` 用一般速度擷取出招和結算，`node test/hud.mjs` 檢查多種螢幕比例、技能冷卻和減少動態效果。主站建置啟動後執行 `node test/published.mjs` 檢查雙語、入口、鍵鼠、手機多指操作與分享圖。瀏覽器測試使用本機 Chrome，Codex 在 macOS 執行時首次即申請沙盒外權限。

用 `node test/finale.mjs` 在測試頁依序排演六位角色買單，檢查感應與限時兩種結尾、跳過、重播及收據位置。用 `node test/impact.mjs` 實測開場迴旋、側向衝撞、櫃檯混戰與窄螢幕，檢查命中、騰空、翻桌、落地、暫停與重新開局。測試預設輸出在主站的 `output/the-bill-is-mine/polish/`。開發版提供唯讀 `observeClash()` 和遊戲時鐘倍率。十場測試以 4 倍遊戲時鐘執行。主站測試與效能取樣使用正常速度。

## 素材與原始檔

- `src/restaurant*.js`、`src/banquet.js` 和 `src/props.js` 由程式產生原創餐廳、街景、桌菜、餐具、付款道具及紋理。餐廳保留桌菜建模原始檔，目前鏡頭跟隨玩家從走道跑到櫃檯。場景的視覺參考包括[台北海鮮餐廳門面與水族箱](https://www.tripadvisor.com/Restaurants-g293913-c33-Taipei.html)和[圍爐桌菜](https://www.cna.com.tw/business/chinese/424650)，未打包參考照片。
- `public/cast/` 的七組人物基礎骨架與貼圖沿用本站資產，源自日本國土交通省 Project PLATEAU，採 MIT 授權。虛構臉部圖集源自本站 Taipei Bus。詳見 [資產出處](public/cast/credits.txt) 和 [授權](public/cast/license.txt)。`src/cast*.js` 和 `src/fighters.js` 負責造型、手部、動作與 IK。
- 信用卡以 `src/card-grip.js` 的接觸點和指節方向固定在拇指與食指之間，`src/combat-pose.js` 控制跑動和攻擊姿勢，`src/skill-effects.js` 繪製衝撞速度線、迴旋銅錢及命中星芒。
- `public/portraits/` 的頭像由實際角色生成。開發伺服器運行時可於本目錄執行 `node tools/portraits.mjs` 重新產生六張圖片。
- Blender 可執行下列指令匯入七組原始角色與材質，輸出路徑請指定新檔案。餐廳、服飾、道具與演出由 Three.js 即時生成。
- 配樂與餐廳環境音由 OpenAI Sound 為本作生成，分段、淡入淡出後以 AAC 打包。其他短音效由 Web Audio 在操作時產生。對白依裝置的本機 zh-TW 語音即時朗讀，無對應語音時使用字幕。
- 莫大毛筆字體 Bakudai Bold 子集與 Anton 採 SIL OFL 1.1，詳見 [Bakudai](public/bakudai-license.txt)、[Anton](public/anton-license.txt)。Three.js 0.180.0 採 [MIT](public/three-license.txt)，Rapier 0.19.3 採 [Apache 2.0](public/rapier-license.txt)。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P tools/import_cast.py -- /tmp/banquet-cast.blend
```

## 已知範圍

本版只提供櫃檯大亂鬥，可在餐廳中央走道、屏風和櫃檯之間跑動。人物以骨架動作和程序化表情呈現，仍看得出 3D 建模痕跡。推擠與攻擊依身體距離、方向和出手時機判定。`src/knockback.js` 控制人物擊飛與起身，`src/table-flip.js` 和 `src/props.js` 以 Rapier 模擬桌椅、餐具、菜餚、卡片與鈔票。桌椅可以推開，不會擋住回到櫃檯的路。多人搶位時肢體或道具可能短暫交疊。觸控和標準手把為模擬輸入，未在實體手機或手把驗證震動。
