import test from 'node:test';
import assert from 'node:assert/strict';
import { load, save, validate, STORAGE_KEY } from '../src/settings.js';
const fake=()=>({value:null,getItem(){return this.value;},setItem(key,value){assert.equal(key,STORAGE_KEY);this.value=value;}});
test('valid settings and checkpoint roundtrip',()=>{const storage=fake();assert.equal(save(storage,{volume:.2,sound:false,reducedMotion:true,quality:'low',glow:.1},{distance:500,totalDistance:2900}),true);const result=load(storage);assert.equal(result.settings.volume,.2);assert.equal(result.settings.sound,false);assert.equal(result.checkpoint.totalDistance,2900);assert.equal(result.recovered,false);});
test('missing storage uses defaults',()=>{assert.equal(load(fake()).settings.quality,'high');assert.equal(load(fake()).recovered,false);});
test('corrupt and unknown saves recover without throwing',()=>{for(const value of ['{oops','null','{"version":22}']){const s=fake();s.value=value;assert.equal(load(s).recovered,true);}});
test('hostile values clamp and unknown fields are removed',()=>{const result=validate({settings:{volume:99,glow:-7,sound:'yes',quality:'ultra',network:'https://example.com'},checkpoint:{distance:-100,totalDistance:Infinity}});assert.equal(result.settings.volume,1);assert.equal(result.settings.glow,0);assert.equal(result.settings.sound,true);assert.equal(result.settings.quality,'high');assert.equal(result.settings.network,undefined);assert.equal(result.checkpoint.distance,0);assert.equal(result.checkpoint.totalDistance,0);});
test('denied storage falls back and reports failed save',()=>{const denied={getItem(){throw new Error('Denied');},setItem(){throw new Error('Denied');}};assert.equal(load(denied).recovered,true);assert.equal(save(denied,{},{}),false);});
