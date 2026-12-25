# The Lonesome Era

The Lonesome Era 是一個以 Next.js 建置的個人創作網站，內容集中在作品、前端與遊戲實驗，以及開發文章。主站只保留四個清楚的入口：

- `/`：首頁與精選內容
- `/demo`：Demo、遊戲與 AI 實驗
- `/blog`：文章列表
- `/about`：網站理念與作者介紹

文章內容不使用資料庫或後台。每篇文章都是 `public/blog/` 內可直接閱讀與部署的靜態 HTML。

## Project structure

```text
src/
  app/(site)/          # 首頁、Demo、Blog 列表、About
  components/          # 共用版面與 UI 元件
  data/                # Demo 與 Blog 的靜態 metadata
public/
  blog/                # Blog HTML、共用文章樣式
  showcase/<project>/  # 對外發佈的獨立 Demo 成品
  selfiecat.html       # Selfie Cat 既有產品展示頁
showcase/<project>/    # 所有獨立 Demo 的唯一維護位置
scripts/               # Standalone build 與同步腳本
```

所有 DEMO（含純靜態實驗）均維護於 `showcase/<project>/`。Selfie Cat 來源是 `showcase/selfie-cat/`，發布後保留原網址。共用的回官網控制項和翻譯字典維護於 `showcase/_shared/`。Git 忽略產出的 `public/showcase/`、`public/selfiecat.html`、`public/selfie-cat/`、`public/demo-home.js` 和 `public/locales/`。

## Development

```bash
npm ci --include=dev
npm run ci:showcases
npm run dev
npm run lint
npm run build
npm run verify
npm run verify:release
```

`npm run build` 會一併封裝 standalone 所需的 `public/` 與 Next.js static assets；完成後可直接用 `npm start` 驗證 production 產物。

`npm run verify` 會檢查主站與所有具測試／型別檢查的 showcase；`npm run verify:release` 還會重建全部發布輸出，啟動 production standalone server 並檢查主路由、文章與 demo。CI 另以 `npm run check:generated` 確認產物完整且沒有被 Git 追蹤。

### 建置速度與快取

- 日常開發可執行 `npm run build:changed`。首次會完整建置，之後只重新編譯輸入有變動或快取損壞的 Demo。每次都會清空 Demo 發布目錄、同步靜態檔案、產生雙語與 SEO 標籤並檢查產物。快取放在 `node_modules/.cache/tle-showcases/`，根目錄執行 `npm ci` 會清除它。
- `npm run build:standalone`、`npm run build`、`npm run verify:release` 與部署流程一律完整建置，不讀取上述快取。安裝、建置和驗證各階段依 CPU 與記憶體同時處理 1 到 4 個專案。若要限制資源，可用 `TLE_JOBS=2 npm run verify:release`，設為 `1` 即逐一執行。任一專案失敗時會停止分派新工作，等執行中的工作結束後回傳失敗。
- 新增獨立建置專案時，在 `scripts/showcase-projects.mjs` 登錄專案、檢查項目和需要同步的 `dist`，並加入對應的 `build:<project>` 指令。若編譯時會讀取專案目錄外的檔案，也要在 `scripts/showcase-cache.mjs` 的 `extraInputs` 登錄，讓來源變更時能更新快取。

### 雙語頁面與共用素材

- 完整建置和 `build:changed` 會先從每個 Demo 的原始輸出整理素材，再產生中英文頁面。`scripts/shared-assets.ts` 只處理已登錄的作品，依內容雜湊發佈到 `public/showcase/_shared/assets/`。更新素材後網址會隨內容改變，中英文頁面仍各有自己的網址、標題和分享資訊。
- 3D 作品透過 Three.js 載入的材質和模型可在載入前呼叫 `useSharedMaterials`，環境錄音則透過 `sharedAsset` 取得網址。跨作品相同的檔案共用網址。單獨建置沒有對照表時沿用本地檔案。新增含內嵌媒體的作品前，先確認使用一般網址和傳統腳本，且沒有依賴內嵌資料格式或執行位置。
- `npm run check:generated` 檢查雙語頁面引用和共用檔案的雜湊。請從 `showcase/` 修改來源，所有共用產物都會重新建立。

常用的獨立 Demo 指令：

```bash
npm run build:androidtest
npm run build:colorful_kart
npm run build:mini_fantasy
npm run build:untamed
npm run sync:static -- colorful_kart mini_fantasy untamed
npm run sync:static
npm run build:standalone
```

所有 Demo 都只修改 `showcase/<project>/`，再執行對應 build 或 `npm run build:standalone` 刷新 `public/showcase/<project>/`。不要直接手改產出的 bundle。

`build:standalone` 與 `sync:static` 預設採 fail-closed：缺少任何已登錄的來源或發布入口就會失敗，避免沿用舊 bundle。只有刻意使用不完整的本機 checkout 時，才可加上 `-- --allow-skip` 明確略過缺項；正式發佈不可使用此選項。

## Add a blog post

1. 在 `public/blog/` 新增 kebab-case HTML，例如 `making-a-web-game.html`。
2. 沿用現有文章的語意結構、引用 `/blog/article.css`，並補齊 `<title>`、description、日期、分類、閱讀時間與文章內容。
3. 將文章的標題、slug、日期、摘要、分類與 URL 加入 `src/data/blog-posts.ts`。
4. 確認文章內的返回連結指向 `/blog`，並直接開啟 `/blog/making-a-web-game.html` 檢查桌面與行動版。
5. 若有維護 RSS，同步更新 `public/rss.xml`。

文章不需要 migration、seed、API 或部署前匯入；HTML 與列表 metadata 一起提交即可。

## Production deployment

正式環境沿用 Next.js standalone、PM2 與 Nginx。伺服器上的標準入口是：

```bash
cd /var/www/thelonesomeera
bash deploy.sh
```

`deploy.sh` 在獨立目錄安裝相依、重建 DEMO 與 Next.js、驗證通過後才更新正式站並重啟 PM2。請保持 main 工作區乾淨。部署前會在獨立連接埠啟動前一版備份，執行該版的 HTTP 測試。正式站本機與公開網址檢查通過且 PM2 儲存成功後，才會輪替備份並清除本專案有標記的建置暫存。首次部署沒有舊版時不建立備份。

備份位於 `/var/www/.thelonesomeera-releases/rollback`。若切換中斷，優先使用同層的 `pending`，下次部署會沿用它。復原時先鎖定與部署相同的 `.git/tle-deploy.lock`，確認工作區乾淨，讀取備份的 `REVISION`，以該版本復原 Git 追蹤檔案（在 main 建立還原提交，保留歷史），再從備份複製 `.next` 與 deploy.sh 的 `OUTPUTS` 所列公開產物到新目錄後替換正式產物。保留原機環境設定和上傳檔案。執行 `pm2 restart thelonesomeera --update-env` 並確認本機 3000 埠、官網及 DEMO 正常後再解鎖。

若只需要重新建置目前 checkout，可使用：

```bash
bash deploy.sh --skip-sync
```

若正式機站台設定已由 Certbot 加入 SSL，部署腳本會保留該檔案，不會自動覆寫。首次套用本次 Nginx 靜態路由時，請先備份並手動合併 repo 的 `nginx.conf`，再執行 `nginx -t`。

完整邊界與發佈規則見 `docs/architecture.md`。
