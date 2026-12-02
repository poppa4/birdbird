/* nordap-cockpit-render-scripts.zip is the published source for the GPL-derived cockpit pictures and structures
   (sources.html links to it; the repository is private). It must hold exactly the files of tools/render-a320 and
   tools/render-cockpits as they are now: after changing a script, run  python3 tools/pack-render-scripts.py
   node --test tests/renderzip.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
/* a small zip reader: central directory -> { name: Buffer } (stored or deflated entries) */
function unzip(buf) {
  let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  assert.ok(e >= 0, 'not a zip file');
  const n = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16); const out = {};
  for (let i = 0; i < n; i++) {
    assert.equal(buf.readUInt32LE(p), 0x02014b50);
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20), nlen = buf.readUInt16LE(p + 28), xlen = buf.readUInt16LE(p + 30), clen = buf.readUInt16LE(p + 32), lho = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nlen);
    const start = lho + 30 + buf.readUInt16LE(lho + 26) + buf.readUInt16LE(lho + 28), raw = buf.subarray(start, start + csize);
    out[name] = method === 0 ? Buffer.from(raw) : inflateRawSync(raw);
    p += 46 + nlen + xlen + clen;
  }
  return out;
}
const walk = d => readdirSync(join(ROOT, d)).flatMap(f => { const p = d + '/' + f; return statSync(join(ROOT, p)).isDirectory() ? walk(p) : [p]; });
test('the published render-script archive matches tools/render-a320 and tools/render-cockpits', () => {
  const z = unzip(readFileSync(join(ROOT, 'nordap-cockpit-render-scripts.zip')));
  const want = [...walk('tools/render-a320'), ...walk('tools/render-cockpits')].filter(f => !/(^|\/)(__pycache__|\.DS_Store)/.test(f) && !/\.pyc$/.test(f)).sort();
  const have = Object.keys(z).filter(k => k !== 'README.txt').sort();
  assert.deepEqual(have, want, 'run: python3 tools/pack-render-scripts.py');
  for (const f of want) assert.ok(z[f].equals(readFileSync(join(ROOT, f))), f + ' differs from the archive (run: python3 tools/pack-render-scripts.py)');
  assert.match(z['README.txt'].toString('utf8'), /GNU General Public License/);
});
test('sources.html offers the archive from the site itself', () => {
  const s = readFileSync(join(ROOT, 'sources.html'), 'utf8');
  assert.ok(s.includes('href="nordap-cockpit-render-scripts.zip"'));
  assert.ok(!/github\.com\/poppa4\/birdbird/.test(s), 'no link into the private repository');
});
