import { runInNewContext } from "node:vm";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { resolveLanguage } from "../src/lib/language";
import { allDemos, demos } from "../src/data/demos";
import { demoPages } from "../src/data/demo-pages";
import { blogPosts } from "../src/data/blog-posts";
import english from "../src/data/english.json";

test("language selection honors URL, saved preference and primary browser locale", () => {
  for (const locale of ["zh", "zh-TW", "zh-CN,en;q=0.9", "zh-Hant-HK"]) {
    assert.equal(resolveLanguage(null, undefined, locale), "zh");
  }
  for (const locale of ["en", "de-DE,zh;q=0.8", "ja-JP", null]) {
    assert.equal(resolveLanguage(null, undefined, locale), "en");
  }
  assert.equal(resolveLanguage("en", "zh", "zh-TW"), "en");
  assert.equal(resolveLanguage(null, "zh", "en-US"), "zh");
  assert.equal(resolveLanguage("bad", "en", "zh-TW"), "en");
});

test("all catalogue cards have English copy", () => {
  for (const demo of demos) {
    for (const value of [demo.title, demo.description, ...demo.tags]) {
      if (/[一-龥]/.test(value)) assert.ok(Object.hasOwn(english, value), value);
    }
  }
});

test("standalone demos and articles include language support", () => {
  const version = createHash("sha256").update(readFileSync("public/language.js")).digest("hex").slice(0, 16);
  const script = `src="/language.js?v=${version}"`;
  for (const { href } of demoPages) {
    const html = readFileSync("public" + href, "utf8");
    assert.equal(html.split(script).length, 2, href);
    if (!html.includes('data-native="true"')) {
      const file = "/locales/" + href.split("/")[2] + ".js";
      const source = readFileSync("public" + file, "utf8");
      const version = createHash("sha256").update(source).digest("hex").slice(0, 16);
      const tag = `src="${file}?v=${version}"`;
      const alternate = readFileSync("public" + href.replace(/\.html$/, ".en.html"), "utf8");
      assert.ok(html.includes(tag) && alternate.includes(tag), href);
      const messages = JSON.parse(source
        .replace(/^window.tleCopy = /, "").replace(/;\s*$/, ""));
      assert.ok(messages.en && messages.zh, href);
    }
    if (href !== "/selfiecat.html") {
      assert.ok(html.includes('hreflang="en"'), href);
      const en = readFileSync("public" + href.replace(/\.html$/, ".en.html"), "utf8");
      assert.equal(en.split(script).length, 2, href);
    }
  }
  for (const { slug } of blogPosts) {
    const html = readFileSync("public/blog/" + slug + ".en.html", "utf8");
    assert.match(html, /<html lang="en">/);
    assert.match(html, /hreflang="zh-Hant"/);
    assert.equal(html.split(script).length, 2, slug);
    assert.equal(readFileSync("public/blog/" + slug + ".html", "utf8").split(script).length, 2, slug);
  }
});

test("gameplay counters and results translate at runtime with changing values", () => {
  function translator(project: string, language: "en" | "zh") {
    const context = {
      URL,
      window: {},
      document: {
        cookie: "",
        currentScript: { dataset: {} },
        documentElement: {},
        addEventListener() {},
      },
      location: { href: "https://example.org/showcase/" + project + "/index.html" },
      navigator: { language },
    };
    runInNewContext(readFileSync("public/locales/" + project + ".js", "utf8"), context);
    runInNewContext(readFileSync("public/language.js", "utf8"), context);
    return runInNewContext("window.tleLanguage.text", context) as (value: string) => string;
  }

  const pour = translator("iron-pour", "en");
  assert.equal(pour("每 4.3 秒一模"), "One mold every 4.3s");
  assert.equal(pour("白色指標進入綠區（4.5～5.3 公斤）時放開"),
    "Release when the white marker reaches the green zone (4.5–5.3 kg).");
  const quest = translator("mini_fantasy", "en");
  assert.equal(quest("金幣 24　藥水 2"), "Coins 24 · Potions 2");
  assert.equal(quest("找到 3 顆月光莓　·　開啟 2 個寶箱　·　擊退 10 隻魔物"),
    "Moonberries: 3 · Chests opened: 2 · Monsters defeated: 10");
  const kart = translator("colorful_kart", "zh");
  assert.equal(kart("LAP 2 / 3"), "第 2 / 3 圈");
  assert.equal(kart("RACE COMPLETE"), "比賽結束");
  assert.equal(translator("hell-rider-taipei", "en")("完成 1 單"), "1 order completed");
});

test("each demo includes one author homepage link or the shared return control", () => {
  for (const { href } of demoPages) {
    const html = readFileSync("public" + href, "utf8");
    const native = html.match(/<a\b[^>]*href="https:\/\/(?:www\.)?thelonesomeera\.com\/"[^>]*>/gi) ?? [];
    const shared = html.match(/\bsrc\s*=\s*["']\/demo-home\.js(?:\?[^"']*)?["']/g) ?? [];
    assert.equal(native.length + shared.length, 1, href);
  }
});

test("preview games ship both languages without discovery or analytics", () => {
  for (const demo of allDemos.filter(item => item.preview)) {
    assert.ok(!demos.includes(demo));
    assert.ok(!demoPages.some(page => page.href === demo.href));
    for (const href of [demo.href, demo.href.replace(/\.html$/, ".en.html")]) {
      const html = readFileSync("public" + href, "utf8");
      assert.match(html, /name="robots" content="noindex,nofollow"/);
      assert.doesNotMatch(html, /site-metrics\.js|googletagmanager/);
    }
  }
});
