import { clamp, MAX_DISTANCE, DEFAULT_SEED, normalizeSeed } from './world.js';
export { clamp, DISTRICTS, roadCenter, roadSlope, districtAt } from './world.js';
const position = (value) => Number.isFinite(value) ? clamp(value, 0, MAX_DISTANCE) : 0;
export function createState(checkpoint = {}) {
  return { distance: position(checkpoint.distance), totalDistance: position(checkpoint.totalDistance), routeSeed: normalizeSeed(checkpoint.routeSeed ?? DEFAULT_SEED), speed: 0, lateral: 0, steer: 0, elapsed: 0, mode: 'ready', autodrive: true, resting: false };
}
export function step(state, input, dt) {
  if (state.mode !== 'riding') return state;
  dt = clamp(Number.isFinite(dt) ? dt : 0, 0, 1 / 30);
  const desired = state.resting ? 0 : state.autodrive ? 14 : input.accelerate ? 25 : 0;
  const braking = !!input.brake;
  const target = braking ? 0 : desired;
  const rate = braking || state.resting ? 11 : target > state.speed ? 4.5 : 1.3;
  const speed = state.speed + clamp(target - state.speed, -rate * dt, rate * dt);
  const steerTarget = clamp(Number(input.steer) || 0, -1, 1);
  const steer = state.steer + (steerTarget - state.steer) * (1 - Math.exp(-7 * dt));
  let lateral = state.lateral + steer * speed * 0.13 * dt;
  if (state.autodrive && !state.resting && !steerTarget) lateral *= Math.exp(-1.8 * dt);
  if (state.resting) lateral += (5.1 - lateral) * (1 - Math.exp(-0.8 * dt));
  lateral = clamp(lateral, -5.5, 5.5);
  const travel = speed * dt;
  // Neither the road coordinate nor its odometer wraps at an artificial route boundary.
  return { ...state, speed, steer, lateral, distance: state.distance + travel, totalDistance: state.totalDistance + travel, elapsed: state.elapsed + dt };
}
