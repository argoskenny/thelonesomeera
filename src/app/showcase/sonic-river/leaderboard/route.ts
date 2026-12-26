import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { courses, recordSlot, replay, riderName } from "../../../../../showcase/sonic-river/src/ranking.js";

type RecordRow = { id: string; name: string; times: Record<string, number> };
const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" };
const error = (status: number) => new Response(null, { status, headers });

function directory() {
  return process.env.SONIC_RIVER_DIR || join(homedir(), ".local", "share", "thelonesomeera", "sonic-river");
}

function read(): RecordRow[] {
  const file = join(directory(), "riders.json");
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
}

// Each local profile has a random private key. Never return identifiers or
// use a public nickname as authority to merge three players' finishes.
function profile(request: Request) {
  const token = request.headers.get("X-Rider");
  return token && /^[a-f0-9]{32}$/.test(token) ? createHash("sha256").update(token).digest("hex") : null;
}

function standings(riders: RecordRow[], id: string | null) {
  const boards = Object.fromEntries([...courses, "total"].map(stage => {
    const rows = riders.flatMap(rider => {
      const time = stage === "total"
        ? courses.reduce((sum, key) => sum + rider.times[recordSlot(key)], 0)
        : rider.times[recordSlot(stage)];
      return time ? [{ name: rider.name, time, mine: rider.id === id }] : [];
    }).sort((a, b) => a.time - b.time);
    let rank = 0;
    const entries = rows.map((row, i) => {
      if (!i || rows[i - 1].time !== row.time) rank = i + 1;
      return { ...row, rank };
    }).filter((row, i) => i < 10 || row.mine);
    return [stage, entries];
  }));
  return Response.json(boards, { headers });
}

export function GET(request: Request) {
  return standings(read(), profile(request));
}

// Limit replay CPU per source. Nginx overwrites X-Real-IP with the peer address.
const requests = new Map<string, number>();
let minute = 0;
function allowReplay(request: Request) {
  const now = Math.floor(Date.now() / 60000);
  if (now !== minute) {
    minute = now;
    requests.clear();
  }
  const key = request.headers.get("x-real-ip") || "local";
  const count = requests.get(key) || 0;
  if (count >= 12) return false;
  requests.set(key, count + 1);
  return true;
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host")) return error(403);
  if (request.headers.get("content-type") !== "application/json") return error(415);
  const size = Number(request.headers.get("content-length"));
  if (!size || size > 900 * 1024) return error(413);
  const id = profile(request);
  if (!id) return error(400);
  const data = await request.json().catch(() => null);
  const name = riderName(data?.name);
  if (!name || !courses.includes(data.stage)) return error(400);
  if (!allowReplay(request)) return error(429);
  const time = replay(data.stage, data.trace);
  if (time === null) return error(400);

  // Like Iron Pour, one PM2 process commits synchronously and atomically.
  // Retain every rider's bests, including those outside the current top ten.
  const riders = read();
  let row = riders.find(r => r.id === id);
  if (!row) {
    row = { id, name, times: {} };
    riders.push(row);
  }
  const slot = recordSlot(data.stage);
  if (!row.times[slot] || row.times[slot] > time) {
    row.times[slot] = time;
    const dir = directory();
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const file = join(dir, "riders.json");
    writeFileSync(file + ".tmp", JSON.stringify(riders), { mode: 0o600 });
    renameSync(file + ".tmp", file);
  }
  return standings(riders, id);
}
