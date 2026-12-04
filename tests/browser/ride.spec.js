import {test,expect,openGame,begin,snapshot,until,tools,back,frozen,configure,budget,seedStorage,savedRide,APP_KEY,closeDialog} from './helpers.js';
test('manual riding, braking, autodrive, scenic rest, mute, pause and restart',async({context,page})=>{
  await seedStorage(context,{[APP_KEY]:savedRide()});await openGame(page);await begin(page);await until(page,s=>s.speed>1&&s.music.voices===11,'Autodrive and eleven original audio voices start');
  await page.locator('#world canvas').click();await page.keyboard.down('KeyW');await page.keyboard.down('ArrowRight');await until(page,s=>!s.autodrive&&s.lateral>.02,'Manual control changes lane');await page.keyboard.up('ArrowRight');await page.keyboard.up('KeyW');
  const before=(await snapshot(page)).speed;await page.keyboard.down('Space');await until(page,s=>s.speed<before*.5,'Space brakes');await page.keyboard.up('Space');await page.keyboard.press('KeyC');await until(page,s=>s.autodrive&&s.speed>2,'Autodrive resumes');
  await page.keyboard.press('KeyR');await until(page,s=>s.resting&&s.speed===0,'Scenic rest stops gently');await page.keyboard.press('KeyR');await until(page,s=>!s.resting&&s.speed>0,'Leave scenic rest');
  await page.keyboard.press('KeyM');expect((await snapshot(page)).sound).toBe(false);await page.keyboard.press('KeyM');expect((await snapshot(page)).sound).toBe(true);
  await page.keyboard.down('ArrowRight');await page.keyboard.press('KeyP');await expect(page.locator('#resume')).toBeFocused();await frozen(page);await page.keyboard.up('ArrowRight');
  const seed=(await snapshot(page)).routeSeed;await page.locator('#restart').click();await until(page,s=>s.mode==='riding'&&s.routeSeed!==seed,'A new ride chooses a new route');budget((await snapshot(page)).graphics);
});
for(const initial of ['ready','riding','paused'])test(`dialogs restore ${initial}${initial==='paused'?' (synthetic opener behind pause surface)':''} and keyboard focus`,async({page})=>{
  await openGame(page);if(initial!=='ready')await begin(page);if(initial==='paused')await page.locator('#pause').click();
  if(initial==='paused')await page.locator('#settings-open').dispatchEvent('click');else await page.locator('#settings-open').click();await expect(page.getByRole('dialog',{name:'Ride Settings',exact:true})).toBeVisible();await page.keyboard.press('Tab');await expect(page.locator('#settings')).toContainText('Ride Settings');await closeDialog(page,'settings',()=>page.keyboard.press('Escape'));await until(page,s=>s.mode===initial,'Settings restores prior mode');
  if(initial==='paused')await page.locator('#tools-open').dispatchEvent('click');else await tools(page);await expect(page.getByRole('tab',{name:'Atmosphere & View'})).toBeFocused();await page.keyboard.press('ArrowRight');await expect(page.getByRole('tab',{name:/^Postcards/})).toBeFocused();await closeDialog(page,'ride-tools',()=>page.keyboard.press('Escape'));await until(page,s=>s.mode===initial,'Ride Tools restores prior mode');
  if(initial==='paused'){await expect(page.locator('#resume')).toBeFocused();await page.keyboard.press('Tab');await expect(page.locator('#restart')).toBeFocused();await page.keyboard.press('Tab');await expect(page.locator('#resume')).toBeFocused();await page.keyboard.press('Shift+Tab');await expect(page.locator('#restart')).toBeFocused();await page.keyboard.press('Shift+Tab');await expect(page.locator('#resume')).toBeFocused();}
  else await expect(page.locator('#tools-open')).toBeFocused();
});
for(const [width,height]of[[320,480],[390,844],[844,390],[1440,900]])test(`controls and dialog close actions stay reachable at ${width}x${height}`,async({page})=>{
  await page.setViewportSize({width,height});await openGame(page);await page.locator('#begin').click();await until(page,s=>s.mode==='riding','Begin remains clickable');await tools(page);
  for(const id of['tools-back','tools-ride-tab','tools-journal-tab']){const control=page.locator('#'+id),box=await control.boundingBox();expect(box).toBeTruthy();expect(box.x).toBeGreaterThanOrEqual(0);expect(box.y).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(width+1);expect(box.y+box.height).toBeLessThanOrEqual(height+1);}
  await back(page);await page.locator('#pause').click();await expect(page.locator('#resume')).toBeVisible();await frozen(page);
});
test('free look clamps, keyboard and pointer input, and manual recentering',async({context,page})=>{
  await seedStorage(context,{[APP_KEY]:savedRide()});await openGame(page);await begin(page);await tools(page);await page.locator('#look-toggle').click();for(let i=0;i<8;i++)await page.locator('#look-right').click();for(let i=0;i<4;i++)await page.locator('#look-up').click();let s=await snapshot(page);expect(s.experience.look.yaw).toBeCloseTo(Math.PI/3);expect(s.experience.look.pitch).toBeCloseTo(Math.PI/9);await page.locator('#look-center').click();await back(page);await page.keyboard.down('KeyL');try{await until(page,s=>s.experience.look.yaw>.1,'Keyboard free look');}finally{await page.keyboard.up('KeyL');}const viewport=page.viewportSize();await page.mouse.move(viewport.width*.4,viewport.height*.3);await page.mouse.down();await page.mouse.move(viewport.width*.6,viewport.height*.2,{steps:4});await page.mouse.up();await until(page,s=>s.experience.look.pitch>0,'Pointer free look');
  await page.locator('#world canvas').click();await page.keyboard.down('ArrowRight');await until(page,s=>!s.experience.lookActive&&s.experience.look.yaw===0,'Driving input recenters look');await page.keyboard.up('ArrowRight');
});
test('all four weather profiles use bounded renderer resources',async({context,page})=>{
  await seedStorage(context,{[APP_KEY]:savedRide()});await openGame(page);await begin(page);
  for(const mode of['rain','snow','fog','clear']){await tools(page);await page.locator('#weather-mode').selectOption(mode);const s=await snapshot(page);expect(s.graphics.weather.profile).toEqual(s.experience.weather);expect(s.experience.weather[mode]).toBe(1);expect(s.graphics.weather.rainSegments).toBeLessThanOrEqual(1024);expect(s.graphics.weather.snowFlakes).toBeLessThanOrEqual(512);await back(page);budget((await snapshot(page)).graphics);}
});
test('reduced motion stops rain and recenters enabled free look',async({context,page})=>{
  await seedStorage(context,{[APP_KEY]:savedRide()});await openGame(page);await begin(page);
  await tools(page);await page.locator('#weather-mode').selectOption('rain');await page.locator('#look-toggle').click();await page.locator('#look-right').click();await back(page);await configure(page,{reducedMotion:true});expect((await snapshot(page)).graphics.weather.rainSegments).toBe(0);expect((await snapshot(page)).experience.look).toEqual({yaw:0,pitch:0});expect((await snapshot(page)).experience.lookActive).toBe(false);await configure(page,{reducedMotion:false});
});
test('high and low quality resources plateau after both weather pools warm',async({context,page})=>{
  await seedStorage(context,{[APP_KEY]:savedRide()});await openGame(page);await begin(page);
  // The previous combined case visited both particle pools before comparing quality resources.
  for(const mode of['snow','rain']){await tools(page);await page.locator('#weather-mode').selectOption(mode);await back(page);}
  const high=[],low=[];for(let i=0;i<3;i++){await configure(page,{quality:'low'});let s=await snapshot(page);budget(s.graphics,false);low.push([s.graphics.geometries,s.graphics.textures]);await configure(page,{quality:'high'});s=await snapshot(page);budget(s.graphics);high.push([s.graphics.geometries,s.graphics.textures]);}expect(high[1]).toEqual(high[2]);expect(low[1]).toEqual(low[2]);
});

test.describe('emulated mobile touch input',()=>{
  test.use({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  test('touch free look and driving cancellation clear holds safely',async({context,page})=>{
    await openGame(page);await begin(page);await tools(page);await page.locator('#look-toggle').click();await back(page);
    const input=await context.newCDPSession(page);
    try{
      await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:190,y:350}]});await input.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:290,y:310}]});await until(page,s=>s.experience.look.yaw>.1,'Emulated touch drag changes view');await input.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
      await until(page,s=>s.speed>1,'Touch steering has forward speed');const box=await page.locator('[data-hold=right]').boundingBox();await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});await until(page,s=>s.heldInputs>0&&!s.experience.lookActive&&s.experience.look.yaw===0,'Touch driving takes safe control');await input.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await until(page,s=>s.heldInputs===0,'Touch cancellation clears holds');
    }finally{await input.detach();}
  });
});
