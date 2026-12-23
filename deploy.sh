#!/bin/bash
# ============================================================
# The Lonesome Era - 伺服器部署腳本
# 用法：在伺服器上的專案目錄執行 bash deploy.sh
# ============================================================

set -euo pipefail

APP_DIR="/var/www/thelonesomeera"
SITE_NAME="thelonesomeera"
NGINX_SITE_AVAILABLE="/etc/nginx/sites-available/$SITE_NAME"
NGINX_SITE_ENABLED="/etc/nginx/sites-enabled/$SITE_NAME"
GIT_REMOTE="origin"
GIT_BRANCH="main"
FORCE_NGINX_CONFIG=false
SKIP_SYNC=false
HEALTHCHECK_URL="http://127.0.0.1:3000/"
HEALTHCHECK_ATTEMPTS=10
RELEASES="/var/www/.thelonesomeera-releases"
OUTPUTS=(public/showcase public/selfie-cat public/selfiecat.html public/demo-home.js public/locales .next)

for arg in "$@"; do
    case "$arg" in
        --force-nginx)
            FORCE_NGINX_CONFIG=true
            ;;
        --skip-sync)
            SKIP_SYNC=true
            ;;
    esac
done

echo "=========================================="
echo " The Lonesome Era - 部署開始"
echo "=========================================="

# ---- 1. 同步正式機程式碼 ----
sync_repo() {
    echo "[1/6] 同步 Git 工作目錄..."
    cd "$APP_DIR"

    test "$(git branch --show-current)" = "$GIT_BRANCH"
    test -z "$(git status --porcelain)" || { echo "工作目錄有未提交變更，停止部署" >&2; return 1; }
    OLD_REV=$(git rev-parse HEAD)
    TARGET="$OLD_REV"
    if [ "$SKIP_SYNC" = false ]; then
        git fetch "$GIT_REMOTE" "$GIT_BRANCH"
        TARGET=$(git rev-parse "$GIT_REMOTE/$GIT_BRANCH")
        git merge-base --is-ancestor "$OLD_REV" "$TARGET"
    fi
    if [ -n "${EXPECTED_REV:-}" ] && [ "$TARGET" != "$EXPECTED_REV" ]; then
        echo "遠端版本已變更，停止部署" >&2
        return 1
    fi
    # Keep the live Nginx tree and PM2 process intact throughout installation and verification.
    test ! -L "$RELEASES"
    mkdir -m 700 -p "$RELEASES"
    STAGE=$(mktemp -d "$RELEASES/build.XXXXXXXX")
    touch "$STAGE/.tle-stage"
    echo "  $TARGET → $STAGE"
    trap 'rm -rf -- "$STAGE"' EXIT
    git archive "$TARGET" | tar -x -C "$STAGE"
}

# Keep a verified snapshot outside the disposable build tree. On retries
# never replace it with files from an interrupted or unhealthy deployment.
prepare_backup() {
    local dir pending="$RELEASES/pending" candidate="$STAGE/snapshot"
    for dir in "$pending" "$RELEASES/rollback"; do
        test ! -L "$dir"
        if [ -e "$dir" ]; then
            test -f "$dir/.tle-verified"
            test -s "$dir/.next/standalone/server.js"
        fi
    done
    if [ -d "$pending" ]; then
        echo "沿用上次切換前已驗證的備份 $(cat "$pending/REVISION")"
        return
    fi
    if [ ! -e .next ] && [ ! -d "$RELEASES/rollback" ]; then
        echo "首次部署，尚無前一版"
        return
    fi
    mkdir "$candidate"
    git archive "$OLD_REV" public scripts/smoke-production.mjs src/data package.json | tar -x -C "$candidate"
    # One archive preserves hard links between standalone and Nginx assets.
    tar --exclude=.next/cache --exclude=.next/dev -cf - "${OUTPUTS[@]}" | tar -xf - -C "$candidate"
    echo "$OLD_REV" > "$candidate/REVISION"
    (
        cd "$candidate"
        node --import "$STAGE/node_modules/tsx/dist/loader.mjs" scripts/smoke-production.mjs
    )
    touch "$candidate/.tle-verified"
    mv "$candidate" "$pending"
}

