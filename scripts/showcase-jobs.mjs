import { spawn } from "node:child_process";
import { availableParallelism, totalmem } from "node:os";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));

export function jobLimit(override = process.env.TLE_JOBS) {
  if (override !== undefined) {
    if (!/^[1-4]$/.test(override)) throw new Error("TLE_JOBS must be 1, 2, 3 or 4");
    return Number(override);
  }
  // Respect container limits and reserve memory for the OS and live application.
  const bytes = Math.min(totalmem(), process.constrainedMemory?.() || Infinity);
  return Math.max(1, Math.min(4, availableParallelism(), Math.floor((bytes / 2 ** 30 - 1) / 1.5)));
}

// Stop dispatching on failure. Let running jobs close before a stage can be removed.
export async function runJobs(label, items, run, limit = jobLimit()) {
  const start = performance.now();
  const queue = items.values();
  const workers = Math.min(items.length, limit);
  let failure;
  console.log(`[${label}] ${items.length} projects, ${workers} workers`);
  async function worker() {
    while (!failure) {
      const { value: project, done } = queue.next();
      if (done) return;
      const began = performance.now();
      console.log(`[${label}] starting ${project}`);
      try {
        await run(project);
        console.log(`[${label}] ${project} finished in ${seconds(began)}s`);
      } catch (cause) {
        failure ??= new Error(`[${label}] ${project} failed`, { cause });
      }
    }
  }
  await Promise.all(Array.from({ length: workers }, worker));
  if (failure) throw failure;
  console.log(`[${label}] completed in ${seconds(start)}s`);
}

function seconds(start) {
  return ((performance.now() - start) / 1000).toFixed(1);
}

export function command(program, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(program, args, { cwd: root, stdio: "inherit" });
    child.once("error", reject);
    child.once("close", (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(`${program} ${args.join(" ")} exited with ${signal ?? code}`));
    });
  });
}
