import { readdir, readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
async function sourceFiles(directory,depth=0){
  if(depth>8)throw new Error('Source nesting limit exceeded');
  const entries=await readdir(directory,{withFileTypes:true});if(entries.length>500)throw new Error('Source directory limit exceeded');
  const result=[];
  for(const entry of entries){if(entry.isSymbolicLink())throw new Error('Source links are outside the bounded checker contract');const file=directory+'/'+entry.name;if(entry.isDirectory())result.push(...await sourceFiles(file,depth+1));else if(entry.isFile()&&/\.(?:js|mjs)$/.test(entry.name))result.push(file);}
  return result;
}
const sources=await sourceFiles('src');
const files=['server.mjs','vite.config.js',...sources,...await sourceFiles('scripts')];
for(const file of files){const result=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});if(result.status!==0){console.error(result.stderr);process.exit(1);}}
const html=await readFile('index.html','utf8');if(!html.includes('VelveTires'))throw new Error('Missing title');
for(const file of sources){const text=await readFile(file,'utf8');const endpointText=text.replace(/\bxmlns=(["'])http:\/\/www\.w3\.org\/2000\/svg\1/g,'');if(/https?:\/\//.test(endpointText)||/\b(fetch|XMLHttpRequest|WebSocket)\s*\(/.test(text))throw new Error('Unexpected network use in '+file);}
console.log(`Checked ${files.length} JavaScript files recursively; no runtime network endpoints.`);
