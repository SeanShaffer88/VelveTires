import test from 'node:test';
import assert from 'node:assert/strict';
import { RideAudio } from '../src/audio.js';
import { pacingAt } from '../src/journey.js';
class Parameter {
  constructor(){this.value=0;this.calls=[];}
  cancelScheduledValues(t){this.calls=[];}
  cancelAndHoldAtTime(t){this.calls=[];}
  setValueAtTime(v,t){assert.ok(Number.isFinite(v));this.value=v;this.calls.push(['set',v,t]);}
  setTargetAtTime(v,t,c){assert.ok(Number.isFinite(v));this.calls.push(['target',v,t,c]);}
  linearRampToValueAtTime(v,t){assert.ok(Number.isFinite(v));this.calls.push(['linear',v,t]);}
  exponentialRampToValueAtTime(v,t){assert.ok(v>0);this.calls.push(['exp',v,t]);}
}
class Node {constructor(){this.gain=new Parameter();this.frequency=new Parameter();this.started=0;this.stopped=0;}connect(n){return n;}start(){this.started++;}stop(){this.stopped++;}disconnect(){}}
class Context {
  constructor(){this.state='suspended';this.currentTime=0;this.sampleRate=100;this.destination={};this.oscillators=[];}
  createGain(){return new Node();}createOscillator(){const n=new Node();this.oscillators.push(n);return n;}
  createBuffer(n,size){return{getChannelData:()=>new Float32Array(size)};}createBufferSource(){return new Node();}createBiquadFilter(){return new Node();}
  async resume(){this.state='running';}async suspend(){this.state='suspended';}async close(){this.state='closed';}
}

test('adaptive voices remain bounded through long updates and repeated starts', async () => {
  globalThis.window={AudioContext:Context};const audio=new RideAudio();assert.equal(await audio.start(),true);const ctx=audio.context;
  assert.equal(audio.nodes.length,11);await audio.start();assert.equal(audio.nodes.length,11);
  for(let i=0;i<3000;i++){ctx.currentTime=i*.12;audio.update(14,{sound:true,volume:.35},true,pacingAt(i*20,4));}
  assert.ok(audio.note>2);assert.equal(audio.nodes.length,11);assert.ok(audio.pad.every(v=>v.level.gain.calls.length<=1));
  await audio.suspend();assert.equal(ctx.state,'suspended');assert.equal(audio.master.gain.value,0);
  await audio.start();audio.update(0,{sound:false,volume:1},true,pacingAt(2000));await Promise.resolve();assert.equal(ctx.state,'suspended');
  audio.dispose();audio.dispose();assert.equal(ctx.state,'closed');assert.equal(audio.nodes.length,0);
});

test('pause racing asynchronous startup cannot leave music running', async () => {
  let release;class Slow extends Context{resume(){return new Promise(r=>{release=()=>{this.state='running';r();};});}}
  globalThis.window={AudioContext:Slow};const audio=new RideAudio();const pending=audio.start();await audio.suspend();release();assert.equal(await pending,false);assert.equal(audio.context.state,'suspended');audio.dispose();
});

test('failed partial audio setup is recoverable and safe to update/dispose', async () => {
  class Broken extends Context{createOscillator(){throw new Error('synthetic device refusal');}}
  globalThis.window={AudioContext:Broken};const audio=new RideAudio();assert.equal(await audio.start(),false);assert.equal(audio.context,null);
  assert.doesNotThrow(()=>audio.update(8,{sound:true,volume:.2},true,pacingAt(100)));
  globalThis.window={AudioContext:Context};assert.equal(await audio.start(),true);audio.dispose();
});

test('weather reuses the existing wind source and preserves the three-argument audio fallback', async () => {
  globalThis.window={AudioContext:Context};const audio=new RideAudio();await audio.start();const ctx=audio.context;
  audio.update(0,{sound:true,volume:.35},true);assert.equal(audio.nodes.length,11);
  ctx.currentTime=1;audio.update(0,{sound:true,volume:.35},true,{...pacingAt(100),weather:{clear:0,rain:1,fog:0,snow:0}});
  assert.ok(audio.wind.gain.calls.some(call=>call[0]==='target'&&call[1]>.08));assert.equal(audio.nodes.length,11);
  ctx.currentTime=2;audio.update(0,{sound:true,volume:.35},true,{...pacingAt(100),weather:{clear:0,rain:0,fog:1,snow:0}});
  assert.ok(audio.weatherFilter.frequency.calls.some(call=>call[0]==='target'&&call[1]<900));audio.dispose();
});
