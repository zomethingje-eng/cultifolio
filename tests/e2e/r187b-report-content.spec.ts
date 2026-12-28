/**
 * r187b: what a grower's report carries, drawn (round 187; the review hand-off's 65.1, 65.2, 65.8, 65.10).
 *
 * 1. A batch's report: the germination chip from its record, and on the preview's card "23 of 40 up · first at day 14,
 *    last at day 25 · … · covered".
 * 2. A plant's report: the waterings as twelve bars with their span, the dry months their own chip, the cultivar and
 *    field number out until ticked, the grower's zone on a windowsill said as theirs, and the water as they state it.
 *
 * Nothing is posted: both stop at the preview, so they run in every engine.
 *
 * On 91563a7 + e231f7e: 1 FAILED (the batch's report held "21 plants" and nothing of its germination); 2 FAILED
 * ("Watered every N days" from the last six gaps, no zone on a windowsill, no form chip, no water).
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { openFold } from './helpers/growers-page';

test.use({ serviceWorkers: 'block' });
let ev = 0;
const event = (acc: string, d: string, t: string, n?: number): Row[] => { const id = `ev${++ev}r187`; return [['event', id, 'acc', acc], ['event', id, 'd', d], ['event', id, 't', t], ...(n != null ? [['event', id, 'n', n] as Row] : [])]; };
async function open(page: Page) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
}
async function toPreview(page: Page) {
  await page.getByRole('radio', { name: 'Northern' }).click().catch(() => { /* the hemisphere is known */ });
  await page.locator('#r-words').fill('Dry in winter.'); // round 431: a report says something
  await page.locator('#r-preview').click();
  await expect(page.locator('#g-name, #report-preview').first()).toBeVisible();
  if (await page.locator('#g-name').count()) {
    await page.locator('#g-name').fill('Content Grower');
    await page.locator('#first-sheet button[type=submit]').click();
  }
  await expect(page.locator('#report-preview')).toBeVisible();
}

test("r187b 1: a batch's report carries its germination", async ({ page }) => {
  await open(page);
  const sow: Row[] = [['sowing', 'zb', 'no', 'S2026-187'], ['sowing', 'zb', 'taxonName', 'Copiapoa cinerea'], ['sowing', 'zb', 'method', 'seed'], ['sowing', 'zb', 'sown', '2026-09-01'], ['sowing', 'zb', 'count', 40], ['sowing', 'zb', 'status', 'active'], ['sowing', 'zb', 'covered', true], ['sowing', 'zb', 'bottomHeatC', 0]];
  await inject(page, [...sow, ...event('zb', '2026-09-15', 'germinate', 17), ...event('zb', '2026-09-26', 'germinate', 23)], Date.now() - 86_400_000, 'r187bbbbbbbbb001');
  await page.goto('/propagation/zb/report'); await ready(page);
  await expect(page.locator('#record-chips [data-chip=germination]')).toContainText('23 of 40 up');
  await page.locator('#r-setting').selectOption('windowsill');
  await toPreview(page);
  await expect(page.locator('#report-preview .rfacts')).toContainText('23 of 40 up · first at day 14, last at day 25 · no bottom heat · covered');
});

test("r187b 2: a plant's report: waterings by month, dry months, the form when ticked, the grower's zone and water", async ({ page }) => {
  await open(page);
  const rows: Row[] = [['location', 'ws', 'name', 'Kitchen window'], ['location', 'ws', 'type', 'windowsill'], ['location', 'ws', 'dryMonths', [12, 1, 2]],
    ...Object.entries({ acc: '2026-0187', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', acquired: '2023-05-01', locationId: 'ws', cultivar: 'Super Kabuto', fieldNumber: 'SB 829' }).map(([f, v]) => ['accession', 'pk', f, v] as Row),
    ...['2023-06-02', '2024-06-20', '2024-07-01', '2025-06-15', '2026-06-03'].flatMap((d) => event('pk', d, 'water'))];
  await inject(page, rows, Date.now() - 86_400_000, 'r187bbbbbbbbb002');
  await page.goto('/plants/pk/report'); await ready(page);
  await openFold(page);
  const chips = page.locator('#record-chips');
  await expect(chips.locator('[data-chip=watered]')).toContainText('Waterings by month, 5 waterings');
  await expect(chips.locator('[data-chip=dryMonths]')).toContainText('Kept dry Jan Feb Dec');
  const form = chips.locator('[data-chip=form]');
  await expect(form).toHaveAttribute('aria-pressed', 'false'); // out until ticked
  await form.click();
  await expect(form).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#r-water').selectOption('rain');
  await page.locator('#r-usda').selectOption('6b');
  await toPreview(page);
  const card = page.locator('#report-preview');
  await expect(card.locator('.wbars .wb')).toHaveCount(12);
  await expect(card.locator('.rwater')).toContainText('5 in all, Jun 2023 to Jun 2026');
  await expect(card.locator('.wbars')).toHaveAttribute('aria-label', /^waterings by month, Jun 2023 to Jun 2026: Jan 0, .*Jun 4, Jul 1/);
  await expect(card.locator('.rfacts')).toContainText("'Super Kabuto'");
  await expect(card.locator('.rfacts')).toContainText('field number SB 829');
  await expect(card.locator('.rfacts')).toContainText('kept dry Jan Feb Dec');
  await expect(card.locator('.rfacts')).toContainText('rainwater');
  await expect(card.locator('.rwho')).toContainText('windowsill · northern hemisphere · their zone 6b');
});
