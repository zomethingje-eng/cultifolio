/**
 * r260b-space: round 260, the UX hand-off's 94.8, a space's own page says each thing once, and its foot's rows look
 * pressable.
 *
 * 1. On a greenhouse held at 5 °C, watered every 10 days and kept dry December to February, each of the three figures'
 *    text appears once above the plant list (on the tiles): no line of the rules under the name, no "held at" chip, no
 *    Watering row in the facts. The list of spaces keeps its one-line summary.
 * 2. Each of the three foot rows ("A label for this space", "Photo round", "Stock check") shows the chevron "›" of "How
 *    Today decides", and its whole row is the hit area: a press at its far right opens it.
 *
 * Not run on the old code. There, by the hand-off's measure on the example's Greenhouse at 390 px: each figure three times
 * in the first screen ("Every 10 days · dry Dec to Feb · held at 5.0 °C", the chip, the tiles), and the foot rows ink
 * headings with no chevron.
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';

test.use({ locale: 'en-GB', serviceWorkers: 'block' });
const DAY = 86_400_000;
const plant = (id: string, no: string, loc: string): Row[] =>
  Object.entries({ acc: no, taxonName: 'Refusia testii', status: 'growing', nameKind: 'species', locationId: loc }).map(([f, v]) => ['accession', id, f, v] as Row);

async function open(page: Page) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, [
    ['location', 'gh', 'name', 'Greenhouse'], ['location', 'gh', 'type', 'greenhouse'], ['location', 'gh', 'floorC', 5], ['location', 'gh', 'floorHeld', true], ['location', 'gh', 'waterDays', 10], ['location', 'gh', 'dryMonths', [12, 1, 2]],
    ...plant('p1', '2026-0001', 'gh'), ...plant('p2', '2026-0002', 'gh')
  ], Date.now() - 20 * DAY, 'r260bbbbbbbbb001');
}

/** The page's words above the plant list's heading, as read (hidden text left out). Round 378's table stands between the
 *  two and says the space's figure once more, as Design's reply 14 draws it ("Its coldest night: 5 °C"): cut at its heading. */
async function aboveThePlants(page: Page) {
  return page.evaluate(() => {
    const lines = (document.querySelector('main') as HTMLElement).innerText.split('\n');
    const at = lines.findIndex((l) => /^(plants( \(including spaces inside\))?|beside each plant's habitat)$/i.test(l.trim()));
    return (at < 0 ? lines : lines.slice(0, at)).join('\n');
  });
}

test('r260b-space 1: each figure once above the plant list; the list of spaces keeps its summary @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await page.goto('/places/gh'); await ready(page);
  await expect(page.locator('#space-conds .cond')).toHaveCount(3);
  const text = (await aboveThePlants(page)).replace(/ /g, ' ');
  const count = (re: RegExp) => (text.match(re) ?? []).length;
  expect(count(/5\.0 °C/g), text).toBe(1);
  expect(count(/10 days/g), text).toBe(1);
  expect(count(/Dec to Feb|December to February/g), text).toBe(1);
  expect(count(/held at/gi), text).toBe(1);
  await expect(page.locator('#place-rules')).toHaveCount(0);
  await expect(page.locator('.idcard .pill', { hasText: 'held at' })).toHaveCount(0);
  // The list of spaces keeps its one-line summary.
  await page.goto('/places'); await ready(page);
  await expect(page.locator('.tree .row', { hasText: 'Greenhouse' }).locator('.line2')).toContainText('2 plants');
});

test('r260b-space 2: the three foot rows show the chevron and are pressed anywhere along their width @phone', async ({ page }) => {
  await open(page);
  await page.goto('/places/gh'); await ready(page);
  const ul = await page.locator('.spacerows').boundingBox();
  for (const id of ['#space-label', '#space-photo-round', '#audit-start']) {
    const row = page.locator(id);
    await expect(row).toBeVisible();
    await row.evaluate((e) => e.scrollIntoView({ block: 'center' })); // a point off the screen has no element
    expect(await row.evaluate((e) => getComputedStyle(e, '::before').content), id).toContain('›');
    const b = (await row.boundingBox())!;
    expect(b.width, id).toBeGreaterThanOrEqual(ul!.width - 1);
    expect(b.height, id).toBeGreaterThanOrEqual(44);
    // The far right of the row, past its words, is the row's own.
    const hit = await page.evaluate(([x, y, id]) => !!document.elementFromPoint(x, y)?.closest(id), [b.x + b.width - 6, b.y + b.height / 2, id] as const);
    expect(hit, id).toBe(true);
  }
  await page.locator('#space-label').evaluate((e) => e.scrollIntoView({ block: 'center' }));
  const b = (await page.locator('#space-label').boundingBox())!;
  await page.mouse.click(b.x + b.width - 6, b.y + b.height / 2);
  await expect(page).toHaveURL(/\/labels\?space=gh$/);
});
