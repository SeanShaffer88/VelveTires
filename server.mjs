import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { spawn } from 'node:child_process';
const base = path.dirname(fileURLToPath(import.meta.url));
let root = path.join(base, 'dist');
try { await stat(path.join(root, 'index.html')); } catch { root = base; }
const args = process.argv.slice(2), portIndex = args.indexOf('--port');
const port = portIndex >= 0 ? Number(args[portIndex + 1]) : 4173;
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Port must be an integer from 1024 through 65535.');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; media-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
  if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405);res.end();return; }
  try {
    const raw = decodeURIComponent((req.url || '/').split('?')[0]);
    if (raw.includes('\\') || raw.includes('\0') || raw.split('/').includes('..') || raw.includes(':')) { res.writeHead(403);res.end('Forbidden');return; }
    const relative = raw === '/' ? 'index.html' : raw.replace(/^\/+/, '');
    // Allow only built browser assets. Source, manifests and launcher files are never served.
    if (!(relative === 'index.html' || relative.startsWith('assets/'))) { res.writeHead(404);res.end('Not found');return; }
    const target = path.resolve(root, relative);
    if (!target.startsWith(root + path.sep)) { res.writeHead(403);res.end('Forbidden');return; }
    const data = await readFile(target);res.writeHead(200,{ 'Content-Type': types[path.extname(target)] || 'application/octet-stream', 'Content-Length': data.length });res.end(req.method === 'HEAD' ? undefined : data);
  } catch {res.writeHead(404);res.end('Not found');}
});
server.on('error',(e)=>{console.error(e.code==='EADDRINUSE'?`Port ${port} is already in use. Close the other VelveTires window or run node server.mjs --port ${port+1}.`:e.message);process.exitCode=1;});
server.listen(port, '127.0.0.1',()=>{
  const url=`http://127.0.0.1:${port}`;console.log(`VelveTires is ready: ${url}\nKeep this window open while you ride. Press Ctrl+C to stop.`);
  if(!args.includes('--no-open')) {
    const command=process.platform==='win32'?'rundll32':process.platform==='darwin'?'open':'xdg-open';
    const commandArgs=process.platform==='win32'?['url.dll,FileProtocolHandler',url]:[url];
    const child=spawn(command,commandArgs,{detached:true,stdio:'ignore',windowsHide:true});child.on('error',()=>console.log(`Open ${url} in your browser.`));child.unref();
  }
});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>process.exit(0)));
