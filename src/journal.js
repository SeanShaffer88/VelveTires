import { MAX_DISTANCE, CHUNK_LENGTH, DISTRICTS, indexHash } from './world.js';
import { WEATHER_MODES } from './experience.js';
export const JOURNAL_KEY = 'velvetires.journal.v1';
export const MAX_CARDS = 96;
export const MAX_JOURNAL_BYTES = 65536;
const kinds = new Set(['cathedral', 'clocktower', 'conservatory', 'viaduct', 'observatory', 'gate', 'fountain', 'memorial']);
const allowed = (object, fields) => !!object && typeof object === 'object' && !Array.isArray(object) && Object.keys(object).every(key => fields.includes(key));
const uint32 = value => Number.isInteger(value) && value >= 0 && value <= 0xffffffff;
function cardValue(value) {
  if (!allowed(value, ['id', 'routeSeed', 'chunk', 'kind', 'districtIndex', 'variant', 'distance'])) return null;
  if (!uint32(value.routeSeed) || !Number.isSafeInteger(value.chunk) || value.chunk < 0 || value.chunk > MAX_DISTANCE / CHUNK_LENGTH || !kinds.has(value.kind) || !uint32(value.variant)) return null;
  if (!Number.isInteger(value.districtIndex) || value.districtIndex < 0 || value.districtIndex >= DISTRICTS.length || !Number.isFinite(value.distance) || value.distance < 0 || value.distance > MAX_DISTANCE) return null;
  if (value.id !== `${value.routeSeed}:${value.chunk}`) return null;
  return { id: value.id, routeSeed: value.routeSeed, chunk: value.chunk, kind: value.kind, districtIndex: value.districtIndex, variant: value.variant, distance: value.distance };
}
function withinLimit(raw) { return typeof raw === 'string' && raw.length <= MAX_JOURNAL_BYTES && new TextEncoder().encode(raw).byteLength <= MAX_JOURNAL_BYTES; }
export class PostcardJournal {
  constructor(storage) {
    this.storage = storage; this.expectedRaw = null; this.readOnly = false; this.reason = ''; this.preferences = { weatherMode: 'auto' }; this.cards = [];
    try {
      const raw = storage.getItem(JOURNAL_KEY); this.expectedRaw = raw;
      if (raw === null) return;
      if (!withinLimit(raw)) { this.block('oversized'); return; }
      let value; try { value = JSON.parse(raw); } catch { this.block('malformed'); return; }
      if (value?.version !== 1) { this.block('unsupported'); return; }
      if (!allowed(value, ['version', 'preferences', 'cards']) || !allowed(value.preferences, ['weatherMode']) || !WEATHER_MODES.includes(value.preferences.weatherMode) || !Array.isArray(value.cards) || value.cards.length > MAX_CARDS) { this.block('malformed'); return; }
      const cards = value.cards.map(cardValue);
      if (cards.some(card => !card) || new Set(cards.map(card => card.id)).size !== cards.length) { this.block('malformed'); return; }
      this.preferences = { weatherMode: value.preferences.weatherMode }; this.cards = cards;
    } catch { this.block('unavailable'); }
  }
  block(reason) { this.readOnly = true; this.reason = reason; }
  persist() {
    if (this.readOnly) return false;
    try {
      if (this.storage.getItem(JOURNAL_KEY) !== this.expectedRaw) { this.block('conflict'); return false; }
      const raw = JSON.stringify({ version: 1, preferences: this.preferences, cards: this.cards });
      if (!withinLimit(raw)) { this.block('oversized'); return false; }
      this.storage.setItem(JOURNAL_KEY, raw); this.expectedRaw = raw; return true;
    } catch { this.block('unavailable'); return false; }
  }
  setWeather(mode) { if (!WEATHER_MODES.includes(mode)) return false; this.preferences.weatherMode = mode; this.persist(); return true; }
  recordNearby(descriptors, distance, routeSeed) {
    if (!Array.isArray(descriptors) || !Number.isFinite(distance)) return 0;
    let added = 0;
    for (const descriptor of descriptors.slice(0, 24)) {
      if (!descriptor || descriptor.routeSeed !== routeSeed || Math.abs(distance - descriptor.distance) > 70) continue;
      const card = cardValue({ id: descriptor.id, routeSeed: descriptor.routeSeed, chunk: descriptor.chunk, kind: descriptor.kind, districtIndex: descriptor.districtIndex, variant: descriptor.variant, distance: descriptor.distance });
      if (!card || this.cards.some(value => value.id === card.id)) continue;
      this.cards.unshift(card); if (this.cards.length > MAX_CARDS) this.cards.length = MAX_CARDS; added++;
    }
    if (added) this.persist(); return added;
  }
  snapshot() { return Object.freeze({ version: 1, preferences: Object.freeze({ ...this.preferences }), cards: Object.freeze(this.cards.map(card => Object.freeze({ ...card }))), readOnly: this.readOnly, reason: this.reason }); }
}
export function postcardSketch(card) {
  const valid = cardValue(card); if (!valid) return '';
  const towers = Array.from({ length: 4 }, (_, i) => { const h = 20 + indexHash(valid.chunk, valid.routeSeed, valid.variant + i) % 35, x = 20 + i * 38; return `<path d="M${x} 80V${80-h}l10-18 10 18V80M${x+8} ${78-h}v12"/>`; }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 190 108"><rect width="190" height="108" fill="#d8ccb3"/><g fill="none" stroke="#526573" stroke-width="1.4"><path d="M10 82h170M35 90l60-8 60 8"/>${towers}<circle cx="157" cy="20" r="9"/></g></svg>`;
}
