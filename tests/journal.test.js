import test from 'node:test';
import assert from 'node:assert/strict';
import { PostcardJournal, JOURNAL_KEY, MAX_CARDS, MAX_JOURNAL_BYTES, postcardSketch } from '../src/journal.js';
const fake=(raw=null)=>{const values=new Map(raw===null?[]:[[JOURNAL_KEY,raw]]);return{values,getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)}};
const landmark=(chunk,seed=0)=>({id:`${seed}:${chunk}`,routeSeed:seed,chunk,kind:'clocktower',districtIndex:4,variant:12,distance:chunk*40+23,anchor:{x:0,y:30,z:-23},radius:7});
test('journal records actual nearby resident metadata once and persists seeded sketches',()=>{
 const storage=fake(),journal=new PostcardJournal(storage),record=landmark(4);
 assert.equal(journal.recordNearby([record],record.distance+70,0),1);assert.equal(journal.recordNearby([record],record.distance,0),0);
 assert.equal(journal.recordNearby([landmark(9)],record.distance,0),0);assert.equal(journal.snapshot().cards[0].id,'0:4');
 const reload=new PostcardJournal(storage);assert.deepEqual(reload.snapshot().cards,journal.snapshot().cards);assert.ok(!('anchor'in reload.snapshot().cards[0]));
 assert.equal(postcardSketch(journal.cards[0]),postcardSketch(journal.cards[0]));assert.ok(postcardSketch(journal.cards[0]).startsWith('<svg'));assert.ok(!postcardSketch(journal.cards[0]).includes('<script'));
});
test('journal ignores negative prehistory wrong seed and malformed descriptors',()=>{
 const journal=new PostcardJournal(fake());assert.equal(journal.recordNearby([landmark(-1),{...landmark(0),kind:'<script>'},{...landmark(0),id:'bad'},landmark(0,3)],0,0),0);assert.equal(journal.cards.length,0);
 assert.equal(journal.recordNearby([landmark(5)],100000,0),0);
});
test('retention keeps only the recent 96 and new ride seeds retain earlier cards',()=>{
 const journal=new PostcardJournal(fake());for(let chunk=0;chunk<MAX_CARDS+5;chunk++){const record=landmark(chunk);journal.recordNearby([record],record.distance,0);}
 assert.equal(journal.cards.length,MAX_CARDS);assert.equal(journal.cards[0].chunk,MAX_CARDS+4);assert.equal(journal.cards.at(-1).chunk,5);
 const record=landmark(0,42);assert.equal(journal.recordNearby([record],record.distance,42),1);assert.equal(journal.cards.length,MAX_CARDS);assert.ok(journal.cards.some(card=>card.routeSeed===0));
});
test('weather preferences persist separately and unsupported input is rejected',()=>{
 const storage=fake(),journal=new PostcardJournal(storage);storage.setItem('velvetires.v2','world checkpoint untouched');
 assert.equal(journal.setWeather('snow'),true);assert.equal(new PostcardJournal(storage).preferences.weatherMode,'snow');assert.equal(journal.setWeather('storm'),false);assert.equal(storage.getItem('velvetires.v2'),'world checkpoint untouched');
});
test('future malformed oversized and invalid journals stay untouched while memory remains usable',()=>{
 for(const raw of [JSON.stringify({version:9}),'{broken','x'.repeat(MAX_JOURNAL_BYTES+1),JSON.stringify({version:1,preferences:{weatherMode:'auto'},cards:[{id:'bad'}]})]){
  const storage=fake(raw),journal=new PostcardJournal(storage);assert.equal(journal.readOnly,true);const record=landmark(0);assert.equal(journal.recordNearby([record],record.distance,0),1);assert.equal(journal.setWeather('rain'),true);assert.equal(storage.getItem(JOURNAL_KEY),raw);assert.equal(journal.cards.length,1);
 }
});
test('journal detects other-tab changes and denied/full storage without destructive replacement',()=>{
 const storage=fake(),journal=new PostcardJournal(storage);const other=JSON.stringify({version:1,preferences:{weatherMode:'fog'},cards:[]});storage.setItem(JOURNAL_KEY,other);journal.setWeather('rain');assert.equal(journal.reason,'conflict');assert.equal(storage.getItem(JOURNAL_KEY),other);
 const denied={getItem(){throw Error('Denied')},setItem(){throw Error('Denied')}};const memory=new PostcardJournal(denied);assert.equal(memory.readOnly,true);const record=landmark(0);assert.equal(memory.recordNearby([record],record.distance,0),1);
 const full=fake();full.setItem=()=>{throw Error('Quota')};const transient=new PostcardJournal(full);transient.setWeather('snow');assert.equal(transient.readOnly,true);assert.equal(transient.preferences.weatherMode,'snow');assert.equal(full.getItem(JOURNAL_KEY),null);
});
