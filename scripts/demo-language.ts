import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import english from "../src/data/english.json";
import { allDemos } from "../src/data/demos";
import { aiHubCollections } from "../src/data/ai-hub-demos";
import { demoFile } from "../src/data/demo-pages";
import { SITE_ORIGIN, SITE_NAME } from "../src/lib/site-metadata";

const labels: Record<string, string> = english;
const copy = new Map<string, [string, string, string?]>();
for (const demo of allDemos) {
  copy.set(demoFile(demo.href), [
    labels[demo.title] ?? demo.title,
    (demo.seo && labels[demo.seo.description]) ?? labels[demo.description],
    demo.seo && labels[demo.seo.imageAlt],
  ]);
}
for (const collection of aiHubCollections) {
  for (const demo of collection.demos) {
    copy.set(demoFile(demo.href), [
      collection.title + " | " + demo.model,
      demo.model + " — " + labels[collection.description],
    ]);
  }
}

const extra: Record<string, [string, string]> = {
  resonance: ["Resonance", "Draw vibrating strings, play notes and gather a galaxy of particles with your fingertips."],
  "neon-deity": ["Neon Deity", "Wake the glowing core and explore seven scenes of light and electronic music."],
  "weight-of-silence": ["The Weight of Silence", "Explore seven chapters of underwater sculpture and spatial sound."],
  "blackhole/deepseek": ["Black Hole | DeepSeek", "Watch objects orbit a black hole in this interactive gravity experiment."],
  "solarsystem/kimi": ["Solar System | Kimi", "Explore planetary orbits in Kimi’s 3D solar system."],
  "ai-chatroom": ["TPG Reverse AI", "Take the human side of a conversation with an AI interviewer."],
  "ai-chatroom/v2": ["TPG Reverse AI v2", "Try the second version of the reverse AI conversation interface."],
  "ai-chatroom/v3": ["TPG Reverse AI v3", "Explore the third reverse AI chat experiment and its alternative themes."],
  "ailecture/prompt": ["AI Resource Center", "Browse workshop prompts and examples for working with AI."],
  androidtest: ["Android WebView", "Check device parameters and the Android WebView bridge."],
  "androidtest/bridge-test": ["Android Bridge test", "Test communication between JavaScript and a native Android app."],
  "mini-minecraft": ["Minecraft Three.js", "Explore a world built from blocks in your browser."],
  pulsesync: ["Pulse Sync", "Aim and fire in time with the music in this browser rhythm shooter."],
  shoot_the_duck: ["Top-down Shooter", "Move and shoot across a top-down battlefield."],
};

const languageScript = "/language.js?v=" +
  createHash("sha256").update(readFileSync("public/language.js")).digest("hex").slice(0, 16);

export function languageTags(href: string) {
  const key = href.split("/")[2] ?? "selfiecat";
  const native = ["forme", "the-bill-is-mine", "red-envelope", "ximending-busker", "taipei-bus", "linfini", "taiwan-railway", "velora", "selfiecat", "taiwan_night_market", "rongan-after-rain", "trash-dash", "taiwan-demolition", "sonic-river"].includes(key);
  // Production caches JavaScript for seven days, including unbundled dictionaries.
  const file = "/locales/" + key + ".js";
  const dictionary = native ? "" : file + "?v=" +
    createHash("sha256").update(readFileSync("public" + file)).digest("hex").slice(0, 16);
  const title = copy.get(href)?.[0] ?? extra[href.slice("/showcase/".length).replace(/(\/index)?\.html$/, "")]?.[0];
  const localized = title ? ' data-title="' + title.replaceAll("&", "&amp;").replaceAll('"', "&quot;") + '"' : "";
  const links = key === "selfiecat" ? [] : [
    `<link rel="alternate" hreflang="zh-Hant" href="${SITE_ORIGIN + href}">`,
    `<link rel="alternate" hreflang="en" href="${SITE_ORIGIN + href.replace(/\.html$/, ".en.html")}">`,
  ];
  return [
    ...links,
    native ? `<script src="${languageScript}" data-native="true"></script>` :
      `<script src="${dictionary}"></script><script src="${languageScript}"${localized}></script>`,
  ];
}

// Keep each alternate beside its original so relative scripts and assets still resolve.
export function publishEnglish(href: string, html: string, title: string) {
  if (href === "/selfiecat.html") return;
  const key = href.slice("/showcase/".length).replace(/(\/index)?\.html$/, "");
  const scene = title.replace(/^[^A-Za-z]*/, "").split(" — ")[0];
  const [name, description, imageAlt] = copy.get(href) ?? extra[key] ??
    (key.startsWith("suprise-demo/") ? [scene, `Explore ${scene} on foot or in flight in this interactive 3D scene from ELSEWHERE.`] : []);
  if (!name || !description || /[一-龥]/.test(name + description)) throw new Error("Missing English metadata for " + href);
  const path = href.replace(/\.html$/, ".en.html");
  const url = SITE_ORIGIN + path;
  const socialTitle = name + " | " + SITE_NAME;
  const alt = imageAlt ?? name + " preview";
  const tags: Record<string, string> = {
    description, "og:description": description, "twitter:description": description,
    "og:title": socialTitle, "twitter:title": socialTitle, "og:locale": "en_US",
    "og:url": url, "og:image:alt": alt, "twitter:image:alt": alt,
  };
  const escape = (s: string) => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
  const page = html.replace(/<html([^>]*)lang="[^"]*"/i, '<html$1lang="en"')
    .replace(/<title>.*?<\/title>/i, () => "<title>" + escape(socialTitle) + "</title>")
    .replace(/<link rel="canonical" href="[^"]+">/, `<link rel="canonical" href="${url}">`)
    .replace(/<meta (name|property)="([^"]+)" content="[^"]*">/g, (original, attr, tag) =>
      Object.hasOwn(tags, tag) ? `<meta ${attr}="${tag}" content="${escape(tags[tag])}">` : original)
    .replace(/id="demo-work">(.+?)<\/script>/, (_, json) => {
      const work = JSON.parse(json);
      Object.assign(work, { name, url, description, inLanguage: "en" });
      work.image.caption = alt;
      work.keywords = work.keywords.map((tag: string) => labels[tag] ?? tag);
      for (const child of work.hasPart ?? []) {
        child.name = extra[child.url.split("/showcase/")[1].split("/")[0]][0];
        child.url = child.url.replace(".html", ".en.html");
      }
      return 'id="demo-work">' + JSON.stringify(work).replaceAll("<", "\\u003c") + "</script>";
    });
  writeFileSync("public" + path, page);
}
