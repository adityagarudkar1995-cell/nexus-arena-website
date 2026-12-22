// Shared constants for the generated merchant/legal pages.
// REVIEW_MODE = true  -> every generated page carries a visible "draft for owner/legal review"
//                        banner and <meta name="robots" content="noindex">, and the sitemap is NOT
//                        extended. Flip to false ONLY after written owner + legal sign-off, and only
//                        after every OWNER placeholder has been replaced (the generator enforces this
//                        with --release).
export const REVIEW_MODE = true;

export const SITE = 'https://nexusarena.live';
export const BRAND = 'Nexus Arena';
export const SUPPORT_EMAIL = 'booyahbattle.esports@gmail.com'; // owner-confirmed official business support email (NC70-MP, 21 Dec 2026); also on the Shops & Establishments intimation
export const LAST_UPDATED = '21 December 2026';
export const LAST_UPDATED_ISO = '2026-12-21';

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
  phoneDisplay: '+91 9370195794',
  phoneTel: '+919370195794',
  // NC70-MP (21 Dec 2026): owner-confirmed constitution (owner instruction + Udyam "Type of Organisation:
  // Proprietary" + Shops & Establishments Form F "Self Ownership (Proprietary)"). Proprietor name is the
  // Udyam "Owner Name" field (not the premises field). GST status is the Udyam "Do you have GSTIN: No"
  // field as printed 10 Nov 2026; the owner must confirm it is still current before publication.
  proprietor: 'Aditya Jalandar Garudkar',
  constitution: 'Sole proprietorship',
  gst: 'Not registered for GST (no GSTIN is held)',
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
