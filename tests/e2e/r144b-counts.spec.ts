/**
 * Round 144 (GROWERS 42 a to c; docs/REVIEW-ROUND-144.md), on Copiapoa cinerea's page, every figure checked against its
 * own dossier:
 *
 * - Each of the six answers' source lines says how much stands behind it: "· N cells" as the page's header counts them,
 *   or "· 1 typical spot, Y years" for a figure from the daily extremes.
 * - Under the yearly lows, "In N years, the lowest night fell below X, the lower edge of zone Z, in K": a count of the
 *   bars drawn below the habitat's own half zone's lower edge.
 * - The year panel's table and its CSV hold "Day to night", the median day less the median night, and say so.
 *
 * On 5dd35f4: FAILED (no counts on the sources, no line under the lows, the column "Apart" in whole degrees and not in
 * the CSV).
 */
import { test, expect, type Page } from '@playwright/test';
import { yearLows, belowZone } from '../../src/lib/ui/ref/year-lows';
import { usdaRead } from '../../src/lib/dossier/hardiness';
import { dayToNight } from '../../src/lib/ui/ref/day-night';

test.use({ serviceWorkers: 'block' });
async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }
type D = { climate: { cells: number; months: Array<{ tmax: number; tmin: number }>; extremes?: { years: number; lows?: { from: number; t: Array<number | null> } } }; hardiness?: { usda?: { meanC: number } } };
async function dossier(page: Page): Promise<D> {
  // The JSON link is drawn with the table.
  await page.locator('#year-panel').getByRole('button', { name: 'Table', exact: true }).click();
  const href = await page.locator('#year-panel a[href^="/api/dossier/"]').getAttribute('href');
  return (await (await page.request.get(href!)).json()) as D;
}

test('r144b 1: each answer says how much stands behind it; the yearly lows say how often a year fell below the zone', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const d = await dossier(page);
  const cells = `${d.climate.cells.toLocaleString('en-GB')} cells`;
  // Round 156: each card's source in short on its face; the heat card's hottest day in 100 and its source in its panel.
  const src = page.locator('section.hline dl > div dd i.src .long');
  await expect(src).toHaveCount(6);
  await expect(src.nth(0)).toHaveText(`NASA POWER · 1 typical spot, ${d.climate.extremes!.years} years`);
  await expect(src.nth(1)).toHaveText(`CHELSA · ${cells}`);
  await expect(page.locator('#six-heat')).toContainText(`NASA POWER · 1 typical spot, ${d.climate.extremes!.years} years`);
  for (const i of [2, 3, 4]) await expect(src.nth(i)).toHaveText(`CHELSA · ${cells}`);
  await expect(page.locator('section.hline .hfrom')).toContainText(`in ${d.climate.cells.toLocaleString('en-GB')} grid cells`);
  // The count under the lows, from the bars the chart draws.
  const z = usdaRead(d.hardiness!.usda!, d.climate.extremes!.lows).zone;
  const b = belowZone(yearLows(d.climate.extremes!.lows)!, z)!;
  const edge = `${(Math.round(b.edgeC * 10) / 10).toFixed(1)} °C`.replace(/^-/, '−');
  await expect(page.locator('#lows-below')).toHaveText(`In ${b.n} years, the lowest night fell below ${edge}, the lower edge of zone ${z}, in ${b.k} of them.`); // round 182 (68's small faults): "in 11 of them"
  await expect(page.locator('#lows-below')).not.toContainText(/return|every \d+ years|chance/i); // a count, never a return period
});

test('r144b 2: the table and its CSV hold day to night, the difference of the two medians, and say so', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const d = await dossier(page);
  const yp = page.locator('#year-panel');
  await yp.getByRole('button', { name: 'Its months', exact: true }).click();
  const th = yp.locator('table.wx thead th');
  const col = (await th.allTextContents()).indexOf('Day to night °C');
  expect(col).toBeGreaterThan(0);
  await expect(yp.locator('table.wx tbody tr').first().locator('th, td').nth(col)).toHaveText(dayToNight(d.climate.months[0], 'metric').toFixed(1));
  await expect(page.locator('#daynight-note')).toHaveText("Day to night is the month's median day less its median night, not a median of each cell's difference.");
  const [dl] = await Promise.all([page.waitForEvent('download'), yp.getByRole('button', { name: 'CSV' }).click()]);
  const lines = (await (await dl.createReadStream()).toArray().then((x) => Buffer.concat(x).toString('utf8'))).trim().split('\n');
  expect(lines[0]).toContain('day to night is the median day less the median night');
  const head = lines[1].split(','), i = head.indexOf('day to night °C');
  expect(i).toBeGreaterThan(0);
  const jan = lines.slice(2).find((l: string) => l.split(',')[1] === 'Jan')!.split(',');
  expect(Number(jan[i])).toBe(dayToNight(d.climate.months[0], 'metric'));
});
