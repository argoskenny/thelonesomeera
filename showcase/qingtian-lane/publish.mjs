import { build } from "esbuild";
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, readdirSync, unlinkSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const root = "/showcase/qingtian-lane/";
const trailers = JSON.parse(readFileSync("../../src/data/demo-trailers.json", "utf8"));
const trailer = trailers[root + "index.html"];
const outdir = "../../public" + root;
// Keep the original data maps for offline builds. For the site, publish WebP
// only when all decoded channels (including roughness in alpha) match.
const sharp = await import("sharp").then(m => m.default).catch(() => null);
const maps = {
  name: "lossless-road-maps",
  setup(builder) {
    builder.onResolve({ filter: /\/(wet|relief)\.png$/ }, args => ({
      // esbuild hashes virtual paths. Exclude the temporary release directory.
      path: path.relative(process.cwd(), path.resolve(args.resolveDir, args.path)) + ".webp",
      namespace: "road",
    }));
    builder.onLoad({ filter: /.*/, namespace: "road" }, async args => {
      const source = readFileSync(args.path.slice(0, -5));
      const contents = await sharp(source).webp({ lossless: true, effort: 3 }).toBuffer();
      const original = await sharp(source).raw().toBuffer();
      if (!original.equals(await sharp(contents).raw().toBuffer())) throw new Error("Road map changed");
      return { contents, loader: "file" };
    });
  },
};
const result = await build({
  absWorkingDir: process.cwd(),
  plugins: sharp ? [maps] : [],
  entryPoints: ["src/main.js"],
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2020",
  supported: { "template-literal": false },
  legalComments: "inline",
  loader: { ".png": "file", ".webp": "file", ".jpg": "file" },
  publicPath: root,
  outdir,
  entryNames: "assets/[name]-[hash]",
  assetNames: "assets/[name]-[hash]",
  write: false,
});
const script = result.outputFiles.find(file => file.path.endsWith(".js"));
const preload = result.outputFiles.filter(file => !file.path.endsWith(".js"))
  .map(file => `<link rel="preload" as="image" crossorigin="anonymous" href="${root}assets/${path.basename(file.path)}">`)
  .join("\n");
const page = readFileSync("src/page.html", "utf8")
  .replace("</head>", preload + "\n</head>")
  .replace("<!-- TRAILER -->", `<a id="trailer" href="${trailer.url}" target="_blank" rel="noopener noreferrer" aria-label="觀看 ${trailer.seconds} 秒宣傳片（另開 YouTube）">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4L20 12L6 20Z" fill="currentColor"/></svg>${trailer.seconds} 秒宣傳片
</a>`)
  .replace("<!-- LICENSE -->", () => "<!--\n" + readFileSync("THREE-LICENSE.txt", "utf8") + "\n-->")
  .replace("</head>", `<meta name="description" content="走進雨後的台灣住宅巷弄，從雜貨店漫步到松風福德祠。">
<meta property="og:title" content="雨歇 · 青田十二巷">
<meta property="og:image" content="https://thelonesomeera.com${root}cover.webp">
<link rel="canonical" href="https://thelonesomeera.com${root}index.html"></head>`)
  .replace("<!-- APP -->", `<script defer src="/demo-home.js?v=qingtian-1"></script>
<script defer src="${root}assets/${path.basename(script.path)}"></script>`);
const assets = path.join(outdir, "assets");
mkdirSync(assets, { recursive: true });
for (const file of result.outputFiles) writeFileSync(file.path, file.contents);
copyFileSync("cover.webp", path.join(outdir, "cover.webp"));
writeFileSync(path.join(outdir, "index.html"), page);
const current = new Set(result.outputFiles.map(file => path.basename(file.path)));
for (const file of readdirSync(assets)) {
  if (!current.has(file) && /-[A-Z0-9]{8}\.(png|jpg|webp|js)$/.test(file)) unlinkSync(path.join(assets, file));
}
