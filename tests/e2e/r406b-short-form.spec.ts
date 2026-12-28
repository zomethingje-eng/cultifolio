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
 * Nothing is posted: each stops at the preview or before it.
 *
 * On a0e3518d, read from its code and not run there: all six fail (no fold and no second box; Preview was about three
 * screens down, and the title read "windowsill, eleven years").
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });
const WRITE = '/growers/write?species=copiapoa-cinerea';
const fold = (page: Page) => page.locator('#r-figures');
async function start(page: Page) {
  await page.goto(WRITE); await ready(page);
  await page.locator('#m-setting').selectOption('windowsill');
  await page.locator('#r-hemi').getByRole('radio', { name: 'Northern' }).check();
}
async function toCard(page: Page) {
  await page.locator('#r-preview').click();
  await expect(page.locator('#g-name, #report-preview').first()).toBeVisible();
  if (await page.locator('#g-name').count()) { await page.locator('#g-name').fill('Short Form'); await page.locator('#g-name-go').click(); }
  return page.locator('#report-preview .rcard');
}

test('r406b 1: on a phone the two boxes and the way to Post are within two screens; the rest is in one fold @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(WRITE); await ready(page);
  await expect(fold(page)).not.toHaveAttribute('open', '');
  const bottom = (sel: string) => page.locator(sel).evaluate((e) => e.getBoundingClientRect().bottom + scrollY);
  expect(await bottom('#r-wrong')).toBeLessThan(844 * 1.5);
  expect(await bottom('#r-preview')).toBeLessThan(844 * 2);
  await expect(page.locator('#m-floor')).toBeHidden();
  await fold(page).locator('summary').click();
  for (const id of ['m-raised', 'm-since', 'm-floor', 'm-cold', 'm-dry', 'm-flower', 'r-mounted', 'r-med', 'r-water', 'r-usda', 'r-koppen', 'm-photo']) await expect(page.locator(`#${id}`), id).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('r406b 2: either box is enough; an empty report is refused at the first box', async ({ page }) => {
  await start(page);
  await page.locator('#r-preview').click();
  await expect(page.locator('#r-msg')).toHaveText('Say one thing about it: how you grow it, how long it has stood there, or what went wrong.');
  await expect(page.locator('#r-words')).toBeFocused();
  await page.locator('#r-wrong').fill('Two seedlings to rot in their first winter.');
  const card = await toCard(page);
  await expect(card).toContainText('What went wrong, or what they lost');
  await expect(card).toContainText('Two seedlings to rot in their first winter.');
  await expect(card).not.toContainText('would not suggest');
  await expect(card).toContainText('From memory');
});

test('r406b 3: a figure refused inside the closed fold opens it and takes the focus', async ({ page }) => {
  await start(page);
  await page.locator('#r-words').fill('Watered weekly in summer.');
  await fold(page).locator('summary').click();
  await page.locator('#m-floor').fill('900');
  await fold(page).locator('summary').click();
  await expect(page.locator('#m-floor')).toBeHidden();
  await page.locator('#r-preview').click();
  await expect(fold(page)).toHaveAttribute('open', '');
  await expect(page.locator('#m-floor')).toBeFocused();
  await expect(page.locator('#report-form')).toBeVisible();
});

test('r406b 4: from a plant\'s record the fold is closed and says what the record holds (round 411; it stood open)', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, Object.entries({ acc: '2015-0406', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', acquired: '2015-09-10' }).map(([f, v]) => ['accession', 'sf1', f, v] as Row), Date.now() - 86_400_000, 'r406bbbbbbbbb004');
  await page.goto('/plants/sf1/report'); await ready(page);
  await expect(page.locator('#r-held')).toHaveText('From your record: acquired Sep 2015.');
  await expect(fold(page)).not.toHaveAttribute('open', '');
  await page.locator('#r-words').fill('Watered weekly in summer.');
  await expect(fold(page)).not.toHaveAttribute('open', '');
  await fold(page).locator('summary').click();
  await expect(page.locator('#record-chips [data-chip=since]')).toContainText('Acquired Sep 2015');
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
  await expect(card.locator('.rtitle')).toHaveText('Copiapoa cinerea, acquired Sep 2015 · on a windowsill when written');
  await expect(card).toContainText('Alive when written');
  await page.getByRole('button', { name: '‹ Back to the report' }).click();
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
