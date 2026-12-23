// NC-46: FINAL-mode release gate. Exit 0 only when every condition below holds; otherwise exit 1 and
// print every reason. It cannot be satisfied by an environment variable or by editing one flag: approval
// must be an evidence-backed manifest bound to the exact content files (by SHA-256).
//
// Usage: node scripts/release-gate.mjs            (checks content/approval-manifest.json)
//
// content/approval-manifest.json shape (nothing here is ever generated or guessed by tooling):
// {
//   "contentSha256": "<sha256 of content/pages.mjs bytes + content/site-config.mjs bytes, see below>",
//   "approvals": [
//     { "role": "owner", "approvedBy": "<name>", "approvedOn": "YYYY-MM-DD", "evidenceFile": "<path>", "evidenceSha256": "<hex>" },
//     { "role": "legal", "approvedBy": "<name / firm>", "approvedOn": "YYYY-MM-DD", "evidenceFile": "<path>", "evidenceSha256": "<hex>" }
//   ],
//   "hostedFinancialState": { "statement": "<what was confirmed>", "evidenceFile": "<path>", "evidenceSha256": "<hex>" },
//   "thirdPartySdkDisclosure": { "decision": "<what the pages say about bundled SDKs>", "evidenceFile": "<path>", "evidenceSha256": "<hex>" }
// }
// Evidence paths are resolved relative to the repository root unless absolute.
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const reasons = [];
const fail = (m) => reasons.push(m);

// 1. Content flags and unresolved placeholders (read from the real source, not from generated output).
const cfgPath = join(root, 'content/site-config.mjs');
const pagesPath = join(root, 'content/pages.mjs');
const cfg = await import(pathToFileURL(cfgPath).href + '?g=' + Date.now());
const { PAGES } = await import(pathToFileURL(pagesPath).href + '?g=' + Date.now());
if (cfg.REVIEW_MODE !== false) fail('REVIEW_MODE is not false (pages are still drafts)');
let placeholders = 0;
for (const p of PAGES) placeholders += (p.body.match(/class="owner-field"/g) || []).length;
if (placeholders > 0) fail(`${placeholders} unresolved OWNER/LEGAL placeholders remain in content/pages.mjs`);

// 2. Approval manifest bound to the exact content.
const manifestPath = join(root, 'content/approval-manifest.json');
let m = null;
if (!existsSync(manifestPath)) fail('content/approval-manifest.json does not exist (no recorded owner/legal approval)');
else {
  try { m = JSON.parse(readFileSync(manifestPath, 'utf8')); } catch (e) { fail('approval manifest is not valid JSON'); }
}
const evidenceOk = (label, e) => {
  if (!e || typeof e !== 'object') return fail(`${label}: missing`);
  if (!e.evidenceFile || !e.evidenceSha256) return fail(`${label}: evidenceFile and evidenceSha256 are required`);
  const p = isAbsolute(e.evidenceFile) ? e.evidenceFile : join(root, e.evidenceFile);
  if (!existsSync(p)) return fail(`${label}: evidence file not found: ${e.evidenceFile}`);
  if (sha(readFileSync(p)) !== String(e.evidenceSha256).toLowerCase()) fail(`${label}: evidence file hash does not match`);
};
if (m) {
  const actual = sha(Buffer.concat([readFileSync(pagesPath), readFileSync(cfgPath)]));
  if (m.contentSha256 !== actual) fail(`approval is for different content (manifest ${String(m.contentSha256).slice(0, 12)}… vs current ${actual.slice(0, 12)}…)`);
  const roles = new Set();
  for (const a of m.approvals || []) {
    if (!a.approvedBy || !/^\d{4}-\d{2}-\d{2}$/.test(a.approvedOn || '')) fail(`approval (${a.role}): approvedBy and approvedOn (YYYY-MM-DD) are required`);
    evidenceOk(`approval (${a.role})`, a);
    roles.add(a.role);
  }
  // NC84 controlled owner publication route: the owner explicitly directed publication of
  // truthful FREE-ONLY informational pages while legal counsel review is deferred.
  // This is NOT a legal approval. Require independently hash-checked written
  // evidence of the owner's instruction and maintain the ordinary legal route.
  if (!roles.has('owner')) fail('no owner publication authority recorded');
  if (!roles.has('legal')) {
    const d = m.legalReviewDeferral;
    if (d?.status !== 'deferred_by_owner_for_free_only_information') {
      fail('no legal approval recorded and no evidenced owner-only deferral');
    } else {
      if (d.scope !== 'free_only_information_no_real_money') fail('owner legal-review deferral scope is not limited to free-only informational publication');
      evidenceOk('owner legal-review deferral (NOT a lawyer approval)', d);
      if (!m.hostedFinancialState?.statement?.includes('No active production function')) {
        fail('owner deferral requires explicit evidence that real-money production functions are inactive');
      }
      if (cfg.REVIEW_MODE !== false) fail('owner deferral cannot publish draft/placeholder content');
      console.log('LEGAL REVIEW: DEFERRED BY OWNER (not reviewed or approved by counsel).');
    }
  }
  if (!m.hostedFinancialState || !m.hostedFinancialState.statement) fail('hostedFinancialState.statement missing (the site says paid features are off; the hosted state must be confirmed)');
  evidenceOk('hostedFinancialState', m.hostedFinancialState);
  if (!m.thirdPartySdkDisclosure || !m.thirdPartySdkDisclosure.decision) fail('thirdPartySdkDisclosure.decision missing (bundled payment SDK disclosure decision)');
  evidenceOk('thirdPartySdkDisclosure', m.thirdPartySdkDisclosure);
}

if (reasons.length) {
  console.error('FINAL RELEASE GATE: BLOCKED');
  for (const r of reasons) console.error(' - ' + r);
  process.exit(1);
}
const legalReviewed = !!m?.approvals?.some((a) => a.role === 'legal');
console.log(`FINAL RELEASE GATE: PASS (${legalReviewed ? 'legal approved with evidence' : 'OWNER-ONLY FREE-INFO PUBLICATION; LEGAL REVIEW DEFERRED'}; content and evidence hashes verified).`);
