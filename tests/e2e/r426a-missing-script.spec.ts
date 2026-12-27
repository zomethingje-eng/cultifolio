/**
 * Round 426: a visitor who opens My plants in the seconds a deploy takes. One script of the page is answered "not found",
 * with the year's keeping the live site gave such an answer until this round, and is there a moment later.
 *
 * On ba8b8312 1 and 2 FAILED: the page stood blank, opened again and reloaded, and the script was never asked of the server
 * again. 3 FAILED (blank for good: even "Opening your plants…" was hidden by its own rule) and 4 FAILED (a year).
 */
import { test, expect } from '@playwright/test';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { ready } from './helpers/smoke';

const YEAR = 'public, immutable, max-age=31536000';
/** The test's server behind a door that answers one script "not found" while `shut`. */
async function door(base: string, which: RegExp) {
  const st = { shut: true, asked: 0, url: '' };
  const s = http.createServer(async (q, r) => {
    if (which.test(q.url ?? '')) {
      st.asked++;
      if (st.shut) { r.writeHead(404, { 'cache-control': YEAR, 'content-length': 0, 'x-content-type-options': 'nosniff' }); r.end(); return; }
    }
    try {
      const x = await fetch(base + q.url, { headers: { accept: q.headers.accept ?? '*/*' }, redirect: 'manual' }), b = Buffer.from(await x.arrayBuffer());
      const h: Record<string, string> = {};
      for (const k of ['content-type', 'cache-control', 'content-security-policy', 'location']) { const v = x.headers.get(k); if (v) h[k] = v; }
      r.writeHead(x.status, h); r.end(b);
    } catch { r.writeHead(502); r.end(); /* the browser left while the page was still asking */ }
  });
  await new Promise<void>((ok) => s.listen(0, '127.0.0.1', ok));
  st.url = `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
  return { st, close: () => { s.closeAllConnections(); s.close(); } };
}
test.use({ serviceWorkers: 'block' });

for (const [n, what, which] of [[1, "the app's first script", /\/_app\/immutable\/entry\/app\./], [2, 'a script another one imports', /\/_app\/immutable\/entry\/start\./]] as const) {
  test(`r426a ${n}: ${what} missing for a moment: My plants opens by itself once it is there`, async ({ page, baseURL }) => {
    const d = await door(baseURL!, which);
    try {
      const first = page.waitForResponse((r) => which.test(r.url()) && r.status() === 404);
      await page.goto(`${d.st.url}/plants`);
      await first;
      await expect(page.locator('#shell')).toBeVisible();
      d.st.shut = false;
      await ready(page);
      await expect(page.locator('main')).toContainText('plant', { timeout: 20_000 });
      await expect(page.locator('#shell')).toHaveCount(0);
    } finally { d.close(); }
  });
}
test('r426a 3: a script that never comes: the page says so, and that the plants are still there', async ({ page, baseURL }) => {
  test.setTimeout(60_000);
  const d = await door(baseURL!, /\/_app\/immutable\/entry\/app\./);
  try {
    await page.goto(`${d.st.url}/plants`); // before the start, on purpose
    await expect(page.locator('#shell p').first()).toHaveText('Part of this page did not arrive. This does not touch your plants, which are kept in this browser. Open it again', { timeout: 30_000 });
    d.st.shut = false;
    await page.locator('#shell a').first().click();
    await ready(page);
    await expect(page.locator('#shell')).toHaveCount(0);
  } finally { d.close(); }
});
test('r426a 4: the server never says a missing build file may be kept', async ({ request }) => {
  const r = await request.get('/_app/immutable/entry/not-there.js');
  expect(r.status()).toBe(404);
  expect(r.headers()['cache-control']).toBe('no-store');
});
