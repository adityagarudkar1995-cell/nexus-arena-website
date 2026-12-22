// Dependency-free static page generator for the legal / merchant-facing pages.
// Usage:  node scripts/generate-pages.mjs                 (writes into ./public)
//         node scripts/generate-pages.mjs --release       (refuses while REVIEW_MODE or placeholders remain)
//         node scripts/generate-pages.mjs --out <dir>     (writes into <dir> instead of ./public; used by isolated release builds)
// Output is plain HTML served as-is by Vite's public/ folder and by any static host.
// NC76: template-only changes (primary navigation, "On this page" contents, self-hosted font preloads, branded 404 page).
// No policy wording is generated here: every word of a page body comes from content/pages.mjs.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAGES, FOOTER_GROUPS } from '../content/pages.mjs';
import { REVIEW_MODE, SITE, BRAND, LAST_UPDATED, LAST_UPDATED_ISO, SUPPORT_EMAIL, BUSINESS } from '../content/site-config.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const pub = args.includes('--out') ? resolve(args[args.indexOf('--out') + 1]) : join(root, 'public');
const release = args.includes('--release');

const bySlug = new Map(PAGES.map((p) => [p.slug, p]));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// Primary navigation shown on every generated page (kept short; the full list is in the footer).
const NAV = [
  ['/', 'Home'],
  ['/about/', 'About'],
  ['/tournament-rules/', 'Rules'],
  ['/fair-play-policy/', 'Fair play'],
  ['/payment-information/', 'Payments'],
  ['/contact/', 'Contact'],
];

function primaryNav(currentPath) {
  const items = NAV.map(([href, label]) => `<li><a href="${href}"${href === currentPath ? ' aria-current="page"' : ''}>${label}</a></li>`).join('');
  return `<nav class="primary-nav" aria-label="Primary"><ul>${items}</ul></nav>`;
}

function footerNav() {
  return FOOTER_GROUPS.map(([label, slugs]) => {
    const items = slugs
      .map((s) => {
        const p = bySlug.get(s);
        if (!p) throw new Error(`Footer references unknown page: ${s}`);
        return `<li><a href="/${s}/">${p.title}</a></li>`;
      })
      .join('');
    return `<div class="legal-footer-group"><h2>${label}</h2><ul>${items}</ul></div>`;
  }).join('\n      ');
}

// Give every <section class="legal-section"> a stable id and build the "On this page" list from the h2 text.
function withContents(body) {
  const entries = [];
  const out = body.replace(/<section class="legal-section">(\s*)<h2>([\s\S]*?)<\/h2>/g, (_m, ws, h) => {
    const n = entries.length + 1;
    const id = `sec-${n}`;
    entries.push({ id, text: h.replace(/<[^>]+>/g, '').trim() });
    return `<section class="legal-section" id="${id}">${ws}<h2>${h}</h2>`;
  });
  if (entries.length < 4) return { body: out, toc: '' };
  const lis = entries.map((e) => `<li><a href="#${e.id}">${e.text}</a></li>`).join('');
  return { body: out, toc: `<details class="legal-toc"><summary>On this page <span class="sr-only">(${entries.length} sections)</span></summary><ol>${lis}</ol></details>` };
}

const FAVICON = `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22 fill=%22%23a020f0%22>🎮</text></svg>">`;
// The two fonts every page paints first. Preloading lets them arrive with the stylesheet instead of after first paint.
const PRELOADS = `<link rel="preload" href="/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/fonts/orbitron-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>`;

function shell({ title, description, robotsMeta, canonical, currentPath, mainInner }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} | ${BRAND}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="color-scheme" content="dark">
  <meta name="theme-color" content="#050508">
  ${robotsMeta}${canonical ? `<link rel="canonical" href="${canonical}">\n  ` : ''}${FAVICON}
  ${PRELOADS}
  <link rel="stylesheet" href="/legal/legal-style.css">
</head>
<body id="top">
  <a class="skip-link" href="#main-content">Skip to main content</a>
  <div class="glowing-bg-orbs" aria-hidden="true"><div class="orb orb-blue"></div><div class="orb orb-purple"></div></div>
  <div class="grid-overlay" aria-hidden="true"></div>

  <header class="legal-header">
    <div class="legal-nav-container">
      <a href="/" class="logo" aria-label="${BRAND} home">NEXUS <span>ARENA</span></a>
      ${primaryNav(currentPath)}
    </div>
  </header>

  <main class="legal-main" id="main-content">
    <div class="legal-container">
