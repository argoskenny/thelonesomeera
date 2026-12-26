import { createHash } from "node:crypto";
import { demos } from "../src/data/demos";
import { demoPages } from "../src/data/demo-pages";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import robots from "../src/app/robots";
import sitemap from "../src/app/sitemap";
import { blogPosts, getBlogHref } from "../src/data/blog-posts";
import {
  createPageMetadata,
  SITE_ORIGIN,
} from "../src/lib/site-metadata";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("page metadata includes canonical, RSS, Open Graph, and Twitter data", () => {
  const metadata = createPageMetadata({
    title: "Demo",
    description: "Demo description",
    path: "/demo",
  });
  const twitter = metadata.twitter as { card?: string; title?: string };

  assert.equal(metadata.alternates?.canonical, "/demo");
  assert.equal(metadata.alternates?.types?.["application/rss+xml"], "/rss.xml");
  assert.equal(metadata.openGraph?.title, "Demo｜The Lonesome Era");
  assert.equal(metadata.openGraph?.description, "Demo description");
  assert.equal(metadata.openGraph?.url, "/demo");
  assert.equal(twitter.card, "summary_large_image");
  assert.equal(twitter.title, "Demo｜The Lonesome Era");
});

test("every app page declares its own canonical path", () => {
  const pages = [
    ["src/app/(site)/page.tsx", "/"],
    ["src/app/(site)/demo/page.tsx", "/demo"],
    ["src/app/(site)/blog/page.tsx", "/blog"],
    ["src/app/(site)/about/page.tsx", "/about"],
    ["src/app/(site)/demo/ai-hub/page.tsx", "/demo/ai-hub"],
  ];

  for (const [relativePath, canonicalPath] of pages) {
    const source = readFileSync(path.join(repoRoot, relativePath), "utf8");
    assert.ok(
      source.includes(`path: "${canonicalPath}"`),
      `${relativePath} should declare ${canonicalPath}`,
    );
  }
});

test("sitemap lists canonical pages, the Hell Rider series and standalone articles", () => {
  const entries = sitemap();
  const urls = entries.map((entry) => entry.url);
  const canonicalRoutes = [
    "/",
    "/demo",
    "/blog",
    "/about",
    "/about/privacy",
    "/demo/ai-hub",
    "/showcase/qingtian-lane/index.html",
    "/showcase/taiwan-demolition/index.html",
    "/showcase/magpie-guard/index.html",
    "/showcase/monsoon-run/index.html",
    "/showcase/taipei-titans/index.html",
    "/showcase/echoes-of-light/index.html",
    "/showcase/resonance/index.html",
    "/showcase/neon-deity/index.html",
    "/showcase/weight-of-silence/index.html",
    "/showcase/iron-pour/index.html",
    "/showcase/mistwood/index.html",
    "/showcase/ashfall/index.html",
    "/showcase/ice-guard/index.html",
    "/showcase/hell-rider-3/index.html",
    "/showcase/hell-rider-2/index.html",
    "/showcase/hell-rider-taipei/index.html",
  ];

  assert.equal(entries.length, 6 + demoPages.length + blogPosts.length);
  assert.equal(new Set(urls).size, urls.length);
  for (const route of canonicalRoutes.concat(demoPages.map(page => page.href))) {
    const url = `${SITE_ORIGIN}${route}`;
    assert.ok(urls.includes(url), `sitemap should include ${url}`);
  }
  for (const post of blogPosts) {
    const url = `${SITE_ORIGIN}${getBlogHref(post.slug)}`;
    assert.ok(urls.includes(url), `sitemap should include ${url}`);
  }

  const article = entries.find((entry) =>
    entry.url.endsWith("/blog/selfie-cat-development.html"),
  );
  assert.equal(article?.lastModified, "2025-05-20");
});

test("robots allows the public site and advertises the sitemap", () => {
  const policy = robots();

  assert.deepEqual(policy.rules, { userAgent: "*", allow: "/" });
  assert.equal(policy.sitemap, `${SITE_ORIGIN}/sitemap.xml`);
  assert.equal(policy.host, SITE_ORIGIN);
});

test("published demos have one canonical URL and complete sharing cards", () => {
  for (const { href } of demoPages) {
    const head = readFileSync(path.join(repoRoot, "public", href), "utf8").split("</head>")[0];
    const url = SITE_ORIGIN + href;
    assert.ok(head.includes(`rel="canonical" href="${url}"`), href);
    assert.ok(head.includes(`property="og:url" content="${url}"`), href);
    for (const key of ["description", "og:title", "og:description", "og:image", "og:image:alt",
      "twitter:card", "twitter:title", "twitter:description", "twitter:image", "twitter:image:alt"]) {
      assert.equal(head.split('="' + key + '"').length, 2, href + " " + key);
    }
    const image = head.match(/property="og:image" content="([^"]+)"/)?.[1];
    assert.ok(image?.startsWith(SITE_ORIGIN + "/images/demo-og/"), href);
    assert.ok(head.includes(`name="twitter:image" content="${image}"`), href);
    assert.ok(readFileSync(path.join(repoRoot, "public", new URL(image!).pathname)).length > 0);
  }
});

