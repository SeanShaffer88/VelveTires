import './style.css';
import { createState, step, DISTRICTS, districtAt } from './simulation.js';
import { load, save, saveStatus } from './settings.js';
import { CHUNK_LENGTH, originFor, districtInfo, chunkFeatures } from './world.js';
import { RideAudio } from './audio.js';
import { JourneyDirector } from './journey.js';
import { weatherAt, stepLook } from './experience.js';
import { PostcardJournal, postcardSketch } from './journal.js';
import { CityScene } from './scene.js';
import { browserReturnPlan } from './browser-return.js';
const $ = (id) => document.getElementById(id);
let storage; try { storage = window.localStorage; } catch { storage = { getItem() { throw new Error('Unavailable'); }, setItem() { throw new Error('Unavailable'); } }; }
const stored = load(storage);
const settings = { ...stored.settings };
if (!stored.hasReducedMotion) settings.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
function newRideSeed(previousSeed) { const value = new Uint32Array(1); try { crypto.getRandomValues(value); } catch { value[0] = Math.floor(Math.random() * 0x100000000); } return value[0]===previousSeed?(value[0]+0x9e3779b9)>>>0:value[0]; }
let state = createState(stored.found ? stored.checkpoint : { ...stored.checkpoint, routeSeed: newRideSeed() }), scene, raf = 0, previous = 0, accumulator = 0, saveElapsed = 0, toastTimer;
const director = new JourneyDirector(), journal = new PostcardJournal(storage);
let lookActive=false, look={yaw:0,pitch:0}, lookDelta={yaw:0,pitch:0}, lookPointer=null, frameView;
const lookKeys=new Set();
let toolsPriorMode='ready', toolsWasRiding=false, photoURL=null, photoToken=0, photoBusy=false;
let browserReturn='none';
function viewSnapshot(dt=0) {
  const allowed=lookActive&&state.autodrive&&!settings.reducedMotion;
  if(!state.autodrive||settings.reducedMotion)lookActive=false;
  look=stepLook(look,{yaw:(lookKeys.has('KeyL')?1:0)-(lookKeys.has('KeyJ')?1:0),pitch:(lookKeys.has('KeyI')?1:0)-(lookKeys.has('KeyK')?1:0),deltaYaw:lookDelta.yaw,deltaPitch:lookDelta.pitch},dt,allowed);
  lookDelta={yaw:0,pitch:0};
  const journey=director.sample(state.distance,state.routeSeed,state.resting),weather=weatherAt(state.distance,state.routeSeed,journal.preferences.weatherMode);
  return {...state,journey,weather,look:{...look}};
}
function audioProfile(){return frameView?{...frameView.journey,weather:frameView.weather}:undefined;}
function renderCurrent(dt=0){frameView=viewSnapshot(dt);scene?.render(frameView);if(state.mode==='riding'&&!document.hidden&&scene?.getLandmarks&&journal.recordNearby(scene.getLandmarks(),state.distance,state.routeSeed))$('journal-count').textContent=String(journal.cards.length);}
function centerLook(disable=false){look={yaw:0,pitch:0};lookDelta={yaw:0,pitch:0};lookKeys.clear();if(disable)lookActive=false;}

