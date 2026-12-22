/**
 * r370b (round 370; Design's reply 6 and the reviewer's reply 78, 22 December 2026). Proves:
 * 1. Compare names each figure once, with its source; the working opens from the row; on a phone the credits, Remove and
 *    "Add a species" stand under the table, and Remove takes the species out.
 * 2. The add form leaves out a plant found by a similar spelling of another genus with nothing to say why; the pill says
 *    which name will lead.
 * On 56f91330: all FAILED (the rows given twice; the row listed as "another genus").
 */
import { test, expect, type Route } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });
const json = (r: Route, body: unknown) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });

test('r370b 1: Compare says each figure once, and a phone\'s table holds figures alone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/compare?s=copiapoa-cinerea,copiapoa-humilis'); await ready(page);
  const labels = await page.locator('.cmp > .row:not(.head) > .rowlab').allInnerTexts();
  for (const w of [/warmest month/i, /^(rain in|rain a year)/i, /(daily|open-sky) light/i]) expect(labels.filter((l) => w.test(l.trim())), String(w)).toHaveLength(1);
  await expect(page.locator('.pairrow .src')).toHaveText(['· NASA POWER', '· NASA POWER', '· CHELSA', '· CHELSA', '· CHELSA']);
  const work = page.locator('.pairrow details.work').last();
  await expect(work.locator('p').first()).toBeHidden();
  await work.locator('summary').click();
  await expect(work.locator('p').first()).toContainText('Copiapoa cinerea');
  const top = (sel: string) => page.locator(sel).first().evaluate((e) => e.getBoundingClientRect().top);
  const end = await page.locator('.cmp').evaluate((e) => e.getBoundingClientRect().bottom);
  expect(await top('.cmpfoot')).toBeGreaterThanOrEqual(end);
  expect(await top('.cmpwrap .picker')).toBeGreaterThan(end);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.locator('.cmpfoot').getByRole('link', { name: /^Remove Copiapoa humilis/ }).click();
  await expect(page.locator('.cmp .head .nm')).toHaveCount(1);
});

test('r370b 2: nothing unrelated is offered for a name typed, and the pill says the name that leads', async ({ page }) => {
  const canna = { key: 'k1', slug: 'canna-indica', name: 'Canna indica', gbif: 1, family: 'Cannaceae', common: 'Indian shot', commons: [], origin: [], photos: 0, open: 0, climate: 'ok' };
  const pothos = { key: 'k2868241', slug: 'epipremnum-aureum', name: 'Epipremnum aureum', gbif: 2868241, family: 'Araceae', common: "Devil's ivy", commons: ['Golden pothos'], origin: ['Society Is.'], photos: 0, open: 3, climate: 'ok' };
  await page.route(/\/api\/search\?/, (r) => (/pothos/i.test(r.request().url()) ? json(r, [pothos]) : r.fulfill({ status: 200, contentType: 'application/json', headers: { 'x-search-near': '1' }, body: JSON.stringify([canna]) })));
  await page.route(/\/api\/names\?/, (r) => json(r, []));
  await page.goto('/plants/new'); await ready(page);
  const input = page.locator('#species-name');
  await input.fill("Mum's lilly");
  await expect(page.locator('.picker [role=option]').last()).toContainText('Just call it');
  await expect(page.locator('.picker [role=listbox]')).not.toContainText('Canna indica');
  await input.fill('pothos');
  const first = page.locator('.picker [role=option]').first();
  await expect(first).toContainText('Golden pothos'); // the answer is in: until then "Just call it" is the only row
  await first.click();
  await expect(page.locator('.picker .pill').first()).toHaveText('matched to the reference · it will be listed as Golden pothos');
});
