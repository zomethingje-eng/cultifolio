/**
 * Round 442 (three outside reviews), what only the whole site shows. Nothing is posted.
 *
 * 1. Today: the forecast's highest day beside the habitat's hottest day in 100 where that is lower, both sourced; the line at the top
 *    names the day. With a mild forecast neither is there.
 * 2. A draft of a report opened again after the plant's record has changed says so, names what is new, and leaves it out at a press;
 *    opened again with nothing changed it says nothing of the kind.
 * 3. A correction under a report goes once the entry is put right, without another press of Preview.
 * 4. A species on the wanted list that you now grow is not said to be wanted: the button's place leads to the plant.
 * 5. "Is this the wrong plant?" opens the form with its title in sight, and the photograph has the number the sheet gave it.
 * 6. A page whose data the server failed on has a way to open it again.
 *
 * On 5c912c67: 1 to 6 FAILED (no heat; "as you left it" alone; the message stood; "On your wanted list ✓"; another number; "500" and no way on).
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { inject, type Row } from './helpers/inject';
import { servePhotos } from './r62w-shapes';

test.use({ serviceWorkers: 'block' });
const DAY = 86_400_000;
const rec = (kind: string, id: string, o: Record<string, unknown>): Row[] => Object.entries(o).map(([f, v]) => [kind, id, f, v] as Row);
const plant = (id: string, acc: string, o: Record<string, unknown> = {}) => rec('accession', id, { acc, taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', ...o });
async function open(page: Page) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
}

for (const [what, tmax] of [['a hot day', 50], ['a mild one', 15]] as const) {
  test(`r442c 1: Today and ${what} @phone`, async ({ page }) => {
    const now = Date.now();
    const days = [1, 2].map((d) => { const date = new Date(now + d * DAY).toISOString().slice(0, 10); return { date, tmin: 9, tmax: d === 2 ? tmax : 14, precipMm: 0, steps: 24, tminAt: `${date}T05:00:00Z` }; });
    const body = { lat: 40.38, lon: -80.05, forecast: { source: 'met.no', fetched: new Date(now).toISOString(), days, hoursCovered: 48, offsetH: -5 }, alerts: [], alertsStatus: 'none', risk: { level: 'none', text: 'No frost in the next 48 hours of forecast (MET Norway).' }, attribution: ['Forecast: MET Norway'] };
    await page.route(/\/api\/forecast/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }));
    await open(page);
    await inject(page, plant('h1', '2026-0442'), now - 60 * DAY, 'r442caaaaaaaaaa1');
    await page.evaluate(() => localStorage.setItem('cultifolio.frost.site', JSON.stringify({ lat: 40.38, lon: -80.05, name: 'Home' })));
    await page.goto('/today'); await ready(page);
    await expect(page.locator('#frost-plants')).toBeVisible({ timeout: 20_000 });
    const heat = page.locator('#heat-plants'), top = page.locator('details.nights summary .risk');
    if (tmax === 15) { await expect(heat).toHaveCount(0); await expect(top).not.toContainText('Hottest'); return; }
    await expect(heat).toContainText(`(${days[1].date}, MET Norway)`);
    await expect(heat.locator('li')).toHaveCount(1);
    await expect(heat.locator('li')).toContainText(/hottest day in 100 at its habitat [\d.]+\s°[CF] \(NASA POWER, \d+ years at a typical spot in the range/);
    await expect(heat).not.toContainText(/risk|should|move/i);
    await expect(top).toContainText(new RegExp(`Hottest [\\d.]+\\s°[CF] on ${new Date(`${days[1].date}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' })}\\.`));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('r442c 2: a draft opened again says what of the log it holds has changed since', async ({ page }) => {
  await open(page);
  const now = Date.now(), day = (n: number) => new Date(now - n * DAY).toISOString().slice(0, 10);
  const water = (id: string, n: number) => rec('event', id, { acc: 'd1', d: day(n), t: 'water' });
  await inject(page, [...plant('d1', '2024-0442', { acquired: '2024-01-05' }), ...water('w1', 50), ...water('w2', 45)], now - 60 * DAY, 'r442cbbbbbbbbbb1');
  await page.goto('/plants/d1/report'); await ready(page);
  await page.locator('#r-words').fill('Dry all winter.');
  await page.locator('[data-chip=water]').click(); // round 458: put in by the grower; until then every line went in by itself
  await page.locator('a[href="/plants/d1"]:visible').first().click(); // by the page's own link, as a grower leaves: the draft is written on the way
  await expect(page).toHaveURL(/\/plants\/d1$/); await expect(page.locator('h1').first()).toBeVisible();
  await page.goto('/plants/d1/report'); await ready(page);
  await expect(page.locator('#r-words')).toHaveValue('Dry all winter.');
  await expect(page.locator('[data-chip=water]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#r-draft-since')).toHaveCount(0);
  await inject(page, [20, 3].flatMap((n, i) => water(`x${i}`, n)), now - 30 * DAY, 'r442cbbbbbbbbbb2');
  await page.goto('/plants/d1/report'); await ready(page);
  const said = page.locator('#r-draft-since');
  await expect(said).toContainText('Your log has changed since. What you put in from it now says this; tap one to take it out:');
  const waters = said.locator('[data-since=watered]');
  await expect(waters).toContainText('4 waterings');
  await waters.click();
  await expect(waters).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('[data-chip=water]')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#r-words')).toHaveValue('Dry all winter.');
});

test('r442c 3: a correction goes once the entry is put right', async ({ page }) => {
  await open(page);
  await inject(page, plant('m1', '2026-0443'), Date.now() - 60 * DAY, 'r442cccccccccc01');
  await page.goto('/plants/m1/report'); await ready(page);
  await page.locator('#r-setting').selectOption('greenhouse');
  await page.locator('#r-now-alive').check(); // round 458: nothing stands chosen
  await page.locator('#r-hemi input[value=north]').check();
  await page.locator('#r-preview').click();
  await expect(page.locator('#r-msg')).toContainText('Write in one of the boxes');
  await page.locator('#r-tips').fill('Go slow.');
  await expect(page.locator('#r-msg')).toHaveCount(0);
  await expect(page.locator('#report-form')).toBeVisible();
});

test('r442c 4: a plant you have is not on the wanted list @phone', async ({ page }) => {
  await open(page);
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await page.getByRole('button', { name: /^Add to\s+wanted$/i }).click();
  await expect(page.getByRole('button', { name: /^(On your wanted list|Wanted) ✓$/ })).toBeVisible();
  await inject(page, plant('f1', '2026-0444'), Date.now() - DAY, 'r442cdddddddddd1');
  await page.reload(); await ready(page);
  await expect(page.locator('a:visible', { hasText: /^In your plants(:\s*Yours)?$/ })).toHaveAttribute('href', '/plants?q=Copiapoa%20cinerea');
  await expect(page.getByText(/^(On your wanted list|Wanted) ✓$/)).toHaveCount(0);
});

test("r442c 5: the form for a wrong plant has its title in sight and the sheet's number @phone", async ({ page }) => {
  await servePhotos(page); await page.goto('/species/welwitschia-mirabilis'); await ready(page);
  const sheet = page.locator('dialog[open]:has(#photo-sheet-h)'), told: string[] = [], picked: string[] = [];
  for (const at of [1, 4, 7]) {
    await page.locator('.hero a.phlink').click();
    for (let i = 1; i < at; i++) await sheet.getByRole('button', { name: 'Next' }).click();
    told.push((await sheet.locator('[role=status]').textContent())!.match(/(\d+) of/)![1]);
    await sheet.locator('#photo-tell').click();
    const toldAt = await page.evaluate(() => performance.now());
    await expect(sheet).toHaveCount(0);
    // Round 458: the sheet's step back in the history, then its step to the form, whose title takes the focus last of all (let go of
    // below, or the closing sheet gives it back at once). A photograph opened before that is closed by the step as it lands.
    await expect(page.locator('#problem-h')).toBeFocused();
    await expect(page.locator('#problem-h')).toBeInViewport();
    await expect.poll(() => page.locator('#problem-photo option:checked').textContent()).toMatch(new RegExp(`^${told.at(-1)}\\. `));
    picked.push((await page.locator('#problem-photo option:checked').textContent())!.split('.')[0]);
    // In sight: what is on the page at the title's middle is the title, not the row of sections over it.
    await expect.poll(() => page.locator('#problem-h').evaluate((h) => { const b = h.getBoundingClientRect(), e = document.elementFromPoint(b.left + 8, b.top + 6); return !!e && (h === e || h.contains(e)); })).toBe(true);
    // And the form's last look at where its title stands (PageProblem, 800 ms after): it brings the title back if the page has been moved,
    // and moved the photograph from under the next press between its down and its up.
    await page.waitForFunction((t) => performance.now() > t + 1000, toldAt);
    await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); scrollTo(0, 0); });
  }
  expect(picked).toEqual(told);
});

test('r442c 6: a page the server failed on can be opened again', async ({ page }) => {
  await page.goto('/about'); await ready(page);
  await page.route('**/about/data/__data.json*', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ type: 'error', status: 500, error: { message: 'Internal Error' } }) }));
  await page.locator('a[href="/about/data"]').first().evaluate((a) => (a as HTMLElement).click());
  await expect(page.locator('.err h1')).toHaveText('500');
  await page.getByRole('link', { name: 'Open it again' }).click();
  await ready(page);
  await expect(page.locator('.err')).toHaveCount(0);
  await expect(page).toHaveURL(/\/about\/data$/);
});
