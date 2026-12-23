import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const allowSkip = process.argv.includes("--allow-skip");

function handleMissing(message) {
  if (allowSkip) {
    console.warn(`${message}; skipped because --allow-skip was provided`);
    return;
  }

  console.error(`${message}; refusing to preserve potentially stale output`);
  console.error("Use --allow-skip only for an intentional partial local checkout.");
  process.exit(1);
}

// Explicit entry lists keep development files out of the public tree.
const staticEntries = {
  "ai-chatroom": ["index.html", "v2.html", "v3.html"],
  "ailecture": ["prompt.html"],
  "blackhole": ["chatgpt.html", "claude.html", "deepseek.html", "gemini.html", "gemini3.html", "gpt-6-3-astra-max.html", "grok.html", "kimi.html"],
  "callofduty": ["codex53.html", "gemini3.html", "gpt-6-3-astra-max.html", "opus46.html"],
  "cybermessager": ["chatgpt.html", "claude.html", "gemini.html", "gemini3.html", "gpt-6-3-astra-max.html", "grok.html"],
  "earthmoonsystem": ["chatgpt.html", "claude.html", "gemini.html", "gemini3.html", "grok.html"],
  "hellrider": ["assets", "game.js", "index.html", "pagebg1.png", "pagebg2.png", "sound", "style.css"],
  "mini-minecraft": ["assets", "index.html"],
  "shoot_the_duck": ["assets", "index.html"],
  "signuptest": ["chatgpt.html", "claude.html", "deepseek.html", "gemini.html", "grok.html", "qwen.html"],
  "solarsystem": ["chatgpt.html", "claude.html", "deepseek.html", "gemini.html", "gemini3.html", "gpt-6-3-astra-max.html", "grok.html", "kimi.html", "qwen.html"],
};

const syncTargets = [
  {
    name: "_shared",
    sourceDir: "showcase/_shared/locales",
    targetDir: "public/locales",
    entries: fs.readdirSync(path.join(rootDir, "showcase/_shared/locales")).filter(file => file.endsWith(".js")),
  },
  ...Object.entries(staticEntries).map(([name, entries]) => ({
    name, entries, sourceDir: "showcase/" + name, targetDir: "public/showcase/" + name,
  })),
  {
    name: "selfie-cat",
    sourceDir: "showcase/selfie-cat/assets",
    targetDir: "public/selfie-cat",
    entries: ["album.jpg", "camera.jpg", "icon.png", "languages.js", "paw-selfie.webp", "style.css", "toys.jpg"],
  },
  {
    name: "inkverse",
    sourceDir: "showcase/inkverse",
    targetDir: "public/showcase/inkverse",
    entries: ["index.html", "cover.webp"],
  },
  {
    name: "afterimage",
    sourceDir: "showcase/afterimage",
    targetDir: "public/showcase/afterimage",
    entries: ["index.html", "cover.webp"],
  },
  {
    name: "echoes-of-light",
    sourceDir: "showcase/echoes-of-light",
    targetDir: "public/showcase/echoes-of-light",
    entries: ["index.html", "gallery.css", "cover.webp", "neon-deity.webp", "weight-of-silence.webp"],
  },
  {
    name: "resonance",
    sourceDir: "showcase/resonance",
    targetDir: "public/showcase/resonance",
    entries: ["index.html", "cover.webp", "src"],
  },
  {
    name: "ice-guard",
    sourceDir: "showcase/ice-guard",
    targetDir: "public/showcase/ice-guard",
    entries: ["index.html", "cover.jpg", "og.jpg"],
  },
  {
    name: "suprise-demo",
    sourceDir: "showcase/suprise-demo/dist",
    targetDir: "public/showcase/suprise-demo",
    entries: ["index.html", "assets", "afterlight", "night-market", "vertigo", "ignition", "aerie", "summertide", "aurelia", "neo-taipei", "kowloon", "raohe", "kurobe", "shirasagi", "tsukikage", "hanami", "hallstatt", "ginzan", "riverbend", "moonbridge", "vesper", "windport"],
  },
  {
    name: "sox",
    sourceDir: "showcase/sox",
    targetDir: "public/showcase/sox",
    entries: ["index.html", "favicon.svg", "js", "assets"],
  },
  {
    name: "cod2",
    sourceDir: "showcase/cod2",
    targetDir: "public/showcase/cod2",
    entries: [
      { source: "dist/index.html", target: "index.html" },
      { source: "dist/assets", target: "assets" },
      { source: "public/audios", target: "audios" },
      { source: "public/textures", target: "textures" },
      { source: "public/intro_cover.png", target: "intro_cover.png" },
    ],
  },
  {
    name: "rooms",
    sourceDir: "showcase/room/dist",
    targetDir: "public/showcase/room",
    entries: ["index.html", "assets", "og.png"],
  },
  {
    name: "untamed",
    sourceDir: "showcase/untamed/dist",
    targetDir: "public/showcase/untamed",
    entries: ["index.html", "favicon.svg", "assets", "images"],
  },
  {
    name: "pulsesync",
    sourceDir: "showcase/pulsesync/dist",
    targetDir: "public/showcase/pulsesync",
    entries: ["index.html", "assets", "favicon.svg"],
  },
  {
    name: "mma",
    sourceDir: "showcase/mma",
    targetDir: "public/showcase/mma",
    entries: ["index.html", "app.js", "styles.css", "assets"],
  },
  {
    name: "colorful_kart",
    sourceDir: "showcase/colorful_kart/dist",
    targetDir: "public/showcase/colorful_kart",
    entries: ["index.html", "assets"],
  },
  {
    name: "bpd",
    sourceDir: "showcase/bpd",
    targetDir: "public/showcase/bpd",
    entries: ["index.html", "game.js", "levels.js", "style.css", "assets"],
  },
  {
    name: "mini_fantasy",
    sourceDir: "showcase/mini_fantasy/dist",
    targetDir: "public/showcase/mini_fantasy",
    entries: ["index.html", "assets", "preview.png"],
  },
  {
    name: "taiwan_night_market",
    sourceDir: "showcase/taiwan_night_market/dist",
    targetDir: "public/showcase/taiwan_night_market",
    entries: ["index.html", "assets", "audio", "data", "models", "preview.png"],
  },
];

