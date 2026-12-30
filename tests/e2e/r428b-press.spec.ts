/**
 * Round 428: a row of the search box pressed while its answer is on the way opens what was pressed. An answer that came between the
 * press and the release moved the rows, the release fell on another one and the browser sent no click: nothing opened (seen as
 * r184b 1's flake in Firefox on GitHub, 27 December 2026).
 * On b9c988dc: FAILED (the row moved 57 px under the press; Chromium and Firefox).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
import { framesSettled } from './helpers/settled';

test('r428b: an answer that comes during a press moves no row under it', async ({ page }) => {
  let let_ = () => {}, hold = false;
  await page.route('**/api/search?**', async (r) => { if (hold) await new Promise<void>((k) => { let_ = k; }); await r.continue().catch(() => undefined); });
  await page.goto('/'); await ready(page);
  const box = page.locator('main .frontsearch input'), last = page.locator('main .frontsearch [role=option].all').first();
  await box.fill('copi');
  await expect(last).toHaveAttribute('href', '/search?q=copi');
  await expect(page.locator('main .frontsearch [role=option].species').first()).toBeVisible();
  // One letter more, its answer held: the rows are the last words' still, and the last row is the new words' already.
  hold = true;
  const asked = page.waitForRequest(/\/api\/search\?.*q=welw/);
  await box.fill('welw');
  await asked;
  await expect(last).toHaveAttribute('href', '/search?q=welw');
  await last.scrollIntoViewIfNeeded(); // round 447: a second line over the box puts the last row under the test window's 720 px
  const b = (await last.boundingBox())!;
  await page.mouse.move(b.x + 40, b.y + b.height / 2);
  await page.mouse.down();
  const answered = page.waitForResponse(/\/api\/search\?.*q=welw/).then((r) => r.finished());
  let_();
  await answered;
  await framesSettled(page); // the answer is in, and would have been drawn
  expect((await last.boundingBox())!.y).toBeCloseTo(b.y, 0);
  await page.mouse.up();
  await expect(page).toHaveURL(/\/search\?q=welw$/);
});
