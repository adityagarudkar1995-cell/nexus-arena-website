// Shared constants for the generated merchant/legal pages.
// REVIEW_MODE = true  -> every generated page carries a visible "draft for owner/legal review"
//                        banner and <meta name="robots" content="noindex">, and the sitemap is NOT
//                        extended.
// NC81 (23 Dec 2026): false. The owner authorised conservative, factual wording for an accurate public
// release (NC81 master prompt, phases 1 and 2), and no placeholder is left. This is an OWNER editorial
// decision. No counsel has reviewed the pages; scripts/release-gate.mjs still reports that separately.
export const REVIEW_MODE = false;

export const SITE = 'https://nexusarena.live';
export const BRAND = 'Nexus Arena';
export const SUPPORT_EMAIL = 'booyahbattle.esports@gmail.com'; // owner-confirmed official business support email (NC70-MP, 21 Dec 2026); also on the Shops & Establishments intimation
export const LAST_UPDATED = '23 December 2026';
export const LAST_UPDATED_ISO = '2026-12-23';

// Owner-confirmed public business facts (NC-17, from the owner-supplied Udyam certificate).
// Deliberately excluded: the certificate's personal email, social category, street-level address,
// and any copy of the certificate itself. Udyam registration is MSME identity only; it is NOT a
// payment-gateway authorisation, esports recognition or a gaming licence.
export const BUSINESS = {
  enterprise: 'NEXUS ARENA',
  udyam: 'UDYAM-MH-01-0306753',
  classification: 'Micro Enterprise (classification year 2026–27)',
  activity: 'Services (NIC 62099 — other information technology and computer service activities n.e.c.)',
  udyamRegistered: '13 July 2026',
  location: 'Akolner, Ahmednagar (Ahilyanagar), Maharashtra, India — 414005',
  // NC70-MP (21 Dec 2026): owner-confirmed constitution (owner instruction + Udyam + Shops & Establishments).
  constitution: 'Sole proprietorship',
  // NC81: three facts are deliberately NOT here, because the owner has not confirmed them for publication:
  // a support telephone number, the proprietor's personal name and the current GST status.
};

// The Android app that visitors can really download today. Checked on 23 Dec 2026 against the live file.
// Change these values only after a new, original-key-signed APK is live and its hash has been compared.
export const APP = {
  version: '1.0.6',
  code: 7,
  url: '/downloads/nexus-arena-v1.0.6.apk?v=7',
  saveAs: 'nexus-arena.apk',
  sizeMb: '62.7',
  minAndroid: '7.0',
  packageName: 'com.nexusarena.mobile_flutter',
  sha256: '6f37283e1109f24250cc4096c9b09d6d5752c038b8b714f8db15b8bb90ea1f1c',
};

// Placeholder for any business fact the owner has not supplied. Rendered visibly and
// detected by `generate-pages.mjs --release` so it can never ship by accident.
export const owner = (label) =>
  `<span class="owner-field">[OWNER TO SUPPLY: ${label}]</span>`;
export const legal = (label) =>
  `<span class="owner-field">[LEGAL REVIEW REQUIRED: ${label}]</span>`;
// NC70-MP: proposed wording prepared by engineering from the owner's authorised support procedures.
// It carries the same "owner-field" class as owner()/legal(), so the generator --release check, the
// release gate and verify-consistency --final all still BLOCK publication until the owner confirms it
// and an agent replaces proposed(...) with the plain confirmed text.
export const proposed = (label, text) =>
  `<span class="owner-field">[OWNER TO CONFIRM: ${label}]</span> ${text}`;

export const NON_AFFILIATION =
  'Nexus Arena is an independent tournament platform. It is not affiliated with, endorsed by, sponsored by or authorized by Garena or the publisher of Free Fire. Free Fire and any other game names, logos and trademarks belong to their respective owners and are used only to identify the game on which matches are played.';
