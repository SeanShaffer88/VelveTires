import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
const checker=path.resolve('scripts/check.mjs');
for(const [name,source,expected]of[
 ['SVG namespace only',`const svg='<svg xmlns="http://www.w3.org/2000/svg"></svg>';`,0],
 ['arbitrary endpoint',`const endpoint='https://example.invalid/payload';`,1],
 ['network call despite namespace',`fetch('xmlns="http://www.w3.org/2000/svg"');`,1]
])test(`source checker policy: ${name}`,async()=>{
 await mkdir('work',{recursive:true});const root=await mkdtemp(path.resolve('work/check-policy-'));await mkdir(path.join(root,'src'));await mkdir(path.join(root,'scripts'));
 await writeFile(path.join(root,'src/fixture.js'),source);await writeFile(path.join(root,'index.html'),'VelveTires');await writeFile(path.join(root,'server.mjs'),'');await writeFile(path.join(root,'vite.config.js'),'');
 const result=spawnSync(process.execPath,[checker],{cwd:root,encoding:'utf8'});assert.equal(result.status,expected,result.stdout+'\n'+result.stderr);
});
