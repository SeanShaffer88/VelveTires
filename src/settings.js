import { clamp, MAX_DISTANCE, DEFAULT_SEED, normalizeSeed } from './world.js';
export const STORAGE_KEY = 'velvetires.v2';
export const LEGACY_KEY = 'velvetires.v1';
export const RECOVERY_KEY = STORAGE_KEY + '.recovery';
export const MAX_SAVE_BYTES = 32768;
export const DEFAULT_SETTINGS = Object.freeze({ volume: 0.35, sound: true, reducedMotion: false, quality: 'high', glow: 0.65 });
const sessions = new WeakMap();
const withinLimit = (raw) => typeof raw === 'string' && raw.length <= MAX_SAVE_BYTES && new TextEncoder().encode(raw).byteLength <= MAX_SAVE_BYTES;
const position = (value) => Number.isFinite(value) ? clamp(value, 0, MAX_DISTANCE) : 0;
export function validate(raw) {
  const value = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const settings = value.settings && typeof value.settings === 'object' ? value.settings : {};
  const checkpoint = value.checkpoint && typeof value.checkpoint === 'object' ? value.checkpoint : {};
  const local = position(checkpoint.distance), odometer = position(checkpoint.totalDistance);
  const legacy = value.version === 1;
  return { version: 2, settings: {
    volume: typeof settings.volume === 'number' && Number.isFinite(settings.volume) ? clamp(settings.volume, 0, 1) : DEFAULT_SETTINGS.volume,
    sound: typeof settings.sound === 'boolean' ? settings.sound : true,
    reducedMotion: typeof settings.reducedMotion === 'boolean' ? settings.reducedMotion : false,
    quality: ['high', 'low'].includes(settings.quality) ? settings.quality : 'high',
    glow: typeof settings.glow === 'number' && Number.isFinite(settings.glow) ? clamp(settings.glow, 0, 1) : DEFAULT_SETTINGS.glow
  }, checkpoint: {
    distance: legacy ? Math.max(local, odometer) : local,
    totalDistance: legacy && !Number.isFinite(checkpoint.totalDistance) ? Math.max(local, odometer) : odometer,
    routeSeed: legacy ? DEFAULT_SEED : normalizeSeed(checkpoint.routeSeed)
  } };
}
function remember(storage, raw, readOnly = false, reason = '') {
  const session = { expectedRaw: raw, readOnly, reason, migrated: false, recoveryPreserved: false, importedLegacy: false };
  sessions.set(storage, session);
  return session;
}
function preserve(storage, raw) {
  try {
    const prior = storage.getItem(RECOVERY_KEY);
    if (prior !== null && prior !== raw) return false;
    if (prior === null) storage.setItem(RECOVERY_KEY, raw);
    return storage.getItem(RECOVERY_KEY) === raw;
  } catch { return false; }
}
export function load(storage) {
  let primaryRaw, raw, importedLegacy = false;
  try {
    primaryRaw = storage.getItem(STORAGE_KEY);
    raw = primaryRaw;
    // Older builds only write LEGACY_KEY, so their late writes cannot clobber v2.
    if (primaryRaw === null) { raw = storage.getItem(LEGACY_KEY); importedLegacy = raw !== null; }
  } catch {
    remember(storage, null, true, 'unavailable');
    return { ...validate({}), found: false, recovered: true, readOnly: true, reason: 'unavailable', hasReducedMotion: false };
  }
  if (raw === null) {
    remember(storage, null);
    return { ...validate({}), found: false, recovered: false, readOnly: false, reason: '', hasReducedMotion: false };
  }
  if (!withinLimit(raw)) {
    remember(storage, null, true, 'oversized');
    return { ...validate({}), found: false, recovered: true, readOnly: true, reason: 'oversized', hasReducedMotion: false };
  }
  let data;
  try {
    data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid saved ride');
  } catch {
    const retained = preserve(storage, raw);
    const session = remember(storage, primaryRaw, !retained, retained ? 'recovered' : 'preservation');
    session.recoveryPreserved = retained; session.importedLegacy = importedLegacy;
    return { ...validate({}), found: false, recovered: true, readOnly: !retained, reason: retained ? 'recovered' : 'preservation', hasReducedMotion: false };
  }
  if (data.version !== 1 && data.version !== 2) {
    remember(storage, primaryRaw, true, 'unsupported');
    return { ...validate({}), found: false, recovered: true, readOnly: true, reason: 'unsupported', hasReducedMotion: false };
  }
  const migration = importedLegacy || data.version === 1, retained = !migration || preserve(storage, raw);
  const session = remember(storage, primaryRaw, !retained, !retained ? 'preservation' : migration ? 'migrated' : '');
  session.migrated = migration; session.recoveryPreserved = migration && retained; session.importedLegacy = importedLegacy;
  return { ...validate(data), found: true, recovered: false, migrated: migration, readOnly: !retained,
    reason: !retained ? 'preservation' : migration ? 'migrated' : '', hasReducedMotion: typeof data.settings?.reducedMotion === 'boolean' };
}
export function save(storage, settings, state) {
  try {
    if (!sessions.has(storage)) load(storage);
    const session = sessions.get(storage);
    if (session.readOnly) return false;
    // Optimistic conflict detection is best effort; localStorage has no atomic compare-and-swap.
    if (storage.getItem(STORAGE_KEY) !== session.expectedRaw) { session.readOnly = true; session.reason = 'conflict'; return false; }
    for (const field of ['distance', 'totalDistance']) {
      if (state[field] !== undefined && (!Number.isFinite(state[field]) || state[field] < 0 || state[field] > MAX_DISTANCE)) return false;
    }
    const raw = JSON.stringify(validate({ version: 2, settings, checkpoint: state }));
    if (!withinLimit(raw)) return false;
    storage.setItem(STORAGE_KEY, raw);
    session.expectedRaw = raw;
    return true;
  } catch { return false; }
}
export function saveStatus(storage) {
  const session = sessions.get(storage);
  return { readOnly: !!session?.readOnly, reason: session?.reason || '', migrated: !!session?.migrated, recoveryPreserved: !!session?.recoveryPreserved, importedLegacy: !!session?.importedLegacy };
}
