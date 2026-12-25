import { distProjects } from "./showcase-projects.mjs";
import { rmSync, writeFileSync } from "node:fs";

// Only discard intermediates produced by the registered full-build tasks.
// Focused project builds can still keep their own dist/ for preview.
for (const project of [...distProjects, "taipei-titans"]) {
  rmSync("showcase/" + project + "/dist", { recursive: true, force: true });
}
rmSync("showcase/steamrunner/Steamrunner.html", { force: true });
rmSync("showcase/weight-of-silence/index.html", { force: true });
writeFileSync(".showcase-built", "ok\n");
