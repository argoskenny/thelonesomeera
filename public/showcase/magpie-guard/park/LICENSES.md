# 公園樹林素材授權

`src/grove/` 依地形建立榕樹、樟樹、椰樹、灌木、公園設施、行人與建築。以下 `public/park/` 材質沿用本機 Mistwood 專案已處理之版本。

## Poly Haven

下列攝影與掃描材質皆依 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 提供，參見 [Poly Haven 授權](https://polyhaven.com/license)。

| 檔案 | 原始素材 | 作者 |
| --- | --- | --- |
| moss.webp | [Moss Wood](https://polyhaven.com/a/moss_wood) | Rob Tuytel |
| camphor-*.webp | [Japanese Camphor Bark](https://polyhaven.com/a/japanese_camphor_bark) | Charlotte Baglioni |
| leaf.webp 下半部 | [Fern 02](https://polyhaven.com/a/fern_02) | Rob Tuytel、Rico Cilliers |
| leaf.webp 下半部 | [Shrub 01](https://polyhaven.com/a/shrub_01) | Rico Cilliers |
| leaf.webp 下半部 | [Grass Medium 01](https://polyhaven.com/a/grass_medium_01) | Rob Tuytel、Rico Cilliers |

樹皮的顏色、法線與 ARM 紋理轉為 WebP。蕨葉、灌木葉與草葉將漫射及遮罩通道合併，調整明度並編入圖集。對應的法線紋理和依葉面亮度推算的粗糙度打包為 `leaf-surface.webp`，其中小枝的微法線以 EZ-Tree 葉片影像的亮度梯度計算。

## EZ-Tree

`leaf.webp` 的樹冠和小枝使用 Daniel Greenheck 的 [ash.png、oak.png、pine.png](https://github.com/dgreenheck/ez-tree/tree/main/src/app/public/textures/leaves)，重新配列、疊合成枝簇，並處理邊緣、曝光及遮罩。參見 [素材說明](https://github.com/dgreenheck/ez-tree/blob/main/src/app/public/textures/LICENSE.md)。

`crown.webp` 由 `tools/grove/crown.mjs` 以 `leaf.webp` 上半區的 ash 與 oak 圖層重新排列、旋轉、調色並烘焙為四種樹冠枝叢。

MIT License

Copyright (c) 2024 Daniel Greenheck

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
