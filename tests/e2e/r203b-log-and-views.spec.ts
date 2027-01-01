/**
 * r203b: a log line corrected in place, and the plant list's two views (round 203; the review hand-off's 85.4, 85.6).
 *
 * 1. A treatment recorded with a typo and the wrong day is opened by its Edit, the form filled with its values and its kind
 *    fixed; Save writes over the same line (one Treated line, the new words and day); the toast's Undo puts it back. A
 *    correction cancelled is not kept as a draft for "Record…".
 * 2. /plants sorted "Longest since repotted" lists the plant with a repotting before the one with none, and says how many
 *    have none recorded; "No flowering in N years" lists only the plant with no flowering line, N chosen by the reader, and
 *    says that none recorded is not the same as not flowering.
 *
 * On 8ad255b + d13bcc2: 1 FAILED (no Edit on a line: only ×), 2 FAILED (no such sort or filter).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { addAndWait } from './helpers/added';

import { openRow, pickKind } from './helpers/record';
test.use({ serviceWorkers: 'block' });

const dayBefore = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

async function addPlant(page: Page, species: string): Promise<string> {
  await page.goto(`/plants/new?species=${encodeURIComponent(species)}`); await ready(page);
  await addAndWait(page, () => page.getByRole('button', { name: /^Add/ }).click());
  return new URL(page.url()).pathname;
}
async function record(page: Page, kind: string, d: string, fill?: () => Promise<void>) {
  await page.getByRole('button', { name: 'Record…' }).click();
  await pickKind(page, kind);
  await page.fill('#ev-date', d);
  if (fill) await fill();
  await page.getByRole('button', { name: 'Record', exact: true }).click();
  await expect(page.locator('form.evform')).toHaveCount(0);
}

test('r203b 1: a line corrected in place, its Undo, and a cancelled correction not kept', async ({ page }) => {
  await addPlant(page, 'Copiapoa cinerea');
  await record(page, 'treat', dayBefore(3), async () => { await page.fill('#ev-used', 'Safari 20SG drnch'); await page.fill('#ev-note', 'half rate'); });
  const line = page.locator('.tlrow', { hasText: 'Treated' });
  await expect(line).toContainText('Safari 20SG drnch');
  await line.getByRole('button', { name: /^Correct this entry: Treated/ }).click();
  await expect(page.locator('form.evform .sum')).toContainText('Correct: Treated');
  await expect(page.locator('#ev-kinds input[value="treat"]')).toBeDisabled();
  await expect(page.locator('#ev-used')).toHaveValue('Safari 20SG drnch');
  await expect(page.locator('#ev-note')).toHaveValue('half rate');
  await expect(page.locator('#ev-date')).toHaveValue(dayBefore(3));
  await page.fill('#ev-used', 'Safari 20SG drench');
  await page.fill('#ev-date', dayBefore(4));
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.locator('.tlrow', { hasText: 'Treated' })).toHaveCount(1);
  await expect(line).toContainText('Safari 20SG drench');
  await expect(line).toContainText(dayBefore(4));
  await expect(page.getByText('Line corrected.')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('Undone: the line is as it was.')).toBeVisible();
  await expect(line).toContainText('Safari 20SG drnch');
  await expect(line).toContainText(dayBefore(3));
  await page.reload(); await ready(page);
  await expect(page.locator('.tlrow', { hasText: 'Treated' })).toContainText('Safari 20SG drnch');
  // A correction cancelled leaves nothing behind for "Record…".
  await openRow(page, 'log'); // round 274b: the Log, a row closed when the page opens
  await page.locator('.tlrow', { hasText: 'Treated' }).getByRole('button', { name: /^Correct this entry/ }).click();
  await page.fill('#ev-note', 'changed my mind');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Record…' }).click();
  await expect(page.locator('#ev-note')).toHaveValue('');
  await expect(page.locator('#ev-kinds input[value="water"]')).toBeEnabled();
  await page.locator('#ev-more').click(); // round 457: six kinds at once, Treated behind "More…"
  await expect(page.locator('#ev-kinds input[value="treat"]')).toBeEnabled();
});

test('r203b 2: longest since repotted, and no flowering recorded in N years, from the grower\'s own log', async ({ page }) => {
  const repotted = await addPlant(page, 'Copiapoa humilis');
  await record(page, 'repot', dayBefore(200));
  await addPlant(page, 'Copiapoa cinerea');
  await page.goto(repotted); await ready(page);
  await record(page, 'flower', dayBefore(30));
  await page.goto('/plants?sort=repotted'); await ready(page);
  await expect(page.locator('#own-record')).toContainText('Oldest repotting in your own log first; 1 with none recorded comes last.');
  await expect(page.locator('#own-record')).toContainText('Neither says when a species should flower or be repotted.');
  const rows = page.locator('a[href^="/plants/2"]');
  await expect(rows.first()).toHaveAttribute('href', repotted);
  await page.goto('/plants?show=noflower&years=3'); await ready(page);
  await expect(page.locator('#flower-years')).toHaveValue('3');
  await expect(page.locator('#own-record')).toContainText('which is not the same as not flowering');
  await expect(page.locator(`a[href="${repotted}"]`)).toHaveCount(0); // it flowered 30 days ago
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Copiapoa cinerea');
});