rotate_backup() {
    local dir
    if [ -d "$RELEASES/pending" ]; then
        if [ -d "$RELEASES/rollback" ]; then
            mv "$RELEASES/rollback" "$STAGE/expired"
        fi
        mv "$RELEASES/pending" "$RELEASES/rollback"
        echo "保留回滾版本 $(cat "$RELEASES/rollback/REVISION")"
    fi
    # Only reclaim marked, abandoned stages under this site's private root.
    for dir in "$RELEASES"/build.????????; do
        if [ "$dir" != "$STAGE" ] && [ ! -L "$dir" ] && [ -f "$dir/.tle-stage" ]; then
            rm -rf -- "$dir"
        fi
    done
}

publish_app() {
    cd "$APP_DIR"
    test "$(git rev-parse HEAD)" = "$OLD_REV"
    test -z "$(git status --porcelain)"
    prepare_backup
    git merge --ff-only "$TARGET"
    mkdir -p "$STAGE/previous"
    for output in "${OUTPUTS[@]}"; do
        if [ -e "$output" ]; then
            mv "$output" "$STAGE/previous/${output##*/}"
        fi
        mv "$STAGE/$output" "$output"
    done
}

# ---- 2. 安裝系統依賴（首次部署才需要）----
install_dependencies() {
    echo "[2/6] 檢查系統依賴..."

    if ! command -v node &> /dev/null; then
        echo "  安裝 Node.js 20..."
        curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
        sudo apt-get install -y nodejs
    fi
    echo "  Node.js: $(node -v)"
    echo "  npm: $(npm -v)"

    if ! command -v pm2 &> /dev/null; then
        echo "  安裝 PM2..."
        sudo npm install -g pm2
    fi

    if ! command -v nginx &> /dev/null; then
        echo "  安裝 Nginx..."
        sudo apt-get update
        sudo apt-get install -y nginx
    fi

    sudo mkdir -p /var/log/pm2
}

# ---- 3. 安裝 npm 依賴 ----
install_npm() {
    echo "[3/6] 安裝 npm 依賴..."
    cd "$STAGE"
    # 建置階段需要 TypeScript 與各 showcase 的 Vite/Vitest 等 devDependencies。
    # 即使伺服器環境已設定 NODE_ENV=production，也不能省略它們。
    npm ci --include=dev --no-audit --no-fund
    npm run ci:showcases
}

wait_for_http() {
    local url="$1"
    local label="$2"
    local attempt

    for ((attempt = 1; attempt <= HEALTHCHECK_ATTEMPTS; attempt++)); do
        if curl --fail --silent --show-error --max-time 5 "$url" > /dev/null; then
            echo "  ✓ $label health check passed: $url"
            return 0
        fi

        if [ "$attempt" -lt "$HEALTHCHECK_ATTEMPTS" ]; then
            sleep 1
        fi
    done

    echo "  ✗ $label health check failed after $HEALTHCHECK_ATTEMPTS attempts: $url" >&2
    return 1
}

# ---- 4. 建置 ----
build_app() {
    echo "[4/6] 建置應用..."
    cd "$STAGE"

    # 同一套 release gate 會驗證主站與 showcases、重建發布輸出，
    # 再以 production standalone server 執行 HTTP smoke test。
    npm run verify:release
}

