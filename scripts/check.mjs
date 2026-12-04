import { readdir, readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
const files=['server.mjs','vite.config.js',...((await readdir('src')).filter(n=>n.endsWith('.js')).map(n=>'src/'+n)),...((await readdir('scripts')).filter(n=>n.endsWith('.mjs')).map(n=>'scripts/'+n))];
for(const file of files){const result=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});if(result.status!==0){console.error(result.stderr);process.exit(1);}}
const html=await readFile('index.html','utf8');if(!html.includes('VelveTires'))throw new Error('Missing title');
for(const file of (await readdir('src')).filter(n=>n.endsWith('.js'))){const text=await readFile('src/'+file,'utf8');if(/https?:\/\//.test(text)||/\b(fetch|XMLHttpRequest|WebSocket)\s*\(/.test(text))throw new Error('Unexpected network use in '+file);}
console.log(`Checked ${files.length} JavaScript files; no runtime network endpoints.`);
