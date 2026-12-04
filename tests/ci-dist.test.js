import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative, resolve, sep } from 'node:path';
import { writeDistManifest, verifyDistManifest } from '../scripts/ci-dist.mjs';

async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), 'velvetires-transfer-'));
  t.after(() => {
    const path = relative(resolve(tmpdir()), resolve(directory));
    assert.ok(path.startsWith('velvetires-transfer-') && !path.includes(sep) && path !== '..', 'Cleanup stays in owned temporary fixture');
    return rm(directory, { recursive: true, force: true });
  });
  const options = { root: join(directory, 'dist'), manifest: join(directory, 'artifacts/transfer-manifest.json'), sourceSHA: 'a'.repeat(40), version: '0.5.0-beta.1' };
  await mkdir(join(options.root, 'assets'), { recursive: true });
  await writeFile(join(options.root, 'index.html'), '<title>fixture</title>');
  await writeFile(join(options.root, 'assets/game.js'), 'original');
  await writeDistManifest(options);
  return options;
}
test('transfer verifies exact original Windows payload without writing into dist', async t => {
  const options = await fixture(t); const record = await verifyDistManifest(options);
  assert.deepEqual(record.files.map(file => file.path), ['assets/game.js', 'index.html']);
});
test('transfer rejects escaped manifest paths before inspecting payload', async t => {
  const options = await fixture(t); const record = JSON.parse(await readFile(options.manifest));
  for (const path of ['../secret', '/absolute', 'C:/secret', 'assets\\secret', 'assets//secret']) {
    record.files[0].path = path; await writeFile(options.manifest, JSON.stringify(record));
    await assert.rejects(verifyDistManifest(options), /Unsafe dist path/);
  }
});
test('transfer rejects missing, unexpected, and changed assets', async t => {
  const options = await fixture(t); const asset = join(options.root, 'assets/game.js');
  await rm(asset); await assert.rejects(verifyDistManifest(options), /differ/);
  await writeFile(asset, 'original'); await writeFile(join(options.root, 'extra.js'), 'extra');
  await assert.rejects(verifyDistManifest(options), /differ/);
  await rm(join(options.root, 'extra.js')); await writeFile(asset, 'tampered');
  await assert.rejects(verifyDistManifest(options), /differ/);
});
test('transfer rejects mismatched source/version and absent explicit SHA', async t => {
  const options = await fixture(t);
  await assert.rejects(verifyDistManifest({ ...options, sourceSHA: 'b'.repeat(40) }), /mismatch/);
  await assert.rejects(verifyDistManifest({ ...options, version: '0.5.0-beta.2' }), /mismatch/);
  await assert.rejects(writeDistManifest({ ...options, sourceSHA: undefined }), /explicit/);
});
test('transfer rejects manifest inside payload and duplicate records', async t => {
  const options = await fixture(t);
  await assert.rejects(writeDistManifest({ ...options, manifest: join(options.root, 'manifest.json') }), /outside dist/);
  const record = JSON.parse(await readFile(options.manifest)); record.files.push(record.files[0]);
  await writeFile(options.manifest, JSON.stringify(record));
  await assert.rejects(verifyDistManifest(options), /Invalid transfer file record/);
});
