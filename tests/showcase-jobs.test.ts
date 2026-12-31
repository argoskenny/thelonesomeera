import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { buildIncremental, buildKey } from "../scripts/showcase-cache.mjs";
import { command, jobLimit, runJobs } from "../scripts/showcase-jobs.mjs";
import { checks, projects, distProjects } from "../scripts/showcase-projects.mjs";

test("the install and build registry has unique, source-backed projects", () => {
  assert.equal(new Set(projects).size, projects.length);
  for (const name of distProjects) assert.ok(projects.includes(name));
  for (const name of projects) {
    assert.ok(readFileSync(`showcase/${name}/package-lock.json`).length);
    assert.ok(JSON.parse(readFileSync(`showcase/${name}/package.json`, "utf8")).scripts.build);
  }
});

test("the release keeps every showcase validation and bypasses local cache", () => {
  assert.deepEqual(checks.lint.toSorted(), ["course-of-empire", "pulsesync"]);
  assert.deepEqual(checks.typecheck.toSorted(), [
    "colorful_kart", "easylog", "forme", "linfini", "mini_fantasy", "pulsesync", "room", "taiwan_night_market", "untamed", "velora",
  ]);
  assert.deepEqual(checks.test.toSorted(), [
    "ashfall", "bpd", "colorful_kart", "forme", "hell-rider-2", "hell-rider-3", "hell-rider-taipei",
    "iron-pour", "mini_fantasy", "monsoon-run", "pulsesync", "red-envelope", "rongan-after-rain", "room", "sonic-river",
    "taipei-bus", "taipei-titans", "taiwan-demolition", "taiwan-railway", "taiwan_night_market", "the-bill-is-mine", "trash-dash", "untamed", "velora",
    "ximending-busker",
  ]);
  const { scripts } = JSON.parse(readFileSync("package.json", "utf8"));
  assert.doesNotMatch(scripts["verify:release"] + scripts["build:standalone"], /incremental|build:changed|allow-skip/);
  assert.equal(scripts["verify:showcases"], "node scripts/check-showcases.mjs");
});

test("parallelism is bounded, failures stop dispatch and wait for active work", async () => {
  assert.equal(jobLimit("1"), 1);
  assert.equal(jobLimit("4"), 4);
  for (const value of ["0", "5", "2.5", "auto"]) assert.throws(() => jobLimit(value));
  const events: string[] = [];
  await assert.rejects(runJobs("pool", ["first", "bad", "queued"], async (name: string) => {
    events.push(name);
    if (name === "bad") throw new Error("failure");
    await delay(20);
    events.push("closed");
  }, 2), /bad failed/);
  assert.deepEqual(events, ["first", "bad", "closed"]);
  await assert.rejects(command(process.execPath, ["-e", "process.exit(9)"]), /exited with 9/);
});

test("incremental cache checks sources, dependencies and cached bytes before restoring", async t => {
  const root = mkdtempSync(path.join(tmpdir(), "tle-cache-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function put(file: string, data = "initial") {
    const full = path.join(root, file);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, data);
  }
  for (const name of [
    "package.json", "package-lock.json", "tsconfig.json", "scripts/build.mjs",
    "showcase/trash-dash/package-lock.json", "showcase/trash-dash/src/main.js",
    "showcase/suprise-demo/public/assets/a.glb", "showcase/qingtian-lane/publish.mjs",
    "src/data/demo-trailers.json",
  ]) put(name);

  let builds = 0;
  const output = "public/showcase/trash-dash/index.html";
  const run = () => buildIncremental(root, "trash-dash", async () => put(output, String(++builds)));
  await run();
  put(output, "modified by SEO");
  await run();
  assert.equal(readFileSync(path.join(root, output), "utf8"), "1");
  put("node_modules/.cache/tle-showcases/trash-dash/files/index.html", "corrupted");
  await run();
  assert.equal(builds, 2);
  put("showcase/trash-dash/src/main.js", "changed");
  await run();
  put("showcase/trash-dash/package-lock.json", "updated");
  await run();
  put("showcase/suprise-demo/public/assets/a.glb", "updated");
  await run();
  assert.equal(builds, 5);
  const key = buildKey(root, "qingtian-lane");
  put("src/data/demo-trailers.json", "updated");
  assert.notEqual(buildKey(root, "qingtian-lane"), key);
  await run();
  assert.equal(builds, 5);
  put("scripts/build.mjs", "changed");
  await assert.rejects(buildIncremental(root, "trash-dash", async () => {
    put(output, "partial");
    throw new Error("incomplete");
  }), /incomplete/);
  await run();
  assert.equal(builds, 6);
});
