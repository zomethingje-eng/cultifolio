import { test, expect, type Page } from '@playwright/test';
import { openFold } from './helpers/smoke';
import { inject } from './helpers/inject';

/**
 * Round sixty-one (agent L): the record pages keyed by their record (decision 2), adopted from the records review's
 * docs/review-60/tests/records--r60.spec.ts (findings 1, 2 and 4's `?parent=`, which failed on the round-sixty base, and
 * its Undo guard), with the round's other record-page items: a stranger's label headed "A plant label" (the grower
 * review's 13), a removed plant's label after another plant took its number, "Select these" on a place page, the sample
 * collection's locked Sync page keeping its h1 (the accessibility review's 10), the held notice off paper, and the parked
 * notice's fields in words. Each test opens its own context, so the collection starts empty.
 *
 * The review's finding 3 (labels), finding 4's front-page Enter and finding 13 (the sample) are other agents' (G, W).
 */

async function ready(p: Page) {
  await p.locator('html[data-ready]').waitFor({ state: 'attached' });
}
/* `inject` is the shared helper (./helpers/inject.ts), the arrival order this file's copy wrote and the fold counter (round sixty-two; harness 2). */
const plant = (id: string, no: string, name: string, more: Record<string, string> = {}): Array<[string, string, string, string]> => [['accession', id, 'acc', no], ['accession', id, 'taxonName', name], ['accession', id, 'status', 'growing'], ...Object.entries(more).map(([k, v]) => ['accession', id, k, v] as [string, string, string, string])];

test('an edit form open on one plant does not follow the shared-number link to another plant (records review 1; failed on round sixty)', async ({ page }) => {
  page.on('dialog', (d) => d.accept()); // "Leave this page? What you typed here will be lost."
  await page.goto('/plants'); await ready(page);
  await inject(page, [...plant('r-two-a', '2026-0042', 'Copiapoa cinerea', { price: '5' }), ...plant('r-two-b', '2026-0042', 'Welwitschia mirabilis', { price: '40' })], Date.now() - 3_600_000);
  await page.goto('/plants/r-two-a'); await ready(page);
  await page.locator('.idcard .cardmenu > button').click();
  await page.locator('#card-menu [role=menuitem]', { hasText: 'Edit' }).click();
  await page.fill('#ed-price', '7.50');
  await page.locator('#shared-number a').first().click();
  await expect(page).toHaveURL(/\/plants\/r-two-b$/);
  await expect(page.locator('h1')).toContainText('Welwitschia');
  await expect(page.locator('#ed-form')).toHaveCount(0); // nothing carried: the page is made afresh for the other plant
  await expect(page.locator('#ed-price')).toHaveCount(0);
});

test('a notes draft is not carried by browser Back to the other plant (records review 1; failed on round sixty)', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('/plants'); await ready(page);
  await inject(page, [...plant('r-a', '2026-0042', 'Copiapoa cinerea', { notes: 'A: grafted' }), ...plant('r-b', '2026-0042', 'Welwitschia mirabilis', { notes: 'B: female, from seed' })], Date.now() - 3_600_000);
  await page.goto('/plants/r-a'); await ready(page);
  await page.locator('#shared-number a').first().click();
  await expect(page.locator('h1')).toContainText('Welwitschia');
  await openFold(page, 'plant-notes'); // round 136: the section is folded to one line
  await page.locator('.cult .foot .linkish', { hasText: 'Edit' }).first().click();
  await page.fill('#acc-notes', 'B: female, from seed; flowered 2026');
  await page.goBack();
  await expect(page.locator('h1')).toContainText('Copiapoa cinerea');
  await expect(page.locator('#acc-notes')).toHaveCount(0);
  await expect(page.locator('main')).toContainText('A: grafted');
});

