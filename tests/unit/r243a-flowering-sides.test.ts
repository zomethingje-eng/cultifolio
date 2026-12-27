/**
 * Round 243 (docs/REVIEW-ROUND-243.md; the second review's flowering by hemisphere, REVIEW 69, held by round 178 for the
 * owner's word, given 8 December 2026): Hydrangea macrophylla, native to Japan, drew its tallest flowering month in
 * January (47 observations): its observations in Australia and New Zealand, flowering in their summer, summed with
 * Japan's by calendar month. The download now groups each row by the side of the equator the plant was seen on; the page
 * holds the two sides apart and draws one at a time, the reader's side first where the page knows it, else the side with
 * more. No month is moved (rule 3: a southern January is not a northern July).
 *
 * On c33ad10 (before this round): FAILED. The query asked no latitude, the parser kept no side, the fill wrote the whole
 * alone, and the chart drew the two hemispheres' months summed.
 */
import { describe, it, expect, afterAll } from 'vitest';
import { render } from 'svelte/server';
import Flowering from '../../src/lib/ui/ref/Flowering.svelte';
import { FLOWERING_SQL, parseFloweringRows, countUnder, fillFloweringGbif, floweringGbifLine, type FloweringDownload } from '../../src/lib/dossier/flowering-gbif';
import { floweringView, floweringSides } from '../../src/lib/ui/ref/links-words';
import { FloweringGbif } from '../../src/lib/dossier/schema';
import * as v from 'valibot';
import { mount, stopMounting } from './helpers/mount';

afterAll(stopMounting, 60_000);

const HEAD = 'taxonkey\tacceptedtaxonkey\tspecieskey\tmonth\themisphere\treproductivecondition\tn';
const row = (key: number, month: number, side: string, n: number, cond = 'flowers') => `${key}\t${key}\t${key}\t${month}\t${side}\t${cond}\t${n}`;
/** A hydrangea's year: Japan's June and July, and Australia's and New Zealand's December and January. */
const NORTH = [2, 1, 1, 3, 9, 40, 55, 30, 8, 3, 1, 2];
const SOUTH = [45, 30, 10, 2, 0, 0, 0, 0, 1, 4, 20, 40];
const hydrangea = () => [HEAD, ...NORTH.map((n, i) => row(7, i + 1, 'N', n)).filter((_, i) => NORTH[i]), ...SOUTH.map((n, i) => row(7, i + 1, 'S', n)).filter((_, i) => SOUTH[i]), row(7, 1, '\\N', 3)];

describe('r243a 1: the download holds the side of the equator', () => {
  it('the query groups by the side, a latitude below 0 south, 0 or more north, none without one', () => {
    const side = "CASE WHEN decimallatitude < 0 THEN 'S' WHEN decimallatitude >= 0 THEN 'N' END";
    expect(FLOWERING_SQL).toContain(`${side} AS hemisphere`);
    expect(FLOWERING_SQL).toMatch(new RegExp(`GROUP BY .*"month", ${side.replace(/[()<>=']/g, '.')}, reproductivecondition$`));
  });

  it('the parser keeps each row\'s side and counts the sides; a row with no latitude is in the whole alone', () => {
    const t = parseFloweringRows(hydrangea());
    const sum = (a: number[]) => a.reduce((x, n) => x + n, 0);
    expect(t.sided).toEqual({ north: sum(NORTH), south: sum(SOUTH), unplaced: 3 });
    const c = countUnder(t, { own: 7, extra: [] });
    expect(c.north).toEqual(NORTH);
    expect(c.south).toEqual(SOUTH);
    expect(c.months).toEqual(NORTH.map((n, i) => n + SOUTH[i] + (i === 0 ? 3 : 0)));
    expect(c.months[0]).toBe(50); // the January the page drew, Japan's 2 and the south's 45 and 3 with no latitude
  });

  it('a download before the column (November 2026\'s) reads as before: the whole alone, no sides', () => {
    const t = parseFloweringRows(['taxonkey\tacceptedtaxonkey\tspecieskey\tmonth\treproductivecondition\tn', '7\t7\t7\t1\tflowers\t5']);
    expect(t.sided).toBeUndefined();
    const c = countUnder(t, { own: 7, extra: [] });
    expect(c.north).toBeUndefined();
    expect(c.months[0]).toBe(5);
  });
});