${mainInner}
    </div>
  </main>

  <footer class="legal-footer">
    <nav aria-label="Legal and company pages" class="legal-footer-grid">
      ${footerNav()}
    </nav>
    <p class="legal-footer-support">Support: <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> &middot; <a href="tel:${BUSINESS.phoneTel}">${BUSINESS.phoneDisplay}</a></p>
    <p>${BUSINESS.enterprise} &middot; Udyam Reg. No. ${BUSINESS.udyam} &middot; ${BUSINESS.location}</p>
    <p>&copy; 2026 NEXUS ARENA. Independent platform &mdash; not affiliated with Garena or the publisher of Free Fire.</p>
  </footer>
</body>
</html>
`;
}

function render(page) {
  const canonical = `${SITE}/${page.slug}/`;
  const banner = REVIEW_MODE
    ? `<div class="review-banner" role="note"><strong>Draft for owner and legal review.</strong> This page has not been approved for publication. Items marked <span class="owner-field">[OWNER&nbsp;TO&nbsp;SUPPLY]</span>, <span class="owner-field">[OWNER&nbsp;TO&nbsp;CONFIRM]</span> (proposed wording) or <span class="owner-field">[LEGAL&nbsp;REVIEW&nbsp;REQUIRED]</span> are unresolved.</div>`
    : '';
  const robots = REVIEW_MODE ? '<meta name="robots" content="noindex, nofollow">\n  ' : '';
  const { body, toc } = withContents(page.body);
  const mainInner = `      ${banner}
      <div class="legal-title-section">
        <span class="legal-badge">${page.badge}</span>
        <h1 class="legal-title">${page.title}</h1>
        <p class="legal-meta"><strong>Brand:</strong> ${BRAND} &nbsp;|&nbsp; <strong>Website:</strong> <a href="/" class="contact-link">${SITE.replace('https://', '')}</a> &nbsp;|&nbsp; <strong>Last Updated:</strong> <time datetime="${LAST_UPDATED_ISO}">${LAST_UPDATED}</time></p>
      </div>
      ${toc}
${body}`;
  return shell({ title: page.title, description: page.description, robotsMeta: robots, canonical, currentPath: `/${page.slug}/`, mainInner });
}

// Branded error page. Never indexed, in every mode. The host decides the HTTP status; this file is only the body.
function render404() {
  const links = [['/', 'Home'], ['/about/', 'About'], ['/contact/', 'Contact'], ['/privacy-policy/', 'Privacy Policy'], ['/terms-of-service/', 'Terms']]
    .map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join('');
  const mainInner = `      <div class="notfound">
        <p class="code" aria-hidden="true">404</p>
        <h1 class="legal-title">Page not found</h1>
        <p>The page you tried to open does not exist or has moved. Check the address, or use one of these pages.</p>
        <ul>${links}</ul>
      </div>`;
  return shell({ title: 'Page not found', description: 'The page you tried to open was not found on nexusarena.live.', robotsMeta: '<meta name="robots" content="noindex, nofollow">\n  ', canonical: '', currentPath: '', mainInner });
}

function write(rel, content) {
  const target = join(pub, rel);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content, 'utf8');
}

const placeholderRe = /class="owner-field"/;
let placeholders = 0;
const written = [];

for (const page of PAGES) {
  const html = render(page);
  if (placeholderRe.test(page.body)) placeholders += (page.body.match(/class="owner-field"/g) || []).length;
  write(`${page.slug}/index.html`, html);
  written.push(`${page.slug}/index.html`);
  // Legacy URLs the shipped Android app opens: full copy, canonical -> clean URL, never indexed.
  for (const alias of page.aliases) {
    write(alias, html.replace(/<meta name="robots"[^>]*>\n  /, '').replace('<link rel="canonical"', '<meta name="robots" content="noindex, follow">\n  <link rel="canonical"'));
    written.push(alias);
  }
}
write('404.html', render404());
written.push('404.html');

// Sitemap: only extended once REVIEW_MODE is off, so unapproved drafts are never advertised.
if (!REVIEW_MODE) {
  const urls = ['', ...PAGES.map((p) => `${p.slug}/`)];
  const body = urls
    .map((u) => `  <url>\n    <loc>${SITE}/${u}</loc>\n    <lastmod>${LAST_UPDATED_ISO}</lastmod>\n  </url>`)
    .join('\n');
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`);
}

console.log(`Generated ${written.length} files (${PAGES.length} canonical pages). Owner/legal placeholders: ${placeholders}. REVIEW_MODE=${REVIEW_MODE}`);

if (release && (REVIEW_MODE || placeholders > 0)) {
  console.error('RELEASE BLOCKED: REVIEW_MODE is on or unresolved placeholders remain.');
  process.exit(1);
}
