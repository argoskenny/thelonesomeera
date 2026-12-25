import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const projects = [
  "trash-dash",
  "qingtian-lane",
  "taiwan-demolition",
  "magpie-guard",
  "steamrunner",
  "monsoon-run",
  "taipei-titans",
  "neon-deity",
  "weight-of-silence",
  "iron-pour",
  "mistwood",
  "ashfall",
  "hell-rider-3",
  "hell-rider-2",
  "hell-rider-taipei",
  "rongan-after-rain",
  "course-of-empire",
  "suprise-demo",
  "easylog",
  "androidtest",
  "cod2",
  "room",
  "untamed",
  "pulsesync",
  "colorful_kart",
  "mini_fantasy",
  "taiwan_night_market",
];

for (const project of projects) {
  const projectDir = path.join("showcase", project);
  const lockfile = path.join(repoRoot, projectDir, "package-lock.json");

  if (!fs.existsSync(lockfile)) {
    console.error(`[ci:showcases] missing lockfile: ${projectDir}/package-lock.json`);
    process.exit(1);
  }

  console.log(`[ci:showcases] installing ${project}`);
  const result = spawnSync(
    "npm",
    ["--prefix", projectDir, "ci", "--include=dev", "--no-audit", "--no-fund"],
    {
      cwd: repoRoot,
      stdio: "inherit",
      shell: false,
    },
  );

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}
