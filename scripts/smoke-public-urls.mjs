// NC-45: public URL smoke test. Read-only GET/HEAD requests; never writes, never logs in.
// Usage: node scripts/smoke-public-urls.mjs [--base https://nexusarena.live] [--final]
//   default  : pages may carry the draft banner/noindex (REVIEW_MODE release candidate)
//   --final  : pages must NOT carry draft banners, owner/legal markers or noindex (approved release)
// Exit code 1 on any failure. Only report "publicly verified" when this passes against the real https base.
const args = process.argv.slice(2);
const base = (args.includes('--base') ? args[args.indexOf('--base') + 1] : 'https://nexusarena.live').replace(/\/$/, '');
const final = args.includes('--final');
const isLocal = /^http:\/\/(127\.0\.0\.1|localhost)/.test(base);

// The ten app-linked policies + the pages Cashfree/merchant review reads. title = expected <title> prefix.
const PAGES = [
  ['/legal/privacy-policy.html', 'Privacy Policy'],
  ['/legal/terms-and-conditions.html', 'Terms'],
  ['/legal/refund-cancellation-policy.html', 'Refund'],
  ['/legal/withdrawal-payout-policy.html', 'Withdrawals'],
  ['/legal/responsible-gaming.html', 'Responsible'],
  ['/legal/fair-play-anti-fraud.html', 'Fair Play'],
  ['/legal/grievance-redressal.html', 'Grievance'],
  ['/legal/payment-disclosures.html', 'Payment'],
  ['/legal/account-suspension-policy.html', 'Account Suspension'],
  ['/legal/account-data-deletion.html', 'Account'],
  ['/tournament-rules/', 'Tournament Rules'],
  ['/about.html', 'About'],
  ['/contact.html', 'Contact'],
];
const FOOTER = ['/about/', '/contact/', '/privacy-policy/', '/terms-of-service/', '/refund-cancellation-policy/',
  '/account-data-deletion/', '/grievance-redressal/', '/tournament-rules/', '/fair-play-policy/',
  '/responsible-participation/', '/account-suspension-policy/', '/payment-information/', '/withdrawals-and-availability/', '/service-delivery/', '/support/', '/download/'];

let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ' | ' + detail : ''}`);
  if (!ok) failures++;
};
const text = (h) => h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const get = (p) => fetch(base + p, { redirect: 'manual' });

check('base is https (or explicit local preview)', base.startsWith('https://') || isLocal, base);
const seenCss = new Set();
for (const [path, titleHint] of PAGES) {
  let r;
  try { r = await get(path); } catch (e) { check(`${path}: reachable`, false, e.message); continue; }
  const html = await r.text();
  const body = text(html);
  const title = (html.match(/<title>([^<]*)/) || [])[1] || '';
  check(`${path}: HTTP 200, no redirect`, r.status === 200, `status=${r.status}`);
  check(`${path}: HTML content-type`, /text\/html/.test(r.headers.get('content-type') || ''));
  check(`${path}: not the hosting-provider 404`, !/does not exist|not found/i.test(title) && !/This Page Does Not Exist/i.test(html));
  check(`${path}: title contains "${titleHint}"`, title.toLowerCase().includes(titleHint.toLowerCase()), title.trim());
  check(`${path}: substantial content (>=1500 chars) and one h1`, body.length >= 1500 && (html.match(/<h1[ >]/g) || []).length === 1, `${body.length} chars`);
  check(`${path}: viewport meta (mobile rendering prerequisite)`, /name="viewport"/.test(html));
  check(`${path}: no login/password form`, !/type=["']password["']/i.test(html));
  // /legal/*.html, /about.html and /contact.html are permanent app-link aliases: "noindex, follow" plus a canonical to the clean route is intended
  // even in a final release (duplicate-content control), so it is not a draft marker on those paths.
  const aliasNoindexOk = (path.startsWith('/legal/') || path === '/about.html' || path === '/contact.html') && /name="robots" content="noindex, follow"/.test(html) && /<link rel="canonical"/.test(html);
  const draft = /Draft for owner and legal review|OWNER TO SUPPLY|OWNER TO CONFIRM|LEGAL REVIEW REQUIRED/i.test(html) || (/name="robots" content="noindex/i.test(html) && !aliasNoindexOk);
  if (final) check(`${path}: no draft banner / placeholder / noindex (final)`, !draft);
  else check(`${path}: draft marker present (release candidate must stay marked)`, draft);
  for (const m of html.matchAll(/(?:href)="(\/[^"#?]*\.css)"/g)) seenCss.add(m[1]);
}
for (const css of seenCss) {
  const r = await get(css);
  check(`stylesheet ${css}: 200 text/css`, r.status === 200 && /text\/css/.test(r.headers.get('content-type') || ''), `status=${r.status}`);
}
for (const p of FOOTER) {
  const r = await get(p);
  check(`footer target ${p}: 200`, r.status === 200, `status=${r.status}`);
}
// NC-46: homepage and legacy routes. Draft markers are NOT expected here (they are existing public pages or
// compatibility routes); content must still be real, and in --final mode must not contradict the approved policies.
const CONTRADICTION = /\b(BGMI|PUBG|Call of Duty|Krafton|Activision)\b|\b\d+\s*(?:business\s+)?days\b|forfeit|non-?refundable|free[- ]to[- ]play/i;
for (const [path, titleHint] of [['/', 'NEXUS ARENA'], ['/privacy-policy/', 'Privacy'], ['/terms-of-service/', 'Terms']]) {
  let r;
  try { r = await get(path); } catch (e) { check(`${path}: reachable`, false, e.message); continue; }
  const html = await r.text();
  const body = text(html);
  const title = (html.match(/<title>([^<]*)/) || [])[1] || '';
  check(`${path}: HTTP 200, no redirect, real content, not the host 404`, r.status === 200 && body.length >= 1500 && !/This Page Does Not Exist/i.test(html), `status=${r.status} ${body.length} chars`);
  check(`${path}: title contains "${titleHint}"`, title.toLowerCase().includes(titleHint.toLowerCase()), title.trim());
  check(`${path}: no password form`, !/type=["']password["']/i.test(html));
  if (final) {
    const m = (path === '/' ? body : body).match(CONTRADICTION);
    check(`${path}: no legacy contradiction (other games, day-count promises, forfeiture, free-to-play) (final)`, !m, m ? `found "${m[0]}"` : '');
    check(`${path}: no draft banner or placeholder (final)`, !/Draft for owner and legal review|OWNER TO SUPPLY|OWNER TO CONFIRM|LEGAL REVIEW REQUIRED/.test(html));
  }
}
// Account deletion must give a usable request route; support address must be present on About/Contact
const del = await (await get('/legal/account-data-deletion.html')).text();
check('account deletion page names the request e-mail route', /mailto:|@/.test(del) && /delete|deletion/i.test(del));
// Published APK metadata must be untouched by a policy release: report only, never compare to a guess
const v = await get('/app-version.json');
let ver = '';
try { ver = JSON.parse(await v.text()).latestVersionName; } catch {}
check('app-version.json still served and parses', v.status === 200 && !!ver, `latestVersionName=${ver}`);
console.log(`TOTAL FAILURES: ${failures}`);
process.exit(failures ? 1 : 0);