function copyEntry(sourcePath, targetPath) {
  const stat = fs.statSync(sourcePath);

  if (path.basename(sourcePath) === ".DS_Store") {
    return;
  }

  if (stat.isDirectory()) {
    fs.mkdirSync(targetPath, { recursive: true });

    for (const child of fs.readdirSync(sourcePath)) {
      copyEntry(path.join(sourcePath, child), path.join(targetPath, child));
    }

    return;
  }

  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.copyFileSync(sourcePath, targetPath);
}

function ensureEntriesExist(sourceDir, entries) {
  for (const entry of entries) {
    const sourceEntry = typeof entry === "string" ? entry : entry.source;
    const sourcePath = path.join(sourceDir, sourceEntry);

    if (!fs.existsSync(sourcePath)) {
      return `${sourceDir}/${sourceEntry}`;
    }
  }

  return null;
}

const includeBuilt = process.argv.includes("--include-built");
const names = process.argv.slice(2).filter((arg) => !["--allow-skip", "--include-built"].includes(arg));
for (const name of names) {
  if (!syncTargets.some((target) => target.name === name)) {
    console.error(`[sync-static] unknown project: ${name}`);
    process.exit(1);
  }
}
const targets = syncTargets.filter(target => {
  if (names.length) return names.includes(target.name);
  return includeBuilt || (!target.sourceDir.endsWith("/dist") && target.name !== "cod2");
});

for (const target of targets) {
  const sourceDir = path.join(rootDir, target.sourceDir);
  const targetDir = path.join(rootDir, target.targetDir);

  if (!fs.existsSync(sourceDir)) {
    handleMissing(
      `[sync-static] missing source directory for ${target.name}: ${target.sourceDir}`,
    );
    continue;
  }

  const missingEntry = ensureEntriesExist(sourceDir, target.entries);
  if (missingEntry) {
    handleMissing(`[sync-static] missing entry for ${target.name}: ${missingEntry}`);
    continue;
  }

  if (target.name === "_shared") {
    fs.copyFileSync(path.join(sourceDir, "../demo-home.js"), path.join(rootDir, "public/demo-home.js"));
  }
  if (target.name === "selfie-cat") {
    fs.copyFileSync(path.join(sourceDir, "../index.html"), path.join(rootDir, "public/selfiecat.html"));
  }

  const stagingDir = `${targetDir}.tmp`;
  fs.rmSync(stagingDir, { recursive: true, force: true });
  fs.mkdirSync(stagingDir, { recursive: true });

  for (const entry of target.entries) {
    const sourceEntry = typeof entry === "string" ? entry : entry.source;
    const targetEntry = typeof entry === "string" ? entry : entry.target;
    const sourcePath = path.join(sourceDir, sourceEntry);
    const targetPath = path.join(stagingDir, targetEntry);

    copyEntry(sourcePath, targetPath);
  }

  fs.rmSync(targetDir, { recursive: true, force: true });
  fs.renameSync(stagingDir, targetDir);
  console.log(`[sync-static] synced ${target.sourceDir} -> ${target.targetDir}`);
}
