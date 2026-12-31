/**
 * Round 458 (the owner, Design's reply 41 and the reviewer's reply 153): a report and a guide are one thing, a guide.
 *
 * Proves: the old addresses lead for good to the new ones, their query kept, and one list holds the guides; the empty form
 * on a phone is three screens at most from its first question to its button; Preview with a box unwritten says why beside
 * it; a plant with no photograph of its own can be given one from the device; nothing of the log goes in until "Use this"
 * is pressed, and what goes in is said as the log's; a plant that died is asked "What would you do differently?" and its
 * card says so in the heading; "I no longer have it" is said as that; and a guide whose grower says how many others of the
 * genus they grow stands on the genus's page, marked with its species, and on no other species' page.
 *
 * On 8e20cde1: 1 to 3 and 6 to 8 FAILED (/guides/write is not a page there and /growers/reports does not redirect; the
 * form at its old address had neither "I no longer have it", "What would you do differently?" nor the genus's question),
 * 4 FAILED (a plant with no photograph had no way to choose one), 5 FAILED (the log's lines were in from the start).
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { useThis } from './helpers/growers-page';
import { SAY_ONE } from '../../src/lib/growers/says';

const DAY = 86_400_000;
const WRITE = '/guides/write?species=copiapoa-cinerea';

async function place(page: Page, sel: string) {
  await page.locator(sel).selectOption('windowsill');
  await page.locator('#r-hemi').getByRole('radio', { name: 'Northern' }).check();
}
async function opened(page: Page) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
}
const plant = (id: string, acc: string, o: Record<string, string> = {}): Row[] => Object.entries({ acc, taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', acquired: '2023-05-10', ...o }).map(([f, v]) => ['accession', id, f, v] as Row);
const line = (id: string, acc: string, d: string, t: string, o: Record<string, string> = {}): Row[] => Object.entries({ acc, d, t, ...o }).map(([f, v]) => ['event', id, f, v] as Row);
async function preview(page: Page, name: string) {
  await page.locator('#r-preview').click();
  const step = page.locator('#g-name');
  await expect(step.or(page.locator('#report-preview'))).toBeVisible();
  if (await step.isVisible()) { await step.fill(name); await page.locator('#g-name-go').click(); }
  return page.locator('#report-preview .rcard');
}

test('r458b 1: the old addresses lead for good to the new, their query kept', async ({ page, request }) => {
  for (const [from, to] of [['/growers/reports', '/guides'], ['/growers/reports?genus=Copiapoa', '/guides?genus=Copiapoa'], ['/growers/write?species=copiapoa-cinerea', WRITE], ['/growers/report/rabcdefghjkmn', '/guides/rabcdefghjkmn']] as const) {
    const r = await request.get(from, { maxRedirects: 0 });
    expect(r.status(), from).toBe(301);
    expect(r.headers()['location'], from).toBe(to);
  }
  await page.goto('/growers/reports'); await ready(page);
  await expect(page).toHaveURL(/\/guides$/);
  await expect(page.locator('h1')).toHaveText("Growers' guides");
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /\/guides$/);
});

test('r458b 2: the empty form is three screens of a phone at most, its two rows closed @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(WRITE); await ready(page);
  for (const id of ['r-mix', 'r-figures']) await expect(page.locator(`#${id}`)).not.toHaveAttribute('open', '');
  const tall = await page.evaluate(() => Math.round(document.querySelector('#r-preview')!.getBoundingClientRect().bottom - document.querySelector('#report-form')!.getBoundingClientRect().top));
  test.info().annotations.push({ type: 'height', description: String(tall) });
  expect(tall).toBeLessThanOrEqual(3 * 844);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('r458b 3: Preview of a guide with no box written says why beside the first box @phone', async ({ page }) => {
  await page.goto(WRITE); await ready(page);
  await place(page, '#m-setting');
  await page.locator('#r-preview').click();
  await expect(page.locator('#r-msg')).toHaveText(SAY_ONE);
  await expect(page.locator('#r-words')).toBeFocused();
  await expect(page.locator('#r-msg')).toBeInViewport();
  const gap = await page.evaluate(() => document.querySelector('#r-msg')!.getBoundingClientRect().top - document.querySelector('#r-words')!.getBoundingClientRect().bottom);
  expect(Math.abs(gap)).toBeLessThan(80);
  await page.locator('#r-tips').fill('Wait for the pot to dry.');
  await expect(await preview(page, 'Any Box')).toBeVisible(); // any box is enough
});

test('r458b 4: a plant with no photograph of its own can be given one', async ({ page }) => {
  await opened(page);
  await inject(page, plant('ph1', '2023-0458'), Date.now() - DAY, 'r458bbbbbbbbb001');
  await page.goto('/plants/ph1/report'); await ready(page);
  await expect(page.locator('.pchoice')).toHaveCount(0);
  const b64 = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 640; c.height = 480; const g = c.getContext('2d')!; g.fillStyle = '#2a6'; g.fillRect(0, 0, 640, 480); return c.toDataURL('image/jpeg', 0.85).split(',')[1]; });
  await page.locator('#m-photo').setInputFiles({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(b64, 'base64') });
  await expect(page.locator('#r-photo img.mphoto')).toBeVisible();
  await place(page, '#r-setting');
  await page.locator('#r-words').fill('Slow and steady.');
  await page.locator('#m-photo-month').fill('2026-10');
  const card = await preview(page, 'New Photo');
  await expect(card.locator('.rphoto img')).toBeVisible();
});

test('r458b 5: nothing of the log goes in until "Use this", and it is said as the log\'s', async ({ page }) => {
  await opened(page);
  await inject(page, [...plant('lg1', '2023-0459'), ...line('lg1a', 'lg1', '2026-05-02', 'water'), ...line('lg1b', 'lg1', '2026-06-02', 'water'), ...line('lg1c', 'lg1', '2026-07-02', 'water')], Date.now() - DAY, 'r458bbbbbbbbb002');
  await page.goto('/plants/lg1/report'); await ready(page);
  await expect(page.locator('.fromlog button[aria-pressed=true]')).toHaveCount(0);
  await place(page, '#r-setting');
  await page.locator('#r-water-words').fill('When the pot is light.');
  let card = await preview(page, 'Log Asker');
  await expect(card.locator('[data-row=water]')).not.toContainText('from their log');
  await expect(card.locator('.rwho')).toContainText('from memory');
  await page.getByRole('button', { name: '‹ Back to the guide' }).click();
  await useThis(page, 'water');
  card = await preview(page, 'Log Asker');
  await expect(card.locator('[data-row=water]')).toContainText('“When the pot is light.”');
  await expect(card.locator('[data-row=water]')).toContainText('3 waterings, all between May and July');
  await expect(card.locator('[data-row=water]')).toContainText('· from their log');
  await expect(card.locator('.rwho')).toContainText('partly from their log');
});

test('r458b 6: a plant that died is asked what its grower would do differently, and its card says so first', async ({ page }) => {
  await page.goto(WRITE); await ready(page);
  await expect(page.locator('label:has(#r-tips) > span')).toHaveText('Your tips for someone starting out');
  await place(page, '#m-setting');
  await page.locator('#r-now-lost').check();
  await expect(page.locator('label:has(#r-tips) > span')).toHaveText('What would you do differently?');
  await page.locator('#r-stood').fill('2');
  await page.locator('#r-tips').fill('Water less in winter.');
  const card = await preview(page, 'Lost One');
  await expect(card.locator('.rtitle')).toHaveText('Copiapoa cinerea, died after 2 years on a windowsill');
  await expect(card.locator('[data-row=tips]')).toContainText('What would you do differently?');
});

test('r458b 7: a plant passed on is neither alive nor lost', async ({ page }) => {
  await page.goto(WRITE); await ready(page);
  await place(page, '#m-setting');
  await page.locator('#r-now-gone').check();
  await page.locator('#r-words').fill('It went to a friend.');
  const card = await preview(page, 'Passed On');
  await expect(card.locator('.chip')).toHaveText(/no longer/i);
  await expect(card.locator('.rtitle')).not.toContainText('died');
  await expect(card).not.toContainText('Alive');
});

test('r458b 8: how many others of the genus: said on the genus\'s page, marked with its species, and on no other species', async ({ page }) => {
  await page.goto(WRITE); await ready(page);
  await place(page, '#m-setting');
  await page.locator('#r-words').fill('All of mine stand together.');
  await page.locator('#r-genus').fill('12');
  const said = 'Written about Copiapoa cinerea. The grower says they grow 12 other species of Copiapoa the same way.';
  await expect(await preview(page, 'Many Kinds')).toContainText(said);
  // The genus's page, from an answer in the server's own shape: the server's guides are every test's.
  await page.route('**/api/growers/genus?g=Copiapoa', (r) => r.fulfill({ json: { genus: 'Copiapoa', reports: 1, died: '', also: [{ rid: 'rabcdefghjkmn', species: 'Copiapoa cinerea', slug: 'copiapoa-cinerea', rest: 'on a windowsill', by: 'Many Kinds', n: 12 }], species: [{ name: 'Copiapoa cinerea', slug: 'copiapoa-cinerea', n: 1 }] } }));
  await page.goto('/genus/copiapoa'); await ready(page);
  await expect(page.locator('#genus-also')).toContainText(said);
  await expect(page.locator('#genus-also a')).toHaveAttribute('href', '/guides/rabcdefghjkmn');
  await page.goto('/species/copiapoa-humilis'); await ready(page);
  await expect(page.locator('main')).not.toContainText('The grower says they grow');
});
