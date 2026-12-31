import { expect, type Page } from '@playwright/test';

/**
 * Round 274b (UX-5 6.2): a plant's Log and Photographs are rows that open in place, closed when the page opens. A test
 * that reads them on a page it has just opened opens the row first; one that writes a line from the page finds the Log
 * open already (it opens itself on a line written), which this leaves as it is.
 */
export async function openRow(page: Page, id: 'log' | 'photos'): Promise<void> {
  const d = page.locator(`details#${id}`);
  await expect(d).toBeAttached({ timeout: 20_000 });
  if (!(await d.evaluate((e) => (e as HTMLDetailsElement).open))) await d.locator('> summary').click();
  await expect(d).toHaveAttribute('open', '');
}

/** Choose a kind on the open Record form: the six most recorded are there at once, the rest behind "More…" (round 457). */
export async function pickKind(page: Page, kind: string): Promise<void> {
  const one = page.locator(`#ev-kinds input[value="${kind}"]`);
  await expect(page.locator('#ev-kinds')).toBeVisible();
  if (!(await one.count())) await page.locator('#ev-more').click();
  await one.check();
}
