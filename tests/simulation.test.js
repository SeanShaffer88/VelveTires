import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, step } from '../src/simulation.js';
import { MAX_DISTANCE } from '../src/world.js';
const empty = { steer: 0, accelerate: false, brake: false };
function run(state, input, seconds, hz = 60) { for (let i = 0; i < seconds * hz; i++) state = step(state, input, 1 / hz); return state; }

test('ready and paused states do not move', () => { const state = createState(); assert.equal(step(state, empty, 1 / 60), state); const paused = { ...state, mode: 'paused', speed: 10 }; assert.equal(step(paused, empty, 1 / 60), paused); });
test('autodrive accelerates smoothly and stays bounded', () => { const s = run({ ...createState(), mode: 'riding' }, empty, 60); assert.equal(s.speed, 14); assert.ok(s.totalDistance > 800 && s.totalDistance < 850); assert.equal(s.lateral, 0); });
test('manual throttle, steering, brakes and road boundary remain safe', () => { let s = run({ ...createState(), mode: 'riding', autodrive: false }, { ...empty, accelerate: true, steer: 1 }, 15); assert.equal(s.speed, 25); assert.equal(s.lateral, 5.5); s = run(s, { ...empty, brake: true }, 3); assert.equal(s.speed, 0); assert.ok(s.lateral <= 5.5); });
test('autodrive smoothly recenters after steering is released', () => { let s = run({ ...createState(), mode: 'riding', speed: 14 }, { ...empty, steer: 1 }, 4); assert.ok(s.lateral > 4); s = run(s, empty, 8); assert.ok(Math.abs(s.lateral) < .001); });
test('scenic rest decelerates to stillness beside road', () => { const s = run({ ...createState(), mode: 'riding', speed: 14, resting: true }, empty, 15); assert.equal(s.speed, 0); assert.ok(Math.abs(s.lateral - 5.1) < .001); });
test('30 and 120Hz yield comparable fixed-time dynamics', () => { const a = run({ ...createState(), mode: 'riding' }, empty, 30, 30), b = run({ ...createState(), mode: 'riding' }, empty, 30, 120); assert.ok(Math.abs(a.totalDistance - b.totalDistance) < .2); assert.equal(a.speed, b.speed); });
test('travel continues beyond old loop and preserves seed', () => { const start = { ...createState({ routeSeed: 123 }), mode: 'riding', distance: 2399, speed: 14, totalDistance: 2399 }; const s = run(start, empty, 5); assert.ok(s.distance > 2400); assert.equal(s.distance, s.totalDistance); assert.equal(s.routeSeed, 123); });
test('far-travel state remains finite and has no numeric-horizon wrap', () => { const start = { ...createState({ distance: MAX_DISTANCE, totalDistance: MAX_DISTANCE, routeSeed: 7 }), mode: 'riding', speed: 14 }; const s = run(start, empty, 5); assert.ok(s.distance > MAX_DISTANCE); assert.ok(Number.isFinite(s.distance)); assert.equal(s.routeSeed, 7); });
test('nonfinite and oversized dt cannot create jumps', () => { const s = { ...createState(), mode: 'riding', speed: 14 }; assert.equal(step(s, empty, Infinity).distance, 0); assert.ok(step(s, empty, 1000).distance < 1); });
