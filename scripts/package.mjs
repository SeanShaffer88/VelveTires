import { mkdir, mkdtemp, cp, readFile, writeFile, readdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
await mkdir('artifacts',{recursive:true});const destination=await mkdtemp(path.resolve('artifacts/VelveTires-'));
await cp('dist',destination,{recursive:true});
for(const file of ['server.mjs','Start-VelveTires.cmd','README.md','SPEC.md','ROADMAP.md','LICENSE','THIRD_PARTY_NOTICES.md'])await cp(file,path.join(destination,file));
await cp('docs',path.join(destination,'docs'),{recursive:true});
await mkdir(path.join(destination,'licenses'),{recursive:true});await cp('node_modules/three/LICENSE',path.join(destination,'licenses/three-MIT.txt'));
// Validate real copied Markdown links before declaring this portable package complete.
async function checkDocs(directory){for(const entry of await readdir(directory,{withFileTypes:true})){const file=path.join(directory,entry.name);if(entry.isDirectory())await checkDocs(file);else if(entry.name.endsWith('.md')){const text=await readFile(file,'utf8');for(const match of text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)){const raw=match[1].trim().replace(/^<|>$/g,'');if(/^(?:[a-z][a-z0-9+.-]*:|#)/i.test(raw))continue;const target=decodeURIComponent(raw.split('#')[0]);if(!target)continue;const resolved=path.resolve(path.dirname(file),target);if(resolved!==destination&&!resolved.startsWith(destination+path.sep))throw new Error('Documentation link escapes portable package: '+raw);await stat(resolved).catch(()=>{throw new Error('Missing portable documentation target: '+raw+' in '+path.relative(destination,file));});}}}}
await checkDocs(destination);
const hashes={};async function scan(dir){for(const name of await readdir(dir)){const file=path.join(dir,name);if((await stat(file)).isDirectory())await scan(file);else if(name!=='SHA256SUMS.json') hashes[path.relative(destination,file).replaceAll('\\','/')]=createHash('sha256').update(await readFile(file)).digest('hex');}}
await scan(destination);await writeFile(path.join(destination,'SHA256SUMS.json'),JSON.stringify(hashes,null,2)+'\n');
console.log(`Portable browser game prepared at ${destination}; ${Object.keys(hashes).length} files hashed. Requires installed Node.js >=22.12 and WebGL 2 browser.`);
