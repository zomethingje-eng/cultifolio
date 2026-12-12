/**
 * r256c: a menu opened the moment the page starts stays open (round 256; r67p P6's second sighting, in round 256's gate c,
 * WebKit; its first in round 243's gate c).
 *
 * The root layout's afterNavigate closed the menu on every call, the session's first arrival included. SvelteKit makes that
 * call after the layout has mounted, set data-ready and drawn the menu's button; a tap in that gap, as under a gate's load,
 * opened the menu and the first arrival closed it. r67p P6 met it: "#menu a[aria-current=page]" never appeared, the bar
 * showing "More menu" closed.
 *
 * Here the tap is made the moment the button is drawn, from inside the page, so the gap is met every time and not only
 * under load. On 7f636624 the menu is closed once the arrival is handled: FAILED.
 */
import { test, expect } from '@playwright/test';

test('r256c 1: Menu tapped as soon as it is drawn: the menu is still open once the first arrival is handled @phone', async ({ page }) => {
  await page.addInitScript(() => {
    const sel = matchMedia('(max-width: 899px)').matches ? 'button.moretab' : 'button.menubtn';
    const tap = () => { const b = document.querySelector<HTMLButtonElement>(sel); if (!b) return false; b.click(); (window as unknown as { tapped: number }).tapped = performance.now(); return true; };
    new MutationObserver((_, mo) => { if (tap()) mo.disconnect(); }).observe(document, { childList: true, subtree: true });
  });
  await page.goto('/plants');
  await page.waitForFunction(() => (window as unknown as { tapped?: number }).tapped != null);
  // The first arrival handled (the layout's afterNavigate marks it): the moment that closed the menu has passed.
  await page.locator('html[data-arrived]').waitFor({ state: 'attached' });
  await expect(page.locator('#menu')).toBeVisible();
  await expect(page.locator('#menu a[aria-current="page"]')).toHaveText('My plants');
});
