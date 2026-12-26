/**
 * Round 413 (docs/REVIEW-ROUND-413.md; the reviewer's reply 108): sizes this site's rounding changed, on My plants.
 *
 * 1. Two sizes the log shows were rounded are listed with what each was; one typed again since is not. Put back in one
 *    press, taken back with Undo, and then not offered again.
 * 2. Left as they are: nothing is written, and it is not offered on the next visit. A collection with none says nothing.
 * 3. More than three stand under one fold, opened by one press.
 *
 * On 786dfb04 nothing on My plants said any of it. FAILED.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { inject, type Row } from './helpers/inject';

test.use({ serviceWorkers: 'block' });

const T = Date.UTC(2026, 11, 10);
const plant = (id: string, no: string): Row[] => Object.entries({ acc: no, taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species' }).map(([f, v]) => ['accession', id, f, v] as Row);
const line = (id: string, acc: string, t: string, measures: object): Row[] => Object.entries({ acc, d: '2026-12-08', t, measures }).map(([f, v]) => ['event', id, f, v] as Row);
const sizes = (page: Page, id: string) => page.evaluate(async (event) => {
  const d = await new Promise<IDBDatabase>((res) => { const r = indexedDB.open('cultifolio'); r.onsuccess = () => res(r.result); });
  const all = await new Promise<Array<{ t: string; id: string; field: string; value: unknown }>>((res) => { const r = d.transaction('changes').objectStore('changes').getAll(); r.onsuccess = () => res(r.result); });
  d.close();
  return all.filter((c) => c.id === event && c.field === 'measures').sort((a, b) => (a.t < b.t ? -1 : 1)).map((c) => c.value);
}, id);

/** M1's height went from 4 to 5.1 mm and its pot from 120 to 119.4 by our rounding; M2's 5.1 was typed over again since. */
async function rounded(page: Page) {
  await page.goto('/plants'); await ready(page);
  await inject(page, [...plant('m1', 'M1'), ...plant('m2', 'M2'), ...line('e1', 'm1', 'measure', { h: 4, diam: 9 }), ...line('e2', 'm1', 'repot', { pot: 120 }), ...line('e3', 'm2', 'measure', { h: 4 })], T, 'r413cccccccc1');
  await inject(page, [['event', 'e1', 'measures', { h: 5.1, diam: 9 }], ['event', 'e2', 'measures', { pot: 119.4 }], ['event', 'e3', 'measures', { h: 5.1 }]] as Row[], T + 86_400_000, 'r413cccccccc1');
  await inject(page, [['event', 'e3', 'measures', { h: 5.5 }]] as Row[], T + 2 * 86_400_000, 'r413cccccccc1');
  await page.goto('/plants'); await ready(page);
}

test('r413c 1: sizes our rounding changed are listed, put back, and undone @phone', async ({ page }) => {
  await rounded(page);
  const box = page.locator('#sizes-rounded');
  await expect(page.locator('#sizes-rounded-h')).toHaveText('2 sizes may have been changed by an error of ours, when their lines were saved again in inches. Put them back?');
  await expect(box.locator('li')).toHaveCount(2);
  await expect(box.locator('li').filter({ hasText: 'height' })).toHaveText(/^M1 Copiapoa cinerea, 8 December 2026, height: 4\smm became 5\.1\smm$/);
  await expect(box.locator('li').filter({ hasText: 'pot' })).toHaveText(/^M1 Copiapoa cinerea, 8 December 2026, pot: 120\smm became 119\.4\smm$/);
  await page.click('#sizes-back');
  await expect(page.locator('#sizes-done')).toBeFocused();
  await expect(page.locator('#sizes-done')).toContainText('2 sizes put back as they were.');
  expect((await sizes(page, 'e1')).at(-1)).toEqual({ h: 4, diam: 9 });
  expect((await sizes(page, 'e2')).at(-1)).toEqual({ pot: 120 });
  await page.click('#sizes-undo');
  await expect(page.locator('#sizes-done')).toContainText('Undone: the sizes are as you found them');
  expect((await sizes(page, 'e1')).at(-1)).toEqual({ h: 5.1, diam: 9 });
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('.mpmain')).toHaveAttribute('data-notices-read', /./);
  await expect(page.locator('#sizes-rounded, #sizes-done')).toHaveCount(0);
});

test('r413c 2: left as they are, nothing is written and nothing is asked again @phone', async ({ page }) => {
  await rounded(page);
  await page.click('#sizes-leave');
  await expect(page.locator('#sizes-done')).toHaveText('Left as they are. This is not offered again here.');
  expect(await sizes(page, 'e1')).toHaveLength(2);
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('.mpmain')).toHaveAttribute('data-notices-read', /./);
  await expect(page.locator('#sizes-rounded, #sizes-done')).toHaveCount(0);
});

test('r413c 3: more than three stand in one fold @phone', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await inject(page, [...plant('m1', 'M1'), ...line('e1', 'm1', 'measure', { h: 4, diam: 9, spread: 12, caudex: 6 })], T, 'r413cccccccc3');
  await inject(page, [['event', 'e1', 'measures', { h: 5.1, diam: 10.2, spread: 12.7, caudex: 5.1 }]] as Row[], T + 86_400_000, 'r413cccccccc3');
  await page.goto('/plants'); await ready(page);
  const fold = page.locator('#sizes-rounded details');
  await expect(fold.locator('li').first()).toBeHidden();
  await fold.locator('summary').click();
  await expect(fold.locator('li')).toHaveCount(4);
  await expect(fold.locator('li').first()).toBeVisible();
});
