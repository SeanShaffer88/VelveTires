import { createHash } from 'node:crypto';
import { lstat, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const inside = (root, file) => { const path = relative(root, file); return path !== '' && !path.startsWith('..' + sep) && path !== '..' && !isAbsolute(path); };
function safePath(path) {
  if (typeof path !== 'string' || path.length > 240 || /[\\\x00-\x1f:<>"|?*]/.test(path) || path.split('/').some(part => !part || part === '.' || part === '..')) throw new Error('Unsafe dist path');
  return path;
}
function identity(sourceSHA, version) {
  if (!/^[a-f0-9]{40}$/.test(sourceSHA ?? '')) throw new Error('Expected explicit 40-character source SHA');
  if (typeof version !== 'string' || !/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(version)) throw new Error('Invalid expected version');
}
async function inventory(root) {
  const files = []; let total = 0;
  async function walk(directory, depth = 0) {
    if (depth > 8) throw new Error('Dist nesting limit exceeded');
    const stat = await lstat(directory);
    if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error('Dist must contain regular directories');
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const file = resolve(directory, entry.name);
      if (!inside(root, file) || entry.isSymbolicLink()) throw new Error('Dist links or escaped paths are forbidden');
      if (entry.isDirectory()) await walk(file, depth + 1);
      else if (entry.isFile()) {
        const path = safePath(relative(root, file).split(sep).join('/'));
        const stat = await lstat(file); total += stat.size;
        if (files.length >= 512 || total > 64 * 1024 * 1024) throw new Error('Dist inventory budget exceeded');
        const bytes = await readFile(file);
        files.push({ path, bytes: bytes.length, sha256: hash(bytes) });
      } else throw new Error('Dist contains a nonregular file');
    }
  }
  await walk(root);
  if (!files.some(file => file.path === 'index.html')) throw new Error('Dist index.html missing');
  return files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}
function locations(root, manifest) {
  root = resolve(root); manifest = resolve(manifest);
  if (root === manifest || inside(root, manifest)) throw new Error('Transfer manifest must be outside dist');
  return { root, manifest };
}
export async function writeDistManifest({ root, manifest, sourceSHA, version }) {
  identity(sourceSHA, version); ({ root, manifest } = locations(root, manifest));
  const record = { schema: 1, sourceSHA, version, files: await inventory(root) };
  await mkdir(dirname(manifest), { recursive: true });
  await writeFile(manifest, JSON.stringify(record, null, 2) + '\n');
  return record;
}
export async function verifyDistManifest({ root, manifest, sourceSHA, version }) {
  identity(sourceSHA, version); ({ root, manifest } = locations(root, manifest));
  const stat = await lstat(manifest);
  if (stat.isSymbolicLink() || !stat.isFile() || stat.size > 1024 * 1024) throw new Error('Invalid transfer manifest file/budget');
  const bytes = await readFile(manifest);
  const record = JSON.parse(bytes);
  if (record.schema !== 1 || record.sourceSHA !== sourceSHA || record.version !== version) throw new Error('Transfer source SHA/version mismatch');
  if (!Array.isArray(record.files) || record.files.length > 512) throw new Error('Invalid transfer inventory');
  const names = new Set();
  for (const file of record.files) {
    safePath(file.path);
    if (names.has(file.path) || !Number.isSafeInteger(file.bytes) || file.bytes < 0 || !/^[a-f0-9]{64}$/.test(file.sha256)) throw new Error('Invalid transfer file record');
    names.add(file.path);
  }
  const actual = await inventory(root);
  if (actual.length !== record.files.length || actual.some((file, i) => file.path !== record.files[i].path || file.bytes !== record.files[i].bytes || file.sha256 !== record.files[i].sha256)) throw new Error('Dist paths, sizes, or hashes differ from Windows build');
  return record;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const [command] = process.argv.slice(2);
    if (!['write', 'verify'].includes(command) || process.argv.length !== 3) throw new Error('Usage: node scripts/ci-dist.mjs write|verify (requires GITHUB_SHA)');
    const { version } = JSON.parse(await readFile('package.json', 'utf8'));
    const options = { root: 'dist', manifest: 'artifacts/transfer-manifest.json', sourceSHA: process.env.GITHUB_SHA, version };
    const record = await (command === 'write' ? writeDistManifest(options) : verifyDistManifest(options));
    console.log(`${command}: ${record.files.length} exact dist files; ${record.version}; source ${record.sourceSHA}`);
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
