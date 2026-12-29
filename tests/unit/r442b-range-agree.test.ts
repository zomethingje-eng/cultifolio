/**
 * Round 442 (docs/REVIEW-ROUND-442.md; an outside review of 29 December 2026): every line that says where a page's cold is
 * read, or whose its records are, agrees with the page's own note. Proves:
 *
 * 1. The sheet's sentences, the folded chart's and a plant's page say "at a spot outside Kew's words for the range" where the
 *    note does, and what they said before everywhere else.
 * 2. "How we know" says N of the M wild spots in Kew's native range, all M in range; an ordinary page's line keeps its words,
 *    and a page with the note names Kew's mapped areas and says where the cold is read.
 * 3. A plant's sheet carries the note's two marks, from the site's own list, and an ordinary one neither.
 * 4. Compare: the server sends the note, or the food caution, by the page's key; the spots are not called wild, and the two
 *    cold figures say where they are read. A page with neither reads as before.
 * 5. The comparison box names which of the habitat's nights its mark is.
 *
 * On 5c912c67: every one FAILED (no such module, field or mark; the sentences said "at a typical spot in the range").
 */
import { describe, it, expect, vi } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { render } from 'svelte/server';
import { spotIn, SPOT_OUTSIDE } from '$core/spot-words';
import { cultivationSheet } from '$core/sheet';
import { besideHabitat } from '$core/beside';
import { climograph } from '$climate/climograph';
import { METRIC } from '$core/units';
import { sheetOf } from '../../src/lib/dossier/sheet';
import { mark } from '../../src/lib/dossier/range-words';
import listed from '../../src/lib/dossier/range-words.json';
import { FOOD_NOTE } from '../../src/lib/dossier/food-note';
import { howWeKnow, type SourceIn } from '$lib/ui/ref/sourcing';
import { besideNames, itsMark } from '$lib/ui/ref/beside-marks';
import { recordsFact } from '$lib/ui/compare-facts';
import { _forgetIndex } from '$lib/server/dossiers';
import { load } from '../../src/routes/compare/+page.server';
import Compare from '../../src/routes/compare/+page.svelte';

const lists = vi.hoisted(() => ({ food: false }));
vi.mock('$app/state', () => ({ page: { url: new URL('http://x/compare?s=copiapoa-cinerea'), data: {}, state: {} } }));
vi.mock('$lib/server/lists', () => ({ getLists: async () => (lists.food ? [{ cards: [], now: {}, entries: { 'grin-uses': 'human food' } }] : [null]) }));

const AREA = 'N. Chile', raw = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'));
const d = { ...raw, distribution: { ...raw.distribution, kew: { ...raw.distribution.kew, area: AREA } } }, c = d.climate;
const OLD = 'at a typical spot in the range', NEW = "at a spot outside Kew's words for the range";
/** The page put on the site's list for the length of `f`. */
async function listedAs<T>(place: boolean, f: () => T | Promise<T>): Promise<T> {
  const all = listed.pages as unknown as Record<string, unknown>;
  expect(all[d.key]).toBeUndefined();
  all[d.key] = [mark(AREA), place ? mark(c.place ?? '') : '', place ? 0 : 0.2, c.records];
  try { return await f(); } finally { delete all[d.key]; }
}

