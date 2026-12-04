import test from 'node:test';
import assert from 'node:assert/strict';
import { load, save, validate, saveStatus, STORAGE_KEY, LEGACY_KEY, RECOVERY_KEY, MAX_SAVE_BYTES } from '../src/settings.js';
import { DEFAULT_SEED, MAX_DISTANCE } from '../src/world.js';
const fake = (initial = null) => { const values = new Map(initial === null ? [] : [[STORAGE_KEY, initial]]); return { values, getItem(key) { return values.get(key) ?? null; }, setItem(key, value) { values.set(key, value); } }; };
const legacy = JSON.stringify({ version: 1, settings: { volume: .2, sound: false, reducedMotion: true, quality: 'low', glow: .1 }, checkpoint: { distance: 500, totalDistance: 2900 } });

test('new settings and seeded far checkpoint roundtrip', () => { const storage = fake(); assert.equal(save(storage, { volume: .2, sound: false, reducedMotion: true, quality: 'low', glow: .1 }, { distance: 1e8 + .25, totalDistance: 1e8 + 99, routeSeed: 1234 }), true); const result = load(storage); assert.equal(result.version, 2); assert.equal(result.settings.volume, .2); assert.equal(result.checkpoint.distance, 1e8 + .25); assert.equal(result.checkpoint.routeSeed, 1234); assert.equal(result.recovered, false); assert.equal(result.hasReducedMotion, true); });
test('missing storage is writable and identifies a new ride', () => { const storage = fake(), result = load(storage); assert.equal(result.settings.quality, 'high'); assert.equal(result.found, false); assert.equal(result.readOnly, false); assert.equal(result.hasReducedMotion, false); });
test('legacy migration preserves preferences progress and exact original before commit', () => { const storage = fake(legacy), result = load(storage); assert.equal(result.migrated, true); assert.equal(result.checkpoint.distance, 2900); assert.equal(result.checkpoint.totalDistance, 2900); assert.equal(result.checkpoint.routeSeed, DEFAULT_SEED); assert.equal(result.settings.reducedMotion, true); assert.equal(storage.getItem(STORAGE_KEY), legacy); assert.equal(storage.getItem(RECOVERY_KEY), legacy); assert.equal(save(storage, result.settings, result.checkpoint), true); assert.equal(JSON.parse(storage.getItem(STORAGE_KEY)).version, 2); assert.equal(storage.getItem(RECOVERY_KEY), legacy); });
test('legacy inconsistent odometer is retained and missing odometer recovers route distance', () => { const a = validate({ version: 1, checkpoint: { distance: 2000, totalDistance: 500 } }); assert.equal(a.checkpoint.distance, 2000); assert.equal(a.checkpoint.totalDistance, 500); const b = validate({ version: 1, checkpoint: { distance: 700 } }); assert.equal(b.checkpoint.distance, 700); assert.equal(b.checkpoint.totalDistance, 700); });
test('corrupt small originals are preserved before fresh replacement', () => { for (const raw of ['{oops', 'null', '[]']) { const storage = fake(raw), result = load(storage); assert.equal(result.recovered, true); assert.equal(result.readOnly, false); assert.equal(storage.getItem(RECOVERY_KEY), raw); assert.equal(storage.getItem(STORAGE_KEY), raw); assert.equal(save(storage, {}, { distance: 0, totalDistance: 0, routeSeed: 4 }), true); assert.equal(storage.getItem(RECOVERY_KEY), raw); } });
test('unknown versions never overwrite the original', () => { for (const version of [0, 22, '2']) { const raw = JSON.stringify({ version, value: 'retain me' }), storage = fake(raw), result = load(storage); assert.equal(result.readOnly, true); assert.equal(result.reason, 'unsupported'); assert.equal(save(storage, {}, {}), false); assert.equal(storage.getItem(STORAGE_KEY), raw); } });
test('oversized input is left untouched and is not parsed or replaced', () => { const raw = 'x'.repeat(MAX_SAVE_BYTES + 1), storage = fake(raw), result = load(storage); assert.equal(result.reason, 'oversized'); assert.equal(save(storage, {}, {}), false); assert.equal(storage.getItem(STORAGE_KEY), raw); assert.equal(storage.getItem(RECOVERY_KEY), null); });
test('failed or occupied recovery storage blocks replacement', () => { const raw = '{broken', storage = fake(raw); storage.setItem(RECOVERY_KEY, 'older evidence'); assert.equal(load(storage).readOnly, true); assert.equal(save(storage, {}, {}), false); assert.equal(storage.getItem(STORAGE_KEY), raw); const quota = fake(legacy); quota.setItem = () => { throw new Error('Quota'); }; assert.equal(load(quota).readOnly, true); assert.equal(save(quota, {}, {}), false); assert.equal(quota.getItem(STORAGE_KEY), legacy); });
test('concurrent raw changes block overwriting another tab and own saves remain writable', () => { const storage = fake(); load(storage); assert.equal(save(storage, {}, { routeSeed: 8 }), true); assert.equal(save(storage, {}, { routeSeed: 8, distance: 20, totalDistance: 20 }), true); const other = JSON.stringify({ version: 2, checkpoint: { routeSeed: 9, distance: 70 } }); storage.setItem(STORAGE_KEY, other); assert.equal(save(storage, {}, { routeSeed: 8, distance: 30 }), false); assert.equal(saveStatus(storage).reason, 'conflict'); assert.equal(storage.getItem(STORAGE_KEY), other); });
test('hostile values are bounded and invalid fields default individually', () => { const result = validate({ version: 2, settings: { volume: 99, glow: -7, sound: 'yes', quality: 'ultra', network: 'unused' }, checkpoint: { distance: 1e20, totalDistance: Infinity, routeSeed: -1 } }); assert.equal(result.settings.volume, 1); assert.equal(result.settings.glow, 0); assert.equal(result.settings.sound, true); assert.equal(result.settings.quality, 'high'); assert.equal(result.settings.network, undefined); assert.equal(result.checkpoint.distance, MAX_DISTANCE); assert.equal(result.checkpoint.totalDistance, 0); assert.equal(result.checkpoint.routeSeed, DEFAULT_SEED); });
test('denied storage and out-of-horizon saves fail without destroying state', () => { const denied = { getItem() { throw new Error('Denied'); }, setItem() { throw new Error('Denied'); } }; assert.equal(load(denied).recovered, true); assert.equal(save(denied, {}, {}), false); const storage = fake(); assert.equal(save(storage, {}, { distance: MAX_DISTANCE + 1 }), false); assert.equal(storage.getItem(STORAGE_KEY), null); });

