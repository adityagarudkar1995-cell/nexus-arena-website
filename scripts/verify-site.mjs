// Local verification: crawl a running static server (default http://127.0.0.1:4173) and the built dist/.
// Usage: node scripts/verify-site.mjs [baseUrl]
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const base = process.argv[2] || 'http://127.0.0.1:4173';

const APK_PATHS = [
  '/legal/privacy-policy.html', '/legal/terms-and-conditions.html', '/legal/refund-cancellation-policy.html',
  '/legal/withdrawal-payout-policy.html', '/legal/responsible-gaming.html', '/legal/fair-play-anti-fraud.html',
  '/legal/grievance-redressal.html', '/legal/payment-disclosures.html', '/legal/account-suspension-policy.html',
  '/legal/account-data-deletion.html', '/about.html', '/contact.html',
];
const results = [];
let failures = 0;
const check = (name, ok, detail = '') => {
  results.push(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ' | ' + detail : ''}`);
  if (!ok) failures++;
};
const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex').toUpperCase();

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const htmlFiles = walk(dist).filter((f) => f.endsWith('.html'));
const urlOf = (f) => '/' + relative(dist, f).split(sep).join('/');

// 1. The 12 URLs the shipped Android app opens
for (const p of APK_PATHS) {
  const g = await fetch(base + p);
  const h = await fetch(base + p, { method: 'HEAD' });
  const body = await g.text();
  check(`APK path GET ${p}`, g.status === 200 && /text\/html/.test(g.headers.get('content-type') || '') && /<h1[ >]/.test(body), `status=${g.status}`);
  check(`APK path HEAD ${p}`, h.status === 200, `status=${h.status}`);
}

// 2. Canonical routes, trailing-slash and bare forms
const canon = new Map();
for (const f of htmlFiles) {
  const html = readFileSync(f, 'utf8');
  const m = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map((x) => x[1]);
  const h1 = (html.match(/<h1[ >]/g) || []).length;
  const noAlt = [...html.matchAll(/<img\b(?![^>]*\balt=)[^>]*>/g)].length;
  // The error page is never indexed, so it has no canonical address and must say noindex instead.
  const addressOk = urlOf(f) === '/404.html' ? m.length === 0 && /name="robots" content="noindex/.test(html) : m.length === 1;
  check(`one canonical (404: none, noindex) + one h1 + lang + viewport: ${urlOf(f)}`, addressOk && h1 === 1 && /<html lang="en"/.test(html) && /name="viewport"/.test(html) && noAlt === 0, `canonical=${m.length} h1=${h1}`);
  if (m[0]) canon.set(urlOf(f), m[0]);
}
const canonValues = [...canon].filter(([u]) => u.endsWith('/index.html')).map(([, c]) => c);
check('no two index routes share a canonical URL', new Set(canonValues).size === canonValues.length, `${canonValues.length} index routes`);
for (const [u, c] of canon) {
  if (!u.endsWith('/index.html')) {
    const target = c.replace('https://nexusarena.live', '');
    check(`alias ${u} canonical -> existing page ${target}`, existsSync(join(dist, target, 'index.html')));
  }
}
for (const c of canonValues) {
  const p = c.replace('https://nexusarena.live', '') || '/';
  const g = await fetch(base + p);
  check(`canonical GET ${p}`, g.status === 200, `status=${g.status}`);
}

// 3. Internal link crawl
const seen = new Set();
const bad = [];
for (const f of htmlFiles) {
  const html = readFileSync(f, 'utf8');
  for (const m of html.matchAll(/\bhref="([^"]+)"/g)) {
    let href = m[1];
    if (/^(mailto:|tel:|data:|https?:\/\/(?!nexusarena\.live))/.test(href) || href.startsWith('#')) continue;
    href = href.replace('https://nexusarena.live', '').split('#')[0].split('?')[0];
    if (!href) continue;
    if (!href.startsWith('/')) href = '/' + relative(dist, join(dirname(f), href)).split(sep).join('/');
    const key = href;
    if (seen.has(key)) continue;
    seen.add(key);
    const r = await fetch(base + key, { method: 'HEAD' });
    if (r.status >= 400) bad.push(`${key} (${r.status}) from ${urlOf(f)}`);
  }
}
check(`internal links resolve (${seen.size} unique targets)`, bad.length === 0, bad.join('; '));
for (const f of htmlFiles) {
  const html = readFileSync(f, 'utf8');
  for (const m of html.matchAll(/href="#([^"]+)"/g)) {
    check(`fragment #${m[1]} exists in ${urlOf(f)}`, new RegExp(`id="${m[1]}"`).test(html));
  }
}

