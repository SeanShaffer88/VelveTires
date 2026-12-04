import { clamp } from './simulation.js';
export const STORAGE_KEY = 'velvetires.v1';
export const DEFAULT_SETTINGS = Object.freeze({ volume: 0.35, sound: true, reducedMotion: false, quality: 'high', glow: 0.65 });
export function validate(raw) {
  const v = raw && typeof raw === 'object' ? raw : {};
  const settings = v.settings && typeof v.settings === 'object' ? v.settings : {};
  return { version: 1, settings: { volume: typeof settings.volume === 'number' && Number.isFinite(settings.volume) ? clamp(settings.volume, 0, 1) : DEFAULT_SETTINGS.volume,
    sound: typeof settings.sound === 'boolean' ? settings.sound : true,
    reducedMotion: typeof settings.reducedMotion === 'boolean' ? settings.reducedMotion : false,
    quality: ['high', 'low'].includes(settings.quality) ? settings.quality : 'high',
    glow: typeof settings.glow === 'number' && Number.isFinite(settings.glow) ? clamp(settings.glow, 0, 1) : DEFAULT_SETTINGS.glow },
    checkpoint: { distance: Number.isFinite(v.checkpoint?.distance) ? clamp(v.checkpoint.distance, 0, 2400) : 0,
      totalDistance: Number.isFinite(v.checkpoint?.totalDistance) ? clamp(v.checkpoint.totalDistance, 0, 1e9) : 0 } };
}
export function load(storage) {
  try { const raw = storage.getItem(STORAGE_KEY); if (!raw) return { ...validate({}), recovered: false }; const data = JSON.parse(raw); if (data.version !== 1) throw new Error('Unknown save version'); return { ...validate(data), recovered: false }; }
  catch { return { ...validate({}), recovered: true }; }
}
export function save(storage, settings, state) {
  try { storage.setItem(STORAGE_KEY, JSON.stringify(validate({ settings, checkpoint: { distance: state.distance, totalDistance: state.totalDistance } }))); return true; }
  catch { return false; }
}
