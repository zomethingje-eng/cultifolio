/**
 * r257c: what the site says about its figures (round 257; OUTSIDE 99, 100, 101).
 *
 * 1. The front page's figure (round 271: the sentence over the lead's chain, under "How it is made") says it is a typical spot's; its temperature line ends with the day its figures
 *    were read; "wild records" carries the term's tip and link, and /glossary#term-wild-record holds the entry, whose
 *    last sentence /about/how#records says too.
 * 2. A species page prints no "growing season" (99), and its Ground card's source line gives no elevation without whose
 *    it is (101, 1).
 * 3. The withdrawal sentence is the same on the posting terms and /about/how (101, 2), and the merge sentence on
 *    /about/how and /about/formats says "the later one" (101, 3).
 *
 * Not run on 0606252e, which had none of it: no "at a typical spot", "read as a … growing season" on the season card,
 * no #withdrawn-text or #merge-words.
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test('r257c 1: the front page\'s figure is a typical spot\'s, dated, and its wild records are a defined term', async ({ page }) => {
  await page.goto('/'); await ready(page);
  const h = page.locator('#front-how .chainh'); // round 271: the lead's figure heads its chain under "How it is made"
  await expect(h).toContainText('The coldest night on record at a typical spot where');
  await expect(page.locator('table.trail tr', { hasText: 'Temperatures' }).locator('td')).toContainText(/; read \d{1,2} [A-Z][a-z]+ 20\d\d$/);
  const term = page.locator('table.trail .term').filter({ hasText: 'wild record' });
  await expect(term).toHaveCount(1);
  await term.locator('.tw').click(); // the tip opens with its link to the glossary
  await expect(term.locator('a[href="/glossary#term-wild-record"]')).toBeVisible();
  await page.goto('/glossary'); await ready(page);
  const dd = page.locator('#term-wild-record dd');
  await expect(dd).toContainText("A record inside Kew's native range that passed the page's tests");
  await expect(dd).toContainText('The tests leave out a garden plant that its source marks or its notes name, and cannot see one that neither does.'); // round 349: and its notes
  await page.goto('/about/how'); await ready(page);
  await expect(page.locator('#records-unseen')).toHaveText('The tests leave out a garden plant that its source marks or its notes name, and cannot see one that neither does.');
});

test('r257c 1b: the headline wraps within a phone\'s width @phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/'); await ready(page);
  const w = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, h: document.querySelector('#front-how .chainh')!.getBoundingClientRect().right }));
  expect(w.doc).toBeLessThanOrEqual(390);
  expect(w.h).toBeLessThanOrEqual(390);
});

test('r257c 2: a species page names no growing season, and its Ground card says whose elevation it gives', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const text = await page.locator('main').evaluate((m) => (m as HTMLElement).innerText + ' ' + [...m.querySelectorAll('details')].map((d) => d.textContent).join(' '));
  expect(text).not.toMatch(/growing season/i);
  const src = page.locator('#ground-src');
  if (await src.count()) {
    const t = (await src.textContent())!;
    expect(t).toMatch(/^ETOPO 2022(?: across \d+ cells|, the typical cell's mean)/);
    expect(t).not.toMatch(/\d\s?(?:m|ft)\b/);
  }
});

test('r257c 3: the withdrawal sentence is one on both pages, and the merge sentence says the later one', async ({ page }) => {
  await page.goto('/about/posting'); await ready(page);
  const a = await page.locator('#withdrawn-text').textContent();
  await page.goto('/about/privacy'); await ready(page); // round 260: Privacy's own page
  const b = await page.locator('#withdrawn-text').textContent();
  expect(a).toBeTruthy();
  expect(b).toBe(a);
  expect(a).toContain('once 30 days have passed');
  await page.goto('/about/how'); await ready(page);
  const m1 = await page.locator('#merge-words').textContent();
  await page.goto('/about/formats'); await ready(page);
  const m2 = await page.locator('#merge-words').textContent();
  expect(m1).toContain('the page shows the later one');
  expect(m2).toBe(m1);
});
