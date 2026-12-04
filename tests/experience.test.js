import test from 'node:test';
import assert from 'node:assert/strict';
import { weatherAt, stepLook, WEATHER_MODES, LOOK_YAW_LIMIT, LOOK_PITCH_LIMIT } from '../src/experience.js';
test('weather is normalized deterministic and offers explicit clear rain fog snow', () => {
  for (const distance of [0, 120, 359, 2400, 2420, 1e8]) for (const mode of WEATHER_MODES) {
    const value = weatherAt(distance, 0, mode); assert.deepEqual(value, weatherAt(distance, 0, mode));
    assert.ok(Object.values(value).every(v => Number.isFinite(v) && v >= 0 && v <= 1));
    assert.ok(Math.abs(Object.values(value).reduce((a,b)=>a+b,0)-1)<1e-12);
  }
  for (const mode of ['clear','rain','fog','snow']) { assert.equal(weatherAt(1e8,9,mode)[mode],1); }
});
test('automatic weather joins continuously at seeded region and 360m transition boundaries', () => {
  for (const boundary of [2400, 4800, 7200, 9600, 2760, 5160]) {
    const a=weatherAt(boundary-.001,3),b=weatherAt(boundary+.001,3);
    for(const key of ['clear','rain','fog','snow'])assert.ok(Math.abs(a[key]-b[key])<1e-8);
  }
  assert.notDeepEqual(Array.from({length:12},(_,i)=>weatherAt(i*2400+500,1)),Array.from({length:12},(_,i)=>weatherAt(i*2400+500,2)));
});
test('free look is explicit bounded and centers when disallowed or reset', () => {
  let look={yaw:0,pitch:0};for(let i=0;i<500;i++)look=stepLook(look,{yaw:3,pitch:3},.1,true);
  assert.equal(look.yaw,LOOK_YAW_LIMIT);assert.equal(look.pitch,LOOK_PITCH_LIMIT);
  assert.deepEqual(stepLook(look,{},.1,false),{yaw:0,pitch:0});assert.deepEqual(stepLook(look,{reset:true},.1,true),{yaw:0,pitch:0});
  assert.deepEqual(stepLook({yaw:NaN,pitch:Infinity},{yaw:Infinity,deltaYaw:NaN},Infinity,true),{yaw:0,pitch:0});
  assert.equal(stepLook({yaw:0,pitch:0},{yaw:1},5,true).yaw,.1);
});
test('free-look pointer deltas apply once with a bounded contribution', () => {
  const a=stepLook({yaw:0,pitch:0},{deltaYaw:.2,deltaPitch:.1},0,true);
  assert.deepEqual(a,{yaw:.2,pitch:.1});assert.deepEqual(stepLook(a,{},0,true),a);
  const limited=stepLook({yaw:0,pitch:0},{deltaYaw:100,deltaPitch:-100},0,true);assert.equal(limited.yaw,.35);assert.equal(limited.pitch,-.2);
});
