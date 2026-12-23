// NC76: browser regression suite for the public site, run against a BUILT tree in an ISOLATED headless Chrome
// (fresh temporary profile; it never attaches to, reuses or closes any browser the user has open).
//   - exact 13 app URLs return 200 over HTTP, an unknown path returns the branded 404
//   - layout shift (CLS) stays below a budget on slow network with slow font delivery; zero third-party requests
//   - no horizontal overflow at 320/360/390/768/1024/1440 px, also with 200% text
//   - prefers-reduced-motion switches decorative animation off
//   - keyboard: first Tab reaches the skip link, which moves focus into <main>; focus is visibly outlined
//   - header + footer links resolve; aria-current marks the current page; titles unique; one h1; lang
//   - axe-core (WCAG 2.0/2.1/2.2 A+AA rules) reports no violations at 320, 390, 768 and 1440 px
// Usage: PLAYWRIGHT_DIR=<node_modules containing playwright-core and axe-core> [CHROME_PATH=...] \
//        node scripts/check-browser.mjs --dist <built tree> [--parallel] [--quick] [--only sections] [--cls-budget 0.05]
// Exit: 0 pass, 1 failures, 2 skipped (tooling missing).
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { startServer } from './serve-static.mjs';

const args = process.argv.slice(2);
const val = (f, d) => (args.includes(f) ? args[args.indexOf(f) + 1] : d);
const dist = resolve(val('--dist', 'dist'));
const quick = args.includes('--quick');
// --only a,b runs just those sections, so independent sections can run as parallel processes. Default: everything.
const SECTIONS = ['http', 'cls', 'overflow', 'paint', 'resilience', 'targets', 'motion', 'keyboard', 'links', 'csp', 'axe'];
const only = val('--only', null)?.split(',');
if (only?.some((s) => !SECTIONS.includes(s))) { console.error(`unknown --only section; use ${SECTIONS.join(',')}`); process.exit(1); }
const want = (s) => !only || only.includes(s);
// --parallel: the same checks as disjoint shards in separate processes. Every section and width still runs exactly once;
// a shard that crashes or prints no total counts as a failure.
if (args.includes('--parallel')) {
  const SHARDS = ['http,cls', 'overflow --widths 320,360', 'overflow --widths 390,768', 'overflow --widths 1024,1440', 'paint,resilience,motion,keyboard', 'targets', 'links,csp', 'axe --widths 320', 'axe --widths 390', 'axe --widths 768', 'axe --widths 1440'];
  const rest = args.filter((a) => a !== '--parallel');
  const runs = await Promise.all(SHARDS.map((s) => new Promise((done) => {
    const c = spawn(process.execPath, [fileURLToPath(import.meta.url), ...rest, '--only', ...s.split(' ')]);
    let text = ''; c.stdout.on('data', (d) => { text += d; }); c.stderr.on('data', (d) => { text += d; });
    c.on('close', (code) => done({ s, code, text, m: text.match(/TOTAL CHECKS: (\d+)  FAILURES: (\d+)/) }));
  })));
  for (const r of runs) { console.log(r.text.trimEnd().replace(/^TOTAL CHECKS/m, `shard "${r.s}": checks`)); if (!r.m) console.log(`FAIL | shard "${r.s}" did not finish (exit ${r.code})`); }
  const sum = (i) => runs.reduce((n, r) => n + Number(r.m?.[i] ?? (i === 2 ? 1 : 0)), 0);
  console.log(`TOTAL CHECKS: ${sum(1)}  FAILURES: ${sum(2)}`);
  process.exit(runs.every((r) => r.code === 2) ? 2 : sum(2) ? 1 : 0);
}
const CLS_BUDGET = Number(val('--cls-budget', 0.05));
const modDir = process.env.PLAYWRIGHT_DIR;
let chromium, axeSrc = null;
try {
  ({ chromium } = modDir ? await import(pathToFileURL(join(modDir, 'playwright-core', 'index.mjs')).href) : await import('playwright'));
  if (modDir && existsSync(join(modDir, 'axe-core', 'axe.min.js'))) axeSrc = readFileSync(join(modDir, 'axe-core', 'axe.min.js'), 'utf8');
} catch { console.error('SKIP: playwright-core is not available (set PLAYWRIGHT_DIR)'); process.exit(2); }
const chromePath = process.env.CHROME_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find((p) => existsSync(p));

