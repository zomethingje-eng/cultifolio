import { expect, type Locator, type Page } from '@playwright/test';
/**
 * Round 358 (stage 1 of the first-visit rework): each of the six figures opens a sheet that says where it comes from, in
 * place of the panel under the row (rounds 156 to 357, a details#six-… always in the page). This opens one, as a reader
 * does, and gives its body; `closeSix` closes it with Escape and holds that the focus is back on its card.
 */
export type SixKey = 'cold' | 'heat' | 'rain' | 'light' | 'air' | 'ground';
export async function openSix(page: Page, k: SixKey): Promise<Locator> {
  await page.locator(`button#six-btn-${k}`).click();
  const body = page.locator(`dialog[open] #six-${k}`);
  await expect(body).toBeVisible();
  return body;
}
export async function closeSix(page: Page, k: SixKey): Promise<void> {
  await page.keyboard.press('Escape');
  await expect(page.locator(`#six-${k}`)).toHaveCount(0);
  await expect(page.locator(`#six-btn-${k}`)).toBeFocused();
}
