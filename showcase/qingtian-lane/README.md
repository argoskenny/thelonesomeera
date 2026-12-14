# 雨歇 · 青田十二巷

使用支援 WebGL 2 及浮點色彩緩衝的瀏覽器開啟 `AfterRain.html`。執行時可離線，不需要另啟伺服器。

## 操作

- WASD 或方向鍵步行，按住 Shift 快走。拖曳環視，或按兩下進入滑鼠鎖定，按 Esc 解除。Q 和 E 可以左右轉頭。
- 手機左側拖曳移動，右側拖曳環視。點一下畫面叫出控制列。
- 按 M 或點控制列的地圖圖示查看位置與朝向。點地名可以直接前往，開啟地圖時會暫停移動。
- G 自動繞行兩個街廓，按任一移動鍵或拖曳即可接手。R 回起點，F 切換全螢幕，H 顯示或隱藏操作列。
- 數字 1 至 4 可切換巷口、車燈、夕照與回望視角。數字 5、6 直接移至巷口機車的後方與前方。7 前往五弄，8 到松風福德祠，9 到青田雜貨店，0 到十六巷。
- 在網址結尾加上 `#walk` 可直接開始自動漫步，也可以使用 `#8` 等數字開啟指定視角。

## 街區

十二巷與十六巷由南側的青田街、中間的五弄和北側的松風巷相連。五條道路的中心線合計約 339 公尺。步行可進入廟埕與雜貨店騎樓，止於廟階、店面和住宅外牆。自動漫步會走兩次五弄，繞行約 375 公尺，一圈約 4 分 23 秒。

## 本機開發

使用 Node.js 22 以上版本。在本資料夾執行下列命令。

```sh
npm ci
npm run dev
```

開啟 [本機場景](http://127.0.0.1:4397/)。修改後重新整理即可。執行 `npm run build` 發佈到 `public/showcase/qingtian-lane/`。執行 `npm run offline` 會建立內嵌所有資源的 `AfterRain.html`。

`src/main.js` 是入口。`src/layout.js` 定義道路與地標範圍，`src/navigation.js` 負責碰撞及漫步路線。建物、樹木與交通工具採公尺建模。啟動時會在三維網格中計算兩次間接漫反射，並將雲層和固定路燈的陰影預先算好。步行時會更新水面反射、枝葉、水紋與曝光。畫面在浮點 HDR 空間運算，再映射至一般螢幕。路線以戶外巷道為範圍，窗內採分層幾何與程序紋理。

## 素材

- 已附全部運行貼圖。選用的 `tools/materials.py` 可重建路面與牆面貼圖，使用 Python 3.12、NumPy、OpenCV 及 Pillow。
- 高空底圖使用 Greg Zaal 的 [The Sky Is On Fire](https://polyhaven.com/a/the_sky_is_on_fire)（Poly Haven，CC0）。`assets/stratus.webp` 以對數編碼儲存 4K HDR 的上半球。如需重新轉換，可安裝 sharp，再執行 `node tools/pack-sky.mjs the_sky_is_on_fire_4k.hdr`。
- 虛構街區的比例、綠蔭與材質參考[青田街老屋](https://vocus.cc/article/63c61b73fd897800014fefa0)、[青田七六周邊](https://rambletaipei.blogspot.com/2016/05/blog-post_19.html)、[雨天赤峰街](https://hk.trip.com/moments/detail/taipei-360-134468014/)與[台東晚霞](https://www.ftvnews.com.tw/news/detail/2022904W0047)。參考照片僅用於目視比對。
- Three.js r183 使用 MIT 授權，授權文字附於 HTML 與 `THREE-LICENSE.txt`。
