/**
 * r189b: writing a report, drawn (round 189; the review hand-off's 65.3, 65.4, 65.5, 65.7, 65.15, 65.16, 65.20, 65.23,
 * 65.24, 65.26). Nothing is posted: each stops at the preview or before it.
 *
 * 1. A form left by a dashed chip comes back whole: the words, the water, the zone; the plant's page says a draft is
 *    kept; "Start again" empties it.
 * 2. A loss from memory: unticking "Still alive" asks the cause and the month lost; the winter minimum, the dry months
 *    and the flowering months go on the card as said; "where it grew" starts with no choice. The preview links the
 *    posting terms, opening a new tab, and says this is the grower's first. The hemisphere stays a choice.
 * 3. A death recorded from "No longer held…" brings the loss offer into view at the top, its heading focused, the bare
 *    "Write one" row hidden; the loss report opens with the death line's note, said as from the record.
 * 4. A species page offers a plant that died its loss report, not "no plant of it"; "Add it to my plants first" carries
 *    on to the report after Add.
 * 5. One "Not now" quiets a plant's moments: a plant held seven years that has flowered is asked once.
 *
 * On 91563a7 + e231f7e: 1 FAILED (Back showed an empty form); 2 FAILED (unticked, the form built a document the check
 * refused, and had no field for the rest); 3 FAILED (the offer was below the photographs, and "What happened" empty);
 * 4 FAILED ("You have no plant of it in your record"; Add opened the plant's page); 5 FAILED (Not now on the flowering
 * brought five years, then one year).
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { allowWrites } from './helpers/pace';
import { openFold } from './helpers/growers-page';

test.use({ serviceWorkers: 'block' });
const plant = (id: string, o: Record<string, unknown>): Row[] => Object.entries({ taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', ...o }).map(([f, v]) => ['accession', id, f, v] as Row);
const DAY = 86_400_000;
async function open(page: Page) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
}
async function toPreview(page: Page) {
  await page.locator('#r-preview').click();
  await expect(page.locator('#g-name, #report-preview').first()).toBeVisible();
  if (await page.locator('#g-name').count()) {
    await page.locator('#g-name').fill('Draft Grower');
    await page.locator('#first-sheet button[type=submit]').click();
  }
  await expect(page.locator('#report-preview')).toBeVisible();
}

test('r189b 1: a form left by a dashed chip comes back whole', async ({ page }) => {
  await open(page);
  await inject(page, plant('dk1', { acc: '2025-0189', acquired: '2025-01-05' }), Date.now() - 60 * DAY, 'r189bbbbbbbbb001');
  await page.goto('/plants/dk1/report'); await ready(page);
  await page.locator('#r-words').fill('Kept dry all winter and it did not mind.');
  await openFold(page);
  await page.locator('#r-water').selectOption('rain');
  await expect(page.locator('#r-not-logged')).toContainText('this guide is kept as you left it');
  await page.locator('#r-not-logged a[data-chip=flowered]').click();
  await expect(page).toHaveURL(/\/plants\/dk1$/);
  await expect(page.locator('#report-draft')).toContainText('Guide: a draft is kept · Go on with it');
  await page.locator('#report-draft a').click();
  await expect(page.locator('#r-draft-back')).toContainText('is back, as you left it');
  await expect(page.locator('#r-words')).toHaveValue('Kept dry all winter and it did not mind.');
  await expect(page.locator('#r-water')).toHaveValue('rain');
  await page.reload(); await ready(page);
  await expect(page.locator('#r-words')).toHaveValue('Kept dry all winter and it did not mind.');
  await page.locator('#r-start-again').click();
  await expect(page.locator('#r-words')).toHaveValue('');
  await expect(page.locator('#r-draft-back')).toHaveCount(0);
});

test('r189b 2: a loss from memory, said as from memory; the terms linked; the first said', async ({ page }) => {
  await open(page);
  await page.goto('/guides/write?species=copiapoa-cinerea'); await ready(page);
  await expect(page.locator('#m-setting')).toHaveValue('');
  await page.locator('#r-preview').click();
  await expect(page.locator('#r-msg')).toContainText(/^Say where it grows/);
  await page.locator('#r-hemi').getByRole('radio', { name: 'Southern' }).check();
  await page.locator('#r-hemi').getByRole('radio', { name: 'Northern' }).check(); // a wrong tap undone
  await page.locator('#m-setting').selectOption('greenhouse');
  await page.locator('#r-now-lost').check();
  await expect(page.locator('label:has(#r-tips) > span')).toHaveText('What would you do differently?'); // round 458
  await expect(page.getByRole('radiogroup', { name: 'What you think killed it' })).toBeVisible();
  await page.getByRole('button', { name: 'Rot', exact: true }).click();
  await page.locator('#m-lost').fill('2026-02');
  await page.locator('#r-winter-words').fill('Down to 3 °C, dry in January.'); // round 458: the winter in words
  await page.locator('#r-figures > summary').click();
  await page.locator('#m-flower').getByRole('button', { name: 'Mar' }).click();
  await toPreview(page);
  const facts = page.locator('#report-preview .rfacts');
  await expect(page.locator('#report-preview [data-row=winter]')).toContainText('“Down to 3 °C, dry in January.”');
  await expect(page.locator('#report-preview [data-row=flowering]')).toContainText('Flowered in Mar');
  await expect(page.locator('#report-preview .rtitle')).toHaveText('Copiapoa cinerea, died, in a greenhouse');
  await expect(facts).toContainText('Died in Feb 2026');
  const terms = page.locator('#r-terms');
  await expect(terms).toHaveAttribute('href', '/about/posting');
  await expect(terms).toHaveAttribute('target', '_blank');
  await expect(page.locator('#report-preview')).toContainText('This is your first, so the editor reads it before it appears.');
  await expect(page.locator('#report-preview .rwho a')).toHaveCount(0); // the name as text: /growers/you is no page
});

test('r189b 3: a death recorded brings the loss offer into view, and its note into the report', async ({ page }) => {
  allowWrites(30_000);
  await open(page);
  await inject(page, plant('dk3', { acc: '2025-0190', acquired: '2025-01-05' }), Date.now() - 60 * DAY, 'r189bbbbbbbbb003');
  await page.goto('/plants/dk3'); await ready(page);
  await page.locator('#deacc-open').click();
  await expect(page.locator('#deacc-reason')).toHaveValue(''); // "Choose…" since round 394
  await page.locator('#deacc-reason').selectOption('died');
  await expect(page.locator('#deacc-cause')).toHaveAttribute('list', 'death-causes');
  await page.locator('#deacc-cause').fill('Rot');
  await page.locator('#deacc-note').fill('Soft at the base after a cold wet week.');
  await page.locator('#deacc-save').click();
  const offer = page.locator('#loss-offer');
  await expect(offer).toBeInViewport();
  await expect(page.locator('#loss-offer-h')).toBeFocused();
  const [notice, box] = [await page.locator('#no-longer-held').boundingBox(), await offer.boundingBox()];
  expect(box!.y).toBeGreaterThan(notice!.y); // under the notice at the top
  expect(box!.y - (notice!.y + notice!.height)).toBeLessThan(40);
  await expect(page.locator('#report-none')).toHaveCount(0); // not asked twice
  await page.locator('#loss-write').click();
  await page.locator('[data-chip=now]').click(); // round 458: how it is now is offered from the log, not filled in
  await expect(page.locator('#r-words-note')).toContainText('Your log says it died of rot. “Soft at the base after a cold wet week.”');
  await expect(page.locator('#r-wrong')).toHaveValue(''); // round 458: nothing goes in from the log unasked for
  await page.locator('[data-chip=died]').click();
  await expect(page.locator('#r-wrong')).toHaveValue('Soft at the base after a cold wet week.');
  await expect(page.getByRole('button', { name: 'Rot', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('r189b 4: the species page offers a dead plant its loss report; Add first carries on to the report', async ({ page }) => {
  allowWrites(30_000);
  await open(page);
  const death: Row[] = Object.entries({ acc: 'dk4', d: '2026-11-03', t: 'death', cause: 'Rot' }).map(([f, v]) => ['event', 'dk4d', f, v] as Row);
  await inject(page, [...plant('dk4', { acc: '2024-0191', acquired: '2024-01-05', status: 'dead', deacc: 'died', deaccOn: '2026-11-03' }), ...death], Date.now() - 60 * DAY, 'r189bbbbbbbbb004');
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await page.locator('#write-report').click();
  const gone = page.locator('#write-gone');
  await expect(gone).toContainText('Your 2024-0191 died on 2026-11-03. Write up what happened?');
  await expect(gone.locator('a')).toHaveAttribute('href', '/plants/dk4/report?kind=loss');
  await expect(page.locator('#write-ask')).not.toContainText('no plant of it');
  await page.goto('/plants/new?species=Copiapoa%20cinerea&key=5384013&then=report'); await ready(page);
  await expect(page.locator('#then-report')).toContainText('Then you can write its guide.');
  await page.selectOption('#f-loc', { label: 'No space' });
  await page.getByRole('button', { name: /^Add/ }).first().click();
  await expect(page).toHaveURL(/\/plants\/[^/]+\/report$/);
  await expect(page.locator('#report-form')).toBeVisible();
});

test('r189b 5: one Not now quiets a plant held seven years that has flowered', async ({ page }) => {
  await open(page);
  const fl: Row[] = Object.entries({ acc: 'dk5', d: '2026-10-01', t: 'flower' }).map(([f, v]) => ['event', 'dk5f', f, v] as Row);
  await inject(page, [...plant('dk5', { acc: '2019-0192', acquired: '2019-05-02' }), ...fl], Date.now() - 60 * DAY, 'r189bbbbbbbbb005');
  await page.goto('/plants/dk5'); await ready(page);
  const offer = page.locator('#moment-offer');
  await expect(offer).toHaveAttribute('data-moment', 'flower');
  await page.locator('#moment-not-now').click();
  await expect(offer).toHaveCount(0); // not five years, then one year
  await page.reload(); await ready(page);
  await expect(page.locator('#report-none')).toBeVisible();
  await expect(page.locator('#moment-offer')).toHaveCount(0);
});
