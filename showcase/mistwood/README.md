# 霧棲 · Mistwood

雨後台灣山林的即時第一人稱漫遊。推薦使用支援 WebGL 2、浮點色彩緩衝區及硬體加速的桌面版 Chrome。作品採 HDR 線性渲染後映射到 sRGB 顯示。

## 啟動

直接用瀏覽器打開交付的 **Mistwood.html** 即可離線探索。第一次點擊畫面或按移動鍵才會開啟環境聲。若要保持安靜，點右上角的喇叭即可關閉。沒有背景音樂。

若要使用原始碼，請安裝 Node.js 22.12 以上版本。在專案目錄執行以下命令，依終端機顯示的本機網址開啟。

```sh
npm ci
npm run dev
```

- `npm run build` 在 `dist/` 產生可由 HTTP 伺服器提供的靜態網站。用 `npm run preview` 檢查。
- `npm run offline` 在 `standalone/` 產生包含所有資源、音訊、程式與授權文字的 Mistwood.html。
- 只有安裝開發套件需要網路。遊戲本身不連線下載素材。素材名單及出處見 [ASSETS.md](ASSETS.md)。

## 操作

| 操作 | 按鍵或手勢 |
|---|---|
| 步行、慢跑 | WASD 或方向鍵，按住 Shift 慢跑 |
| 蹲下與站起 | C 切換 |
| 觀察 | 拖曳滑鼠，雙擊鎖定游標，Esc 解除。Q、E 也能左右轉頭 |
| 自動沿步道前行 | G 開始或停止，手動移動會中止 |
| 觀景點 | 1 到 6，或點左上方「霧棲」。R 回到溪畔起點 |
| 選項 | P 設定，M 環境音，F 全螢幕，H 隱藏或顯示介面 |
| 觸控 | 左側拖曳走路，右側滑動環視。可同時操作。從設定隱藏介面後，輕點兩下復原 |

自由步行區約 136 × 136 公尺，場景外圍另有遠景。從溪畔往上游走會遇到兩次涉水處。向西側山坡攀升可抵達第 6 處觀景點。自動前行以主要步道為起點，在遠離步道的位置可能被樹木阻擋，請按 R 回起點。

光線在約 13 分鐘內從黃金時刻過渡到藍色時刻並停留。設定中的時刻為藝術設定。拖動時間會暫停推進。可關閉行走晃動與鏡頭特效，或調整曝光。若裝置吃力，建議用低或中畫質並啟用動態解析度。

網址可加 `?view=6&dusk=0.61&q=3&clean` 或 `#walk`。view 為 1–6，dusk 為 0–1 且會暫停自動推進，q 為 0–4，clean 隱藏介面，fixed 固定解析度。開發時加 inspect 才會開放本機診斷資訊 `window.mist`。

## 實作和限制

- Three.js r180 的 WebGL 2 管線使用 GLSL 自訂 PBR、HDR 環境貼圖和 PMREM。沒有 WebGPU 後端。森林、地形、風動及水面著色器與 WebGL 實作共用資料。
- `src/probes.js` 建立 88 × 88 × 21 個局部探針。由樹冠、木幹、岩石和地形估算遮蔽，對天空與日照兩組光源各算兩次漫反射傳遞，執行時依光色混合。粗網格無法完整描繪每片葉子的彈射光。植被擺動更新日照陰影，探針幾何保持不變。
- `src/optics.js` 處理體積光、接觸遮蔽、濕地反射、時域抗鋸齒、曝光適應及 ACES 色調映射。高畫質起會對部分濕表面做螢幕空間追蹤。水面共用鄰近平面的鏡像，水位落差、離開畫面的反射、快速轉頭或低畫質更新頻率可能造成偏差或短暫殘影。
- 植物近看可辨識葉片圖集和程序化造型，部分草葉會交錯。大型障礙採碰撞圓柱近似，細枝與草葉可穿過，邊界及陡坡並非物理登山模擬。溪水以流動向量與法線位移模擬，沒有解算完整流體。
- `src/soundscape.js` 結合 CC BY 錄音與程式合成。耳機有助辨別水流和鳥聲的方位。

## 重現測試

`validation/performance.json` 保留 Chrome 量測值，`validation/cameras.json` 保留截圖時的相機與光線設定。測試程式使用本機 Google Chrome 和 Playwright 1.66.0，請先完成離線版建置，再執行下列命令。測試預設在獨立的無頭瀏覽器執行，輸出存放在 `validation/`。

```sh
npm install --no-save --package-lock=false playwright@1.66.0
node validation/run.mjs perf
node validation/run.mjs interaction
node validation/run.mjs check-audio
node validation/run.mjs touch
node validation/run.mjs trail
```

效能樣本取自相同位置出發的自動步行，每檔約 6.1 秒，停用動態解析度。幀率以 requestAnimationFrame 計算，會受瀏覽器和螢幕刷新限制。觸控測試是 Chrome 裝置模擬。
