import { CHUNK_LENGTH, DEFAULT_SEED, indexHash, chunkFeatures, districtAt, normalizeSeed } from './world.js';

export const CHAPTER_METERS = 4800;
const FOCUS_METERS = 1200;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const finiteDistance = (s) => Number.isFinite(s) ? Math.max(0, s) : 0;
const mix = (a, b, t) => a + (b - a) * t;
const STAGES = Object.freeze([
  { name: 'Quiet', openness: .25, warmth: .35, pad: .27, shimmer: .04, bells: .03 },
  { name: 'Intimacy', openness: .12, warmth: .72, pad: .35, shimmer: .07, bells: .06 },
  { name: 'Anticipation', openness: .43, warmth: .53, pad: .45, shimmer: .28, bells: .15 },
  { name: 'Wonder', openness: 1, warmth: .59, pad: .65, shimmer: .58, bells: .28 },
  { name: 'Repose', openness: .62, warmth: .9, pad: .39, shimmer: .2, bells: .09 },
  { name: 'Quiet', openness: .25, warmth: .35, pad: .27, shimmer: .04, bells: .03 }
]);

export function pacingAt(distance, seed = DEFAULT_SEED, resting = false) {
  const s = finiteDistance(distance), routeSeed = normalizeSeed(seed);
  const chapter = Math.floor(s / CHAPTER_METERS), progress = (s - chapter * CHAPTER_METERS) / CHAPTER_METERS;
  const knots = [0, .16, .39, .61, .81, 1];
  for (let i = 1; i < 5; i++) knots[i] += (indexHash(chapter, routeSeed, 0x9010 + i) / 0x100000000 - .5) * .06;
  let segment = 0;
  while (segment < 4 && progress >= knots[segment + 1]) segment++;
  const t = smooth((progress - knots[segment]) / (knots[segment + 1] - knots[segment]));
  const a = STAGES[segment], b = STAGES[segment + 1];
  const openness = mix(a.openness, b.openness, t), warmth = mix(a.warmth, b.warmth, t);
  const rest = resting ? .7 : 1;
  return {
    chapter, progress, phase: t < .5 ? a.name : b.name, openness, warmth, resting: !!resting,
    fogMultiplier: mix(1.13, .8, openness), exposure: mix(.94, 1.045, openness),
    music: {
      pad: mix(a.pad, b.pad, t) * (resting ? .82 : 1),
      shimmer: mix(a.shimmer, b.shimmer, t) * rest,
      bells: mix(a.bells, b.bells, t) * rest,
      harmony: indexHash(chapter, routeSeed, 0x9092) % 4,
      district: districtAt(s, routeSeed)
    }
  };
}

function focusInCell(cell, seed) {
  const choices = [], start = cell * FOCUS_METERS;
  for (let chunk = Math.ceil((start + 400) / CHUNK_LENGTH); chunk * CHUNK_LENGTH <= start + 1000; chunk++) {
    const feature = chunkFeatures(chunk, seed);
    if (feature.landmark !== 'none') choices.push({ chunk, at: chunk * CHUNK_LENGTH + 23, kind: feature.landmark, seed: feature.seed, districtIndex: feature.districtIndex });
  }
  // Favor a skyline landmark over a low roadside structure hidden by dense frontage.
  const skyline = choices.filter(target => ['cathedral', 'clocktower', 'observatory'].includes(target.kind));
  const pool = skyline.length ? skyline : choices.filter(target => [1, 3, 6, 7].includes(target.districtIndex));
  return pool.length ? pool[indexHash(cell, seed, 0x9131) % pool.length] : null;
}

export function revealEnvelope(relativeDistance) {
  if (!Number.isFinite(relativeDistance)) return 0;
  // Quiet approach and departure; no time-based pulse or camera movement.
  return smooth((700 - relativeDistance) / 340) * smooth((relativeDistance + 70) / 130);
}

export class JourneyDirector {
  constructor() { this.seed = null; this.targets = new Map(); }
  sample(distance, seed = DEFAULT_SEED, resting = false) {
    const s = finiteDistance(distance), routeSeed = normalizeSeed(seed), cell = Math.floor(s / FOCUS_METERS);
    if (this.seed !== routeSeed) { this.seed = routeSeed; this.targets.clear(); }
    for (const key of this.targets.keys()) if (Math.abs(key - cell) > 1) this.targets.delete(key);
    const reveals = [];
    for (let index = cell - 1; index <= cell + 1; index++) {
      if (!this.targets.has(index)) this.targets.set(index, focusInCell(index, routeSeed));
      const target = this.targets.get(index);
      if (!target) continue;
      const relative = target.at - s, strength = revealEnvelope(relative);
      if (strength > .0001) reveals.push({ ...target, id: `${routeSeed}:${target.chunk}`, relative, strength });
    }
    return { ...pacingAt(s, routeSeed, resting), reveals };
  }
  diagnostics() { return { cachedTargets: this.targets.size }; }
}
