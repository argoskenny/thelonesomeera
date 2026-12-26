import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import fs from "node:fs";
import { createServer as createNetServer } from "node:net";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const serverPath = path.join(repoRoot, ".next", "standalone", "server.js");
const hostname = "127.0.0.1";
const configuredPort = process.env.SMOKE_PORT?.trim();

async function findAvailablePort() {
  if (configuredPort) {
    return configuredPort;
  }

  const probe = createNetServer();
  const port = await new Promise((resolve, reject) => {
    probe.once("error", reject);
    probe.listen(0, hostname, () => {
      const address = probe.address();
      if (!address || typeof address === "string") {
        reject(new Error("Could not determine an available smoke-test port."));
        return;
      }

      probe.close((error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(String(address.port));
      });
    });
  });

  return port;
}

const port = await findAvailablePort();
const baseUrl = `http://${hostname}:${port}`;

if (!fs.existsSync(serverPath)) {
  throw new Error("Missing production server. Run npm run build before npm run smoke.");
}

// Never write test names to the live leaderboard, including during rollback checks.
const scoresDir = fs.mkdtempSync(path.join(tmpdir(), "tle-smoke-"));
const server = spawn(process.execPath, [serverPath], {
  cwd: repoRoot,
  env: {
    ...process.env,
    IRON_POUR_DIR: scoresDir,
    SONIC_RIVER_DIR: scoresDir,
    HOSTNAME: hostname,
    NEXT_TELEMETRY_DISABLED: "1",
    NODE_ENV: "production",
    PORT: port,
  },
  stdio: ["ignore", "pipe", "pipe"],
});

let serverSpawnError = null;
server.once("error", (error) => {
  serverSpawnError = error;
});

let serverOutput = "";
let serverExited = false;
for (const stream of [server.stdout, server.stderr]) {
  stream.on("data", (chunk) => {
    serverOutput = `${serverOutput}${chunk}`.slice(-12_000);
  });
}
server.once("exit", () => {
  serverExited = true;
});

function hasServerExited() {
  return serverExited || server.exitCode !== null || server.signalCode !== null;
}

function serverFailureDetails() {
  const spawnError = serverSpawnError ? `${serverSpawnError}\n` : "";
  return `${spawnError}${serverOutput}`;
}

function waitForExit(timeoutMs) {
  if (hasServerExited()) {
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    const timeout = setTimeout(() => {
      cleanup();
      resolve(hasServerExited());
    }, timeoutMs);

    const handleExit = () => {
      cleanup();
      resolve(true);
    };

    const cleanup = () => {
      clearTimeout(timeout);
      server.off("exit", handleExit);
    };

    server.once("exit", handleExit);
  });
}

async function stopServer() {
  if (hasServerExited()) {
    return;
  }

  server.kill("SIGTERM");
  if (await waitForExit(3_000)) {
    return;
  }

  if (!hasServerExited()) {
    server.kill("SIGKILL");
    await waitForExit(1_000);
  }
}

async function waitUntilReady() {
  for (let attempt = 1; attempt <= 40; attempt += 1) {
    if (hasServerExited()) {
      throw new Error(`Production server exited early.\n${serverFailureDetails()}`);
    }

    try {
      const response = await fetch(baseUrl, {
        signal: AbortSignal.timeout(2_000),
      });
      if (response.ok) {
        return;
      }
    } catch {
      // The standalone server may still be starting.
    }

    await delay(250);
  }

  throw new Error(`Production server did not become ready.\n${serverFailureDetails()}`);
}

