# L’INFINI

## 在本機開啟

使用 Node.js 22 與支援 WebGL 2 的瀏覽器。在解壓後的 `linfini/` 或專案的 `showcase/linfini/` 執行

```sh
npm ci --include=dev
npm run dev
```

開啟 [本機預覽](http://127.0.0.1:4328/showcase/linfini/)。可加上 `?lang=zh` 或 `?lang=en`，也能用右上角切換語言。

執行 `npm run build` 產生 `dist/`，再用 `npm run preview` 開啟終端機顯示的網址。靜態主機請將 `dist/` 內容掛在 `/showcase/linfini/`，透過 HTTP 或 HTTPS 載入。

## 操作

- 捲動或上下滑動可前進與倒退。左上選單可直達五幕，第三幕下方的三條線可切換前、中、後調。
- 第一幕和第四幕將滑鼠移向花葉會改變景深。第四幕拖曳瓶身旋轉，點放大鏡看細節。點香水名稱、箭頭或在瓶身上快速左右滑動可切換香水。鍵盤聚焦瓶身後，用方向鍵旋轉、Home 復位。
- 選擇 50 或 100 ml 後可加入購物袋。內容保存在本機瀏覽器，結帳僅模擬流程，不會收款或送出訂單。
- 開啟系統的「減少動態效果」可停用自動漂浮、枝葉回彈和慣性轉場。

## 模型與素材

網頁從 `src/crystal.ts`、`hardware.ts`、`bottle.ts` 即時建立瓶壁、液體、吸管與金屬件。`liquid.ts` 依瓶身移動與旋轉計算液面晃動，`vessel.vert` 和 `vessel.frag` 處理彎月面、厚底折射與焦散。`stage.ts` 控制鏡頭和倒影，`studio.ts` 建立浮點 HDR 燈光環境，`air.ts` 與 `backdrop.frag` 處理微粒和背景。

`src/botanicals.ts` 和 `plant-surface.ts` 建立黑胡椒與沉香木、大馬士革玫瑰、佛手柑與柑橘花、香草蘭與香草莢。`breeze.ts` 依游標和瓶身轉速計算前後枝葉的阻尼運動。`bend.glsl` 讓葉面、葉脈、露珠和陰影沿同一個支點彎曲。

`composition.ts` 設定四款香材在桌機、手機的擺位與進退場曲線。後景先換，前景再接手。`passage.ts` 讓胡椒粒、玫瑰花瓣、露珠和香草蘭花瓣在兩組香材之間飛過鏡頭。這段動態由網頁執行，GLB 保留各款展示時的靜態構圖。

`shots.ts` 定義每款香水的鏡頭軌跡和拉焦節奏。第四幕切換香水時，鏡頭穿過 `foreground.ts` 生成的胡椒藤、玫瑰花瓣、帶露珠的柑橘葉或香草蘭。`lens.ts` 與 `lens.frag` 分別讀取前景和瓶身的深度，依焦距合成景深。`dew.frag` 將當幀的瓶身與攝影棚燈光折射、反射到 AZUR 的水珠上。

`garden.ts` 從相機和瓶身附近的兩個視角取樣植物幾何，`garden.frag` 依深度模擬景深。玻璃以局部色彩與深度圖近似反射及折射，液體交界取自當幀的液面。

若修改網格或頂點順序，請在 Vite 預覽的瀏覽器主控台執行 `await (await import('/showcase/linfini/tools/bake.ts')).saveShadows()`，將下載的 `botanical.bin` 和 `botanical-mobile.bin` 放回 `public/images/` 後重建。這兩個檔案分別儲存桌機和行動版的逐頂點環境遮蔽。

下載包的 `glb/` 含四款 100 ml 模型與四組對應香材。將同款的兩個檔案（例如 `rose.glb` 和 `rose-botanicals.glb`）一起匯入 Blender 即可對位。匯出程式在 `tools/export.ts`。GLB 使用 PBR 材質，動態折射、光影和液面效果需在網頁觀看。

`public/images/` 包含由 ImageGen 生成的絲緞、佛手柑、玫瑰和沉香木背景，以及用於植物模型表面顏色和凹凸細節的 `botanical.webp` 材質圖集。字型與套件授權見 `public/licenses/` 及各套件內的授權聲明。

## 在 The Lonesome Era 專案中使用

安裝相依套件後，可從主專案根目錄執行 `npm run dev:linfini`。執行 `npm run build:linfini` 可單獨建置，完整的 `npm run build` 會產生中英文分享資訊與網站地圖，並透過共用語言腳本載入需經同意的 GA4。
