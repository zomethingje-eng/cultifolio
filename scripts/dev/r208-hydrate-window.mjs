// Round 208, after merge6's gate e: how long a reader's page shows its server HTML before it has started (a button tapped
// in that time does nothing; a link is followed by the browser). Cold, a fresh context each run, no retry, at 390 x 844 in
// Chromium: navigation start to first contentful paint, to the load event, and to `html[data-ready]` (the layout's mark
// that the page has started), with the window = ready less first paint. Prints each run and the medians.
//
//   node scripts/dev/r208-hydrate-window.mjs http://127.0.0.1:4192 [runs=5] [paths=/?view=mine,/?by=genus]
//
// Reads only: it serves nothing and writes nothing.
import { chromium } from '@playwright/test';

const [base = 'http://127.0.0.1:4173', runsArg = '5', pathsArg = '/?view=mine,/?by=genus'] = process.argv.slice(2);
const runs = Number(runsArg);
const median = (a) => { const s = [...a].sort((x, y) => x - y); return Math.round(s[Math.floor(s.length / 2)]); };
const browser = await chromium.launch();
for (const path of pathsArg.split(',')) {
  const all = { fcp: [], load: [], ready: [], window: [] };
  for (let i = 0; i < runs; i++) {
    const ctx = await browser.newContext({ serviceWorkers: 'block', locale: 'en-GB', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await ctx.addInitScript(() => {
      // On `document`, since the init script can run before <html> exists.
      new MutationObserver((_, o) => { if (document.documentElement?.hasAttribute('data-ready')) { window.__readyAt = performance.now(); o.disconnect(); } }).observe(document, { attributes: true, attributeFilter: ['data-ready'], subtree: true, childList: true });
    });
    const page = await ctx.newPage();
    await page.goto(base + path, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__readyAt !== undefined, null, { timeout: 30000 });
    const r = await page.evaluate(() => ({
      fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? NaN,
      load: performance.getEntriesByType('navigation')[0].loadEventStart,
      ready: window.__readyAt
    }));
    const w = r.ready - r.fcp;
    for (const k of ['fcp', 'load', 'ready']) all[k].push(r[k]);
    all.window.push(w);
    console.log(`${path} run ${i + 1}: first paint ${Math.round(r.fcp)} ms, load ${Math.round(r.load)} ms, started ${Math.round(r.ready)} ms; the window ${Math.round(w)} ms`);
    await ctx.close();
  }
  console.log(`${path}: medians: first paint ${median(all.fcp)}, load ${median(all.load)}, started ${median(all.ready)}, the window ${median(all.window)} ms over ${runs} runs`);
}
await browser.close();
