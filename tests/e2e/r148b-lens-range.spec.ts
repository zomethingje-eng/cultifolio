/**
 * Round 148 (GROWERS 42 d, the owner's decision of 30 November 2026; docs/REVIEW-ROUND-148.md), on Copiapoa cinerea's
 * page in the test corpus, its figures read from the page's own JSON:
 *
 * - A greenhouse held at 5 °C: under the lens's own lines, where that temperature sits against the habitat's nights'
 *   10th to 90th percentile, month by month, with "The range is where its records are, not the limit of where it can
 *   grow." No word of the card says too, will, needs, safe or risk.
 * - "How cold it gets" says a height correction over 800 m, and only then.
 *
 * On 3ca5a0f: FAILED (no range lines, no correction line).
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { pickLens, expectLens } from './helpers/lens';
import { allOpen } from './helpers/folds';

// Round 265: this file reads the long species page; on a phone every section starts open (helpers/folds.ts).
test.beforeEach(async ({ context }) => allOpen(context));

test.use({ serviceWorkers: 'block' });
const SLUG = '/species/copiapoa-cinerea';
const space = (id: string, f: Record<string, unknown>): Row[] => Object.entries(f).map(([k, v]) => ['location', id, k, v] as Row);
async function page$(page: Page) {
  const panel = page.locator('#year-panel');
  await panel.getByRole('button', { name: 'Table', exact: true }).click();
  const href = await panel.locator('a[href^="/api/dossier/"]').getAttribute('href');
  await panel.getByRole('button', { name: 'Chart', exact: true }).click();
  return (await (await page.request.get(href!)).json()) as { climate: { p10: Array<{ tmin: number }>; p90: Array<{ tmin: number }>; extremes?: { lapseAppliedM?: number } } };
}

test('r148b 1: a room at 5 °C at night: where it sits, month by month, and the note @phone', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, [
    ...space('gh', { name: 'Sill', type: 'windowsill', floorC: 5, floorRoom: true }),
    ...Object.entries({ acc: '2026-0001', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', locationId: 'gh' }).map(([f, v]) => ['accession', 'p1', f, v] as Row)
  ], Date.now() - 5 * 86_400_000, 'r148bbbbbbbbb001');
  await page.goto(SLUG); await ready(page);
  await expectLens(page, 'Windowsill'); // round 182: one select on a phone
  const r = page.locator('#lens-range');
  await expect(r).toContainText('Your room at night.');
  await expect(r).toContainText('The range is where its records are, not the limit of where it can grow.');
  await expect(r.locator('p').first()).toHaveText(/^Your room at night\. .*(inside the range it is recorded in|nine in ten of the cells it is recorded in)\.$/);
  // The range lines alone: the lens's closing line says what it does not do ("It does not say what the plant will do.").
  const card = (await r.innerText()).toLowerCase();
  for (const w of ['too', 'will', 'needs', 'safe', 'risk']) expect(card, w).not.toMatch(new RegExp(`\\b${w}\\b`));
});

test('r148b 1b (round 364): a greenhouse held at 5 °C is an extreme: no line against the months\' average nights @phone', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, [
    ...space('gh', { name: 'Glasshouse', type: 'greenhouse', floorC: 5, floorHeld: true }),
    ...Object.entries({ acc: '2026-0001', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', locationId: 'gh' }).map(([f, v]) => ['accession', 'p1', f, v] as Row)
  ], Date.now() - 5 * 86_400_000, 'r148bbbbbbbbb002');
  await page.goto(SLUG); await ready(page);
  await expectLens(page, 'Greenhouse');
  await expect(page.locator('#lens-year')).toContainText('the average coldest night of the year where it grows wild');
  await expect(page.locator('#lens-range')).toHaveCount(0);
});

test('r148b 2: "How cold it gets" says a height correction over 800 m, and only then', async ({ page }) => {
  await page.goto(SLUG); await ready(page);
  const j = await page$(page);
  const m = j.climate.extremes?.lapseAppliedM ?? 0;
  if (Math.abs(m) > 800) {
    await expect(page.locator('#lapse-big')).toContainText(`${Math.abs(m).toLocaleString('en-GB')} m ${m > 0 ? 'above' : 'below'} NASA POWER's cell`);
    await expect(page.locator('#lapse-big a')).toHaveAttribute('href', '/about/how#stations');
  } else await expect(page.locator('#lapse-big')).toHaveCount(0);
  await page.goto('/about/how'); await ready(page);
  await expect(page.locator('#stations')).toContainText('ten mountain stations');
  await expect(page.locator('#lens-range')).toContainText('inside the range it is recorded in');
});