describe('r243a 2: the fill writes the sides, and says them', () => {
  const dl: FloweringDownload = { key: '0000001-261208000000000', doi: '10.15468/dl.test43', made: '2026-12-08' };
  const store = (pages: Record<string, Record<string, unknown>>) => ({
    files: () => Object.keys(pages),
    read: <T,>(f: string) => structuredClone(pages[f]) as T,
    write: (f: string, d: unknown) => { pages[f] = d as Record<string, unknown>; }
  });

  it('a page counted from a sided download holds north and south beside the whole, valid by the schema; the line counts them', () => {
    const pages: Record<string, Record<string, unknown>> = { a: { key: 'k1', name: { scientific: 'Hydrangea macrophylla' }, ids: { gbif: 7 } } };
    const t = parseFloweringRows(hydrangea());
    const c = fillFloweringGbif(store(pages) as never, t, dl, '2026-12-08', (d) => ({ own: d.ids.gbif, extra: [] }));
    const f = pages.a.flowering as { north: number[]; south: number[]; months: number[] };
    expect(f.north).toEqual(NORTH);
    expect(f.south).toEqual(SOUTH);
    expect(v.safeParse(FloweringGbif, f).success).toBe(true);
    expect(c.withSouth).toBe(1);
    expect(floweringGbifLine(c, t, dl, false)).toContain(`by the side of the equator: ${NORTH.reduce((a, n) => a + n)} observations north (a latitude of 0 or more), ${SOUTH.reduce((a, n) => a + n)} south, 3 with no latitude (in a page's whole only); 1 pages counted with some south.`);
  });

  it('a page counted from the same download with the same sides is passed by; one counted before the sides is written again', () => {
    const t = parseFloweringRows(hydrangea());
    const whole = countUnder(t, { own: 7, extra: [] }).months;
    const before = { source: 'gbif', key: 7, keys: [7], months: whole, doi: dl.doi, made: dl.made, read: '2026-12-08' };
    const pages: Record<string, Record<string, unknown>> = { a: { key: 'k1', name: { scientific: 'H' }, ids: { gbif: 7 }, flowering: before } };
    const first = fillFloweringGbif(store(pages) as never, t, dl, '2026-12-08', (d) => ({ own: d.ids.gbif, extra: [] }));
    expect(first.same).toBe(0);
    const again = fillFloweringGbif(store(pages) as never, t, dl, '2026-12-08', (d) => ({ own: d.ids.gbif, extra: [] }));
    expect(again.same).toBe(1);
  });
});

describe('r243a 3: the side drawn first', () => {
  it('the reader\'s side where known and where it holds observations; else the habitat\'s; else the side with more; north on a tie', () => {
    const whole = NORTH.reduce((a, n) => a + n) + SOUTH.reduce((a, n) => a + n) + 3;
    expect(floweringSides(NORTH, SOUTH, whole, -36.8)).toMatchObject({ first: 'south', why: 'yours', unplaced: 3 });
    expect(floweringSides(NORTH, SOUTH, whole, 51.5)).toMatchObject({ first: 'north', why: 'yours' });
    expect(floweringSides(NORTH, SOUTH, whole, null)).toMatchObject({ first: 'north', why: 'more' });
    expect(floweringSides([0, ...Array(11).fill(0)], [5, ...Array(11).fill(0)], 5, 40)).toMatchObject({ first: 'south', why: 'more' });
    expect(floweringSides([1, ...Array(11).fill(0)], [1, ...Array(11).fill(0)], 2, null)).toMatchObject({ first: 'north', why: 'more' });
    // Hydrangea macrophylla in the download of 8 December 2026 (10.15468/dl.s6n4uf): 125 north, 153 south; its habitat
    // climate read in Japan. With no reader's side the chart opens on the habitat's, not on Australia's season.
    const hN = [4, 4, 1, 4, 4, 17, 34, 30, 12, 5, 6, 4], hS = [43, 20, 17, 14, 9, 5, 3, 2, 2, 3, 3, 32];
    expect(floweringSides(hN, hS, 278, null, 'north')).toMatchObject({ first: 'north', why: 'habitat' });
    expect(floweringSides(hN, hS, 278, null, null)).toMatchObject({ first: 'south', why: 'more' });
    expect(floweringSides(hN, hS, 278, -37.8, 'north')).toMatchObject({ first: 'south', why: 'yours' });
    // A habitat side with no observations is not drawn first.
    expect(floweringSides(Array(12).fill(0), hS, 153, null, 'north')).toMatchObject({ first: 'south', why: 'more' });
  });

  it('each side is marked few on its own count', () => {
    const s = floweringSides(NORTH, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4], 0, null);
    expect(s.north.few).toBe(false);
    expect(s.south.few).toBe(true);
  });

  it('a page counted before the sides has none, and reads as before', () => {
    const view = floweringView({ ids: { gbif: 7 }, flowering: { source: 'gbif', key: 7, keys: [7], months: NORTH, doi: 'd', made: '2026-11-15', read: '2026-11-15' } });
    expect(view.state === 'read' && view.sides).toBeUndefined();
  });
});