# ---- 5. 設定 Nginx ----
setup_nginx() {
    echo "[5/6] 設定 Nginx..."

    # Source and dependencies remain private. Only published assets need read access.
    sudo chmod 755 "$APP_DIR"
    sudo chmod -R a+rX "$APP_DIR/public/showcase" "$APP_DIR/public/selfie-cat" "$APP_DIR/public/locales" "$APP_DIR/.next/static"

    if [ -f "$APP_DIR/nginx.conf" ]; then
        SHOULD_COPY=false
        HAS_EXISTING_SITE=false
        HAS_SSL_CONFIG=false
        BACKUP_PATH=""

        if [ -f "$NGINX_SITE_AVAILABLE" ]; then
            HAS_EXISTING_SITE=true
        fi

        if [ "$HAS_EXISTING_SITE" = true ] && grep -q "managed by Certbot\\|ssl_certificate\\|listen 443" "$NGINX_SITE_AVAILABLE"; then
            HAS_SSL_CONFIG=true
        fi

        if [ "$HAS_EXISTING_SITE" = false ]; then
            SHOULD_COPY=true
            echo "  首次部署：建立 Nginx 站台設定"
        elif [ "$HAS_SSL_CONFIG" = true ]; then
            echo "  偵測到現有 SSL/Certbot 設定，跳過寫入 repo 內的 nginx.conf"
            echo "  如需調整正式機 Nginx，請先手動備份後再修改 /etc/nginx/sites-available/$SITE_NAME"
        elif [ "$FORCE_NGINX_CONFIG" = true ]; then
            SHOULD_COPY=true
            echo "  偵測到 --force-nginx：將覆蓋既有非 SSL Nginx 設定"
        else
            SHOULD_COPY=true
            echo "  更新既有非 SSL 站台設定"
        fi

        if [ "$SHOULD_COPY" = true ]; then
            if [ "$HAS_EXISTING_SITE" = true ]; then
                BACKUP_PATH="${NGINX_SITE_AVAILABLE}.bak.$(date +%Y%m%d%H%M%S)"
                echo "  備份現有 Nginx 設定到 $BACKUP_PATH"
                sudo cp "$NGINX_SITE_AVAILABLE" "$BACKUP_PATH"
            fi
            sudo cp "$APP_DIR/nginx.conf" "$NGINX_SITE_AVAILABLE"
        fi

        sudo ln -sf "$NGINX_SITE_AVAILABLE" "$NGINX_SITE_ENABLED"

        if sudo nginx -t 2>&1; then
            sudo rm -f /etc/nginx/sites-enabled/default
            sudo systemctl reload nginx
            echo "  ✓ Nginx 已設定完成"
        else
            echo "  ✗ Nginx 設定有誤，部署已中止" >&2

            if [ "$SHOULD_COPY" = true ]; then
                if [ -n "$BACKUP_PATH" ] && [ -f "$BACKUP_PATH" ]; then
                    echo "  還原 Nginx 設定：$BACKUP_PATH"
                    sudo cp "$BACKUP_PATH" "$NGINX_SITE_AVAILABLE"
                elif [ "$HAS_EXISTING_SITE" = false ]; then
                    echo "  移除本次首次部署建立的無效設定"
                    sudo rm -f "$NGINX_SITE_ENABLED"
                    sudo rm -f "$NGINX_SITE_AVAILABLE"
                fi
            fi

            return 1
        fi
    fi
}

# ---- 6. 啟動 / 重啟 PM2 ----
start_app() {
    echo "[6/6] 啟動應用..."
    cd "$APP_DIR"

    if pm2 describe "$SITE_NAME" >/dev/null 2>&1; then
        pm2 restart "$SITE_NAME" --update-env
    else
        pm2 start ecosystem.config.js
    fi

    # 確認應用實際可回應，才繼續完成部署。
    wait_for_http "$HEALTHCHECK_URL" "Next.js"
    wait_for_http "https://thelonesomeera.com/demo" "Public demo"

    # 儲存 PM2 設定（開機自啟）
    pm2 save
    rotate_backup

    echo ""
    echo "=========================================="
    echo " ✓ 部署完成"
    echo "=========================================="
    echo ""
    echo " 應用狀態："
    pm2 status
    echo ""
    echo " 常用指令："
    echo "   pm2 logs            # 查看即時日誌"
    echo "   pm2 restart all     # 重啟應用"
    echo ""
}

# ---- 執行 ----
exec 9>"$APP_DIR/.git/tle-deploy.lock"
flock -n 9 || { echo "已有部署正在執行" >&2; exit 1; }
sync_repo
install_dependencies
install_npm
build_app
publish_app
setup_nginx
start_app
