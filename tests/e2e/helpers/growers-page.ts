import { expect, type Page } from '@playwright/test';

/**
 * Round 273 (UX-5 5.2): /growers reads first once a report is live, and its two ways to write are then folded in the
 * "Write your own" card. The e2e server's registry keeps every report the run's tests post, so whether /growers is in
 * that state depends on which tests ran before: a test that writes from /growers opens the two ways where they are
 * folded, and finds them as they were where they are not.
 */
export const WRITE_HEADING = /^(Write a guide|Write your own)$/;
export async function openWriting(page: Page): Promise<void> {
  await expect(page.locator('#growers-write')).toBeVisible();
  for (const id of ['growers-pick', 'growers-frommem']) {
    const d = page.locator(`details#${id}`);
    if ((await d.count()) && !(await d.evaluate((e) => (e as HTMLDetailsElement).open))) await d.locator('> summary').click();
  }
}
/** Round 458: nothing of a plant's log goes into its guide until "Use this" is pressed beside the question it answers. */
export async function useThis(page: Page, chip: string): Promise<void> {
  const b = page.locator(`[data-chip="${chip}"][aria-pressed]`);
  await expect(b).toHaveAttribute('aria-pressed', 'false');
  await b.click();
  await expect(b).toHaveAttribute('aria-pressed', 'true');
}
/** Round 411: from a plant's log the form's closed rows ("More"; round 458: "Mix and pot" too) are closed until the grower opens them; a test that uses what is in one opens it first. */
export async function openFold(page: Page, id: 'r-figures' | 'r-mix' = 'r-figures'): Promise<void> {
  const d = page.locator(`#${id}`);
  await expect(d).toBeVisible();
  if (!(await d.evaluate((x) => (x as HTMLDetailsElement).open))) await d.locator('> summary').click();
}