const audio = new RideAudio(), keys = new Set(), holds = new Map();
let settingsWasRiding = false, lastDistrict = districtAt(state.distance, state.routeSeed), hudHidden = false;
const status = (message) => { $('status').textContent = message; $('status').classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('status').classList.remove('visible'), 3800); };
function clearInput() { keys.clear(); holds.clear();lookKeys.clear();lookDelta={yaw:0,pitch:0};const canvas=$('world').querySelector('canvas');if(lookPointer&&canvas){try{canvas.releasePointerCapture(lookPointer.id);}catch{}}lookPointer=null; }
function persist() { const ok = save(storage, settings, state); if (!ok && !persist.warned) { persist.warned = true; const reason=saveStatus(storage).reason; status(reason==='unsupported'?'A newer saved ride is preserved. This session cannot overwrite it.':reason==='conflict'?'Another tab changed the saved ride. This session will not overwrite it.':'Saved data is preserved, but this session cannot save. Your ride still works.'); } }
function failure(message) { pause(false); $('error').hidden = false; $('error').textContent = message; $('welcome').hidden = true; $('pause-overlay').hidden = true; }
try { scene = new CityScene($('world'), settings, failure); renderCurrent(); }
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
  syncTools();
}
function input() { const active=new Set([...keys,...holds.values()]); return { steer:(active.has('right')?1:0)-(active.has('left')?1:0), accelerate:active.has('accelerate'), brake:active.has('brake') }; }
function frame(time) {
  raf=0;if(state.mode!=='riding'||document.hidden)return;
  const dt=previous?Math.min(Math.max((time-previous)/1000,0),.15):0;previous=time;accumulator+=dt;
  let iterations=0;while(accumulator>=1/60&&iterations<9){state=step(state,input(),1/60);accumulator-=1/60;iterations++;}
  saveElapsed+=dt;if(saveElapsed>=10){persist();saveElapsed=0;}
  const district=districtAt(state.distance,state.routeSeed);if(district!==lastDistrict){lastDistrict=district;status(`Now entering ${DISTRICTS[district]}. Take your time.`);}
  renderCurrent(dt);audio.update(state.speed,settings,true,audioProfile());updateHUD();raf=requestAnimationFrame(frame);
}
function resume() {
  if(!scene || scene.lost || scene.disposed || document.hidden || browserReturn!=='none')return;
  clearInput();state={...state,mode:'riding'};$('welcome').hidden=true;$('pause-overlay').hidden=true;previous=0;accumulator=0;
  activateAudio().then(()=>{if(state.mode==='riding'&&!document.hidden)audio.update(state.speed,settings,true,audioProfile());else audio.suspend();});
  updateHUD();if(!raf)raf=requestAnimationFrame(frame);
}
function pause(show=true) {
  clearInput();if(raf){cancelAnimationFrame(raf);raf=0;}previous=0;accumulator=0;
  if(state.mode==='riding')state={...state,mode:'paused'};
  audio.suspend();persist();updateHUD();
  if(show && state.mode==='paused' && !$('settings').open && !$('ride-tools').open){$('pause-overlay').hidden=false;$('resume').focus();}
}
function togglePause(){if(state.mode==='riding')pause();else if(state.mode==='paused')resume();}
function toggleAuto(){state={...state,autodrive:!state.autodrive,resting:false};if(!state.autodrive)centerLook(true);if(state.mode!=='riding')renderCurrent();updateHUD();status(state.autodrive?'Autodrive on. Enjoy the view.':'Your handlebars. Hold W or ↑ to accelerate.');}
function toggleRest(){state={...state,resting:!state.resting};clearInput();updateHUD();status(state.resting?'Pulling gently toward the overlook. Stay as long as you like.':'Back to the road.');}
function toggleSound(){settings.sound=!settings.sound;if(settings.sound&&state.mode==='riding')activateAudio();audio.update(state.speed,settings,state.mode==='riding',audioProfile());syncSettings();persist();updateHUD();}
function syncSettings(){ $('sound').checked=settings.sound;$('volume').value=String(settings.volume*100);$('motion').checked=settings.reducedMotion;$('quality').value=settings.quality;$('glow').value=String(settings.glow*100); }
$('begin').addEventListener('click',resume);$('resume').addEventListener('click',resume);$('pause').addEventListener('click',togglePause);$('auto').addEventListener('click',toggleAuto);$('rest').addEventListener('click',toggleRest);$('mute').addEventListener('click',toggleSound);
$('restart').addEventListener('click',()=>{centerLook(true);clearPhoto();state=createState({routeSeed:newRideSeed(state.routeSeed)});lastDistrict=districtAt(state.distance,state.routeSeed);persist();resume();});
$('settings-open').addEventListener('click',()=>{settingsWasRiding=state.mode==='riding';pause(false);syncSettings();$('settings').showModal();});
$('settings').addEventListener('close',()=>{persist();if(browserReturn!=='none'){settingsWasRiding=false;reconcileBrowserReturn();return;}if(settingsWasRiding)resume();else if(state.mode==='paused'){$('pause-overlay').hidden=false;$('resume').focus();}else renderCurrent();settingsWasRiding=false;});
for(const id of ['sound','volume','motion','quality','glow'])$(id).addEventListener('input',()=>{settings.sound=$('sound').checked;settings.volume=Number($('volume').value)/100;settings.reducedMotion=$('motion').checked;settings.quality=$('quality').value;settings.glow=Number($('glow').value)/100;scene?.configure({...settings});renderCurrent();updateHUD();persist();});
$('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('game').requestFullscreen();}catch{status('Fullscreen is unavailable here. The ride still fits your window.');}});
function toggleHUD(){hudHidden=!hudHidden;$('game').classList.toggle('hud-hidden',hudHidden);$('show-hud').hidden=!hudHidden;if(hudHidden)$('show-hud').focus();}
$('hud').addEventListener('click',toggleHUD);$('show-hud').addEventListener('click',toggleHUD);
const mapping={KeyW:'accelerate',ArrowUp:'accelerate',KeyS:'brake',ArrowDown:'brake',Space:'brake',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'};
window.addEventListener('keydown',(event)=>{
  if(event.key==='Tab'&&!$('pause-overlay').hidden&&!$('settings').open&&!$('ride-tools').open){
    const actions=[$('resume'),$('restart')].filter(button=>!button.disabled&&button.getClientRects().length);
    if(actions.length){event.preventDefault();const current=actions.indexOf(document.activeElement),next=current<0?(event.shiftKey?actions.length-1:0):(current+(event.shiftKey?-1:1)+actions.length)%actions.length;actions[next].focus();}
    return;
  }
  if($('settings').open || $('ride-tools').open || /INPUT|SELECT|TEXTAREA/.test(event.target.tagName))return;
  if(lookActive&&state.autodrive&&!settings.reducedMotion&&state.mode==='riding'&&['KeyI','KeyJ','KeyK','KeyL'].includes(event.code)){event.preventDefault();lookKeys.add(event.code);return;}
  if(event.target.tagName==='BUTTON' && ['Space','Enter'].includes(event.code))return;
  if(mapping[event.code]){event.preventDefault();if(state.mode==='riding'){centerLook(true);keys.add(mapping[event.code]);if(mapping[event.code]==='accelerate')state={...state,autodrive:false,resting:false};}return;}
  if(event.repeat)return;
  if(event.code==='KeyP'||event.code==='Escape'){event.preventDefault();togglePause();}
  else if(event.code==='KeyC')toggleAuto();else if(event.code==='KeyR')toggleRest();else if(event.code==='KeyM')toggleSound();else if(event.code==='KeyH')toggleHUD();
});
window.addEventListener('keyup',(event)=>{if(mapping[event.code])keys.delete(mapping[event.code]);lookKeys.delete(event.code);});
for(const button of document.querySelectorAll('[data-hold]')){
  button.addEventListener('pointerdown',(event)=>{event.preventDefault();if(state.mode!=='riding')return;centerLook(true);button.setPointerCapture(event.pointerId);holds.set(event.pointerId,button.dataset.hold);if(button.dataset.hold==='accelerate')state={...state,autodrive:false,resting:false};});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,(event)=>holds.delete(event.pointerId));
}
window.addEventListener('blur',()=>{if(state.mode==='riding')pause();else clearInput();});
function reconcileBrowserReturn(){
  if(browserReturn!=='pending')return;
  const plan=browserReturnPlan({persisted:true,visible:!document.hidden,mode:state.mode,modalOpen:$('settings').open||$('ride-tools').open,graphicsAvailable:!!scene&&!scene.lost&&!scene.disposed});
  if(plan.action==='defer')return;
  state={...state,mode:plan.mode};
  if(plan.action==='error'){
    browserReturn='failed';
    if($('settings').open)$('settings').close();if($('ride-tools').open)$('ride-tools').close();
    failure('Graphics could not be restored after returning to this page. Reload the page to restore your ride.');return;
  }
  browserReturn='none';renderCurrent();updateHUD();$('welcome').hidden=plan.mode!=='ready';$('pause-overlay').hidden=!plan.showResume;
  if(plan.focus)$(plan.focus).focus();
}
function restoreCachedPage(event){
  if(!event.persisted)return;
  browserReturn='pending';settingsWasRiding=false;toolsWasRiding=false;centerLook(true);pause(false);$('pause-overlay').hidden=true;reconcileBrowserReturn();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(browserReturn==='none');else reconcileBrowserReturn();});
