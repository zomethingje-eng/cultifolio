/**
 * Round 404 (docs/REVIEW-ROUND-404.md, 3 and 4; the second outside reviews). Proves:
 *
 * 1. A climate read from fewer than 12 records is ranked for none of the six figures and counted in none; one in a weather
 *    cell part sea loses its cold rank alone. A page of few records draws no bar from a table made before the round too.
 * 2. The words give the species that were counted, "from 12 or more records", and those of a table made before are as they
 *    were, since it counted every one.
 * 3. The six on a page of few records say in the bars' place why there is none, in the HTML the server sends, and a page
 *    with enough records and no table says nothing.
 * 4. Compare: a cold row that would be marked and is not, because a figure in it reads warm, says so; one that would not
 *    be marked says nothing; with both cells all land the row is marked as before. Every row's label fits at 390 px.
 *
 * On a0e3518d, read from its code and not run there: each FAILS (five of six ranked from 3 records; a bare unmarked row).
 */
import { describe, it, expect, afterAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { render } from 'svelte/server';
import { FIGURES, figuresOf, placesOf, PositionsTally, type Positions } from '$dossier/positions';
import { tooFewForZone } from '$core/few-records';
import { parseDossier } from '$dossier/schema';
import { barsLine, noBarsLine, placeWords, saidPlaces } from '$lib/ui/ref/position-words';
import { sixPropsOf } from '$lib/ui/ref/six-props';
import HabitatLine from '$lib/ui/ref/HabitatLine.svelte';
import { mount, stopMounting } from './helpers/mount';

afterAll(stopMounting, 60_000);
const read = (f: string) => JSON.parse(readFileSync(`fixtures/dossiers/${f}.json`, 'utf8'));
const COP = read('s/v3/k2735933'), OTHER = read('layout/k2417784');
const as = (d: typeof COP, x: object) => parseDossier({ ...d, climate: { ...d.climate, ...x } });
const full = as(COP, { landFraction: 1, records: 40 }), sea = as(COP, { landFraction: 0.58, records: 40 }), few = as(COP, { landFraction: 1, records: 11 });
const table = (...ds: Array<typeof full>) => { const t = new PositionsTally(); for (const d of ds) t.add(d); return t.table(); };

describe('r404c 1: what is ranked', () => {
  it('none of the six under 12 records; the cold alone in a cell part sea', () => {
    const had = FIGURES.filter((k) => figuresOf(full)![k] !== null);
    expect(had.length).toBeGreaterThan(3);
    expect(figuresOf(few)).toBeNull();
    expect(figuresOf(as(COP, { landFraction: 1, records: 12 }))).toEqual(figuresOf(full));
    expect(FIGURES.filter((k) => figuresOf(sea)![k] !== null)).toEqual(had.filter((k) => k !== 'cold'));
    const t = table(full, sea, few)!;
    expect([t.climates, t.least, t.of.cold.n, t.of.rain.n, t.of.heat.n]).toEqual([2, 12, 1, 2, 2]);
    expect(table(few)).toBeNull();
  });
  it('a page of few records has no place in a table made before', () => {
    const { least: _, ...before } = table(full, sea)!;
    expect(placesOf(before as Positions, few)).toBeNull();
    expect(placesOf(before as Positions, full)).not.toHaveProperty('least');
    expect(placesOf(table(full, sea), full)!.least).toBe(12);
  });
});

describe('r404c 2 and 3: the words', () => {
  it('those counted', () => {
    expect(placeWords('rain', { at: 82, n: 46134 }, 12)).toBe('Wetter than 82 in 100 species with a habitat climate from 12 or more wild spots. 46,134 species counted.');
    expect(placeWords('rain', { at: 82, n: 54677 })).toBe('Wetter than 82 in 100 species with a habitat climate here. 54,677 species counted.');
    expect(placeWords('cold', { at: 91, n: 44010 }, 12)).toBe('Its coldest nights are milder than 91 in 100 species with a habitat zone here. 44,010 species counted.');
    expect(barsLine({ climates: 46134, least: 12, of: { cold: { at: 1, n: 44010 } } })).toBe('The bar under each figure shows where this plant’s habitat sits among the 46,134 species with a habitat climate from 12 or more wild spots; for cold, the 44,010 with a habitat zone.');
    expect([noBarsLine(3), noBarsLine(1)]).toEqual(['No bar under these figures: 3 wild spots are too few to rank them among other species.', 'No bar under these figures: 1 wild spot is too few to rank them among other species.']);
  });
  it('drawn by the server', () => {
    const t = table(full, sea);
    const six = (d: typeof full, on = t) => { const h = render(HabitatLine, { props: { ...sixPropsOf(d)!, places: saidPlaces(placesOf(on, d), tooFewForZone(d.climate.status === 'ok' ? d.climate.records : null)), units: 'metric', trust: '', back: '/' } as never }).body; return { bars: (h.match(/class="pbar/g) ?? []).length, line: /<p[^>]*id="six-bars"[^>]*>([^<]*)</.exec(h)?.[1] ?? null }; };
    expect(six(few)).toEqual({ bars: 0, line: noBarsLine(11) });
    expect(six(full).bars).toBeGreaterThan(3);
    expect(six(full).line).toContain('2 species with a habitat climate from 12 or more wild spots');
    expect(six(sea).bars).toBe(six(full).bars - 1);
    expect(six(full, null)).toEqual({ bars: 0, line: null });
  });
});

describe('r404c 4: Compare', () => {
  const NOT = 'Not marked as differing: one of these reads warm.'; // round 409's words, on a line of their own
  const rows = async (items: unknown[], width = 1000) => {
    const m = await mount('src/routes/compare/+page.svelte', { data: { items, missing: [], units: 'metric' } }, { viewport: { width, height: 844 } });
    try {
      await m.page.locator('.pairrow').first().waitFor();
      return await m.page.locator('[role="row"]').evaluateAll((els) => els.map((e) => { const l = e.querySelector('.rowlab'); return l ? { t: (l.textContent ?? '').replace(/\s+/g, ' ').trim(), on: e.classList.contains('differs'), wide: [...l.querySelectorAll('.notes, .dif')].some((x) => x.getBoundingClientRect().right > window.innerWidth) } : null; }).filter(Boolean)) as Array<{ t: string; on: boolean; wide: boolean }>;
    } finally { await m.close(); }
  };
  const cold = (r: Awaited<ReturnType<typeof rows>>) => ['Average coldest night of the year', 'Lowest night on record', 'Cold floor (1 night in 100)'].map((x) => r.find((y) => y.t.startsWith(x))!);
  const other = as(OTHER, { landFraction: 1 });
  it('says why a cold row is not marked, on a phone too, and no other row does', async () => {
    const land = cold(await rows([full, other]));
    expect(land.map((r) => r.on)).toContain(true);
    for (const width of [1000, 390]) {
      const all = await rows([sea, other], width), c = cold(all);
      expect(c.map((r) => r.on)).toEqual([false, false, false]);
      expect(c.map((r) => r.t.includes(NOT))).toEqual(land.map((r) => r.on));
      expect(all.filter((r) => r.t.includes('Not marked')).length).toBe(land.filter((r) => r.on).length);
      expect(all.some((r) => r.wide)).toBe(false);
    }
  }, 240_000);
  it('says nothing where the figures are not apart, and says "both" of two, "some" of three', async () => {
    expect(cold(await rows([sea, { ...sea, key: 'k1', slug: 'b-b' }])).some((r) => r.t.includes('Not marked'))).toBe(false);
    const sea2 = as(OTHER, { landFraction: 0.5 });
    expect(cold(await rows([sea, sea2])).some((r) => r.t.includes('Not marked as differing: both of these read warm.'))).toBe(true); // "some of these" until round 409 (the reviewer's reply 107)
    expect(cold(await rows([sea, sea2, { ...as(OTHER, { landFraction: 1 }), key: 'k3', slug: 'c-c', name: { ...full.name, scientific: 'Cus cus' } }])).some((r) => /Not compared: only one figure is left without .+ and .+, which read warm\./.test(r.t))).toBe(true);
  }, 240_000);
});
