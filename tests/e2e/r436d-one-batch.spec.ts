/**
 * Round 436: "Start batch", pressed again before the page has changed, files one batch, and the list says of a batch
 * nobody has counted that it is not counted.
 *
 * On b40a0736: the form took each press after the save as a new batch, so several were filed; the list's table said 0. FAILED
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test('r436d 1: one batch, however often it is pressed; the list says it is not counted', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/propagation/new?species=Copiapoa%20cinerea&key=2735933'); await ready(page);
  await page.locator('#s-count').fill('20');
  await expect(page.getByRole('button', { name: /^Start batch/ })).toBeEnabled({ timeout: 20_000 });
  // Pressed as fast as the page takes it, until it has left the form.
  await page.evaluate(() => { const t = setInterval(() => { const b = document.querySelector<HTMLButtonElement>('form button[type=submit]'); if (location.pathname !== '/propagation/new') clearInterval(t); else if (b && !b.disabled) b.click(); }, 1); });
  await expect(page).toHaveURL(/propagation\/(?!new)/, { timeout: 20_000 });
  await page.goto('/propagation'); await ready(page);
  const rows = page.locator('table tbody tr');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('not counted');
});
