import {test,expect,openGame,begin,snapshot,until,frozen,confirmCachedReturn,closeDialog} from './helpers.js';
// These cases deliberately use no routing, tracing, screenshots-before-return, or CDP sessions.
for(const kind of ['ready','riding','paused','settings-riding','settings-ready','tools-riding','tools-ready','hidden-hud','held-input'])test(`actual BFCache return: ${kind} stays safe until explicit resume`,async({context,page},testInfo)=>{
  await context.addInitScript(()=>{window.__historyAudit={documentID:Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'),events:[]};for(const name of['pageshow','pagehide'])addEventListener(name,event=>window.__historyAudit.events.push({name,persisted:event.persisted}));});
  await openGame(page);const ready=kind==='ready'||kind.endsWith('-ready');if(!ready)await begin(page);if(kind==='paused')await page.locator('#pause').click();if(kind.startsWith('settings'))await page.locator('#settings-open').click();if(kind.startsWith('tools'))await page.locator('#tools-open').click();if(kind==='hidden-hud')await page.keyboard.press('KeyH');if(kind==='held-input')await page.keyboard.down('ArrowRight');
  const before=await page.evaluate(()=>({id:window.__historyAudit.documentID,hud:document.getElementById('game').classList.contains('hud-hidden')}));const away='about:blank';
  await page.goto(away,{waitUntil:'load'});await page.goBack({waitUntil:'commit'});
  await expect.poll(()=>page.evaluate(id=>window.__historyAudit?.documentID===id&&window.__historyAudit.events.some(e=>e.name==='pageshow'&&e.persisted===true),before.id),{message:'Native Back must restore the same document with pageshow.persisted=true. A reload or unavailable BFCache must fail, not skip.'}).toBe(true);
  await confirmCachedReturn(page,before.id);await until(page,s=>s.mode===(ready?'ready':'paused'),'Cached return reconciles prior mode');const s=await frozen(page);expect(await page.locator('#game').evaluate(el=>el.classList.contains('hud-hidden'))).toBe(before.hud);expect(s.heldInputs).toBe(0);
  if(kind==='held-input')await page.keyboard.up('ArrowRight');
  if(kind.startsWith('settings')){await expect(page.locator('#settings')).toBeVisible();await closeDialog(page,'settings',()=>page.getByRole('button',{name:'Close Settings',exact:true}).click());}
  if(kind.startsWith('tools')){await expect(page.locator('#ride-tools')).toBeVisible();await closeDialog(page,'ride-tools',()=>page.getByRole('button',{name:'Close Ride Tools',exact:true}).click());}
  await until(page,s=>s.mode===(ready?'ready':'paused'),'Retained modal close must not auto-resume');await frozen(page);
  if(ready)await expect(page.locator('#welcome')).toBeVisible();else{await expect(page.locator('#resume')).toBeFocused();await page.locator('#resume').click();await until(page,s=>s.mode==='riding'&&s.speed>0,'Explicit Resume starts one ride');}
  await testInfo.attach('native-history-proof',{body:JSON.stringify(await page.evaluate(()=>window.__historyAudit),null,2),contentType:'application/json'});
});
test('synthetic hidden restore defers focus and redraw until visible',async({page})=>{
  await openGame(page);await begin(page);await page.locator('#pause').focus();await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));});await until(page,s=>s.mode==='paused','Synthetic hidden restore pauses');await expect(page.locator('#pause-overlay')).toBeHidden();await expect(page.locator('#pause')).toBeFocused();await frozen(page);await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});await expect(page.locator('#resume')).toBeFocused();await frozen(page);
});