const EXACT_13 = ['/legal/privacy-policy.html', '/legal/terms-and-conditions.html', '/legal/refund-cancellation-policy.html', '/tournament-rules/', '/legal/withdrawal-payout-policy.html', '/legal/responsible-gaming.html', '/legal/fair-play-anti-fraud.html', '/legal/grievance-redressal.html', '/legal/payment-disclosures.html', '/legal/account-suspension-policy.html', '/legal/account-data-deletion.html', '/about.html', '/contact.html'];
const CANONICAL = ['/', '/about/', '/contact/', '/privacy-policy/', '/terms-of-service/', '/refund-cancellation-policy/', '/tournament-rules/', '/fair-play-policy/', '/responsible-participation/', '/account-data-deletion/', '/grievance-redressal/', '/payment-information/', '/withdrawals-and-availability/', '/account-suspension-policy/', '/service-delivery/', '/support/', '/download/'];
// --widths a,b limits the overflow and axe sections to those widths (for parallel shards). Default: all of them.
const shard = val('--widths', null)?.split(',').map(Number);
// --hosted <dir>: files under /downloads/ live on the host and are never packaged; links to them are checked against this folder instead.
const hosted = val('--hosted', null);
const inShard = (w) => !shard || shard.includes(w);
const WIDTHS = [320, 360, 390, 768, 1024, 1440].filter(inShard);
const AXE_WIDTHS = [320, 390, 768, 1440].filter(inShard);
let failures = 0, total = 0;
const check = (name, ok, detail = '') => { total++; console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ' | ' + detail : ''}`); if (!ok) failures++; };

// Optional: serve every response with a Content-Security-Policy (and the other proposed headers) and fail on any violation.
const CSP = val('--csp', null);
const srv = await startServer({ root: dist, delays: { woff2: 400 }, headers: CSP ? { 'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN' } : {} });
const browser = await chromium.launch({ headless: true, ...(chromePath ? { executablePath: chromePath } : {}) });
const newPage = async (opts = {}) => { const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, ...opts }); return { ctx, page: await ctx.newPage() }; };
try {
  // 1. HTTP: exact 13 + 404 behaviour + redirect of a bare directory
  if (want('http')) {
  for (const p of EXACT_13) {
    const r = await fetch(srv.url + p); const t = await r.text();
    check(`GET ${p} -> 200 text/html with one h1`, r.status === 200 && /text\/html/.test(r.headers.get('content-type')) && (t.match(/<h1[ >]/g) || []).length === 1, `status ${r.status}`);
  }
  const nf = await fetch(srv.url + '/definitely-not-a-page/'); const nft = await nf.text();
  check('unknown path -> 404 with branded page (Page not found, noindex, home link)', nf.status === 404 && /Page not found/.test(nft) && /noindex/.test(nft) && /href="\/"/.test(nft), `status ${nf.status}`);
  const rd = await fetch(srv.url + '/privacy-policy', { redirect: 'manual' });
  check('bare directory /privacy-policy redirects (301) to /privacy-policy/', rd.status === 301 && rd.headers.get('location') === '/privacy-policy/', `status ${rd.status}`);
  }

  // 2. CLS + third-party requests (slow network, fonts delayed 400 ms by the server)
  if (want('cls')) for (const route of ['/', '/privacy-policy/', '/legal/privacy-policy.html', '/contact/', '/tournament-rules/', '/404.html']) {
    const { ctx, page } = await newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 90000 });
    await page.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
    const foreign = new Set(); page.on('request', (r) => { const u = new URL(r.url()); if (!/^(127\.0\.0\.1|localhost)$/.test(u.hostname) && u.protocol.startsWith('http')) foreign.add(u.hostname); });
    await page.goto(srv.url + route, { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(1200);
    const cls = await page.evaluate(() => window.__cls);
    check(`${route}: CLS ${cls.toFixed(4)} <= ${CLS_BUDGET} (slow 4G, fonts delayed 400 ms)`, cls <= CLS_BUDGET);
    check(`${route}: no third-party request`, foreign.size === 0, [...foreign].join(','));
    await ctx.close();
  }

  // 3. Overflow at every width, normal and 200% text
  if (want('overflow')) {
  const over = [];
  for (const zoom of quick ? [false] : [false, true]) for (const w of WIDTHS) {
    const { ctx, page } = await newPage({ viewport: { width: w, height: 800 } });
    for (const r of [...CANONICAL, '/404.html']) {
      await page.goto(srv.url + r);
      if (zoom) await page.addStyleTag({ content: 'html{font-size:200% !important}' });
      const d = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (d > 0) over.push(`${w}px${zoom ? '@200%' : ''} ${r} +${d}`);
    }
    await ctx.close();
  }
  check(`no horizontal overflow (${CANONICAL.length + 1} routes x widths ${WIDTHS.join("/")} x ${quick ? 1 : 2} text sizes)`, over.length === 0, over.slice(0, 6).join('; '));
  }

  // 3b. NC78: defects that box-overflow checks cannot see.
  //   - the skip link must stay out of view until focused, also at 200% text
  //   - the "How it works" connector lines must never be painted across headings or step text
  if (want('paint')) {
    const leaks = [], struck = [];
    for (const [w, zoom] of [[390, 100], [390, 200], [1440, 100], [1440, 200]]) {
      const { ctx, page } = await newPage({ viewport: { width: w, height: 800 }, reducedMotion: 'reduce' });
      for (const r of ['/', '/privacy-policy/']) {
        await page.goto(srv.url + r); await page.evaluate(() => document.fonts.ready);
        if (zoom !== 100) await page.addStyleTag({ content: `html{font-size:${zoom}% !important}` });
        await page.waitForTimeout(100);
        const d = await page.evaluate(() => {
          const skip = document.querySelector('.skip-link').getBoundingClientRect().bottom > 0;
          const lines = [], hits = [];
          for (const el of document.querySelectorAll('.step-item')) {
            const s = getComputedStyle(el, '::before');
            if (s.content === 'none' || s.display === 'none') continue;
            const b = el.getBoundingClientRect(), y1 = b.top + parseFloat(s.top);
            lines.push({ x1: b.left + b.width / 2 - 1, x2: b.left + b.width / 2 + 1, y1, y2: y1 + parseFloat(s.height) });
          }
          // a single full-height line on the container (the shape that struck through the step text before NC78)
          const box = document.querySelector('.steps-container');
          if (box) {
            const s = getComputedStyle(box, '::before');
            if (s.content !== 'none' && s.display !== 'none') {
              const b = box.getBoundingClientRect();
              lines.push({ x1: b.left + b.width / 2 - 1, x2: b.left + b.width / 2 + 1, y1: b.top + parseFloat(s.top), y2: b.bottom - parseFloat(s.bottom) });
            }
          }
          const svg = document.querySelector('.connector-svg-wrapper svg');
          if (svg && getComputedStyle(svg.parentElement).display !== 'none') {
            const b = svg.getBoundingClientRect();
            if (b.height) lines.push({ x1: b.left + b.width / 6, x2: b.right - b.width / 6, y1: b.top + b.height / 2 - 2, y2: b.top + b.height / 2 + 2 });
          }
          for (const t of document.querySelectorAll('.how-it-works h2, .how-it-works h3, .how-it-works p')) {
            const rg = document.createRange(); rg.selectNodeContents(t);
            if (lines.some((l) => [...rg.getClientRects()].some((q) => q.right > l.x1 && q.left < l.x2 && q.bottom > l.y1 && q.top < l.y2))) hits.push(t.textContent.trim().slice(0, 30));
          }
          return { skip, hits, lines: lines.length, steps: document.querySelectorAll('.step-item').length };
        });
        if (d.skip) leaks.push(`${w}px@${zoom}% ${r}`);
        if (d.steps && !d.lines) struck.push(`${w}px@${zoom}% ${r}: no connector found (check is stale)`);
        for (const h of d.hits) struck.push(`${w}px@${zoom}% ${r}: "${h}"`);
      }
      await ctx.close();
    }
    check('skip link stays out of view until focused (390/1440 px, 100% and 200% text)', leaks.length === 0, leaks.slice(0, 4).join('; '));
    check('"How it works" connector lines cross no heading or step text', struck.length === 0, struck.slice(0, 4).join('; '));
  }

  // 3c. NC79: every section stays readable when main.js fails to load, when the browser lacks IntersectionObserver, and
  //     while nothing has been scrolled (link previews and full-page captures never scroll).
  if (want('resilience')) for (const mode of ['script blocked', 'no IntersectionObserver', 'script running, never scrolled', 'JavaScript off']) {
    const { ctx, page } = await newPage(mode === 'JavaScript off' ? { javaScriptEnabled: false } : {});
    if (mode === 'script blocked') await page.route('**/assets/*.js', (r) => r.abort());
    if (mode === 'no IntersectionObserver') await page.addInitScript(() => { delete window.IntersectionObserver; });
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(srv.url + '/'); await page.waitForTimeout(1600);
    const hidden = [];
    for (const el of await page.locator('.fade-up').all()) if (await el.evaluate((e) => getComputedStyle(e).opacity) !== '1') hidden.push(await el.evaluate((e) => e.id || e.className));
    const n = await page.locator('.fade-up').count();
    check(`homepage, ${mode}: all ${n} sections visible, no script error`, n > 0 && !hidden.length && !errors.length, [...hidden.slice(0, 3), ...errors].join('; '));
    await ctx.close();
  }

  // 3d. NC79: navigation, contents, footer and error-page links are at least 44 CSS px tall on phones and tablets.
  if (want('targets')) {
    const small = [];
    for (const w of [320, 390, 768]) {
      const { ctx, page } = await newPage({ viewport: { width: w, height: 800 }, hasTouch: true, isMobile: true });
      for (const r of [...CANONICAL, '/404.html']) {
        await page.goto(srv.url + r);
        const t = await page.evaluate(() => { document.querySelectorAll('details').forEach((d) => { d.open = true; });
          return [...document.querySelectorAll('nav a[href], .logo, .legal-toc summary, .legal-toc a, .notfound li a, .btn-download, .btn-card-join')].filter((e) => e.offsetParent && !e.closest('p'))
            .map((e) => ({ t: e.textContent.trim().slice(0, 20), h: e.getBoundingClientRect().height, w: e.getBoundingClientRect().width })).filter((x) => x.h < 43.5 || x.w < 43.5); });
        for (const x of t) small.push(`${w}px ${r} "${x.t}" ${Math.round(x.w)}x${Math.round(x.h)}`);
      }
      await ctx.close();
    }
    check(`navigation, contents and footer links are at least 44x44 px at 320/390/768 px on ${CANONICAL.length + 1} pages`, small.length === 0, small.slice(0, 5).join('; '));
  }

  // 4. Reduced motion
  if (want('motion')) { const { ctx, page } = await newPage({ reducedMotion: 'reduce' });
    await page.goto(srv.url + '/'); await page.waitForTimeout(300);
    const r = await page.evaluate(() => ({ faded: [...document.querySelectorAll('.fade-up')].every((e) => getComputedStyle(e).opacity === '1'), anim: [...document.querySelectorAll('.orb,.grid-overlay,.pulse-glow')].every((e) => getComputedStyle(e).animationName === 'none'), noFrozenGlitch: ['::before', '::after'].every((p) => getComputedStyle(document.querySelector('.glitch-title'), p).content === 'none') }));
    check('reduced motion: content visible without entrance animation, decorative animation off, no frozen glitch copy', r.faded && r.anim && r.noFrozenGlitch, JSON.stringify(r));
    await ctx.close(); }

  // 5. Keyboard: skip link, focus visibility, header nav reachable
  if (want('keyboard')) for (const route of ['/', '/privacy-policy/']) {
    const { ctx, page } = await newPage({ viewport: { width: 1440, height: 800 } });
    await page.goto(srv.url + route);
    await page.keyboard.press('Tab');
    const first = await page.evaluate(() => ({ cls: document.activeElement?.className, href: document.activeElement?.getAttribute('href') }));
    check(`${route}: first Tab lands on the skip link`, /skip-link/.test(first.cls || '') && first.href === '#main-content', JSON.stringify(first));
    await page.keyboard.press('Enter');
    const inMain = await page.evaluate(() => location.hash === '#main-content');
    check(`${route}: skip link targets #main-content`, inMain);
    await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
    const ol = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return { w: parseFloat(s.outlineWidth), st: s.outlineStyle, tag: document.activeElement.tagName }; });
    check(`${route}: keyboard focus is visibly outlined`, ol.st !== 'none' && ol.w >= 2, JSON.stringify(ol));
    await ctx.close();
  }

  // 6. Links, titles, structure, aria-current
  if (want('links')) {
  const titles = new Map(); const bad = [];
  { const { ctx, page } = await newPage();
    for (const r of CANONICAL) {
      await page.goto(srv.url + r);
      const d = await page.evaluate(() => ({ title: document.title, h1: document.querySelectorAll('h1').length, lang: document.documentElement.lang, mains: document.querySelectorAll('main').length, current: [...document.querySelectorAll('[aria-current="page"]')].map((a) => a.getAttribute('href')), links: [...document.querySelectorAll('header a[href], nav a[href], footer a[href], main a[href]')].map((a) => a.getAttribute('href')).filter((h) => h && h.startsWith('/')) }));
      titles.set(r, d.title);
      if (d.h1 !== 1 || d.lang !== 'en' || d.mains !== 1) bad.push(`${r}: h1=${d.h1} lang=${d.lang} main=${d.mains}`);
      if (r !== '/' && ['/about/', '/contact/', '/tournament-rules/', '/fair-play-policy/', '/payment-information/'].includes(r) && !d.current.includes(r)) bad.push(`${r}: aria-current missing`);
      for (const h of new Set(d.links)) { const u = h.split('#')[0] || r; if (hosted && u.startsWith('/downloads/')) { if (!existsSync(join(hosted, u.split('?')[0]))) bad.push(`${r} -> ${h} (not in ${hosted})`); continue; } const rr = await fetch(srv.url + u); if (rr.status !== 200) bad.push(`${r} -> ${h} (${rr.status})`); }
    }
    await ctx.close(); }
  check(`structure/links over ${CANONICAL.length} pages: lang, one h1, one main, aria-current, every internal link returns 200`, bad.length === 0, bad.slice(0, 6).join('; '));
  check('page titles are unique and carry the brand', new Set(titles.values()).size === titles.size && [...titles.values()].every((t) => /Nexus Arena|NEXUS ARENA/i.test(t)));
  }

  // 6b. CSP: every page loads and works under the supplied policy with zero violations
  if (CSP && want('csp')) {
    const viol = [];
    for (const w of [390, 1440]) {
      const { ctx, page } = await newPage({ viewport: { width: w, height: 900 } });
      await page.addInitScript(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`)); });
      page.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) viol.push(`console: ${m.text().slice(0, 120)}`); });
      for (const r of [...CANONICAL, '/404.html']) {
        await page.goto(srv.url + r); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(150);
        const v = await page.evaluate(() => window.__csp); for (const x of v) viol.push(`${w}px ${r}: ${x}`);
        if (r === '/') check(`${w}px / under CSP: self-hosted fonts actually applied`, await page.evaluate(() => document.fonts.check('700 16px Orbitron') && document.fonts.check('400 16px Inter')));
      }
      await ctx.close();
    }
    check(`Content-Security-Policy "${CSP.slice(0, 60)}..." causes no violation on ${CANONICAL.length + 1} pages at 390 and 1440 px`, viol.length === 0, [...new Set(viol)].slice(0, 5).join(' | '));
  }

  // 7. axe-core
  if (!want('axe')) { /* section not requested */ }
  else if (!axeSrc) console.log('SKIP | axe-core not found in PLAYWRIGHT_DIR (axe checks not run)');
  else for (const w of AXE_WIDTHS) {
    // reducedMotion: entrance fades are skipped, so axe sees the final colours (not a mid-transition opacity blend).
    // bypassCSP only lets the injected axe test script run; page behaviour under the policy is verified in 6b above.
    const { ctx, page } = await newPage({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce', bypassCSP: true });
    const viol = [];
    for (const r of [...CANONICAL, '/404.html']) {
      await page.goto(srv.url + r); await page.evaluate(() => document.fonts.ready);
      await page.addScriptTag({ content: axeSrc });
      const res = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }));
      for (const v of res.violations) viol.push(`${r} ${v.id} (${v.nodes.length}): ${v.nodes[0].target.join(' ')}`);
    }
    check(`axe-core WCAG A/AA at ${w}px: no violations on ${CANONICAL.length + 1} pages`, viol.length === 0, viol.slice(0, 5).join(' | '));
    await ctx.close();
  }
} finally { await browser.close(); await srv.close(); }
console.log(`TOTAL CHECKS: ${total}  FAILURES: ${failures}`);
process.exit(failures ? 1 : 0);
