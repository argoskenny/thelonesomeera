import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const script = readFileSync("public/site-metrics.js", "utf8");

function visit(path: string, hostname = "thelonesomeera.com", consent = "yes") {
  const listeners: Record<string, () => void> = {};
  const scripts: { src: string }[] = [];
  const location = { pathname: path, hostname, origin: "https://" + hostname, search: "?email=private@example.org&utm_source=blog" };
  const document = {
    documentElement: { lang: "zh-Hant" },
    title: "Example",
    cookie: "tle-analytics=" + consent,
    querySelector: () => null,
    addEventListener() {},
    head: { append: (node: { src: string }) => scripts.push(node) },
    createElement: () => ({}),
  };
  const dataLayer: ArrayLike<unknown>[] = [];
  const window = {
    dataLayer,
    addEventListener(key: string, fn: () => void) { listeners[key] = fn; },
  };
  Object.assign(window, { top: window });
  const context = { window, document, location, URLSearchParams };
  runInNewContext(script, context);
  runInNewContext(script, context);
  return {
    scripts, dataLayer,
    events: () => dataLayer.filter(row => row[0] === "event").map(row => row[1]),
    navigate(next: string) {
      location.pathname = next;
      listeners["tle:navigation"]();
    },
  };
}

test("analytics skips previews and respects rejection", () => {
  for (const result of [visit("/", "localhost"), visit("/", "www.thelonesomeera.com", "no")]) {
    assert.equal(result.scripts.length, 0);
    assert.deepEqual(result.events(), []);
  }
});

test("one manual view per navigation, no demo views on the catalogue", () => {
  const site = visit("/");
  site.navigate("/");
  site.navigate("/demo");
  site.navigate("/blog");
  site.navigate("/demo");
  assert.equal(site.scripts.length, 1);
  assert.deepEqual(site.events(), Array(4).fill("page_view"));
  const commands = JSON.stringify(site.dataLayer);
  assert.match(commands, /"send_page_view":false/);
  assert.match(commands, /"campaign_source":"blog"/);
  assert.doesNotMatch(commands, /private@example/);
});

test("standalone content shares a slug across languages", () => {
  for (const suffix of [".html", ".en.html"]) {
    const demo = visit("/showcase/inkverse/index" + suffix, "www.thelonesomeera.com");
    assert.deepEqual(demo.events(), ["page_view", "demo_view"]);
    assert.match(JSON.stringify(demo.dataLayer), /"content_slug":"inkverse"/);
    const article = visit("/blog/inkverse-development" + suffix);
    assert.deepEqual(article.events(), ["page_view", "article_view"]);
    assert.match(JSON.stringify(article.dataLayer), /"content_slug":"inkverse-development"/);
  }
});

test("VÉLORA publishes both languages and reports a single demo view after consent", () => {
  for (const suffix of [".html", ".en.html"]) {
    const path = "/showcase/velora/index" + suffix;
    const html = readFileSync("public" + path, "utf8");
    assert.match(html, /name="robots" content="index,follow,max-image-preview:large"/);
    assert.match(html, /src="\/language\.js\?v=[a-f0-9]+" data-native="true"/);
    assert.match(html, /id="demo-work"/);
    assert.doesNotMatch(html, /noindex|googletagmanager/);
    const demo = visit(path);
    assert.deepEqual(demo.events(), ["page_view", "demo_view"]);
    assert.match(JSON.stringify(demo.dataLayer), /"content_slug":"velora"/);
    assert.deepEqual(visit(path, "thelonesomeera.com", "no").events(), []);
  }
});

for (const [slug, en, zh, type = "VideoGame"] of [
  ["forme", /Sella walnut chair/, /Sella 胡桃木單椅/, "CreativeWork"],
  ["the-bill-is-mine", /Jin Man Lou/, /金滿樓/],
  ["red-envelope", /Cousin Lin/, /表姊/],
  ["taiwan-railway", /Pacific Ocean/, /太平洋/],
  ["ximending-busker", /Ximending/, /西門町/],
  ["taipei-bus", /Xinyi Line/, /信義幹線/],
] as const) {
  test(slug + " publishes localized demo metadata and consent-based GA4 views", () => {
    for (const [file, lang] of [["index.html", "zh-Hant"], ["index.en.html", "en"]]) {
      const path = "/showcase/" + slug + "/" + file;
      const html = readFileSync("public" + path, "utf8");
      assert.match(html, /name="robots" content="index,follow,max-image-preview:large"/);
      assert.match(html, /src="\/language\.js\?v=[a-f0-9]+" data-native="true"/);
      assert.doesNotMatch(html, /noindex|googletagmanager/);
      const work = JSON.parse(html.match(/id="demo-work">(.+?)<\/script>/)![1]);
      assert.equal(work["@type"], type);
      assert.equal(work.inLanguage, lang);
      assert.equal(work.url, "https://thelonesomeera.com" + path);
      assert.match(work.image.caption, lang === "en" ? en : zh);
      const demo = visit(path);
      assert.deepEqual(demo.events(), ["page_view", "demo_view"]);
      assert.ok(JSON.stringify(demo.dataLayer).includes(`"content_slug":"${slug}"`));
      assert.deepEqual(visit(path, "thelonesomeera.com", "no").events(), []);
    }
  });
}

test("L’INFINI publishes localized fragrance metadata and consent-based GA4 views", () => {
  for (const [file, lang] of [["index.html", "zh-Hant"], ["index.en.html", "en"]]) {
    const path = "/showcase/linfini/" + file;
    const html = readFileSync("public" + path, "utf8");
    assert.match(html, /name="robots" content="index,follow,max-image-preview:large"/);
    assert.match(html, /src="\/language\.js\?v=[a-f0-9]+" data-native="true"/);
    assert.doesNotMatch(html, /noindex|googletagmanager/);
    const work = JSON.parse(html.match(/id="demo-work">(.+?)<\/script>/)![1]);
    assert.equal(work["@type"], "CreativeWork");
    assert.equal(work.inLanguage, lang);
    assert.equal(work.url, "https://thelonesomeera.com" + path);
    assert.match(work.image.caption, lang === "en" ? /pepper vines/ : /黑胡椒藤/);
    const demo = visit(path);
    assert.deepEqual(demo.events(), ["page_view", "demo_view"]);
    assert.match(JSON.stringify(demo.dataLayer), /"content_slug":"linfini"/);
    assert.deepEqual(visit(path, "thelonesomeera.com", "no").events(), []);
  }
});
