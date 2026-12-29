/**
 * Round 436 (an outside review): a page opened in the seconds an update takes, with the scripts the framework starts from among
 * those not there yet. The framework then draws its own last page over the whole document, "500 Internal Error", which holds
 * neither the shell nor the site's error page, so the second opening of round 426 passed it by.
 *
 * 1. The front page and a species page open by themselves once the scripts are there.
 * 2. Scripts that never come: the page says so, with the way to open it again.
 * Round 438: the last page is the site's own, and says what is happening while it asks again (r438b); it had said "500 Internal Error" then.
 *
 * On b40a0736: 1 and 2 FAILED in all three engines ("500 Internal Error", for good).
 */
import { test, expect } from '@playwright/test';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });
/** The test's server behind a door that answers the build's page parts "not found" while `shut`. */
async function door(base: string) {
  const st = { shut: true, pages: 0, url: '' };
  const s = http.createServer(async (q, r) => {
    const u = q.url ?? '';
    if ((q.headers.accept ?? '').includes('text/html')) st.pages++;
    if (st.shut && /\/_app\/immutable\/nodes\/[^/]+\.js$/.test(u)) { r.writeHead(404, { 'cache-control': 'no-store', 'content-length': 0, 'x-content-type-options': 'nosniff' }); r.end(); return; }
    try {
      const x = await fetch(base + u, { headers: { accept: q.headers.accept ?? '*/*' }, redirect: 'manual' }), b = Buffer.from(await x.arrayBuffer());
      const h: Record<string, string> = {};
      for (const k of ['content-type', 'cache-control', 'content-security-policy', 'location']) { const v = x.headers.get(k); if (v) h[k] = v; }
      r.writeHead(x.status, h); r.end(b);
    } catch { r.writeHead(502); r.end(); /* the browser left while the page was still asking */ }
  });
  await new Promise<void>((ok) => s.listen(0, '127.0.0.1', ok));
  st.url = `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
  return { st, close: () => { s.closeAllConnections(); s.close(); } };
}

for (const [what, path, h1] of [['the front page', '/', /./], ['a species page', '/species/copiapoa-cinerea', /Copiapoa cinerea/]] as const) {
  test(`r436b 1: ${what} opens by itself once its scripts are there`, async ({ page, baseURL }) => {
    test.setTimeout(60_000);
    const d = await door(baseURL!);
    try {
      await page.goto(d.st.url + path); // before the start, on purpose
      await expect(page.locator('body[data-status] #waiting')).toBeVisible();
      d.st.shut = false;
      await ready(page);
      await expect(page.locator('h1').first()).toHaveText(h1);
      await expect(page.locator('main')).toBeVisible();
      await expect(page.locator('body[data-status]')).toHaveCount(0);
      expect(d.st.pages, 'opened again once').toBe(2);
    } finally { d.close(); }
  });
}
test('r436b 2: scripts that never come: the page says so, and opens at a press', async ({ page, baseURL }) => {
  test.setTimeout(60_000);
  const d = await door(baseURL!);
  try {
    await page.goto(`${d.st.url}/species/copiapoa-cinerea`); // before the start, on purpose
    await expect(page.locator('#stopped')).toBeVisible({ timeout: 40_000 });
    await expect(page.locator('#stopped')).toContainText('Something it needs did not arrive. This does not touch your plants, which are kept in this browser.');
    await expect(page).toHaveTitle('Cultifolio');
    d.st.shut = false;
    await page.getByRole('link', { name: 'Open it again' }).click();
    await ready(page);
    await expect(page.locator('h1').first()).toHaveText(/Copiapoa cinerea/);
  } finally { d.close(); }
});
