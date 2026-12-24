/**
 * Round 334 (docs/REVIEW-ROUND-334.md; the reviewer's finding of 18 December 2026 on the live site): the year panel's
 * CSV, <species>-months.csv, is the table as shown. On Copiapoa cinerea's page in the test corpus, in millimetres and °C
 * and in inches and °F, with no comparison and with "Outdoors at your location" on (a location whose rain is 8 mm in
 * some months and 50 mm in others, so both of the table's inch rules are read), the file the page really downloads is
 * read against the table, column by column:
 *
 * - every column's head names the unit the table's head names;
 * - every figure in the file is the table's cell (the reviewer's reply 43): rain in inches as written, no allowance (the
 *   file writes what the cell prints); every other figure rounded the way the table rounds it, with the table's own
 *   functions (`fixed` and `trueMinus` from $core/units, `rain` for millimetres, `toFixed`), and the same cell
 *   required, no margin; the 10th and 90th percentile against the cell's range where the table prints one and against
 *   the cell where it does not; an empty field wherever the table shows a dash (rule 2).
 *
 * On 83146ecf (main): both tests in inches FAILED (the rain columns held millimetres under "rain in": January 10 where the
 * table says 0.39, and the reader's own rain in millimetres under "Yours, rain in"); both in millimetres passed.
 */
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { ready } from './helpers/smoke';
import { expectLens } from './helpers/lens';
import { allOpen } from './helpers/folds';
import { fixed, trueMinus, rain } from '../../src/lib/core/units';

test.beforeEach(async ({ context }) => allOpen(context));
test.use({ serviceWorkers: 'block', locale: 'en-GB' });
const SLUG = '/species/copiapoa-cinerea';

/** A location's tile (r210b's layout): days 12 °C, nights 3 °C in November to March and 10 °C otherwise, rain 8 mm in the even months and 50 mm in the odd. */
function tile(): Buffer {
  const b = Buffer.alloc(20 * 20 * 36 * 2);
  for (let c = 0; c < 400; c++) for (let m = 0; m < 12; m++) {
    const at = c * 72;
    b.writeInt16LE(120, at + m * 2);
    b.writeInt16LE([0, 1, 2, 10, 11].includes(m) ? 30 : 100, at + (12 + m) * 2);
    b.writeInt16LE(m % 2 ? 50 : 8, at + (24 + m) * 2);
  }
  return gzipSync(b);
}

/** One CSV line's fields (a field holding a comma is quoted). */
const fields = (line: string) => [...line.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].slice(0, -1).map((m) => m[2] ?? m[1]);
/** How the table prints a figure of a column, from the figure the file holds in the reader's unit (YearPanel.svelte's own calls). */
type Cell = (v: number) => string;
const temp: Cell = (v) => trueMinus(fixed(v, 0)); // tempN(c, units, 0), on a figure already in the unit
const to = (d: number): Cell => (v) => v.toFixed(d); // fmt(v, d), dayToNight(...).toFixed(1), days[h].toFixed(1)
const mm: Cell = (v) => rain(v, 'metric').replace(/\s(mm|in)$/, ''); // rain(precipMm, units) less its unit
const AS_WRITTEN = null; // rain in inches: the file writes what the cell prints

/** The file's figure is the cell's: a dash is an empty field; inches as written; otherwise rounded as the table rounds, the same cell. */
function same(file: string | undefined, cell: string, how: Cell | null, what: string) {
  if (cell === '–' || cell === '') { expect(file, `${what}: the table shows a dash`).toBe(''); return; }
  expect(file, `${what}: a figure where the table shows ${cell}`).toMatch(/^-?\d+(\.\d+)?$/);
  if (how === AS_WRITTEN) { expect(file, `${what}: in inches the file writes what the cell prints`).toBe(cell); return; }
  expect(how(Number(file)), `${what}: the file says ${file}, which the table prints as ${how(Number(file))}; the table says ${cell}`).toBe(cell);
}

/** The table's columns to the file's: the table's head, and the file's columns it prints (a figure, then its 10th and 90th). */
const MAP: Array<[RegExp, (u: { t: string; r: string }) => string[], Cell | 'rain']> = [
  [/^Day (°[CF])$/, ({ t }) => [`day ${t}`, 'day p10', 'day p90'], temp],
  [/^Night (°[CF])$/, ({ t }) => [`night ${t}`, 'night p10', 'night p90'], temp],
  [/^Day to night (°[CF])$/, ({ t }) => [`day to night ${t}`], to(1)],
  [/^Rain (mm|in)$/, ({ r }) => [`rain ${r}`, 'rain p10', 'rain p90'], 'rain'],
  [/^Light, DLI$/, () => ['DLI'], to(0)],
  [/^Humidity, %$/, () => ['RH %'], to(0)],
  [/^Dryness of the air, kPa$/, () => ['VPD kPa'], to(2)],
  [/^Wind m\/s$/, () => ['wind m/s'], to(1)],
  [/^Day h$/, () => ['day length h'], to(1)],
  [/^Cloud %$/, () => ['cloud %'], to(0)],
];
/** The reader's own columns (yCols): day and night as tempN, rain as rain(), light to one place. */
const yoursHow = (head: string): Cell | 'rain' => (/ °[CF]$/.test(head) ? temp : / (mm|in)$/.test(head) ? 'rain' : / DLI$/.test(head) ? to(1) : to(0));