const dossier = (north: number[], south: number[], extra = 0) => ({
  ids: { gbif: 7 },
  flowering: { source: 'gbif', key: 7, keys: [7], months: north.map((n, i) => n + south[i] + (i === 0 ? extra : 0)), north, south, doi: '10.15468/dl.test43', made: '2026-12-08', read: '2026-12-08' }
});
const html = (props: Record<string, unknown>) => render(Flowering, { props: props as never }).body.replace(/<!--[^]*?-->/g, '').replace(/\s+/g, ' ');

describe('r243a 4: the chart, as served', () => {
  it('both sides: a switch, the side drawn first pressed and said, the caption says the sides are counted apart', () => {
    const h = html({ dossier: dossier(NORTH, SOUTH, 3), readerLat: null }); // no climate: the side with more
    expect(h).toMatch(/<button[^>]*id="flowering-north"[^>]*aria-pressed="true"[^>]*>North<span class="sr[^"]*"> of the equator, <\/span><span class="sn[^"]*">155<\/span>/);
    expect(h).toMatch(/<button[^>]*id="flowering-south"[^>]*aria-pressed="false"[^>]*>South<span class="sr[^"]*"> of the equator, <\/span><span class="sn[^"]*">152<\/span>/);
    expect(h).toContain('Shown first: north of the equator, where more were seen.');
    expect(h).toContain('data-side="north"');
    expect(h).toContain('Calendar months, as each plant was observed, north and south of the equator counted apart; no month is moved. 3 observations with no latitude are in the total only.');
    expect(h).not.toContain('not moved to your hemisphere');
  });

  it('a page whose habitat climate is read in the north, no reader\'s side: the north first, said as the habitat\'s', () => {
    const h = html({ dossier: { ...dossier([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], SOUTH), climate: { status: 'ok', at: { lat: 35, lon: 135 } } }, readerLat: null });
    expect(h).toMatch(/id="flowering-north"[^>]*aria-pressed="true"/);
    expect(h).toContain('Shown first: north of the equator, the typical spot\'s side.'); // round 426: the side is the typical spot's, and says so
  });

  it('a southern reader: the south first, "your side"', () => {
    const h = html({ dossier: dossier(NORTH, SOUTH), readerLat: -33.9 });
    expect(h).toMatch(/id="flowering-south"[^>]*aria-pressed="true"/);
    expect(h).toContain('Shown first: south of the equator, your side.');
    expect(h).toContain('data-side="south"');
  });

  it('one side only: no switch, said in a line', () => {
    const none = Array(12).fill(0);
    const h = html({ dossier: dossier(none, SOUTH), readerLat: 51.5 });
    expect(h).not.toContain('id="flowering-north"');
    expect(h).toContain('All 152 with a latitude were seen south of the equator.');
    expect(h).toContain('data-side="south"');
  });

  it('a side under twelve: its months in a sentence, marked few, the other side drawn', () => {
    const few = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 3];
    const h = html({ dossier: dossier(NORTH, few), readerLat: -20 });
    expect(h).toContain('id="flowering-few">from few records: 5</span>');
    expect(h).toContain('5 flowering records: November (2) and December (3).');
  });
});

describe('r243a 5: the switch in a browser', () => {
  it('pressing the other side draws its months; pressed again, the first; each named in full, on one row at 320 px', async () => {
    const m = await mount('src/lib/ui/ref/Flowering.svelte', { dossier: dossier(NORTH, SOUTH), readerLat: 51.5 }, { viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true, setup: "await import('/src/lib/ui/theme.css');" });
    try {
      const tops = await m.page.locator('.sides button').evaluateAll((bs) => bs.map((b) => Math.round(b.getBoundingClientRect().top)));
      expect(new Set(tops).size, `the two sides on one row at 320 px: tops ${tops}`).toBe(1);
      const counts = () => m.page.locator('ol.months li .n').allTextContents();
      expect(await m.page.locator('ol.months').getAttribute('data-side')).toBe('north');
      expect((await counts()).map(Number)).toEqual(NORTH);
      await expect.poll(() => m.page.getByRole('button', { name: /^South of the equator, 152$/ }).count(), { timeout: 30_000 }).toBe(1); // round 315: after the mount, not Vitest's one second
      await m.page.locator('#flowering-south').click();
      await expect.poll(() => m.page.locator('ol.months').getAttribute('data-side')).toBe('south');
      expect((await counts()).map(Number)).toEqual(SOUTH);
      expect(await m.page.locator('#flowering-south').getAttribute('aria-pressed')).toBe('true');
      expect(await m.page.locator('#flowering-north').getAttribute('aria-pressed')).toBe('false');
      await m.page.locator('#flowering-north').click();
      await expect.poll(() => m.page.locator('ol.months').getAttribute('data-side')).toBe('north');
    } finally {
      await m.close();
    }
  }, 180_000);
});
