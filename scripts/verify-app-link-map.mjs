// NC76: byte-for-byte check that every URL the Android app opens exists on the website.
// Source of truth: apps/mobile_flutter/lib/services/legal_links_service.dart (LegalLink(title, path) constants).
// The app builds each URL as  <AppConfig.publicWebsiteBaseUrl>/<path>  (default https://nexusarena.live), so this check
// resolves every path the way a static host does: an exact file wins, a trailing "/" means that directory's index.html,
// and nothing else is rewritten. A "clean alias" can therefore never hide a missing exact file.
//
// Usage: node scripts/verify-app-link-map.mjs [--dist <dir>] [--dart <legal_links_service.dart>]
//   default --dist  = ./public (the generated pages; for a release check pass the unpacked A+C+B tree)
//   default --dart  = apps/mobile_flutter/lib/services/legal_links_service.dart of the platform repository: the checkout named by the
//                     environment variable NEXUS_PLATFORM_DIR, or a folder called `platform` next to this one
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAGES } from '../content/pages.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const val = (f, d) => (args.includes(f) ? args[args.indexOf(f) + 1] : d);
const dist = resolve(val('--dist', join(root, 'public')));
const platform = process.env.NEXUS_PLATFORM_DIR ?? join(root, '..', 'platform');
const dart = resolve(val('--dart', join(platform, 'apps', 'mobile_flutter', 'lib', 'services', 'legal_links_service.dart')));

// The 13 paths the shipped app opens, pinned here so any drift in the Dart file (or in this site) is a loud failure.
const PINNED = [
  'legal/privacy-policy.html', 'legal/terms-and-conditions.html', 'legal/refund-cancellation-policy.html', 'tournament-rules/',
  'legal/withdrawal-payout-policy.html', 'legal/responsible-gaming.html', 'legal/fair-play-anti-fraud.html', 'legal/grievance-redressal.html',
  'legal/payment-disclosures.html', 'legal/account-suspension-policy.html', 'legal/account-data-deletion.html', 'about.html', 'contact.html',
];

let failures = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ' | ' + detail : ''}`); if (!ok) failures++; };

check('Dart link source exists', existsSync(dart), dart);
if (!existsSync(dart)) {
  console.log('Without the app source there is nothing to compare. Set NEXUS_PLATFORM_DIR to a checkout of the platform repository, or pass --dart <file>.');
  process.exit(1);
}
const src = readFileSync(dart, 'utf8');
const found = [...src.matchAll(/LegalLink\(\s*'([^']*)'\s*,\s*'([^']*)'\s*,?\s*\)/g)].map((m) => ({ title: m[1], path: m[2] }));
check('app declares exactly 13 website paths', found.length === 13, `found ${found.length}`);
check('app base URL is https://nexusarena.live', /defaultValue:\s*'https:\/\/nexusarena\.live'/.test(readFileSync(join(dirname(dart), '..', 'config', 'app_config.dart'), 'utf8')));
check('app paths equal the pinned 13 (same strings, same order-independent set)', JSON.stringify(found.map((f) => f.path).sort()) === JSON.stringify([...PINNED].sort()),
  `extra: ${found.map((f) => f.path).filter((p) => !PINNED.includes(p)).join(',') || '-'}; missing: ${PINNED.filter((p) => !found.some((f) => f.path === p)).join(',') || '-'}`);

// Every pinned path must be produced by the page generator (alias or canonical directory) ...
const aliasSet = new Set(PAGES.flatMap((p) => p.aliases));
const dirSet = new Set(PAGES.map((p) => `${p.slug}/`));
for (const p of PINNED) check(`generator produces ${p}`, aliasSet.has(p) || dirSet.has(p));

// ... and must resolve to a real file in the tree being checked, with the page's own h1.
const resolveLikeHost = (p) => {
  const file = p.endsWith('/') ? join(dist, p, 'index.html') : join(dist, p);
  return existsSync(file) && statSync(file).isFile() ? file : null;
};
for (const p of PINNED) {
  const f = resolveLikeHost(p);
  check(`https://nexusarena.live/${p} resolves to an exact file`, !!f, f ? f.replace(dist, '<dist>') : 'missing');
  if (f) {
    const html = readFileSync(f, 'utf8');
    check(`${p}: one <h1>, a <title>, lang="en"`, (html.match(/<h1[ >]/g) || []).length === 1 && /<title>[^<]+<\/title>/.test(html) && /<html lang="en"/.test(html));
  }
}
// Aliases must not be confused with a different page: alias and canonical bodies must carry the same h1.
for (const pg of PAGES) {
  for (const a of pg.aliases) {
    const fa = resolveLikeHost(a), fc = resolveLikeHost(`${pg.slug}/`);
    if (!fa || !fc) continue;
    const h = (t) => (t.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1];
    check(`${a} and /${pg.slug}/ are the same page`, h(readFileSync(fa, 'utf8')) === h(readFileSync(fc, 'utf8')));
  }
}
console.log(`TOTAL FAILURES: ${failures}`);
process.exit(failures ? 1 : 0);
