/**
 * "Compare with" on the species page's year panel: a row of buttons on a wider screen, one select on a phone (round 158;
 * round 182 hid the buttons under 701 px, 68.20 and 68.23). Tests that pick or read a view go through these, so the
 * same test reads both (round 186's fix of the whole gate on 54a2c29: r126b, r127b, r128b and r148b on a phone).
 */
import { expect, type Page } from '@playwright/test';
import { LENS_VIEWS } from '../../../src/lib/climate/lens-spaces';

const keyOf = (label: string) => LENS_VIEWS.find((v) => v.label === label)!.k;
const select = (page: Page) => page.locator('#year-panel .lenssel select');

/** Pick a view by its label ("Outdoors", "Another species"). */
export async function pickLens(page: Page, label: string) {
  const sel = select(page);
  if (await sel.isVisible()) await sel.selectOption(keyOf(label));
  else await page.locator('#lens-row').getByRole('button', { name: label }).click();
}

/** The view shown is `label`: its button pressed, or the select's value. */
export async function expectLens(page: Page, label: string) {
  const sel = select(page);
  if (await sel.isVisible()) await expect(sel).toHaveValue(keyOf(label));
  else await expect(page.locator('#lens-row').getByRole('button', { name: label })).toHaveAttribute('aria-pressed', 'true');
}