const { demoPages } = await import("../src/data/demo-pages.ts");
const checks = [
  ...demoPages.flatMap(({ href }) => {
    const pages = [[href, "/language.js"]];
    if (href !== "/selfiecat.html") pages.push([href.replace(/\.html$/, ".en.html"), 'lang="en"']);
    return pages;
  }),
  ["/demo", "/showcase/echoes-of-light/index.html"],
  ["/showcase/echoes-of-light/index.html", "Echoes of Light｜光的迴聲"],
  ["/showcase/resonance/index.html", "RESONANCE｜共振"],
  ["/showcase/echoes-of-light/index.html", "/showcase/resonance/index.html"],
  ["/showcase/neon-deity/index.html", "NEON DEITY｜電子神祇"],
  ["/showcase/echoes-of-light/index.html", "/showcase/neon-deity/index.html"],
  ["/showcase/weight-of-silence/index.html", "寂靜的重量"],
  ["/showcase/echoes-of-light/index.html", "/showcase/weight-of-silence/index.html"],
  ["/showcase/magpie-guard/index.html", "藍鵲巴頭！"],
  ["/demo", "/showcase/magpie-guard/index.html"],
  ["/showcase/steamrunner/index.html", "STEAMRUNNER"],
  ["/demo", "GPT 6.3 Astra Max 製作"],
  ["/showcase/monsoon-run/index.html", "MONSOON RUN"],
  ["/showcase/taipei-titans/index.html", "TAIPEI TITANS"],
  ["/showcase/iron-pour/index.html", "Iron Pour"],
  ["/demo", "/showcase/monsoon-run/index.html"],
  ["/demo", "/showcase/taipei-titans/index.html"],
  ["/demo", "/showcase/iron-pour/index.html"],
  ["/demo", "/showcase/inkverse/index.html"],
  ["/showcase/inkverse/index.html", "墨境｜INKVERSE"],
  ["/showcase/qingtian-lane/index.html", "雨歇"],
  ["/showcase/mistwood/index.html", "霧棲"],
  ["/demo", "/showcase/qingtian-lane/index.html"],
  ["/demo", "/showcase/mistwood/index.html"],
  ["/showcase/ashfall/index.html", "ASHFALL"],
  ["/showcase/hell-rider-3/index.html", "Hell Rider 3"],
  ["/showcase/hell-rider-2/index.html", "Hell Rider 2"],
  ["/showcase/hell-rider-taipei/index.html", "Hell Rider Taipei"],
  ["/showcase/hellrider/index.html", "Hell Rider"],
  ["/showcase/rongan-after-rain/", "雨後榕安"],
  ["/showcase/course-of-empire/", "The Course of Empire"],
  ["/showcase/suprise-demo/index.html", "ELSEWHERE"],
  ["/showcase/suprise-demo/windport/", "碧潮浮城"],
  ["/showcase/suprise-demo/vesper/", "暮鐘之城"],
  ["/showcase/suprise-demo/moonbridge/", "夜渡光橋"],
  ["/showcase/suprise-demo/riverbend/", "橋下河灣"],
  ["/showcase/suprise-demo/ginzan/", "銀山雪湯"],
  ["/showcase/suprise-demo/raohe/index.html", "GPT 6.2 Astra"],
  ["/", "The Lonesome Era"],
  ["/", 'name="google-adsense-account" content="ca-pub-7672088727567232"'],
  ["/ads.txt", "google.com, pub-7672088727567232, DIRECT, f08c47fec0942fa0"],
  ["/demo", "把想法做成"],
  ["/demo?lang=en", "Ideas you can play with"],
  ["/demo", "三代由 Astra 6.3 製作"],
  ["/demo", "/showcase/ashfall/index.html"],
  ["/demo", "/showcase/hell-rider-3/index.html"],
  ["/blog", "寫給未來的自己"],
  ["/about/privacy?lang=zh", "隱私權政策"],
  ["/about/privacy?lang=en", "Privacy Policy"],
  ["/about", "團隊每天重複做的事，哪些可以交給 AI？"],
  ["/demo/ai-hub", "AI Hub"],
  ["/blog/selfie-cat-development.html", "Selfie Cat"],
  ["/showcase/mini_fantasy/", "迷你奇境"],
  ["/showcase/untamed/", "UNTAMED"],
  ["/showcase/easylog/", "easylog — Every layer tells a story."],
  ["/showcase/taiwan_night_market/", "逛夜市"],
  ["/robots.txt", "Sitemap: https://thelonesomeera.com/sitemap.xml"],
  ["/sitemap.xml", "<lastmod>2025-05-20</lastmod>"],
];

try {
  console.log(`[smoke] testing ${baseUrl}`);
  await waitUntilReady();

  const board = baseUrl + "/showcase/iron-pour/leaderboard?level=1";
  // A short pour at the initial opening followed by the end of the round.
  const submitted = await fetch(board, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: baseUrl },
    body: JSON.stringify({ name: "Smoke", level: 1, score: -50, trace: [true, [500000, 0, 0], false, 29500000] }),
    signal: AbortSignal.timeout(5000),
  });
  assert.equal(submitted.status, 200);
  const scores = await fetch(board, { signal: AbortSignal.timeout(5000) });
  assert.deepEqual(await scores.json(), [{ name: "Smoke", score: -50 }]);
  console.log("[smoke] Iron Pour submission and leaderboard verified");

  // A complete day ride with boost held for 17,082 physics ticks.
  const river = baseUrl + "/showcase/sonic-river/leaderboard";
  const ride = await fetch(river, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: baseUrl, "X-Rider": "a".repeat(32) },
    body: JSON.stringify({ name: "", stage: "day", trace: [17082 * 32 + 8] }),
    signal: AbortSignal.timeout(5000),
  });
  assert.equal(ride.status, 200);
  const times = await (await fetch(river, { signal: AbortSignal.timeout(5000) })).json();
  assert.deepEqual(times.day, [{ name: "無名車手", time: 14235, rank: 1, mine: false }]);
  assert.deepEqual(times.total, []);
  console.log("[smoke] Sonic River replay and leaderboard verified");

  // Group only identical requests, preserving explicit language and redirect routes.
  const byRoute = new Map();
  for (const [route, expectedText] of checks) {
    if (!byRoute.has(route)) byRoute.set(route, []);
    byRoute.get(route).push(expectedText);
  }

  for (const [route, expectations] of byRoute) {
    const response = await fetch(`${baseUrl}${route}`, {
      headers: { "Accept-Language": "zh-TW" },
      redirect: "follow",
      signal: AbortSignal.timeout(5_000),
    });
    const body = await response.text();

    if (!response.ok) {
      throw new Error(`${route} returned HTTP ${response.status}`);
    }
    const missing = expectations.filter(text => !body.includes(text));
    if (missing.length) {
      const preview = body.replace(/\s+/g, " ").slice(0, 240);
      throw new Error(
        `${route} did not include expected text: ${missing.join(", ")}\n` +
          `Response URL: ${response.url}\n` +
          `Body preview: ${preview}`,
      );
    }

    console.log(`[smoke] ${route} -> ${response.status}`);
  }
} finally {
  await stopServer();
  fs.rmSync(scoresDir, { recursive: true, force: true });
}