window.addEventListener('pageshow',restoreCachedPage);
window.addEventListener('pagehide',(event)=>{browserReturn=event.persisted?'cached':'none';settingsWasRiding=false;toolsWasRiding=false;clearPhoto();pause(false);if(!event.persisted){audio.dispose();scene?.dispose();}});
window.addEventListener('beforeunload',persist);

function syncTools(){
  const allowed=state.autodrive&&!settings.reducedMotion;
  $('look-toggle').disabled=!allowed;$('look-toggle').setAttribute('aria-pressed',String(lookActive&&allowed));$('look-toggle').textContent=lookActive&&allowed?'Look Around On':'Enable Look Around';
  for(const id of ['look-left','look-right','look-up','look-down'])$(id).disabled=!(allowed&&lookActive);
  $('look-help').textContent=allowed?'Enable, then drag the view or use I J K L while riding.':'Use Autodrive with Reduced Motion off to look around.';
  $('weather-mode').value=journal.preferences.weatherMode;$('journal-count').textContent=String(journal.cards.length);$('game').classList.toggle('looking',allowed&&lookActive);
}
function showToolsPage(name){
  for(const page of ['ride','journal']){const active=page===name;$(`tools-${page}-page`).hidden=!active;$(`tools-${page}-tab`).setAttribute('aria-selected',String(active));$(`tools-${page}-tab`).tabIndex=active?0:-1;}
  if(name==='journal')renderJournal();
}
function renderJournal(){
  const value=journal.snapshot();$('journal-status').textContent=value.readOnly?'This session’s postcards are temporary. The saved journal is preserved.':value.cards.length?'Your recent places. No completion list, no rush.':'Pass a nearby landmark to keep its original postcard sketch.';
  const fragment=document.createDocumentFragment();
  for(const card of value.cards){const figure=document.createElement('figure');figure.className='postcard';const image=document.createElement('img');image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(postcardSketch(card));image.alt=`Original sketch of ${card.kind}`;const caption=document.createElement('figcaption');caption.textContent=DISTRICTS[card.districtIndex];const detail=document.createElement('small');detail.textContent=`${card.kind.charAt(0).toUpperCase()+card.kind.slice(1)} · At ${(card.distance/1000).toFixed(2)} km`;caption.append(detail);figure.append(image,caption);fragment.append(figure);}
  $('journal-cards').replaceChildren(fragment);
}
function clearPhoto(){photoToken++;if(photoURL)URL.revokeObjectURL(photoURL);photoURL=null;$('photo-preview').hidden=true;$('photo-preview').removeAttribute('src');$('photo-download').hidden=true;$('photo-download').removeAttribute('href');$('take-photo').disabled=photoBusy;}
async function takePhoto(){
  if(photoBusy||!scene?.capturePhoto)return;
  clearPhoto();const token=photoToken;photoBusy=true;$('take-photo').disabled=true;$('photo-status').textContent='Preparing your local world photo…';
  try{const blob=await scene.capturePhoto(frameView);if(token!==photoToken||!$('ride-tools').open)return;if(!(blob instanceof Blob)||blob.type!=='image/png'||!blob.size)throw new Error('No PNG was created');photoURL=URL.createObjectURL(blob);$('photo-preview').src=photoURL;$('photo-preview').hidden=false;$('photo-download').href=photoURL;$('photo-download').download=`VelveTires-${state.routeSeed}-${Math.floor(state.distance)}.png`;$('photo-download').hidden=false;$('photo-status').textContent='Photo ready. Choose Download Photo to keep the PNG.';}
  catch{if(token===photoToken)$('photo-status').textContent='The photo could not be created. Your ride is safe; try again.';}
  finally{photoBusy=false;$('take-photo').disabled=false;}
}
$('tools-open').addEventListener('click',()=>{toolsPriorMode=state.mode;toolsWasRiding=state.mode==='riding';pause(false);$('pause-overlay').hidden=true;syncTools();showToolsPage('ride');$('photo-status').textContent='';$('ride-tools').showModal();$('tools-ride-tab').focus();});
$('ride-tools').addEventListener('close',()=>{clearPhoto();if(browserReturn!=='none'){toolsWasRiding=false;reconcileBrowserReturn();return;}if(toolsWasRiding)resume();else if(toolsPriorMode==='ready'){state={...state,mode:'ready'};renderCurrent();updateHUD();}else if(state.mode==='paused'){$('pause-overlay').hidden=false;$('resume').focus();}if(state.mode!=='paused'){const trigger=$('tools-open');if(trigger.getClientRects().length)trigger.focus();else $(state.mode==='ready'?'begin':'pause').focus();}toolsWasRiding=false;});
for(const name of ['ride','journal'])$(`tools-${name}-tab`).addEventListener('click',()=>showToolsPage(name));
for(const name of ['ride','journal'])$(`tools-${name}-tab`).addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();const target=event.key==='Home'?'ride':event.key==='End'?'journal':name==='ride'?'journal':'ride';showToolsPage(target);$(`tools-${target}-tab`).focus();}});
$('weather-mode').addEventListener('change',()=>{journal.setWeather($('weather-mode').value);renderCurrent();syncTools();});
$('look-toggle').addEventListener('click',()=>{if(state.autodrive&&!settings.reducedMotion){lookActive=!lookActive;centerLook();renderCurrent();syncTools();}});
for(const [id,yaw,pitch]of[['look-left',-.17,0],['look-right',.17,0],['look-up',0,.12],['look-down',0,-.12]])$(id).addEventListener('click',()=>{if(lookActive&&state.autodrive&&!settings.reducedMotion){lookDelta.yaw+=yaw;lookDelta.pitch+=pitch;renderCurrent();syncTools();}});
$('look-center').addEventListener('click',()=>{centerLook();renderCurrent();syncTools();});$('take-photo').addEventListener('click',takePhoto);
const viewCanvas=$('world').querySelector('canvas');
if(viewCanvas){viewCanvas.addEventListener('pointerdown',event=>{if(!lookActive||!state.autodrive||settings.reducedMotion||state.mode!=='riding')return;event.preventDefault();viewCanvas.setPointerCapture(event.pointerId);lookPointer={id:event.pointerId,x:event.clientX,y:event.clientY};});viewCanvas.addEventListener('pointermove',event=>{if(!lookPointer||lookPointer.id!==event.pointerId)return;lookDelta.yaw+=(event.clientX-lookPointer.x)*.003;lookDelta.pitch-=(event.clientY-lookPointer.y)*.003;lookPointer.x=event.clientX;lookPointer.y=event.clientY;});for(const type of['pointerup','pointercancel','lostpointercapture'])viewCanvas.addEventListener(type,event=>{if(lookPointer?.id===event.pointerId)lookPointer=null;});}
Object.defineProperty(window,'velvetires',{get:()=>Object.freeze({mode:state.mode,speed:state.speed,distance:state.distance,totalDistance:state.totalDistance,routeSeed:state.routeSeed,world:Object.freeze({...originFor(state.distance,state.routeSeed),district:Object.freeze(districtInfo(state.distance,state.routeSeed)),features:Object.freeze(chunkFeatures(Math.floor(state.distance/CHUNK_LENGTH),state.routeSeed))}),save:saveStatus(storage),journey:frameView?.journey,music:audio.diagnostics(),lateral:state.lateral,autodrive:state.autodrive,resting:state.resting,district:DISTRICTS[districtAt(state.distance, state.routeSeed)],reducedMotion:settings.reducedMotion,sound:settings.sound,audioState:audio.context?.state||'uninitialized',heldInputs:keys.size+holds.size,experience:{weatherMode:journal.preferences.weatherMode,weather:frameView?.weather,look:{...look},lookActive,photo:{busy:photoBusy,ready:!!photoURL},journal:journal.snapshot(),toolsOpen:$('ride-tools').open},graphics:scene?.diagnostics()||null}),configurable:false});
syncSettings();updateHUD();if(stored.reason==='unsupported')status('A newer saved ride is preserved. You can ride, but this session cannot save.');else if(stored.readOnly)status('Saved data is preserved. This session cannot save; check browser storage or close older game tabs.');else if(stored.migrated)status('Your saved settings and travelled distance now continue on an endless road.');else if(stored.recovered)status('The unreadable save was preserved. A fresh, safe ride is ready.');
