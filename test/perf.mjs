// Mobile performance profile: phone viewport at 3x, CPU slowed 4x. Measures main-thread work per frame (budget 16.7 ms),
// repaints, and whether replaying the gift leaks nodes, listeners or heap.
// Usage: node test/perf.mjs <url> [replays]
import { chromium } from 'playwright';

const [url, replays = '3'] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'msedge', headless: !process.env.HEADED });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await cdp.send('Performance.enable');
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));

// frame counter running inside the page
await page.addInitScript(() => {
  window.__fr = { n: 0, last: 0 };
  const tick = (t) => { const f = window.__fr; if (f.last) { f.n++; } f.last = t; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
});


const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
// paints per second, from a devtools trace
async function paints(work) {
  await browser.startTracing(page, { categories: ['devtools.timeline'] });
  const t0 = Date.now(); await work(); const wall = (Date.now() - t0) / 1000;
  const ev = JSON.parse((await browser.stopTracing()).toString()).traceEvents.filter((e) => e.name === 'Paint' && e.ph === 'X');
  return `paints ${(ev.length / wall).toFixed(0).padStart(3)}/s`;
}
async function measure(label, ms, during) {
  const a = await metrics(); await page.evaluate(() => { window.__fr.n = 0; });
  let t0;
  const p = await paints(async () => { t0 = Date.now(); if (during) await during(); const left = ms - (Date.now() - t0); if (left > 0) await page.waitForTimeout(left); });
  const b = await metrics(), fr = await page.evaluate(() => window.__fr), wall = (Date.now() - t0) / 1000;
  const d = (k) => b[k] - a[k];
  console.log(`${label.padEnd(22)} ${(1000 * d('TaskDuration') / Math.max(1, fr.n)).toFixed(1).padStart(5)} ms/frame  style/s ${(d('RecalcStyleCount') / wall).toFixed(0).padStart(4)}  layout/s ${(d('LayoutCount') / wall).toFixed(0).padStart(3)}  ${p}`);
}
async function snapshot(label) {
  await cdp.send('HeapProfiler.collectGarbage');
  const m = await metrics();
  console.log(`${label.padEnd(22)} heap ${(m.JSHeapUsedSize / 1048576).toFixed(1)}MB  nodes ${m.Nodes}  listeners ${m.JSEventListeners}`);
}
const swipe = async (dy, n) => { for (let i = 0; i < n; i++) await cdp.send('Input.synthesizeScrollGesture', { x: 195, y: 500, yDistance: dy, speed: 1600, gestureSourceType: 'touch' }); };

async function playThrough() {
  await page.click('#enter');
  await page.waitForSelector('#egg:not([disabled])', { timeout: 30000 });
  for (let i = 0; i < 3; i++) { await page.tap('#egg'); await page.waitForTimeout(500); }
  await page.waitForSelector('#g-next.in', { timeout: 60000 }); await page.tap('#g-next');
  await page.waitForSelector('#g-reveal.after', { timeout: 60000 });
}

await page.goto(url, { waitUntil: 'networkidle' }); await page.waitForTimeout(3500);
await snapshot('start');
await measure('entrance idle', 4000);
await page.click('#enter');
await page.waitForSelector('#egg:not([disabled])', { timeout: 30000 });
await measure('egg idle', 4000);
for (let i = 0; i < 3; i++) { await page.tap('#egg'); await page.waitForTimeout(500); }
await measure('hatch + message', 5000);
await page.waitForSelector('#g-next.in', { timeout: 60000 }); await page.tap('#g-next');
await measure('reveal animating', 4500);
await page.waitForSelector('#g-reveal.after', { timeout: 60000 }); await page.waitForTimeout(1500);
await measure('reveal idle', 4000);
await measure('scroll after reveal', 9000, () => swipe(-600, 4).then(() => swipe(600, 4)).then(() => swipe(-900, 3)));
await snapshot('after 1st play');
for (let r = 0; r < +replays; r++) {
  await page.tap('#g-replay'); await page.waitForTimeout(1200);
  await page.evaluate(() => { document.getElementById('enter'); });
  await page.waitForSelector('#egg:not([disabled])', { timeout: 30000 });
  for (let i = 0; i < 3; i++) { await page.tap('#egg'); await page.waitForTimeout(500); }
  await page.waitForSelector('#g-next.in', { timeout: 60000 }); await page.tap('#g-next');
  await page.waitForSelector('#g-reveal.after', { timeout: 60000 }); await page.waitForTimeout(1000);
  await swipe(-900, 3);
  await snapshot(`after replay ${r + 1}`);
}
await measure('scroll after replays', 6000, () => swipe(600, 3).then(() => swipe(-900, 3)));
console.log(errs.length ? 'ERRORS ' + errs.join(' | ') : 'no page errors');
await browser.close();
