// NC-44: content-level check of the ten app-linked policy pages in dist/ (not just status codes).
// Usage: node scripts/verify-legal-content.mjs   (run after `npm run build`)
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'dist');
const PAGES = {
  'Privacy Policy': 'legal/privacy-policy.html',
  'Terms & Conditions': 'legal/terms-and-conditions.html',
  'Refund & Cancellation': 'legal/refund-cancellation-policy.html',
  'Withdrawal & Payout': 'legal/withdrawal-payout-policy.html',
  'Responsible Gaming': 'legal/responsible-gaming.html',
  'Fair Play & Anti-Fraud': 'legal/fair-play-anti-fraud.html',
  'Grievance Redressal': 'legal/grievance-redressal.html',
  'Payment Disclosures': 'legal/payment-disclosures.html',
  'Account Suspension & Ban': 'legal/account-suspension-policy.html',
  'Account & Data Deletion': 'legal/account-data-deletion.html',
  'Tournament Rules': 'tournament-rules/index.html',
};
let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ' | ' + detail : ''}`);
  if (!ok) failures++;
};
const text = (html) =>
  html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

for (const [label, rel] of Object.entries(PAGES)) {
  const file = join(dist, rel);
  if (!existsSync(file)) { check(`${label}: file exists`, false, rel); continue; }
  const html = readFileSync(file, 'utf8');
  const body = text(html);
  const h2 = (html.match(/<h2[ >]/g) || []).length;
  check(`${label}: substantive text (>=1500 chars)`, body.length >= 1500, `${body.length} chars`);
  check(`${label}: one h1, >=3 h2 sections`, (html.match(/<h1[ >]/g) || []).length === 1 && h2 >= 3, `h2=${h2}`);
  check(`${label}: no lorem ipsum / TODO / undefined`, !/lorem ipsum|\bTODO\b|\bundefined\b|\[object Object\]/i.test(body));
  check(`${label}: no login/auth redirect or form`, !/<meta[^>]+http-equiv=["']refresh/i.test(html) && !/type=["']password["']/i.test(html) && !/location\.(href|replace)\s*=/.test(html));
  check(`${label}: states effective/last-updated date`, /last updated|effective/i.test(body));
  check(`${label}: viewport meta (mobile)`, /name="viewport"/.test(html));
  check(`${label}: does not claim Cashfree is live/approved`, !/cashfree[^.]{0,80}(is live|approved|certified|partner)/i.test(body));
  const links = [...html.matchAll(/href="(\/[^"#?]*)"/g)].map((m) => m[1]);
  const broken = links.filter((l) => {
    if (/\.(css|js|png|ico|svg|webp|apk|json|xml|txt)$/.test(l)) return !existsSync(join(dist, l));
    const cands = [l, l + '.html', join(l, 'index.html')];
    return !cands.some((c) => existsSync(join(dist, c)) && !c.endsWith('/'));
  });
  check(`${label}: internal links resolve`, broken.length === 0, broken.join(', '));
}
console.log(`TOTAL FAILURES: ${failures}`);
process.exit(failures ? 1 : 0);
