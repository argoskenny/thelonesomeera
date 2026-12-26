import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { extname } from "node:path";

const prefix = "/showcase/_shared/assets/";
const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

function publish(bytes: Buffer, ext: string) {
  const url = prefix + "file-" + digest(bytes) + ext;
  mkdirSync("public" + prefix, { recursive: true });
  if (!existsSync("public" + url)) writeFileSync("public" + url, bytes);
  return url;
}

// Only these directories opt into the shared URL resolver. Other files (including
// CSS URLs and preload links) must stay where their original publishers put them.
const materials: Record<string, string[]> = {
  "mistwood": ["assets/terrain", "assets/plants", "assets"],
  "monsoon-run": ["terrain", "forest", "."],
  "magpie-guard": ["maps", "park"],
  "taiwan-railway": ["land", "rail", "."],
  "sonic-river": ["bank", "."],
  "taiwan-demolition": ["street", "."],
  "rongan-after-rain": ["audio"],
  "taiwan_night_market": ["audio"],
};

export function collectMaterials() {
  const groups = new Map<string, string[]>();
  for (const [project, directories] of Object.entries(materials)) {
    for (const dir of directories) {
      const base = "/showcase/" + project + "/" + (dir === "." ? "" : dir + "/");
      if (!existsSync("public" + base)) continue;
      const allowed = dir === "audio" ? /\.mp3$/ :
        dir === "." || dir === "assets" ? /\.hdr(\.bin)?$/ : /\.(jpg|png|webp|glb|hdr|hdr\.bin)$/;
      for (const file of readdirSync("public" + base)) {
        if (!allowed.test(file)) continue;
        const key = digest(readFileSync("public" + base + file)) + extname(file);
        const group = groups.get(key) ?? [];
        group.push(base + file);
        groups.set(key, group);
      }
    }
  }
  const maps: Record<string, Record<string, string>> = {};
  for (const group of groups.values()) {
    if (new Set(group.map(url => url.split("/")[2])).size < 2) continue;
    const bytes = readFileSync("public" + group[0]);
    const shared = publish(bytes, extname(group[0]));
    for (const url of group) {
      const page = "/showcase/" + url.split("/")[2] + "/index.html";
      (maps[page] ??= {})[url] = shared;
      unlinkSync("public" + url);
    }
  }
  return maps;
}

// These standalone exports use data URLs as ordinary image, audio or font URLs
// and classic, parser-blocking scripts. Keep offline sources and module scripts intact.
const exportsWithMedia = new Set([
  "afterimage/index", "ice-guard/index", "inkverse/index", "neon-deity/index",
  "steamrunner/index", "taipei-titans/index", "weight-of-silence/index",
  "blackhole/gpt-6-3-astra-max", "cybermessager/gpt-6-3-astra-max", "solarsystem/gpt-6-3-astra-max",
]);
const extensions: Record<string, string> = {
  "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp",
  "audio/wav": ".wav", "font/woff2": ".woff2",
};

export function externalizeMedia(href: string, html: string) {
  if (!exportsWithMedia.has(href.slice("/showcase/".length, -5))) return html;
  html = html.replace(/data:(image\/(?:jpeg|png|webp)|audio\/wav|font\/woff2);base64,([A-Za-z0-9+/]+=*)/g,
    (url, mime, encoded) => {
      if (encoded.length < 8192) return url;
      const bytes = Buffer.from(encoded, "base64");
      if (bytes.toString("base64") !== encoded) throw new Error("Invalid base64 in " + href);
      return publish(bytes, extensions[mime]);
    });

  // Ice Guard reads these blocks synchronously by ID. Populate all four before
  // starting its bundle without changing the original decoder or its game logic.
  const data: string[] = [];
  html = html.replace(/<script type="application\/octet-stream" id="(\w+)">([A-Za-z0-9+/=]+)<\/script>/g,
    (_, id, encoded) => {
      data.push(`document.getElementById("${id}").textContent="${encoded}";`);
      return `<script type="application/octet-stream" id="${id}"></script>`;
    });
  const page = html.replace(/<script>([\s\S]*?)<\/script>/g, (tag, body) => {
    if (body.length < 32768) return tag;
    const script = data.length ? data.splice(0).join("\n") + "\n" + body : body;
    return `<script src="${publish(Buffer.from(script), ".js")}"></script>`;
  });
  if (data.length) throw new Error("Missing data consumer in " + href);
  return page;
}
