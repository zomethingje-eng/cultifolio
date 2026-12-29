/**
 * Round 442 (an outside review: with 1 script in 10 lost for three seconds, 5 openings of 12 stood at "This page did not open" with every
 * script there again; the same door here, 9 of 12 on My plants and Browse). A page opens itself again when a script of it did not
 * arrive; it did so once in a minute, and a second opening that lost another script stood. It is now three times in the minute.
 *
 * 1. A page that loses a script at each of its first three openings opens by itself at the fourth.
 * 2. One that loses a script at every opening stops after three, says so, and leaves the way to open it again.
 *
 * On 5c912c67: 1 FAILED (two openings, then "This page did not open"), 2 FAILED (two openings, not four).
 */
import { test, expect } from '@playwright/test';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });
/** The test's server behind a door that answers "not found" for two seconds to the first page part each opening asks for, for the first `losing` openings; no script is kept, so each opening asks for all of them. (Lost once only, WebKit and Firefox asked again by themselves and that opening stood.) */
async function door(base: string, losing: number) {
  const st = { pages: 0, lost: 0, part: '', till: 0, url: '' };
  const s = http.createServer(async (q, r) => {
    const u = q.url ?? '', page = (q.headers.accept ?? '').includes('text/html');
    if (page) st.pages++;
    if (st.pages <= losing && st.lost < st.pages && /\/_app\/immutable\/nodes\/[^/]+\.js$/.test(u)) { st.lost = st.pages; st.part = u; st.till = Date.now() + 2000; }
    if (u === st.part && Date.now() < st.till) { r.writeHead(404, { 'cache-control': 'no-store', 'content-length': 0, 'x-content-type-options': 'nosniff' }); r.end(); return; }
    try {
      const x = await fetch(base + u, { headers: { accept: q.headers.accept ?? '*/*' }, redirect: 'manual' }), b = Buffer.from(await x.arrayBuffer());
      const h: Record<string, string> = {};
      for (const k of ['content-type', 'content-security-policy', 'location']) { const v = x.headers.get(k); if (v) h[k] = v; }
      r.writeHead(x.status, { ...h, 'cache-control': 'no-store' }); r.end(b);
    } catch { r.writeHead(502); r.end(); /* the browser left while the page was still asking */ }
  });
  await new Promise<void>((ok) => s.listen(0, '127.0.0.1', ok));
  st.url = `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
  return { st, close: () => { s.closeAllConnections(); s.close(); } };
}

for (const path of ['/plants', '/browse']) {
  test(`r442c three openings 1: ${path} opens by itself, at the fourth at the latest`, async ({ page, baseURL, browserName }) => {
    test.setTimeout(90_000);
    const d = await door(baseURL!, 3);
    try {
      await page.goto(d.st.url + path, { waitUntil: 'commit' }); // before the start, on purpose
      await expect(page.locator('html[data-ready]')).toBeAttached({ timeout: 60_000 });
      await ready(page);
      await expect(page.locator('#stopped')).toHaveCount(0);
      if (browserName === 'chromium') expect(d.st.pages).toBe(4); // WebKit and Firefox may ask for a lost part again themselves, and that opening stands
      else expect(d.st.pages).toBeLessThanOrEqual(4);
    } finally { d.close(); }
  });
}

test('r442c three openings 2: a page that loses a script every time stops, and says so', async ({ page, baseURL, browserName }) => {
  test.skip(browserName !== 'chromium', 'the other engines may ask for a lost part again themselves, so the count is not the same each time; the script that counts is one');
  test.setTimeout(90_000);
  const d = await door(baseURL!, 99);
  try {
    await page.goto(`${d.st.url}/browse`, { waitUntil: 'commit' }); // before the start, on purpose
    await expect.poll(() => d.st.pages, { timeout: 60_000 }).toBe(4);
    await expect(page.locator('#stopped')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('html[data-again]')).toHaveCount(0);
    expect(d.st.pages).toBe(4);
    await page.getByRole('link', { name: 'Open it again' }).click(); // the reader's own press, and still none by itself within the minute
    await expect.poll(() => d.st.pages).toBe(5);
    await expect(page.locator('#stopped')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('html[data-again]')).toHaveCount(0);
    expect(d.st.pages).toBe(5);
  } finally { d.close(); }
});
