/**
 * Round 309 (the reviewer's reply 16, part 4, on round 305's layout: a new row may move rows between the fact list's two
 * balanced columns, on one condition). Proves, on the species page's "What it is" list at 860, 1,000 and 1,280 px, with
 * one, two and three rows added at its end (a copy of its last row, as a list source's row is added): every row is whole
 * in one column (its dt and its dd side by side in the same column: `break-inside: avoid` on each row, the server-drawn
 * rows included), and the list reads down the left column and then down the right (each row after the one before it, in
 * the order of reply 11: Family, Described by, Native to, …).
 *
 * On 3073e80f this passes: the CSS held both since rounds 270 and 277; no test held it, which is what reply 16 asked for.
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

for (const width of [860, 1000, 1280]) {
  for (const added of [1, 2, 3]) {
    test(`r309d: at ${width} px with ${added} row${added > 1 ? 's' : ''} added, each row whole in one column, read down then across`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/species/copiapoa-cinerea'); await ready(page);
      const list = page.locator('dl.whatlist').first();
      await expect(list).toBeVisible();
      const rows = await list.evaluate((dl, n) => {
        const last = dl.lastElementChild as HTMLElement;
        for (let i = 0; i < n; i++) { const c = last.cloneNode(true) as HTMLElement; c.querySelector('dt')!.textContent = `Added ${i + 1}`; dl.appendChild(c); }
        return [...dl.children].map((div) => {
          const dt = div.querySelector('dt')!.getBoundingClientRect(), dd = div.querySelector('dd')?.getBoundingClientRect() ?? dt;
          return { label: div.querySelector('dt')!.textContent!.trim(), dtLeft: dt.left, ddLeft: dd.left, top: dt.top, bottom: dd.bottom };
        });
      }, added);
      expect(rows.length).toBeGreaterThan(added);
      for (const r of rows) {
        // Whole in one column: the dd starts in the dt's column, and below it, never at the top of the other column.
        expect(Math.abs(r.ddLeft - r.dtLeft), `${r.label}: dt and dd in one column`).toBeLessThan(2);
        expect(r.bottom, `${r.label}: the dd under its dt`).toBeGreaterThanOrEqual(r.top);
      }
      // Down the left column, then down the right: each row is below the one before it, or at the top of a column to its right.
      for (let i = 1; i < rows.length; i++) {
        const a = rows[i - 1], b = rows[i];
        const below = Math.abs(b.dtLeft - a.dtLeft) < 2 && b.top > a.top;
        const across = b.dtLeft > a.dtLeft + 2 && b.top <= a.top;
        expect(below || across, `${a.label} then ${b.label}`).toBe(true);
      }
      // Two columns at most: the list is balanced in two, never three.
      expect(new Set(rows.map((r) => Math.round(r.dtLeft))).size).toBeLessThanOrEqual(2);
    });
  }
}
