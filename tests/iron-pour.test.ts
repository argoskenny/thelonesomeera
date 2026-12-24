import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { GET, POST } from "../src/app/showcase/iron-pour/leaderboard/route";
import { RankedGame, replay, operatorName } from "../showcase/iron-pour/src/ranking.js";

function play(success: boolean) {
  const game = new RankedGame(1);
  const mold = game.molds[5];
  game.pour(true);
  for (let i = 0; i < (success ? 210 : 30); i++) {
    if (i === 15) {
      game.pause();
      game.resume();
      game.pour(true);
    }
    game.aim(mold.x, mold.z);
    game.step(1 / 60);
  }
  game.pour(false);
  game.step(30);
  return { level: 1, trace: game.trace, score: game.score };
}

test("Iron Pour replays a timed round including pause and release, rejecting empty or partial runs", () => {
  assert.equal(operatorName("  甲  班１２ "), "甲 班12");
  assert.equal(operatorName("<b>"), "");
  assert.equal(operatorName("a".repeat(13)), "");
  const round = play(true);
  assert.equal(round.score, 100);
  assert.equal(replay(1, round.trace), 100);
  assert.equal(replay(1, play(false).trace), -50);
  assert.equal(replay(1, round.trace.slice(0, -1)), null);
  assert.equal(replay(1, [30000000]), null);
  assert.equal(replay(1, [true, [1, {}, 0]]), null);
});

test("Iron Pour stores only ten best names per level and verifies submissions before writing", async t => {
  const dir = mkdtempSync(join(tmpdir(), "iron-pour-"));
  const previous = process.env.IRON_POUR_DIR;
  process.env.IRON_POUR_DIR = dir;
  t.after(() => {
    if (previous === undefined) delete process.env.IRON_POUR_DIR;
    else process.env.IRON_POUR_DIR = previous;
    rmSync(dir, { recursive: true, force: true });
  });
  const url = "https://example.test/showcase/iron-pour/leaderboard";
  const board = (level: number) => GET(new Request(url + "?level=" + level));
  const loss = play(false);
  const win = play(true);
  function post(name: string, round = loss, origin = "https://example.test") {
    const body = JSON.stringify({ name, ...round });
    return POST(new Request(url, {
      method: "POST", body, headers: {
        host: "example.test", origin, "content-type": "application/json",
        "content-length": String(Buffer.byteLength(body)),
      },
    }));
  }
  assert.equal(board(6).status, 400);
  assert.equal((await post(" ", win)).status, 400);
  assert.equal((await post("甲", win, "https://other.test")).status, 403);
  assert.equal((await post("甲", { ...win, score: 900 })).status, 400);
  assert.equal((await post("甲", { ...win, level: 0 })).status, 400);
  assert.deepEqual(await board(1).json(), []);
  for (let i = 0; i < 11; i++) assert.equal((await post("Op" + i)).status, 200);
  const top = await (await post("op9", win)).json();
  assert.equal(top.length, 10);
  assert.deepEqual(top[0], { name: "op9", score: 100 });
  assert.deepEqual(top[1], { name: "Op0", score: -50 });
  assert.deepEqual(top[9], { name: "Op8", score: -50 });
  assert.deepEqual(await (await post("OP9")).json(), top);
  assert.deepEqual(await board(1).json(), top);
  assert.deepEqual(await board(2).json(), []);
  assert.deepEqual(JSON.parse(readFileSync(join(dir, "level-1.json"), "utf8")), top);
});
