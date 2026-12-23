// NC-46: content-consistency checks (not existence checks). Detects product-claim contradictions that the
// NC-44/45 verifiers cannot see.
// Usage: node scripts/verify-consistency.mjs [--dist <dir>] [--final]
//        node scripts/verify-consistency.mjs --live https://nexusarena.live   (read-only GETs; legacy pages are expected to FAIL)
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative, resolve, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { APP } from '../content/site-config.mjs';

const args = process.argv.slice(2);
const val = (f) => (args.includes(f) ? args[args.indexOf(f) + 1] : null);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const final = args.includes('--final');
const live = val('--live');
const distDir = resolve(val('--dist') || join(root, 'dist'));

let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ' | ' + detail : ''}`);
  if (!ok) failures++;
};
const strip = (h) => h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const mainText = (h) => {
  const m = h.match(/<main[\s\S]*?<\/main>/);
  return strip((m ? m[0] : h).replace(/<div class="review-banner"[\s\S]*?<\/div>/, ''));
};

// ---- load pages
const pages = [];
if (live) {
  for (const p of ['/', '/privacy-policy/', '/terms-of-service/', '/legal/privacy-policy.html', '/about.html']) {
    const r = await fetch(live.replace(/\/$/, '') + p, { redirect: 'manual' });
    pages.push({ url: p, html: r.status === 200 ? await r.text() : '', status: r.status });
  }
} else {
  const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
  for (const f of walk(distDir).filter((f) => f.endsWith('.html'))) {
    const rel = relative(distDir, f).split(sep).join('/');
    pages.push({ url: '/' + (rel.endsWith('/index.html') ? rel.slice(0, -10) : rel === 'index.html' ? '' : rel), html: readFileSync(f, 'utf8'), status: 200 });
  }
}
check('pages loaded', pages.length > 0 && pages.every((p) => p.status === 200), `${pages.length} pages`);

// ---- rules: [name, regex, applies-to predicate]
const legalLike = (u) => /^\/(legal\/|privacy-policy|terms-of-service|refund|account-|grievance|fair-play|responsible|payment-|withdrawals|tournament-rules|about|contact|service-delivery|support|download)/.test(u);
const RULES = [
  ['no other-game claims (BGMI/PUBG/Call of Duty/Krafton/Activision)', /\b(BGMI|PUBG|Call of Duty|COD Mobile|Krafton|Activision)\b/i, () => true],
  ['no unsupported free-only marketing (free-to-play / free tournaments)', /free[- ]to[- ]play|free tournaments?|100% free|completely free/i, () => true],
  ['no conflicting deletion/response timeline in days or hours', /\b(?:within\s+)?\d+\s*(?:business\s+|working\s+)?(?:days?|hours?)\b/i, legalLike],
  ['no unconditional refund/forfeiture claim', /(?:will be|are|is) refunded|non-?refundable|forfeit/i, legalLike],
  ['no payment-provider name (no partnership/integration claim)', /cashfree|razorpay|paytm|phonepe|vyapar/i, () => true],
  ['no positive financial-availability claim', /(?:deposits?|withdrawals?|payouts?)\s+(?:are|is)\s+(?:now\s+)?(?:available|live|open|supported)/i, () => true],
  // NC81: owner instruction of 23 Dec 2026 (nothing unconfirmed on a public page).
  ['no telephone number (none is confirmed for publication)', /\+91[\s-]?\d|\b[6-9]\d{4}[\s-]?\d{5}\b/, () => true],
  ['no "esports" or official-recognition wording', /\be-?sports?\b(?!@)|officially recogni[sz]ed|official partner|garena partner/i, () => true],
  ['no crash-log collection claim', /crash logs?/i, () => true],
  ['no legal-approval / licence / certification claim', /legally approved|government approved|licensed by|certified by|rng certified|registered e-?sports/i, () => true],
];
for (const pg of pages) {
  const text = mainText(pg.html) + ' ' + (pg.html.match(/<title>[^<]*/) || [''])[0];
  for (const [name, re, applies] of RULES) {
    if (!applies(pg.url)) continue;
    const m = text.match(re);
    check(`${pg.url}: ${name}`, !m, m ? `found "${m[0].slice(0, 60)}"` : '');
  }
}

if (!live) {
  // ---- canonical / title / route consistency
  const byUrl = new Map(pages.map((p) => [p.url, p]));
  for (const pg of pages) {
    if (!legalLike(pg.url)) continue;
    const canon = [...pg.html.matchAll(/<link rel="canonical" href="https:\/\/nexusarena\.live([^"]*)"/g)].map((m) => m[1]);
    check(`${pg.url}: exactly one canonical`, canon.length === 1);
    const title = (pg.html.match(/<title>([^<]*)/) || [])[1] || '';
    const h1 = strip((pg.html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || '');
    check(`${pg.url}: title and h1 agree on the page name`, title.toLowerCase().replace(/[^a-z]/g, '').includes(h1.toLowerCase().replace(/[^a-z]/g, '').slice(0, 12)) && h1.length > 0, `${h1} / ${title.trim()}`);
    if (pg.url.startsWith('/legal/') && canon[0]) {
      const clean = byUrl.get(canon[0]);
      check(`${pg.url}: alias content identical to canonical ${canon[0]} (single source of truth)`, !!clean && mainText(clean.html) === mainText(pg.html));
    }
  }
  // ---- NC81: every download link on every page is the one published APK described in site-config.mjs
  const dl = pages.flatMap((p) => [...p.html.matchAll(/href="\/?(downloads\/[^"]*)"/g)].map((m) => [p.url, '/' + m[1]]));
  check('every download link is the published APK from site-config.mjs', dl.length >= 6 && dl.every(([, h]) => h === APP.url), `${dl.length} links; ${dl.filter(([, h]) => h !== APP.url).map((x) => x.join(' -> ')).slice(0, 3).join('; ')}`);
  // ---- NC-47: homepage must carry the merchant-transparency content and reach every required policy
  const home = byUrl.get('/');
  check('homepage present', !!home);
  if (home) {
    const t = mainText(home.html);
    // NC70: production has no join-tournament / update-my-roster function, so the homepage must say registration is
    // unavailable and must not claim joining, competing or room access as a current feature.
    check('homepage states what is offered in the app', /Offered in the app/.test(t) && /Tournament registration, and the match-room access that depends on it, is not currently available/.test(t));
    check('homepage makes no current registration / competing / leaderboard claim (NC70)', !/registration where a tournament is open|room details shown in the app to registered players|compete in Solo|Compete in Solo|Climb the leaderboard|see which tournaments are open right now|Ready to Compete/.test(t + ' ' + home.html));
    check('homepage discloses that wallet / entry-fee / prize / withdrawal functions exist in the software', /contains a wallet and functions for entry fees, prize settlement and withdrawals/.test(t));
    check('homepage states current availability of paid features without promising them', /not currently available/.test(t) && /only after the required legal and payment-provider approvals/.test(t));
    check('homepage makes no licence/approval claim and claims no provider partnership', /No gaming licence, registration or determination/.test(t) && /claims no payment-provider partnership or approval/.test(t));
    const hrefs = new Set([...home.html.matchAll(/href="(\/[^"#?]*)"/g)].map((m) => m[1]));
    for (const need of ['/privacy-policy/', '/terms-of-service/', '/refund-cancellation-policy/', '/payment-information/', '/withdrawals-and-availability/', '/grievance-redressal/', '/account-data-deletion/', '/contact/', '/about/', '/tournament-rules/', '/fair-play-policy/', '/responsible-participation/', '/account-suspension-policy/', '/support/', '/download/', '/service-delivery/']) {
      check(`homepage links to ${need}`, hrefs.has(need));
    }
    check('homepage has a support e-mail link', /href="mailto:booyahbattle\.esports@gmail\.com"/.test(home.html));
  }
  // ---- final mode
  if (final) {
    for (const pg of pages.filter((p) => legalLike(p.url) || p.url === '/')) {
      const alias = pg.url.startsWith('/legal/') || pg.url === '/about.html' || pg.url === '/contact.html'; // permanent app-link aliases; canonical checked above
      check(`${pg.url}: no draft banner (final)`, !/Draft for owner and legal review/.test(pg.html));
      check(`${pg.url}: no OWNER/LEGAL placeholder (final)`, !/OWNER TO SUPPLY|OWNER TO CONFIRM|LEGAL REVIEW REQUIRED|owner-field/.test(pg.html));
      const robots = (pg.html.match(/<meta name="robots" content="([^"]*)"/) || [])[1] || '';
      check(`${pg.url}: ${alias ? 'alias may be "noindex, follow" only' : 'indexable'} (final)`, alias ? robots === '' || robots === 'noindex, follow' : !/noindex/i.test(robots), robots || 'no robots meta');
    }
  }
}
console.log(`TOTAL FAILURES: ${failures}`);
process.exit(failures ? 1 : 0);