test('input bound measures UTF-8 bytes rather than only character count', () => { const raw = '世'.repeat(Math.floor(MAX_SAVE_BYTES / 3) + 1), storage = fake(raw); assert.ok(raw.length < MAX_SAVE_BYTES); assert.equal(load(storage).reason, 'oversized'); assert.equal(save(storage, {}, {}), false); assert.equal(storage.getItem(STORAGE_KEY), raw); });


test('legacy-key import isolates the new primary from late older-build writes', () => {
  const storage = fake(); storage.setItem(LEGACY_KEY, legacy); storage.setItem(LEGACY_KEY + '.recovery', 'existing legacy evidence');
  const result = load(storage);
  assert.equal(result.checkpoint.distance, 2900); assert.equal(result.settings.volume, .2);
  assert.equal(storage.getItem(STORAGE_KEY), null); assert.equal(storage.getItem(RECOVERY_KEY), legacy);
  assert.equal(saveStatus(storage).importedLegacy, true);
  storage.setItem(LEGACY_KEY, JSON.stringify({ version: 1, checkpoint: { distance: 12, totalDistance: 12 } }));
  assert.equal(save(storage, result.settings, { ...result.checkpoint, distance: 3000, totalDistance: 3000 }), true);
  const committed = storage.getItem(STORAGE_KEY);
  storage.setItem(LEGACY_KEY, 'another late legacy write');
  assert.equal(storage.getItem(STORAGE_KEY), committed);
  assert.equal(save(storage, result.settings, { ...result.checkpoint, distance: 3010, totalDistance: 3010 }), true);
  assert.equal(storage.getItem(LEGACY_KEY), 'another late legacy write');
  assert.equal(storage.getItem(LEGACY_KEY + '.recovery'), 'existing legacy evidence');
  assert.equal(storage.getItem(RECOVERY_KEY), legacy);
});
test('v2 primary takes priority and never reads or rewrites legacy keys', () => {
  const primary = JSON.stringify({ version: 2, checkpoint: { distance: 6000, totalDistance: 6010, routeSeed: 0 } });
  const storage = fake(primary); storage.setItem(LEGACY_KEY, legacy); storage.setItem(LEGACY_KEY + '.recovery', 'old backup');
  const read = storage.getItem.bind(storage); storage.getItem = key => { if (key === LEGACY_KEY) throw new Error('Legacy must not be read'); return read(key); };
  const result = load(storage); assert.equal(result.checkpoint.distance, 6000); assert.equal(result.checkpoint.routeSeed, 0); assert.equal(result.migrated, false);
  assert.equal(save(storage, result.settings, result.checkpoint), true);
  assert.equal(read(LEGACY_KEY), legacy); assert.equal(read(LEGACY_KEY + '.recovery'), 'old backup');
});
test('unknown future primary does not fall back to a known legacy record', () => {
  const future = JSON.stringify({ version: 99, payload: 'newer ride' }), storage = fake(future); storage.setItem(LEGACY_KEY, legacy);
  const result = load(storage); assert.equal(result.reason, 'unsupported'); assert.equal(result.readOnly, true); assert.equal(result.found, false);
  assert.equal(save(storage, {}, {}), false); assert.equal(storage.getItem(STORAGE_KEY), future); assert.equal(storage.getItem(LEGACY_KEY), legacy); assert.equal(storage.getItem(RECOVERY_KEY), null);
});
test('unknown future legacy and failed legacy snapshot prevent a new primary write', () => {
  const future = JSON.stringify({ version: 8 }), storage = fake(); storage.setItem(LEGACY_KEY, future);
  assert.equal(load(storage).reason, 'unsupported'); assert.equal(save(storage, {}, {}), false); assert.equal(storage.getItem(STORAGE_KEY), null); assert.equal(storage.getItem(LEGACY_KEY), future);
  const blocked = fake(); blocked.setItem(LEGACY_KEY, legacy); const write = blocked.setItem.bind(blocked); blocked.setItem = (key, value) => { if (key === RECOVERY_KEY) throw new Error('Quota'); write(key, value); };
  assert.equal(load(blocked).reason, 'preservation'); assert.equal(save(blocked, {}, {}), false); assert.equal(blocked.getItem(STORAGE_KEY), null); assert.equal(blocked.getItem(LEGACY_KEY), legacy);
});
test('transitional version-two record under the legacy key preserves its seed and position', () => {
  const raw = JSON.stringify({ version: 2, checkpoint: { distance: 5000, totalDistance: 8000, routeSeed: 0 } }), storage = fake(); storage.setItem(LEGACY_KEY, raw);
  const result = load(storage); assert.equal(result.checkpoint.distance, 5000); assert.equal(result.checkpoint.routeSeed, 0); assert.equal(result.migrated, true);
  assert.equal(save(storage, result.settings, result.checkpoint), true); assert.equal(storage.getItem(LEGACY_KEY), raw); assert.equal(storage.getItem(RECOVERY_KEY), raw);
});
test('a new primary arriving after legacy import blocks the first commit', () => {
  const storage = fake(); storage.setItem(LEGACY_KEY, legacy); const result = load(storage);
  const other = JSON.stringify({ version: 2, checkpoint: { routeSeed: 77, distance: 9000, totalDistance: 9000 } });
  storage.setItem(STORAGE_KEY, other);
  assert.equal(save(storage, result.settings, result.checkpoint), false);
  assert.equal(saveStatus(storage).reason, 'conflict'); assert.equal(storage.getItem(STORAGE_KEY), other);
  assert.equal(storage.getItem(LEGACY_KEY), legacy); assert.equal(storage.getItem(RECOVERY_KEY), legacy);
});
