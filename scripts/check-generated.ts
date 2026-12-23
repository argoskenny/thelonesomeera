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

let count = 0;
for (const { href } of demoPages) {
  const project = href === "/selfiecat.html" ? "selfie-cat" : href.split("/")[2];
  if (!statSync("showcase/" + project).isDirectory()) throw new Error("Missing source for " + href);
  const pages = href === "/selfiecat.html" ? [href] : [href, href.replace(/\.html$/, ".en.html")];
  for (const page of pages) {
    const html = readFileSync("public" + page, "utf8");
    if (!html.includes('/language.js') || !html.includes('rel="canonical"')) {
      throw new Error("Missing language or SEO tags in " + page);
    }
    count++;
  }
}
console.log("Verified " + count + " generated demo pages from " + demoPages.length + " entries.");
