import {test,expect,openGame,begin,snapshot,until,seedStorage,savedRide,APP_KEY,LEGACY_KEY,RECOVERY_KEY,DEFAULT_SEED,districtInfo,chunkFeatures,budget,canonical} from './helpers.js';
test('legacy migration preserves original bytes and converts travelled progress to endless v2',async({context,page})=>{
  const legacy=JSON.stringify({version:1,settings:{volume:.2,sound:false},checkpoint:{distance:25,totalDistance:8123}});await seedStorage(context,{[LEGACY_KEY]:legacy});await openGame(page);let s=await snapshot(page);expect(s.distance).toBe(8123);expect(s.totalDistance).toBe(8123);expect(s.routeSeed).toBe(DEFAULT_SEED);await begin(page);await page.locator('#pause').click();const records=await page.evaluate(({a,l,r})=>({legacy:localStorage.getItem(l),recovery:localStorage.getItem(r),primary:JSON.parse(localStorage.getItem(a))}),{a:APP_KEY,l:LEGACY_KEY,r:RECOVERY_KEY});expect(records.legacy).toBe(legacy);expect(records.recovery).toBe(legacy);expect(records.primary.version).toBe(2);expect(records.primary.checkpoint.distance).toBeGreaterThanOrEqual(8123);
});
test('version2 route seed and absolute progress survive reload',async({context,page})=>{
  // Start 0.25m before the join: this checks continuity, not CPU-rendered startup throughput.
  await seedStorage(context,{[APP_KEY]:savedRide(100000039.75,12345678)});await openGame(page);expect((await snapshot(page)).routeSeed).toBe(12345678);budget((await snapshot(page)).graphics);await begin(page);await until(page,s=>s.distance>100000040,'Cross a far floating-origin boundary');let s=await snapshot(page);expect(s.graphics.origin.distance).toBe(100000040);canonical(s.graphics);await page.locator('#pause').click();const distance=(await snapshot(page)).distance;await page.reload();await until(page,s=>s.mode==='ready','Saved ride reloads ready');s=await snapshot(page);expect(s.distance).toBe(distance);expect(s.routeSeed).toBe(12345678);budget(s.graphics);
});
test('crossing2400m continues forward without resetting the road',async({context,page})=>{
  // Start 0.25m before the old join and still require actual travel beyond 2401m.
  await seedStorage(context,{[APP_KEY]:savedRide(2399.75)});await openGame(page);await begin(page);await until(page,s=>s.distance>2401,'Distance crosses2400 without wrapping');expect((await snapshot(page)).totalDistance).toBeGreaterThan(2401);budget((await snapshot(page)).graphics);
});
for(const [label,raw,readOnly]of[['future',JSON.stringify({version:99,sentinel:'preserve-future'}),true],['corrupt','{preserve-corrupt',false]])test(`${label} saved bytes are not destroyed`,async({context,page})=>{
  await seedStorage(context,{[APP_KEY]:raw});await openGame(page);await begin(page);await page.locator('#pause').click();const s=await snapshot(page);expect(s.save.readOnly).toBe(readOnly);const records=await page.evaluate(({a,r})=>({raw:localStorage.getItem(a),recovery:localStorage.getItem(r)}),{a:APP_KEY,r:RECOVERY_KEY});if(readOnly)expect(records.raw).toBe(raw);else expect(records.recovery).toBe(raw);
});
test('denied local storage keeps driving in memory without a write',async({context,page})=>{
  await context.addInitScript(()=>{Storage.prototype.getItem=function(){throw new DOMException('Isolated storage denial','SecurityError');};Storage.prototype.setItem=function(){throw new DOMException('Isolated storage denial','SecurityError');};});await openGame(page);await begin(page);await until(page,s=>s.speed>1,'Denied storage remains playable');expect((await snapshot(page)).save.readOnly).toBe(true);await page.locator('#pause').click();
});
test('another writer changing v2 is preserved by conflict detection',async({context,page})=>{
  await seedStorage(context,{[APP_KEY]:savedRide()});await openGame(page);await begin(page);const changed=JSON.stringify(savedRide(9999,987));await page.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key:APP_KEY,raw:changed});await page.locator('#pause').click();expect((await snapshot(page)).save.reason).toBe('conflict');expect(await page.evaluate(key=>localStorage.getItem(key),APP_KEY)).toBe(changed);
});
for(let zone=0;zone<8;zone++)test(`seeded district ${zone+1} has real bounded resident geometry`,async({context,page})=>{
  const seed=DEFAULT_SEED,district=districtInfo(zone*800+300,seed);let selected;
  for(let chunk=zone*20+7;chunk<zone*20+19;chunk++){const feature=chunkFeatures(chunk,seed);if(feature.landmark!=='none'&&feature.landmark!=='fountain'&&feature.districtIndex===district.index){selected={chunk,feature};break;}}
  expect(selected,'A representative seeded landmark must exist').toBeTruthy();await seedStorage(context,{[APP_KEY]:savedRide(selected.chunk*40-32,seed)});await openGame(page);const s=await snapshot(page);expect(s.district).toBe(district.name);const resident=s.graphics.residentLandmarks.find(x=>x.id===`${seed}:${selected.chunk}`);expect(resident).toBeTruthy();expect(resident.kind).toBe(selected.feature.landmark);expect(resident.radius).toBeGreaterThan(0);for(const value of Object.values(resident.anchor))expect(Number.isFinite(value)).toBe(true);budget(s.graphics);canonical(s.graphics);
});
