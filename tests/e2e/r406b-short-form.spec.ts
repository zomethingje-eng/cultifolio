/**
 * Round 406 (Design's reply 22, item 1; docs/REVIEW-ROUND-406.md): the report form is where it grew, how long it has
 * stood there, two questions and Post, with everything else in one fold.
 *
 * 1. At 390 x 844, from memory: the fold is closed, both boxes and the button on to Post are within two screens, and
 *    every field of the fold is still there once it is opened by one press.
 * 2. Either box alone goes on to the preview; none is refused and the first box takes the focus (round 431: a figure from the
 *    record alone is not enough, and the words say what is).
 * 3. A figure refused inside the closed fold opens it and takes the focus.
 * 4. From a plant's record the fold is closed, with what the record holds in one line (round 411; it was open).
 * 5. A form kept before this round, with one box, comes back: a growing one in the first box, a loss in the second.
 * 6. The preview's title joins the years to the place only once the grower has answered.
 *
 * Round 458 (one guide): the form asks more, in Design's order, so its length is three screens with the rows closed; "Preview"
 * is not reached in two. Nothing of a log goes in by itself, and what went wrong is a row of the card.
 *
 * Nothing is posted: each stops at the preview or before it.
 *
 * On a0e3518d, read from its code and not run there: all six fail (no fold and no second box; Preview was about three
 * screens down, and the title read "windowsill, eleven years").
 */
import { test, expect, type Page } from '@playwright/test';
import { SAY_ONE } from '../../src/lib/growers/says';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });
const WRITE = '/guides/write?species=copiapoa-cinerea';
const fold = (page: Page) => page.locator('#r-figures');
async function start(page: Page) {
  await page.goto(WRITE); await ready(page);
  await page.locator('#m-setting').selectOption('windowsill');
  await page.locator('#r-now-alive').check(); // round 458: nothing stands chosen
  await page.locator('#r-hemi').getByRole('radio', { name: 'Northern' }).check();
}
async function toCard(page: Page) {
  await page.locator('#r-preview').click();
  await expect(page.locator('#g-name, #report-preview').first()).toBeVisible();
  if (await page.locator('#g-name').count()) { await page.locator('#g-name').fill('Short Form'); await page.locator('#g-name-go').click(); }
  return page.locator('#report-preview .rcard');
}

