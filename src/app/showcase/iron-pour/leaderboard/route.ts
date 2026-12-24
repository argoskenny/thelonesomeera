import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { LEVEL_COUNT } from "../../../../../showcase/iron-pour/src/game.js";
import { operatorName, replay } from "../../../../../showcase/iron-pour/src/ranking.js";

type Entry = { name: string; score: number };
const headers = { "Cache-Control": "no-store" };
const maxBytes = 960 * 1024;

function boardPath(level: number) {
  const dir = process.env.IRON_POUR_DIR || join(homedir(), ".local", "share", "thelonesomeera", "iron-pour");
  return join(dir, `level-${level}.json`);
}

function readBoard(file: string): Entry[] {
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
}

function validLevel(level: number) {
  return Number.isInteger(level) && level >= 1 && level <= LEVEL_COUNT;
}

function error(status: number) {
  return new Response(null, { status, headers });
}

export function GET(request: Request) {
  const level = Number(new URL(request.url).searchParams.get("level"));
  if (!validLevel(level)) return error(400);
  return Response.json(readBoard(boardPath(level)), { headers });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host")) return error(403);
  if (request.headers.get("content-type") !== "application/json") return error(415);
  const size = Number(request.headers.get("content-length"));
  if (!size || size > maxBytes) return error(413);

  const data = await request.json().catch(() => null);
  const name = operatorName(data?.name);
  if (!name || !validLevel(data.level)) return error(400);
  const score = replay(data.level, data.trace);
  if (score === null || score !== data.score) return error(400);

  // A single PM2 process owns these tiny boards. Keep read/modify/rename
  // synchronous and outside the replaceable deployment tree.
  const file = boardPath(data.level);
  const entries = readBoard(file);
  const previous = entries.find(entry => entry.name.toLowerCase() === name.toLowerCase());
  if (!previous || previous.score < score) {
    const next = entries.filter(entry => entry !== previous);
    const entry = { name, score };
    next.push(entry);
    next.sort((a, b) => b.score - a.score);
    next.splice(10);
    if (next.includes(entry)) {
      mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
      writeFileSync(file + ".tmp", JSON.stringify(next), { mode: 0o600 });
      renameSync(file + ".tmp", file);
      return Response.json(next, { headers });
    }
  }
  return Response.json(entries, { headers });
}
