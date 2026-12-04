import test from 'node:test';
import assert from 'node:assert/strict';
import { JourneyDirector, pacingAt, revealEnvelope, CHAPTER_METERS } from '../src/journey.js';
import { chunkFeatures, DEFAULT_SEED } from '../src/world.js';

test('passages are deterministic, bounded and varied far beyond the old loop', () => {
  const phases = new Set(), harmonies = new Set();
  for (let s = 0; s < 100000; s += 37) {
    const a = pacingAt(s, 0), b = pacingAt(s, 0);
    assert.deepEqual(a, b); phases.add(a.phase); harmonies.add(a.music.harmony);
    assert.ok(a.fogMultiplier >= .8 && a.fogMultiplier <= 1.13);
    assert.ok(a.exposure >= .94 && a.exposure <= 1.045);
    for (const key of ['pad', 'shimmer', 'bells']) assert.ok(a.music[key] >= 0 && a.music[key] <= 1);
  }
  assert.equal(phases.size, 5); assert.equal(harmonies.size, 4);
  assert.notDeepEqual(pacingAt(420, 1), pacingAt(420 + 2400, 1));
  assert.ok(Number.isFinite(pacingAt(1e8, DEFAULT_SEED).fogMultiplier));
});

test('visual and layer envelopes are continuous across chapter boundaries', () => {
  for (let chapter = 1; chapter < 40; chapter++) {
    const a = pacingAt(chapter * CHAPTER_METERS - .001, 23), b = pacingAt(chapter * CHAPTER_METERS + .001, 23);
    for (const key of ['fogMultiplier', 'exposure', 'warmth', 'openness']) assert.ok(Math.abs(a[key] - b[key]) < 1e-7);
    for (const key of ['pad', 'shimmer', 'bells']) assert.ok(Math.abs(a.music[key] - b.music[key]) < 1e-7);
  }
});

test('reveal slots reference actual generated landmarks and keep a fixed cache', () => {
  const director = new JourneyDirector(); let seen = 0;
  for (let s = 0; s < 60000; s += 23) {
    const p = director.sample(s, 16);
    assert.ok(director.diagnostics().cachedTargets <= 3); assert.ok(p.reveals.length <= 3);
    for (const target of p.reveals) {
      const feature = chunkFeatures(target.chunk, 16);
      assert.equal(target.kind, feature.landmark); assert.equal(target.seed, feature.seed);
      assert.equal(target.at, target.chunk * 40 + 23); assert.ok(target.strength > 0 && target.strength <= 1); seen++;
    }
  }
  assert.ok(seen > 100);
  assert.deepEqual(director.sample(12345, 9), new JourneyDirector().sample(12345, 9));
  director.sample(1e8, 0); assert.ok(director.diagnostics().cachedTargets <= 3);
});

test('rest softens layers and reveal entry/departure has no abrupt opacity step', () => {
  const a = pacingAt(2800, 2), b = pacingAt(2800, 2, true);
  assert.ok(b.music.pad < a.music.pad); assert.ok(b.music.shimmer < a.music.shimmer);
  assert.equal(revealEnvelope(700), 0); assert.equal(revealEnvelope(-70), 0);
  assert.ok(revealEnvelope(699.999) < 1e-8); assert.ok(revealEnvelope(-69.999) < 1e-8);
  assert.equal(revealEnvelope(NaN), 0);
});
