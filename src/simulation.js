export const ROUTE_LENGTH = 2400;
export const DISTRICTS = ['Lantern Quarter', 'Moonwater Canal', 'Cathedral Heights'];
export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
export function roadCenter(s) { return 42 * Math.sin(s * Math.PI / 1200) + 18 * Math.sin(s * Math.PI / 400); }
export function roadSlope(s) { return 42 * Math.PI / 1200 * Math.cos(s * Math.PI / 1200) + 18 * Math.PI / 400 * Math.cos(s * Math.PI / 400); }
export function createState(checkpoint = {}) {
  return { distance: clamp(Number(checkpoint.distance) || 0, 0, ROUTE_LENGTH), totalDistance: clamp(Number(checkpoint.totalDistance) || 0, 0, 1e9), speed: 0, lateral: 0, steer: 0, elapsed: 0, mode: 'ready', autodrive: true, resting: false };
}
export function districtAt(distance) { return Math.floor(((distance % ROUTE_LENGTH) + ROUTE_LENGTH) % ROUTE_LENGTH / 800); }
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
  return { ...state, speed, steer, lateral, distance: (state.distance + travel) % ROUTE_LENGTH, totalDistance: state.totalDistance + travel, elapsed: state.elapsed + dt };
}
