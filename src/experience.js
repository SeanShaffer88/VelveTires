import { DEFAULT_SEED, indexHash } from './world.js';
export const WEATHER_MODES = Object.freeze(['auto', 'clear', 'rain', 'fog', 'snow']);
export const LOOK_YAW_LIMIT = Math.PI / 3;
export const LOOK_PITCH_LIMIT = Math.PI / 9;
const bound = (value, lo, hi) => Number.isFinite(value) ? Math.max(lo, Math.min(hi, value)) : 0;
const smooth = value => { const t = bound(value, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
function single(index) { return { clear: index === 0 ? 1 : 0, rain: index === 1 ? 1 : 0, fog: index === 2 ? 1 : 0, snow: index === 3 ? 1 : 0 }; }
export function weatherAt(distance, routeSeed = DEFAULT_SEED, mode = 'auto') {
  if (WEATHER_MODES.includes(mode) && mode !== 'auto') return single(WEATHER_MODES.indexOf(mode) - 1);
  const s = Number.isFinite(distance) ? Math.max(0, distance) : 0, region = Math.floor(s / 2400);
  const a = single(indexHash(region - 1, routeSeed, 0x71a4) % 4), b = single(indexHash(region, routeSeed, 0x71a4) % 4);
  const blend = smooth((s - region * 2400) / 360), result = {};
  for (const key of ['clear', 'rain', 'fog', 'snow']) result[key] = a[key] + (b[key] - a[key]) * blend;
  return result;
}
export function stepLook(previous = {}, input = {}, dt = 0, allowed = false) {
  if (!allowed || input.reset) return { yaw: 0, pitch: 0 };
  const elapsed = bound(dt, 0, .1);
  return {
    yaw: bound((Number.isFinite(previous.yaw) ? previous.yaw : 0) + bound(input.yaw, -3, 3) * elapsed + bound(input.deltaYaw, -.35, .35), -LOOK_YAW_LIMIT, LOOK_YAW_LIMIT),
    pitch: bound((Number.isFinite(previous.pitch) ? previous.pitch : 0) + bound(input.pitch, -3, 3) * elapsed + bound(input.deltaPitch, -.2, .2), -LOOK_PITCH_LIMIT, LOOK_PITCH_LIMIT)
  };
}
