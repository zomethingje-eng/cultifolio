/**
 * Round 380 (the reviewer's reply 91), in the browser: whose months a page prints when nobody has said where they grow.
 * Proves:
 *
 * 1. On a southern habitat's species page a reader who has said nothing is shown the habitat's own months with its
 *    hemisphere named, never "your months" and never months moved by the north; the server's page says the same as the
 *    page once its scripts run, nothing complains of a mismatch, and no hemisphere cookie is written.
 * 2. "My months" asks which hemisphere; the answer is kept as Settings keeps it, moves the months, puts the focus back on
 *    "My months", and rides to the server on the next load.
 * 3. An answer that moves nothing (the reader's side is the habitat's) keeps the switch where it was and says so.
 * 4. The one chart's "Show in my months" asks the same.
 * 5. Compare prints one calendar, named once over the table: the habitats' own until the reader has said where they grow, then
 *    theirs (round 407; the choice itself is r407c's).
 * 6. Settings says "Not said" and assumes nothing.
 * 7. A plant's page says its habitat's months and asks before it offers rest months.
 * 8. A label's care line marks the habitat's months with their hemisphere, and the page asks.
 *
 * On f5dfdb10: FAILED, all eight ("Northern hemisphere unless you say", "My months" pressed on load, Compare's seasons in
 * the north's months, "Not said (north is assumed)", rest months offered for the north).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready, openFold } from './helpers/smoke';
import { allOpen } from './helpers/folds';
import { growsIn } from './helpers/hemisphere';
import { inject, type Row } from './helpers/inject';

test.beforeEach(async ({ context }) => allOpen(context)); // the long page's sections start open (helpers/folds.ts)
test.use({ serviceWorkers: 'block' });
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
async function noThirdParty(page: Page) { await page.route(/img\.cultifolio\.com|inaturalist|wikimedia|staticflickr|api\.gbif\.org/, (r) => (r.request().resourceType() === 'image' ? r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }) : r.abort())); }
const SOUTH = '/species/copiapoa-cinerea';
const OWN = "The habitat's own months (southern hemisphere).";
const assumed = /\byour months\b|north is assumed|hemisphere unless you say|in the northern hemisphere/i;

test('r380b 1: with nothing said, the habitat\'s own months and its hemisphere, the same from the server as in the page @phone', async ({ page, context }) => {
  await noThirdParty(page);
  const said: string[] = [];
  page.on('console', (m) => { if (/hydrat/i.test(m.text())) said.push(m.text()); });
  page.on('pageerror', (e) => said.push(e.message));
  const html = await (await context.request.get(SOUTH)).text();
  expect(html).toContain(OWN);
  expect(html).not.toMatch(assumed);
  await page.goto(SOUTH); await ready(page);
  await expect(page.locator('#year-hemi')).toContainText(OWN);
  await expect(page.locator('#year-hemi')).toContainText('You have not said which hemisphere you grow in.');
  await expect(page.locator('#year-panel').getByRole('button', { name: 'My months', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#year-panel').getByRole('button', { name: 'Its months', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(await page.locator('main').innerText()).not.toMatch(assumed);
  expect(said).toEqual([]);
  expect((await context.cookies()).map((c) => c.name)).not.toContain('cultifolio.hemi');
});

test('r380b 2: "My months" asks, keeps the answer, moves the months, and the next load comes so from the server @phone', async ({ page, context }) => {
  await noThirdParty(page);
  await page.goto(SOUTH); await ready(page);
  const yp = page.locator('#year-panel'), mine = yp.locator('#yp-mine');
  await yp.getByRole('button', { name: 'Table', exact: true }).click();
  const january = yp.locator('table.wx tbody tr').first();
  const habitats = await january.innerText();
  await expect(page.locator('#year-ask')).toHaveCount(0);
  await mine.click();
  await expect(mine).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#year-ask')).toContainText('You have not said which hemisphere you grow in.');
  expect(await january.innerText()).toBe(habitats); // asking moves nothing
  await page.locator('#year-ask').getByRole('button', { name: 'I grow in the north' }).click();
  await expect(page.locator('#year-ask')).toHaveCount(0);
  await expect(mine).toBeFocused();
  await expect(mine).toHaveAttribute('aria-pressed', 'true');
  await expect(january.locator('th')).toHaveText('Jan, Jul there'); // a northern January is the habitat's July
  await expect(page.locator('#year-hemi')).toContainText('Your hemisphere is not the habitat\'s');
  expect(await page.evaluate(() => localStorage.getItem('cultifolio.hemisphere'))).toBe('n');
  expect(await (await context.request.get(SOUTH)).text()).toContain('Your hemisphere is not the habitat&#39;s'.replace('&#39;', "'"));
  await page.goto('/settings'); await ready(page);
  await expect(page.locator('#pref-hemi').getByRole('radio', { name: 'I grow in the north' })).toBeChecked();
});

test('r380b 3: an answer on the habitat\'s own side moves nothing, keeps the switch, and says the months are theirs', async ({ page }) => {
  await noThirdParty(page);
  await page.goto(SOUTH); await ready(page);
  const mine = page.locator('#yp-mine');
  await mine.click();
  await page.locator('#year-ask').getByRole('button', { name: 'in the south' }).click();
  await expect(mine).toBeFocused();
  await expect(mine).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#year-hemi')).toContainText('Your hemisphere is the habitat\'s, so its months are yours.');
});

test('r380b 4: the one chart\'s "Show in my months" asks before it draws anyone\'s but the habitat\'s', async ({ page }) => {
  await noThirdParty(page);
  await page.goto(SOUTH); await ready(page);
  await page.locator('#one-chart-fold > summary').click();
  const sw = page.getByRole('button', { name: 'Show in my months' }), cal = page.locator('figure.climo .cal');
  await expect(cal).toHaveText('Habitat months, southern hemisphere');
  await sw.click();
  await expect(cal).toHaveText('Habitat months, southern hemisphere');
  await page.locator('#climograph-hemi').getByRole('button', { name: 'I grow in the north' }).click();
  await expect(cal).toHaveText('Your months, northern hemisphere: the habitat\'s moved by six');
  await expect(sw).toBeFocused();
});

for (const side of [null, 'n', 's'] as const) {
  test(`r380b 5: Compare names one calendar over the table, for a reader who ${side ? `grows in the ${side === 'n' ? 'north' : 'south'}` : 'has said nothing'}${side ? '' : ' @phone'}`, async ({ page, context }) => {
    await noThirdParty(page);
    if (side) await growsIn(context, side);
    await page.goto('/compare?s=copiapoa-cinerea,astrophytum-asterias'); await ready(page);
    await expect(page.locator('#cmp-months')).toHaveText(!side ? "Months are each habitat's own: southern hemisphere for Copiapoa cinerea, northern for Astrophytum asterias. Change whose months"
      : `Months are yours, ${side === 'n' ? 'northern' : 'southern'} hemisphere: those of ${side === 'n' ? 'Copiapoa cinerea' : 'Astrophytum asterias'} are moved by six. Change whose months`);
    const table = await page.locator('.cmp').innerText();
    expect(table).not.toMatch(/\byour months\b|habitat's months|habitat months|hemisphere/i);
  });
}

test('r380b 6: Settings says "Not said", and what the months are meanwhile', async ({ page }) => {
  await page.goto('/settings'); await ready(page);
  await expect(page.locator('#pref-hemi').getByRole('radio', { name: 'Not said', exact: true })).toBeChecked();
  await expect(page.locator('#pref-hemi')).toContainText("months stay the habitat's own and the page names its hemisphere");
  await expect(page.locator('main')).not.toContainText('assumed');
});

const one = (id: string, no: string): Row[] => Object.entries({ acc: no, taxonName: 'Copiapoa cinerea', taxonKey: 5384013, status: 'growing', nameKind: 'species' }).map(([f, v]) => ['accession', id, f, v] as Row);

test('r380b 7: a plant\'s page says its habitat\'s rain and asks before it offers rest months; the answer makes the offer @phone', async ({ page }) => {
  await noThirdParty(page);
  // The fixtures hold no species with a rainy season: Copiapoa cinerea's sheet with a southern summer-rain year (r257a's way).
  const RAIN = [80, 85, 70, 20, 8, 8, 8, 6, 5, 8, 20, 50], MEAN = [28, 27, 25, 21, 16, 12, 12, 14, 18, 22, 26, 28];
  type S = { climate?: { status?: string; months?: Array<Record<string, number>> } };
  const wet = (x: unknown): void => {
    if (!x || typeof x !== 'object') return;
    const c = (x as S).climate;
    if (c?.status === 'ok' && c.months?.length === 12) { c.months = c.months.map((m, i) => ({ ...m, precipMm: RAIN[i], tmean: MEAN[i], tmin: MEAN[i] - 7, tmax: MEAN[i] + 7 })); return; }
    for (const v of Object.values(x)) wet(v);
  };
  await page.route('**/api/sheets**', async (route) => { const r = await route.fetch(); const j = await r.json(); wet(j); await route.fulfill({ response: r, json: j }); });
  await page.goto('/plants'); await ready(page);
  await inject(page, one('h1', '2026-0001'), Date.now() - 86_400_000, 'r380bbbbbbbbbb1');
  await page.goto('/plants/h1'); await ready(page);
  const box = page.locator('#growing-season');
  await expect(box.locator('#season-ask')).toContainText("At its habitat 77% of the twelve typical months' rain falls in December to March (southern hemisphere)", { timeout: 20_000 });
  await expect(box.locator('#season-suggested')).toHaveCount(0);
  await openFold(page, 'growing-season');
  await box.locator('#season-hemi').getByRole('button', { name: 'I grow in the north' }).click();
  await expect(box.locator('#season-confirm')).toHaveText('Rest it October to May');
  await expect(box.locator('#season-confirm')).toBeFocused();
});

test('r380b 8: a label marks the habitat\'s months with their hemisphere and the page asks; the answer makes them the reader\'s', async ({ page }) => {
  await noThirdParty(page);
  await page.goto('/plants'); await ready(page);
  await inject(page, one('h1', '2026-0001'), Date.now() - 86_400_000, 'r380bbbbbbbbbb2');
  await page.goto('/labels'); await ready(page);
  await page.getByLabel('Habitat line').check(); // off until ticked since round 394
  const care = page.locator('.page .label .care').first();
  await expect(care).toContainText('cooler six months May–Oct (hab., S)');
  await expect(page.locator('#lb-months')).toContainText("One habitat line gives the habitat's own months");
  await page.locator('#lb-hemi').getByRole('button', { name: 'I grow in the north' }).click();
  await expect(care).toContainText('cooler six months Nov–Apr (your months)');
  await expect(page.locator('#lb-months')).toHaveCount(0);
  await expect(page.locator('#preview-h')).toBeFocused();
});
