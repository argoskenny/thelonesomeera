# 台北公車模擬器 · Taipei Bus Simulator

以雨後的信義區為背景，駕駛 12 公尺低底盤公車，從捷運市政府站出發，經松仁路、信義路抵達台北 101。88 信義幹線是遊戲設計的班次，距離、站序、號誌秒數與建築比例都為遊戲調整過。

## 啟動

在本目錄使用 Node.js 22 或 24 執行下列指令。

```sh
npm ci
npm run dev
```

用支援 WebGL 2 的瀏覽器開啟 [中文預覽](http://127.0.0.1:4288/?lang=zh) 或 [English preview](http://127.0.0.1:4288/?lang=en)。從原始碼單獨建置可使用 `npm run build`，以 HTTP 伺服器提供 `dist/`。從網站根目錄執行 `npm run build:taipei-bus` 可更新遊戲輸出，完整的 `npm run build` 會產生中英文正式頁面、分享圖標籤及 VideoGame 結構化資料。正式站使用共用 GA4，訪客同意後才記錄頁面瀏覽、遊戲瀏覽和首次互動。

## 駕駛

- **V** 或「自由駕駛」從車外跟車視角出發，自行控制油門、轉向與方向燈。幹道、支路、外環道和巷道都可雙向通行，不必依序靠站。按 **X** 會在目前道路依行進方向重新擺正車身。外環道、聯絡道及巷名是遊戲設計。再按 **V** 切回勤務。兩種模式都可按 **C** 切換視角，停妥後按 **B** 切換前進與倒車，再按 **W** 給油。
- **Enter** 開始勤務。每站停穩後按 **Enter** 或點「接送乘客」，車門會依上、下車需求開啟，所有乘客刷卡後自動關門。確認安全後重新按 **↑** 即可鬆手煞車起步。
- **↑／↓** 給油與煞車，**←／→** 轉向。也可以用 **WASD**。預設開啟轉向與方向燈輔助，靠站及右轉會自動打右燈。路口減速至 20 km/h 以下，放開左右鍵即可輔助轉彎。
- 仍可用 **Q／E** 手動打燈，**F／G** 分別控制前後門，**Space** 控制手煞車。使用手動開門時也請自行關門、解除手煞車。手機點「手動」可展開按鈕。
- **H** 鳴笛、**R** 雨刷、**C** 切換駕駛座／跟車／環車。拖曳環視，環車時滾輪縮放。**X** 回正到外側車道，班表加計 8 秒。**Esc** 暫停、調整畫質、聲音與語言。手機建議橫向。
- 六站交班時計算準點率、停靠精度、舒適度、安全與載客量。每趟車流獨立產生。支援瀏覽器台灣華語語音，接著播放[臺灣台語地名錄音](TAIGI.md)，同路段會共用錄音。

## 事故與罰金

碰撞時，兩車依車重、接觸位置和相對速度滑移、偏轉。車輛碰撞會損失動量，仍可加速、轉向、煞車與切換視角。車體留有形變與刮痕，公車保留最近四處撞痕。機車與自行車受到明顯撞擊時，車架和騎士分開翻滾。行人及騎士從當下姿勢開始，依撞擊方向、相對速度、關節限制、重力和地面摩擦作出反應。輕碰可能只有偏移或跌倒。前 19 次事故不會啟動自動煞車或鎖住油門，玩家可以繼續開。實體障礙物、路緣與開門安全連鎖仍有效。受困可按 **X**。事故罰單列出對方車種、撞擊速度、本次罰金與累積罰金。左上角會持續顯示事故次數與累積罰金。按 **Esc** 可查看每張罰單。

每張罰單全額計入本趟累積罰金，票款另計。法向相對速度以 km/h 四捨五入，未滿 10 罰 2,400 元，10 至 29 罰 4,800 元，30 以上或撞到行人罰 9,000 元。第 2 張起在基本罰額上依序加罰 1,000、2,000、3,000 元，以此類推。碰撞不同對象分別計次，同一對象持續接觸只計一次。撞路緣也會開單，持續頂住同一處不會重複開單。

本趟勤務與自由駕駛共用紀錄。回到車道或切換模式會保留紀錄。第 19 次事故會顯示最後警告，第 20 次立即吊銷駕照並結束本趟。按 Enter 或點「重新挑戰」以原模式開始新的一趟，恢復駕照，累積罰金與加罰次數歸零。用 `npm run drive -- license` 可在 Chrome 重現兩種語言的連續事故和重新挑戰。

## 畫質與裝置

在首頁設定或「暫停 → 畫質、語言與駕駛設定」選擇畫質。手機預設「低畫質（手機）」，內部畫面上限 36 萬像素，保留原生解析度介面、近距離乘客與即時後照鏡。左手按住金色方向鍵，橫滑可直接換向，右手可同時操作油門或煞車。

低畫質使用輕量街頭模型，交錯更新左右後照鏡，省略動態陰影、街景反射探針、濕地鏡射及多重後製。車流、行人、碰撞和勤務維持每秒 60 次的模擬步進。效能模式保留後製，降低陰影、鏡面更新頻率及取樣數。平衡模式支援 1080p。前三檔連續掉幀會暫時調低內部解析度。高畫質固定解析度上限並提高反射與體積光的取樣數。瀏覽器開啟「減少動態效果」時關閉動態模糊。

完整後製需要 WebGL 2 與 EXT_color_buffer_float。HDR 全景同時供應天空、環境光與太陽方向。濕路以鏡射相機為主，車漆和玻璃使用街廓反射探針與螢幕空間反射。畫面外的物件、透明表面與被遮住的光源只能近似呈現。後視鏡由獨立攝影機即時繪製。介面保留原生解析度。

## 驗證

`npm test` 跑物理、車門和交通測試。啟動伺服器後，`npm run drive -- controls`、`npm run drive -- drive`、`npm run drive -- perf` 分別測試操作、整趟班次和即時效能。後三個指令使用本機 Google Chrome，在 macOS 請依專案規定於沙盒外執行。以 BUS_URL 指定建置後的完整 HTML 網址，BUS_SHOTS 指定截圖目錄。整趟驗證採固定車流及每秒 60 次的模擬步進，逐步送出油門、煞車、方向燈和車門指令。FPS 以獨立的即時模式取樣。

`npm run drive -- keyboard` 使用方向鍵與 Enter 跑完六站，並驗證暫停、繼續與重開。另可用 `npm run drive -- incident` 重現追撞計程車、倒車與雙語罰單檢查，`npm run drive -- tumble` 驗證自由駕駛、機車碰撞與落地，`npm run drive -- replay` 擷取 300 幀上車、車損和人車分離的畫面。用 `npm run drive -- motion` 可在 BUS_SHOTS 指定的目錄輸出登車及事故的 300 張連續畫面，播放速率為每秒 30 張。

五個上客站共 18 位乘客，使用 7 套人物骨架與不同的臉部、衣料及配件。`src/passengers.js` 安排各站隊伍。`src/hail.js` 控制招手與左手指節，看到公車時抬手，前門開啟後放下。第一站按 Enter 開始後稍等兩秒，可拖曳視角看向前門，再按 Enter 接送乘客。

`node test/free-roads.mjs` 以相同油門時間試開 20 個舊邊界，測舊版時設定 `BUS_BASELINE=1`。`node test/free-tour.mjs` 以鍵盤連續試開外環道與穿巷路線，確認路名及轉向。兩者都使用 Chrome，可指定 `BUS_URL` 和 `BUS_SHOTS`。

`node test/districts.mjs` 在外環、支路、聯絡道與巷弄固定 12 個觀察點。統計公車 80 公尺內沿同一路段行駛、已提交繪製的車輛，另在五處用瀏覽器即時時鐘取樣。設定 `BUS_BASELINE=1` 可錄製舊版用於對照。外環和街區使用雙向循環車流，支路從上游路口補車。遠處降低交通更新頻率，公車附近的物理碰撞保持每秒 60 步。

`node test/pedestrians.mjs` 在 21 段道路以固定相機與時間拍攝，另測 5 個地點的 1080p 幀率。人數計入公車前後 80 公尺內同路段正走動的行人，包含鏡頭後方。設定 `BUS_BASELINE=1` 可拍攝舊版。行人沿街廓雙向行走，在路口分批過街。只有附近街廓需要逐步模擬過街及避讓，遠處的骨架分幀更新，行人保留原本的模型。

`node test/perimeter.mjs` 在 Chrome 比對六個幹道盡頭、十四個支路出口及遠景的固定鏡位。另用 `node test/edge-drive.mjs` 以鍵鼠試駕至忠孝東路邊界，測試環視、縮放和駕駛座。以 `BUS_URL` 指定遊戲網址，`BUS_SHOTS` 指定輸出目錄，`BUS_REFERENCE` 指向改版前的同一組截圖目錄。

`node test/hail.mjs` 會從第一站跑到最後一位乘客上車，擷取招手和 18 位乘客的遊戲畫面。使用 `BUS_SHOTS` 指定目錄，`BUS_REFERENCE` 指向舊版目錄核對拍攝時間、鏡頭及公車狀態。附加 `film` 會逐格擷取第一站開門前後 180 幀。這個指令會啟動本機 Chrome。

乘客從排隊到下車各自保留骨架與上一幀姿勢。同款服裝可以共用幾何資料，動作紀錄則分開保存。近距離人物會縮短動態模糊的取樣距離，移動時也會減少前幾幀對五官的影響。

`node test/passenger-focus.mjs` 以預設桌機和手機畫質測試乘客，逐幀推進並保留動態模糊。使用 `BUS_SHOTS` 指定擷取目錄，`BUS_REFERENCE` 指向舊版擷取目錄可核對鏡位、時間並檢查第二站的移動量。附加 `film` 可擷取 180 幀。

`node test/fare.mjs` 在 Chrome 以固定鏡頭拍攝前後門刷卡，附加 `film` 可擷取 180 幀。以 `BUS_URL` 指定測試網址、`BUS_SHOTS` 指定輸出位置、`BUS_REFERENCE` 指向舊版擷取目錄以驗證相機和時間一致。

`node test/continuity.mjs` 在 Chrome 逐幀追蹤開場機車，並在公車行經同一名行人時比對 8、19、65 公尺兩側的模型、骨架與材質，同時檢查沿路新增的行人在 37、65 公尺兩側是否保持同樣的模型。設定 `BUS_BASELINE=1` 可從舊版擷取同機位對照圖，略過新版專用的識別碼檢查。

`node test/traffic-continuity.mjs` 以自由駕駛追蹤同一台機車與掀背車，驗證接近、交會及駛離時的車體、騎士與駕駛模型。測試距離由公車量起，特寫鏡頭跟隨受測車輛。設定 `BUS_FILM=1` 會輸出 210 幀供慢動作比對。可同樣使用 `BUS_BASELINE`、`BUS_URL` 與 `BUS_SHOTS`，在 macOS 需於沙盒外執行 Chrome 測試。

在啟動本機伺服器後，用下列指令比對不同版本。執行第二行前先重新啟動伺服器，切換成待測版本。也可以設定 BUS_URL 分別指定兩個伺服器。兩次使用同一台電腦、同一個 Chrome 版本與相同的畫質設定，並依 macOS 專案規定在沙盒外執行。

```sh
BUS_SHOTS=/private/tmp/bus-before node test/render.mjs
BUS_SHOTS=/private/tmp/bus-after BUS_REFERENCE=/private/tmp/bus-before node test/render.mjs
npm run drive -- graphics
```

比對會固定車流種子、時間、視角與駕駛輸入，每個取景點連續繪製 16 幀後截圖，並核對兩次的座標、朝向、時間、時速和站序。手機畫面使用 Chrome 的 844 × 390 觸控模擬。用 `npm run drive -- mobile-drive` 檢查手機預設畫質的完整六站，`npm run drive -- controls` 測試雙指轉向、滑動切換及取消觸控，另以 `graphics` 檢查四種畫質、視角切換與 WebGL 錯誤。

近拍驗證使用 `test/close.mjs`。在兩份支援 QA 鏡位的建置上，分別執行以下指令。每次將班次開到取景秒數，畫面保持 1920 × 1080，固定物理時鐘並累積十個時間抗鋸齒樣本。腳本檢查世界相機矩陣、視角、車流、時間、車速與站序，任一不符即失敗。近拍只在網址含 `?qa=1` 且已凍結時鐘時生效。

```sh
BUS_SHOTS=/private/tmp/close-before node test/close.mjs
BUS_SHOTS=/private/tmp/close-after BUS_REFERENCE=/private/tmp/close-before node test/close.mjs
```

正常速度錄影可用 `BUS_URL="$NEW_URL" BUS_SHOTS=/private/tmp/live node test/live.mjs`。這段使用鍵盤、滑鼠操作，保留遊戲運作時鐘，直接錄製 WebGL 畫面和遊戲內建 Web Audio 音效，不含網頁介面或瀏覽器語音合成。用 `node test/live.mjs edge` 錄下忠孝東路轉入外環道，或以 `node test/live.mjs lane` 從市府路連續轉入聯絡道和 36 巷。

用 `node test/live.mjs district` 或 `node test/live.mjs ring` 錄製 28 巷與外環跟車。指令後方加上 `--perf` 即可關閉錄影，在 1920 × 1080 視窗實測同一段行駛的平均 FPS 及第 95 百分位幀時間。

動作對照攝影使用固定的 60 Hz 物理時鐘。兩版都從相同車流開始，駕駛到第二站拍攝前門、刷卡、走道與下車，再以自由駕駛重現騎士和行人事故。外景鏡頭按相同的世界座標移動，允許碰撞後的車速和位置不同。每一幀都檢查相機矩陣。影片模式每秒輸出 30 張 1280 × 720 的 JPEG，前半正常速度，後半碰撞以半速播放，無聲音。保留原版伺服器時可這樣重現。

```sh
BUS_URL="$OLD_URL" BUS_SHOTS=/private/tmp/old node test/motion.mjs
BUS_URL="$NEW_URL" BUS_SHOTS=/private/tmp/new BUS_REFERENCE=/private/tmp/old node test/motion.mjs
BUS_URL="$OLD_URL" BUS_SHOTS=/private/tmp/oldfilm node test/motion.mjs film
BUS_URL="$NEW_URL" BUS_SHOTS=/private/tmp/newfilm BUS_REFERENCE=/private/tmp/oldfilm node test/motion.mjs film
```

`src/tailoring.js` 在載入時為近景三角形細分、分配骨架權重並加入配件。`src/fare-grip.js` 建立持卡手型與袖口。`src/fare-pose.js` 使用兩台刷卡機的安裝角度計算手腕路徑。`src/coachwork.js` 將機車和汽車的小零件直接寫入既有車身批次。`src/driver-controls.js` 建立方向盤、儀表外圈和實體指針。車流按車型批次繪製。車輛與乘員保留同一套模型，距公車 186 到 226 公尺逐漸淡出。支線與道路端點在車流循環前也會淡出，公車周圍 25 公尺內維持完整顯示。行人在可見範圍內沿用同一套骨架、服裝和配件，開場機車沿固定車道駛過鏡頭。

## 素材與參考

- 一般步行、慢走取自 [CMU Graphics Lab 動作資料庫第 7 組](https://mocap.cs.cmu.edu/search.php?motion=%25&subjectnumber=7) 的 07_01、07_04。[BVH 轉換](https://github.com/una-dinosauria/cmu-mocap/tree/master/data/007)由 Bruce Hahne 製作。使用 `node scripts/bake-gait.mjs /path/to/007` 重新擷取步態。已將兩種步態的重心、肩部、手腕、足踝軌跡整合到遊戲，階梯與刷卡另以逆向運動學計算，碰撞用關節約束模擬。原始資料的[使用條款](https://mocap.cs.cmu.edu/)禁止轉售動作資料本身。

- Three.js 0.180.0 依 [MIT 授權](public/three-license.txt)使用。車身、座艙與街廓以程式建模。近景七組人物改編自 [PLATEAU](public/riders/CREDITS.md)，依 [MIT 授權](public/riders/LICENSE.txt)使用。骨架姿勢、踏階、刷卡與就座由遊戲運算。事故表情圖集及吊銷駕照插圖由 OpenAI ImageGen 生成，放在 `src/art/`。三張臉部材質圖集為 OpenAI Image Generation 產生的虛構成年人物，透過綁定空間座標對齊五官。
- 車流、備用行人模型、街景及人孔蓋改編自本站 Hell Rider Taipei，柏油紋理來自 showcase/rongan-after-rain。其他[街景、植栽與掃描材質來源](public/city/credits.txt)隨遊戲附上。街聲及引擎聲沿用台灣建築拆除模擬器的 OpenAI Sound 素材，其餘機械聲與刷卡提示由 Web Audio 即時產生。
- 天空取自本站 Taipei Titans 使用的 [Industrial Sunset (Pure Sky)](https://polyhaven.com/a/industrial_sunset_puresky)，Sergej Majboroda、Jarod Guest，CC0。街景依距離分區並調整細節，車流透過實例化與視錐剔除控制繪製量，環境反射、濕地、後視鏡與陰影由即時場景產生。
- 站名與地理參照[大臺北公車](https://ebus.gov.taipei/EBus/VsSimpleMap?routeid=0113000100)、[臺北市政府信義計畫區資料](https://www-ws.gov.taipei/001/Upload/373/relfile/13197/8406863/cac11fca-524e-4e8c-8b73-89d181586ae1.pdf)、[台北 101 建築結構](https://www.taipei-101.com.tw/tw/concept/structure)。公車外型和駕駛座參照[臺北市交通局](https://dot.gov.taipei/News_Content.aspx?n=D739A9F6B5C0AB95&s=79F3D24F99224435&sms=72544237BBE4C5F6)與[桃園誌](https://www.taoyuanstory.tw/article/20241000302)。刷卡與票價參照[臺北市公共運輸處](https://www.gov.taipei/News_Content.aspx?n=EEC70A4186D4C828&s=CFB764DA985F4E0C&sms=87415A8B9CE81B16)與[票價說明](https://ebus.gov.taipei/RelatedLinks/TicketInfo)。
