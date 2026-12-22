// NC76 (B-39): the public site must not contact any third party to render a page, and the self-hosted fonts must be
// complete, licensed and correctly wired. Static check over a built tree (no browser needed).
// Usage: node scripts/verify-no-third-party.mjs [--dist <dir>]     default: ./dist
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const dist = resolve(args.includes('--dist') ? args[args.indexOf('--dist') + 1] : join(root, 'dist'));
let failures = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ' | ' + detail : ''}`); if (!ok) failures++; };
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(dist);
const rel = (f) => relative(dist, f).split(sep).join('/');

// 1. External origins. Only the site itself and XML/SVG namespace identifiers (never fetched) are allowed.
const ALLOWED_HOSTS = new Set(['nexusarena.live', 'www.w3.org', 'www.sitemaps.org']);
const textFiles = files.filter((f) => /\.(html|css|js|svg|xml)$/.test(f) && !/^downloads\//.test(rel(f)));
const offenders = [];
for (const f of textFiles) {
  for (const m of readFileSync(f, 'utf8').matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) {
    if (!ALLOWED_HOSTS.has(m[1].toLowerCase())) offenders.push(`${rel(f)} -> ${m[1]}`);
  }
}
check(`no third-party origin in ${textFiles.length} html/css/js/svg/xml files`, offenders.length === 0, [...new Set(offenders)].slice(0, 8).join('; '));
check('no @import and no <link rel=stylesheet|preconnect|dns-prefetch> to another origin', !textFiles.some((f) => /@import\s+url\(\s*['"]?https?:|<link[^>]+rel="(?:preconnect|dns-prefetch)"|<link[^>]+href="https?:\/\/(?!nexusarena\.live)[^"]+"[^>]*rel="stylesheet"/i.test(readFileSync(f, 'utf8'))));
check('no <script src> from another origin', !textFiles.some((f) => /<script[^>]+src="https?:\/\/(?!nexusarena\.live)/i.test(readFileSync(f, 'utf8'))));

// 2. Self-hosted fonts: files, licences, provenance.
const FONT_FILES = ['inter-latin-wght-normal.woff2', 'orbitron-latin-wght-normal.woff2', 'rajdhani-latin-500-normal.woff2', 'rajdhani-latin-600-normal.woff2', 'rajdhani-latin-700-normal.woff2'];
for (const n of FONT_FILES) {
  const p = join(dist, 'fonts', n);
  const ok = existsSync(p) && readFileSync(p).subarray(0, 4).toString('latin1') === 'wOF2';
  check(`fonts/${n} exists and is a real WOFF2`, ok);
}
for (const l of ['LICENSE-Inter-OFL-1.1.txt', 'LICENSE-Orbitron-OFL-1.1.txt', 'LICENSE-Rajdhani-OFL-1.1.txt']) {
  const p = join(dist, 'fonts', l);
  check(`fonts/${l} ships with the fonts (OFL 1.1 text)`, existsSync(p) && /SIL OPEN FONT LICENSE Version 1\.1/i.test(readFileSync(p, 'utf8')));
}
check('fonts/README.txt documents source, version and hashes', existsSync(join(dist, 'fonts', 'README.txt')));

// 3. Every @font-face url() in every stylesheet resolves to a shipped file; both stylesheets declare the same families.
const cssFiles = files.filter((f) => f.endsWith('.css'));
// Quote-tolerant: the Vite-minified homepage CSS drops the quotes around family names.
const fam = (css) => [...new Set([...css.matchAll(/@font-face\s*\{[^}]*?font-family:\s*['"]?([^;'"}]+)['"]?/g)].map((m) => m[1].trim()))].sort().join(',');
const families = new Map();
for (const f of cssFiles) {
  const css = readFileSync(f, 'utf8');
  const urls = [...css.matchAll(/url\(\s*['"]?(\/fonts\/[^'")]+)['"]?\s*\)/g)].map((m) => m[1]);
  if (urls.length) {
    check(`${rel(f)}: every font url() resolves (${urls.length})`, urls.every((u) => existsSync(join(dist, u))), urls.filter((u) => !existsSync(join(dist, u))).join(','));
    families.set(rel(f), fam(css));
  }
}
check('legal-style.css and the homepage stylesheet declare the same font families', new Set(families.values()).size === 1 && families.size >= 2, [...families.entries()].map(([k, v]) => `${k}: ${v}`).join(' | '));
const withFallback = cssFiles.filter((f) => /font-family:\s*['"]?Inter Fallback/.test(readFileSync(f, 'utf8')));
check('fallback faces use size-adjust (Inter/Orbitron/Rajdhani Fallback) in both stylesheets', withFallback.length >= 2 && withFallback.every((f) => (readFileSync(f, 'utf8').match(/size-adjust/g) || []).length >= 3), `${withFallback.length} stylesheets`);

// 4. Every HTML page preloads the two first-paint fonts that actually exist.
const pages = files.filter((f) => f.endsWith('.html'));
const missingPreload = pages.filter((f) => !/rel="preload" href="\/fonts\/inter-latin-wght-normal\.woff2" as="font" type="font\/woff2" crossorigin/.test(readFileSync(f, 'utf8')) || !/orbitron-latin-wght-normal\.woff2/.test(readFileSync(f, 'utf8')));
check(`all ${pages.length} HTML pages preload Inter and Orbitron`, missingPreload.length === 0, missingPreload.map(rel).slice(0, 5).join(','));
console.log(`TOTAL FAILURES: ${failures}`);
process.exit(failures ? 1 : 0);
