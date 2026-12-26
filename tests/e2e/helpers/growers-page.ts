import { expect, type Page } from '@playwright/test';

/**
 * Round 273 (UX-5 5.2): /growers reads first once a report is live, and its two ways to write are then folded in the
 * "Write your own" card. The e2e server's registry keeps every report the run's tests post, so whether /growers is in
 * that state depends on which tests ran before: a test that writes from /growers opens the two ways where they are
 * folded, and finds them as they were where they are not.
 */
export const WRITE_HEADING = /^(Write a report|Write your own)$/;
export async function openWriting(page: Page): Promise<void> {
  await expect(page.locator('#growers-write')).toBeVisible();
  for (const id of ['growers-pick', 'growers-frommem']) {
    const d = page.locator(`details#${id}`);
    if ((await d.count()) && !(await d.evaluate((e) => (e as HTMLDetailsElement).open))) await d.locator('> summary').click();
  }
}
/** Round 411: from a plant's record the report form's fold is closed until the grower opens it; a test that uses what is in it opens it first. */
export async function openFold(page: Page): Promise<void> {
  const d = page.locator('#r-figures');
  await expect(d).toBeVisible();
  if (!(await d.evaluate((x) => (x as HTMLDetailsElement).open))) await d.locator('> summary').click();
}