test('a place\'s edit form does not follow the link into a place inside it (records review 1; failed on round sixty)', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('/plants'); await ready(page);
  await inject(page, [['location', 'g', 'name', 'Greenhouse'], ['location', 'b1', 'name', 'Bench 1'], ['location', 'b1', 'parentId', 'g']], Date.now() - 3_600_000);
  await page.goto('/places/g'); await ready(page);
  await page.locator('#space-menu-btn').click(); // round 123: Edit is in the space's "···" menu
  await page.locator('#space-menu button', { hasText: /^Edit$/ }).click();
  await page.fill('#e-name', 'Glasshouse');
  await page.locator('a.azrow.inside', { hasText: 'Bench 1' }).click();
  await expect(page).toHaveURL(/\/places\/b1$/);
  await expect(page.locator('#e-name')).toHaveCount(0);
  await page.goto('/places/g'); await ready(page);
  await expect(page.locator('h1')).toContainText('Greenhouse'); // and nothing was renamed
});

test('your own removed plant\'s label offers Restore, not "someone\'s collection" (records review 2; failed on round sixty)', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await inject(page, [...plant('r-a', '2026-0001', 'Copiapoa cinerea'), ['accession', 'r-a', '_deleted', true]], Date.now() - 3_600_000);
  await page.goto('/plants/r-a#s=copiapoa-cinerea&n=Copiapoa%20cinerea'); await ready(page);
  await expect(page.locator('main')).toContainText('can be brought back', { timeout: 10000 });
  await expect(page.locator('#foreign-label')).toHaveCount(0);
  await expect(page.locator('h1')).toHaveText('2026-0001'); // the number, not the internal id
  await page.getByRole('button', { name: 'Restore this plant' }).click();
  await expect(page.locator('h1')).toContainText('Copiapoa cinerea');
});

test('a removed plant whose number another plant has taken is still found by its label, and comes back under the next number', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  const t0 = Date.now() - 3_600_000;
  await inject(page, [...plant('r-a', '2026-0001', 'Copiapoa cinerea'), ['accession', 'r-a', '_deleted', true]], t0);
  await inject(page, plant('r-b', '2026-0001', 'Lithops lesliei'), t0 + 60_000, 'fedcbafedcba0000'); // reached this device after the removal
  await page.goto('/plants/r-a#s=copiapoa-cinerea&n=Copiapoa%20cinerea'); await ready(page);
  await expect(page.locator('#removed-plant')).toContainText('Copiapoa cinerea was removed');
  await page.getByRole('button', { name: 'Restore this plant' }).click();
  await expect(page.locator('.toast')).toContainText('2026-0001 is another plant\'s now');
  // The number typed: since the stage 3 fixes of round eighty-seven (review B1), a number a plant was renumbered off
  // lists both plants, the one holding it and the one moved off it, and opens neither by itself.
  await page.goto('/plants/2026-0001'); await ready(page);
  await expect(page.locator('#label-choices li')).toHaveCount(2);
  await page.locator('#label-choices li', { hasText: 'numbered 2026-0001 now' }).locator('a').click();
  await expect(page.locator('h1')).toContainText('Lithops lesliei');
});

test('a stranger\'s label is headed "A plant label", not the id its code carries (grower review 13)', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await page.goto('/plants/rmuvujahh009149b1dd500cl0g5#s=copiapoa-cinerea&n=Copiapoa%20cinerea'); await ready(page);
  await expect(page.locator('h1')).toHaveText('A plant label');
  await expect(page.locator('#foreign-label')).toContainText("This device's collection does not hold this plant"); // round 177 (70.13)
  await expect(page.locator('main')).not.toContainText('rmuvujahh009149b1dd500cl0g5');
  await expect(page.locator('main')).not.toContainText('No plant with this number');
  await expect(page).toHaveTitle(/^A plant label/);
});

