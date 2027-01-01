/**
 * Round 176 (docs/REVIEW-ROUND-176.md; the review hand-off's round 67, finding 67.4): a photograph iNaturalist does not
 * mark captive is said to be "not marked cultivated", never "wild", in the switch, the count and the thumbnails; and
 * /about/corrections lists the hand list.
 *
 * On ac7a199: 1 FAILED (the switch read "In the wild · 14", the subtitle "14 in the wild", thumbnails tagged "wild");
 * 2 FAILED (no hand list on /about/corrections).
 */
import { test, expect, type Page } from '@playwright/test';

async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }

test('r176b 1: the photographs\' mark is said as iNaturalist\'s mark, never "wild"', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea');
  await ready(page);
  await expect(page.locator('#photos-sub')).toContainText("iNaturalist's mark: 14 not marked cultivated, 6 in cultivation.");
  await expect(page.getByRole('button', { name: /^Not marked cultivated · 14$/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^In cultivation · 6$/ })).toBeVisible();
  await expect(page.locator('.tag', { hasText: /^wild$/ })).toHaveCount(0);
});

test('r176b 2: /about/corrections lists the hand list, each entry with its day and reason', async ({ page }) => {
  await page.goto('/about/corrections');
  await ready(page);
  await expect(page.locator('#hand-list')).toHaveText('The hand list');
  const names = page.locator('#hand-names-list li');
  // Round 308: the names rule leaves out the five names that held one of its words, so the list holds six; round 308b
  // moved "Wandering-Jew" to the rules (the reviewer's reply 62), so five; round 439 added "Mountain Ash", so six; round 451 set "Trille blanc" back, so seven.
  await expect(names).toHaveCount(7);
  await expect(names.first()).toContainText('2026-12-03');
  await expect(names.first()).toContainText('"Hottentot-fig", on every page');
  // Round 308: the hand list's rule, printed as a rule.
  await expect(page.locator('#hand-rules-list li')).toHaveCount(2);
  await expect(page.locator('#hand-rules-list li').first()).toContainText('Every English name holding "Hottentot"');
  await expect(page.locator('#hand-rules-list li').nth(1)).toContainText('Every English name holding "Wandering Jew"');
  await expect(names.filter({ hasText: /Wandering/i })).toHaveCount(0);
  // Round 439: the first six lead photographs chosen by hand; round 447: the front page's own plant's; round 453: six
  // that show a sawn stem, dried fruit or leaves, or a sign, left out; round 457: a brome's and the persimmon's;
  // round 461: of the photographs found for empty pages, 17 put first and one, of a sign, left out.
  await expect(page.locator('#hand-photos-none')).toHaveCount(0);
  await expect(page.locator('#hand-photos-list li')).toHaveCount(33);
  await expect(page.locator('#hand-photos-list li').first()).toContainText('2026-12-29');
});
