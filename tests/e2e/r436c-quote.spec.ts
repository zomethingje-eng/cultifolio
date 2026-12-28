/**
 * Round 436, part C (an outside review): on a phone the quotation's link said "more" beside a sentence that stood whole, where "What it
 * is" has the same sentence and its credit. The server cannot know how many lines a sentence takes, so the page measures it. Proves:
 *
 * 1. A quotation of one sentence of more than 100 letters that stands whole in its three lines: "credit".
 * 2. One that is cut at the third: "more".
 * 3. The search box, answered with rows of the live index's shape: "roses" has the genus Rosa first, above a rose recorded in cultivation
 *    five times where another is recorded 8,349 times, and Enter opens the genus; where no other is so far ahead, the plant stays first.
 *
 * On b40a0736: 1 FAILED ("more") and 3 FAILED (Rosa mollis first); 2 passed and holds.
 */
import { test, expect, type Page, type Route } from '@playwright/test';
import * as devalue from 'devalue';
import { servePhotos } from './r62w-shapes';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block', locale: 'en-GB' });
const WHOLE = 'Copiapoa cinerea is a species of cactus from the dry coast of northern Chile, with a grey body and black spines.';
const CUT = `Copiapoa cinerea is a species of cactus from the dry coast of northern Chile, ${'with a grey body and black spines, and yellow flowers at the woolly top of it, '.repeat(3)}and small seeds.`;
/** The page's data on a visit from its genus page, its quotation one sentence. */
async function open(page: Page, text: string) {
  await servePhotos(page);
  await page.route(/\/species\/copiapoa-cinerea\/__data\.json/, async (route: Route) => {
    const res = await route.fetch(), lines = (await res.text()).split('\n');
    const j = JSON.parse(lines[0]) as { nodes: Array<{ type: string; data?: unknown[] }> };
    for (const n of j.nodes) if (n.type === 'data' && n.data) {
      const d = devalue.unflatten(n.data as never) as { d?: { summary?: { text?: string } } };
      if (!d.d?.summary?.text) continue;
      d.d.summary.text = text;
      n.data = JSON.parse(devalue.stringify(d)) as unknown[];
    }
    lines[0] = JSON.stringify(j);
    await route.fulfill({ response: res, body: lines.join('\n') });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/genus/copiapoa'); await ready(page);
  await page.locator('html[data-collection="open"]').waitFor({ state: 'attached' });
  await page.locator('ul.tiles a[href="/species/copiapoa-cinerea"]').click();
  await expect(page.locator('h1')).toContainText('Copiapoa cinerea');
}
const drawn = (page: Page) => page.locator('#first-quote').evaluate((e) => {
  const box = e.querySelector('.pqbox')!, p = e.querySelector('.pqin') as HTMLElement;
  return { cut: p.offsetHeight > box.clientHeight + 4, lines: Math.round(box.clientHeight / parseFloat(getComputedStyle(p).lineHeight)) };
});

test('r436c 1: a sentence that stands whole has its credit', async ({ page }) => {
  await open(page, WHOLE);
  await expect(page.locator('#first-quote .pqsrc')).toHaveText(/^Wikipedia · credit/);
  const g = await drawn(page);
  expect(g.cut).toBe(false);
  expect(g.lines).toBeLessThanOrEqual(3);
});
test('r436c 2: one that is cut has more', async ({ page }) => {
  await open(page, CUT);
  await expect.poll(async () => (await drawn(page)).cut).toBe(true);
  expect((await drawn(page)).lines).toBe(3);
  await expect(page.locator('#first-quote .pqsrc')).toHaveText(/^Wikipedia · more/);
});

const rose = (slug: string, name: string, grown: number) => ({ key: slug, slug, name, family: 'Rosaceae', common: slug === 'rosa-mollis' ? 'Rose' : 'Rugosa rose', commons: ['Rose'], origin: ['Finland'], photos: 12, grown });
test('r436c 3: "roses": the genus, and what Enter opens @phone', async ({ page }) => {
  let grown = 5;
  await page.route(/\/api\/search\?/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([rose('rosa-mollis', 'Rosa mollis', grown), { ...rose('rosa-rugosa', 'Rosa rugosa', 8349), commons: [] }]) }));
  await page.route(/\/api\/suggest\?/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ rows: [{ kind: 'genus', label: 'Rosa', sci: 'Rosa', sub: 'genus · 180 species', href: '/genus/rosa', n: 180 }] }) }));
  await page.goto('/'); await ready(page);
  const box = page.locator('main .frontsearch input'), rows = page.locator('main .frontsearch [role=option]');
  await box.fill('roses');
  await expect(rows.first()).toHaveAttribute('href', '/genus/rosa');
  await expect(rows.nth(1)).toContainText('Rosa mollis');
  grown = 5000;
  await box.fill('rose');
  await expect(rows.first()).toContainText('Rosa mollis');
  grown = 5;
  await box.fill('roses');
  await expect(rows.first()).toHaveAttribute('href', '/genus/rosa');
  await box.press('Enter');
  await expect(page).toHaveURL(/\/genus\/rosa$/);
});
