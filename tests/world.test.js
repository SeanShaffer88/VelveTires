import test from 'node:test';
import assert from 'node:assert/strict';
import { CHUNK_LENGTH, DEFAULT_SEED, MAX_DISTANCE, DISTRICTS, indexHash, roadCenter, roadSlope, originFor, localPoint, districtAt, districtInfo, chunkFeatures } from '../src/world.js';

test('seeded road and features are deterministic and use both index halves', () => {
  for (const s of [0, 2399, 2400, 6401, 1e8, MAX_DISTANCE]) {
    assert.equal(roadCenter(s, DEFAULT_SEED), roadCenter(s, DEFAULT_SEED));
    assert.deepEqual(chunkFeatures(Math.floor(s / 40), 123), chunkFeatures(Math.floor(s / 40), 123));
  }
  assert.notEqual(indexHash(17, 123), indexHash(17 + 2 ** 32, 123));
  assert.notEqual(roadCenter(1234, 123), roadCenter(1234, 124));
  assert.notEqual(chunkFeatures(4, 123).seed, chunkFeatures(64, 123).seed);
});
test('road does not repeat at the old loop length', () => {
  const first = Array.from({ length: 32 }, (_, i) => roadCenter(i * 61, 42));
  const next = Array.from({ length: 32 }, (_, i) => roadCenter(2400 + i * 61, 42));
  assert.notDeepEqual(first, next);
  assert.notDeepEqual(Array.from({ length: 20 }, (_, i) => chunkFeatures(i, 42)), Array.from({ length: 20 }, (_, i) => chunkFeatures(i + 60, 42)));
});
test('C2 road knots join smoothly and analytic slope matches the road', () => {
  for (const knot of [0, 640, 1280, 1600, 3200, 1e8]) {
    const e = .01, left = roadCenter(knot - e, 7), center = roadCenter(knot, 7), right = roadCenter(knot + e, 7);
    assert.ok(Math.abs(left - right) < .006);
    assert.ok(Math.abs((right - left) / (2 * e) - roadSlope(knot, 7)) < 1e-6);
    assert.ok(Math.abs(roadSlope(knot - e, 7) - roadSlope(knot + e, 7)) < .0001);
  }
  for (let s = 0; s <= 1e6; s += 137) {
    assert.ok(Math.abs(roadCenter(s, 9)) <= 58.000001);
    assert.ok(Math.abs(roadSlope(s, 9)) <= .263);
  }
});
test('floating origin keeps local render coordinates bounded at far travel', () => {
  for (const distance of [0, 39.99, 40.01, 2399.99, 2400.01, 1e8 + .125, MAX_DISTANCE]) {
    const origin = originFor(distance, 15);
    assert.ok(distance - origin.distance >= 0 && distance - origin.distance < CHUNK_LENGTH);
    for (const ahead of [-80, 0, 35, 800]) {
      const point = localPoint(distance + ahead, 5.5, origin, 15);
      assert.ok(Math.abs(point.x) <= 122);
      assert.ok(Math.abs(point.z) <= 840);
      assert.ok(Math.abs(point.x + origin.x - (roadCenter(distance + ahead, 15) + 5.5)) < 1e-10);
      const expected = distance + ahead;
      const tolerance = Math.max(1e-10, Number.EPSILON * Math.max(1, Math.abs(expected)) * 4);
      assert.ok(Math.abs((origin.distance - point.z) - expected) <= tolerance);
    }
  }
});
test('district groups vary ordering without adjacent repeats', () => {
  assert.equal(DISTRICTS.length, 8);
  for (let group = -2; group < 32; group++) {
    const order = Array.from({ length: 8 }, (_, i) => districtAt((group * 8 + i) * 800, 12));
    assert.equal(new Set(order).size, 8);
    assert.notEqual(order[0], districtAt((group * 8 - 1) * 800, 12));
  }
  assert.ok(new Set(Array.from({ length: 16 }, (_, group) => Array.from({ length: 8 }, (_, i) => districtAt((group * 8 + i) * 800, 12)).join(','))).size > 1);
});
test('district atmosphere transition has continuous endpoints', () => {
  for (const zone of [0, 1, 9, 12345]) {
    const start = districtInfo(zone * 800, 5), settled = districtInfo(zone * 800 + 180, 5);
    assert.equal(start.blend, 0); assert.equal(settled.blend, 1);
    assert.equal(start.previousIndex, districtAt(zone * 800 - .001, 5));
    assert.equal(start.name, DISTRICTS[start.index]);
  }
});
test('landmarks are bounded and deterministic across arbitrary chunk windows', () => {
  const allowed = new Set(['none', 'cathedral', 'clocktower', 'conservatory', 'viaduct', 'observatory', 'gate', 'fountain', 'memorial']);
  for (const start of [-5, 0, 59, 10000, 2 ** 32 + 7]) {
    const features = Array.from({ length: 20 }, (_, i) => chunkFeatures(start + i, 99));
    assert.ok(features.filter(value => value.landmark !== 'none').length <= 5);
    for (const value of features) { assert.ok(allowed.has(value.landmark)); assert.ok(value.districtIndex >= 0 && value.districtIndex < 8); assert.ok(Number.isInteger(value.seed)); }
  }
});
