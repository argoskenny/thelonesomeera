import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { demoPages } from "../src/data/demo-pages";

// Server release archives have no .git. CI also checks the Git index.
if (existsSync(".git")) {
  const tracked = execFileSync("git", [
    "ls-files", "--", "public/showcase", "public/selfie-cat", "public/selfiecat.html", "public/demo-home.js", "public/locales",
  ], { encoding: "utf8" });
  if (tracked) throw new Error("Generated demo files must not be tracked:\n" + tracked);
}

// A shared script may itself reference textures or sound files. Check each
// digest once even when several demos and both languages use the same file.
const checked = new Set<string>();
function checkAssets(text: string) {
  const urls = text.match(/\/showcase\/_shared\/assets\/file-[a-f0-9]{64}\.[a-z0-9]+/g) ?? [];
  for (const url of urls) {
    if (checked.has(url)) continue;
    const bytes = readFileSync("public" + url);
    const hash = createHash("sha256").update(bytes).digest("hex");
    if (!bytes.length || !url.includes(hash)) throw new Error("Invalid shared asset " + url);
    checked.add(url);
    if (url.endsWith(".js")) checkAssets(bytes.toString());
  }
  return urls.sort().join("\n");
}

let count = 0;
for (const { href } of demoPages) {
  const project = href === "/selfiecat.html" ? "selfie-cat" : href.split("/")[2];
  if (!statSync("showcase/" + project).isDirectory()) throw new Error("Missing source for " + href);
  const pages = href === "/selfiecat.html" ? [href] : [href, href.replace(/\.html$/, ".en.html")];
  let references;
  for (const page of pages) {
    const html = readFileSync("public" + page, "utf8");
    if (!html.includes('/language.js') || !html.includes('rel="canonical"')) {
      throw new Error("Missing language or SEO tags in " + page);
    }
    const assets = checkAssets(html);
    if (references !== undefined && references !== assets) throw new Error("Mismatched assets in " + page);
    references = assets;
    count++;
  }
}
console.log("Verified " + count + " generated demo pages from " + demoPages.length + " entries and " + checked.size + " shared assets.");
