/**
 * Round 192 (docs/REVIEW-ROUND-192.md; the review hand-off's 67.8), in the browser. Proves:
 *
 * 1. /about/corrections lists the GBIF key matched by hand, with its page, the key, GBIF's name, the keys left out, the
 *    reason and the day, in the HTML the server sends.
 * 2. A page whose records come from a key matched by hand says so where its records show, and its Other GBIF keys line
 *    says "matched by hand, not by the rule". The fixture has no such page, so a key is put into Copiapoa cinerea's data
 *    on a visit inside the app (as r75g puts okra's range).
 *
 * On 8ad255b: 1 FAILED (no section); 2 FAILED (no line; the key was said as Kew's file's reading).
 */
import { test, expect, type Page, type Route } from '@playwright/test';
import * as devalue from 'devalue';

test.use({ serviceWorkers: 'block' });
const ready = async (p: Page) => p.locator('html[data-ready]').waitFor({ state: 'attached' });

test('r192b 1: /about/corrections lists the key matched by hand', async ({ request }) => {
  const html = await (await request.get('/about/corrections')).text();
  expect(html).toContain('GBIF keys matched by hand (1)');
  expect(html).toMatch(/<a href="\/species\/taraxacum-sect-taraxacum">\/species\/taraxacum-sect-taraxacum<\/a> reads GBIF's key <a href="https:\/\/www\.gbif\.org\/species\/5394163"[^>]*>5394163<\/a>, Taraxacum officinale Weber ex F\.H\.Wigg\.; 2 keys GBIF files under it left out/);
  expect(html).toContain('2026-12-04');
});

test('r192b 2: a page read under a key matched by hand says so', async ({ page }) => {
  await page.route(/\/species\/copiapoa-cinerea\/__data\.json/, async (route: Route) => {
    const res = await route.fetch();
    const [first, ...rest] = (await res.text()).split('\n');
    const j = JSON.parse(first) as { nodes: Array<{ type: string; data?: unknown[] }> };
    for (const n of j.nodes) {
      if (n.type !== 'data' || !n.data) continue;
      const d = devalue.unflatten(n.data as never) as { d?: { occurrences: Record<string, unknown> } };
      if (!d.d) continue;
      d.d.occurrences.keys = [{ key: 5394163, name: 'Taraxacum officinale Weber ex F.H.Wigg.', kew: 'matched by hand, not by the rule: a test (the hand list, 2026-12-04)', n: 12, from: 'api', hand: true }];
      n.data = JSON.parse(devalue.stringify(d));
    }
    const headers = Object.fromEntries(Object.entries(res.headers()).filter(([k]) => !/^(content-length|transfer-encoding|content-encoding)$/i.test(k)));
    await route.fulfill({ status: res.status(), headers, body: [JSON.stringify(j), ...rest].join('\n') });
  });
  await page.goto('/genus/copiapoa'); await ready(page);
  await expect(async () => {
    await page.locator('ul.tiles a[href="/species/copiapoa-cinerea"]').click();
    await expect(page).toHaveURL(/\/species\/copiapoa-cinerea$/, { timeout: 3000 });
  }).toPass({ timeout: 20_000 });
  const line = page.locator('#hand-key-line');
  await expect(line).toHaveText("The records and photographs are read under GBIF's key 5394163 (Taraxacum officinale Weber ex F.H.Wigg.), matched to this page by hand, not by the rule, on the hand list.");
  await expect(line.locator('a').last()).toHaveAttribute('href', '/about/corrections#hand-keys');
  await page.locator('#evidence-fold > summary').click();
  await expect(page.locator('#other-keys')).toContainText("Records also from GBIF's key 5394163 (Taraxacum officinale Weber ex F.H.Wigg.): matched by hand, not by the rule: a test (the hand list, 2026-12-04); 12 records");
});
