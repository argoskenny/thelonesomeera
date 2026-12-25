import fs from "node:fs";
import path from "node:path";
import { command, jobLimit, runJobs } from "./showcase-jobs.mjs";
import { projects } from "./showcase-projects.mjs";
import { buildIncremental } from "./showcase-cache.mjs";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const allowSkip = process.argv.includes("--allow-skip");

function handleMissing(message) {
  if (allowSkip) {
    console.warn(`${message}; skipped because --allow-skip was provided`);
    return;
  }

  console.error(`${message}; refusing to preserve potentially stale output`);
  console.error("Use --allow-skip only for an intentional partial local checkout.");
  process.exit(1);
}

const limit = jobLimit();
const incremental = process.argv.includes("--incremental");
if (allowSkip && incremental) throw new Error("Incremental builds require a full checkout");

// Never mix a release with old bundles or removed demo directories.
if (!allowSkip) {
  fs.rmSync(path.join(rootDir, ".showcase-built"), { force: true });
  fs.rmSync(path.join(rootDir, "public/showcase"), { recursive: true, force: true });
}

const ready = projects.filter(project => {
  const file = `showcase/${project}/package.json`;
  if (fs.existsSync(path.join(rootDir, file))) return true;
  handleMissing(`[build:standalone] missing ${project}: ${file}`);
  return false;
});

await runJobs("build:standalone", ready, async project => {
  const script = project === "room" ? "rooms" : project;
  const build = () => project === "suprise-demo"
    ? command("npm", ["--prefix", "showcase/suprise-demo", "run", "build"])
    : command("npm", ["run", "build:" + script]);
  if (incremental) await buildIncremental(rootDir, project, build);
  else await build();
}, limit);

const syncArgs = ["run", "sync:static"];
if (allowSkip) {
  syncArgs.push("--", "--allow-skip");
}

if (!allowSkip) syncArgs.push("--");
syncArgs.push("--include-built");

await command("npm", syncArgs);