test("River Rush publishes the localized cycling preview in search, sharing and game metadata", () => {
  for (const lang of ["zh-Hant", "en"]) {
    const name = lang === "en" ? "index.en.html" : "index.html";
    const href = "/showcase/sonic-river/" + name;
    const head = readFileSync(path.join(repoRoot, "public", href), "utf8").split("</head>")[0];
    const work = JSON.parse(head.match(/id="demo-work">(.+?)<\/script>/)![1]);
    assert.equal(work["@type"], "VideoGame");
    assert.equal(work.inLanguage, lang);
    assert.equal(work.url, SITE_ORIGIN + href);
    assert.match(work.description, lang === "en" ? /25 km/ : /25 公里/);
    assert.match(work.image.caption, lang === "en" ? /Taipei 101/ : /台北 101/);
    assert.ok(head.includes(`name="description" content="${work.description}"`));
    for (const prefix of ["og", "twitter"]) {
      assert.ok(head.includes(`="${prefix}:description" content="${work.description}"`));
      assert.ok(head.includes(`="${prefix}:image:alt" content="${work.image.caption}"`));
      assert.ok(head.includes(`="${prefix}:image" content="${work.image.contentUrl}"`));
    }
  }
});

test("each demo and collection has distinct preview image content", () => {
  const owners = new Map<string, string>();
  const paths = ["/images/demo-og/demo.jpg", "/images/demo-og/ai-hub.jpg"];
  for (const { href } of demoPages) {
    const html = readFileSync(path.join(repoRoot, "public", href), "utf8");
    const image = html.match(/property="og:image" content="([^"]+)"/)?.[1];
    assert.ok(image, href);
    paths.push(new URL(image).pathname);
  }
  for (const file of paths) {
    const bytes = readFileSync(path.join(repoRoot, "public", file));
    const digest = createHash("sha256").update(bytes).digest("hex");
    assert.ok(!owners.has(digest), file + " duplicates " + owners.get(digest));
    owners.set(digest, file);
  }
});

test("interactive artwork metadata matches each work and its own image", () => {
  const descriptions = new Set<string>();
  const slugs = ["resonance", "neon-deity", "weight-of-silence", "inkverse", "magpie-guard"];
  for (const slug of slugs) {
    const href = "/showcase/" + slug + "/index.html";
    const page = demoPages.find(item => item.href === href);
    assert.ok(page && page.seo);
    const head = readFileSync(path.join(repoRoot, "public", href), "utf8").split("</head>")[0];
    const matches = [...head.matchAll(/id="demo-work">(.+?)<\/script>/g)];
    assert.equal(matches.length, 1, slug);
    const work = JSON.parse(matches[0][1]);
    assert.equal(work.name, page.title);
    assert.equal(work.url, SITE_ORIGIN + href);
    assert.equal(work.description, page.description);
    descriptions.add(work.description);
    assert.equal(work.image.contentUrl, SITE_ORIGIN + "/images/demo-og/" + slug + ".jpg");
    assert.equal(work.image.caption, page.seo.imageAlt);
    for (const prefix of ["og", "twitter"]) {
      assert.ok(head.includes(`="${prefix}:image" content="${work.image.contentUrl}"`), slug);
      assert.ok(head.includes(`="${prefix}:image:alt" content="${work.image.caption}"`), slug);
      assert.ok(head.includes(`="${prefix}:description" content="${work.description}"`), slug);
    }
  }
  assert.equal(descriptions.size, slugs.length);
});

test("Demo lists Echoes of Light once and the collection links to all three works", () => {
  const href = "/showcase/echoes-of-light/index.html";
  const children = ["resonance", "neon-deity", "weight-of-silence"].map(
    slug => `/showcase/${slug}/index.html`,
  );
  assert.deepEqual(
    demos.filter(d => d.href === href || children.includes(d.href)).map(d => d.href),
    [href],
  );
  const collection = demos.find(d => d.href === href);
  assert.deepEqual(collection?.works?.map(d => d.href), children);

  const html = readFileSync(path.join(repoRoot, "public", href), "utf8");
  const links = [...html.matchAll(/href="(\/showcase\/[^"]+\/index\.html)"/g)];
  assert.deepEqual(links.map(match => match[1]), children);
  assert.match(html, /href="\/demo"/);
  const schema = html.match(/id="demo-work">(.+?)<\/script>/);
  assert.ok(schema);
  const data = JSON.parse(schema[1]);
  assert.equal(data["@type"], "CollectionPage");
  assert.deepEqual(data.hasPart.map((item: { url: string }) => item.url),
    children.map(child => SITE_ORIGIN + child));
});

test("new Demo cards credit the production model and version", () => {
  const legacy = new Set([
    "/showcase/hell-rider-2/index.html", "/showcase/rongan-after-rain/index.html",
    "/showcase/course-of-empire/index.html", "/showcase/suprise-demo/index.html",
    "/showcase/easylog/", "/showcase/taiwan_night_market/", "/showcase/untamed/",
    "/showcase/mini_fantasy/", "/showcase/colorful_kart/", "/showcase/bpd/",
    "/demo/ai-hub", "/showcase/mma/", "/showcase/sox/index.html",
    "/showcase/hellrider/index.html", "/selfiecat.html", "/showcase/hell-rider-taipei/index.html",
  ]);
  for (const demo of demos) {
    if (!demo.model && legacy.has(demo.href)) continue;
    assert.match(demo.model ?? "", /^(?=.*\p{L})(?=.*\d).+$/u, demo.title);
  }
});
