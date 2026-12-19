# THE WEIGHT OF SILENCE ｜ 寂靜的重量

先在網站根目錄執行 `npm --prefix showcase/weight-of-silence ci` 及 `npm run build:weight-of-silence`。建置會產生本目錄的離線版本，並同步至 `public/showcase/weight-of-silence/`。網站建置會補上分享資訊。

用支援 WebGL 2 的瀏覽器直接開啟 `index.html`。網頁內含模型、材質、字體和聲音合成程式，可離線播放。建議開啟硬體加速，戴上耳機，按右上角的全螢幕圖示。

## 觀看七幕

點底部 **Scroll to descend** 自動走完七幕，約 70 秒。移到下方中央可暫停，點 **Continue** 從原處接續。也可以用滾輪或觸控上下滑動來控制方向和速度。左上圖案可回到水面。

首次點擊畫面或播放時開啟聲音。若只使用滾輪，請點右上 **Sound off** 開聲。移動滑鼠可改變視角、推開花瓣，掠過水面會激起漣漪。

| 幕 | 景 | 互動 |
| --- | --- | --- |
| 01 | The Surface　水面 | 點擊雕像，逐次鬆動石塊、放出花瓣。 |
| 02 | The Fracture　裂隙 | 沿裂縫推近，穿越碎石與紅光。 |
| 03 | The Other Sea　彼岸之海 | 跟隨白鯨，朝日蝕的倒影下潛。 |
| 04 | The Sunken Choir　沉沒的合唱 | 在鯨骨拱廊中點擊，以回聲驚散魚群。 |
| 05 | Heart of Glass　玻璃之心 | 點擊讓水母收縮發亮，沿觸手靠近紅色的心。 |
| 06 | The Red Tide　赤潮 | 點擊震動花海，撐開黑色石門。繼續向前穿過光縫。 |
| 07 | First Breath　初息 | 等白花開滿枝頭，點擊驚起飛鳥。點 **Return to surface** 重返第一幕。 |

點左下幕次前往下一幕，也可按數字鍵 1 到 7 選幕。方向鍵可前後移動，Home 和 End 可回到開頭與結尾。網址尾端加上 `#act-4` 可直接從第四幕開始，其他六幕同理。

## 執行與重建

在專案目錄執行 `npm start` 可啟動本機伺服器，不用先安裝依賴。預設網址為 http://127.0.0.1:4187/ 。若該連接埠已被占用，可用 `PORT=4188 npm start` 指定其他連接埠。

修改 `src/` 或 `assets/` 後，可用 Node.js 22 或 24 重新產生單檔作品。

```sh
npm ci
npm run build
```

`src/main.js` 控制場景、運鏡與輸入。海面和天空在 `atmosphere.js`，雕像與通道在 `marble.js`，光學後製在 `film.js`。白鯨、花瓣、遺跡和 Web Audio 配樂分別由 `whale.js`、`petals.js`、`ruins.js` 和 `sound.js` 生成。

`choir.js` 與 `medusa.js` 負責海床、鯨骨、魚群和水母。`tide.js` 生成花田與石門，`breath.js` 和 `tree.js` 負責最後的水面、飛鳥和開花。`elements.js` 提供共用的場景與材質工具。

## 雕塑與素材

《大衛》頭部改作自丹麥國家美術館的公有領域石膏翻模掃描 [Head of David，KAS2232](https://open.smk.dk/en/artwork/image/KAS2232)。[原始 STL 與出處](https://commons.wikimedia.org/wiki/File:Michelangelo_Buonarroti,_Hoved_fra_statuen_af_David,_,_KAS2232,_Statens_Museum_for_Kunst,_3D_model.stl)。

`assets/david.bin` 是作品使用的裂解網格。若要重新切割，專案已附整形後的 `tools/scan.npz`。在有 NumPy 的 Python 3 環境執行下列命令。一般網頁建置可省略這一步。

```sh
python3 tools/ao.py
python3 tools/fracture.py
npm run build
```

若要從最初的掃描開始，可另將上述 STL 存為 `tools/david.stl`，在專案根目錄執行 `blender --background --factory-startup --python tools/sculpt.py` 重新產生 scan.npz。網格整形使用 Blender 5.0.1。

雲層、雷暴、晨山與石材基底紋理由 ImageGen 為本作生成。天空霧層、水波、光暈及材質細節由 GLSL 即時計算。英文使用 Cormorant Garamond，中文使用裝置上的襯線字型。字體與 Three.js 授權見 `assets/OFL.txt` 和 `assets/THREE-LICENSE.txt`。
