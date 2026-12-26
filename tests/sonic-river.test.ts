import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { GET, POST } from "../src/app/showcase/sonic-river/leaderboard/route";
import { courses, maxTicks, record, replay, riderName } from "../showcase/sonic-river/src/ranking.js";
import { createCourse } from "../showcase/sonic-river/src/course.js";
import { newRace, tick } from "../showcase/sonic-river/src/race.js";

test("Rider input changes and one-tick jumps replay to the displayed hundredth", () => {
  for (const stage of courses) {
    const course = createCourse(stage);
    const race = newRace();
    const trace: number[] = [];
    for (let i = 0; !race.finished && i < 60000; i++) {
      const input = { left: i < 25, right: i >= 40 && i < 64, brake: i < 12, boost: i > 180, jump: i % 363 === 1 };
      record(trace, input);
      tick(race, input, course);
    }
    assert.ok(race.finished);
    assert.equal(replay(stage, trace), Math.floor(race.time * 100));
    assert.equal(replay(stage, trace.slice(0, -1)), null);
    assert.equal(replay(stage, trace.concat(32)), null);
  }
  assert.equal(replay("night", [maxTicks * 32, 32]), null);
  assert.equal(replay("day", [1, -1]), null);
  assert.equal(replay("other", [17082 * 32 + 8]), null);
  assert.equal(riderName("  \u200b "), "無名車手");
  assert.equal(riderName("  阿  明<> "), "阿 明");
});

test("River boards isolate same-name riders, keep bests and require three finishes", async t => {
  const dir = mkdtempSync(join(tmpdir(), "river-test-"));
  const previous = process.env.SONIC_RIVER_DIR;
  process.env.SONIC_RIVER_DIR = dir;
  t.after(() => {
    if (previous === undefined) delete process.env.SONIC_RIVER_DIR;
    else process.env.SONIC_RIVER_DIR = previous;
    rmSync(dir, { recursive: true, force: true });
  });
  const url = "https://example.test/showcase/sonic-river/leaderboard";
  function post(stage: string, ticks: number, player = "a", origin = "https://example.test", boost = true) {
    const body = JSON.stringify({ stage, name: " ", time: 1, trace: [ticks * 32 + (boost ? 8 : 0)] });
    return POST(new Request(url, {
      method: "POST", body, headers: {
        host: "example.test", origin, "content-type": "application/json", "x-rider": player.repeat(32),
        "content-length": String(Buffer.byteLength(body)),
      },
    }));
  }
  assert.equal((await post("day", 17082, "a", "https://wrong.test")).status, 403);
  assert.equal((await post("day", 17081)).status, 400);
  assert.equal((await post("total", 17082)).status, 400);
  assert.equal((await post("day", 21088, "a", undefined, false)).status, 200);
  assert.equal((await post("night", 16549)).status, 200);
  const file = join(dir, "riders.json");
  const riders = JSON.parse(readFileSync(file, "utf8"));
  riders[0].times.sunset = 25224;
  riders[0].times["sunset-v3"] = 29289;
  writeFileSync(file, JSON.stringify(riders));
  assert.equal((await post("sunset", 30269)).status, 400);
  assert.equal((await post("sunset", 35147)).status, 400);
  const split = await (await post("sunset", 28713, "b")).json();
  assert.deepEqual(split.total, []);
  assert.equal(split.sunset.length, 1);
  assert.equal(split.sunset[0].mine, true);
  const three = await (await post("sunset", 28713)).json();
  const saved = JSON.parse(readFileSync(file, "utf8"))[0].times;
  assert.equal(saved.sunset, 25224);
  assert.equal(saved["sunset-v3"], 29289);
  assert.equal(saved["sunset-v4"], 23927);
  assert.deepEqual(three.total, [{ name: "無名車手", rank: 1, time: 55290, mine: true }]);
  assert.equal(three.sunset.length, 2);
  assert.equal(three.sunset[1].rank, 1);
  await post("day", 17082);
  await post("day", 21088, "a", undefined, false);
  const scores = await GET(new Request(url)).json();
  assert.deepEqual(scores.total, [{ name: "無名車手", rank: 1, time: 51952, mine: false }]);
  assert.equal(scores.day[0].time, 14235);
});
