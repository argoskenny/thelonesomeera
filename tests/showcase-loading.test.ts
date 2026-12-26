import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
import { unpackHDR } from "../showcase/_shared/hdr.mjs";

const skies = {
  "taiwan-railway": ["summer.hdr"],
  "sonic-river": ["summer.hdr"],
  "taiwan-demolition": ["summer.hdr"],
  "magpie-guard": ["maps/sky.hdr"],
  "monsoon-run": ["clouds.hdr", "sunset_forest_2k.hdr"],
  mistwood: ["assets/clouds.hdr", "assets/sunset_forest_2k.hdr"],
};

for (const [project, files] of Object.entries(skies)) {
  test(`${project} ships smaller skies with identical decoded HDR values`, async () => {
    const dir = "showcase/" + project;
    const loaderURL = pathToFileURL(dir + "/node_modules/three/examples/jsm/loaders/HDRLoader.js");
    const { HDRLoader } = await import(loaderURL.href);
    const loader = new HDRLoader();
    const html = readFileSync("public/" + dir + "/index.html", "utf8");
    const materials = JSON.parse(html.match(/id="tle-materials">(.+?)<\/script>/)?.[1] ?? "{}");
    const published = (url: string) => readFileSync("public" + (materials[url] ?? url));
    for (const file of files) {
      const source = readFileSync(dir + "/public/" + file);
      const url = "/" + dir + "/" + file;
      assert.ok(source.equals(published(url)), "original fallback");
      const packed = published(url + ".bin");
      assert.ok(packed.length < source.length, file);
      const raw = unpackHDR(Uint8Array.from(gunzipSync(packed)).buffer);
      const expected = loader.parse(Uint8Array.from(source).buffer);
      const actual = loader.parse(raw.buffer);
      assert.equal(actual.width, expected.width);
      assert.equal(actual.height, expected.height);
      assert.equal(actual.type, expected.type);
      assert.ok(Buffer.from(actual.data.buffer).equals(Buffer.from(expected.data.buffer)), file);
    }
  });
}

test("3D scenes share one URL only for byte-identical materials", () => {
  const uses = new Map<string, Set<string>>();
  const files = new Map<string, string>();
  for (const project of Object.keys(skies)) {
    const prefix = "/showcase/" + project + "/";
    const html = readFileSync("public" + prefix + "index.html", "utf8");
    const mapping: Record<string, string> = JSON.parse(html.match(/id="tle-materials">(.+?)<\/script>/)![1]);
    for (const [path, url] of Object.entries(mapping)) {
      assert.ok(path.startsWith(prefix), path);
      assert.match(url, /^\/showcase\/_shared\/assets\/file-[a-f0-9]{64}\.[a-z0-9]+$/);
      if (!path.endsWith(".hdr.bin")) {
        const original = readFileSync("showcase/" + project + "/public/" + path.slice(prefix.length));
        assert.ok(original.equals(readFileSync("public" + url)), path);
      }
      const projects = uses.get(url) ?? new Set();
      projects.add(project);
      uses.set(url, projects);
      files.set(path, url);
    }
  }
  for (const [url, projects] of uses) assert.ok(projects.size > 1, url);
  for (const path of ["terrain/boulders.glb", "terrain/earth-n.jpg", "clouds.hdr.bin"]) {
    const shared = files.get("/showcase/mistwood/assets/" + path);
    assert.ok(shared);
    assert.equal(shared, files.get("/showcase/monsoon-run/" + path));
  }
});

test("both languages reference the same external scripts and sculpture bytes", () => {
  for (const name of [
    "afterimage", "ice-guard", "inkverse", "neon-deity", "steamrunner", "taipei-titans",
    "weight-of-silence", "blackhole", "cybermessager", "solarsystem",
  ]) {
    const file = ["blackhole", "cybermessager", "solarsystem"].includes(name) ? "gpt-6-3-astra-max" : "index";
    const dir = "public/showcase/" + name + "/";
    const pages = [".html", ".en.html"].map(ext => readFileSync(dir + file + ext, "utf8"));
    const scripts = pages.map(html => {
      assert.doesNotMatch(html, /[a-zA-Z0-9+/]{65536}/, name);
      const script = html.match(/<script src="(\/showcase\/_shared\/assets\/file-[a-f0-9]{64}\.js)">/);
      assert.ok(script, name);
      return script[1];
    });
    assert.equal(scripts[0], scripts[1], name);
    if (name === "weight-of-silence") {
      const model = pages[0].match(/data-model="([^"]+)"/)![1];
      assert.ok(pages[1].includes(model));
      const parts = model.split(" ").map(url => {
        assert.match(url, /^assets\/david-[a-f0-9]{64}\.bin$/);
        const part = readFileSync(dir + url);
        assert.ok(part.length <= 4 * 1024 * 1024);
        return part;
      });
      assert.ok(Buffer.concat(parts).equals(readFileSync("showcase/" + name + "/assets/david.bin")));
    }
  }
});

test("market field recordings share the same bytes and retain their local credits", () => {
  const urls = Object.entries({
    "rongan-after-rain": "credits.txt",
    "taiwan_night_market": "ATTRIBUTION.md",
  }).map(([project, credit]) => {
    const prefix = "/showcase/" + project + "/";
    const html = readFileSync("public" + prefix + "index.html", "utf8");
    const mapping = JSON.parse(html.match(/id="tle-materials">(.+?)<\/script>/)![1]);
    assert.ok(readFileSync("public" + prefix + "audio/" + credit).length);
    return ["hulin-market.mp3", "guangzhou-night-market.mp3"].map(file => {
      const url = mapping[prefix + "audio/" + file];
      const source = readFileSync("showcase/" + project + "/public/audio/" + file);
      assert.ok(source.equals(readFileSync("public" + url)));
      return url;
    });
  });
  assert.deepEqual(urls[0], urls[1]);
});
