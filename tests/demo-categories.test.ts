import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { test } from "node:test";
import { demoGroups, demos } from "../src/data/demos";
import english from "../src/data/english.json";

test("the four demo sections cover each published card once in catalog order", () => {
  assert.deepEqual(demoGroups.map(group => group.category), ["遊戲", "場景", "網站", "應用程式"]);
  const links = demoGroups.flatMap(group => group.items.map(item => item.href));
  assert.equal(new Set(links).size, demos.length);
  assert.deepEqual(links.sort(), demos.map(demo => demo.href).sort());
  for (const { category, items, id } of demoGroups) {
    assert.ok(items.length > 0);
    assert.deepEqual(items, demos.filter(demo => demo.category === category));
    assert.ok(english[category]);
    assert.ok(statSync(`public/images/demo-categories/${id}.webp`).size > 0);
  }
});
