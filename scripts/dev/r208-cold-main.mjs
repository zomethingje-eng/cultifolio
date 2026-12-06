// Round 208, after merge6's gate (smoke-4 in Firefox: no <main> within 5 s on a cold first /plants): how long a cold
// first visit to a page drawn on the device takes to show its <main>, in each engine, a fresh browser context each run
// (nothing cached), with no retry. Prints each run and the median per engine, and when the store's four chunks were
// asked for against the page's own node, from the page's own resource timings.
//
//   node scripts/dev/r208-cold-main.mjs http://127.0.0.1:4173 [runs=5] [path=/plants]
//
// Reads only: it serves nothing and writes nothing.
import { chromium, firefox, webkit } from '@playwright/test';
import { readFileSync } from 'node:fs';

const [base = 'http://127.0.0.1:4173', runsArg = '5', path = '/plants', manifestArg] = process.argv.slice(2);
const runs = Number(runsArg);
const manifest = manifestArg ?? '.svelte-kit/output/client/.vite/manifest.json';
const m = JSON.parse(readFileSync(manifest, 'utf8'));
const ENGINE = 'src/lib/sync/engine.svelte.ts';
const loader = Object.values(m).find((e) => (e.dynamicImports ?? []).some((d) => d === ENGINE || m[d]?.src === ENGINE || (!m[d]?.src && m[d]?.name === 'engine.svelte')));
const store = loader.dynamicImports.map((k) => m[k].file.split('/').pop());

const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
for (const [name, type] of [['chromium', chromium], ['firefox', firefox], ['webkit', webkit]]) {
  const browser = await type.launch();
  const mains = [];
  for (let i = 0; i < runs; i++) {
    const ctx = await browser.newContext({ serviceWorkers: 'block', locale: 'en-GB', viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript(() => {
      new MutationObserver((_, o) => {
        const main = document.querySelector('main');
        if (main && main.getBoundingClientRect().height > 0) { window.__mainAt = performance.now(); o.disconnect(); }
      }).observe(document, { childList: true, subtree: true });
    });
    const page = await ctx.newPage();
    await page.goto(base + path, { waitUntil: 'commit' });
    await page.waitForFunction(() => window.__mainAt !== undefined, null, { timeout: 30000 });
    const r = await page.evaluate((store) => {
      const res = performance.getEntriesByType('resource');
      const at = (f) => res.find((e) => e.name.endsWith(f))?.startTime;
      const nodes = res.filter((e) => /\/nodes\/\d+\./.test(e.name)).map((e) => e.startTime);
      return { main: window.__mainAt, store: store.map(at), firstNode: Math.min(...nodes), lastNode: Math.max(...nodes) };
    }, store);
    mains.push(r.main);
    const s = r.store.filter((x) => x !== undefined);
    console.log(`${name} run ${i + 1}: <main> at ${Math.round(r.main)} ms; nodes asked ${Math.round(r.firstNode)} to ${Math.round(r.lastNode)} ms; store asked ${s.length ? `${Math.round(Math.min(...s))} to ${Math.round(Math.max(...s))} ms` : 'not seen'}`);
    await ctx.close();
  }
  console.log(`${name}: median <main> ${Math.round(median(mains))} ms, slowest ${Math.round(Math.max(...mains))} ms over ${runs} runs`);
  await browser.close();
}