// 4. Draft metadata inventory (informational: which built pages are still review drafts)
const drafts = htmlFiles.filter((f) => /class="review-banner"/.test(readFileSync(f, 'utf8'))).map(urlOf);
const placeholders = htmlFiles.filter((f) => /class="owner-field"/.test(readFileSync(f, 'utf8'))).map(urlOf);
results.push(`INFO | pages with review banner: ${drafts.length}`);
results.push(`INFO | pages with unresolved placeholders: ${placeholders.length}`);
const homeHtml = readFileSync(join(dist, 'index.html'), 'utf8');
check('homepage has no review banner / noindex / owner placeholder', !/review-banner|noindex|owner-field/.test(homeHtml));
check('no unsupported-game claims on homepage', !/BGMI|PUBG|Call of Duty|COD Mobile/i.test(homeHtml));
for (const f of htmlFiles) {
  const html = readFileSync(f, 'utf8');
  check(`no unsupported-game/payment-provider claims: ${urlOf(f)}`, !/BGMI|PUBG|COD Mobile|Cashfree|Razorpay|instant payout|14 business days|forfeit/i.test(html.replace(/not affiliated[^.]*\./gi, '').replace(/does not offer withdrawals, payouts or instant payouts/gi, '')));
}

// 5. Preservation
const apkBase = '6F37283E1109F24250CC4096C9B09D6D5752C038B8B714F8DB15B8BB90EA1F1C';
for (const rel of ['downloads/nexus-arena.apk', 'downloads/nexus-arena-v1.0.6.apk']) {
  check(`dist/${rel} sha256 == baseline`, sha(join(dist, rel)) === apkBase);
  check(`public/${rel} sha256 == baseline`, sha(join(root, 'public', rel)) === apkBase);
}
check('dist/app-version.json equals public/app-version.json', sha(join(dist, 'app-version.json')) === sha(join(root, 'public/app-version.json')));
// NC83: which version may be announced or linked at each release stage is checked by scripts/verify-apk-release.mjs.
for (const rel of ['/downloads/nexus-arena.apk', '/downloads/nexus-arena-v1.0.6.apk', '/app-version.json']) {
  const r = await fetch(base + rel, { method: 'HEAD' });
  check(`HEAD ${rel}`, r.status === 200, `status=${r.status} length=${r.headers.get('content-length')}`);
}

// 6. NC-09 accessibility regressions (static CSS checks)
const legalCss = readFileSync(join(dist, 'legal/legal-style.css'), 'utf8');
check('legal css: purple text uses AA-safe --accent-purple-text', /--accent-purple-text:\s*#bb5cff/i.test(legalCss) && !/\.legal-badge\s*\{[^}]*color:\s*var\(--accent-purple\)/.test(legalCss) && !/\.warning-box h3\s*\{[^}]*color:\s*var\(--accent-purple\)/.test(legalCss));
check('legal css: headings can break long words (reflow @320px/200%)', /\.legal-container h1,\s*\.legal-container h2\s*\{\s*overflow-wrap:\s*anywhere/.test(legalCss) && /\.legal-footer a,\s*\.legal-footer p\s*\{\s*overflow-wrap:\s*anywhere/.test(legalCss));
const homeCssFiles = readdirSync(join(dist, 'assets')).filter((n) => n.endsWith('.css'));
check('home css: scroll-padding-top clears fixed navbar', homeCssFiles.some((n) => /scroll-padding-top:\s*(8\d|9\d|1\d\d)px/.test(readFileSync(join(dist, 'assets', n), 'utf8'))));

// Privacy guard: the ONLY email address allowed anywhere in the built site is the public support address.
// (The Udyam certificate's personal email must never be published.)
{
  const ALLOWED_EMAIL = 'booyahbattle.esports@gmail.com';
  const found = new Set();
  const walk = (dir) => {
    for (const n of readdirSync(dir)) {
      const p = join(dir, n);
      if (statSync(p).isDirectory()) { walk(p); continue; }
      if (!/\.(html|js|css|json|xml|txt|webmanifest|svg)$/i.test(n)) continue;
      if (/^LICENSE-.*-OFL-1\.1\.txt$/.test(n)) continue; // font licences must ship unchanged, including the foundry's own address
      for (const m of readFileSync(p, 'utf8').matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g)) found.add(m[0].toLowerCase());
    }
  };
  walk(dist);
  const extra = [...found].filter((e) => e !== ALLOWED_EMAIL);
  check('privacy: only the public support email appears in dist', extra.length === 0 && found.has(ALLOWED_EMAIL), extra.length ? `${extra.length} unexpected address(es)` : '');
}

console.log(results.join('\n'));
console.log(`\nTOTAL FAILURES: ${failures}`);
process.exit(failures ? 1 : 0);
