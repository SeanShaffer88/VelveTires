import {test,expect} from '@playwright/test';
import {openGame,begin,snapshot,until} from './helpers.js';
// Deliberate faults are isolated from the clean-console acceptance fixture and explicitly labelled.
test('injected WebGL startup failure shows recovery guidance',async({context,page},testInfo)=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));const consoleErrors=[];page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text());});
  await context.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/i.test(type)?null:get.call(this,type,...args);};});await page.goto('/');await expect(page.locator('#error')).toContainText('WebGL');expect(errors).toEqual([]);expect(consoleErrors.length).toBeGreaterThan(0);for(const message of consoleErrors)expect(message).toMatch(/WebGL|Graphics initialization failed/i);await testInfo.attach('expected-webgl-fault',{body:JSON.stringify(consoleErrors),contentType:'application/json'});
});
test('injected audio initialization failure keeps the ride playable and silent',async({context,page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await context.addInitScript(()=>{const unavailable=class{constructor(){throw new Error('Isolated audio initialization failure');}};window.AudioContext=unavailable;window.webkitAudioContext=unavailable;});await openGame(page);await begin(page);await until(page,s=>s.speed>1,'Audio failure does not stop driving');expect((await snapshot(page)).music.voices).toBe(0);expect(errors).toEqual([]);await page.locator('#pause').click();expect((await snapshot(page)).mode).toBe('paused');
});
for(const damage of ['lost','disposed'])test(`synthetic cached restore with ${damage} graphics requires reload`,async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await openGame(page);await begin(page);
  if(damage==='lost'){await page.evaluate(()=>{const extension=document.querySelector('#world canvas').getContext('webgl2').getExtension('WEBGL_lose_context');if(!extension)throw new Error('The owned WebGL-loss fault extension is required.');extension.loseContext();});await expect(page.locator('#error')).toBeVisible();}
  else await page.evaluate(()=>dispatchEvent(new PageTransitionEvent('pagehide',{persisted:false})));
  await page.evaluate(()=>dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));await expect(page.locator('#error')).toContainText('Reload');const before=await snapshot(page);await page.keyboard.press('KeyP');await page.waitForTimeout(120);const after=await snapshot(page);expect(after.mode).toBe('paused');expect(after.graphics.frames).toBe(before.graphics.frames);expect(await page.locator('#world canvas').count()).toBe(damage==='lost'?1:0);expect(errors).toEqual([]);
});
