# 紅包攻防戰：真的不用啦！ · Red Envelope Showdown

大年初二，你是大舅。60 秒後紅包還在手上就輸了。需要 WebGL 2，第一次按「開始過年」會開啟聲音。

## 本機遊玩

下載版已附 `dist/`。解壓縮後進入 `red-envelope`，執行 `python3 -m http.server 4289 --bind 127.0.0.1 --directory dist` 即可遊玩，不必安裝開發依賴。

修改遊戲時，在此目錄使用 Node.js 22 或 24。

```sh
npm ci --include=dev
npm run dev
```

開啟 [繁體中文版](http://127.0.0.1:4289/?lang=zh) 或 [English](http://127.0.0.1:4289/?lang=en)。獨立版本執行 `npm run build`，用 HTTP 伺服器提供整個 `dist/`。主站在根目錄執行 `npm run build`，網址為 `/showcase/red-envelope/index.html`，列於 Demo 列表並沿用全站的 GA4 同意設定。

## 選擇對手

主畫面按「難度設定」或「VS」即可換對手。使用鍵盤方向鍵移動、Enter 確認，或按手把方向鍵開啟選單並移動，以 A / × 確認、B / ○ 取消。選擇會保存在這個瀏覽器，下次回來還能挑戰同一人。

| 難度 | 對手 | 特色 |
| --- | --- | --- |
| 普通親戚 | 表姊 | 黃白棒球外套、高馬尾，喜歡繞到側邊快塞，持包時會找小孩幫忙。 |
| 資深長輩 | 姑丈 | 方框眼鏡、菱格背心，常假裝要走，回頭握手偷塞。 |
| 台灣阿姨 | 二姨 | 金框眼鏡、碎花上衣，擅長反擊，空手時偏好連環推掌。 |
| 人情世故之神 | 太姑婆 | 銀髮玉簪、暗紅織花衫，擅長用「下次不來」讓人僵住，禮貌值滿時會找全家來幫忙。 |

## 操作

| 動作 | 鍵盤與滑鼠 | 標準手把 | 觸控 |
| --- | --- | --- | --- |
| 移動 | WASD | 左搖桿 | 左搖桿 |
| 快塞、按住 0.42 秒後放開破防、拔河打拍子 | 左鍵或 J | X / □ | 塞 |
| 格擋，接觸前 0.14 秒按下完美推辭 | 右鍵或 K | LT / L2 | 擋 |
| 閃避 | 空白鍵 | A / × | 閃 |
| 假動作 | Q | B / ○ | 騙 |
| 特殊技 | E | Y / △ | 招 |
| 禮貌值滿時，全家總動員 | R | RB / R1 | 絕 |
| 暫停 | Esc | Menu | 右上角 |

手持紅包時用特殊技塞進書包，空手時推掌。朝對手加特殊技是握手，背向加特殊技是威脅明年不來。拔河時等白圈和金圈重合，按五次快塞鍵。體力耗盡後記得鬆手。

## 測試

- `npm test` 執行攻防、對局、語音分析、眨眼與重播插值測試。
- `node test/roster.mjs` 檢查四位對手切換、儲存、開局頭像、語言與觸控排版。`npm run playtest -- lineup` 依序與四人各打一場即時對戰，兩者皆可用 `RED_URL` 指定遊戲網址。
- 開啟開發伺服器後，`node test/cast.mjs` 檢查四人的骨架、手指權重、拖鞋和對手切換，並輸出選單用的角色近照。四張近照以人物代號命名，放在 `public/portraits/`。
- 開啟開發伺服器後，`node test/acting.mjs` 用兩段遊戲配音拍攝正面到側面的表情，並測量五指相對彎曲紙面及封口的距離。使用環境變數 `LEVEL=0` 至 `LEVEL=3` 指定對手，預設是二姨。雙向快塞和蓄力交接另以 30、60、120 Hz 取樣，`SHOTS` 可指定截圖及量測資料夾。
- 在開發伺服器執行中使用 `node test/motion.mjs`，以 60 Hz 檢查 17 組動作、手腕接縫、腳踝與褲管的相對位置，以及手指與紅包的接觸。可用 `SHOTS` 指定連拍圖輸出資料夾。
- `node test/portraits.mjs` 拍攝模型近照，檢查頂點、骨架權重及兩隻拖鞋翻滾落地的接觸。需開啟開發伺服器，可用 `SHOTS` 指定截圖資料夾。
- 本機已裝 Chrome 且遊戲伺服器執行中，可用 `npm run playtest` 跑兩場即時對戰，`npm run playtest -- layout` 檢查語系、畫質、滑鼠、鍵盤、模擬觸控及虛擬標準手把。可設 `RED_URL` 指向已建置的遊戲網址，`SHOTS` 指定截圖資料夾。
- `SITE_URL=http://127.0.0.1:48771 node test/look.mjs` 檢查已啟動的主站導覽、搜尋索引及雙語分享資訊。

## 素材

- 角色、場景、服飾、動作、紅包與道具由本專案程式建模。音樂、環境聲、擬音、大舅和二姨的華語與台語配音由 Sound 製作，搭配 Web Audio 混音及即時合成音效。姑丈沿用大舅的錄音，表姊和太姑婆沿用二姨的錄音，各自調整播放速度與音高。
- 嘴形由遊戲配音的音量與頻帶即時估算，保留表情和動作的混合權重供慢動作重播使用。標題畫面和沒有語音時使用預設表情節奏，無需麥克風。
- [Three.js](https://threejs.org/) 0.180.0 及 [Rapier](https://rapier.rs/) 0.19.3 的授權見 `public/three-license.txt` 及 `public/rapier-license.txt`。
- [莫大毛筆字體 Bakudai Bold](https://github.com/max32002/bakudaifont) 及 Anton 採 SIL OFL，授權見 `public/bakudai-license.txt` 及 `public/anton-license.txt`。
- [Industrial Sunset (Pure Sky)](https://polyhaven.com/a/industrial_sunset_puresky)，Sergej Majboroda 和 Jarod Guest 拍攝，Poly Haven CC0，沿用站內 HDR 環境貼圖。