describe('r442b: a page and its note agree', () => {
  it('1: the sheet and the chart', () => {
    expect([spotIn(), spotIn(false), spotIn(true)]).toEqual([OLD, OLD, NEW]);
    const say = (outside?: boolean) => {
      const s = cultivationSheet({ scientific: 'A b', months: c.months, p10: c.p10, p90: c.p90, extremes: c.extremes, extremesStatus: 'ok', lat: -25, outside } as never);
      return JSON.stringify([s.floor, s.rows]) + climograph({ months: c.months, p10: c.p10, p90: c.p90, cells: c.cells, extremes: c.extremes, outside } as never, 720, METRIC).alt;
    };
    const was = say(), now = say(true);
    expect(was).toContain(OLD); expect(was).not.toContain(NEW);
    expect(now).not.toContain(OLD);
    expect(now).toBe(was.replaceAll(OLD, NEW));
  });
  it('2: How we know', () => {
    const src = (records: number, all: number, x: object = {}) => ({ occurrences: { nOpenInRange: all, nRestrictedInRange: 0 }, climate: { records, cells: 9 }, wild: true, ...x }) as unknown as SourceIn;
    expect(howWeKnow(src(16, 41), 44)).toBe("16 of the 41 wild spots in Kew's native range. Cold from 44 years at one place.");
    expect(howWeKnow(src(16, 41, { planted: true }), null)).toBe("16 of the 41 spots in Kew's native range.");
    expect(howWeKnow(src(16, 41, { wild: false }), null)).toBe('16 of 41 spots.');
    expect(howWeKnow(src(352, 360), 39)).toBe("352 wild spots, inside Kew's native range. Cold from 39 years of nights at one place.");
    // No taller at 390 px: no longer than the words it stands for.
    expect("16 of the 41 wild spots in Kew's native range".length).toBeLessThanOrEqual("16 of 41 wild spots, inside Kew's native range".length);
    expect(howWeKnow(src(414, 420, { planted: true, outside: 'spot' }), 44)).toBe("414 spots, inside Kew's mapped native areas. Cold from 44 years of nights at one spot outside Kew's words for the range.");
    expect(howWeKnow(src(414, 420, { planted: true, outside: 'records' }), 44)).toBe("414 spots, inside Kew's mapped native areas. Cold from 44 years of nights at one place.");
  });
  it("3: a plant's sheet", async () => {
    const plain = sheetOf(d).climate, spot = await listedAs(true, () => sheetOf(d).climate), some = await listedAs(false, () => sheetOf(d).climate);
    expect(plain).not.toHaveProperty('planted'); expect(plain).not.toHaveProperty('outside');
    expect(spot).toEqual({ ...plain, planted: true, outside: true });
    expect(some).toEqual({ ...plain, planted: true });
    expect(besideHabitat(spot as never).outside).toBe(true);
    expect(besideHabitat(plain as never)).not.toHaveProperty('outside');
  });
  it('4: Compare', async () => {
    const fixtures = (async (u: string | URL) => {
      const p = new URL(String(u), 'http://x').pathname, f = p === '/s/v3/index.json' ? 'fixtures/dossiers/index.json' : p.startsWith('/s/v3/') ? `fixtures/dossiers${p}` : '';
      if (!f || !existsSync(f)) return new Response('{}', { status: 404 });
      return new Response(f.endsWith('k2735933.json') ? JSON.stringify(d) : readFileSync(f, 'utf8'), { headers: { 'content-type': 'application/json' } });
    }) as typeof fetch;
    const url = new URL('http://x/compare?s=copiapoa-cinerea');
    const page = async () => {
      _forgetIndex();
      const data = JSON.parse(JSON.stringify(await load({ platform: undefined, fetch: fixtures, setHeaders: () => {}, cookies: { get: () => undefined }, request: new Request(url), url, locals: {} } as never)));
      return { notes: data.notes, html: render(Compare as never, { props: { data } as never }).body.replace(/<!--[\s\S]*?-->/g, '') };
    };
    const plain = await page();
    expect(plain.notes).toEqual({});
    expect(plain.html).toContain('Wild spots its climate is read from'); expect(plain.html).toContain(OLD); expect(plain.html).not.toContain("outside Kew's words");
    const spot = await listedAs(true, page);
    expect(spot.notes).toEqual({ [d.key]: { planted: true, outside: true } });
    expect(spot.html).not.toContain(OLD); expect(spot.html).not.toMatch(/[Ww]ild spots/);
    expect(spot.html).toContain('>Spots its climate is read from'); expect(spot.html).toContain(NEW);
    expect(spot.html.split(`>${SPOT_OUTSIDE}<`).length - 1).toBe(2); // under the average coldest night and the lowest on record; the cold floor's own line says it
    lists.food = true;
    try {
      const food = await page();
      expect(FOOD_NOTE).toContain('planted'); expect(food.notes).toEqual({ [d.key]: { planted: true, outside: false } });
      expect(food.html).toContain(OLD); expect(food.html).not.toContain("outside Kew's words"); expect(food.html).toContain('some may be of planted ones');
    } finally { lists.food = false; }
    expect(recordsFact(d)!.v).toMatch(/ wild spots?$/); expect(recordsFact(d, true)!.v).not.toContain('wild');
  }, 120_000);
  it("5: the habitat's mark", () => {
    expect((['year', 'night', 'outdoors', 'light', 'lamp'] as const).map(itsMark)).toEqual(['its coldest night', 'its typical night', 'its typical night', 'its habitat', 'its habitat']);
    expect(besideNames('your windowsill', { yours: 5, its: 95 }, itsMark('year'))).toMatchObject({ its: 'its coldest night', said: 'Two marks on one line: your windowsill at the left, its coldest night at the right' });
  });
});
