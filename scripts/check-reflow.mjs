// Reflow regression: fails if any page scrolls horizontally at the given widths, including with 200% text.
// Usage: node scripts/check-reflow.mjs [baseUrl]   (needs a running preview server and `playwright` installed;
// playwright is intentionally NOT a project dependency — install it temporarily or run from a tool that has it.)
const base = process.argv[2] || 'http://127.0.0.1:4173';
const ROUTES = ['/', '/about/', '/contact/', '/privacy-policy/', '/terms-of-service/', '/refund-cancellation-policy/', '/tournament-rules/', '/fair-play-policy/', '/responsible-participation/', '/account-data-deletion/', '/grievance-redressal/', '/payment-information/', '/withdrawals-and-availability/', '/account-suspension-policy/'];
const WIDTHS = [320, 390, 768, 1440];

let chromium;
try { ({ chromium } = await import('playwright')); } catch { console.error('SKIP: playwright is not installed'); process.exit(2); }

const browser = await chromium.launch();
const page = await browser.newPage();
const failures = [];
for (const zoom of [false, true]) {
  for (const w of WIDTHS) {
    await page.setViewportSize({ width: w, height: 800 });
    for (const r of ROUTES) {
      await page.goto(base + r);
      if (zoom) await page.addStyleTag({ content: 'html{font-size:200% !important}' });
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (over > 0) failures.push(`${w}px${zoom ? ' @200%' : ''} ${r}: +${over}px`);
    }
  }
}
await browser.close();
console.log(failures.length ? 'FAIL\n' + failures.join('\n') : `PASS: no horizontal overflow (${ROUTES.length} routes x ${WIDTHS.length} widths x 2 text sizes)`);
process.exit(failures.length ? 1 : 0);
