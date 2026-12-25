/**
 * Round 399: what the coordinator's own review of 24 December 2026 found, on the screen.
 *
 * 1. A pot put right to the words of an older Repotted line is the pot shown, with the later line's beside it.
 * 2. A Died line removed and put back by Undo has its note in the "No longer held" notice again.
 * 3. The genus list and a genus's sheet stay inside a 320 px phone: the sheet's table scrolls in its own box.
 *
 * On b89f44a2, read from its code and not run there: 1 fails ("Medium saved.", and the page kept 11 cm); 2 fails (the note was gone); 3 fails (the sheet's
 * page was 389 px wide at 320).
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

const DAY = 86_400_000;
const plant = (id: string, no: string, more: Record<string, unknown> = {}): Row[] => Object.entries({ acc: no, taxonName: 'Welwitschia mirabilis', status: 'growing', nameKind: 'species', ...more }).map(([f, v]) => ['accession', id, f, v] as Row);
const line = (id: string, more: Record<string, unknown>): Row[] => Object.entries({ acc: 'p1', t: 'repot', ...more }).map(([f, v]) => ['event', id, f, v] as Row);
const on = (back: number) => new Date(Date.now() - back * DAY).toISOString().slice(0, 10);

test('r399d 1: a pot corrected to an older repotting\'s words is the pot shown', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await inject(page, [...plant('p1', '2026-0001', { medStep: 'all', medParts: ['pumice'], medPot: '11 cm' }), ...line('e1', { d: on(200), medPot: '9 cm' }), ...line('e2', { d: on(20), medPot: '11 cm' })], Date.now() - 20 * DAY, 'r399dddddddddd1');
  await page.goto('/plants/2026-0001'); await ready(page);
  await expect(page.locator('#medium-state')).toHaveText('all mineral · pumice · pot 11 cm');
  await page.locator('details#medium').evaluate((e) => { (e as HTMLDetailsElement).open = true; });
  await page.locator('#medium-change').click();
  await page.locator('#pm-pot').fill('9 cm');
  await page.locator('#pm-save').click();
  await expect(page.locator('#medium-state')).toHaveText('all mineral · pumice · pot 9 cm');
  await expect(page.locator('#pot-now')).toHaveText(/^Pot\s*9 cm, recorded \d{4}-\d\d-\d\d \(before: 11 cm, repotted \d{4}-\d\d-\d\d\)$/);
});

test('r399d 2: a Died line put back has its note back @phone', async ({ page }: { page: Page }) => {
  await page.goto('/plants'); await ready(page);
  await inject(page, plant('p2', '2026-0002'), Date.now() - 3 * DAY, 'r399dddddddddd2');
  await page.goto('/plants/2026-0002'); await ready(page);
  await page.getByRole('button', { name: 'Record…', exact: true }).click();
  await page.locator('#ev-gone').click();
  await page.locator('#deacc-reason').selectOption('died');
  await page.fill('#deacc-note', 'brown at the collar after frost');
  await page.locator('#deacc-save').click();
  const gone = page.locator('#no-longer-held');
  await expect(gone).toContainText('brown at the collar after frost');
  await page.locator('details#log').evaluate((e) => { (e as HTMLDetailsElement).open = true; });
  await page.locator('.tlrow', { hasText: 'brown at the collar' }).first().getByRole('button', { name: /^Remove this entry/ }).click();
  await page.locator('.tlrow .rm.confirm').click();
  await expect(gone).toHaveCount(0);
  await page.locator('.toast .undo').click();
  await expect(gone).toContainText('brown at the collar after frost');
});

test('r399d 3: the genus list and the sheet stay inside a small phone @phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const at of ['/genus', '/genus/copiapoa/sheet']) {
    await page.goto(at); await ready(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), at).toBeLessThanOrEqual(320);
  }
  const box = page.locator('#genus-sheet .tablewrap');
  expect(await box.evaluate((e) => e.scrollWidth >= e.clientWidth && getComputedStyle(e).overflowX)).toBe('auto');
});
