import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { VEHICLES, fleetStyles, modelGeometry, pedestrianPoseStride } from '../src/vehicles.js';

const groups = {
  motor: ['scooter', 'retro', 'electric', 'delivery', 'moto'],
  light: ['bike'],
  four: ['car', 'taxi', 'suv', 'hatch', 'bus', 'van', 'truck', 'garbage'],
  people: ['pedestrian'],
};
const shapeHash = (geometry) => {
  const { array } = geometry.attributes.position;
  return createHash('sha256')
    .update(new Uint8Array(array.buffer, array.byteOffset, array.byteLength))
    .digest('hex');
};

test('each active fleet category has at least four times the previous visible styles, including previous colour-only variants', () => {
  const previous = { four: 10, motor: 9, light: 1, people: 6 };
  const uniqueNames = new Set();
  for (const [category, kinds] of Object.entries(groups)) {
    let count = 0;
    for (const kind of kinds) {
      const signatures = new Set();
      for (const [variant, style] of fleetStyles(kind).entries()) {
        assert.ok(!uniqueNames.has(style.name), style.name);
        uniqueNames.add(style.name);
        const geo = modelGeometry(kind, variant);
        assert.equal(geo.name, style.name);
        assert.equal(modelGeometry(kind, variant), geo);
        signatures.add(shapeHash(geo));
        geo.computeBoundingBox();
        const { min, max } = geo.boundingBox,
          { w, l } = VEHICLES[kind];
        const sideAllowance = kind === 'pedestrian' ? 0.14 : 0.075;
        assert.ok(Math.max(Math.abs(min.x), Math.abs(max.x)) <= w / 2 + sideAllowance, style.name + ' width');
        assert.ok(Math.max(Math.abs(min.z), Math.abs(max.z)) <= l / 2 + sideAllowance, style.name + ' length');
        assert.ok(min.y >= -0.005 && max.y > 1, style.name + ' height');
        const parts = geo.userData.lodParts;
        assert.equal(parts[0].start, 0);
        assert.equal(parts.at(-1).start + parts.at(-1).count, geo.attributes.position.count);
        assert.ok(parts.every((p) => p.w > 0 && p.h > 0 && p.d > 0 && p.count % 3 === 0));
      }
      assert.equal(
        signatures.size,
        fleetStyles(kind).length,
        kind + ' requires different geometry for each style',
      );
      count += signatures.size;
    }
    assert.ok(count >= previous[category] * 4, category + ' model count');
  }
});

test('pedestrian stride swaps legs while retaining each original outfit and accessories', () => {
  const styles = fleetStyles('pedestrian');
  assert.equal(pedestrianPoseStride, styles.length);
  for (const [variant, style] of styles.entries()) {
    const standing = modelGeometry('pedestrian', variant),
      otherFoot = modelGeometry('pedestrian', variant + pedestrianPoseStride);
    assert.equal(otherFoot.name, style.name);
    assert.deepEqual(standing.attributes.color.array, otherFoot.attributes.color.array);
    assert.notEqual(shapeHash(standing), shapeHash(otherFoot));
  }
});