test('/propagation/new?parent=<a shared number> picks neither plant; by id, it picks that one (records review 4; failed on round sixty)', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await inject(page, [...plant('r-two-a', '2026-0042', 'Copiapoa cinerea'), ...plant('r-two-b', '2026-0042', 'Copiapoa humilis')], Date.now() - 3_600_000);
  await page.goto('/propagation/new?parent=2026-0042'); await ready(page);
  await expect(page.locator('#s-parent')).toBeVisible();
  await expect(page.locator('#s-parent option')).toHaveCount(3); // "Not one of my plants" and the two under the number
  expect(await page.locator('#s-parent').inputValue()).not.toMatch(/^r-two/);
  await page.goto('/propagation/new?parent=r-two-b'); await ready(page);
  await expect.poll(() => page.locator('#s-parent').inputValue()).toBe('r-two-b');
});

test('Undo of a removal, pressed after opening another plant, brings back the removed one (records review guard)', async ({ page }) => {
  // A toast goes at a navigation more than 600 ms after it was raised (toast.svelte.ts, onNavigate), so this guard passed
  // only when the redirect to /plants and the opening of 2026-0002 both landed within 600 ms of the removal: in WebKit
  // under the PC's four-worker run they took 1.3 s and the Undo was gone (round seventy-two, the owner's --tier=app run).
  // What the guard tests is which plant the Undo brings back, so Date.now() is held still and the toast stays; timers run.
  await page.clock.setFixedTime(Date.now());
  await page.goto('/plants'); await ready(page);
  await inject(page, [...plant('r-a', '2026-0001', 'Copiapoa cinerea'), ...plant('r-b', '2026-0002', 'Copiapoa humilis')], Date.now() - 3_600_000);
  await page.goto('/plants/2026-0001'); await ready(page);
  await page.locator('.idcard .cardmenu > button').click(); await page.locator('#menu-remove').click(); // round 131: Remove is in the plant's menu
  await page.getByRole('button', { name: 'Yes, remove 2026-0001' }).click();
  await expect(page).toHaveURL(/\/plants$/);
  await page.locator('a.accrow', { hasText: '2026-0002' }).click();
  await expect(page).toHaveURL(/2026-0002/);
  await page.locator('.toast .undo').click();
  await expect(page).toHaveURL(/\/plants\/2026-0001$/);
  await expect(page.locator('h1')).toContainText('Copiapoa cinerea');
});

test('a place page offers "Select these": My plants filtered to the place, in select mode (decision 12)', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await inject(page, [['location', 'g', 'name', 'Greenhouse'], ...plant('r-a', '2026-0001', 'Copiapoa cinerea', { locationId: 'g' })], Date.now() - 3_600_000);
  await page.goto('/places/g'); await ready(page);
  await expect(page.locator('#select-these')).toHaveAttribute('href', '/plants?place=g&select=1');
});

test('the sample collection\'s Sync page keeps its h1 and draws no sync controls (accessibility review 10; decision 10)', async ({ page }) => {
  await page.goto('/'); await ready(page);
  await page.evaluate(() => sessionStorage.setItem('cultifolio.demo', '1'));
  await page.goto('/sync'); await ready(page);
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('h1')).toHaveText('Sync');
  await expect(page.locator('#sync-start')).toHaveCount(0);
  await expect(page.locator('#sync-have-key')).toHaveCount(0);
});

test('the held notice is not printed (decision 4)', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await inject(page, plant('r-a', '2026-0001', 'Copiapoa cinerea'), Date.now() - 3_600_000);
  await inject(page, [['accession', 'r-a', 'notes', 'from a clock an hour fast']], Date.now() + 3_600_000, 'fedcbafedcba0000');
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('#held-notice')).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#held-notice')).toBeHidden();
});

test('a parked notes edit is listed by its fields in words: "notes", not "notes, notesBase" (grower review 9)', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await inject(page, plant('r-a', '2026-0001', 'Copiapoa cinerea'), Date.now() - 3_600_000);
  await inject(page, [['accession', 'r-a', 'notes', 'from 2031'], ['accession', 'r-a', 'notesBase', 'x']], Date.now() + 5 * 365 * 86_400_000, 'fedcbafedcba0000', true);
  await page.goto('/plants/r-a'); await ready(page);
  const notice = page.locator('.notice.parked');
  await expect(notice).toContainText(': notes)');
  await expect(notice).not.toContainText('notesBase');
});
