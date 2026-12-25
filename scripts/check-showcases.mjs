import { readdirSync } from "node:fs";
import { command, runJobs } from "./showcase-jobs.mjs";
import { checks } from "./showcase-projects.mjs";

const phase = process.argv[2];
if (phase && !Object.hasOwn(checks, phase)) throw new Error("Unknown check " + phase);
const phases = phase ? [phase] : Object.keys(checks);
// Start long simulations first. Checks within a single project stay sequential.
const projects = new Set(phases.toReversed().flatMap(key => checks[key]));
await runJobs(phase ?? "verify:showcases", [...projects], async project => {
  for (const key of phases) {
    if (!checks[key].includes(project)) continue;
    if (project === "untamed" && key === "test") {
      const dir = "showcase/untamed/tests/";
      const files = readdirSync(dir).filter(name => name.endsWith(".test.mjs"));
      if (!files.length) throw new Error("Missing untamed tests");
      await command(process.execPath, ["--import", "tsx", "--test", ...files.map(name => dir + name)]);
    } else {
      await command("npm", ["--prefix", "showcase/" + project, "run", key]);
    }
  }
});
