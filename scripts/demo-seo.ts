// Process runtime assets once before producing both language variants.
import { readFileSync, writeFileSync } from "node:fs";
import { collectMaterials, externalizeMedia } from "./shared-assets";
import { languageTags, publishEnglish } from "./demo-language";
import { allDemos } from "../src/data/demos";
import { demoPages } from "../src/data/demo-pages";
import { SITE_NAME, SITE_ORIGIN } from "../src/lib/site-metadata";

const escapeHtml = (value: string) => value.replaceAll("&", "&amp;")
  .replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const materials = collectMaterials();
const previews = allDemos.filter(demo => demo.preview);
for (const page of [...demoPages, ...previews]) {
  const preview = "preview" in page && page.preview;
  const file = "public" + page.href;
  const source = readFileSync(file, "utf8");
  const html = externalizeMedia(page.href, source);
  const head = html.match(/<head\b[^>]*>[\s\S]*?<\/head>/i)?.[0];
  if (!head) throw new Error("Missing head in " + file);
  const slug = page.href.replace(/^\/showcase\//, "").replace(/^\//, "")
    .replace(/(\/index)?\.html$/, "").replaceAll("/", "-");
  const image = "/images/demo-og/" + slug + ".jpg";
  if (!readFileSync("public" + image).length) throw new Error("Empty " + image);
  const url = SITE_ORIGIN + page.href;
  const originalTitle = head.match(/<title>(.*?)<\/title>/i)?.[1];
  const originalDescription = head.match(/name="description"\s+content="([^"]+)"/i)?.[1];
  const title = (slug === "easylog" ? "easylog — Every layer tells a story." : slug === "mini_fantasy" ? "迷你奇境｜Mini Fantasy" : escapeHtml(page.title)) || originalTitle?.replace("｜" + SITE_NAME, "");
  const description = (slug === "selfiecat" || !page.description)
    ? originalDescription : escapeHtml(page.description);
  if (!title || !description) throw new Error("Missing copy for " + file);
  const socialTitle = title + "｜" + SITE_NAME;
  const alt = page.seo ? escapeHtml(page.seo.imageAlt) : title + (slug === "selfiecat" ? " preview" : " 預覽圖");
  const tags = [
    ...(preview ? ['<meta name="referrer" content="no-referrer">'] : []),
    ...languageTags(page.href),
    ...(materials[page.href] ? [
      `<script type="application/json" id="tle-materials">${JSON.stringify(materials[page.href]).replaceAll("<", "\\u003c")}</script>`,
    ] : []),
    ...(/name=["']viewport["']/i.test(head) ? [] :
      ['<meta name="viewport" content="width=device-width, initial-scale=1">']),
    '<link rel="canonical" href="' + url + '">',
    ...Object.entries({
      description,
      robots: preview ? "noindex,nofollow" : "index,follow,max-image-preview:large",
      "og:type": "website",
      "og:site_name": SITE_NAME,
      "og:locale": slug === "selfiecat" ? "en_US" : "zh_TW",
      "og:title": socialTitle,
      "og:description": description,
      "og:url": url,
      "og:image": SITE_ORIGIN + image,
      "og:image:type": "image/jpeg",
      "og:image:width": "1200",
      "og:image:height": "630",
      "og:image:alt": alt,
      "twitter:card": "summary_large_image",
      "twitter:title": socialTitle,
      "twitter:description": description,
      "twitter:image": SITE_ORIGIN + image,
      "twitter:image:alt": alt,
    }).map(([name, content]) =>
      '<meta ' + (name.startsWith("og:") ? "property" : "name") + '="' + name + '" content="' + content + '">'),
  ];
  if (page.seo) {
    const game = ["the-bill-is-mine", "red-envelope", "taipei-bus", "ximending-busker", "taiwan-railway", "magpie-guard", "trash-dash", "taiwan-demolition", "sonic-river"].includes(slug);
    const work = {
      "@context": "https://schema.org",
      "@type": page.works ? "CollectionPage" : game ? "VideoGame" : "CreativeWork",
      ...(game && {
        gamePlatform: "Web browser",
        applicationCategory: "GameApplication",
        isAccessibleForFree: true,
        playMode: "https://schema.org/SinglePlayer",
        ...(slug === "magpie-guard" && { creditText: "GPT 6.3 Astra 製作" }),
      }),
      hasPart: page.works?.map(item => ({
        "@type": "CreativeWork", name: item.title, url: SITE_ORIGIN + item.href,
      })),
      name: page.title,
      url,
      description: page.description,
      image: { "@type": "ImageObject", contentUrl: SITE_ORIGIN + image,
        width: 1200, height: 630, caption: page.seo.imageAlt },
      inLanguage: "zh-Hant",
      keywords: page.tags,
    };
    tags.push(`<script type="application/ld+json" id="demo-work">${JSON.stringify(work).replaceAll("<", "\\u003c")}</script>`);
  }
  // Some titles have a native link or already load the shared control in their source.
  const nativeHome = html.includes('href="https://thelonesomeera.com/"') ||
    html.includes('href="https://www.thelonesomeera.com/"');
  if (!html.includes("/demo-home.js") && !nativeHome) {
    tags.push('<script defer src="/demo-home.js"></script>');
  }
  const cleaned = head
    .replace(/\s*<link rel="alternate" hreflang="(?:zh-Hant|en)"[^>]*>/g, "")
    .replace(/\s*<script src="\/(?:locales\/[^"]+|language\.js(?:\?v=[a-f0-9]+)?)"[^>]*><\/script>/g, "")
    .replace(/\s*<script type="application\/ld\+json" id="demo-work">[\s\S]*?<\/script>/g, "")
    .replace(/\s*<meta\s+(?:name|property)=["'](?:description|robots|og:[^"']+|twitter:[^"']+)["'][^>]*>/gi, "")
    .replace(/\s*<link rel="canonical"[^>]*>/gi, "")
    .replace(/\s*<!-- Sharing preview\.[\s\S]*?-->/, "");
  const updated = cleaned.replace(/<title>.*?<\/title>/i, () =>
    "<title>" + socialTitle + "</title>\n  " + tags.join("\n  "));
  const output = html.replace(head, () => updated);
  if (output !== source) writeFileSync(file, output);
  publishEnglish(page.href, output, title);
}
