import './style.css';
import { createState, step, DISTRICTS, districtAt } from './simulation.js';
import { load, save, saveStatus } from './settings.js';
import { CHUNK_LENGTH, originFor, districtInfo, chunkFeatures } from './world.js';
import { RideAudio } from './audio.js';
import { CityScene } from './scene.js';
const $ = (id) => document.getElementById(id);
let storage; try { storage = window.localStorage; } catch { storage = { getItem() { throw new Error('Unavailable'); }, setItem() { throw new Error('Unavailable'); } }; }
const stored = load(storage);
const settings = { ...stored.settings };
if (!stored.hasReducedMotion) settings.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
function newRideSeed(previousSeed) { const value = new Uint32Array(1); try { crypto.getRandomValues(value); } catch { value[0] = Math.floor(Math.random() * 0x100000000); } return value[0]===previousSeed?(value[0]+0x9e3779b9)>>>0:value[0]; }
let state = createState(stored.found ? stored.checkpoint : { ...stored.checkpoint, routeSeed: newRideSeed() }), scene, raf = 0, previous = 0, accumulator = 0, saveElapsed = 0, toastTimer;
const audio = new RideAudio(), keys = new Set(), holds = new Map();
let settingsWasRiding = false, lastDistrict = districtAt(state.distance, state.routeSeed), hudHidden = false;
const status = (message) => { $('status').textContent = message; $('status').classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('status').classList.remove('visible'), 3800); };
function clearInput() { keys.clear(); holds.clear(); }
function persist() { const ok = save(storage, settings, state); if (!ok && !persist.warned) { persist.warned = true; const reason=saveStatus(storage).reason; status(reason==='unsupported'?'A newer saved ride is preserved. This session cannot overwrite it.':reason==='conflict'?'Another tab changed the saved ride. This session will not overwrite it.':'Saved data is preserved, but this session cannot save. Your ride still works.'); } }
function failure(message) { pause(false); $('error').hidden = false; $('error').textContent = message; $('welcome').hidden = true; $('pause-overlay').hidden = true; }
try { scene = new CityScene($('world'), settings, failure); scene.render(state); }
catch (error) { failure('VelveTires needs WebGL 2 graphics. Try a current Chrome, Edge, or Firefox browser with graphics acceleration enabled. Your browser could not start the city.'); console.error('Graphics initialization failed:', error.message); }
async function activateAudio() { if (!settings.sound) return; try { if (!await audio.start()) status('Audio is unavailable in this browser. Enjoy a quiet ride.'); } catch { status('Audio could not start. Your ride can continue silently.'); } finally { if (state.mode !== 'riding' || document.hidden || !settings.sound) await audio.suspend(); } }
function updateHUD() {
  $('speed').textContent = String(Math.round(state.speed * 3.6));
  $('needle').style.transform = `rotate(${140 + state.speed / 25 * 260}deg)`;
  $('district').textContent = DISTRICTS[districtAt(state.distance, state.routeSeed)];
  $('journey').textContent = `${(state.totalDistance / 1000).toFixed(2)} km wandered`;
  $('auto').setAttribute('aria-pressed',String(state.autodrive)); $('auto').querySelector('span').textContent=state.autodrive?'On':'Off';
  $('rest').setAttribute('aria-pressed',String(state.resting)); $('rest').textContent=state.resting?'Leave the Overlook':'Scenic Rest';
  $('mute').textContent=settings.sound?'Sound On':'Sound Off'; $('mute').setAttribute('aria-pressed',String(!settings.sound));
  $('game').dataset.mode=state.mode; $('game').dataset.autodrive=String(state.autodrive);
  if(!settings.reducedMotion && state.mode==='riding') $('cockpit').style.rotate=`${-state.steer * 2.5}deg`; else $('cockpit').style.rotate='0deg';
}
function input() { const active=new Set([...keys,...holds.values()]); return { steer:(active.has('right')?1:0)-(active.has('left')?1:0), accelerate:active.has('accelerate'), brake:active.has('brake') }; }
function frame(time) {
  raf=0;if(state.mode!=='riding'||document.hidden)return;
  const dt=previous?Math.min(Math.max((time-previous)/1000,0),.15):0;previous=time;accumulator+=dt;
  let iterations=0;while(accumulator>=1/60&&iterations<9){state=step(state,input(),1/60);accumulator-=1/60;iterations++;}
  saveElapsed+=dt;if(saveElapsed>=10){persist();saveElapsed=0;}
  const district=districtAt(state.distance,state.routeSeed);if(district!==lastDistrict){lastDistrict=district;status(`Now entering ${DISTRICTS[district]}. Take your time.`);}
  scene?.render(state);audio.update(state.speed,settings,true);updateHUD();raf=requestAnimationFrame(frame);
}
function resume() {
  if(!scene || scene.lost || document.hidden)return;
  clearInput();state={...state,mode:'riding'};$('welcome').hidden=true;$('pause-overlay').hidden=true;previous=0;accumulator=0;
  activateAudio().then(()=>{if(state.mode==='riding'&&!document.hidden)audio.update(state.speed,settings,true);else audio.suspend();});
  updateHUD();if(!raf)raf=requestAnimationFrame(frame);
}
function pause(show=true) {
  clearInput();if(raf){cancelAnimationFrame(raf);raf=0;}previous=0;accumulator=0;
  if(state.mode==='riding')state={...state,mode:'paused'};
  audio.suspend();persist();updateHUD();
  if(show && state.mode==='paused' && !$('settings').open){$('pause-overlay').hidden=false;$('resume').focus();}
}
function togglePause(){if(state.mode==='riding')pause();else if(state.mode==='paused')resume();}
function toggleAuto(){state={...state,autodrive:!state.autodrive,resting:false};updateHUD();status(state.autodrive?'Autodrive on. Enjoy the view.':'Your handlebars. Hold W or ↑ to accelerate.');}
function toggleRest(){state={...state,resting:!state.resting};clearInput();updateHUD();status(state.resting?'Pulling gently toward the overlook. Stay as long as you like.':'Back to the road.');}
function toggleSound(){settings.sound=!settings.sound;if(settings.sound&&state.mode==='riding')activateAudio();audio.update(state.speed,settings,state.mode==='riding');syncSettings();persist();updateHUD();}
function syncSettings(){ $('sound').checked=settings.sound;$('volume').value=String(settings.volume*100);$('motion').checked=settings.reducedMotion;$('quality').value=settings.quality;$('glow').value=String(settings.glow*100); }
$('begin').addEventListener('click',resume);$('resume').addEventListener('click',resume);$('pause').addEventListener('click',togglePause);$('auto').addEventListener('click',toggleAuto);$('rest').addEventListener('click',toggleRest);$('mute').addEventListener('click',toggleSound);
$('restart').addEventListener('click',()=>{state=createState({routeSeed:newRideSeed(state.routeSeed)});lastDistrict=districtAt(state.distance,state.routeSeed);persist();resume();});
$('settings-open').addEventListener('click',()=>{settingsWasRiding=state.mode==='riding';pause(false);syncSettings();$('settings').showModal();});
$('settings').addEventListener('close',()=>{persist();if(settingsWasRiding)resume();else if(state.mode==='paused'){$('pause-overlay').hidden=false;$('resume').focus();}else scene?.render(state);settingsWasRiding=false;});
for(const id of ['sound','volume','motion','quality','glow'])$(id).addEventListener('input',()=>{settings.sound=$('sound').checked;settings.volume=Number($('volume').value)/100;settings.reducedMotion=$('motion').checked;settings.quality=$('quality').value;settings.glow=Number($('glow').value)/100;scene?.configure({...settings});scene?.render(state);updateHUD();persist();});
$('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('game').requestFullscreen();}catch{status('Fullscreen is unavailable here. The ride still fits your window.');}});
function toggleHUD(){hudHidden=!hudHidden;$('game').classList.toggle('hud-hidden',hudHidden);$('show-hud').hidden=!hudHidden;if(hudHidden)$('show-hud').focus();}
$('hud').addEventListener('click',toggleHUD);$('show-hud').addEventListener('click',toggleHUD);
const mapping={KeyW:'accelerate',ArrowUp:'accelerate',KeyS:'brake',ArrowDown:'brake',Space:'brake',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'};
window.addEventListener('keydown',(event)=>{
  if($('settings').open || /INPUT|SELECT|TEXTAREA/.test(event.target.tagName))return;
  if(event.target.tagName==='BUTTON' && ['Space','Enter'].includes(event.code))return;
  if(mapping[event.code]){event.preventDefault();if(state.mode==='riding'){keys.add(mapping[event.code]);if(mapping[event.code]==='accelerate')state={...state,autodrive:false,resting:false};}return;}
  if(event.repeat)return;
  if(event.code==='KeyP'||event.code==='Escape'){event.preventDefault();togglePause();}
  else if(event.code==='KeyC')toggleAuto();else if(event.code==='KeyR')toggleRest();else if(event.code==='KeyM')toggleSound();else if(event.code==='KeyH')toggleHUD();
});
window.addEventListener('keyup',(event)=>{if(mapping[event.code])keys.delete(mapping[event.code]);});
for(const button of document.querySelectorAll('[data-hold]')){
  button.addEventListener('pointerdown',(event)=>{event.preventDefault();if(state.mode!=='riding')return;button.setPointerCapture(event.pointerId);holds.set(event.pointerId,button.dataset.hold);if(button.dataset.hold==='accelerate')state={...state,autodrive:false,resting:false};});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,(event)=>holds.delete(event.pointerId));
}
window.addEventListener('blur',()=>{if(state.mode==='riding')pause();else clearInput();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
window.addEventListener('pagehide',(event)=>{pause(false);if(!event.persisted){audio.dispose();scene?.dispose();}});
window.addEventListener('beforeunload',persist);
Object.defineProperty(window,'velvetires',{get:()=>Object.freeze({mode:state.mode,speed:state.speed,distance:state.distance,totalDistance:state.totalDistance,routeSeed:state.routeSeed,world:Object.freeze({...originFor(state.distance,state.routeSeed),district:Object.freeze(districtInfo(state.distance,state.routeSeed)),features:Object.freeze(chunkFeatures(Math.floor(state.distance/CHUNK_LENGTH),state.routeSeed))}),save:saveStatus(storage),lateral:state.lateral,autodrive:state.autodrive,resting:state.resting,district:DISTRICTS[districtAt(state.distance, state.routeSeed)],reducedMotion:settings.reducedMotion,sound:settings.sound,audioState:audio.context?.state||'uninitialized',heldInputs:keys.size+holds.size,graphics:scene?.diagnostics()||null}),configurable:false});
syncSettings();updateHUD();if(stored.reason==='unsupported')status('A newer saved ride is preserved. You can ride, but this session cannot save.');else if(stored.readOnly)status('Saved data is preserved. This session cannot save; check browser storage or close older game tabs.');else if(stored.migrated)status('Your saved settings and travelled distance now continue on an endless road.');else if(stored.recovered)status('The unreadable save was preserved. A fresh, safe ride is ready.');
