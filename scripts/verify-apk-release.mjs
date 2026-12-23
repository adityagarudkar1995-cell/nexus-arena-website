// NC83: release-order guard for the Android download. Static check of a BUILT tree; no network, no dependencies.
//   - 1.0.6 stays published, byte for byte, at both of its addresses
//   - only APK files listed in KNOWN are present, each with its recorded hash
//   - the APK named in site-config.mjs exists, and its version, size and hash match what the Download page prints
//   - every download link on every page points to that APK
//   - app-version.json names a published APK and is never ahead of the website links
// Usage: node scripts/verify-apk-release.mjs [--dist <dir>]     default: ./dist
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { APP } from '../content/site-config.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const dist = resolve(args.includes('--dist') ? args[args.indexOf('--dist') + 1] : join(root, 'dist'));
let failures = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ' | ' + detail : ''}`); if (!ok) failures++; };
const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');

// Every APK that may ever be in /downloads/. Both were signed with the same original certificate.
const V106 = { version: '1.0.6', code: 7, bytes: 62701097, sha256: '6f37283e1109f24250cc4096c9b09d6d5752c038b8b714f8db15b8bb90ea1f1c' };
const V107 = { version: '1.0.7', code: 8, bytes: 62057704, sha256: '9fca90412a67224410e6900754d3454eab44c257d11d2f90e1ead40b5bee85a3' };
const KNOWN = { 'nexus-arena.apk': V106, 'nexus-arena-v1.0.6.apk': V106, 'nexus-arena-v1.0.7.apk': V107 };
const fileOf = (url) => url.replace(/^https:\/\/nexusarena\.live/, '').split('?')[0].replace(/^\/?downloads\//, '');

const dir = join(dist, 'downloads');
const present = existsSync(dir) ? readdirSync(dir) : [];
check('1.0.6 is still published at both addresses', ['nexus-arena.apk', 'nexus-arena-v1.0.6.apk'].every((n) => present.includes(n)), present.join(', '));
for (const n of present) {
  const k = KNOWN[n];
  check(`downloads/${n}: known file, recorded size and SHA-256`, !!k && statSync(join(dir, n)).size === k.bytes && sha(join(dir, n)) === k.sha256, k ? k.version : 'unknown file');
}

const linked = KNOWN[fileOf(APP.url)];
check('site-config.mjs APP names a published, known APK', !!linked && present.includes(fileOf(APP.url)), APP.url);
if (linked) check('Download page facts match that file (version, build, size, SHA-256)', APP.version === linked.version && APP.code === linked.code && APP.sha256 === linked.sha256 && APP.sizeMb === (linked.bytes / 1e6).toFixed(1), `${APP.version} (${APP.code}) ${APP.sizeMb} MB`);

const pages = [];
const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (n.endsWith('.html')) pages.push(p); } };
walk(dist);
const links = pages.flatMap((p) => [...readFileSync(p, 'utf8').matchAll(/<a\b[^>]*href="([^"]*\.apk[^"]*)"[^>]*>/g)].map((m) => ({ href: '/' + m[1].replace(/^\//, ''), tag: m[0] })));
check('every download link opens the APK in site-config.mjs', links.length === 7 && links.every((l) => l.href === APP.url), `${links.length} links`);
check('every download link saves the file under the configured name', links.every((l) => l.tag.includes(`download="${APP.saveAs}"`)), APP.saveAs);

const v = JSON.parse(readFileSync(join(dist, 'app-version.json'), 'utf8'));
const announced = KNOWN[fileOf(v.apkUrl)];
check('app-version.json names a published APK and its own version and build', !!announced && present.includes(fileOf(v.apkUrl)) && v.latestVersionName === announced.version && v.latestVersionCode === announced.code, `${v.latestVersionName} (${v.latestVersionCode})`);
check('app-version.json is not ahead of the website links', v.latestVersionCode <= APP.code, `announced ${v.latestVersionCode}, linked ${APP.code}`);
check('app-version.json forces no update', v.forceUpdate === false && v.minSupportedVersionCode === 1);
console.log(`TOTAL FAILURES: ${failures}`);
process.exit(failures ? 1 : 0);
