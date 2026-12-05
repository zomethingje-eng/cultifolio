// Round 206 (the review hand-off's 78): a page's first and largest paint on a slow phone, in the lab, cold, a few times.
//
//   node scripts/dev/r206-lab.mjs <origin> [path ...] [--runs N]
//
// The phone profile the review used: 390 x 844 at 3x, slow 4G (150 ms round trip, 1.6 Mbit/s down, 750 kbit/s up) and the
// processor slowed four times, Chromium's own throttling (CDP). Every run is a new browser context with the cache off and
// service workers blocked. Prints each run and the median, and the bytes the page's first response and its stylesheets took.
// Lab figures: CDP throttling shares the line evenly and ignores HTTP/2 priority, so they are an upper bound, and they are
// read against whatever corpus the origin serves (the test corpus on a local server).
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const runsAt = args.indexOf('--runs');
const runs = runsAt >= 0 ? Number(args[runsAt + 1]) : 5;
const rest = args.filter((a, i) => !(runsAt >= 0 && (i === runsAt || i === runsAt + 1)));
const origin = rest[0];
if (!origin) { console.error('usage: node scripts/dev/r206-lab.mjs <origin> [path ...] [--runs N]'); process.exit(2); }
const paths = rest.length > 1 ? rest.slice(1) : ['/species/copiapoa-cinerea', '/'];
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };

const browser = await chromium.launch();
for (const path of paths) {
  const out = [];
  for (let i = 0; i < runs; i++) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, serviceWorkers: 'block', locale: 'en-GB' });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    let docBytes = 0, cssBytes = 0, cssFiles = 0;
    const sizes = new Map();
    cdp.on('Network.responseReceived', (e) => sizes.set(e.requestId, { type: e.type, url: e.response.url }));
    cdp.on('Network.loadingFinished', (e) => {
      const r = sizes.get(e.requestId);
      if (!r) return;
      if (r.type === 'Document') docBytes += e.encodedDataLength;
      if (r.type === 'Stylesheet') { cssBytes += e.encodedDataLength; cssFiles++; }
    });
    await page.addInitScript(() => {
      window.__lab = { fcp: null, lcp: null };
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__lab.fcp = e.startTime; }).observe({ type: 'paint', buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lab.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    });
    await page.goto(origin + path, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForTimeout(1500);
    const lab = await page.evaluate(() => window.__lab);
    out.push({ fcp: Math.round(lab.fcp ?? NaN), lcp: Math.round(lab.lcp ?? NaN), doc: docBytes, css: cssBytes, cssFiles });
    console.log(`${path} run ${i + 1}: first paint ${out.at(-1).fcp} ms, largest ${out.at(-1).lcp} ms; document ${docBytes} B on the wire, ${cssFiles} stylesheet file(s) ${cssBytes} B`);
    await ctx.close();
  }
  console.log(`${path} median of ${runs}: first paint ${median(out.map((o) => o.fcp))} ms, largest paint ${median(out.map((o) => o.lcp))} ms, document ${median(out.map((o) => o.doc))} B, stylesheet files ${median(out.map((o) => o.cssFiles))}\n`);
}
await browser.close();
