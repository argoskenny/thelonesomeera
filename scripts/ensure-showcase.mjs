import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";

// A fresh clone has no generated pages. Never treat a failed build as ready.
if (!existsSync(".showcase-built") || !existsSync("public/showcase") || !existsSync("public/selfiecat.html")) {
  execFileSync("npm", ["run", "build:standalone"], { stdio: "inherit" });
}
