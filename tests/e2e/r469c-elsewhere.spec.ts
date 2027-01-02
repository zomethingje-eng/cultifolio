/**
 * Round 469 (Design's replies 46 and 47): the line on poison over a page's guides, and "More growing guides elsewhere" under them,
 * as html.ts and elsewhere.ts write them, put into a page of the test site whose five plants have neither (r469a and r469b hold
 * where the server puts them). On 1910b8dd both FAILED: neither was written.
 * 1. The line is in the page's ink, whole, in the size of the sentence over it, and its links can be pressed.
 * 2. The list: each title a link in the colour of the page's other links and heavier than its line, a hairline between two, nothing wider than the page.
 */
import { expect, test } from '@playwright/test';
import { elsewhereHtml } from '../../src/lib/published/elsewhere';
import { warnHtml } from '../../src/lib/published/html';
import { ready } from './helpers/smoke';

const LINKS = elsewhereHtml([
  { title: 'Notes on raising Welwitschia from seed in a cold greenhouse, and what went wrong in the first six winters', author: 'A. Grower', site: 'A society of growers', year: 2012, url: 'https://example.org/a', rank: 'species', about: 'Welwitschia mirabilis', on: ['welwitschia-mirabilis'] },
  { title: 'Welwitschia', author: 'B. Grower', site: 'Another site', year: null, url: 'https://example.org/b', rank: 'species', about: 'Welwitschia mirabilis', on: ['welwitschia-mirabilis'] }
]);
const WARN = warnHtml('Aloe', false, [['aloe-vera', 'Aloe vera'], ['aloe-arborescens', 'Aloe arborescens'], ['aloe-ferox', 'Aloe ferox']]);

test('r469c: the line on poison and the links elsewhere, on the page @phone', async ({ page }) => {
  await page.goto('/species/welwitschia-mirabilis'); await ready(page);
  const sec = page.locator('details.sfold[data-fold="s-published"]');
  await sec.locator('.ghead').evaluate((head, [warn, links]) => {
    head.insertAdjacentHTML('afterend', warn);
    head.parentElement!.insertAdjacentHTML('beforeend', links);
  }, [WARN, LINKS]);
  const line = sec.locator('.pwarn');
  await expect(line).toHaveText('A guide to another plant of this genus warns that it is poisonous: Aloe vera › and 2 more. No guide to this plant says either way.');
  const seen = await sec.evaluate((s) => {
    const q = (x: string) => s.querySelector(x)!, c = (e: Element) => getComputedStyle(e);
    const links = [...s.querySelectorAll('.pelse li a')], items = [...s.querySelectorAll('.pelse li')];
    return {
      ink: c(q('.pwarn')).color === c(q('.peh')).color, size: c(q('.pwarn')).fontSize === c(q('.ghead')).fontSize,
      grey: c(q('.pelse p.pday')).color !== c(q('.peh')).color, green: links.every((a) => c(a).color === c(q('.pfoot a')).color), heavy: links.every((a) => Number(c(a).fontWeight) >= 600),
      rules: items.every((i) => parseFloat(c(i).borderTopWidth) > 0), dots: c(q('.pelse ul')).listStyleType, last: s.querySelector('.pelse')!.parentElement!.lastElementChild === s.querySelector('.pelse'),
      fits: document.documentElement.scrollWidth <= innerWidth
    };
  });
  expect(seen).toEqual({ ink: true, size: true, grey: true, green: true, heavy: true, rules: true, dots: 'none', last: true, fits: true });
  await expect(sec.locator('.pelse li').nth(1)).toHaveText(/Welwitschia ›\s*B\. Grower · Another site · no date given/);
});
