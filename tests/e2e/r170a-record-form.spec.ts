/**
 * Round 170 (the review hand-off's round 62; docs/REVIEW-ROUND-170.md): the Record form, and the two forms the same rule
 * broke.
 *
 * - At 390 and 1440 px: every kind's word is inside its own chip; the date field is under 60 px tall and under the kinds;
 *   a chosen kind is ink-filled.
 * - No visible tick box or radio button on the tracker's forms (Record…, a batch's Edit, a space's Edit) is wider than
 *   44 px; the batch's "Covered" reads whole beside its box.
 * - Arrow keys move between the kinds; the group is named "What to record", with sixteen radios and one chosen.
 * - A screenshot of the open form at both widths (test-results/r170a-*.png).
 *
 * On fb53d01: FAILED (16 of 16 words outside their boxes; the date 158 × 429 px on a phone; "Covered" 341 px wide).
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

async function seed(page: Page) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, [
    ['location', 'gh', 'name', 'Greenhouse'], ['location', 'gh', 'type', 'greenhouse'],
    ...Object.entries({ acc: '2026-0001', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', locationId: 'gh', acquired: '2023-05-10' }).map(([f, v]) => ['accession', 'p1', f, v] as Row),
    ['sowing', 's1', 'no', 'S2026-001'], ['sowing', 's1', 'taxonName', 'Copiapoa cinerea'], ['sowing', 's1', 'method', 'seed'], ['sowing', 's1', 'sown', '2026-03-01'], ['sowing', 's1', 'count', 12], ['sowing', 's1', 'status', 'active']
  ], Date.now() - 86_400_000, 'r170aaaaaaaaa001');
}

/** Every visible radio and tick box under `scope`, by width (one drawn as nothing, `appearance: none`, is a chip's own surface and is not counted). */
const boxWidths = (page: Page, scope: string) => page.locator(`${scope} input[type=radio], ${scope} input[type=checkbox]`).evaluateAll((els) => els.filter((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 1 && r.height > 1 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0' && cs.appearance !== 'none'; }).map((e) => e.getBoundingClientRect().width));

for (const width of [390, 1440]) {
  test(`r170a 1: the Record form at ${width} px: each word in its chip, the date a field's height under them`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await seed(page);
    await page.goto('/plants/p1'); await ready(page);
    await page.getByRole('button', { name: 'Record…' }).click();
    await page.locator('#ev-more').click(); // round 457: six kinds, then the rest
    const kinds = page.locator('#ev-kinds .evk');
    await expect(kinds).toHaveCount(16);
    const out = await kinds.evaluateAll((ls) => ls.map((l) => {
      const box = l.getBoundingClientRect();
      const range = document.createRange(); range.selectNodeContents(l);
      const text = [...range.getClientRects()].filter((r) => r.width > 1);
      return { word: l.textContent!.trim(), inside: text.every((r) => r.left >= box.left - 0.5 && r.right <= box.right + 0.5 && r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5) };
    }));
    expect(out.filter((o) => !o.inside)).toEqual([]);
    const date = await page.locator('#ev-date').boundingBox();
    expect(date!.height).toBeLessThan(60);
    const last = await kinds.last().boundingBox();
    expect(date!.y).toBeGreaterThan(last!.y + last!.height - 1); // under the kinds, never beside them
    expect(await boxWidths(page, '.evform')).toEqual([]); // the kinds' radios are hidden from sight; nothing stretched
    const chosen = page.locator('#ev-kinds .evk.on');
    await expect(chosen).toHaveCount(1);
    const [bg, ink] = await chosen.evaluate((l) => { const p = document.createElement('i'); p.style.color = 'var(--ink)'; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return [getComputedStyle(l).backgroundColor, c]; });
    expect(bg).toBe(ink);
    await page.locator('.evform').screenshot({ path: `test-results/r170a-record-${width}.png` });
  });
}

test('r170a 2: the kinds are one group of sixteen radios with one chosen, and arrow keys move between them', async ({ page }) => {
  await seed(page);
  await page.goto('/plants/p1'); await ready(page);
  await page.getByRole('button', { name: 'Record…' }).click();
  const group = page.getByRole('group', { name: 'What to record' });
  await expect(group.getByRole('radio')).toHaveCount(6); // round 457
  await group.getByRole('button', { name: 'More…' }).click();
  await expect(group.getByRole('radio')).toHaveCount(16);
  await expect(group.getByRole('radio', { checked: true })).toHaveCount(1);
  const first = group.getByRole('radio', { checked: true });
  const was = await first.getAttribute('value');
  // Into the group by the keyboard, as a reader without a mouse comes to it.
  await first.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(first).toBeFocused();
  await page.keyboard.press('ArrowRight');
  const now = group.getByRole('radio', { checked: true });
  await expect(now).not.toHaveAttribute('value', was!);
  await expect(now).toBeFocused();
  // the focused chip is drawn with a ring the reader can see
  const ring = await now.evaluate((r) => getComputedStyle(r).outlineStyle);
  expect(ring).toBe('solid');
});

test('r170a 3: a batch\'s Covered and a space\'s month boxes are boxes, their words read whole', async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await seed(page);
    await page.goto('/propagation/s1'); await ready(page);
    await page.getByRole('button', { name: 'Edit', exact: true }).first().click();
    await expect(page.locator('#se-covered')).toBeVisible();
    expect((await boxWidths(page, '.editform')).every((w) => w <= 44)).toBe(true);
    const lab = await page.locator('label:has(#se-covered)').evaluate((l) => { const r = document.createRange(); r.selectNodeContents(l); const t = [...r.getClientRects()].filter((x) => x.width > 1); const b = l.getBoundingClientRect(); return t.every((x) => x.right <= b.right + 0.5) && l.scrollWidth <= l.clientWidth + 1; });
    expect(lab).toBe(true);
    await page.goto('/places/gh?edit=1'); await ready(page);
    const months = page.locator('fieldset.months input[type=checkbox]');
    await expect(months).toHaveCount(12);
    const ws = await boxWidths(page, 'fieldset.months');
    expect(ws).toHaveLength(12);
    expect(ws.every((w) => w <= 44)).toBe(true);
  }
});
