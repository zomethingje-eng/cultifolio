/**
 * Round 328 (D112): a probe, not a test of the gate. In Playwright's WebKit on Windows, at 1280 x 900 the front page painted
 * nothing, ran no frame and answered no scroll while its photographs above the fold were held (first paint 11.1 s after a
 * 10 s hold); at 390 px, and in Chromium, frames ran. This reads the same in the WebKit of the runner it is on: GitHub's
 * Linux build, in .github/workflows/safari-probe.yml (started by hand). It asserts nothing about the page: it prints its
 * readings, one line each beginning "r328p ", for the run's summary.
 *
 * Skipped unless R328_PROBE is set: the gate never sets it, so the gate lists it as skipped and runs nothing of it.
 */
import { test } from '@playwright/test';

const HOST = /^https:\/\/img\.cultifolio\.com\//;
const say = (o: Record<string, unknown>) => console.log(`r328p ${JSON.stringify(o)}`);
// The readings are taken at wall-clock times from the page's start: the waits are the probe's own clock, not a sleep.
const until = (t0: number, ms: number) => new Promise((r) => setTimeout(r, Math.max(0, t0 + ms - Date.now())));

test.skip(!process.env.R328_PROBE, 'a probe, run only by safari-probe.yml (R328_PROBE set); the gate never runs it (round 328)');

for (const [width, height, holdMs] of [[1280, 900, 10_000], [1280, 900, 30_000], [390, 844, 10_000]] as const) {
  test(`r328p: the front page at ${width} px with its photographs held ${holdMs / 1000} s`, async ({ page, browserName }) => {
    test.setTimeout(holdMs + 60_000);
    await page.setViewportSize({ width, height });
    let held = 0;
    await page.route(HOST, async (route) => {
      held++;
      await new Promise((r) => setTimeout(r, holdMs));
      await route.fulfill({ status: 404, body: '' }).catch(() => undefined);
    });
    // Frames counted from the page's first script, as the PC's probe counted them.
    await page.addInitScript(() => {
      const w = window as unknown as { __r328: number[] };
      w.__r328 = [];
      const f = () => { w.__r328.push(Math.round(performance.now())); requestAnimationFrame(f); };
      requestAnimationFrame(f);
    });
    const t0 = Date.now();
    await page.goto('/', { waitUntil: 'commit' }); // before the start, on purpose: the probe reads the page while its photographs are held
    const read = () => page.evaluate(() => {
      const fcp = performance.getEntriesByType('paint').find((e) => e.name === 'first-contentful-paint');
      const t = (window as unknown as { __r328?: number[] }).__r328 ?? [];
      return { now: Math.round(performance.now()), ready: document.readyState, fcp: fcp ? Math.round(fcp.startTime) : null, frames: t.length, lastFrame: t.at(-1) ?? null };
    });
    for (const s of [1000, 3000, 6000]) {
      await until(t0, s);
      const shotAt = Date.now();
      const shot = await page.screenshot({ timeout: 3000 }).then(() => 'came back', (e: Error) => `failed: ${e.message.split('\n')[0].slice(0, 80)}`);
      say({ engine: browserName, width, holdMs, at: s, screenshot: shot, screenshotMs: Date.now() - shotAt, ...(await read()) });
    }
    await until(t0, holdMs + 5000);
    say({ engine: browserName, width, holdMs, at: 'end', held, ...(await read()) });
  });
}
