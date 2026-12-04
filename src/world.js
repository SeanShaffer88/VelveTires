export const CHUNK_LENGTH = 40;
export const DEFAULT_SEED = 0x56454c56;
// Import/save validation horizon, not a route length or a simulation wrap point.
export const MAX_DISTANCE = 1e12;
export const DISTRICTS = Object.freeze([
  'Lantern Quarter', 'Moonwater Canal', 'Cathedral Heights', 'Glasshouse Gardens',
  'Clockwork Borough', 'Ember Viaducts', 'Starfall Observatory', 'Quiet Necropolis'
]);
export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
export const normalizeSeed = (seed) => Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff ? seed >>> 0 : DEFAULT_SEED;
const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const smoothDerivative = (t) => 30 * t * t * (t - 1) * (t - 1);
const coordinate = (value) => Number.isFinite(value) ? value : 0;
function mix32(value) {
  value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
  value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
  return (value ^ (value >>> 16)) >>> 0;
}
// Mix both halves of the integer index; bitwise conversion alone repeats at 2^32.
export function indexHash(index, routeSeed = DEFAULT_SEED, salt = 0) {
  const integer = Math.floor(coordinate(index));
  const low = integer >>> 0, high = Math.floor(integer / 0x100000000) >>> 0;
  return mix32(mix32(low ^ normalizeSeed(routeSeed) ^ (salt >>> 0)) ^ mix32(high ^ 0x9e3779b9));
}
function octave(s, spacing, amplitude, seed, salt, derivative) {
  const position = coordinate(s) / spacing, knot = Math.floor(position), t = position - knot;
  const a = indexHash(knot, seed, salt) / 0x100000000 * 2 - 1;
  const b = indexHash(knot + 1, seed, salt) / 0x100000000 * 2 - 1;
  return derivative ? amplitude * (b - a) * smoothDerivative(t) / spacing : amplitude * (a + (b - a) * smooth(t));
}
export function roadCenter(s, routeSeed = DEFAULT_SEED) {
  return octave(s, 640, 36, routeSeed, 0x130a, false) + octave(s, 1600, 22, routeSeed, 0x58c1, false);
}
export function roadSlope(s, routeSeed = DEFAULT_SEED) {
  return octave(s, 640, 36, routeSeed, 0x130a, true) + octave(s, 1600, 22, routeSeed, 0x58c1, true);
}
export function originFor(s, routeSeed = DEFAULT_SEED) {
  const chunk = Math.floor(coordinate(s) / CHUNK_LENGTH), distance = chunk * CHUNK_LENGTH;
  return { chunk, distance, x: roadCenter(distance, routeSeed) };
}
export function localPoint(s, lateral = 0, origin = originFor(s), routeSeed = DEFAULT_SEED) {
  return { x: roadCenter(s, routeSeed) + coordinate(lateral) - origin.x, z: origin.distance - s };
}
function districtOrder(group, seed) {
  const order = DISTRICTS.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = indexHash(group, seed, 0x2000 + i) % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
function districtForZone(zone, seed) {
  const group = Math.floor(zone / DISTRICTS.length), offset = ((zone % DISTRICTS.length) + DISTRICTS.length) % DISTRICTS.length;
  const order = districtOrder(group, seed);
  // Swapping the first pair never changes the last entry, so random access stays O(1).
  if (order[0] === districtOrder(group - 1, seed)[DISTRICTS.length - 1]) [order[0], order[1]] = [order[1], order[0]];
  return order[offset];
}
export function districtAt(s, routeSeed = DEFAULT_SEED) { return districtForZone(Math.floor(coordinate(s) / 800), routeSeed); }
export function districtInfo(s, routeSeed = DEFAULT_SEED) {
  const distance = coordinate(s), zone = Math.floor(distance / 800), index = districtForZone(zone, routeSeed);
  return { index, name: DISTRICTS[index], previousIndex: districtForZone(zone - 1, routeSeed), blend: smooth(clamp((distance - zone * 800) / 180, 0, 1)), zone };
}
const districtLandmarks = ['gate', 'viaduct', 'cathedral', 'conservatory', 'clocktower', 'viaduct', 'observatory', 'memorial'];
export function chunkFeatures(chunk, routeSeed = DEFAULT_SEED) {
  const integer = Math.floor(coordinate(chunk)), seed = indexHash(integer, routeSeed, 0x41da), districtIndex = districtAt((integer + .5) * CHUNK_LENGTH, routeSeed);
  const group = Math.floor(integer / 5), slot = ((integer % 5) + 5) % 5;
  const candidate = indexHash(group, routeSeed, 0x477c) % 5 === slot;
  return { seed, districtIndex, landmark: candidate ? (indexHash(integer, routeSeed, 0x8390) % 5 === 0 ? 'fountain' : districtLandmarks[districtIndex]) : 'none', variant: indexHash(integer, routeSeed, 0x6bc5) };
}
