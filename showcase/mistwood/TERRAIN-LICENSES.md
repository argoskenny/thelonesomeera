# 溪谷與地表材質

以下攝影測量材質均來自 [Poly Haven](https://polyhaven.com/license)，依 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 釋出。

|檔名（public/assets/terrain）|原始材質|作者|
|---|---|---|
|earth|[Mud Forest](https://polyhaven.com/a/mud_forest)|eye-candy.xyz|
|litter|[Forest Leaves 02](https://polyhaven.com/a/forest_leaves_02)|Rob Tuytel|
|stone|[Mossy Rock](https://polyhaven.com/a/mossy_rock)|Rob Tuytel|
|gravel|[River Small Rocks](https://polyhaven.com/a/river_small_rocks)|Rob Tuytel、Rico Cilliers|
|moss|[Brown Mud Leaves 01](https://polyhaven.com/a/brown_mud_leaves_01)|Rob Tuytel|

遊戲使用的 JPG 為縮放、壓縮與通道合併後的版本。色彩貼圖已烘入局部遮蔽，-n 圖的 RG 通道是切線法線，B 通道由粗糙度與高度合成。relief.png 依序在 RGBA 通道保存泥土、落葉、岩石與河床的相對高度。溪流水面、漣漪、泡沫、地形、碎石、岩塊與落枝幾何由程式即時產生。

立體枯葉與植被共用 leaf.webp 圖集中的灌木葉片，來源見 [森林素材授權](./FOREST-LICENSES.md)。

[Rock Moss Set 01](https://polyhaven.com/a/rock_moss_set_01) 由 Kless Gyzen 製作，依 CC0 1.0 釋出。boulders.glb 保留原始六塊掃描岩石的幾何，調整 UV、移除貼圖未使用的下緣、縮小貼圖並合併為 GLB，畫面中的水線、青苔、朝向與材質由 cliffs.js 處理。
