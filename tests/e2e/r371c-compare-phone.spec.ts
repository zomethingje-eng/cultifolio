/**
 * r371c (round 371; Design's reply 8 and the live read of 22 December 2026): Compare on a phone.
 * 1. With three plants no first name is cut off. 2. "Working" is on the same line as the row's source, the label's last.
 * 3. A year's rain is given once, and the average coldest night has a working (the reviewer's reply 81).
 * On ea156bd2's commit 99bbafc1: all FAILED ("Astrophytum" 87 px wide in 72; "Working" alone under "Lowest night on record"; a second total in the Rain and Seasons rows).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test('r371c 1: three plants, their names whole', async ({ page, request }) => {
  const idx = (await (await request.get('/api/search?q=a')).json()) as Array<{ slug: string }>;
  const slugs = [...new Set(['copiapoa-cinerea', 'copiapoa-humilis', ...idx.map((e) => e.slug)])].slice(0, 3);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/compare?s=${slugs.join(',')}`); await ready(page);
  await expect(page.locator('.cmp .head .nm')).toHaveCount(3);
  // The longest genus the live page showed cut, in the first column; then one longer than the column, which breaks.
  for (const name of ['Astrophytum asterias', 'Mesembryanthemum crystallinum']) {
    const [text, room] = await page.locator('.cmp .head .nm').first().evaluate((e, n) => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); const t: Text[] = []; while (w.nextNode()) t.push(w.currentNode as Text); t.forEach((x, i) => (x.data = i ? '' : n)); return [e.scrollWidth, e.clientWidth]; }, name);
    expect(text, name).toBeLessThanOrEqual(room);
  }
});

test('r371c 2: Working ends the last line of its label', async ({ page }) => {
  await page.goto('/compare?s=copiapoa-cinerea,copiapoa-humilis');
  for (const width of [360, 390, 1280]) {
    await page.setViewportSize({ width, height: 844 }); await ready(page);
    const off = await page.locator('.pairrow .rowlab:has(details.work)').evaluateAll((ls) => ls.map((l) => { /* the words' own boxes: the summary's is a finger's, taller than its word */ const at = (sel: string) => { const r = document.createRange(); r.selectNodeContents(l.querySelector(sel)!.firstChild!); return r.getBoundingClientRect(); }; const a = at('.src'), b = at('.work summary'); return Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2); }));
    expect(off.length).toBeGreaterThan(2);
    for (const d of off) expect(d, `${width} px: ${off}`).toBeLessThan(8);
  }
});

test('r371c 3: a year\'s rain once, and every leading figure\'s working', async ({ page }) => {
  await page.goto('/compare?s=copiapoa-cinerea,copiapoa-humilis'); await ready(page);
  await expect(page.locator('.pairrow details.work')).toHaveCount(5);
  await expect(page.locator('.pairrow').first().locator('.work p').first()).toContainText(/the lowest night of each year, averaged over \d+ years, \d{4} to \d{4}, at a typical spot in the range\.$/);
  const older = (await page.locator('.cell.sheet p').allTextContents()).join(' ');
  expect(older).not.toContain('in the median year');
  expect(older).toMatch(/Wettest month/);
  expect(older).toMatch(/one is named from 120\smm a year/);
});
