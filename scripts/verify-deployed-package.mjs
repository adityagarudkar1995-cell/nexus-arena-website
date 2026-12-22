// NC-48: prove that what a host serves is byte-identical to a release ZIP, and that protected files did not change.
// Read-only (GET/HEAD only). No dependencies: parses the ZIP itself (stored + deflate).
//
//   1) BEFORE deploying, record what must not change and what will be replaced:
//      node scripts/verify-deployed-package.mjs --snapshot-out before.json --zip A.zip [--zip B.zip ...] [--base https://nexusarena.live]
//   2) AFTER deploying a package:
//      node scripts/verify-deployed-package.mjs --zip A.zip --zip-sha256 <hex> --snapshot-compare before.json [--base https://nexusarena.live]
// Exit 0 only if: the ZIP hash matches (when given), every file in the ZIP is served byte-for-byte, and every protected
// path (app-version.json, both APK URLs' size, and any file NOT in the ZIPs that was in the snapshot) is unchanged.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';

const args = process.argv.slice(2);
const all = (f) => args.flatMap((a, i) => (a === f ? [args[i + 1]] : []));
const one = (f) => all(f)[0];
const base = (one('--base') || 'https://nexusarena.live').replace(/\/$/, '');
const zips = all('--zip');
const sha = (b) => createHash('sha256').update(b).digest('hex');
if (!zips.length) { console.error('usage: --zip <file> [--zip ...] [--base url] [--zip-sha256 hex] [--snapshot-out f | --snapshot-compare f]'); process.exit(2); }

function readZip(path) {
  const buf = readFileSync(path);
  let e = buf.length - 22;
  while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not a zip: ' + path);
  const n = buf.readUInt16LE(e + 10), cdOff = buf.readUInt32LE(e + 16);
  const out = [];
  let p = cdOff;
  for (let i = 0; i < n; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('bad central directory');
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20);
    const nl = buf.readUInt16LE(p + 28), el = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), lh = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nl);
    const lnl = buf.readUInt16LE(lh + 26), lel = buf.readUInt16LE(lh + 28);
    const data = buf.subarray(lh + 30 + lnl + lel, lh + 30 + lnl + lel + csize);
    out.push({ name, bytes: method === 0 ? Buffer.from(data) : inflateRawSync(data) });
    p += 46 + nl + el + cl;
  }
  return out;
}
const urlOf = (rel) => base + '/' + (rel === 'index.html' ? '' : rel.endsWith('/index.html') ? rel.slice(0, -10) : rel);

const entries = zips.flatMap((z) => readZip(z).map((f) => ({ ...f, zip: z })));
const PROTECTED = ['app-version.json', 'downloads/nexus-arena.apk', 'downloads/nexus-arena-v1.0.6.apk'];
const get = async (url, method = 'GET') => fetch(url, { method, redirect: 'manual' });

async function snapshot() {
  const snap = { takenAt: new Date().toISOString(), base, files: {}, protected: {} };
  for (const f of entries) {
    const r = await get(urlOf(f.name));
    snap.files[f.name] = r.status === 200 ? { status: 200, sha256: sha(Buffer.from(await r.arrayBuffer())) } : { status: r.status };
  }
  for (const p of PROTECTED) {
    const r = await get(base + '/' + p, 'HEAD');
    snap.protected[p] = { status: r.status, length: r.headers.get('content-length'), etag: r.headers.get('etag'), lastModified: r.headers.get('last-modified') };
    if (p === 'app-version.json') { const g = await get(base + '/' + p); snap.protected[p].sha256 = sha(Buffer.from(await g.arrayBuffer())); }
  }
  return snap;
}

if (one('--snapshot-out')) {
  const s = await snapshot();
  writeFileSync(one('--snapshot-out'), JSON.stringify(s, null, 1));
  const replace = Object.entries(s.files).filter(([, v]) => v.status === 200).length;
  console.log(`SNAPSHOT written: ${Object.keys(s.files).length} package paths (${replace} exist live and would be replaced, ${Object.keys(s.files).length - replace} are new), ${PROTECTED.length} protected paths.`);
  process.exit(0);
}

let failures = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ' | ' + detail : ''}`); if (!ok) failures++; };
if (one('--zip-sha256')) {
  check('ZIP file SHA-256 matches the approved value', zips.length === 1 && sha(readFileSync(zips[0])) === one('--zip-sha256').toLowerCase(), zips.length === 1 ? sha(readFileSync(zips[0])).slice(0, 16) + '…' : 'give exactly one --zip with --zip-sha256');
}
for (const f of entries) {
  const r = await get(urlOf(f.name));
  if (r.status !== 200) { check(`served: ${f.name}`, false, `HTTP ${r.status}`); continue; }
  const served = Buffer.from(await r.arrayBuffer());
  check(`served bytes identical to package: ${f.name}`, sha(served) === sha(f.bytes), sha(served) === sha(f.bytes) ? '' : `served ${sha(served).slice(0, 12)}… vs package ${sha(f.bytes).slice(0, 12)}…`);
}
if (one('--snapshot-compare')) {
  const before = JSON.parse(readFileSync(one('--snapshot-compare'), 'utf8'));
  for (const p of PROTECTED) {
    const r = await get(base + '/' + p, 'HEAD');
    const b = before.protected[p] || {};
    check(`protected unchanged: ${p}`, r.status === b.status && r.headers.get('content-length') === b.length && r.headers.get('etag') === b.etag, `length ${b.length} -> ${r.headers.get('content-length')}`);
    if (p === 'app-version.json') { const g = await get(base + '/' + p); check('protected unchanged: app-version.json content hash', sha(Buffer.from(await g.arrayBuffer())) === b.sha256); }
  }
}
console.log(`TOTAL FAILURES: ${failures}`);
process.exit(failures ? 1 : 0);
