# 驗收與實際遊玩紀錄

2026-12-04 在本機正式建置預覽上完成。環境為 macOS、Apple M4 Pro、Chrome 158.0.8127.108。Chrome 由 Playwright 在沙盒外啟動，使用 WebGL 2／ANGLE Metal。瀏覽器主流程沒有記錄 JavaScript 錯誤及 HTTP 錯誤回應。

## 建置、玩法與畫面

| 驗收內容 | 實測結果 |
| --- | --- |
| 建置與單元驗證 | Vite 產出可獨立提供的靜態檔案。32 項 Node 測試通過，涵蓋路網、配送與班次、車體款式、長時間車流、開班街段密度、起步淨空、近遠模型與跟車鏡頭 |
| 連通性 | 檢查 26 × 26 組停靠點配對。五段單行路逆向須繞行。以車身半徑 0.58 m 沿所有取送組合的車道導航線取樣，確認沒有穿過場景碰撞矩形 |
| 擴區往返 | 從信義路五段出發，沿莊敬西街騎入新版莊敬路，再轉松智南街返回舊區。實騎 371.73 公尺、保留三心，全程使用油門、轉向及煞車，路上人車持續模擬。[路徑及碰撞紀錄](../output/playwright/expansion-ride.json) |
| 即時鍵盤配送 | 只用 Enter、E、W、A、S、D，從阿桂排骨飯左轉市府路，到台北 101 西門停妥。實騎 96.16 m，沿途四次讓行、兩次繞行，三心完成、五星、收入 NT$70（含小費 NT$11），隨即收到下一單。[鍵盤輸入與里程紀錄](../output/playwright/keyboard-ride.json) |
| 同班連送與逾時 | 種子 31 用油門、煞車與轉向完成阿桂排骨飯 → 台北 101 西門及灶腳刈包 → 市政大樓東門，合計 NT$154、三心收班。另外重新開班，在餐廳路緣停等約 51 秒，逾時後保留三心，成功接到下一單。[連單及逾時紀錄](../output/playwright/repeat-shift.json) |
| 碰撞與結算 | 騎乘時刻意多次接觸路側物與車輛，驗證扣心、零心結算及重新開班恢復三心。主動收班也能保留當班統計 |
| 探索與操作 | 試玩下線自由騎乘、開關地圖、偏離路線後重新尋路、拖曳與縮放 3D 鳥瞰、選取 101，再返回原地圖。桌面暫停、設定及繼續通過 |
| 觸控與手把 | Chrome 390 × 844 觸控模擬使用實際 pointer 事件加速、接受訂單及開地圖；另驗橫向 HUD。手把以標準映射模擬輸入驗證油門、派單、地圖及暫停 |
| 尖峰交通 | 每班 1,270 名人車角色。在信義路五段東向／市府路，使用固定路側相機記錄同一組機車紅燈停妥及綠燈後的位移，另以模擬測試多輪燈相與玩家已佔車格的情境。[同批車實測](../output/playwright/scooter-signal.json) · [前版交通基準](../output/playwright/traffic-comparison.json) |
| 桌面幀率 | 1440 × 900、高畫質、像素倍率 1。在信義路按油門，408 個 rAF 間隔平均 60.0 FPS，中位 16.7 ms，P95 16.8 ms，單次最長 16.8 ms。取樣結束影格有 268 次繪製呼叫、422,690 個三角形。[瀏覽器原始紀錄](../output/playwright/results.json) |

## 路口與新街區

[紅燈集結與綠燈起步影片](../output/playwright/scooter-wave.webm) · [紅燈停等](../output/playwright/scooters-red.jpg) · [綠燈起步](../output/playwright/scooters-green.jpg) · [台灣街屋](../output/playwright/xinyi-shopfronts.jpg) · [路緣施工](../output/playwright/pipeline-work.jpg) · [永春市場](../output/playwright/district-yongchun.jpg) · [騎進莊敬路](../output/playwright/expansion-ride.png)

路口使用測試模式的固定攝影機對準同一進口，沿用遊戲原本的物理、號誌、車流及玩家位置。影片以 12 FPS 記錄每五個 60 Hz 步進的實際畫面。街區鳥瞰使用遊戲內的地標選單。

## 截圖

[標題封面](../output/playwright/title.png) · [騎乘街景](../output/playwright/ride.png) · [尖峰路口](../output/playwright/rush-junction.png) · [取餐後導航](../output/playwright/picked-up.png) · [即時鍵盤送達](../output/playwright/keyboard-delivered.png) · [街區地圖](../output/playwright/map.png) · [信義全景](../output/playwright/district.png) · [101 鳥瞰](../output/playwright/taipei-101.png) · [收班結算](../output/playwright/receipt.png) · [手機騎乘](../output/playwright/mobile-ride.png)

街景、鳥瞰與所有取送餐畫面都從執行中的遊戲截取。標題封面為 ImageGen 原創插畫。

## 重跑

在一個終端啟動 `npm run build && npm run preview`，以下瀏覽器指令預設使用 4197 連接埠。macOS 上的 Chrome 測試依專案要求，從第一次執行即在沙盒外啟動。

```sh
npm test
npm run test:browser
npm run test:keyboard
npm run test:repeat
npm run test:traffic -- 9
node scripts/queue-audit.mjs 9 6 60
node scripts/expansion-ride.mjs
node scripts/street-observation.mjs --clip
```

`test:keyboard` 以瀏覽器的正常時鐘騎乘，讀狀態作方向回授。`test:browser` 也測試正常鍵盤與觸控輸入，並以可重現固定步數測試多次碰撞與結算。固定步仍使用同一份交通、物理、碰撞與任務邏輯。截圖與原始數值留在 `output/playwright/`。本機未安裝 Game Development Studio 的 `game-dev` CLI，本次實際量測採 Chrome 與遊戲時間步。

## 驗證邊界

- 手機測試是 Chrome 行動視窗與觸控模擬；尚未在實體 iPhone、Android、外接手把或低階 GPU 上長測。幀率是上述環境的短程樣本。
- 交通使用遊戲化路口互斥、車體分段圓與程序化事件。每秒檢查車間穿入可發現明顯持續重疊，仍可能漏掉瞬間接觸。上下客以停靠與開門呈現，沒有完整公共運輸班表或可搭乘的乘客系統。
- 本版聚焦壓縮信義商圈及單層道路；巷弄方向、店家、號誌時相與報酬採玩法設定。後續擴區可先加入經授權的路口幾何，再依同一批路網與碰撞測試驗收。
