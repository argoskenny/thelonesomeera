# 素材與授權

場景製作採用公尺制。地形、樹形、地表散布、動物與水汽由程式生成，岩石另含掃描模型。所有執行時資源皆隨專案提供。

- [Sunset Forest](https://polyhaven.com/a/sunset_forest) 由 Andreas Mischok 拍攝，`public/assets/sunset_forest_2k.hdr` 用於環境反射和間接光。
- [The Sky Is On Fire](https://polyhaven.com/a/the_sky_is_on_fire) 由 Greg Zaal 拍攝，`public/assets/clouds.hdr` 使用天空部分，與即時雲層和山脊合成。

以上 HDR 全景取自 Poly Haven，依 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 釋出。

- [樹木與林下植被，CC0、MIT](FOREST-LICENSES.md)
- [掃描岩石與地表貼圖，CC0](TERRAIN-LICENSES.md)
- [環境錄音與改編內容，CC BY 4.0](AUDIO-LICENSES.md)
- [Three.js 與範例載入器，MIT](THREE-LICENSE.txt)

## 取景與技術參考

松羅的巨石溪谷、倒木與著生植物參考[林業保育署松羅步道摺頁](https://tps.forest.gov.tw/TPSWeb/wSite/public/Data/f1453193233628.pdf)，遠景霧層與高聳林木參考[太平山導覽](https://tps.forest.gov.tw/TPSWeb/wSite/public/Data/f1515725762289.pdf)。溪畔樹蕨和林下生態另參考[林美石磐步道](https://recreation.forest.gov.tw/en/Trail/RT?tr_id=008)、[滿月圓森林遊樂區](https://recreation.forest.gov.tw/en/Forest/RA?typ_id=0200001)和[新寮瀑布步道的生態介紹](https://recreation.forest.gov.tw/EN/Trail/RT?tr_id=011&typ=3)。亦查閱[台灣霧林紀錄片《神殿》介紹](https://www.youtube.com/watch?v=uXWEj5KJuJ4)。本場景為原創想像山林。導覽及影片內容僅為參考，未收錄其影音。

技術參考包括 [JCGT 的輻照度場論文](https://jcgt.org/published/0008/02/01/)、[Advances in Real-Time Rendering 的 Nubis 體積雲介紹](https://advances.realtimerendering.com/s2025/content/Advances_s2025_Tatarchuk_partI.pdf) 與 [Three.js 渲染器說明](https://threejs.org/manual/pages/webgpurenderer)。本專案使用自行實作的簡化演算法。
