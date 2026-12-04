import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
import path from 'node:path';
// Playwright's Windows teardown invokes taskkill through cmd. Keep this CLI's PATH resolvable.
if(process.platform==='win32'){
  const systemRoot=process.env.SystemRoot,system32=systemRoot&&path.join(systemRoot,'System32');
  if(!system32||!existsSync(path.join(system32,'taskkill.exe')))throw new Error('Windows browser acceptance requires the installed System32/taskkill.exe for owned-process cleanup.');
  const entries=[system32,systemRoot,path.dirname(process.execPath),...(process.env.Path||'').split(path.delimiter)],kept=[],seen=new Set();let length=0;
  for(const entry of entries){const value=entry.trim(),key=value.toLowerCase();if(!value||seen.has(key))continue;seen.add(key);if(length+value.length+1>7500)continue;kept.push(value);length+=value.length+1;}
  process.env.Path=kept.join(path.delimiter);
}
const softwareRendering=process.env.VELVETIRES_TEST_SOFTWARE==='1';
const external=process.env.VELVETIRES_BASE_URL;
const port=Number(process.env.VELVETIRES_TEST_PORT||4276);
if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('VELVETIRES_TEST_PORT must be an integer from 1024 through 65535.');
const baseURL=external||`http://127.0.0.1:${port}`;
const target=new URL(baseURL);
if(!['127.0.0.1','localhost','[::1]'].includes(target.hostname)||target.protocol!=='http:')throw new Error('Browser acceptance tests require an owned loopback HTTP server.');
if(!external&&!existsSync('dist/index.html'))throw new Error('Production files are missing. Run npm run build before npm run test:browser.');
export default defineConfig({
  testDir:'./tests/browser',fullyParallel:false,workers:1,retries:0,maxFailures:process.env.CI==='true'?1:0,timeout:45000,globalTimeout:(process.env.CI==='true'?12:8)*60*1000,
  expect:{timeout:8000},forbidOnly:!!process.env.CI,
  outputDir:'test-results/browser',reporter:[['list'],['html',{outputFolder:'playwright-report',open:'never'}]],
  use:{baseURL,channel:'chrome',headless:true,viewport:softwareRendering?{width:800,height:600}:{width:1440,height:900},actionTimeout:8000,navigationTimeout:15000,trace:'off',video:'off',screenshot:'only-on-failure',launchOptions:{ignoreDefaultArgs:['--disable-back-forward-cache'],args:softwareRendering?['--use-gl=angle','--use-angle=swiftshader']:[]}},
  // Chrome is supplied by the host/CI image. Missing Chrome or WebGL fails; no browser download or skip.
  webServer:external?undefined:{command:`"${process.execPath}" server.mjs --no-open --port ${port}`,url:baseURL,reuseExistingServer:false,timeout:15000,stdout:'pipe',stderr:'pipe',...(process.platform==='win32'?{}:{gracefulShutdown:{signal:'SIGTERM',timeout:3000}})}
});
