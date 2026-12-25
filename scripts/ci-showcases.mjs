import fs from "node:fs";
import path from "node:path";
import { command, runJobs } from "./showcase-jobs.mjs";
import { projects } from "./showcase-projects.mjs";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

for (const project of projects) {
  const projectDir = path.join("showcase", project);
  const lockfile = path.join(repoRoot, projectDir, "package-lock.json");

  if (!fs.existsSync(lockfile)) {
    console.error(`[ci:showcases] missing lockfile: ${projectDir}/package-lock.json`);
    process.exit(1);
  }
}

await runJobs("ci:showcases", projects, project =>
  command("npm", ["--prefix", "showcase/" + project, "ci", "--include=dev", "--no-audit", "--no-fund", "--prefer-offline"]),
);