async function check(page: Page, us: boolean) {
  const t = us ? '°F' : '°C', r = us ? 'in' : 'mm';
  const yp = page.locator('#year-panel');
  await yp.getByRole('button', { name: 'Table', exact: true }).click();
  const table = yp.locator('table.bymonth');
  await expect(table).toBeVisible();
  const heads = (await table.locator('thead th').allTextContents()).map((s) => s.trim().replace(/\s+/g, ' '));
  const rows = await table.locator('tbody tr').evaluateAll((trs) => trs.map((tr) => ({
    month: tr.querySelector('th')?.firstChild?.textContent?.trim() ?? '',
    // Round 395: the habitat's month stands under the reader's, in the row's head (a column of its own before).
    there: /(\w{3}) there$/.exec(tr.querySelector('th')?.textContent?.trim() ?? '')?.[1] ?? null,
    cells: [...tr.querySelectorAll('td')].map((td) => {
      const pp = td.querySelector('.pp');
      const range = pp ? (pp.textContent ?? '').replace(pp.querySelector('.sr')?.textContent ?? '', '').trim() : null;
      return { main: (td.textContent ?? '').replace(pp?.textContent ?? '', '').trim(), range };
    }),
  })));
  const [dl] = await Promise.all([page.waitForEvent('download'), yp.getByRole('button', { name: 'CSV', exact: true }).click()]);
  const lines = readFileSync((await dl.path())!, 'utf8').trim().split('\n');
  expect(lines[0].startsWith('# ')).toBe(true);
  const fh = fields(lines[1]);
  const file = lines.slice(2).map(fields);
  expect(file).toHaveLength(12);
  expect(rows).toHaveLength(12);
  const col = (name: string) => { const i = fh.indexOf(name); expect(i, `the file's head has "${name}": ${fh.join(' | ')}`).toBeGreaterThanOrEqual(0); return i; };
  expect(file.map((f) => f[col('habitat month')])).toEqual(rows.map((r) => r.there ?? r.month)); // in the habitat's own months the row's head is both
  let read = 0;
  heads.slice(1).forEach((head, i) => {
    let names: string[] | null = null;
    let way: Cell | 'rain' = to(0);
    for (const [re, f, w] of MAP) if (re.test(head)) { names = f({ t, r }); way = w; }
    if (!names && /^(Yours|[A-Z][^,]*), /.test(head)) { names = [head]; way = yoursHow(head); } // the reader's own column, named as the table names it
    const how: Cell | null = way === 'rain' ? (us ? AS_WRITTEN : mm) : way;
    expect(names, `a column of the table the file does not carry: ${head}`).not.toBeNull();
    if (/°[CF]$/.test(head)) expect(head.endsWith(t), head).toBe(true);
    if (/ (mm|in)$/.test(head)) expect(head.endsWith(` ${r}`), head).toBe(true);
    const idx = names!.map(col);
    rows.forEach((row, k) => {
      const c = row.cells[i], f = file[k];
      const what = `${row.month}, ${head}`;
      expect(f[0]).toBe(row.month);
      same(f[idx[0]], c.main, how, what);
      if (idx.length === 3) {
        if (c.range) {
          const [lo, hi] = c.range.split(/–| to /);
          same(f[idx[1]], lo, how, `${what}, 10th percentile`);
          same(f[idx[2]], hi, how, `${what}, 90th percentile`);
        } else {
          same(f[idx[1]], c.main, how, `${what}, 10th percentile (the table prints none apart)`);
          same(f[idx[2]], c.main, how, `${what}, 90th percentile (the table prints none apart)`);
        }
      }
      read++;
    });
  });
  // Every column of the file but the months is one the table prints.
  expect(fh.filter((h) => !['month', 'habitat month'].includes(h)).length).toBeLessThanOrEqual(heads.length * 3);
  expect(read).toBeGreaterThanOrEqual(12 * 9);
  return { fh, file };
}

for (const us of [false, true]) {
  const u = us ? 'inches and °F' : 'millimetres and °C';
  test(`r334b ${us ? 2 : 1}: in ${u}, no comparison: every figure in the CSV is the table's`, async ({ page }) => {
    await page.goto(SLUG);
    if (us) { await page.context().addCookies([{ name: 'cultifolio.units', value: 'us', url: page.url() }]); await page.goto(SLUG); }
    await ready(page);
    const { fh } = await check(page, us);
    expect(fh).toContain(us ? 'rain in' : 'rain mm');
  });

  test(`r334b ${us ? 4 : 3}: in ${u}, with your location on: every figure in the CSV is the table's, yours too`, async ({ page }) => {
    await page.route('**/api/site-climate?**', (r) => r.fulfill({ status: 200, contentType: 'application/gzip', body: tile() }));
    await page.goto(SLUG);
    if (us) { await page.context().addCookies([{ name: 'cultifolio.units', value: 'us', url: page.url() }]); await page.goto(SLUG); }
    await ready(page);
    const out = page.locator('#growing-outdoors');
    await out.locator('#gp-lat').fill('51.48');
    await out.locator('#gp-lon').fill('-0.29');
    await out.locator('#gp-set-site').click();
    await expect(out.locator('p[data-k=nights] b')).toBeVisible();
    await out.getByRole('button', { name: /Month by month on the year/ }).click();
    await expectLens(page, 'Outdoors');
    const { fh, file } = await check(page, us);
    const yr = fh.indexOf(`Yours, rain ${us ? 'in' : 'mm'}`);
    expect(yr, fh.join(' | ')).toBeGreaterThan(0);
    // January's 8 mm and February's 50 mm: both of the table's inch rules (two places under an inch, one from an inch).
    expect([file[0][yr], file[1][yr]]).toEqual(us ? ['0.31', '2.0'] : ['8', '50']);
  });
}