test('r406b 1: on a phone the empty form is three screens at most with its rows closed; the rest is in two of them @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(WRITE); await ready(page);
  await expect(fold(page)).not.toHaveAttribute('open', '');
  // Round 458 (Design's reply 41): from the first question to the button; two screens held two questions until then.
  const [top, bottom] = await page.evaluate(() => [document.querySelector('#report-form')!.getBoundingClientRect().top + scrollY, document.querySelector('#r-preview')!.getBoundingClientRect().bottom + scrollY]);
  expect(Math.round(bottom - top)).toBeLessThanOrEqual(844 * 3);
  await expect(page.locator('#m-raised')).toBeHidden();
  await fold(page).locator('summary').click();
  for (const id of ['m-raised', 'm-since', 'm-cold', 'm-flower', 'r-water', 'r-koppen']) await expect(page.locator(`#${id}`), id).toBeVisible();
  await page.locator('#r-mix > summary').click();
  for (const id of ['r-mounted', 'r-med']) await expect(page.locator(`#${id}`), id).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('r406b 2: any box is enough; an empty guide is refused at the first box', async ({ page }) => {
  await start(page);
  await page.locator('#r-preview').click();
  await expect(page.locator('#r-msg')).toHaveText(SAY_ONE);
  await expect(page.locator('#r-words')).toBeFocused();
  await page.locator('#r-wrong').fill('Two seedlings to rot in their first winter.');
  const card = await toCard(page);
  await expect(card.locator('[data-row=wrong]')).toHaveText(/^What went wrong\s*“Two seedlings to rot in their first winter\.”$/);
  await expect(card).not.toContainText('would not suggest');
  await expect(card).toContainText('from memory');
});

test('r406b 3: a figure refused inside the closed row opens it and takes the focus', async ({ page }) => {
  await start(page);
  await page.locator('#r-words').fill('Watered weekly in summer.');
  await fold(page).locator('summary').click();
  await page.locator('#m-cold').fill('900');
  await fold(page).locator('summary').click();
  await expect(page.locator('#m-cold')).toBeHidden();
  await page.locator('#r-preview').click();
  await expect(fold(page)).toHaveAttribute('open', '');
  await expect(page.locator('#m-cold')).toBeFocused();
  await expect(page.locator('#report-form')).toBeVisible();
});

test("r406b 4: from a plant's log nothing goes in by itself, and what the log can answer is offered under its question (round 458)", async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, Object.entries({ acc: '2015-0406', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', acquired: '2015-09-10' }).map(([f, v]) => ['accession', 'sf1', f, v] as Row), Date.now() - 86_400_000, 'r406bbbbbbbbb004');
  await page.goto('/plants/sf1/report'); await ready(page);
  await expect(fold(page)).not.toHaveAttribute('open', '');
  await page.locator('#r-words').fill('Watered weekly in summer.');
  await expect(fold(page)).not.toHaveAttribute('open', '');
  await fold(page).locator('summary').click();
  await expect(page.locator('.fromlog', { has: page.locator('[data-chip=since]') })).toContainText('Your log says: acquired Sep 2015.');
  await expect(page.locator('[data-chip=since]')).toHaveAttribute('aria-pressed', 'false');
});

test('r406b 5: a form kept before round 406 comes back, its one text in the box it answers', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  const plant = (id: string, o: Record<string, unknown>): Row[] => Object.entries({ taxonName: 'Copiapoa cinerea', nameKind: 'species', ...o }).map(([f, v]) => ['accession', id, f, v] as Row);
  const old = (words: string) => ({ settingChosen: 'greenhouse', leaveOut: [], optIn: [], water: 'rain', words });
  await inject(page, [...plant('kf1', { acc: '2025-0406', status: 'growing' }), ...plant('kf2', { acc: '2025-0407', status: 'dead', deacc: 'died', deaccOn: '2026-11-03' }),
    ['setting', 'reportdraft-kf1-growing', 'form', old('Kept dry all winter.')], ['setting', 'reportdraft-kf2-loss', 'form', old('Soft at the base.')]], Date.now() - 86_400_000, 'r406bbbbbbbbb005');
  await page.goto('/plants/kf1/report'); await ready(page);
  await expect(page.locator('#r-draft-back')).toContainText('is back, as you left it');
  await expect(page.locator('#r-words')).toHaveValue('Kept dry all winter.');
  await expect(page.locator('#r-wrong')).toHaveValue('');
  await expect(page.locator('#r-water')).toHaveValue('rain');
  await expect(fold(page)).toHaveAttribute('open', '');
  await page.goto('/plants/kf2/report?kind=loss'); await ready(page);
  await expect(page.locator('#r-wrong')).toHaveValue('Soft at the base.');
  await expect(page.locator('#r-words')).toHaveValue('');
});

test('r406b 6: the title joins the years to the place only once the grower has answered', async ({ page }) => {
  await start(page);
  await page.locator('#r-words').fill('Watered weekly in summer.');
  await fold(page).locator('summary').click();
  await page.locator('#m-since').fill('2015-09');
  await expect(page.locator('#m-age')).toHaveCount(0); // round 424: the years held are not asked beside the month it was got
  let card = await toCard(page);
  await expect(card.locator('.rtitle')).toHaveText('Copiapoa cinerea, on a windowsill');
  await expect(card).toContainText('Alive when written');
  await page.getByRole('button', { name: '‹ Back to the guide' }).click();
  // Longer there than held is asked beside the box, and nothing is changed for the grower (the reviewer's reply 106).
  await page.locator('#r-stood').fill('14');
  await page.locator('#r-preview').click();
  await expect(page.locator('#r-stood-ask')).toHaveText('You say it stood there 14 years, and that you got it in Sep 2015. Which is right?');
  await expect(page.locator('#r-stood')).toBeFocused();
  await expect(page.locator('#r-stood')).toHaveValue('14');
  await page.locator('#r-stood').fill('11');
  await expect(page.locator('#r-stood-ask')).toHaveCount(0);
  card = await toCard(page);
  await expect(card.locator('.rtitle')).toHaveText('Copiapoa cinerea, 11 years on a windowsill');
});
