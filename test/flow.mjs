// Walks the whole experience at several screen sizes, screenshots every stage, checks the ticket button.
// Usage: node test/flow.mjs <url> [outDir] [only-device-name]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const [url, out = 'test/shots', only] = process.argv.slice(2);
const devices = [
  ['iphone', 390, 844, 3, true], ['android', 360, 780, 2.6, true], ['small', 375, 667, 2, true],
  ['tablet', 820, 1180, 2, true], ['desktop', 1440, 900, 1, false],
].filter((d) => !only || d[0] === only);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
let fail = 0;
for (const [name, w, h, dsf, mobile] of devices) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Math.min(dsf, 2), isMobile: mobile, hasTouch: mobile, reducedMotion: process.env.RM ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('requestfailed', (r) => errs.push('failed ' + r.url()));
  const shot = (n) => page.screenshot({ path: `${out}/${name}-${n}.png` });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000); await shot('1-entrance');
  await page.click('#enter');
  await page.waitForSelector('#egg:not([disabled])', { timeout: 20000 }); await page.waitForTimeout(1200); await shot('3-egg');
  for (let i = 1; i <= 3; i++) { await page.click('#egg'); await page.waitForTimeout(i < 3 ? 1100 : 400); if (i < 3) await shot(`4-crack${i}`); }
  await page.waitForTimeout(1100); await shot('5-hatch');
  await page.waitForSelector('#g-next.in', { timeout: 30000 }); await page.waitForTimeout(1200); await shot('6-message');
  await page.click('#g-next');
  await page.waitForTimeout(2600); await shot('7-bloom');
  await page.waitForSelector('#g-reveal.after', { timeout: 20000 }); await page.waitForTimeout(2600); await shot('8-reveal');
  await page.$eval('#g-scroll', (s) => s.scrollTo(0, s.scrollHeight)); await page.waitForTimeout(1500); await shot('9-details');
  // the open button must lead to the restricted Google Drive file, in a new tab
  const link = await page.$eval('#g-open', (a) => [a.href, a.target]);
  const okLink = link[0].startsWith('https://drive.google.com/') && link[1] === '_blank';
  const sw = await page.evaluate(() => [document.documentElement.scrollWidth, document.querySelector('#g-scroll').scrollWidth, innerWidth]);
  const ok = okLink && sw[0] <= sw[2] && sw[1] <= sw[2] && !errs.length;
  if (!ok) fail++;
  console.log(name, ok ? 'OK' : 'FAIL', '| drive link', okLink ? 'ok' : 'WRONG ' + link[0], '| widths', sw.join('/'), '| errors', errs.length ? errs : 'none');
  await ctx.close();
}
await browser.close();
process.exit(fail ? 1 : 0);
