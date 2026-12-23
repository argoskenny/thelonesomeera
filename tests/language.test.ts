import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { resolveLanguage } from "../src/lib/language";
import { demos } from "../src/data/demos";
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
  for (const { href } of demoPages) {
    const html = readFileSync("public" + href, "utf8");
    assert.equal(html.split('src="/language.js"').length, 2, href);
    if (!html.includes('data-native="true"')) {
      const file = html.match(/src="(\/locales\/[^"]+.js)"/)?.[1];
      assert.ok(file, href);
      const messages = JSON.parse(readFileSync("public" + file, "utf8")
        .replace(/^window.tleCopy = /, "").replace(/;\s*$/, ""));
      assert.ok(messages.en && messages.zh, href);
    }
    if (href !== "/selfiecat.html") assert.ok(html.includes('hreflang="en"'), href);
  }
  for (const { slug } of blogPosts) {
    const html = readFileSync("public/blog/" + slug + ".en.html", "utf8");
    assert.match(html, /<html lang="en">/);
    assert.match(html, /hreflang="zh-Hant"/);
    assert.match(html, /src="\/language.js"/);
  }
});
