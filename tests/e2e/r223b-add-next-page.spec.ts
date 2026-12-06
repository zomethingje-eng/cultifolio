/**
 * Round 223 (docs/REVIEW-ROUND-223.md): Add does not wait on the network for the page it goes on to. Proves:
 *
 * 1. With the add form open and then the connection lost, Add saves the plant and opens its page, with "Added as"; and
 *    its Undo opens My plants and says the plant was removed. The code of both pages was fetched while the form was open.
 *
 * Before the fix the form fetched the plant page's code only after the press: the plant was written and the toast said
 * "Added as", and the form sat on "Adding…" while the code was asked of a server that did not answer in time. Merge6's gate
 * met it under load three times (r119b 3 and 4, r116b 3, r138b 1: "Added as 2026-0001" and "Adding…" after 5 s); losing the
 * signal is the same wait with no end.
 *
 * On 93e0645 (in a worktree made for it, Chromium, no retry): FAILED (the page stayed on /plants/new).
 */
import { test, expect } from '@playwright/test';
import { ready, addPlant } from './helpers/smoke';
import { waitAdded } from './helpers/added';

test.use({ serviceWorkers: 'block' });
test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => { try { localStorage.setItem('cultifolio.persistAfterFirst', '1'); sessionStorage.setItem('cultifolio.backupNudgeHidden', '1'); } catch { /* fine */ } });
});

test('r223b 1: offline after the form opened, Add opens the plant\'s page and Undo opens My plants @phone', async ({ page, context }) => {
  await page.goto('/plants/new?species=Copiapoa%20cinerea&key=5384013');
  await ready(page);
  await expect(page.getByRole('button', { name: /^Add/ })).toBeEnabled();
  await page.waitForLoadState('networkidle');
  await context.setOffline(true);
  await addPlant(page);
  await waitAdded(page);
  const no = page.url().split('/').pop()!;
  const toast = page.locator('.toast');
  await expect(toast).toContainText(`Added as ${no}`);
  await toast.getByRole('button', { name: 'Undo' }).click();
  await expect(page).toHaveURL(/\/plants$/);
  await expect(page.locator('.toast')).toContainText(`${no} removed; its number stays reserved`);
  await context.setOffline(false);
});
