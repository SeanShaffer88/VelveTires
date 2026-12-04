import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, step, roadCenter, roadSlope, districtAt, ROUTE_LENGTH } from '../src/simulation.js';
const empty={steer:0,accelerate:false,brake:false};
function run(state,input,seconds,hz=60){for(let i=0;i<seconds*hz;i++)state=step(state,input,1/hz);return state;}
test('ready and paused states do not move',()=>{const state=createState();assert.equal(step(state,empty,1/60),state);const paused={...state,mode:'paused',speed:10};assert.equal(step(paused,empty,1/60),paused);});
test('autodrive accelerates smoothly and stays bounded',()=>{const s=run({...createState(),mode:'riding'},empty,60);assert.equal(s.speed,14);assert.ok(s.totalDistance>800&&s.totalDistance<850);assert.equal(s.lateral,0);});
test('manual throttle, steering, brakes and road boundary remain safe',()=>{let s=run({...createState(),mode:'riding',autodrive:false},{...empty,accelerate:true,steer:1},15);assert.equal(s.speed,25);assert.equal(s.lateral,5.5);s=run(s,{...empty,brake:true},3);assert.equal(s.speed,0);assert.ok(s.lateral<=5.5);});
test('autodrive smoothly recenters after steering is released',()=>{let s=run({...createState(),mode:'riding',speed:14},{...empty,steer:1},4);assert.ok(s.lateral>4);s=run(s,empty,8);assert.ok(Math.abs(s.lateral)<.001);});
test('scenic rest decelerates to stillness beside road',()=>{const s=run({...createState(),mode:'riding',speed:14,resting:true},empty,15);assert.equal(s.speed,0);assert.ok(Math.abs(s.lateral-5.1)<.001);});
test('30 and 120Hz yield comparable fixed-time dynamics',()=>{const a=run({...createState(),mode:'riding'},empty,30,30),b=run({...createState(),mode:'riding'},empty,30,120);assert.ok(Math.abs(a.totalDistance-b.totalDistance)<.2);assert.equal(a.speed,b.speed);});
test('long travel wraps route and preserves total distance',()=>{const start={...createState(),mode:'riding',distance:2399,speed:14,totalDistance:2399};const s=run(start,empty,5);assert.ok(s.distance<100);assert.ok(s.totalDistance>2400);assert.ok(Number.isFinite(s.distance));});
test('road position and derivative are continuous across route boundary',()=>{assert.ok(Math.abs(roadCenter(0)-roadCenter(ROUTE_LENGTH))<1e-10);assert.ok(Math.abs(roadSlope(0)-roadSlope(ROUTE_LENGTH))<1e-10);assert.deepEqual([districtAt(0),districtAt(800),districtAt(1600),districtAt(2400)],[0,1,2,0]);});
test('nonfinite and oversized dt cannot create jumps',()=>{const s={...createState(),mode:'riding',speed:14};assert.equal(step(s,empty,Infinity).distance,0);assert.ok(step(s,empty,1000).distance<1);});
