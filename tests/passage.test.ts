import assert from "node:assert/strict";
import { test } from "node:test";
import { camera } from "../src/components/ui/portal-motion";

test("the first view is undisturbed, and reversing the scroll retraces the same path", () => {
  const at = (t: number) => camera(t, true, 0.203, -0.057);
  assert.equal(at(0).depth, 0);
  assert.equal(at(0).opacity, 1);
  assert.equal(at(1).opacity, 0);
  assert.equal(at(1).dx, -0.203);
  assert(Math.abs(at(1).dy - 0.057) < 0.00001);
  assert.deepEqual(at(-1), at(0));
  assert.deepEqual(at(2), at(1));
  const samples = Array.from({ length: 101 }, (_, i) => i / 100);
  const forward = samples.map(at);
  assert.deepEqual(samples.reverse().map(at).reverse(), forward);
});

test("camera framing cannot expose the edges of the artwork before crossing the gate", () => {
  for (const gate of [true, false]) {
    for (const [x, y] of [[0.203, -0.057], [0.302, -0.145], [0.29, -0.196], [0, -0.29], [0.4, -0.33]]) {
      let previous = 0;
      for (let step = 0; step <= 100; step++) {
        const { depth, dx, dy, opacity } = camera(step / 100, gate, x, y);
        assert(depth >= previous && depth < 1);
        assert(Math.abs(dx) <= depth / 2);
        assert(Math.abs(dy) <= depth / 2);
        assert(opacity >= 0 && opacity <= 1);
        previous = depth;
      }
    }
  }
});
