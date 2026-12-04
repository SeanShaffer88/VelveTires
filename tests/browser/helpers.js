import {test as base,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {expectedSoftwareWarning,vendorContext,MAX_VENDOR_WARNINGS,expectedCachedHistoryWarning,MAX_HISTORY_VENDOR_WARNINGS} from './vendor-warning-policy.js';
import {DEFAULT_SEED,CHUNK_LENGTH,chunkFeatures,districtInfo} from '../../src/world.js';
export {expect,DEFAULT_SEED,CHUNK_LENGTH,chunkFeatures,districtInfo};
export const APP_KEY='velvetires.v2',LEGACY_KEY='velvetires.v1',RECOVERY_KEY=APP_KEY+'.recovery',JOURNAL_KEY='velvetires.journal.v1';
const diagnosticPages=new WeakMap();
function registerOriginContexts(state,backend){
  if(!backend.verified||!backend.documentID||backend.generation!==state.initialBackend?.generation)return;
  for(const message of state.warnings){const id=vendorContext(message.text);if(!id||state.originContexts.has(id)||state.originContexts.size>=2)continue;if(expectedSoftwareWarning({softwareRequested:process.env.VELVETIRES_TEST_SOFTWARE==='1',backend,message,classifiedCount:0}))state.originContexts.set(id,{pageId:state.id,contextId:id,documentID:backend.documentID,backend});}
}
async function verifyBackend(page){
  const state=diagnosticPages.get(page),generation=state?.generation??0;
  if(state?.pending.has(generation))return state.pending.get(generation);
  const pending=(async()=>{const driver=await graphicsBackend(page);const backend={...driver,generation,verified:driver.available===true&&(!state||state.generation===generation)&&driver.documentURL===page.url()};if(state){state.backends.set(generation,backend);if(backend.verified&&!state.initialBackend)state.initialBackend=backend;registerOriginContexts(state,backend);}return backend;})();
  if(state){state.pending.set(generation,pending);pending.finally(()=>state.pending.delete(generation)).catch(()=>{});}
  return pending;
}
export const test=base.extend({browserGuard:[async({context,page},use,testInfo)=>{
  const events={errors:[],warnings:[],external:[],failed:[],badResponses:[]},consoleLocations=[],states=[],seen=new WeakSet(),origin=new URL(testInfo.project.use.baseURL).origin;
  function observe(p){
    if(seen.has(p))return;seen.add(p);const state={id:states.length,generation:0,backends:new Map(),pending:new Map(),warnings:[],originContexts:new Map(),initialBackend:null,cachedReturnProof:null};states.push(state);diagnosticPages.set(p,state);
    p.on('framenavigated',frame=>{if(frame===p.mainFrame())state.generation++;});
    p.on('pageerror',e=>events.errors.push(e.message));
    p.on('console',m=>{
      if(!['error','warning'].includes(m.type()))return;
      let argsCount;try{argsCount=m.args().length;}catch{}
      const record={type:m.type(),text:m.text(),argsCount,location:m.location(),documentURL:p.url(),generation:state.generation,pageId:state.id};consoleLocations.push(record);
      if(m.type()==='error')events.errors.push(m.text());
      else{state.warnings.push(record);const backend=state.backends.get(state.generation);if(backend)registerOriginContexts(state,backend);if(process.env.VELVETIRES_TEST_SOFTWARE==='1')verifyBackend(p).catch(()=>{});}
    });
  }
  observe(page);context.on('page',observe);
  context.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==origin)events.external.push(r.url());});
  context.on('requestfailed',r=>events.failed.push({url:r.url(),failure:r.failure()}));
  context.on('response',r=>{if(r.status()>=400)events.badResponses.push({url:r.url(),status:r.status()});});
  await use();await Promise.allSettled(states.flatMap(state=>[...state.pending.values()]));
  const graphicsDiagnostics={softwareRequested:process.env.VELVETIRES_TEST_SOFTWARE==='1',maxVendorWarningsPerContext:MAX_VENDOR_WARNINGS,maxHistoryVendorWarnings:MAX_HISTORY_VENDOR_WARNINGS,historyProofs:[],backends:[],warnings:[],expectedCount:0};
  for(const state of states){
    graphicsDiagnostics.backends.push(...state.backends.values());if(state.cachedReturnProof)graphicsDiagnostics.historyProofs.push(state.cachedReturnProof);
    const counts=new Map();let historyCount=0;
    for(const message of state.warnings){
      const key=vendorContext(message.text),count=counts.get(key)||0,backend=state.backends.get(message.generation),history=!!state.initialBackend?.documentID,origin=state.originContexts.get(key);
      const expected=history?expectedCachedHistoryWarning({softwareRequested:graphicsDiagnostics.softwareRequested,origin,proof:state.cachedReturnProof,message,classifiedCount:historyCount}):expectedSoftwareWarning({softwareRequested:graphicsDiagnostics.softwareRequested,backend,message,classifiedCount:count});
      graphicsDiagnostics.warnings.push({...message,expected,delayedOrigin:history&&message.documentURL==='about:blank',originProof:history?origin??null:null});
      if(expected){if(history)historyCount++;else counts.set(key,count+1);graphicsDiagnostics.expectedCount++;}else events.warnings.push(message.text);
    }
  }
  await testInfo.attach('browser-events',{body:JSON.stringify(events,null,2),contentType:'application/json'});await testInfo.attach('browser-console-locations',{body:JSON.stringify(consoleLocations,null,2),contentType:'application/json'});await testInfo.attach('graphicsDiagnostics',{body:JSON.stringify(graphicsDiagnostics,null,2),contentType:'application/json'});
  if(graphicsDiagnostics.expectedCount)console.log(`[graphicsDiagnostics] retained ${graphicsDiagnostics.expectedCount} verified native SwiftShader warnings`);
  for(const [kind,values]of Object.entries(events))expect(values,`Unexpected browser ${kind}`).toEqual([]);
},{auto:true}]});
export const snapshot=page=>page.evaluate(()=>window.velvetires);
export async function until(page,predicate,message){
  let lastSnapshot;
  try{await expect.poll(async()=>{lastSnapshot=await snapshot(page);return predicate(lastSnapshot);},{message}).toBe(true);}
  catch(error){let body=JSON.stringify(lastSnapshot??null);if(Buffer.byteLength(body)>65536)body=JSON.stringify({truncated:true,mode:lastSnapshot?.mode,distance:lastSnapshot?.distance,speed:lastSnapshot?.speed,audioState:lastSnapshot?.audioState,frames:lastSnapshot?.graphics?.frames});await test.info().attach('last-polled-state',{body,contentType:'application/json'}).catch(()=>{});throw error;}
}
export async function graphicsBackend(page){return page.evaluate(()=>{const canvas=document.querySelector('#world canvas'),gl=canvas?.getContext('webgl2');if(!gl)return{available:false};const extension=gl.getExtension('WEBGL_debug_renderer_info');return{available:true,version:gl.getParameter(gl.VERSION),vendor:gl.getParameter(extension?extension.UNMASKED_VENDOR_WEBGL:gl.VENDOR),renderer:gl.getParameter(extension?extension.UNMASKED_RENDERER_WEBGL:gl.RENDERER),preserveDrawingBuffer:gl.getContextAttributes().preserveDrawingBuffer,viewport:{width:innerWidth,height:innerHeight,pixelRatio:devicePixelRatio},documentURL:location.href,documentID:window.__historyAudit?.documentID??null};});}
export async function confirmCachedReturn(page,expectedID){
  const history=await page.evaluate(id=>({documentID:window.__historyAudit?.documentID,sameDocument:window.__historyAudit?.documentID===id,persisted:window.__historyAudit?.events.some(event=>event.name==='pageshow'&&event.persisted===true)===true,returns:window.__historyAudit?.events.filter(event=>event.name==='pageshow'&&event.persisted===true).length,documentURL:location.href}),expectedID);
  const backend=await verifyBackend(page),state=diagnosticPages.get(page);if(state)state.cachedReturnProof={...history,pageId:state.id,backend};
  expect(history.sameDocument).toBe(true);expect(history.persisted).toBe(true);expect(history.returns).toBe(1);
}
export async function openGame(page){await page.goto('/',{waitUntil:'load'});await expect.poll(()=>page.evaluate(()=>!!window.velvetires),{message:'Game startup must complete; installed Chrome with WebGL2 is required.'}).toBe(true);await expect(page.locator('#error'),'WebGL2 graphics must initialize; unsupported graphics is a failure, not a skip.').toBeHidden();await until(page,s=>s.graphics?.frames>0&&!s.graphics.lost,'Real WebGL scene must render.');const driver=await verifyBackend(page);await test.info().attach('graphics-backend',{body:JSON.stringify({softwareRequested:process.env.VELVETIRES_TEST_SOFTWARE==='1',...driver}),contentType:'application/json'});console.log('[graphics-backend] '+JSON.stringify(driver));}
export function savedRide(distance=300,routeSeed=DEFAULT_SEED,settings={}){return{version:2,settings:{volume:.35,sound:true,reducedMotion:false,quality:'high',glow:.65,...settings},checkpoint:{distance,totalDistance:distance,routeSeed}};}
export async function seedStorage(context,records){await context.addInitScript(records=>{for(const[key,value]of Object.entries(records))if(localStorage.getItem(key)===null)localStorage.setItem(key,typeof value==='string'?value:JSON.stringify(value));},records);}
export async function begin(page){await page.locator('#begin').click();await until(page,s=>s.mode==='riding','Ride begins');}
export async function tools(page){await page.getByRole('button',{name:'Ride Tools',exact:true}).click();await expect(page.getByRole('dialog',{name:'Ride Tools',exact:true})).toBeVisible();}
export async function closeDialog(page,id,action){
  const expected=await page.evaluate(id=>{
    const dialog=document.getElementById(id);if(!(dialog instanceof HTMLDialogElement)||!dialog.open)throw new Error('The owned dialog must be open before its close action.');
    const counters=window.__dialogCloseCounts??=Object.create(null),next=(counters[id]||0)+1;
    // Registered after the app listener, so its synchronous render and cleanup finish first.
    dialog.addEventListener('close',()=>{counters[id]=next;},{once:true});return next;
  },id);
  await action();await expect.poll(()=>page.evaluate(id=>window.__dialogCloseCounts?.[id],id)).toBe(expected);await expect(page.locator('#'+id)).not.toBeVisible();
}
export async function back(page){await closeDialog(page,'ride-tools',()=>page.getByRole('button',{name:'Back to the Ride',exact:true}).click());}
export async function configure(page,values){await page.locator('#settings-open').click();await expect(page.getByRole('dialog',{name:'Ride Settings',exact:true})).toBeVisible();if('reducedMotion'in values)await page.locator('#motion').setChecked(values.reducedMotion);if('quality'in values)await page.locator('#quality').selectOption(values.quality);if('glow'in values)await page.locator('#glow').fill(String(values.glow));await closeDialog(page,'settings',()=>page.getByRole('button',{name:'Back to the View',exact:true}).click());}
export async function frozen(page){const a=await snapshot(page);await page.waitForTimeout(150);const b=await snapshot(page);expect(b.distance).toBe(a.distance);expect(b.graphics.frames).toBe(a.graphics.frames);expect(b.graphics.reflection.totalPasses).toBe(a.graphics.reflection.totalPasses);expect(b.music.noteCount).toBe(a.music.noteCount);expect(b.heldInputs).toBe(0);expect(['suspended','uninitialized']).toContain(b.audioState);return b;}
export function budget(g,high=true){expect(g.calls).toBeLessThanOrEqual(high?200:100);expect(g.triangles).toBeLessThanOrEqual(500000);expect(g.chunks).toBe(20);expect(g.dpr).toBeLessThanOrEqual(high?1.5:1);expect(g.reflection.width).toBeLessThanOrEqual(768);expect(g.reflection.height).toBeLessThanOrEqual(512);expect(g.reflection.samples).toBe(0);expect(g.reflection.enabled).toBe(high);expect(g.reflection.passes).toBe(high?1:0);expect(g.maxInstanceCoordinate).toBeLessThan(2048);expect(Math.abs(g.cameraLocal.z)).toBeLessThanOrEqual(40.01);}
export function canonical(g){for(const target of g.reveals.targets){const resident=g.residentLandmarks.find(x=>x.id===target.id);expect(resident).toBeTruthy();expect(target.halo).toEqual(resident.anchor);expect(target.target).toEqual(resident.anchor);}expect(g.reveals.targets.length).toBeLessThanOrEqual(3);}
export function landmarkFixture(minimum=0,seed=DEFAULT_SEED){for(let chunk=Math.ceil(minimum/40);chunk<Math.ceil(minimum/40)+400;chunk++){const f=chunkFeatures(chunk,seed);if(f.landmark!=='none'&&f.landmark!=='fountain')return{distance:Math.max(0,chunk*40+23-35),chunk,feature:f};}throw new Error('No deterministic resident landmark fixture.');}
export async function installPhotoAudit(context,{fail=false,pending=false}={}){await context.addInitScript(({fail,pending})=>{
  const active=new Set(),create=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL),original=HTMLCanvasElement.prototype.toBlob;let created=0,revoked=0,media=0,release=null,encodes=0,maxEncodes=0;
  URL.createObjectURL=b=>{const u=create(b);active.add(u);created++;return u;};URL.revokeObjectURL=u=>{active.delete(u);revoked++;return revoke(u);};
  for(const key of['getDisplayMedia','getUserMedia'])if(navigator.mediaDevices?.[key])navigator.mediaDevices[key]=()=>{media++;return Promise.reject(new Error('Unexpected media capture.'));};
  if(fail||pending)HTMLCanvasElement.prototype.toBlob=function(callback,...args){encodes++;maxEncodes=Math.max(maxEncodes,encodes);if(fail){encodes--;queueMicrotask(()=>callback(null));return;}return original.call(this,blob=>{release=()=>{release=null;encodes--;callback(blob);};},...args);};
  Object.defineProperty(window,'__photoAudit',{get:()=>({active:active.size,created,revoked,media,encodes,maxEncodes,ready:!!release})});window.__releasePhoto=()=>release?.();
},{fail,pending});}
export async function photoPixels(page,file){const bytes=await readFile(file);expect(bytes.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20);expect(width).toBeLessThanOrEqual(1920);expect(height).toBeLessThanOrEqual(1080);expect(width*height).toBeGreaterThan(1000);const bins=await page.evaluate(async data=>{const image=new Image();image.src=data;await image.decode();const c=document.createElement('canvas');c.width=100;c.height=60;const ctx=c.getContext('2d');ctx.drawImage(image,0,0,100,60);const colors=new Set(),values=ctx.getImageData(0,0,100,60).data;for(let i=0;i<values.length;i+=4)colors.add(`${values[i]>>4},${values[i+1]>>4},${values[i+2]>>4}`);return colors.size;},'data:image/png;base64,'+bytes.toString('base64'));expect(bins).toBeGreaterThan(10);return{width,height,bins};}
