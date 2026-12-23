import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const deployScript = readFileSync(path.join(repoRoot, "deploy.sh"), "utf8");

test("deploy script does not make the entire app directory world-readable", () => {
  assert.doesNotMatch(deployScript, /chmod -R 755 "\$APP_DIR"/);
});

test("deploy script does not initialize removed admin or database state", () => {
  for (const removedMarker of [
    "ADMIN_PASSWORD",
    "JWT_SECRET",
    "DATABASE_URL",
    "DB_FILE",
    "SEED_DATABASE",
    "ARTICLE_COUNT",
    "prisma",
    "--seed",
  ]) {
    assert.doesNotMatch(deployScript, new RegExp(removedMarker, "i"));
  }
});

test("deploy script installs dependencies for every Vite showcase build", () => {
  assert.match(deployScript, /npm run ci:showcases/);
});

test("deploy script keeps devDependencies available during every build install", () => {
  assert.match(deployScript, /npm ci --include=dev/);
  assert.match(deployScript, /npm run ci:showcases/);
});

test("deploy script runs the complete release verification gate", () => {
  assert.match(deployScript, /npm run verify:release/);
  assert.doesNotMatch(deployScript, /npm run build:standalone\n/);
});

test("deployment validates a clean archive before replacing live demo files", () => {
  assert.match(deployScript, /git archive "\$TARGET"/);
  assert.match(deployScript, /git merge --ff-only/);
  assert.doesNotMatch(deployScript, /git reset --hard|git clean -fd/);
  assert.match(deployScript, /build_app\npublish_app\nsetup_nginx\nstart_app/);
});

test("deploy script preserves existing SSL configuration", () => {
  assert.match(deployScript, /偵測到現有 SSL\/Certbot 設定，跳過寫入/);
});

test("deploy script aborts and restores state when nginx validation fails", () => {
  assert.match(deployScript, /if sudo nginx -t 2>&1; then/);
  assert.match(deployScript, /還原 Nginx 設定/);
  assert.match(deployScript, /移除本次首次部署建立的無效設定/);
  assert.match(
    deployScript,
    /else\n\s+echo "  ✗ Nginx[\s\S]+?return 1\n\s+fi/,
  );
});

test("deploy script requires an HTTP health check before reporting success", () => {
  assert.match(deployScript, /wait_for_http\(\)/);
  assert.match(
    deployScript,
    /pm2 start ecosystem\.config\.js[\s\S]+?wait_for_http "\$HEALTHCHECK_URL" "Next\.js"[\s\S]+?部署完成/,
  );
});

test("failed switches keep the verified snapshot until a healthy retry rotates it", (t) => {
  const root = mkdtempSync(path.join(tmpdir(), "tle-rotation-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const functions = deployScript.slice(deployScript.indexOf("prepare_backup()"), deployScript.indexOf("publish_app()"));
  const run = (commands: string) => spawnSync("bash", ["-euc", `
    set -o pipefail
    RELEASES="$PWD/releases"
    STAGE="$RELEASES/build.12345678"
    OUTPUTS=(public/showcase .next)
    OLD_REV=good
    git() { tar -cf - public; }
    node() { test -s .next/standalone/server.js; }
    ${functions}
    ${commands}
  `], { cwd: root, encoding: "utf8" });
  const first = run(`
    mkdir -p "$STAGE" public/showcase .next/standalone .next/cache
    mkdir -p releases/rollback/.next/standalone releases/build.abcdefgh releases/build.unmarked
    echo older > releases/rollback/.next/standalone/server.js
    touch releases/rollback/.tle-verified releases/build.abcdefgh/.tle-stage .next/cache/junk
    ln -s "$STAGE" releases/build.symlink1
    touch "$STAGE/.tle-stage"
  `);
  assert.equal(first.status, 0, first.stderr);
  assert.notEqual(run("prepare_backup").status, 0);
  const retry = run(`
    test ! -e releases/pending
    rm -rf "$STAGE/snapshot"
    echo good > .next/standalone/server.js
    prepare_backup
    echo broken > .next/standalone/server.js
    OLD_REV=broken
    prepare_backup
    grep older releases/rollback/.next/standalone/server.js
    rotate_backup
    grep good releases/rollback/REVISION
    grep good releases/rollback/.next/standalone/server.js
    test ! -e releases/rollback/.next/cache
    test ! -e releases/pending
    test ! -e releases/build.abcdefgh
    test -d releases/build.unmarked
    test -L releases/build.symlink1
    test -d "$STAGE"
  `);
  assert.equal(retry.status, 0, retry.stderr);
  assert.match(deployScript, /wait_for_http "\$HEALTHCHECK_URL" "Next.js"\s+wait_for_http .*"Public demo"[\s\S]+?pm2 save\s+rotate_backup/);
});
