import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { distProjects } from "./showcase-projects.mjs";

// Cache only the raw compiler output. Sync, localization and SEO always run.
const extraInputs = {
  "trash-dash": ["showcase/suprise-demo/public/assets"],
  "qingtian-lane": ["src/data/demo-trailers.json"],
};
const generated = new Set([
  "steamrunner/Steamrunner.html", "weight-of-silence/index.html",
]);

function digest(dir, ignore = () => false) {
  const hash = createHash("sha256");
  function visit(relative) {
    if (ignore(relative)) return;
    const file = path.join(dir, relative);
    const stat = fs.lstatSync(file);
    if (stat.isDirectory()) {
      hash.update(JSON.stringify(["dir", relative]));
      for (const name of fs.readdirSync(file).sort()) visit(path.join(relative, name));
    } else if (stat.isFile()) {
      hash.update(JSON.stringify(["file", relative, stat.size]));
      hash.update(fs.readFileSync(file));
    } else {
      throw new Error("Unsupported cache entry " + file);
    }
  }
  visit("");
  return hash.digest("hex");
}

export function buildKey(root, project) {
  const inputs = ["package.json", "package-lock.json", "tsconfig.json", "scripts", ...(extraInputs[project] ?? [])];
  const hdr = ["taiwan-railway", "mistwood", "monsoon-run", "magpie-guard", "taiwan-demolition", "sonic-river"].includes(project);
  if (hdr) inputs.push("showcase/_shared/hdr.mjs", "showcase/_shared/hdr.d.mts");
  if (hdr || project === "rongan-after-rain" || project === "taiwan_night_market") {
    inputs.push("showcase/_shared/materials.mjs", "showcase/_shared/materials.d.mts");
  }
  const source = digest(path.join(root, "showcase", project), name =>
    name === "node_modules" || name === "dist" || name === ".DS_Store" ||
    generated.has(project + "/" + name));
  const env = Object.entries(process.env).filter(([name]) => name.startsWith("VITE_")).sort();
  return createHash("sha256").update(JSON.stringify([
    process.version, process.platform, process.arch, process.env.NODE_ENV, env,
    project, source, ...inputs.map(name => digest(path.join(root, name))),
  ])).digest("hex");
}

export async function buildIncremental(root, project, build) {
  const cache = path.join(root, "node_modules/.cache/tle-showcases", project);
  const files = path.join(cache, "files");
  const manifest = path.join(cache, "manifest.json");
  const output = distProjects.has(project)
    ? path.join(root, "showcase", project, "dist")
    : path.join(root, "public/showcase", project);
  const key = buildKey(root, project);
  let hit = false;
  try {
    const entry = JSON.parse(fs.readFileSync(manifest, "utf8"));
    hit = entry.key === key && entry.digest === digest(files);
  } catch (error) {
    if (error.code !== "ENOENT") console.warn(`[cache] invalid ${project}, rebuilding`);
  }
  // Never merge a restored dist with leftovers from a focused preview.
  fs.rmSync(output, { recursive: true, force: true });
  if (hit) {
    fs.cpSync(files, output, { recursive: true });
    console.log(`[cache] restored ${project}`);
    return;
  }

  await build();
  if (key !== buildKey(root, project)) throw new Error(`Inputs changed while building ${project}`);
  // The manifest is written last, so interrupted refreshes cannot become hits.
  fs.rmSync(cache, { recursive: true, force: true });
  fs.cpSync(output, files, { recursive: true });
  fs.writeFileSync(manifest, JSON.stringify({ key, digest: digest(output) }));
}
