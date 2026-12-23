import { cpSync, existsSync, linkSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const standaloneRoot = path.join(repoRoot, ".next", "standalone");

if (!existsSync(standaloneRoot)) {
  throw new Error("Missing .next/standalone. Run next build first.");
}

function replaceDirectory(source, destination) {
  rmSync(destination, { recursive: true, force: true });
  cpSync(source, destination, { recursive: true });
}

// Nginx and the standalone server serve the same generated files. Link only
// build output, never editable sources. Cross-device builds fall back to copies.
function linkOutput(source, destination) {
  mkdirSync(destination, { recursive: true });
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(destination, entry.name);
    if (entry.isDirectory()) {
      linkOutput(from, to);
    } else if (entry.isFile()) {
      try {
        linkSync(from, to);
      } catch (error) {
        if (!["EXDEV", "ENOTSUP", "EPERM", "EMLINK"].includes(error.code)) throw error;
        cpSync(from, to);
      }
    } else {
      throw new Error("Unexpected demo output: " + from);
    }
  }
}

const assets = path.join(repoRoot, "public");
const published = path.join(standaloneRoot, "public");
const demos = path.join(assets, "showcase");
rmSync(published, { recursive: true, force: true });
cpSync(assets, published, { recursive: true, filter: source => source !== demos });
linkOutput(demos, path.join(published, "showcase"));
replaceDirectory(
  path.join(repoRoot, ".next", "static"),
  path.join(standaloneRoot, ".next", "static"),
);

console.log("Prepared standalone public and Next.js static assets.");
